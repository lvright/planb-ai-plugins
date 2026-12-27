"""
从单口拉深件的两侧实面分离工作钢料，保留压筋与台阶，将底部后冲孔单独记录
"""
import math


class FormingError(ValueError):
    pass


def orient_shell(cq, shape):
    """
    只接受外包络端部的单环口沿，按其法向确定拉深轴
    """
    box = shape.BoundingBox()
    limits = [(box.xmin, box.xmax), (box.ymin, box.ymax), (box.zmin, box.zmax)]
    choices = []
    for face in shape.Faces():
        if face.geomType() != "PLANE" or len(face.innerWires()) != 1:
            continue
        n = face.normalAt()
        axis = max(range(3), key=lambda i: abs(n.toTuple()[i]))
        component = n.toTuple()[axis]
        if abs(component) < 1 - 1e-9 or abs(face.Center().toTuple()[axis] - limits[axis][int(component > 0)]) > 1e-4:
            continue
        area = cq.Face.makeFromWires(face.outerWire()).Area()
        span = math.prod(hi-lo for i, (lo, hi) in enumerate(limits) if i != axis)
        if area > span * 0.4 and face.Area() < area * 0.4:
            choices.append((area, axis, component))
    if not choices:
        return None
    _, axis, component = max(choices)
    if axis == 0:
        return shape.rotate((0, 0, 0), (0, 1, 0), -90 if component > 0 else 90)
    if axis == 1 or component < 0:
        return shape.rotate((0, 0, 0), (1, 0, 0), (90 if component > 0 else -90) if axis == 1 else 180)
    return shape


def shell_planes(cq, shape):
    box = shape.BoundingBox()
    planes = [f for f in shape.Faces() if f.geomType() == "PLANE" and abs(f.normalAt().z) > 1 - 1e-9]
    rims = [f for f in planes if abs(f.Center().z-box.zmax) < 1e-4 and len(f.innerWires()) == 1]
    if not rims:
        return None
    rim = max(rims, key=lambda f: cq.Face.makeFromWires(f.outerWire()).Area())
    outer = max((f for f in planes if f.normalAt().z < 0), key=lambda f: f.Area(), default=None)
    inner = max((f for f in planes if f.normalAt().z > 0 and f.Center().z < box.zmax-1e-4),
                key=lambda f: f.Area(), default=None)
    if not inner or not outer or min(inner.Area(), outer.Area()) < 0.12 * box.xlen * box.ylen:
        return None
    thickness = inner.Center().z - outer.Center().z
    if thickness <= 0.05 or thickness * 3 >= box.zlen:
        return None
    return rim, outer, inner, thickness


def close_piercings(cq, shape, planes):
    """
    两面孔口必须同形、同轴且扫掠区域全空。压筋、沉孔及局部凹槽不封堵
    """
    _, outer, inner, thickness = planes
    holes, plugs = [], []
    box = shape.BoundingBox()
    for wire in outer.innerWires():
        shifted = wire.translate((0, 0, thickness))
        face = cq.Face.makeFromWires(shifted)
        area = face.Area()
        for opposite in inner.innerWires():
            if (opposite.Center() - shifted.Center()).Length > 1e-4:
                continue
            match = cq.Face.makeFromWires(opposite)
            if abs(match.Area()-area) > 1e-5 or abs(face.intersect(match).Area()-area) > 1e-5:
                continue
            sweep = cq.Solid.extrudeLinear(wire.translate((0, 0, box.zmin-outer.Center().z-1)), [],
                                           (0, 0, box.zlen+2))
            if shape.intersect(sweep).Volume() > 1e-6:
                continue
            bounds = wire.BoundingBox()
            circle = abs(bounds.xlen - bounds.ylen) < 1e-5 and abs(math.pi*bounds.xlen**2/4-area) < 1e-5
            holes.append({"id": "O" + str(len(holes)+1), "kind": "circle" if circle else "profile",
                          "shape": "circle" if circle else "profile", "name": "圆孔" if circle else "异形孔",
                          "stage": "formed", "source": "formed-3d-hole", "through": True,
                          "xMm": round(bounds.center.x-box.center.x, 4), "yMm": round(bounds.center.y-box.center.y, 4),
                          "diameterMm": round(bounds.xlen, 4) if circle else 0,
                          "widthMm": round(bounds.xlen, 4), "heightMm": round(bounds.ylen, 4),
                          "areaMm2": round(area, 4), "perimeterMm": round(wire.Length(), 4),
                          "pointsMm": []})
            plugs.append(cq.Solid.extrudeLinear(wire, [], (0, 0, thickness)))
            break
    if not plugs:
        return shape, []
    closed = shape.fuse(*plugs).clean()
    delta = closed.Volume() - shape.Volume() - sum(p.Volume() for p in plugs)
    if not closed.isValid() or len(closed.Solids()) != 1 or abs(delta) > 1e-4:
        raise FormingError("后冲孔封料体积异常，须复核孔口与底部料厚。")
    return closed.Solids()[0], holes


def check_sidewalls(shape):
    for face in shape.Faces():
        if face.geomType() == "PLANE" and abs(face.normalAt().z) < 1e-6 and face.innerWires():
            raise FormingError("侧壁有开孔，需要单独设计侧冲或斜楔工位。")
        for edge in face.Edges():
            if edge.geomType() == "CIRCLE" and edge.IsClosed() and edge.BoundingBox().zlen > 1e-4:
                raise FormingError("检测到侧向圆孔，需要单独设计侧冲或斜楔工位。")


def separate_tools(formed, punch_blank, ejector_blank, die, gap, t):
    """
    封孔后的制品必须将两块钢料各分成上下两块，避免将贯通空隙错误地留作钢料
    """
    def split(blank, upper):
        pieces = blank.cut(formed).Solids()
        if len(pieces) != 2 or any(not p.isValid() for p in pieces):
            raise FormingError("制品不能完整分离工作钢料，请复核贯通孔、口沿、变截面与侧向倒扣。")
        pieces.sort(key=lambda p: p.BoundingBox().zmax)
        lo, hi = pieces
        if abs(hi.BoundingBox().zmax-blank.BoundingBox().zmax) > 1e-4 or abs(lo.BoundingBox().zmin-blank.BoundingBox().zmin) > 1e-4:
            raise FormingError("未找到连续的工作面，须重新确定拉深方向。")
        return hi if upper else lo

    punch, ejector = split(punch_blank, True), split(ejector_blank, False)
    radial, bottom = punch.distance(die), punch.distance(ejector)
    if abs(radial-gap) > 1e-4 or bottom < t-1e-4 or bottom > t+1e-4:
        raise FormingError(f"实测单边间隙 {radial:.4f} mm、底部最小间隙 {bottom:.4f} mm 与设计不符，须复核局部料厚和圆角。")
    height = formed.BoundingBox().zlen
    checks = []
    for stroke in (0, t*0.1, t*0.5, t, height*0.5, height+1):
        # 凸模先抽离，随后产品与顶件块同步顶出，最后制品脱离顶件块。
        up = (0, 0, stroke)
        lifted = formed.translate(up)
        volumes = [punch.translate(up).intersect(formed).Volume(), die.intersect(lifted).Volume(),
                   ejector.intersect(lifted).Volume(), die.intersect(ejector.translate(up)).Volume()]
        if max(volumes) > 1e-5:
            raise FormingError(f"轴向脱离 {stroke:.4f} mm 时存在实体重叠，须复核倒扣、侧向动作或分步拉深。")
        checks.append({"liftMm": round(stroke, 4), "maxOverlapMm3": round(max(volumes), 7)})
    return punch, ejector, {"method": "step-split", "punchFaces": len(punch.Faces()),
                            "ejectorFaces": len(ejector.Faces()), "formedFaces": len(formed.Faces()),
                            "measuredSideMm": round(radial, 4), "measuredBottomMm": round(bottom, 4),
                            "releaseChecks": checks}
