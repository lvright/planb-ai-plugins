"""
加工计划生成

把模具设计展开成加工级特征与标准件布局：模板自下而上定位、镶件沉台、导柱导套、
回针顶针、KO 孔、螺钉沉头、冷却钻孔、浇注与滑块。计划只做几何与孔系推导，不生成
实体；mold_assembly.py 导入同一份计划切板与建标准件，保证计划、装配与报告一致

协议
    python3 mold_machining.py --input design.json --output plan.json
    input 为设计方案（或 {design, options} 请求），输出为加工计划（或结果信封）
    退出码 0 成功 / 1 可读错误 / 2 环境依赖不足
"""
import json
import math
import os
import re
import sys

SCHEMA = "fabbox-mold/machining/v1"
EXIT_OK = 0
EXIT_ERROR = 1
EXIT_DEPENDENCY = 2

PLATE_FALLBACKS = [
    {"id": "bottom-clamp", "name": "动模座板", "role": "clamp"},
    {"id": "ejector-retainer", "name": "顶针固定板", "role": "ejector"},
    {"id": "ejector-plate", "name": "顶针推板", "role": "ejector"},
    {"id": "spacer", "name": "方铁（垫块）", "role": "spacer"},
    {"id": "support-plate", "name": "支承板", "role": "support"},
    {"id": "core-plate", "name": "动模板（B 板）", "role": "core"},
    {"id": "cavity-plate", "name": "定模板（A 板）", "role": "cavity"},
    {"id": "top-clamp", "name": "定模座板（面板）", "role": "clamp"},
]
PLATE_FALLBACK_THICKNESS = {
    "bottom-clamp": 25,
    "ejector-retainer": 20,
    "ejector-plate": 25,
    "spacer": 60,
    "support-plate": 50,
    "core-plate": 40,
    "cavity-plate": 40,
    "top-clamp": 25,
}
PLATE_EDGE_MM = 20
INSERT_FIT_CLEARANCE_MM = 0.02
HOLE_CLEARANCE_MM = 0.16
THREAD_HOLE_CLEARANCE_MM = 0.1
FITTING_THREAD_DIA_MM = 16.0
FITTING_BORE_DEPTH_MM = 12.0
MIN_COOLING_BORE_LENGTH_MM = 15.0
MAX_COOLING_BORES_PER_CIRCUIT = 30
COOLING_OBSTACLE_MARGIN_MM = 1.0


class PlanError(RuntimeError):
    """
    可读的加工计划错误
    """


def read_json(path):
    with open(path, "r", encoding="utf-8") as handle:
        return json.load(handle)


def write_json(path, payload):
    directory = os.path.dirname(os.path.abspath(path))
    if directory:
        os.makedirs(directory, exist_ok=True)
    with open(path, "w", encoding="utf-8") as handle:
        json.dump(payload, handle, ensure_ascii=False)


def notify(message):
    try:
        print("[mold-machining] " + str(message), file=sys.stderr)
    except Exception:
        pass


def finite(value, fallback=0.0):
    try:
        number = float(value)
    except (TypeError, ValueError):
        return fallback
    if not math.isfinite(number):
        return fallback
    return number


def clamp(value, low, high, fallback=None):
    base = finite(value, low if fallback is None else fallback)
    return max(low, min(high, base))


def round_n(value, digits=2):
    return round(finite(value), digits)


def text_of(value, fallback=""):
    text = str(value or "").strip()
    return text if text else fallback


def first_number(pattern, source, fallback=0.0):
    match = re.search(pattern, str(source or ""))
    if not match:
        return fallback
    try:
        return finite(match.group(1), fallback)
    except (TypeError, ValueError):
        return fallback


def build_layout(design, warnings):
    mold_base = design.get("moldBase") if isinstance(design.get("moldBase"), dict) else {}
    width = max(60.0, finite(mold_base.get("wMm"), 200.0))
    length = max(60.0, finite(mold_base.get("lMm"), 250.0))
    source_plates = mold_base.get("plates") if isinstance(mold_base.get("plates"), list) else []
    plate_stack = mold_base.get("plateStack") if isinstance(mold_base.get("plateStack"), dict) else {}
    entries = []
    if source_plates:
        for item in source_plates:
            if not isinstance(item, dict):
                continue
            plate_id = text_of(item.get("id"), "plate-" + str(len(entries) + 1))
            thickness = finite(item.get("thicknessMm"), 0.0)
            if thickness <= 0:
                continue
            entries.append({
                "id": plate_id,
                "name": text_of(item.get("name"), plate_id),
                "role": text_of(item.get("role"), ""),
                "thickness": thickness,
                "width": max(60.0, finite(item.get("wMm"), width)),
                "length": max(60.0, finite(item.get("lMm"), length)),
                "material": text_of(item.get("material"), text_of(mold_base.get("material"), "S50C")),
            })
    if not entries:
        warnings.append("设计方案缺少模板清单，加工计划按标准八板模架默认尺寸推导")
        for item in PLATE_FALLBACKS:
            thickness = finite(plate_stack.get(item["id"].replace("-", "") + "Mm"), 0.0)
            if thickness <= 0:
                thickness = PLATE_FALLBACK_THICKNESS.get(item["id"], 30.0)
            entries.append({
                "id": item["id"],
                "name": item["name"],
                "role": item["role"],
                "thickness": thickness,
                "width": width,
                "length": length,
                "material": text_of(mold_base.get("material"), "S50C"),
            })
    cursor = 0.0
    for entry in entries:
        entry["zBottom"] = round_n(cursor, 3)
        entry["zTop"] = round_n(cursor + entry["thickness"], 3)
        cursor += entry["thickness"]
    core_index = -1
    cavity_index = -1
    for index, entry in enumerate(entries):
        if entry["role"] == "core" and core_index < 0:
            core_index = index
        if entry["role"] == "cavity" and cavity_index < 0:
            cavity_index = index
    if core_index < 0:
        for index, entry in enumerate(entries):
            if "core" in entry["id"] and core_index < 0:
                core_index = index
    if cavity_index < 0:
        for index, entry in enumerate(entries):
            if "cavity" in entry["id"] and cavity_index < 0:
                cavity_index = index
    if core_index < 0:
        core_index = max(0, len(entries) - 2)
        warnings.append("模架缺少 B 板角色定义，分型面按倒数第二块板顶面处理")
    if cavity_index < 0:
        cavity_index = min(len(entries) - 1, core_index + 1)
        warnings.append("模架缺少 A 板角色定义，型腔板按 B 板上一块处理")
    shift = -entries[core_index]["zTop"]
    for entry in entries:
        entry["zBottom"] = round_n(entry["zBottom"] + shift, 3)
        entry["zTop"] = round_n(entry["zTop"] + shift, 3)
    cavity_plate = entries[cavity_index]
    if abs(cavity_plate["zBottom"]) > 0.01:
        warnings.append("分型面按 B 板顶面定义为 Z=0，A 板底面与分型面不重合（相差 "
                        + str(round_n(cavity_plate["zBottom"], 2)) + " mm）")
    plates = []
    for entry in entries:
        plates.append({
            "id": entry["id"],
            "name": entry["name"],
            "role": entry["role"],
            "zBottomMm": entry["zBottom"],
            "zTopMm": entry["zTop"],
            "thicknessMm": round_n(entry["thickness"], 2),
            "widthMm": round_n(entry["width"], 2),
            "lengthMm": round_n(entry["length"], 2),
        })
    return {
        "widthMm": round_n(width, 2),
        "lengthMm": round_n(length, 2),
        "heightMm": round_n(cursor, 2),
        "partingZ": 0.0,
        "plates": plates,
    }


def find_plate(layout, role=None, plate_id=None, contains=None):
    for plate in layout["plates"]:
        if role is not None and plate["role"] != role:
            continue
        if plate_id is not None and plate["id"] != plate_id:
            continue
        if contains is not None and contains not in plate["id"]:
            continue
        return plate
    return None


def cavity_instances(design):
    cavity = design.get("cavity") if isinstance(design.get("cavity"), dict) else {}
    source = cavity.get("instances") if isinstance(cavity.get("instances"), list) else []
    instances = []
    for item in source:
        if not isinstance(item, dict):
            continue
        instances.append({
            "label": text_of(item.get("label"), "C" + str(len(instances) + 1)),
            "cxMm": round_n(item.get("cxMm"), 3),
            "cyMm": round_n(item.get("cyMm"), 3),
            "rotationDeg": round_n(item.get("rotationDeg"), 2),
        })
    if not instances:
        instances.append({"label": "C1", "cxMm": 0.0, "cyMm": 0.0, "rotationDeg": 0.0})
    return instances[:8]


def build_inserts(design, layout, warnings):
    cavity_plate = find_plate(layout, role="cavity")
    core_plate = find_plate(layout, role="core")
    if cavity_plate is None or core_plate is None:
        warnings.append("模架缺少 A/B 板，加工计划按无镶件处理")
        return [], True
    source = design.get("inserts") if isinstance(design.get("inserts"), list) else []
    entries = {}
    for item in source:
        if isinstance(item, dict) and item.get("kind") in ("cavity", "core"):
            entries[item.get("kind")] = item
    if not entries:
        warnings.append("设计方案没有镶件定义，按 A/B 板直接加工处理")
        return [], True
    integral = False
    planned = []
    for kind, plate in (("cavity", cavity_plate), ("core", core_plate)):
        item = entries.get(kind)
        if not isinstance(item, dict):
            warnings.append("设计方案缺少" + ("型腔" if kind == "cavity" else "型芯") + "镶件定义，按模板直接加工处理")
            integral = True
            continue
        size = item.get("size") if isinstance(item.get("size"), dict) else {}
        size_x = finite(size.get("xMm"), plate["widthMm"] - PLATE_EDGE_MM * 2)
        size_y = finite(size.get("yMm"), plate["lengthMm"] - PLATE_EDGE_MM * 2)
        size_z = finite(size.get("zMm"), plate["thicknessMm"] * 0.6)
        max_x = plate["widthMm"] - PLATE_EDGE_MM * 2
        max_y = plate["lengthMm"] - PLATE_EDGE_MM * 2
        if size_x > max_x:
            size_x = round_n(max_x, 1)
            warnings.append((item.get("name") or kind) + "宽度超过模板可用范围，按 " + str(size_x) + " mm 收窄")
        if size_y > max_y:
            size_y = round_n(max_y, 1)
            warnings.append((item.get("name") or kind) + "长度超过模板可用范围，按 " + str(size_y) + " mm 收窄")
        size_x = max(24.0, size_x)
        size_y = max(24.0, size_y)
        size_z = max(12.0, size_z)
        if size_z >= plate["thicknessMm"] - 0.5:
            integral = True
            warnings.append((item.get("name") or kind) + "厚度达到模板厚度，按模板直接加工处理")
            continue
        flange_margin = clamp(round_n(size_x * 0.06, 1), 6.0, 20.0)
        flange_z = clamp(round_n(size_z * 0.35, 1), 6.0, 12.0)
        body_z = round_n(size_z - flange_z, 2)
        backing = round_n(plate["thicknessMm"] - size_z, 2)
        if backing < 3.0:
            warnings.append((item.get("name") or kind) + "背面余量仅 " + str(backing) + " mm，加工时需注意变形")
        flange_x = round_n(size_x + flange_margin * 2, 2)
        flange_y = round_n(size_y + flange_margin * 2, 2)
        center_z = round_n(size_z / 2.0 if kind == "cavity" else -size_z / 2.0, 2)
        insert_id = text_of(item.get("id"), kind)
        planned.append({
            "id": insert_id,
            "kind": kind,
            "side": "cavity" if kind == "cavity" else "core",
            "name": text_of(item.get("name"), "型腔镶件" if kind == "cavity" else "型芯镶件"),
            "size": {"xMm": round_n(size_x, 2), "yMm": round_n(size_y, 2), "zMm": round_n(size_z, 2)},
            "flange": {"xMm": flange_x, "yMm": flange_y, "zMm": flange_z},
            "body": {"xMm": round_n(size_x, 2), "yMm": round_n(size_y, 2), "zMm": body_z},
            "center": {"xMm": 0.0, "yMm": 0.0, "zMm": center_z},
            "pocket": {
                "plateId": plate["id"],
                "body": {
                    "xMm": round_n(size_x + INSERT_FIT_CLEARANCE_MM, 2),
                    "yMm": round_n(size_y + INSERT_FIT_CLEARANCE_MM, 2),
                    "zMm": body_z,
                },
                "flange": {
                    "xMm": round_n(flange_x + INSERT_FIT_CLEARANCE_MM, 2),
                    "yMm": round_n(flange_y + INSERT_FIT_CLEARANCE_MM, 2),
                    "zMm": flange_z,
                },
                "backingMm": backing,
            },
            "instances": [{"label": "整块", "cxMm": 0.0, "cyMm": 0.0}],
        })
    if integral:
        warnings.append("镶件按模板直接加工（integral），加工计划不单列镶件与大件沉台")
        return [], True
    return planned, False


def build_guide_pins(design, layout, warnings):
    mold_base = design.get("moldBase") if isinstance(design.get("moldBase"), dict) else {}
    guide = mold_base.get("guide") if isinstance(mold_base.get("guide"), dict) else {}
    dia = clamp(finite(guide.get("pinDiaMm"), 20.0), 10.0, 40.0)
    core_plate = find_plate(layout, role="core")
    cavity_plate = find_plate(layout, role="cavity")
    support_plate = find_plate(layout, role="support")
    top_clamp = None
    for plate in layout["plates"]:
        if plate["role"] == "clamp":
            top_clamp = plate
    if core_plate is None or cavity_plate is None or top_clamp is None:
        warnings.append("模架缺少 B 板/A 板/面板，加工计划省略导柱")
        return [], []
    offset = clamp(round_n(dia * 1.5, 1), 20.0, min(layout["widthMm"], layout["lengthMm"]) / 2.0 - dia * 2.0)
    half_width = layout["widthMm"] / 2.0
    half_length = layout["lengthMm"] / 2.0
    positions = [
        (round_n(half_width - offset, 2), round_n(half_length - offset, 2)),
        (round_n(-half_width + offset, 2), round_n(half_length - offset, 2)),
        (round_n(half_width - offset, 2), round_n(-half_length + offset, 2)),
        (round_n(-half_width + offset, 2), round_n(-half_length + offset, 2)),
    ]
    head_dia = round_n(dia * 1.5, 1)
    head_thickness = clamp(round_n(dia * 0.5, 1), 8.0, 12.0)
    if support_plate is not None:
        head_thickness = min(head_thickness, max(6.0, support_plate["thicknessMm"] - 6.0))
    shaft_length = round_n(top_clamp["zTopMm"] - core_plate["zBottomMm"], 2)
    plates = []
    start_index = None
    end_index = None
    for index, plate in enumerate(layout["plates"]):
        if plate["id"] == core_plate["id"]:
            start_index = index
        if plate["id"] == top_clamp["id"]:
            end_index = index
    if start_index is None or end_index is None or end_index <= start_index:
        warnings.append("导柱跨板范围无法由模板顺序推导，加工计划省略导柱")
        return [], []
    for index in range(start_index, end_index + 1):
        plate = layout["plates"][index]
        if plate["id"] == core_plate["id"]:
            fit = "press"
        elif plate["id"] == cavity_plate["id"]:
            fit = "bushing"
        else:
            fit = "clearance"
        plates.append({"plateId": plate["id"], "fit": fit, "depthMm": round_n(plate["thicknessMm"], 2)})
    pins = []
    for index, position in enumerate(positions):
        pins.append({
            "id": "GP-" + str(index + 1),
            "xMm": position[0],
            "yMm": position[1],
            "diaMm": round_n(dia, 2),
            "shaftLengthMm": shaft_length,
            "headDiaMm": head_dia,
            "headThicknessMm": head_thickness,
            "plates": plates,
        })
    return pins, positions


def build_guide_bushings(layout, guide_pins, warnings):
    if not guide_pins:
        return []
    cavity_plate = find_plate(layout, role="cavity")
    if cavity_plate is None:
        warnings.append("模架缺少 A 板，加工计划省略导套")
        return []
    bushings = []
    for index, pin in enumerate(guide_pins):
        dia = finite(pin.get("diaMm"), 20.0)
        head_thickness = clamp(round_n(dia * 0.4, 1), 6.0, 10.0)
        head_thickness = min(head_thickness, max(4.0, cavity_plate["thicknessMm"] - 8.0))
        bushings.append({
            "id": "GB-" + str(index + 1),
            "xMm": pin["xMm"],
            "yMm": pin["yMm"],
            "boreDiaMm": round_n(dia + HOLE_CLEARANCE_MM, 2),
            "outerDiaMm": round_n(dia + 8.0, 2),
            "lengthMm": round_n(cavity_plate["thicknessMm"], 2),
            "headDiaMm": round_n(dia + 16.0, 2),
            "headThicknessMm": head_thickness,
            "plateId": cavity_plate["id"],
        })
    return bushings


def build_return_pins(layout, guide_pin_dia, warnings):
    ejector_plates = [plate for plate in layout["plates"] if plate["role"] == "ejector"]
    if not ejector_plates:
        warnings.append("模架缺少顶针板，加工计划省略回针")
        return []
    retainer = find_plate(layout, contains="retainer") or ejector_plates[0]
    core_plate = find_plate(layout, role="core")
    if core_plate is None:
        warnings.append("模架缺少 B 板，加工计划省略回针")
        return []
    return_dia = max(12.0, finite(guide_pin_dia, 20.0) - 6.0)
    half_width = layout["widthMm"] / 2.0
    half_length = layout["lengthMm"] / 2.0
    spread = max(24.0, min(layout["widthMm"], layout["lengthMm"]) * 0.18)
    offset = clamp(round_n(return_dia * 1.5, 1), 20.0, min(layout["widthMm"], layout["lengthMm"]) / 2.0 - return_dia * 2.0)
    rx = round_n(half_width - offset - spread, 2)
    ry = round_n(half_length - offset - spread, 2)
    rx = max(return_dia * 2.0, rx)
    ry = max(return_dia * 2.0, ry)
    positions = [
        (rx, ry), (-rx, ry), (rx, -ry), (-rx, -ry),
    ]
    z_bottom = min(plate["zBottomMm"] for plate in ejector_plates)
    z_top = 0.0
    length = round_n(z_top - z_bottom, 2)
    plate_ids = []
    for plate in layout["plates"]:
        if plate["zBottomMm"] >= z_bottom - 0.01 and plate["zTopMm"] <= z_top + 0.01:
            plate_ids.append(plate["id"])
    if retainer["id"] not in plate_ids and retainer["zBottomMm"] >= z_bottom - 0.01:
        plate_ids.insert(0, retainer["id"])
    pins = []
    for index, position in enumerate(positions):
        pins.append({
            "id": "RP-" + str(index + 1),
            "xMm": position[0],
            "yMm": position[1],
            "diaMm": round_n(return_dia, 2),
            "lengthMm": length,
            "plateIds": plate_ids,
        })
    return pins


def mid_edge_positions(width, length, margin_x, margin_y):
    half_width = width / 2.0
    half_length = length / 2.0
    return [
        (0.0, round_n(half_length - margin_y, 2)),
        (0.0, round_n(-half_length + margin_y, 2)),
        (round_n(half_width - margin_x, 2), 0.0),
        (round_n(-half_width + margin_x, 2), 0.0),
    ]


def pocket_clamp_value(value, pocket_half, screw_radius, layout_half):
    if pocket_half is None or pocket_half <= 0:
        return round_n(value, 2)
    minimum = pocket_half + screw_radius + 1.0
    maximum = layout_half - screw_radius - 3.0
    magnitude = max(minimum, min(maximum, abs(finite(value))))
    return round_n(math.copysign(magnitude, finite(value, 1.0)), 2)


def build_screws(design, layout, inserts, warnings):
    mold_base = design.get("moldBase") if isinstance(design.get("moldBase"), dict) else {}
    spec = text_of(mold_base.get("screwSpec"), "M10")
    thread_dia = clamp(first_number(r"M\s*(\d+(?:\.\d+)?)", spec, 10.0), 6.0, 24.0)
    head_dia = round_n(thread_dia * 1.6, 1)
    head_depth = round_n(thread_dia * 1.0, 1)
    thread_depth_base = round_n(thread_dia * 1.5, 1)
    pocket_by_plate = {}
    for insert in inserts:
        pocket_by_plate[insert["pocket"]["plateId"]] = {
            "halfX": finite(insert["flange"]["xMm"]) / 2.0,
            "halfY": finite(insert["flange"]["yMm"]) / 2.0,
            "sizeZ": finite(insert["size"]["zMm"]),
            "opening": "bottom" if insert["kind"] == "cavity" else "top",
        }
    top_clamp = None
    for plate in layout["plates"]:
        if plate["role"] == "clamp":
            top_clamp = plate
    core_plate = find_plate(layout, role="core")
    support_plate = find_plate(layout, role="support")
    retainer = find_plate(layout, contains="retainer")
    ejector_plate = find_plate(layout, contains="ejector-plate")
    if ejector_plate is None:
        for plate in layout["plates"]:
            if plate["role"] == "ejector" and plate["id"] != (retainer or {}).get("id"):
                ejector_plate = plate
    groups = []
    if top_clamp is not None:
        cavity_plate = find_plate(layout, role="cavity")
        if cavity_plate is not None:
            groups.append({
                "key": "TC",
                "from": top_clamp,
                "to": cavity_plate,
                "clearance": [top_clamp["id"]],
                "positions": mid_edge_positions(layout["widthMm"], layout["lengthMm"], 25.0, 25.0),
                "clampPlate": None,
            })
    if core_plate is not None and support_plate is not None:
        groups.append({
            "key": "CS",
            "from": core_plate,
            "to": support_plate,
            "clearance": [core_plate["id"]],
            "positions": mid_edge_positions(layout["widthMm"], layout["lengthMm"], 18.0, 20.0),
            "clampPlate": core_plate,
        })
    if retainer is not None and ejector_plate is not None:
        groups.append({
            "key": "ER",
            "from": retainer,
            "to": ejector_plate,
            "clearance": [retainer["id"]],
            "positions": mid_edge_positions(layout["widthMm"], layout["lengthMm"], 25.0, 25.0),
            "clampPlate": None,
        })
    if len(groups) < 3:
        warnings.append("可用于板叠连接的模板不足，螺钉只生成 " + str(len(groups)) + " 组")
    screws = []
    index = 0
    for group in groups:
        from_plate = group["from"]
        to_plate = group["to"]
        downward = (to_plate["zBottomMm"] + to_plate["zTopMm"]) < (from_plate["zBottomMm"] + from_plate["zTopMm"])
        thread_depth = thread_depth_base
        pocket = pocket_by_plate.get(to_plate["id"])
        if pocket is not None:
            entry_face = "top" if downward else "bottom"
            if entry_face != pocket["opening"]:
                available = to_plate["thicknessMm"] - pocket["sizeZ"]
                thread_depth = round_n(min(thread_depth_base, max(4.0, available - 1.0)), 2)
            else:
                warnings.append("螺钉从镶件沉台开口侧进入 " + to_plate["name"] + "，螺纹深度受限")
                thread_depth = round_n(max(4.0, thread_depth_base * 0.5), 2)
        length = round_n(head_depth + (from_plate["thicknessMm"] - head_depth) + thread_depth, 2)
        clamp_plate = group.get("clampPlate")
        clamp_pocket = pocket_by_plate.get(clamp_plate["id"]) if clamp_plate is not None else None
        screw_radius = head_dia / 2.0
        for position in group["positions"]:
            x = finite(position[0])
            y = finite(position[1])
            if clamp_pocket is not None:
                if abs(x) < 0.01:
                    y = pocket_clamp_value(y, clamp_pocket["halfY"], screw_radius, layout["lengthMm"] / 2.0)
                else:
                    x = pocket_clamp_value(x, clamp_pocket["halfX"], screw_radius, layout["widthMm"] / 2.0)
                if abs(x) + screw_radius > layout["widthMm"] / 2.0 - 2.0 or abs(y) + screw_radius > layout["lengthMm"] / 2.0 - 2.0:
                    warnings.append("螺钉 " + group["key"] + " 位置受镶件沉台限制超出模板边界，已跳过")
                    continue
            index += 1
            screws.append({
                "id": "SC-" + group["key"] + "-" + str(index).zfill(2),
                "fromPlateId": from_plate["id"],
                "toPlateId": to_plate["id"],
                "xMm": round_n(x, 2),
                "yMm": round_n(y, 2),
                "threadDiaMm": round_n(thread_dia, 2),
                "lengthMm": length,
                "headDiaMm": head_dia,
                "headDepthMm": head_depth,
                "clearancePlateIds": list(group["clearance"]),
            })
    if len(screws) < 12:
        warnings.append("内六角螺钉只有 " + str(len(screws)) + " 支，低于标准模架建议的 12 支")
    return screws


def avoid_ejector_collisions(pins, layout, return_pins, guide_pins, ko_holes, screws, warnings):
    """
    顶针与回针/导柱/螺钉/KO 孔避让

    顶针落在其他零件的孔位上时模板上没有顶针孔，是真实撞孔；沿远离冲突中心的方向
    平移到支撑板上，保持顶针数量与规格不变
    """
    if not pins:
        return pins
    obstacles = []
    for item in return_pins or []:
        obstacles.append({
            "label": "回针 " + text_of(item.get("id"), ""),
            "xMm": finite(item.get("xMm")), "yMm": finite(item.get("yMm")),
            "radiusMm": (finite(item.get("diaMm"), 14.0) + HOLE_CLEARANCE_MM) / 2.0,
            "clearanceMm": 1.0,
        })
    for item in guide_pins or []:
        obstacles.append({
            "label": "导柱 " + text_of(item.get("id"), ""),
            "xMm": finite(item.get("xMm")), "yMm": finite(item.get("yMm")),
            "radiusMm": (finite(item.get("diaMm"), 20.0) + HOLE_CLEARANCE_MM) / 2.0,
            "clearanceMm": 1.0,
        })
    for item in ko_holes or []:
        obstacles.append({
            "label": "KO 孔",
            "xMm": finite(item.get("xMm")), "yMm": finite(item.get("yMm")),
            "radiusMm": finite(item.get("diaMm"), 32.0) / 2.0,
            "clearanceMm": 1.0,
        })
    for item in screws or []:
        obstacles.append({
            "label": "螺钉 " + text_of(item.get("id"), ""),
            "xMm": finite(item.get("xMm")), "yMm": finite(item.get("yMm")),
            "radiusMm": (finite(item.get("headDiaMm"), 16.0) + HOLE_CLEARANCE_MM) / 2.0,
            "clearanceMm": 1.0,
        })
    if not obstacles:
        return pins
    half_width = max(10.0, layout["widthMm"] / 2.0 - PLATE_EDGE_MM)
    half_length = max(10.0, layout["lengthMm"] / 2.0 - PLATE_EDGE_MM)
    placed = []
    moved = 0
    for pin in pins:
        head_radius = finite(pin.get("headDiaMm"), 6.0) / 2.0
        relocated = 0.0
        for _attempt in range(30):
            conflict = None
            for obstacle in obstacles:
                need = obstacle["radiusMm"] + head_radius + obstacle.get("clearanceMm", 1.0)
                dx = finite(pin.get("xMm")) - obstacle["xMm"]
                dy = finite(pin.get("yMm")) - obstacle["yMm"]
                distance = math.sqrt(dx * dx + dy * dy)
                if distance < need:
                    conflict = (obstacle, need, distance, dx, dy)
                    break
            if conflict is None:
                for other in placed:
                    need = (finite(other.get("headDiaMm"), 6.0) + finite(pin.get("headDiaMm"), 6.0)) / 2.0 + 2.0
                    dx = finite(pin.get("xMm")) - finite(other.get("xMm"))
                    dy = finite(pin.get("yMm")) - finite(other.get("yMm"))
                    distance = math.sqrt(dx * dx + dy * dy)
                    if distance < need:
                        conflict = ({"radiusMm": finite(other.get("headDiaMm"), 6.0) / 2.0, "xMm": 0.0, "yMm": 0.0,
                                     "clearanceMm": 0.0}, need, distance, dx, dy)
                        break
            if conflict is None:
                break
            obstacle, need, distance, dx, dy = conflict
            if distance < 1e-6:
                ux, uy = 1.0, 0.0
            else:
                ux, uy = dx / distance, dy / distance
            push = need - distance + 0.5
            pin["xMm"] = round_n(clamp(finite(pin.get("xMm")) + ux * push, -half_width, half_width), 2)
            pin["yMm"] = round_n(clamp(finite(pin.get("yMm")) + uy * push, -half_length, half_length), 2)
            relocated += push
        if relocated > 0.0:
            moved += 1
            pin["relocatedMm"] = round_n(relocated, 2)
            pin["relocatedReason"] = "与其他零件孔位冲突"
        placed.append(pin)
    if moved:
        warnings.append("顶针与其他零件孔位冲突（回针/导柱/螺钉/KO 孔），已平移 " + str(moved)
                        + " 支顶针到支撑板上；顶针坐标以加工计划为准")
    return pins


def build_ejector_pins(design, layout, warnings, return_pins=None, guide_pins=None, ko_holes=None, screws=None):
    ejection = design.get("ejection") if isinstance(design.get("ejection"), dict) else {}
    source = ejection.get("pins") if isinstance(ejection.get("pins"), list) else []
    if not source:
        warnings.append("设计方案缺少顶针坐标，加工计划省略顶针孔与顶针")
        return []
    ejector_plate = find_plate(layout, contains="ejector-plate")
    if ejector_plate is None:
        for plate in layout["plates"]:
            if plate["role"] == "ejector":
                ejector_plate = plate
    if ejector_plate is None:
        warnings.append("模架缺少顶针板，加工计划省略顶针")
        return []
    product = design.get("product") if isinstance(design.get("product"), dict) else {}
    parting_position = finite(product.get("partingPositionMm"), finite(product.get("heightMm"), 10.0) * 0.5)
    top_z = round_n(-max(0.5, parting_position), 2)
    bottom_z = ejector_plate["zBottomMm"]
    plate_ids = []
    head_thickness = None
    pins = []
    for item in source:
        if not isinstance(item, dict):
            continue
        dia = clamp(finite(item.get("diaMm"), 4.0), 1.5, 12.0)
        head_dia = round_n(max(dia + 2.0, dia * 1.8), 1)
        head_thickness = clamp(round_n(dia * 1.2, 1), 3.0, 6.0)
        length = round_n(top_z - bottom_z, 2)
        if length <= head_thickness + 10.0:
            warnings.append("顶针 " + text_of(item.get("id"), "") + " 长度不足，已跳过")
            continue
        if not plate_ids:
            for plate in layout["plates"]:
                if plate["zBottomMm"] < top_z - 0.01 and plate["zTopMm"] > bottom_z + 0.01:
                    fit = "head-pocket" if plate["id"] == ejector_plate["id"] else "clearance"
                    plate_ids.append({"plateId": plate["id"], "fit": fit, "depthMm": round_n(plate["thicknessMm"], 2)})
            if ejector_plate["id"] not in [entry["plateId"] for entry in plate_ids]:
                plate_ids.insert(0, {"plateId": ejector_plate["id"], "fit": "head-pocket",
                                     "depthMm": round_n(ejector_plate["thicknessMm"], 2)})
        pins.append({
            "id": text_of(item.get("id"), "EJ-" + str(len(pins) + 1)),
            "xMm": round_n(item.get("xMm"), 2),
            "yMm": round_n(item.get("yMm"), 2),
            "diaMm": round_n(dia, 2),
            "lengthMm": length,
            "headDiaMm": head_dia,
            "headThicknessMm": head_thickness,
            "plateIds": [dict(entry) for entry in plate_ids],
        })
    if len(source) > len(pins):
        warnings.append("部分顶针长度不足，已从加工计划剔除")
    pins = avoid_ejector_collisions(pins, layout, return_pins, guide_pins, ko_holes, screws, warnings)
    return pins


def build_ko_holes(design, layout, warnings):
    ejection = design.get("ejection") if isinstance(design.get("ejection"), dict) else {}
    ko = ejection.get("koHole") if isinstance(ejection.get("koHole"), dict) else {}
    dia = clamp(finite(ko.get("diaMm"), 32.0), 16.0, 80.0)
    count = int(clamp(finite(ko.get("count"), 2), 1, 4))
    bottom_clamp = None
    for plate in layout["plates"]:
        if plate["role"] == "clamp":
            bottom_clamp = plate
            break
    if bottom_clamp is None:
        warnings.append("模架缺少底板，加工计划省略 KO 孔")
        return []
    spacing = round_n(max(30.0, layout["widthMm"] * 0.2), 2)
    holes = []
    for index in range(count):
        offset = (index - (count - 1) / 2.0) * spacing * 2.0
        holes.append({
            "xMm": round_n(offset, 2),
            "yMm": 0.0,
            "diaMm": round_n(dia, 2),
            "plateId": bottom_clamp["id"],
        })
    return holes


def build_springs(design, layout, return_pins, warnings):
    ejection = design.get("ejection") if isinstance(design.get("ejection"), dict) else {}
    source = ejection.get("springs") if isinstance(ejection.get("springs"), list) else []
    ejector_plate = find_plate(layout, contains="ejector-plate")
    support_plate = find_plate(layout, role="support")
    if ejector_plate is None or support_plate is None:
        warnings.append("模架缺少顶针板或支承板，加工计划省略复位弹簧")
        return []
    if not return_pins:
        warnings.append("缺少回针定位，加工计划省略复位弹簧")
        return []
    spec = text_of(source[0].get("spec"), "Φ25×75") if source and isinstance(source[0], dict) else "Φ25×75"
    outer_dia = clamp(first_number(r"[Φφ]\s*(\d+(?:\.\d+)?)", spec, 25.0), 10.0, 60.0)
    free_length = clamp(first_number(r"[×xX*]\s*(\d+(?:\.\d+)?)", spec, 75.0), 20.0, 300.0)
    wire_dia = clamp(round_n(outer_dia * 0.16, 1), 2.0, 8.0)
    count = int(clamp(finite(source[0].get("count"), 4) if source else 4, 2, 8))
    positions = [(pin["xMm"], pin["yMm"]) for pin in return_pins][:count]
    springs = []
    for index, position in enumerate(positions):
        springs.append({
            "id": "SP-" + str(index + 1),
            "xMm": position[0],
            "yMm": position[1],
            "outerDiaMm": round_n(outer_dia, 2),
            "wireDiaMm": wire_dia,
            "freeLengthMm": round_n(free_length, 2),
            "coils": 8,
        })
    return springs


def build_locating_ring(design, layout, warnings):
    mold_base = design.get("moldBase") if isinstance(design.get("moldBase"), dict) else {}
    machine = design.get("machine") if isinstance(design.get("machine"), dict) else {}
    standard_parts = design.get("standardParts") if isinstance(design.get("standardParts"), list) else []
    outer_dia = 0.0
    for item in standard_parts:
        if not isinstance(item, dict):
            continue
        if "定位圈" in text_of(item.get("name")) or "定位圈" in text_of(item.get("spec")):
            outer_dia = first_number(r"[Φφ]\s*(\d+(?:\.\d+)?)", text_of(item.get("spec")), 0.0)
            break
    if outer_dia <= 0:
        tonnage = finite(machine.get("tonnageT"), 0.0)
        width = finite(mold_base.get("wMm"), 200.0)
        outer_dia = 120.0 if (tonnage >= 250 or width >= 400) else 100.0
    outer_dia = clamp(outer_dia, 60.0, 200.0)
    top_plate = None
    for plate in layout["plates"]:
        if top_plate is None or plate["zTopMm"] > top_plate["zTopMm"]:
            top_plate = plate
    if top_plate is None:
        warnings.append("模架缺少面板，加工计划省略定位圈")
        return None
    thickness = 10.0
    return {
        "outerDiaMm": round_n(outer_dia, 2),
        "innerDiaMm": round_n(min(outer_dia * 0.5, 52.0), 2),
        "thicknessMm": thickness,
        "center": {"xMm": 0.0, "yMm": 0.0, "zMm": round_n(top_plate["zTopMm"], 2)},
    }


def build_sprue(design, layout, warnings):
    product = design.get("product") if isinstance(design.get("product"), dict) else {}
    machine = design.get("machine") if isinstance(design.get("machine"), dict) else {}
    weight = max(1.0, finite(machine.get("shotWeightG"), finite(product.get("weightG"), 50.0)))
    big_radius = clamp(round_n(2.2 + math.sqrt(weight) / 4.0, 1), 3.0, 6.0)
    small_radius = clamp(round_n(big_radius * 0.45, 1), 1.5, 3.0)
    top_plate = None
    for plate in layout["plates"]:
        if top_plate is None or plate["zTopMm"] > top_plate["zTopMm"]:
            top_plate = plate
    top_z = finite(top_plate["zTopMm"], layout["heightMm"]) if top_plate else layout["heightMm"]
    return {
        "xMm": 0.0,
        "yMm": 0.0,
        "topZmm": round_n(top_z, 2),
        "partingZmm": 0.0,
        "bigRadiusMm": big_radius,
        "smallRadiusMm": small_radius,
        "seatDiaMm": 0.0,
        "seatDepthMm": 5.0,
    }


def build_sprue_bushing(layout, sprue, warnings):
    top_z = finite(sprue.get("topZmm"), 0.0)
    length = max(10.0, top_z)
    flange_thickness = 10.0
    outer_dia = 24.0
    flange_dia = 45.0
    big_radius = finite(sprue.get("bigRadiusMm"), 4.0)
    bore = round_n(max(outer_dia * 0.2, big_radius * 2.0 + 1.0), 2)
    return {
        "outerDiaMm": outer_dia,
        "boreMm": bore,
        "flangeDiaMm": flange_dia,
        "flangeThicknessMm": flange_thickness,
        "lengthMm": round_n(length, 2),
        "center": {"xMm": 0.0, "yMm": 0.0, "zMm": round_n(length / 2.0, 2)},
    }


def build_gating(design, layout, warnings):
    product = design.get("product") if isinstance(design.get("product"), dict) else {}
    gating = design.get("gating") if isinstance(design.get("gating"), dict) else {}
    gate = gating.get("gate") if isinstance(gating.get("gate"), dict) else {}
    runner = gating.get("runner") if isinstance(gating.get("runner"), dict) else {}
    is_hot_runner = text_of(gating.get("type"), "") == "hot-runner"
    sprue = build_sprue(design, layout, warnings)
    if is_hot_runner:
        # 热流道没有冷流道凝料，浇口由热喷嘴直接对位型腔，模板只需喷嘴孔与分流板沉台
        return {
            "runnerRadiusMm": 0.0,
            "runnerSegments": [],
            "gates": [],
            "sprueBore": {
                "topRadiusMm": finite(sprue.get("bigRadiusMm"), 4.0),
                "bottomRadiusMm": finite(sprue.get("smallRadiusMm"), 2.0),
                "topZmm": finite(sprue.get("topZmm"), 0.0),
                "bottomZmm": 0.0,
            },
            "runnerLengthMm": 0.0,
            "type": "hot-runner",
        }
    runner_dia = clamp(finite(runner.get("diameterMm"), 8.0), 3.0, 16.0)
    runner_radius = round_n(runner_dia / 2.0, 2)
    gate_width = clamp(finite(gate.get("widthMm"), 6.0), 1.0, 20.0)
    gate_depth = clamp(finite(gate.get("depthMm"), 2.0), 0.5, 8.0)
    gate_land = clamp(finite(gate.get("landMm"), 1.5), 0.5, 6.0)
    product_length = max(10.0, finite(product.get("lengthMm"), 120.0))
    half_length = product_length / 2.0
    instances = cavity_instances(design)
    gates = []
    segments = []
    segment_keys = set()

    def add_segment(x1, y1, z1, x2, y2, z2):
        if abs(x1 - x2) < 0.01 and abs(y1 - y2) < 0.01:
            return
        key = (round_n(x1, 1), round_n(y1, 1), round_n(z1, 1), round_n(x2, 1), round_n(y2, 1), round_n(z2, 1))
        reverse = (key[3], key[4], key[5], key[0], key[1], key[2])
        if key in segment_keys or reverse in segment_keys:
            return
        segment_keys.add(key)
        segments.append({
            "x1Mm": round_n(x1, 2), "y1Mm": round_n(y1, 2), "z1Mm": round_n(z1, 2),
            "x2Mm": round_n(x2, 2), "y2Mm": round_n(y2, 2), "z2Mm": round_n(z2, 2),
        })

    for instance in instances:
        direction_y = 1.0 if instance["cyMm"] >= 0.0 else -1.0
        if abs(instance["cyMm"]) < 0.01:
            direction_y = 1.0
        gate_y = instance["cyMm"] + direction_y * (half_length + gate_land)
        gates.append({
            "cavityLabel": instance["label"],
            "xMm": round_n(instance["cxMm"], 2),
            "yMm": round_n(gate_y, 2),
            "zMm": 0.0,
            "widthMm": round_n(gate_width, 2),
            "depthMm": round_n(gate_depth, 2),
            "landMm": round_n(gate_land, 2),
            "direction": [0.0, -direction_y],
        })
    trunk_ends = []
    for gate in gates:
        if all(abs(gate["yMm"] - value) > 0.01 for value in trunk_ends):
            trunk_ends.append(gate["yMm"])
    for trunk_end in trunk_ends:
        add_segment(0.0, 0.0, 0.0, 0.0, trunk_end, 0.0)
    for gate in gates:
        if abs(gate["xMm"]) > 0.01:
            add_segment(0.0, gate["yMm"], 0.0, gate["xMm"], gate["yMm"], 0.0)
    if not segments and gates:
        gate = gates[0]
        add_segment(0.0, 0.0, 0.0, gate["xMm"], gate["yMm"], 0.0)
    runner_length = 0.0
    for segment in segments:
        runner_length += math.sqrt(
            (segment["x2Mm"] - segment["x1Mm"]) ** 2
            + (segment["y2Mm"] - segment["y1Mm"]) ** 2
            + (segment["z2Mm"] - segment["z1Mm"]) ** 2)
    return {
        "runnerRadiusMm": runner_radius,
        "runnerSegments": segments,
        "gates": gates,
        "sprueBore": {
            "topRadiusMm": finite(sprue.get("bigRadiusMm"), 4.0),
            "bottomRadiusMm": finite(sprue.get("smallRadiusMm"), 2.0),
            "topZmm": finite(sprue.get("topZmm"), 0.0),
            "bottomZmm": 0.0,
        },
        "runnerLengthMm": round_n(runner_length, 2),
    }


def collect_cooling_obstacles(layout, guide_pins, guide_bushings, return_pins, ejector_pins, screws, sprue_bushing):
    cavity_plate = find_plate(layout, role="cavity")
    core_plate = find_plate(layout, role="core")
    obstacles = {}
    for plate in (cavity_plate, core_plate):
        if plate is not None:
            obstacles[plate["id"]] = []
    if core_plate is not None:
        for pin in guide_pins:
            obstacles[core_plate["id"]].append({
                "xMm": pin["xMm"], "yMm": pin["yMm"],
                "radiusMm": finite(pin["diaMm"]) / 2.0 + COOLING_OBSTACLE_MARGIN_MM,
                "zMinMm": core_plate["zBottomMm"], "zMaxMm": core_plate["zTopMm"],
            })
        for pin in return_pins:
            obstacles[core_plate["id"]].append({
                "xMm": pin["xMm"], "yMm": pin["yMm"],
                "radiusMm": finite(pin["diaMm"]) / 2.0 + COOLING_OBSTACLE_MARGIN_MM,
                "zMinMm": core_plate["zBottomMm"], "zMaxMm": core_plate["zTopMm"],
            })
        for pin in ejector_pins:
            obstacles[core_plate["id"]].append({
                "xMm": pin["xMm"], "yMm": pin["yMm"],
                "radiusMm": finite(pin["diaMm"]) / 2.0 + COOLING_OBSTACLE_MARGIN_MM,
                "zMinMm": core_plate["zBottomMm"], "zMaxMm": core_plate["zTopMm"],
            })
    if cavity_plate is not None:
        for bushing in guide_bushings:
            obstacles[cavity_plate["id"]].append({
                "xMm": bushing["xMm"], "yMm": bushing["yMm"],
                "radiusMm": finite(bushing["outerDiaMm"]) / 2.0 + COOLING_OBSTACLE_MARGIN_MM,
                "zMinMm": cavity_plate["zBottomMm"], "zMaxMm": cavity_plate["zTopMm"],
            })
            obstacles[cavity_plate["id"]].append({
                "xMm": bushing["xMm"], "yMm": bushing["yMm"],
                "radiusMm": finite(bushing["headDiaMm"]) / 2.0 + COOLING_OBSTACLE_MARGIN_MM,
                "zMinMm": cavity_plate["zTopMm"] - finite(bushing["headThicknessMm"]),
                "zMaxMm": cavity_plate["zTopMm"],
            })
        if sprue_bushing is not None:
            obstacles[cavity_plate["id"]].append({
                "xMm": 0.0, "yMm": 0.0,
                "radiusMm": finite(sprue_bushing["outerDiaMm"]) / 2.0 + COOLING_OBSTACLE_MARGIN_MM,
                "zMinMm": cavity_plate["zBottomMm"], "zMaxMm": cavity_plate["zTopMm"],
            })
    for screw in screws:
        for plate in (cavity_plate, core_plate):
            if plate is None:
                continue
            plate_obstacles = obstacles[plate["id"]]
            radius = finite(screw["threadDiaMm"]) / 2.0 + HOLE_CLEARANCE_MM / 2.0 + COOLING_OBSTACLE_MARGIN_MM
            if screw["toPlateId"] == plate["id"]:
                plate_obstacles.append({
                    "xMm": screw["xMm"], "yMm": screw["yMm"], "radiusMm": radius,
                    "zMinMm": plate["zTopMm"] - finite(screw["lengthMm"]),
                    "zMaxMm": plate["zTopMm"],
                })
            if plate["id"] in screw.get("clearancePlateIds", []):
                plate_obstacles.append({
                    "xMm": screw["xMm"], "yMm": screw["yMm"], "radiusMm": radius,
                    "zMinMm": plate["zBottomMm"], "zMaxMm": plate["zTopMm"],
                })
            if screw.get("fromPlateId") == plate["id"]:
                plate_obstacles.append({
                    "xMm": screw["xMm"], "yMm": screw["yMm"],
                    "radiusMm": finite(screw["headDiaMm"]) / 2.0 + COOLING_OBSTACLE_MARGIN_MM,
                    "zMinMm": plate["zTopMm"] - finite(screw["headDepthMm"]),
                    "zMaxMm": plate["zTopMm"],
                })
    return obstacles


def allowed_segments(row_y, half_width, z_value, radius, obstacles):
    blocked = []
    for obstacle in obstacles:
        if z_value + radius + 0.5 < obstacle["zMinMm"] or z_value - radius - 0.5 > obstacle["zMaxMm"]:
            continue
        delta_y = abs(row_y - obstacle["yMm"])
        span = obstacle["radiusMm"] + radius
        if delta_y >= span:
            continue
        half_span = math.sqrt(max(0.0, span * span - delta_y * delta_y))
        blocked.append((obstacle["xMm"] - half_span, obstacle["xMm"] + half_span))
    blocked.sort()
    merged = []
    for start, end in blocked:
        if merged and start <= merged[-1][1] + 0.001:
            merged[-1] = (merged[-1][0], max(merged[-1][1], end))
        else:
            merged.append((start, end))
    segments = []
    cursor = -half_width
    for start, end in merged:
        if start - cursor >= MIN_COOLING_BORE_LENGTH_MM:
            segments.append((cursor, min(start, half_width)))
        cursor = max(cursor, end)
    if half_width - cursor >= MIN_COOLING_BORE_LENGTH_MM:
        segments.append((cursor, half_width))
    usable = []
    for start, end in segments:
        start = max(-half_width, start)
        end = min(half_width, end)
        if end - start < MIN_COOLING_BORE_LENGTH_MM:
            continue
        usable.append((round_n(start, 2), round_n(end, 2)))
    return usable


def build_cooling(design, layout, inserts, guide_pins, guide_bushings, return_pins, ejector_pins, screws,
                  sprue_bushing, warnings):
    cooling = design.get("cooling") if isinstance(design.get("cooling"), dict) else {}
    circuits_source = cooling.get("circuits") if isinstance(cooling.get("circuits"), list) else []
    cavity_plate = find_plate(layout, role="cavity")
    core_plate = find_plate(layout, role="core")
    if not circuits_source:
        warnings.append("设计方案缺少冷却回路，加工计划省略水路钻孔")
        return {"circuits": []}
    if cavity_plate is None and core_plate is None:
        warnings.append("模架缺少 A/B 板，加工计划省略水路钻孔")
        return {"circuits": []}
    diameter = clamp(finite(cooling.get("diameterMm"), 10.0), 4.0, 20.0)
    radius = round_n(diameter / 2.0, 2)
    pitch = clamp(finite(cooling.get("pitchMm"), diameter * 3.0), diameter * 2.0, 80.0)
    distance = clamp(finite(cooling.get("distanceToSurfaceMm"), diameter * 1.8), diameter * 1.2, 60.0)
    product = design.get("product") if isinstance(design.get("product"), dict) else {}
    product_height = finite(product.get("heightMm"), 20.0)
    parting_position = finite(product.get("partingPositionMm"), product_height * 0.5)
    upper_depth = max(1.0, product_height - parting_position)
    lower_depth = max(1.0, parting_position)
    insert_by_kind = {}
    for insert in inserts:
        insert_by_kind[insert["kind"]] = insert
    obstacles = collect_cooling_obstacles(layout, guide_pins, guide_bushings, return_pins, ejector_pins,
                                          screws, sprue_bushing)
    half_width = layout["widthMm"] / 2.0
    circuits = []
    for circuit_index, item in enumerate(circuits_source):
        if not isinstance(item, dict):
            continue
        side = "core" if item.get("side") == "core" else "cavity"
        plate = core_plate if side == "core" else cavity_plate
        if plate is None:
            warnings.append(("型芯" if side == "core" else "型腔") + "侧缺少模板，冷却回路 "
                            + text_of(item.get("id"), str(circuit_index + 1)) + " 已跳过")
            continue
        insert = insert_by_kind.get(side)
        insert_size = finite((insert or {}).get("size", {}).get("zMm"), plate["thicknessMm"] * 0.6)
        flange_z = finite((insert or {}).get("flange", {}).get("zMm"), 8.0)
        if side == "core":
            z_value = -max(insert_size - distance, lower_depth + radius + 2.0, flange_z + radius + 1.5)
            z_value = max(z_value, plate["zBottomMm"] + radius + 3.0)
        else:
            z_value = max(insert_size - distance, upper_depth + radius + 2.0, flange_z + radius + 1.5)
            z_value = min(z_value, plate["zTopMm"] - radius - 3.0)
        z_value = round_n(z_value, 2)
        loops = int(clamp(finite(item.get("loops"), 6), 2, 12))
        rows = []
        for index in range(loops):
            rows.append(round_n((index - (loops - 1) / 2.0) * pitch, 2))
        plate_obstacles = obstacles.get(plate["id"], [])
        bores = []
        for row in rows:
            candidates = [row, row + pitch / 2.0, row - pitch / 2.0, row + pitch * 0.25, row - pitch * 0.25]
            chosen = None
            for candidate in candidates:
                if abs(candidate) + radius > layout["lengthMm"] / 2.0 - 10.0:
                    continue
                segments = allowed_segments(candidate, half_width, z_value, radius, plate_obstacles)
                if segments:
                    chosen = (candidate, segments)
                    break
            if chosen is None:
                warnings.append("冷却回路 " + text_of(item.get("id"), "") + " 第 " + str(len(bores) + 1)
                                + " 排钻孔受孔系遮挡，已跳过")
                continue
            chosen_y, segments = chosen
            for start, end in segments:
                if len(bores) >= MAX_COOLING_BORES_PER_CIRCUIT:
                    break
                touches_left = abs(start + half_width) < 0.01
                touches_right = abs(end - half_width) < 0.01
                if not touches_left and not touches_right:
                    warnings.append("冷却回路 " + text_of(item.get("id"), "") + " 有内部封闭钻孔段，已跳过（需从侧面钻通）")
                    continue
                bores.append({
                    "x1Mm": start,
                    "y1Mm": round_n(chosen_y, 2),
                    "z1Mm": z_value,
                    "x2Mm": end,
                    "y2Mm": round_n(chosen_y, 2),
                    "z2Mm": z_value,
                })
        if not bores:
            warnings.append("冷却回路 " + text_of(item.get("id"), str(circuit_index + 1)) + " 没有可用钻孔，已跳过")
            continue
        open_ends = []
        for bore_index, bore in enumerate(bores):
            if abs(bore["x1Mm"] + half_width) < 0.01:
                open_ends.append({"bore": bore_index, "face": "-X", "xMm": -half_width,
                                  "yMm": bore["y1Mm"], "zMm": bore["z1Mm"]})
            if abs(bore["x2Mm"] - half_width) < 0.01:
                open_ends.append({"bore": bore_index, "face": "+X", "xMm": half_width,
                                  "yMm": bore["y2Mm"], "zMm": bore["z2Mm"]})
        if len(open_ends) < 2:
            warnings.append("冷却回路 " + text_of(item.get("id"), str(circuit_index + 1))
                            + " 侧面开口不足两个，未建水嘴与堵头")
            inlet = open_ends[0] if open_ends else None
            outlet = None
            plug_ends = []
        else:
            inlet = dict(open_ends[0])
            outlet = dict(open_ends[-1])
            if inlet["face"] == outlet["face"] and inlet["yMm"] == outlet["yMm"] and len(open_ends) > 2:
                outlet = dict(open_ends[1])
            used = {(inlet["bore"], inlet["face"]), (outlet["bore"], outlet["face"])}
            plug_ends = [end for end in open_ends if (end["bore"], end["face"]) not in used]
        plug_holes = []
        for end in plug_ends:
            plug_holes.append({
                "plateId": plate["id"],
                "face": end["face"],
                "xMm": round_n(end["xMm"], 2),
                "yMm": end["yMm"],
                "zMm": end["zMm"],
            })
        circuits.append({
            "id": text_of(item.get("id"), "C" + str(circuit_index + 1)),
            "side": side,
            "diaMm": round_n(diameter, 2),
            "plateIds": [plate["id"]],
            "bores": bores,
            "inlet": {
                "plateId": plate["id"],
                "face": inlet["face"],
                "xMm": round_n(inlet["xMm"], 2),
                "yMm": inlet["yMm"],
                "zMm": inlet["zMm"],
            } if inlet else None,
            "outlet": {
                "plateId": plate["id"],
                "face": outlet["face"],
                "xMm": round_n(outlet["xMm"], 2),
                "yMm": outlet["yMm"],
                "zMm": outlet["zMm"],
            } if outlet else None,
            "plugHoles": plug_holes,
        })
    total_bores = sum(len(circuit["bores"]) for circuit in circuits)
    if total_bores < 8:
        warnings.append("水路钻孔只有 " + str(total_bores) + " 段，低于加工级建议的 8 段")
    return {"circuits": circuits}


def build_sliders(design, layout, warnings):
    source = design.get("sliders") if isinstance(design.get("sliders"), list) else []
    if not source:
        return []
    cavity_plate = find_plate(layout, role="cavity")
    core_plate = find_plate(layout, role="core")
    if cavity_plate is None or core_plate is None:
        warnings.append("模架缺少 A/B 板，加工计划省略滑块")
        return []
    half_width = layout["widthMm"] / 2.0
    half_length = layout["lengthMm"] / 2.0
    sliders = []
    for index, item in enumerate(source[:4]):
        if not isinstance(item, dict):
            continue
        direction = text_of(item.get("direction"), "+X")
        size = item.get("size") if isinstance(item.get("size"), dict) else {}
        body_x = clamp(finite(size.get("xMm"), 30.0), 12.0, layout["widthMm"] / 3.0)
        body_y = clamp(finite(size.get("yMm"), 30.0), 12.0, layout["lengthMm"] / 3.0)
        body_z = clamp(finite(size.get("zMm"), 30.0), 12.0, min(60.0, core_plate["thicknessMm"]))
        center_x = 0.0
        center_y = 0.0
        if "X" in direction:
            sign = -1.0 if direction.startswith("-") else 1.0
            center_x = round_n(sign * (half_width - body_x / 2.0), 2)
        else:
            sign = -1.0 if direction.startswith("-") else 1.0
            center_y = round_n(sign * (half_length - body_y / 2.0), 2)
        body_center_z = round_n(-body_z / 2.0, 2)
        angle_deg = 15.0
        angle_length = round_n((cavity_plate["thicknessMm"] + body_z) / math.cos(math.radians(angle_deg)), 2)
        sliders.append({
            "id": text_of(item.get("id"), "SL-" + str(index + 1)),
            "direction": direction,
            "bodySize": {"xMm": round_n(body_x, 2), "yMm": round_n(body_y, 2), "zMm": round_n(body_z, 2)},
            "center": {"xMm": center_x, "yMm": center_y, "zMm": body_center_z},
            "slot": {
                "plateId": core_plate["id"],
                "body": {
                    "xMm": round_n(body_x + 0.02, 2),
                    "yMm": round_n(body_y + 0.02, 2),
                    "zMm": round_n(body_z + 0.02, 2),
                },
            },
            "anglePin": {
                "diaMm": round_n(max(12.0, body_x * 0.4), 1),
                "angleDeg": angle_deg,
                "lengthMm": angle_length,
            },
            "wearPlates": [
                {"xMm": round_n(body_x + 4.0, 2), "yMm": 4.0, "zMm": round_n(body_z * 0.9, 2)},
                {"xMm": round_n(body_x + 4.0, 2), "yMm": 4.0, "zMm": round_n(body_z * 0.9, 2)},
            ],
            "seat": {
                "xMm": round_n(body_x * 0.7, 2),
                "yMm": round_n(body_y + 12.0, 2),
                "zMm": round_n(max(8.0, body_z * 0.3), 2),
            },
            "insert": {
                "xMm": round_n(min(24.0, body_x * 0.5), 2),
                "yMm": round_n(body_y * 0.6, 2),
                "zMm": round_n(body_z * 0.6, 2),
            },
        })
    return sliders


def build_hot_runner(design, layout, inserts, warnings, locating_ring=None):
    """
    热流道系统几何：分流板、热喷嘴、阀针与热浇口套

    分流板嵌在面板（定模座板）的沉台里，热喷嘴穿过 A 板进到型腔镶件浇口孔；
    没有热流道方案时返回空结构，不影响冷流道方案
    """
    gating = design.get("gating") if isinstance(design.get("gating"), dict) else {}
    if text_of(gating.get("type"), "") != "hot-runner":
        return {"enabled": False, "manifolds": [], "sprueBushings": [], "nozzleCount": 0}
    hot = gating.get("hotRunner") if isinstance(gating.get("hotRunner"), dict) else {}
    geometry = hot.get("geometry") if isinstance(hot.get("geometry"), dict) else {}
    manifold_geo = geometry.get("manifold") if isinstance(geometry.get("manifold"), dict) else {}
    nozzle_geo = geometry.get("nozzle") if isinstance(geometry.get("nozzle"), dict) else {}
    sprue_geo = geometry.get("sprueBushing") if isinstance(geometry.get("sprueBushing"), dict) else {}
    instances = cavity_instances(design)
    if not instances:
        warnings.append("缺少型腔排位实例，加工计划省略热流道实体")
        return {"enabled": False, "manifolds": [], "sprueBushings": [], "nozzleCount": 0}
    cavity_plate = find_plate(layout, role="cavity")
    top_clamp = None
    for plate in layout["plates"]:
        if top_clamp is None or plate["zTopMm"] > top_clamp["zTopMm"]:
            top_clamp = plate
    if cavity_plate is None or top_clamp is None:
        warnings.append("模架缺少 A 板或面板，加工计划省略热流道")
        return {"enabled": False, "manifolds": [], "sprueBushings": [], "nozzleCount": 0}
    cavity_insert = None
    for insert in inserts:
        if insert.get("kind") == "cavity":
            cavity_insert = insert
            break
    insert_top = cavity_plate["zTopMm"]
    if cavity_insert is not None:
        insert_top = finite(cavity_insert.get("size", {}).get("zMm"), cavity_plate["thicknessMm"])
    span_x = max(abs(finite(item.get("cxMm"), 0.0)) for item in instances) * 2.0 + 70.0
    span_y = max(abs(finite(item.get("cyMm"), 0.0)) for item in instances) * 2.0 + 70.0
    max_width = max(80.0, top_clamp["widthMm"] - 40.0)
    max_length = max(80.0, top_clamp["lengthMm"] - 40.0)
    manifold_width = clamp(finite(manifold_geo.get("widthMm"), span_x), 80.0, max_width)
    manifold_length = clamp(finite(manifold_geo.get("lengthMm"), span_y), 80.0, max_length)
    manifold_thickness = clamp(finite(manifold_geo.get("thicknessMm"), top_clamp["thicknessMm"] - 8.0),
                               10.0, max(10.0, top_clamp["thicknessMm"] - 4.0))
    nozzle_dia = clamp(finite(nozzle_geo.get("diaMm"), 12.0), 6.0, 24.0)
    valve_pin_dia = clamp(finite(nozzle_geo.get("valvePinDiaMm"), 3.0), 1.5, nozzle_dia - 3.0)
    valve_bore = round_n(valve_pin_dia + HOLE_CLEARANCE_MM, 2)
    nozzle_bore = round_n(nozzle_dia + HOLE_CLEARANCE_MM, 2)
    sprue_outer = clamp(finite(sprue_geo.get("outerDiaMm"), 60.0), 30.0, min(top_clamp["widthMm"], top_clamp["lengthMm"]) * 0.5)
    ring_inner = finite((locating_ring or {}).get("innerDiaMm"), 0.0)
    if ring_inner > 0.0 and sprue_outer > ring_inner - 0.4:
        # 热浇口套必须能穿过定位圈内孔，否则与定位圈实体互撞
        sprue_outer = round_n(max(24.0, ring_inner - 0.4), 2)
        warnings.append("热浇口套外径按定位圈内孔收敛到 Φ" + str(sprue_outer) + " mm")
    sprue_bore = clamp(finite(sprue_geo.get("boreDiaMm"), 24.0), 8.0, sprue_outer - 8.0)
    manifold_top = round_n(top_clamp["zBottomMm"] + manifold_thickness - 0.1, 2)
    manifold_bottom = round_n(top_clamp["zBottomMm"] + 0.1, 2)
    nozzle_top = manifold_bottom
    nozzle_bottom = round_n(insert_top - 3.0, 2)
    if nozzle_top - nozzle_bottom <= 2.0:
        warnings.append("热喷嘴可用长度不足（" + str(round_n(nozzle_top - nozzle_bottom, 2))
                        + " mm），加工计划省略热流道实体")
        return {"enabled": False, "manifolds": [], "sprueBushings": [], "nozzleCount": 0}
    nozzles = []
    valve_pins = []
    for index, instance in enumerate(instances):
        nozzles.append({
            "id": "HR-N" + str(index + 1),
            "cavityLabel": instance["label"],
            "xMm": round_n(instance["cxMm"], 2),
            "yMm": round_n(instance["cyMm"], 2),
            "diaMm": round_n(nozzle_dia, 2),
            "boreDiaMm": valve_bore,
            "plateBoreDiaMm": nozzle_bore,
            "insertBoreDiaMm": nozzle_bore,
            "zTopMm": nozzle_top,
            "zBottomMm": nozzle_bottom,
        })
        valve_pins.append({
            "id": "HR-VP" + str(index + 1),
            "xMm": round_n(instance["cxMm"], 2),
            "yMm": round_n(instance["cyMm"], 2),
            "diaMm": round_n(valve_pin_dia, 2),
            "zTopMm": round_n(manifold_top - 0.1, 2),
            "zBottomMm": round_n(nozzle_bottom + 2.0, 2),
        })
    manifolds = [{
        "id": "HR-1",
        "type": text_of(hot.get("type"), "针阀式热流道"),
        "pocketPlateId": top_clamp["id"],
        "center": {"xMm": 0.0, "yMm": 0.0,
                   "zMm": round_n((manifold_top + manifold_bottom) / 2.0, 2)},
        "size": {"xMm": manifold_width, "yMm": manifold_length, "zMm": manifold_thickness},
        "zTopMm": manifold_top,
        "zBottomMm": manifold_bottom,
        "sprueBoreDiaMm": round_n(sprue_bore, 2),
        "drops": len(instances),
        "nozzles": nozzles,
        "valvePins": valve_pins,
    }]
    sprue_bushings = [{
        "id": "HR-SB-1",
        "outerDiaMm": round_n(sprue_outer, 2),
        "boreDiaMm": round_n(sprue_bore, 2),
        "zBottomMm": manifold_top,
        "zTopMm": round_n(top_clamp["zTopMm"] + 6.0, 2),
    }]
    return {
        "enabled": True,
        "type": text_of(hot.get("type"), "针阀式热流道"),
        "drops": len(instances),
        "controller": text_of(hot.get("controller"), ""),
        "manifolds": manifolds,
        "sprueBushings": sprue_bushings,
        "nozzleCount": len(nozzles),
    }


def build_eye_bolts(design, layout, warnings):
    standard_parts = design.get("standardParts") if isinstance(design.get("standardParts"), list) else []
    thread = 16.0
    for item in standard_parts:
        if not isinstance(item, dict):
            continue
        if "吊环" in text_of(item.get("name")) or "吊环" in text_of(item.get("spec")):
            thread = clamp(first_number(r"M\s*(\d+(?:\.\d+)?)", text_of(item.get("spec")), 16.0), 10.0, 30.0)
            break
    top_plate = None
    for plate in layout["plates"]:
        if top_plate is None or plate["zTopMm"] > top_plate["zTopMm"]:
            top_plate = plate
    if top_plate is None:
        warnings.append("模架缺少面板，加工计划省略吊环")
        return []
    half_width = layout["widthMm"] / 2.0
    half_length = layout["lengthMm"] / 2.0
    margin = max(thread * 1.5, 22.0)
    positions = [
        (round_n(half_width - margin, 2), round_n(half_length - margin, 2)),
        (round_n(-half_width + margin, 2), round_n(half_length - margin, 2)),
        (round_n(half_width - margin, 2), round_n(-half_length + margin, 2)),
        (round_n(-half_width + margin, 2), round_n(-half_length + margin, 2)),
    ]
    bolts = []
    for index, position in enumerate(positions):
        bolts.append({
            "id": "EB-" + str(index + 1),
            "xMm": position[0],
            "yMm": position[1],
            "plateId": top_plate["id"],
            "threadMm": round_n(thread, 2),
        })
    return bolts


def assign_water_parts(cooling, design, warnings):
    cooling_design = design.get("cooling") if isinstance(design.get("cooling"), dict) else {}
    spec = "1/4 英寸"
    for item in cooling_design.get("fittings") if isinstance(cooling_design.get("fittings"), list) else []:
        if isinstance(item, dict) and item.get("category") == "water-fitting":
            spec = text_of(item.get("spec"), spec)
            break
    fittings = []
    fitting_index = 0
    for circuit in cooling.get("circuits", []):
        for key, suffix in (("inlet", "IN"), ("outlet", "OUT")):
            end = circuit.get(key)
            if not end:
                continue
            fitting_index += 1
            fittings.append({
                "id": "WF-" + circuit["id"] + "-" + suffix,
                "circuitId": circuit["id"],
                "xMm": end["xMm"],
                "yMm": end["yMm"],
                "zMm": end["zMm"],
                "spec": spec,
            })
    if fitting_index < 2:
        warnings.append("冷却回路缺少侧面进水/出水口，未生成水嘴")
    return fittings


def layout_of(plan):
    """
    从加工计划里取回 layout（保持与 build_layout 同结构）
    """
    layout = plan.get("layout") if isinstance(plan.get("layout"), dict) else {}
    return {
        "widthMm": finite(layout.get("widthMm"), 200.0),
        "lengthMm": finite(layout.get("lengthMm"), 250.0),
        "heightMm": finite(layout.get("heightMm"), 0.0),
        "partingZ": 0.0,
        "plates": layout.get("plates") if isinstance(layout.get("plates"), list) else [],
    }


def plate_feature_counts(plan):
    counts = {}
    for plate in plan.get("layout", {}).get("plates", []):
        counts[plate["id"]] = {"holes": 0, "pockets": 0, "counterbores": 0}

    def bump(plate_id, key, amount=1):
        if plate_id in counts:
            counts[plate_id][key] += amount

    for insert in plan.get("inserts", []):
        bump(insert["pocket"]["plateId"], "pockets")
    for pin in plan.get("guidePins", []):
        for fit in pin.get("plates", []):
            if fit.get("fit") in ("press", "clearance"):
                bump(fit["plateId"], "holes")
    for bushing in plan.get("guideBushings", []):
        bump(bushing["plateId"], "holes")
        bump(bushing["plateId"], "counterbores")
    for pin in plan.get("returnPins", []):
        for plate_id in pin.get("plateIds", []):
            bump(plate_id, "holes")
    for screw in plan.get("screws", []):
        for plate_id in screw.get("clearancePlateIds", []):
            bump(plate_id, "holes")
        bump(screw["fromPlateId"], "counterbores")
        bump(screw["toPlateId"], "holes")
    for pin in plan.get("ejectorPins", []):
        for fit in pin.get("plateIds", []):
            bump(fit["plateId"], "holes")
            if fit.get("fit") == "head-pocket":
                bump(fit["plateId"], "counterbores")
    for hole in plan.get("koHoles", []):
        bump(hole["plateId"], "holes")
    for bolt in plan.get("eyeBolts", []):
        bump(bolt["plateId"], "holes")
    for circuit in plan.get("cooling", {}).get("circuits", []):
        for plug in circuit.get("plugHoles", []):
            bump(plug["plateId"], "counterbores")
        if circuit.get("inlet"):
            bump(circuit["inlet"]["plateId"], "counterbores")
        if circuit.get("outlet"):
            bump(circuit["outlet"]["plateId"], "counterbores")
    bushing = plan.get("sprueBushing")
    if bushing:
        top_z = finite(bushing.get("center", {}).get("zMm"), 0.0) + finite(bushing.get("lengthMm"), 0.0) / 2.0
        for plate in plan.get("layout", {}).get("plates", []):
            if plate["zBottomMm"] >= -0.01 and plate["zTopMm"] <= top_z + 0.01:
                bump(plate["id"], "holes")
        target = None
        for plate in plan.get("layout", {}).get("plates", []):
            if target is None or plate["zTopMm"] > target["zTopMm"]:
                target = plate
        if target is not None:
            bump(target["id"], "counterbores")
    ring = plan.get("locatingRing")
    if ring:
        target = None
        for plate in plan.get("layout", {}).get("plates", []):
            if target is None or plate["zTopMm"] > target["zTopMm"]:
                target = plate
        if target is not None:
            bump(target["id"], "counterbores")
    for slider in plan.get("sliders", []):
        bump(slider["slot"]["plateId"], "pockets")
    hot_runner = plan.get("hotRunner") if isinstance(plan.get("hotRunner"), dict) else {}
    cavity_plate = find_plate(layout_of(plan), role="cavity")
    for manifold in hot_runner.get("manifolds", []) if isinstance(hot_runner, dict) else []:
        bump(manifold.get("pocketPlateId"), "pockets")
        for nozzle in manifold.get("nozzles", []):
            if cavity_plate is not None:
                bump(cavity_plate["id"], "holes")
    for bushing in hot_runner.get("sprueBushings", []) if isinstance(hot_runner, dict) else []:
        top_plate = None
        for plate in plan.get("layout", {}).get("plates", []):
            if top_plate is None or plate["zTopMm"] > top_plate["zTopMm"]:
                top_plate = plate
        if top_plate is not None:
            bump(top_plate["id"], "holes")
    return counts


def component_count(plan, design):
    count = len(plan.get("layout", {}).get("plates", []))
    count += len(plan.get("inserts", []))
    count += len(cavity_instances(design))
    count += len(plan.get("guidePins", []))
    count += len(plan.get("guideBushings", []))
    count += len(plan.get("returnPins", []))
    count += len(plan.get("screws", []))
    count += len(plan.get("ejectorPins", []))
    count += len(plan.get("springs", []))
    count += len(plan.get("eyeBolts", []))
    count += len(plan.get("waterFittings", []))
    for circuit in plan.get("cooling", {}).get("circuits", []):
        count += len(circuit.get("plugHoles", []))
    if plan.get("locatingRing"):
        count += 1
    if plan.get("sprueBushing"):
        count += 1
    for slider in plan.get("sliders", []):
        count += 2 + len(slider.get("wearPlates", []))
        if slider.get("seat"):
            count += 1
        if slider.get("insert"):
            count += 1
    hot_runner = plan.get("hotRunner") if isinstance(plan.get("hotRunner"), dict) else {}
    for manifold in hot_runner.get("manifolds", []) if isinstance(hot_runner, dict) else []:
        count += 1 + len(manifold.get("nozzles", [])) + len(manifold.get("valvePins", []))
    count += len(hot_runner.get("sprueBushings", [])) if isinstance(hot_runner, dict) else 0
    return count


def build_stats(plan, design):
    features = plate_feature_counts(plan)
    holes = 0
    counterbores = 0
    pockets = 0
    for item in features.values():
        holes += item["holes"]
        counterbores += item["counterbores"]
        pockets += item["pockets"]
    cooling_bores = 0
    for circuit in plan.get("cooling", {}).get("circuits", []):
        cooling_bores += len(circuit.get("bores", []))
    return {
        "plates": len(plan.get("layout", {}).get("plates", [])),
        "holes": holes,
        "counterbores": counterbores,
        "pockets": pockets,
        "coolingBores": cooling_bores,
        "gates": len(plan.get("gating", {}).get("gates", [])),
        "runnerSegments": len(plan.get("gating", {}).get("runnerSegments", [])),
        "parts": component_count(plan, design),
    }


def build_plan(design, options=None):
    if not isinstance(design, dict) or not design:
        raise PlanError("缺少模具设计方案，无法生成加工计划")
    options = options if isinstance(options, dict) else {}
    warnings = []
    layout = build_layout(design, warnings)
    inserts, _integral = build_inserts(design, layout, warnings)
    locating_ring = build_locating_ring(design, layout, warnings)
    sprue = build_sprue(design, layout, warnings)
    sprue_bushing = build_sprue_bushing(layout, sprue, warnings)
    if locating_ring is not None:
        sprue["seatDiaMm"] = round_n(locating_ring["outerDiaMm"], 2)
    guide_pins, _guide_positions = build_guide_pins(design, layout, warnings)
    guide_bushings = build_guide_bushings(layout, guide_pins, warnings)
    guide_dia = finite(guide_pins[0].get("diaMm"), 20.0) if guide_pins else 20.0
    return_pins = build_return_pins(layout, guide_dia, warnings)
    screws = build_screws(design, layout, inserts, warnings)
    ko_holes = build_ko_holes(design, layout, warnings)
    ejector_pins = build_ejector_pins(design, layout, warnings, return_pins=return_pins,
                                      guide_pins=guide_pins, ko_holes=ko_holes, screws=screws)
    springs = build_springs(design, layout, return_pins, warnings)
    gating = build_gating(design, layout, warnings)
    hot_runner = build_hot_runner(design, layout, inserts, warnings, locating_ring=locating_ring)
    if hot_runner.get("enabled"):
        sprue_bushing = None
        warnings.append("热流道方案：不生成冷流道浇口套，改由分流板 + 热喷嘴 + 热浇口套进胶")
    cooling = build_cooling(design, layout, inserts, guide_pins, guide_bushings, return_pins,
                            ejector_pins, screws, sprue_bushing, warnings)
    sliders = build_sliders(design, layout, warnings)
    eye_bolts = build_eye_bolts(design, layout, warnings)
    water_fittings = assign_water_parts(cooling, design, warnings)
    if options.get("skipCooling") is True:
        cooling = {"circuits": []}
        water_fittings = []
        warnings.append("调用方要求跳过冷却水路，加工计划不含水路钻孔")
    plan = {
        "schema": SCHEMA,
        "coordinate": {"origin": "mold-center-parting-plane", "zUp": True, "units": "mm"},
        "layout": layout,
        "inserts": inserts,
        "guidePins": guide_pins,
        "guideBushings": guide_bushings,
        "returnPins": return_pins,
        "screws": screws,
        "ejectorPins": ejector_pins,
        "koHoles": ko_holes,
        "sprue": sprue,
        "cooling": cooling,
        "gating": gating,
        "hotRunner": hot_runner,
        "sliders": sliders,
        "springs": springs,
        "locatingRing": locating_ring,
        "sprueBushing": sprue_bushing,
        "eyeBolts": eye_bolts,
        "waterFittings": water_fittings,
        "stats": {},
        "warnings": warnings,
    }
    plan["stats"] = build_stats(plan, design)
    return plan


def looks_like_design(payload):
    return isinstance(payload, dict) and ("moldBase" in payload or "cavity" in payload or "product" in payload)


def run_plan(request):
    if not isinstance(request, dict):
        return {"ok": False, "plan": None, "warnings": [], "error": "请求必须是 JSON 对象"}
    design = request.get("design") if isinstance(request.get("design"), dict) else None
    if design is None and looks_like_design(request):
        design = request
    if design is None:
        return {"ok": False, "plan": None, "warnings": [], "error": "请求里没有可用的模具设计方案（design）"}
    options = request.get("options") if isinstance(request.get("options"), dict) else {}
    try:
        plan = build_plan(design, options)
    except PlanError as exc:
        return {"ok": False, "plan": None, "warnings": [], "error": str(exc)}
    except Exception as exc:
        return {"ok": False, "plan": None, "warnings": [], "error": "加工计划生成失败：" + str(exc)[:400]}
    return {"ok": True, "plan": plan, "warnings": plan.get("warnings", []), "error": None}


def parse_arguments(argv):
    input_path = ""
    output_path = ""
    index = 0
    while index < len(argv):
        token = argv[index]
        if token == "--input" and index + 1 < len(argv):
            input_path = argv[index + 1]
            index += 2
            continue
        if token == "--output" and index + 1 < len(argv):
            output_path = argv[index + 1]
            index += 2
            continue
        index += 1
    return input_path, output_path


def main(argv=None):
    argv = list(sys.argv[1:] if argv is None else argv)
    input_path, output_path = parse_arguments(argv)
    if not input_path or not output_path:
        print("用法：mold_machining.py --input design.json --output machining-plan.json", file=sys.stderr)
        return EXIT_ERROR
    if sys.version_info < (3, 8):
        print("需要 Python 3.8 及以上版本", file=sys.stderr)
        return EXIT_DEPENDENCY
    try:
        payload = read_json(input_path)
    except Exception as exc:
        notify("请求文件读取失败：" + str(exc))
        return EXIT_ERROR
    try:
        if isinstance(payload, dict) and "design" in payload:
            result = run_plan(payload)
            output = result
            code = EXIT_OK if result.get("ok") else EXIT_ERROR
        else:
            output = build_plan(payload, {})
            code = EXIT_OK
    except PlanError as exc:
        output = {"ok": False, "error": str(exc), "warnings": []}
        code = EXIT_ERROR
    except Exception as exc:
        output = {"ok": False, "error": "加工计划生成失败：" + str(exc)[:400], "warnings": []}
        code = EXIT_ERROR
    try:
        write_json(output_path, output)
    except Exception as exc:
        notify("结果文件写入失败：" + str(exc))
        return EXIT_ERROR
    if code == EXIT_OK:
        stats = (output.get("plan") or output).get("stats", {})
        notify("加工计划：板 " + str(stats.get("plates", 0)) + " · 孔 " + str(stats.get("holes", 0))
               + " · 水路 " + str(stats.get("coolingBores", 0)) + " · 零件 " + str(stats.get("parts", 0)))
    else:
        notify("加工计划失败：" + str(output.get("error")))
    return code


if __name__ == "__main__":
    sys.exit(main())
