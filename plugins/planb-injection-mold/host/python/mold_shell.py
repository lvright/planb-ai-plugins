"""
识别有完整口沿、平底和直壁的单腔壳。通过实体差集复核形状，不能只凭短边或轮廓尺寸判定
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


def align_shell(cq, shape, direction="auto"):
    if direction == "keep" or len(shape.Solids()) != 1:
        return shape, None
    try:
        candidates = {rim_direction(face) for face in shape.Faces()} - {None}
        for axis in sorted(candidates):
            rotation, angle = ROTATIONS[axis]
            oriented = shape.rotate((0, 0, 0), rotation, angle) if angle else shape
            tools = shell_tools(cq, oriented)
            if tools:
                return oriented, {"sourceOpening": axis, "opening": "-Z", "depthMm": round(tools[3], 6),
                                  "projectedAreaMm2": round(tools[2], 6)}
    except Exception:
        # 不能证明是直壁壳时不改变坐标系。
        pass
    return shape, None
