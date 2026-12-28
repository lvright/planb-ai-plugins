"""
识别直壁壳及有宽口沿、内台阶和筋位的复杂壳体，保留原始成型面
"""
import math

# 把口沿外法线转至动模侧 -Z。保留原坐标原点，排位时再平移到腔位。
ROTATIONS = {
    "-X": ((0, 1, 0), -90), "+X": ((0, 1, 0), 90),
    "-Y": ((1, 0, 0), 90), "+Y": ((1, 0, 0), -90),
    "-Z": ((1, 0, 0), 0), "+Z": ((1, 0, 0), 180),
}


def rim_direction(face):
    if face.geomType() != "PLANE" or len(face.innerWires()) != 1:
        return None
    normal = face.normalAt().toTuple()
    for index, value in enumerate(normal):
        if abs(value) > 1 - 1e-12:
            return ("+" if value > 0 else "-") + "XYZ"[index]
    return None


def shell_tools(cq, shape):
    box = shape.BoundingBox()
    if box.zlen < 1 or box.zlen > min(box.xlen, box.ylen):
        return None
    planes = [face for face in shape.Faces() if face.geomType() == "PLANE"]
    rims = [face for face in planes if rim_direction(face) == "-Z" and abs(face.Center().z - box.zmin) < 1e-5]
    if len(rims) != 1:
        return None
    rim = rims[0]
    inside = rim.innerWires()[0]
    opening = cq.Face.makeFromWires(inside).Area()
    area = opening + rim.Area()
    if opening < area * 0.65 or area < box.xlen * box.ylen * 0.5:
        return None
    floors = [face for face in planes if face.normalAt().z < -0.99999999
              and math.isclose(face.Area(), opening, rel_tol=1e-6)
              and 0.55 * box.zlen < face.Center().z - box.zmin < box.zlen - 0.1]
    if len(floors) != 1:
        return None
    depth = floors[0].Center().z - box.zmin
    outside = cq.Solid.extrudeLinear(rim.outerWire(), [], (0, 0, box.zlen))
    boss = cq.Solid.extrudeLinear(inside, [], (0, 0, depth))
    volume = shape.Volume()
    if not math.isclose(outside.Volume() - boss.Volume(), volume, rel_tol=1e-6):
        return None
    # 排除带筋、侧孔、斜壁、台阶以及恰好等体积的其它形状。
    if shape.cut(outside.cut(boss)).Volume() > max(volume * 1e-6, 1e-5):
        return None
    return outside, boss, area, depth


def profiled_rim(cq, shape):
    """
    用最宽完整环带定位分型，靠内外底面与体积分布排除环形平板和穿孔块
    """
    box = shape.BoundingBox()
    footprint = box.xlen * box.ylen
    height = box.zlen
    if (height < 1 or height > min(box.xlen, box.ylen)
            or shape.Center().z < box.zmin + 0.55 * height
            or shape.Volume() > 0.5 * height * footprint):
        return None
    planes = [f for f in shape.Faces() if f.geomType() == "PLANE" and abs(f.normalAt().z) > 0.999999]
    rings = []
    for face in planes:
        if not face.innerWires() or face.Center().z > box.zmin + 0.7 * height:
            continue
        area = cq.Face.makeFromWires(face.outerWire()).Area()
        if area < 0.5 * footprint:
            continue
        opening = max(cq.Face.makeFromWires(wire).Area() for wire in face.innerWires())
        if opening >= 0.6 * area:
            rings.append((area, face))
    if not rings:
        return None
    area, rim = max(rings, key=lambda pair: pair[0])
    z = rim.Center().z
    large = [f for f in planes if f.Center().z > max(z + 0.05 * height, box.zmin + 0.5 * height)
             and f.Area() > 0.025 * area]
    inside = [f for f in large if f.normalAt().z < 0]
    outside = [f for f in large if f.normalAt().z > 0]
    if not inside or not outside:
        return None
    floor = max(f.Center().z for f in inside)
    tops = [f for f in outside if f.Center().z > floor + 0.05]
    if not tops:
        return None
    top = max(tops, key=lambda f: f.Area()).Center().z
    wall = 2 * shape.Volume() / shape.Area()
    # 中间封口面只划分钢料归属，真实成型面均由完整制品布尔切出。
    return rim, {"method": "profiled", "partingPositionMm": round(max(0.0, z - box.zmin), 6),
                 "depthMm": round(floor - z, 6), "steelHeightMm": round(0.5 * (floor + top) - z, 6),
                 "projectedAreaMm2": round(area, 6), "wallEstimateMm": round(wall, 6)}


def align_shell(cq, shape, direction="auto"):
    if direction == "keep" or len(shape.Solids()) != 1:
        return shape, None
    box = shape.BoundingBox()
    spans = (box.xlen, box.ylen, box.zlen)
    # 先沿最短轴复核宽口沿，再用质量偏向、内外底面选开口侧，避免把横向沉孔当壳。
    axis = "XYZ"[spans.index(min(spans))]
    for sign in ("-", "+"):
        key = sign + axis
        rotation, angle = ROTATIONS[key]
        oriented = shape.rotate((0, 0, 0), rotation, angle) if angle else shape
        try:
            tools = shell_tools(cq, oriented)
            if tools:
                return oriented, {"sourceOpening": key, "opening": "-Z", "depthMm": round(tools[3], 6),
                                  "projectedAreaMm2": round(tools[2], 6)}
            profile = profiled_rim(cq, oriented)
            if profile:
                return oriented, {"sourceOpening": key, "opening": "-Z", **profile[1]}
        except Exception:
            continue
    return shape, None


def join_islands(stock, opposite):
    # 贯通孔会将钢料切为孤岛，必须接回另一模半，禁止仅取最大实体丢掉孔芯。
    if len(opposite) == 1:
        return stock[0]
    return stock[0].fuse(*opposite[1:])


def recessed_parting(cq, product, divider, dims):
    """
    外侧大台阶低于内部分界时，按各级完整外环降低分界，避免把凹底上方的型腔钢料连入型芯
    """
    height = dims["steelHeightMm"]
    wall = dims["wallEstimateMm"]
    cuts = []
    for f in product.Faces():
        if f.geomType() != "PLANE" or f.normalAt().z < 0.99999999:
            continue
        if not wall < f.Center().z < height or f.Area() < max(12 * wall ** 2, dims["projectedAreaMm2"] * 0.005):
            continue
        # 分界略埋入壁内。含孔台阶也须覆盖孔内区域，由完整制品决定最终孔芯归属。
        tool = cq.Solid.extrudeLinear(f.outerWire(), [], (0, 0, height))
        cuts.append(tool.translate((0, 0, -min(wall * 0.2, 0.24))))
    result = divider.cut(*cuts) if cuts else divider
    if not result.isValid() or not result.Solids():
        raise ValueError("阶梯分型不闭合，请按局部台阶设计镶拼面")
    return result, len(cuts)


def shoulder_tools(cq, product, dims):
    """
    按阶梯孔和凹槽的上向沉肩分配钢料。跨越主分型面的深孔须向下延伸，避免把朝上的肩面留给型芯
    """
    height = dims["steelHeightMm"]
    wall = dims["wallEstimateMm"]
    tools = []
    seats = []
    for face in product.Faces():
        if face.geomType() != "PLANE" or face.normalAt().z < 0.99999999:
            continue
        z = face.Center().z
        wires = face.innerWires()
        if z >= height or len(wires) != 1 or abs(z) < 1e-5:
            continue
        outline = face.outerWire()
        area = cq.Face.makeFromWires(outline).Area()
        if area > 0.1 * dims["projectedAreaMm2"] or face.Area() < wall * wall:
            continue
        seats.append((z, outline, wires[0], area))

    def extend(wire, z, bottom):
        tool = cq.Solid.extrudeLinear(wire, [], (0, 0, height - bottom + 0.1))
        tools.append(tool.translate((0, 0, bottom - z)))

    for z, outline, _, area in seats:
        if z > 0:
            extend(outline, z, z - 0.55 * wall)
            continue
        # 仅处理投影完全落在上层孔口内的下沉台阶。其余负高程凹面可能为侧抽倒扣。
        for top, _, mouth, _ in seats:
            if top <= 0:
                continue
            pocket = cq.Face.makeFromWires(mouth)
            lower = cq.Face.makeFromWires(outline).translate((0, 0, top - z))
            if lower.cut(pocket).Area() > area * 1e-6:
                continue
            extend(mouth, top, -min(0.2, wall * 0.2))
            extend(outline, z, z - 0.925 * wall)
            break
    return tools


def split_profiled_steel(cq, blanks, profiles, verification):
    """
    按环带内缩面分配两模半钢料，再用每腔的完整制品生成全部工作面
    """
    if not profiles:
        return
    core_id, core = blanks["core"]
    cavity_id, cavity = blanks["cavity"]
    for index, product in enumerate(profiles, 1):
        profile = profiled_rim(cq, product)
        if not profile:
            raise ValueError("未能重认产品的完整分型环带，请核对产品模型和开口方向")
        rim, dims = profile
        if abs(rim.Center().z) > 1e-5:
            raise ValueError("环带与分型面不重合，请重新确认开口方向和分型高度")
        factor = 1.5 if dims["partingPositionMm"] > 0.01 else 0.5
        inset = rim.outerWire().offset2D(-factor * dims["wallEstimateMm"])
        if len(inset) != 1 or not inset[0].IsClosed():
            raise ValueError("环带内缩产生多个分支，请拆分镶件或调整分型线")
        divider = cq.Solid.extrudeLinear(inset[0], [], (0, 0, dims["steelHeightMm"]))
        divider, steps = recessed_parting(cq, product, divider, dims)
        core_stock = core.fuse(divider)
        cavity_stock = cavity.cut(divider)
        shoulders = shoulder_tools(cq, product, dims)
        if shoulders:
            core_stock = core_stock.cut(*shoulders)
            cavity_stock = cavity_stock.fuse(*shoulders)
            if not core_stock.isValid() or not cavity_stock.isValid():
                raise ValueError("沉肩分型钢料无效，请复核阶梯孔与封胶面")
        lower = sorted(core_stock.cut(product).Solids(), key=lambda s: -s.Volume())
        upper = sorted(cavity_stock.cut(product).Solids(), key=lambda s: -s.Volume())
        if not lower or not upper:
            raise ValueError("钢料被完全切除，请复核镶件外形与厚度")
        formed_core, formed_cavity = join_islands(lower, upper), join_islands(upper, lower)
        if any(len(s.Solids()) != 1 or not s.isValid() for s in (formed_core, formed_cavity)):
            raise ValueError("存在无法连接到模半的孤立钢料，需要独立镶件或抽芯机构")
        net_added = formed_core.Volume() - core.Volume()
        removed = cavity.Volume() - formed_cavity.Volume()
        delta = abs(removed - net_added - product.Volume())
        # 自由曲面切分前后的数值积分略有差异，另用实体求交验证局部残留和模半互穿。
        if delta > max(1e-4, product.Volume() * 5e-5):
            raise ValueError("型芯、型腔与产品的体积不守恒，差值 %.5f mm³，请复核分型和钢料余量" % delta)
        if formed_core.intersect(formed_cavity).Volume() > 1e-4:
            raise ValueError("分型后两侧钢料相交，请复核分型线")
        box = product.BoundingBox()
        for key, body, change in ((core_id, formed_core, net_added), (cavity_id, formed_cavity, -removed)):
            residual = body.intersect(product).Volume()
            if residual > 1e-4:
                raise ValueError("分型后钢料与制品仍有重叠，请复核局部成型面")
            row = {"partId": key, "cavity": index, "method": "profiled", "recesses": steps,
                   "shoulderTools": len(shoulders), "residualMm3": round(residual, 8),
                   "balanceErrorMm3": round(delta, 6), "productMm3": round(product.Volume(), 6),
                   "spanXMm": round(box.xlen, 6), "spanYMm": round(box.ylen, 6),
                   "depthMm": round(body.BoundingBox().zmax if key == core_id else box.zmax, 6),
                   "netAddedMm3": round(change, 6)}
            if key == core_id:
                row["addedMm3"] = round(core_stock.Volume() - core.Volume(), 6)
            else:
                row["removedMm3"] = round(removed, 6)
            verification["checks"].append(row)
        core, cavity = formed_core, formed_cavity
    blanks.update(core=(core_id, core), cavity=(cavity_id, cavity))
