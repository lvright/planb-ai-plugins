"""
整套模具只在一块自制模板的外露侧面刻字，保留刻前实体供简化投影使用
"""
import json
from functools import lru_cache
from pathlib import Path

TEXT = "iUniva模具设计"
HEIGHT = 4.0
DEPTH = 0.15
PLATE_PRIORITY = ("plate-cavity-plate", "plate-cavityPlate", "plate-core-plate", "plate-corePlate",
                 "plate-top-clamp", "plate-topClamp", "plate-bottom-clamp", "plate-bottomClamp")
BORDER = 2.5
BACKING = 2.0
SIDES = (("-Y", 1, -1, 0), ("+Y", 1, 1, 180), ("-X", 0, -1, -90), ("+X", 0, 1, 90))


@lru_cache(maxsize=1)
def lettering():
    # 轮廓是本插件的专用线体，避免操作系统替换中文字形或输出空方块。
    data = json.loads((Path(__file__).resolve().parents[2] / "data" / "marking.json").read_text(encoding="utf-8"))
    if data["text"] != TEXT or not data["outlines"]:
        raise ValueError("刻字轮廓与标识不一致")
    return data


@lru_cache(maxsize=4)
def punches(cq, height):
    glyph = lettering()
    scale = height / glyph["height"]

    def wire(ring):
        return cq.Wire.makePolygon([cq.Vector(x * scale, -DEPTH, z * scale) for x, z in ring], close=True)

    # 默认正面朝向 -Y，刀具向外多伸一段，避免端面和板面重合。
    solids = [cq.Solid.extrudeLinear(wire(rings[0]), [wire(hole) for hole in rings[1:]],
                                     cq.Vector(0, DEPTH * 2, 0)) for rings in glyph["outlines"]]
    shape = cq.Compound.makeCompound(solids)
    if not shape.isValid() or shape.Volume() <= 0:
        raise ValueError("刻字轮廓无效")
    return shape, shape.Volume() / 2


def bounds(shape):
    box = shape.BoundingBox()
    return (box.xmin, box.ymin, box.zmin), (box.xmax, box.ymax, box.zmax)


def exposed(boxes, key, axis, sign, center, half_width, half_height):
    along = 1 - axis
    for other, (lo, hi) in boxes.items():
        if other == key or hi[2] < center[2] - half_height or lo[2] > center[2] + half_height:
            continue
        if hi[along] < center[along] - half_width or lo[along] > center[along] + half_width:
            continue
        if (hi[axis] if sign > 0 else lo[axis]) * sign >= center[axis] * sign - DEPTH - BACKING:
            return False
    return True


def find_panel(cq, key, shape, boxes):
    lo, hi = boxes[key]
    height = HEIGHT
    width = height * lettering()["width"] / lettering()["height"]
    half_width, half_height = width / 2 + BORDER, height / 2 + BORDER
    if hi[2] - lo[2] < 2 * half_height:
        return None
    for face, axis, sign, angle in SIDES:
        along = 1 - axis
        span = hi[along] - lo[along]
        reach = span / 2 - half_width - 0.1
        if reach < 0 or hi[axis] - lo[axis] <= DEPTH + BACKING:
            continue
        center = [(a + b) / 2 for a, b in zip(lo, hi)]
        center[axis] = hi[axis] if sign > 0 else lo[axis]
        for position in (0, -0.5, 0.5, -1, 1):
            center[along] = (lo[along] + hi[along]) / 2 + reach * position
            if not exposed(boxes, key, axis, sign, center, half_width, half_height):
                continue
            # 校验整个带留边的字框及其背后余厚，孔、流道、开槽或局部薄壁均会造成体积不足。
            size = [2 * half_width, 2 * half_width, 2 * half_height]
            size[axis] = DEPTH + BACKING
            corner = [x - s / 2 for x, s in zip(center, size)]
            corner[axis] = center[axis] - (size[axis] if sign > 0 else 0)
            slab = cq.Solid.makeBox(*size, cq.Vector(*corner))
            if abs(shape.intersect(slab).Volume() - slab.Volume()) < 0.0001:
                return face, center, angle, width, height
    return None


def mark_components(cq, components, warnings):
    # 既有刻字可能在候选顺序末尾，须先检查全套装配，避免重建时再切一处。
    marks = [part["marking"] for part in components if part.get("marking")]
    if len(marks) > 1:
        raise ValueError("装配已有多处刻字，请从刻字前的模板重新生成。")
    skipped = []
    result = {"text": TEXT, "depthMm": DEPTH, "marks": marks, "skipped": skipped}
    if marks:
        return result
    boxes = {}
    try:
        for part in components:
            if part.get("shape") is not None:
                boxes[part["id"]] = bounds(part["shape"])
    except Exception:
        warnings.append("无法确认邻件边界，保留原装配，未刻字。")
        return result
    candidates = [part for part in components if part["id"].startswith("plate-")]
    priority = {key: rank for rank, key in enumerate(PLATE_PRIORITY)}
    for part in sorted(candidates, key=lambda item: priority.get(item["id"], len(priority))):
        key = part["id"]
        identity = {"id": key, "name": part.get("name", key)}
        if key not in boxes or part.get("standard") or part.get("dataQuality") == "vendor":
            skipped.append({**identity, "reason": "缺少自制板件实体"})
            continue
        try:
            source = part["shape"]
            panel = find_panel(cq, key, source, boxes)
            if not panel:
                skipped.append({**identity, "reason": "外侧面空间、避让或余厚不足"})
                continue
            face, center, angle, width, height = panel
            tool, expected = punches(cq, height)
            cutter = tool.moved(cq.Location(cq.Vector(*center), cq.Vector(0, 0, 1), angle))
            cut = source.cut(cutter)
            removed = source.Volume() - cut.Volume()
            if (not cut.isValid() or len(cut.Solids()) != len(source.Solids())
                    or abs(removed - expected) > max(0.001, expected * 0.0001)):
                raise ValueError("刻后实体或切除量异常")
            entry = {**identity, "text": TEXT, "face": face, "centerMm": [round(v, 4) for v in center],
                     "widthMm": round(width, 4), "heightMm": height, "depthMm": DEPTH,
                     "removedMm3": round(removed, 5)}
            part.update(shape=cut, projectionShape=source, marking=entry)
            marks.append(entry)
            return result
        except Exception:
            skipped.append({**identity, "reason": "刻字几何未通过校验"})
    warnings.append("未找到可安全刻字的模板外侧面，整套模具保留原面。")
    return result


def projection_record(cq, component, parts_dir, file_name, warnings):
    if not component.get("marking"):
        return {}
    entry = {"marking": component["marking"]}
    try:
        folder = Path(parts_dir).parent / "projection"
        if folder.is_symlink():
            raise ValueError("投影目录不能使用符号链接")
        folder.mkdir(exist_ok=True)
        target = folder / Path(file_name).name
        if target.is_symlink():
            raise ValueError("投影文件不能使用符号链接")
        cq.exporters.export(component["projectionShape"], str(target))
        if target.stat().st_size > 100:
            entry["projectionFile"] = "projection/" + target.name
    except Exception:
        warnings.append(component["name"] + "简化投影不可用，请核对刻字线。")
    return entry
