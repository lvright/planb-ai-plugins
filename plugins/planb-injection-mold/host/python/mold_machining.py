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
from pathlib import Path

from mold_motion import angle_pin_plan as angle_pin_plan_for_slider, driven_distance, swept_clearance

DRAWING_DIR = Path(__file__).resolve().parents[3] / "planb-cadquery" / "host" / "drawing"
if (DRAWING_DIR / "engineering_fits.py").is_file():
    sys.path.insert(0, str(DRAWING_DIR))
    import engineering_fits
else:
    engineering_fits = None

SCHEMA = "planb-mold/machining/v1"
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


STANDARD_REFERENCE_NOTE = "公称尺寸规则，参考标准号与供应商目录，需复核"


def standard_part_rows(design):
    """
    设计标准件行；P0 数据未接入时返回空列表
    """
    rows = design.get("standardParts") if isinstance(design.get("standardParts"), list) else []
    return [item for item in rows if isinstance(item, dict)]


def find_standard_part(design, keywords):
    """
    按名称/规格/类别关键词找第一条标准件行
    """
    for item in standard_part_rows(design):
        label = (text_of(item.get("name")) + " " + text_of(item.get("spec")) + " "
                 + text_of(item.get("category")))
        for keyword in keywords:
            if keyword and keyword in label:
                return item
    return None


def part_geometry(design, keywords):
    """
    返回标准件 geometry 字段；缺 P0 数据时为空字典，调用方回退默认值
    """
    item = find_standard_part(design, keywords)
    geometry = item.get("geometry") if isinstance(item, dict) else None
    return dict(geometry) if isinstance(geometry, dict) else {}


def part_standard(design, keywords, fallback=""):
    item = find_standard_part(design, keywords)
    if isinstance(item, dict):
        return text_of(item.get("standard"), fallback)
    return fallback


def part_source(design, keywords, fallback=STANDARD_REFERENCE_NOTE):
    item = find_standard_part(design, keywords)
    if isinstance(item, dict):
        return text_of(item.get("source"), fallback)
    return fallback


def first_data_number(source, keys):
    """
    按字段顺序取第一个有限数字；缺失返回 None（与 0 区分）
    """
    if not isinstance(source, dict):
        return None
    for key in keys:
        try:
            number = float(source.get(key))
        except (TypeError, ValueError):
            continue
        if math.isfinite(number):
            return number
    return None


def first_geometry_number(geometry, keys):
    return first_data_number(geometry, keys)


def source_count(source, fallback=1, low=1, high=12):
    value = first_data_number(source, ("count",))
    if value is None:
        value = fallback
    return int(clamp(value, low, high))


def source_text(source, keys, fallback=""):
    if not isinstance(source, dict):
        return fallback
    for key in keys:
        value = text_of(source.get(key), "")
        if value:
            return value
    return fallback


def resolve_positions(source, count, half_width, half_length, margin_mm, warnings, label):
    """
    读取标准件绝对坐标；缺失/越界/数量不符时返回 None，由调用方按板叠推导

    坐标约定与加工计划一致：模具中心 (0,0)，单位 mm；positions 只给 xMm/yMm
    """
    positions = source.get("positions") if isinstance(source, dict) else None
    if not isinstance(positions, list) or not positions:
        return None
    usable = []
    rejected = 0
    for item in positions:
        if not isinstance(item, dict):
            continue
        x = first_data_number(item, ("xMm",))
        y = first_data_number(item, ("yMm",))
        if x is None or y is None:
            rejected += 1
            continue
        if abs(x) > half_width - margin_mm or abs(y) > half_length - margin_mm:
            rejected += 1
            continue
        point = (round_n(x, 2), round_n(y, 2))
        if point not in usable:
            usable.append(point)
    if rejected:
        warnings.append(label + "有 " + str(rejected) + " 个设计坐标缺失或超出模板边界，已忽略")
    if not usable:
        warnings.append(label + "设计坐标全部不可用，按板叠与标准尺寸推导")
        return None
    limit = int(source_count(source, len(usable), 1, 12)) if count is None else int(count)
    limit = max(1, min(limit, len(usable)))
    if len(usable) > limit:
        usable = usable[:limit]
    if count is not None and len(usable) != int(count):
        warnings.append(label + "设计数量 " + str(int(count)) + " 与可用坐标 " + str(len(usable))
                        + " 不一致，按可用坐标生成")
    return usable


def positions_from_pairs(pairs):
    return [(round_n(pair[0], 2), round_n(pair[1], 2)) for pair in pairs]


def build_layout(design, warnings):
    mold_base = design.get("moldBase") if isinstance(design.get("moldBase"), dict) else {}
    width = max(60.0, finite(mold_base.get("wMm"), 200.0))
    length = max(60.0, finite(mold_base.get("lMm"), 250.0))
    source_plates = mold_base.get("plates") if isinstance(mold_base.get("plates"), list) else []
    plate_stack = mold_base.get("plateStack") if isinstance(mold_base.get("plateStack"), dict) else {}
    detail_by_id = {}
    plate_details = mold_base.get("plateDetails") if isinstance(mold_base.get("plateDetails"), list) else []
    for detail in plate_details:
        if isinstance(detail, dict) and text_of(detail.get("id")):
            detail_by_id[text_of(detail.get("id"))] = detail
    entries = []
    if source_plates:
        for item in source_plates:
            if not isinstance(item, dict):
                continue
            plate_id = text_of(item.get("id"), "plate-" + str(len(entries) + 1))
            thickness = finite(item.get("thicknessMm"), 0.0)
            if thickness <= 0:
                continue
            detail = detail_by_id.get(plate_id) if isinstance(detail_by_id.get(plate_id), dict) else {}
            entries.append({
                "id": plate_id,
                "name": text_of(item.get("name"), text_of(detail.get("name"), plate_id)),
                "role": text_of(item.get("role"), ""),
                "thickness": thickness,
                "width": max(60.0, finite(item.get("wMm"), width)),
                "length": max(60.0, finite(item.get("lMm"), length)),
                "material": text_of(item.get("material"), text_of(detail.get("material"),
                                                                  text_of(mold_base.get("material"), "S50C"))),
                "hardnessHRC": first_data_number(detail, ("hardnessHRC",)),
                "finish": text_of(detail.get("finish"), ""),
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
            "material": entry.get("material", ""),
            "hardnessHRC": entry.get("hardnessHRC"),
            "finish": entry.get("finish", ""),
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


def top_clamp_plate(layout):
    """
    取最上方模板（面板/定模座板）；滑块斜导柱上端固定于此，热流道接线盒也安装在其顶面
    """
    plate = None
    for item in layout.get("plates", []):
        if plate is None or item["zTopMm"] > plate["zTopMm"]:
            plate = item
    return plate


def bottom_clamp_plate(layout):
    """
    取最下方模板（底板）
    """
    plate = None
    for item in layout.get("plates", []):
        if plate is None or item["zBottomMm"] < plate["zBottomMm"]:
            plate = item
    return plate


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
        warnings.append("镶件按模板直接加工（整体式），加工计划不单列镶件与大件沉台")
        return [], True
    return planned, False


def build_guide_pins(design, layout, warnings):
    """
    导柱：头部/颈部/杆径与标准号优先取设计数据，缺失时按公称尺寸规则推导
    """
    mold_base = design.get("moldBase") if isinstance(design.get("moldBase"), dict) else {}
    guide = mold_base.get("guide") if isinstance(mold_base.get("guide"), dict) else {}
    geometry = part_geometry(design, ("导柱",))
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
    dia = clamp(first_data_number(guide, ("pinDiaMm",)) or first_geometry_number(geometry, ("shaftDiaMm",))
                or 20.0, 10.0, 40.0)
    head_dia = clamp(first_data_number(guide, ("pinHeadDiaMm",))
                     or first_geometry_number(geometry, ("headDiaMm",)) or dia * 1.5,
                     dia + 2.0, dia * 2.4)
    head_thickness = clamp(first_data_number(guide, ("pinHeadThicknessMm",))
                           or first_geometry_number(geometry, ("headThicknessMm",)) or dia * 0.5,
                           6.0, 20.0)
    if support_plate is not None:
        head_thickness = min(head_thickness, max(6.0, support_plate["thicknessMm"] - 6.0))
    neck_dia = clamp(first_data_number(guide, ("neckDiaMm",))
                     or first_geometry_number(geometry, ("neckDiaMm",)) or dia * 0.92,
                     dia * 0.78, dia - 0.4)
    neck_length = clamp(first_data_number(guide, ("neckLengthMm",))
                        or first_geometry_number(geometry, ("neckLengthMm",)) or head_thickness * 0.4,
                        2.0, 12.0)
    chamfer = clamp(first_data_number(guide, ("chamferMm",))
                    or first_geometry_number(geometry, ("chamferMm",)) or dia * 0.06, 0.4, 2.0)
    half_width = layout["widthMm"] / 2.0
    half_length = layout["lengthMm"] / 2.0
    count = source_count(guide, 4, 2, 8) if first_data_number(guide, ("count",)) is not None else 4
    positions = resolve_positions(guide, count, half_width, half_length, dia * 1.5, warnings, "导柱")
    if positions is None:
        offset = clamp(round_n(dia * 1.5, 1), 20.0, min(layout["widthMm"], layout["lengthMm"]) / 2.0 - dia * 2.0)
        positions = [
            (round_n(half_width - offset, 2), round_n(half_length - offset, 2)),
            (round_n(-half_width + offset, 2), round_n(half_length - offset, 2)),
            (round_n(half_width - offset, 2), round_n(-half_length + offset, 2)),
            (round_n(-half_width + offset, 2), round_n(-half_length + offset, 2)),
        ][:count]
        if count > 4:
            warnings.append("导柱设计数量 " + str(count) + " 超过四角默认布置，已按四角生成")
    board_span = round_n(top_clamp["zTopMm"] - core_plate["zBottomMm"], 2)
    shaft_length = board_span
    library_length = first_data_number(guide, ("pinLengthMm",))
    if library_length is not None:
        if library_length < head_thickness + dia * 1.5:
            warnings.append("导柱设计长度 " + str(round_n(library_length, 1)) + " mm 小于头厚 + 1.5D，按板叠推导")
        elif library_length > board_span + head_thickness + 5.0:
            warnings.append("导柱设计长度 " + str(round_n(library_length, 1)) + " mm 超出板叠可用空间，按板叠推导")
        else:
            # 标准件总长 = 头厚 + 杆长，杆长按设计总长回算，孔系仍按板厚贯穿
            shaft_length = round_n(library_length - head_thickness, 2)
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
    standard = part_standard(design, ("导柱",), source_text(guide, ("standard",), "GB/T 4169.4-2006"))
    source = part_source(design, ("导柱",), source_text(guide, ("source",), STANDARD_REFERENCE_NOTE))
    data_quality = source_text(guide, ("dataQuality",), "reference")
    fit_pin = source_text(guide, ("fitPin",), "H7/g6")
    pins = []
    for index, position in enumerate(positions):
        pins.append({
            "id": "GP-" + str(index + 1),
            "xMm": position[0],
            "yMm": position[1],
            "diaMm": round_n(dia, 2),
            "shaftLengthMm": shaft_length,
            "headDiaMm": round_n(head_dia, 2),
            "headThicknessMm": round_n(head_thickness, 2),
            "neckDiaMm": round_n(neck_dia, 2),
            "neckLengthMm": round_n(neck_length, 2),
            "chamferMm": round_n(chamfer, 2),
            "libraryLengthMm": round_n(library_length, 2) if library_length is not None else None,
            "fit": fit_pin,
            "standard": standard,
            "source": source,
            "dataQuality": data_quality,
            "plates": plates,
        })
    return pins, positions


def build_guide_bushings(design, layout, guide_pins, warnings):
    """
    导套：法兰直径/压入长度/内孔优先取设计数据，缺失时按公称尺寸规则推导
    """
    if not guide_pins:
        return []
    mold_base = design.get("moldBase") if isinstance(design.get("moldBase"), dict) else {}
    guide = mold_base.get("guide") if isinstance(mold_base.get("guide"), dict) else {}
    geometry = part_geometry(design, ("导套",))
    cavity_plate = find_plate(layout, role="cavity")
    if cavity_plate is None:
        warnings.append("模架缺少 A 板，加工计划省略导套")
        return []
    standard = part_standard(design, ("导套",), source_text(guide, ("standard",), "GB/T 4169.3-2006"))
    source = part_source(design, ("导套",), source_text(guide, ("source",), STANDARD_REFERENCE_NOTE))
    data_quality = source_text(guide, ("dataQuality",), "reference")
    fit_bushing = source_text(guide, ("fitBushing",), "H7/r6")
    bushings = []
    for index, pin in enumerate(guide_pins):
        dia = finite(pin.get("diaMm"), 20.0)
        bore = first_data_number(guide, ("bushingBoreDiaMm",)) or first_geometry_number(geometry, ("boreDiaMm",)) or dia
        outer = clamp(first_data_number(guide, ("bushingOuterDiaMm",))
                      or first_geometry_number(geometry, ("outerDiaMm",)) or dia + 8.0,
                      bore + 4.0, dia + 24.0)
        head_thickness = clamp(first_data_number(guide, ("bushingHeadThicknessMm",))
                               or first_geometry_number(geometry, ("headThicknessMm",)) or dia * 0.4,
                               4.0, 14.0)
        length = cavity_plate["thicknessMm"]
        head_thickness = min(head_thickness, length * 0.5, max(4.0, length - 8.0))
        library_length = (first_data_number(guide, ("bushingLengthMm",))
                          or first_geometry_number(geometry, ("lengthMm",)))
        if index == 0 and library_length and abs(length - library_length) > 0.01:
            warnings.append("导套目录长度 %g mm 与 A 板厚度 %g mm 不同，按模板端面齐平建模，需确认非标长度"
                            % (library_length, length))
        head_dia = clamp(first_data_number(guide, ("bushingHeadDiaMm",))
                         or first_geometry_number(geometry, ("headDiaMm",)) or dia + 16.0,
                         outer + 2.0, outer + 24.0)
        chamfer = clamp(first_data_number(guide, ("chamferMm",))
                        or first_geometry_number(geometry, ("chamferMm",)) or dia * 0.05, 0.3, 1.5)
        bushings.append({
            "id": "GB-" + str(index + 1),
            "xMm": pin["xMm"],
            "yMm": pin["yMm"],
            "boreDiaMm": round_n(bore, 2),
            "outerDiaMm": round_n(outer, 2),
            "lengthMm": round_n(length, 2),
            "libraryLengthMm": library_length,
            "bodyLengthMm": round_n(length - head_thickness, 2),
            "headDiaMm": round_n(head_dia, 2),
            "headThicknessMm": round_n(head_thickness, 2),
            "chamferMm": round_n(chamfer, 2),
            "pressFitLengthMm": round_n(length - head_thickness - chamfer, 2),
            "pressFit": fit_bushing,
            "standard": standard,
            "source": source,
            "dataQuality": data_quality,
            "plateId": cavity_plate["id"],
        })
    return bushings


def build_return_pins(design, layout, guide_pin_dia, warnings):
    """
    回针（复位杆）：带头/直径/标准号优先取设计数据，缺失时按导柱直径推导
    """
    mold_base = design.get("moldBase") if isinstance(design.get("moldBase"), dict) else {}
    data = mold_base.get("returnPins") if isinstance(mold_base.get("returnPins"), dict) else {}
    geometry = part_geometry(design, ("回针", "复位杆"))
    ejector_plates = [plate for plate in layout["plates"] if plate["role"] == "ejector"]
    if not ejector_plates:
        warnings.append("模架缺少顶针板，加工计划省略回针")
        return []
    retainer = find_plate(layout, contains="retainer") or ejector_plates[0]
    core_plate = find_plate(layout, role="core")
    if core_plate is None:
        warnings.append("模架缺少 B 板，加工计划省略回针")
        return []
    return_dia = clamp(first_data_number(data, ("diaMm",))
                       or first_geometry_number(geometry, ("diaMm",))
                       or max(12.0, finite(guide_pin_dia, 20.0) - 6.0), 8.0, 30.0)
    count = source_count(data, 4, 2, 8)
    half_width = layout["widthMm"] / 2.0
    half_length = layout["lengthMm"] / 2.0
    positions = resolve_positions(data, count, half_width, half_length, return_dia * 1.2 + 2.0,
                                  warnings, "回针")
    if positions is None:
        spread = max(24.0, min(layout["widthMm"], layout["lengthMm"]) * 0.18)
        offset = clamp(round_n(return_dia * 1.5, 1), 20.0,
                       min(layout["widthMm"], layout["lengthMm"]) / 2.0 - return_dia * 2.0)
        rx = round_n(half_width - offset - spread, 2)
        ry = round_n(half_length - offset - spread, 2)
        rx = max(return_dia * 2.0, rx)
        ry = max(return_dia * 2.0, ry)
        positions = [
            (rx, ry), (-rx, ry), (rx, -ry), (-rx, -ry),
        ][:count]
    head_dia = clamp(first_data_number(data, ("headDiaMm",))
                     or first_geometry_number(geometry, ("headDiaMm",)) or return_dia * 1.5,
                     return_dia + 0.5, return_dia * 2.2)
    head_thickness = clamp(first_data_number(data, ("headThicknessMm",))
                           or first_geometry_number(geometry, ("headThicknessMm",)) or return_dia * 0.4,
                           4.0, 12.0)
    head_thickness = min(head_thickness, max(4.0, retainer["thicknessMm"] - 3.0))
    z_bottom = min(plate["zBottomMm"] for plate in ejector_plates)
    z_top = 0.0
    length = round_n(z_top - z_bottom, 2)
    plate_ids = []
    for plate in layout["plates"]:
        if plate["zBottomMm"] >= z_bottom - 0.01 and plate["zTopMm"] <= z_top + 0.01:
            plate_ids.append(plate["id"])
    if retainer["id"] not in plate_ids and retainer["zBottomMm"] >= z_bottom - 0.01:
        plate_ids.insert(0, retainer["id"])
    head_plate_id = plate_ids[0] if plate_ids else retainer["id"]
    standard = part_standard(design, ("回针", "复位杆"), "GB/T 4169.13-2006")
    source = part_source(design, ("回针", "复位杆"), STANDARD_REFERENCE_NOTE)
    data_quality = source_text(data, ("dataQuality",), "reference")
    pins = []
    for index, position in enumerate(positions):
        pins.append({
            "id": "RP-" + str(index + 1),
            "xMm": position[0],
            "yMm": position[1],
            "diaMm": round_n(return_dia, 2),
            "lengthMm": length,
            "headDiaMm": round_n(head_dia, 2),
            "headThicknessMm": round_n(head_thickness, 2),
            "headPlateId": head_plate_id,
            "fit": "H7/g6",
            "standard": standard,
            "source": source,
            "dataQuality": data_quality,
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
    """
    内六角螺钉：规格/头径/螺纹长度优先取设计数据，缺失时按公称尺寸规则推导

    设计数据按板叠分组给出（fromPlate/toPlate），与默认三组一一对应时覆盖默认值，
    按实际孔位核对沉台与剩余钢料，啮合不足保留实值供审图
    """
    mold_base = design.get("moldBase") if isinstance(design.get("moldBase"), dict) else {}
    spec = text_of(mold_base.get("screwSpec"), "M10")
    default_thread = clamp(first_number(r"M\s*(\d+(?:\.\d+)?)", spec, 10.0), 6.0, 24.0)
    geometry = part_geometry(design, ("螺钉",))
    default_head = round_n(default_thread * 1.6, 1)
    default_head_depth = round_n(default_thread * 1.0, 1)
    default_pitch = first_geometry_number(geometry, ("pitchMm",)) or round_n(default_thread * 0.15, 2)
    default_standard = part_standard(design, ("螺钉",), "GB/T 70.1-2008")
    default_source = part_source(design, ("螺钉",), STANDARD_REFERENCE_NOTE)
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
    cavity_plate = find_plate(layout, role="cavity")
    half_width = layout["widthMm"] / 2.0
    half_length = layout["lengthMm"] / 2.0

    def default_group(key, from_plate, to_plate, margin_x, margin_y, clamp_plate):
        return {
            "key": key,
            "from": from_plate,
            "to": to_plate,
            "clearance": [from_plate["id"]],
            "positions": mid_edge_positions(layout["widthMm"], layout["lengthMm"], margin_x, margin_y),
            "clampPlate": clamp_plate,
            "threadDia": default_thread,
            "headDia": default_head,
            "headDepth": default_head_depth,
            "threadLength": round_n(default_thread * 1.5, 1),
            "pitch": default_pitch,
            "standard": default_standard,
            "spec": text_of(spec, "M" + str(int(round(default_thread)))),
            "source": default_source,
            "dataQuality": "reference",
        }

    groups = []
    if top_clamp is not None and cavity_plate is not None:
        groups.append(default_group("TC", top_clamp, cavity_plate, 25.0, 25.0, None))
    if core_plate is not None and support_plate is not None:
        groups.append(default_group("CS", core_plate, support_plate, 18.0, 20.0, core_plate))
    if retainer is not None and ejector_plate is not None:
        groups.append(default_group("ER", retainer, ejector_plate, 25.0, 25.0, None))
    if len(groups) < 3:
        warnings.append("可用于板叠连接的模板不足，螺钉只生成 " + str(len(groups)) + " 组")
    source_rows = mold_base.get("screws") if isinstance(mold_base.get("screws"), list) else []
    overridden = 0
    appended = 0
    for row_index, entry in enumerate(source_rows[:8]):
        if not isinstance(entry, dict):
            continue
        from_plate = find_plate(layout, plate_id=text_of(entry.get("fromPlate"),
                                                        text_of(entry.get("fromPlateId"))))
        to_plate = find_plate(layout, plate_id=text_of(entry.get("toPlate"),
                                                      text_of(entry.get("toPlateId"))))
        if from_plate is None or to_plate is None or from_plate["id"] == to_plate["id"]:
            warnings.append("螺钉设计分组 " + str(row_index + 1) + " 的模板 id 不在板叠中，已跳过")
            continue
        thread = clamp(first_data_number(entry, ("threadDiaMm",))
                       or first_geometry_number(geometry, ("threadDiaMm",)) or default_thread,
                       5.0, 30.0)
        head_dia = clamp(first_data_number(entry, ("headDiaMm",))
                         or first_geometry_number(geometry, ("headDiaMm",)) or thread * 1.6,
                         thread + 1.0, thread * 2.4)
        head_depth = clamp(first_data_number(entry, ("headDepthMm",))
                           or first_geometry_number(geometry, ("headHeightMm",)) or thread * 1.0,
                           3.0, max(3.0, from_plate["thicknessMm"] - 2.0))
        thread_length = clamp(first_data_number(entry, ("threadLengthMm",))
                              or first_geometry_number(geometry, ("threadLengthMm",)) or thread * 1.5,
                              thread, thread * 4.0)
        count = source_count(entry, 4, 1, 8)
        positions = resolve_positions(entry, count, half_width, half_length, 14.0,
                                      warnings, "螺钉 " + str(row_index + 1))
        if positions is None:
            positions = mid_edge_positions(layout["widthMm"], layout["lengthMm"], 25.0, 25.0)[:count]
        payload = {
            "key": "S" + str(row_index + 1),
            "from": from_plate,
            "to": to_plate,
            "clearance": [from_plate["id"]],
            "positions": positions,
            "clampPlate": from_plate if from_plate["id"] in pocket_by_plate else None,
            "threadDia": round_n(thread, 2),
            "headDia": round_n(head_dia, 2),
            "headDepth": round_n(head_depth, 2),
            "threadLength": round_n(thread_length, 2),
            "pitch": first_geometry_number(geometry, ("pitchMm",)) or round_n(thread * 0.15, 2),
            "standard": text_of(entry.get("standard"), default_standard),
            "spec": text_of(entry.get("spec"), "M" + str(int(round(thread)))),
            "source": text_of(entry.get("source"), default_source),
            "dataQuality": text_of(entry.get("dataQuality"), "reference"),
        }
        matched = None
        for group in groups:
            if group["from"]["id"] == from_plate["id"] and group["to"]["id"] == to_plate["id"]:
                matched = group
                break
        if matched is not None:
            keep_key = matched["key"]
            matched.update(payload)
            matched["key"] = keep_key
            overridden += 1
        else:
            groups.append(payload)
            appended += 1
    if overridden or appended:
        warnings.append("螺钉按设计数据生成：覆盖标准三组 " + str(overridden) + " 组，追加 " + str(appended) + " 组")
    screws = []
    index = 0
    for group in groups:
        from_plate = group["from"]
        to_plate = group["to"]
        thread_dia = finite(group.get("threadDia"), default_thread)
        head_dia = finite(group.get("headDia"), default_head)
        head_depth = min(finite(group.get("headDepth"), default_head_depth),
                         max(3.0, from_plate["thicknessMm"] - 2.0))
        thread_depth_base = max(thread_dia, finite(group.get("threadLength"), thread_dia * 1.5))
        downward = (to_plate["zBottomMm"] + to_plate["zTopMm"]) < (from_plate["zBottomMm"] + from_plate["zTopMm"])
        pocket = pocket_by_plate.get(to_plate["id"])
        library_length = first_data_number(next((entry for entry in source_rows
                                                 if isinstance(entry, dict)
                                                 and text_of(entry.get("fromPlate")) == from_plate["id"]
                                                 and text_of(entry.get("toPlate")) == to_plate["id"]), {}),
                                           ("lengthMm",))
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
            # 仅螺孔与沉台投影相交时扣除沉台深度，孔底保留 1 mm，不能将不足值向上取整。
            available = to_plate["thicknessMm"]
            if pocket:
                dx = max(0, abs(x) - pocket["halfX"] - 0.01)
                dy = max(0, abs(y) - pocket["halfY"] - 0.01)
                if math.hypot(dx, dy) <= thread_dia / 2:
                    if ("top" if downward else "bottom") == pocket["opening"]:
                        warnings.append("螺钉 " + group["key"] + " 从沉台开口侧进入，须重新布孔，已跳过")
                        continue
                    available -= pocket["sizeZ"]
            thread_depth = round_n(min(thread_depth_base, available - 1.0), 2)
            if thread_depth < 3:
                warnings.append("螺钉 " + group["key"] + " 孔底余厚不足，已跳过，须重新布孔")
                continue
            if thread_depth < thread_dia:
                warnings.append("螺钉 " + group["key"] + " 螺纹啮合 " + str(thread_depth)
                                + " mm 小于 1D（" + str(thread_dia) + " mm），需复核板厚或沉台")
            length = round_n(from_plate["thicknessMm"] + thread_depth, 2)
            index += 1
            screws.append({
                "id": "SC-" + group["key"] + "-" + str(index).zfill(2),
                "fromPlateId": from_plate["id"],
                "toPlateId": to_plate["id"],
                "xMm": round_n(x, 2),
                "yMm": round_n(y, 2),
                "threadDiaMm": round_n(thread_dia, 2),
                "lengthMm": length,
                "libraryLengthMm": round_n(library_length, 2) if library_length is not None else None,
                "headDiaMm": round_n(head_dia, 2),
                "headDepthMm": round_n(head_depth, 2),
                "threadDepthMm": round_n(thread_depth, 2),
                "threadLengthMm": round_n(thread_depth, 2),
                "pitchMm": round_n(finite(group.get("pitch"), default_pitch), 2),
                "spec": text_of(group.get("spec"), ""),
                "standard": text_of(group.get("standard"), default_standard),
                "source": text_of(group.get("source"), default_source),
                "dataQuality": text_of(group.get("dataQuality"), "reference"),
                "fit": "6H/6g",
                "clearancePlateIds": list(group["clearance"]),
            })
    if len(screws) < 12:
        warnings.append("内六角螺钉只有 " + str(len(screws)) + " 支，低于标准模架建议的 12 支")
    return screws


def avoid_ejector_collisions(pins, layout, return_pins, guide_pins, ko_holes, screws, warnings, support_pillars=None):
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
    for item in support_pillars or []:
        obstacles.append({
            "label": "支撑柱 " + text_of(item.get("id"), ""),
            "xMm": finite(item.get("xMm")), "yMm": finite(item.get("yMm")),
            "radiusMm": (finite(item.get("seatDiaMm"), finite(item.get("diaMm"), 25.0) + 6.0) + HOLE_CLEARANCE_MM) / 2.0,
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


def build_ejector_pins(design, layout, warnings, return_pins=None, guide_pins=None, ko_holes=None, screws=None,
                       support_pillars=None):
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
    mold_base = design.get("moldBase") if isinstance(design.get("moldBase"), dict) else {}
    ejector_data = mold_base.get("ejector") if isinstance(mold_base.get("ejector"), dict) else {}
    geometry = part_geometry(design, ("顶针",))
    default_dia = clamp(first_data_number(ejector_data, ("ejectorPinDiaMm",))
                        or first_geometry_number(geometry, ("diaMm",)) or 4.0, 1.5, 12.0)
    head_dia_geometry = first_geometry_number(geometry, ("headDiaMm",))
    head_thickness_geometry = first_geometry_number(geometry, ("headThicknessMm",))
    standard = part_standard(design, ("顶针",), "GB/T 4169.1-2006")
    source_note = part_source(design, ("顶针",), STANDARD_REFERENCE_NOTE)
    data_quality = source_text(ejector_data, ("dataQuality",), "reference")
    parting_position = finite(product.get("partingPositionMm"), finite(product.get("heightMm"), 10.0) * 0.5)
    top_z = round_n(-max(0.5, parting_position), 2)
    bottom_z = ejector_plate["zBottomMm"]
    plate_ids = []
    head_thickness = None
    pins = []
    for item in source:
        if not isinstance(item, dict):
            continue
        dia = clamp(finite(item.get("diaMm"), default_dia), 1.5, 12.0)
        head_dia = round_n(max(dia + 2.0, dia * 1.8, finite(head_dia_geometry, 0.0)
                               if finite(head_dia_geometry, 0.0) > dia else 0.0), 1)
        head_thickness = clamp(round_n(finite(head_thickness_geometry, dia * 1.2), 1), 3.0, 8.0)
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
            "headThicknessMm": round_n(head_thickness, 2),
            "tipChamferMm": round_n(clamp(dia * 0.12, 0.2, 0.6), 2),
            "standard": standard,
            "source": source_note,
            "dataQuality": data_quality,
            "plateIds": [dict(entry) for entry in plate_ids],
        })
    if len(source) > len(pins):
        warnings.append("部分顶针长度不足，已从加工计划剔除")
    pins = avoid_ejector_collisions(pins, layout, return_pins, guide_pins, ko_holes, screws, warnings,
                                    support_pillars=support_pillars)
    return pins


def build_ko_holes(design, layout, warnings):
    """
    KO 顶出孔：优先 design.ejection.koHole，缺失时读模架 ejector 数据
    """
    ejection = design.get("ejection") if isinstance(design.get("ejection"), dict) else {}
    mold_base = design.get("moldBase") if isinstance(design.get("moldBase"), dict) else {}
    ejector_data = mold_base.get("ejector") if isinstance(mold_base.get("ejector"), dict) else {}
    ko = ejection.get("koHole") if isinstance(ejection.get("koHole"), dict) else {}
    dia = clamp(first_data_number(ko, ("diaMm",))
                or first_data_number(ejector_data, ("koHoleDiaMm",)) or 32.0, 16.0, 80.0)
    count = int(clamp(first_data_number(ko, ("count",))
                      or first_data_number(ejector_data, ("koHoleCount",)) or 2, 1, 4))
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
    """
    复位弹簧：外径/线径/自由长度/压缩长度/刚度优先取设计数据，缺失时按回针位置推导

    压缩率按安装空间与自由长度估算，写进加工计划供结构校核；几何由装配按安装长度绘制
    """
    ejection = design.get("ejection") if isinstance(design.get("ejection"), dict) else {}
    mold_base = design.get("moldBase") if isinstance(design.get("moldBase"), dict) else {}
    ejector_data = mold_base.get("ejector") if isinstance(mold_base.get("ejector"), dict) else {}
    geometry = part_geometry(design, ("弹簧", "复位弹簧"))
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
    outer_dia = clamp(first_data_number(ejector_data, ("springOuterDiaMm",))
                      or first_geometry_number(geometry, ("outerDiaMm",))
                      or first_number(r"[Φφ]\s*(\d+(?:\.\d+)?)", spec, 25.0), 10.0, 60.0)
    wire_dia = clamp(first_data_number(ejector_data, ("springWireDiaMm",))
                     or first_geometry_number(geometry, ("wireDiaMm",))
                     or round_n(outer_dia * 0.16, 1), 1.5, 10.0)
    return_dia = max((finite(pin.get("diaMm"), 0.0) for pin in return_pins), default=0.0)
    library_outer = outer_dia
    if outer_dia - 2 * wire_dia < return_dia + 0.5:
        outer_dia = math.ceil(return_dia + 2 * wire_dia + 0.5)
        warnings.append("弹簧内孔与回针冲突，模型外径由 Φ%g 改为 Φ%g，刚度、压并行程和采购规格需重选" %
                        (library_outer, outer_dia))
    free_length = clamp(first_data_number(ejector_data, ("springFreeLengthMm",))
                        or first_geometry_number(geometry, ("freeLengthMm",))
                        or first_number(r"[×xX*]\s*(\d+(?:\.\d+)?)", spec, 75.0), 20.0, 300.0)
    gap = round_n(support_plate["zBottomMm"] - ejector_plate["zTopMm"], 2)
    if gap <= 2.0:
        gap = round_n(max(free_length * 0.75, 20.0), 2)
    # 座间距大于目录自由长度会使弹簧悬空。先按预压留量确定待选外形，禁止沿用原采购号。
    provisional = bool((design.get("parting") or {}).get("profiled") and gap >= free_length)
    if provisional:
        free_length = math.ceil(gap / 0.85 / 5) * 5
        warnings.append("复位弹簧按座间距 %g mm 暂拟自由长 %g mm，须按预压力、行程和疲劳寿命选型" %
                        (gap, free_length))
    compressed = first_data_number(ejector_data, ("springCompressedLengthMm",))
    if compressed is None:
        compressed = first_geometry_number(geometry, ("compressedLengthMm",))
    if compressed is None or compressed <= 0:
        compressed = clamp(gap, free_length * 0.6, free_length * 0.85)
    compressed = clamp(compressed, free_length * 0.5, free_length * 0.95)
    coils = first_geometry_number(geometry, ("activeCoils",))
    if coils is None:
        coils = round_n(free_length / max(2.0, wire_dia * 2.6))
    coils = int(clamp(coils, 3, 12))
    rate = first_geometry_number(geometry, ("rateNPerMm",))
    if not rate or library_outer != outer_dia:
        # 圆柱螺旋压缩弹簧刚度参考：G·d⁴/(8·D³·n)，G≈79000 N/mm²
        mean_dia = max(wire_dia * 2.0, outer_dia - wire_dia)
        rate = round_n(79000.0 * wire_dia ** 4 / (8.0 * mean_dia ** 3 * max(1, coils)), 2)
    solid_length = first_geometry_number(geometry, ("solidLengthMm",))
    if solid_length is None:
        solid_length = round_n(wire_dia * (coils + 1.5), 2)
    # 方铁高度是机构空间上限。斜顶随推板前进，不能把压并后的空间算作有效行程。
    lifter_stroke = max((finite(item.get("strokeMm")) for item in design.get("sliders", [])
                         if item.get("kind") == "lifter"), default=0)
    if (design.get("parting") or {}).get("rim"):
        # 弹簧在两座面间安装，顶出须至少越过整段凸台，另需脱件余量。
        compressed = min(gap, free_length)
        lifter_stroke = max(lifter_stroke, finite(design["parting"].get("bossHeightMm")))
        if gap >= free_length:
            warnings.append("复位弹簧自由长度不大于座间距，无法保证预压，须重选后开模")
    residual = round_n(min(gap, compressed) - solid_length, 2)
    blocked = residual <= lifter_stroke
    if blocked:
        warnings.append("复位弹簧压并前最多可再压缩 %g mm，未覆盖目标顶出 %g mm，须重选弹簧与安装深度，禁止按当前方案开模" %
                        (max(0, residual), lifter_stroke))
    standard = part_standard(design, ("弹簧", "复位弹簧"), "GB/T 2089-2009")
    source_note = part_source(design, ("弹簧", "复位弹簧"), STANDARD_REFERENCE_NOTE)
    data_quality = source_text(ejector_data, ("dataQuality",), "reference")
    if library_outer != outer_dia or provisional:
        source_note = "按回针直径推算的避空外径，须按负载、行程、压并长度重新选型"
        standard = "待选型"
        data_quality = "reference"
    count = int(clamp(len(return_pins), 2, 8))
    if source and isinstance(source[0], dict):
        count = min(count, source_count(source[0], count, 1, 8))
    springs = []
    for index, pin in enumerate(return_pins[:count]):
        springs.append({
            "id": "SP-" + str(index + 1),
            "xMm": pin["xMm"],
            "yMm": pin["yMm"],
            "libraryOuterDiaMm": library_outer,
            "selectionRequired": library_outer != outer_dia or blocked or provisional,
            "travelToSolidMm": residual,
            "travelInsufficient": blocked,
            "requiredTravelMm": lifter_stroke,
            "outerDiaMm": round_n(outer_dia, 2),
            "wireDiaMm": round_n(wire_dia, 2),
            "freeLengthMm": round_n(free_length, 2),
            "compressedLengthMm": round_n(compressed, 2),
            "installedLengthMm": round_n(compressed, 2),
            "solidLengthMm": round_n(solid_length, 2),
            "rateNPerMm": round_n(rate, 2),
            "coils": coils,
            "compressionRatio": round_n(compressed / free_length, 3),
            "plateId": ejector_plate["id"],
            "seatPlateId": support_plate["id"],
            "standard": standard,
            "source": source_note,
            "dataQuality": data_quality,
        })
    return springs


def build_locating_ring(design, layout, warnings):
    """
    定位圈：外径/内孔/高度/标准号优先取设计数据，缺失时按注塑机吨位推导
    """
    mold_base = design.get("moldBase") if isinstance(design.get("moldBase"), dict) else {}
    machine = design.get("machine") if isinstance(design.get("machine"), dict) else {}
    data = mold_base.get("locatingRing") if isinstance(mold_base.get("locatingRing"), dict) else {}
    geometry = part_geometry(design, ("定位圈",))
    standard_parts = design.get("standardParts") if isinstance(design.get("standardParts"), list) else []
    outer_dia = first_data_number(data, ("outerDiaMm",)) or first_geometry_number(geometry, ("outerDiaMm",))
    if not outer_dia:
        for item in standard_parts:
            if not isinstance(item, dict):
                continue
            if "定位圈" in text_of(item.get("name")) or "定位圈" in text_of(item.get("spec")):
                outer_dia = first_number(r"[Φφ]\s*(\d+(?:\.\d+)?)", text_of(item.get("spec")), 0.0)
                break
    if not outer_dia:
        tonnage = finite(machine.get("tonnageT"), 0.0)
        width = finite(mold_base.get("wMm"), 200.0)
        outer_dia = 120.0 if (tonnage >= 250 or width >= 400) else 100.0
    outer_dia = clamp(outer_dia, 60.0, 200.0)
    inner_dia = clamp(first_data_number(data, ("innerDiaMm",))
                      or first_geometry_number(geometry, ("innerDiaMm",))
                      or min(outer_dia * 0.5, 52.0), 16.0, outer_dia - 10.0)
    thickness = clamp(first_data_number(data, ("heightMm", "thicknessMm"))
                      or first_geometry_number(geometry, ("heightMm", "thicknessMm")) or 10.0,
                      4.0, 40.0)
    top_plate = None
    for plate in layout["plates"]:
        if top_plate is None or plate["zTopMm"] > top_plate["zTopMm"]:
            top_plate = plate
    if top_plate is None:
        warnings.append("模架缺少面板，加工计划省略定位圈")
        return None
    return {
        "outerDiaMm": round_n(outer_dia, 2),
        "innerDiaMm": round_n(inner_dia, 2),
        "thicknessMm": round_n(thickness, 2),
        "heightMm": round_n(thickness, 2),
        "boltHoleCount": int(first_data_number(data, ("boltHoleCount",))
                             or first_geometry_number(geometry, ("boltHoleCount",)) or 2),
        "standard": part_standard(design, ("定位圈",), source_text(data, ("standard",), "厂标（参考）")),
        "source": part_source(design, ("定位圈",), source_text(data, ("source",), STANDARD_REFERENCE_NOTE)),
        "dataQuality": source_text(data, ("dataQuality",), "reference"),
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


def build_sprue_bushing(design, layout, sprue, warnings):
    """
    浇口套：外径/法兰/长度/锥孔优先取设计数据；超过面板到分型面的可用长度时按板叠截断
    """
    mold_base = design.get("moldBase") if isinstance(design.get("moldBase"), dict) else {}
    data = mold_base.get("sprueBushing") if isinstance(mold_base.get("sprueBushing"), dict) else {}
    geometry = part_geometry(design, ("浇口套",))
    top_z = finite(sprue.get("topZmm"), 0.0)
    available = max(10.0, top_z)
    outer_dia = clamp(first_data_number(data, ("outerDiaMm",))
                      or first_geometry_number(geometry, ("outerDiaMm",)) or 24.0, 12.0, 120.0)
    flange_dia = clamp(first_data_number(data, ("flangeDiaMm",))
                       or first_geometry_number(geometry, ("flangeDiaMm",)) or outer_dia + 20.0,
                       outer_dia + 4.0, 180.0)
    flange_thickness = clamp(first_data_number(data, ("flangeThicknessMm",))
                             or first_geometry_number(geometry, ("flangeThicknessMm",)) or 10.0,
                             4.0, 30.0)
    library_length = first_data_number(data, ("lengthMm",)) or first_geometry_number(geometry, ("lengthMm",))
    length = available
    if library_length is not None:
        if library_length > available + 0.5 and (design.get("gating") or {}).get("type") != "direct":
            warnings.append("浇口套设计长度 " + str(round_n(library_length, 1)) + " mm 超过面板顶面到分型面可用长度 "
                            + str(round_n(available, 1)) + " mm，按板叠可用长度建模（标准件规格保留）")
        elif library_length >= 10.0:
            length = min(available, library_length)
    big_radius = finite(sprue.get("bigRadiusMm"), 4.0)
    bore = round_n(max(outer_dia * 0.2, big_radius * 2.0 + 1.0), 2)
    small_dia = first_data_number(data, ("smallDiaMm",)) or first_geometry_number(geometry, ("smallDiaMm",))
    big_dia = first_data_number(data, ("bigDiaMm",)) or first_geometry_number(geometry, ("bigDiaMm",))
    if small_dia is not None and big_dia is not None:
        bore = round_n(max(bore, big_dia + 1.0), 2)
    return {
        "type": text_of(data.get("type"), source_text(geometry, ("type",), "A 型")),
        "outerDiaMm": round_n(outer_dia, 2),
        "boreMm": round_n(bore, 2),
        "smallDiaMm": round_n(small_dia, 2) if small_dia is not None else None,
        "bigDiaMm": round_n(big_dia, 2) if big_dia is not None else None,
        "flangeDiaMm": round_n(flange_dia, 2),
        "flangeThicknessMm": round_n(min(flange_thickness, length * 0.5), 2),
        "lengthMm": round_n(length, 2),
        "libraryLengthMm": round_n(library_length, 2) if library_length is not None else None,
        "standard": part_standard(design, ("浇口套",), source_text(data, ("standard",), "厂标（参考）")),
        "source": part_source(design, ("浇口套",), source_text(data, ("source",), STANDARD_REFERENCE_NOTE)),
        "dataQuality": source_text(data, ("dataQuality",), "reference"),
        "center": {"xMm": 0.0, "yMm": 0.0, "zMm": round_n(length / 2.0, 2)},
    }


def build_gating(design, layout, warnings):
    product = design.get("product") if isinstance(design.get("product"), dict) else {}
    gating = design.get("gating") if isinstance(design.get("gating"), dict) else {}
    gate = gating.get("gate") if isinstance(gating.get("gate"), dict) else {}
    runner = gating.get("runner") if isinstance(gating.get("runner"), dict) else {}
    is_hot_runner = text_of(gating.get("type"), "") == "hot-runner"
    sprue = build_sprue(design, layout, warnings)
    if gating.get("type") == "direct":
        outlet = gate["widthMm"]
        return {"type": "direct", "runnerRadiusMm": 0, "runnerSegments": [], "runnerLengthMm": 0,
                "gates": [{"cavityLabel": cavity_instances(design)[0]["label"], "type": "direct",
                           "xMm": 0, "yMm": 0, "zMm": gate.get("heightMm", product["heightMm"]),
                           "widthMm": outlet, "depthMm": outlet, "landMm": 0, "direction": [0, 0]}]}
    if is_hot_runner:
        # 热流道没有冷流道凝料，浇口由热喷嘴直接对位型腔中心；模板只需喷嘴孔与分流板沉台。
        # 浇口坐标与热喷嘴 x/y 同为模具全局坐标（实例排位中心），供同轴校核按 insertId/cavityLabel 匹配
        product_height = finite(product.get("heightMm"), 60.0)
        parting_position = finite(product.get("partingPositionMm"), product_height * 0.6)
        upper_height = round_n(max(0.5, product_height - parting_position), 2)
        valve_gate_dia = clamp(finite(gate.get("depthMm"), 2.0), 0.8, 4.0)
        hot_gates = []
        for instance in cavity_instances(design):
            hot_gates.append({
                "cavityLabel": instance["label"],
                "type": "hot-valve-gate",
                "xMm": round_n(instance["cxMm"], 2),
                "yMm": round_n(instance["cyMm"], 2),
                "zMm": upper_height,
                "widthMm": round_n(valve_gate_dia, 2),
                "depthMm": round_n(valve_gate_dia, 2),
                "landMm": 1.0,
                "direction": [0.0, -1.0],
            })
        return {
            "runnerRadiusMm": 0.0,
            "runnerSegments": [],
            "gates": hot_gates,
            "sprueBore": None,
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
            "topRadiusMm": finite(sprue.get("smallRadiusMm"), 2.0),
            "bottomRadiusMm": finite(sprue.get("bigRadiusMm"), 4.0),
            "topZmm": finite(sprue.get("topZmm"), 0.0),
            "bottomZmm": 0.0,
        },
        "runnerLengthMm": round_n(runner_length, 2),
    }


def collect_cooling_obstacles(layout, guide_pins, guide_bushings, return_pins, ejector_pins, screws,
                             sprue_bushing, dowel_pins=None):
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
        for pin in dowel_pins or []:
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
                  sprue_bushing, warnings, dowel_pins=None, lifters=None):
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
                                          screws, sprue_bushing, dowel_pins=dowel_pins)
    for lifter in lifters or []:
        body = lifter["body"]
        center = body["center"]
        obstacles[core_plate["id"]].append({
            "xMm": center["xMm"], "yMm": center["yMm"],
            "radiusMm": math.hypot(body["xMm"], body["yMm"]) / 2 + 3.0,
            "zMinMm": core_plate["zBottomMm"], "zMaxMm": body["headTopZmm"],
        })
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
    circuit_by_side = {}
    for circuit in circuits:
        circuit_by_side.setdefault(circuit.get("side"), []).append(circuit)
    # 隔水片/喷泉管：设计给类型与平面位置，加工计划解析插入深度与所在镶件/模板，
    # 与顶针/螺钉/回针做净距寻优；孔在镶件与 B 板上真实切除
    baffles = []
    bubblers = []
    core_insert = None
    for insert in inserts:
        if insert.get("kind") == "core":
            core_insert = insert
            break
    core_insert_z = finite((core_insert or {}).get("size", {}).get("zMm"), finite(core_plate["thicknessMm"] if core_plate else 50.0, 50.0))
    insert_bottom = -core_insert_z
    design_cooling = design.get("cooling") if isinstance(design.get("cooling"), dict) else {}
    design_holes = []
    for item in design_cooling.get("baffles") if isinstance(design_cooling.get("baffles"), list) else []:
        design_holes.append((item, "baffle"))
    for item in design_cooling.get("bubblers") if isinstance(design_cooling.get("bubblers"), list) else []:
        design_holes.append((item, "bubbler"))
    if design_holes and core_plate is not None:
        product = design.get("product") if isinstance(design.get("product"), dict) else {}
        parting_position = finite(product.get("partingPositionMm"), 0.0)
        for hole_index, (item, hole_type) in enumerate(design_holes[:8]):
            if not isinstance(item, dict):
                continue
            hole_dia = clamp(finite(item.get("diaMm"), diameter), 4.0, 20.0)
            # 预留型芯底壁，隔水片不可伸入产品实体。
            z_top = round_n(-parting_position - max(2.5, hole_dia / 2), 2)
            z_bottom = round_n((core_plate["zBottomMm"] if core_plate is not None else insert_bottom) + 6.0, 2)
            if z_top - z_bottom < 12.0:
                z_bottom = round_n(max(core_plate["zBottomMm"] + 1, z_top - 12), 2)
            if z_top - z_bottom < hole_dia:
                warnings.append("型芯底壁不足以容纳冷却附件，已跳过并要求重选水路")
                continue
            base_x = finite(item.get("xMm"), 0.0)
            base_y = finite(item.get("yMm"), 0.0)
            obstacle_list = obstacles.get(core_plate["id"], []) if core_plate is not None else []
            best = None
            for step_x, step_y in ((0.0, 0.0), (8.0, 0.0), (-8.0, 0.0), (0.0, 8.0), (0.0, -8.0),
                                   (16.0, 0.0), (-16.0, 0.0), (0.0, 16.0), (0.0, -16.0)):
                trial_x = base_x + step_x
                trial_y = base_y + step_y
                clearance = 999.0
                pair = ""
                for obstacle in obstacle_list:
                    if z_top + hole_dia / 2.0 < obstacle["zMinMm"] or z_bottom - hole_dia / 2.0 > obstacle["zMaxMm"]:
                        continue
                    gap = math.hypot(trial_x - obstacle["xMm"], trial_y - obstacle["yMm"]) - obstacle["radiusMm"] - hole_dia / 2.0
                    if gap < clearance:
                        clearance = gap
                        pair = str(obstacle.get("xMm")) + "," + str(obstacle.get("yMm"))
                if best is None or clearance > best[0]:
                    best = (clearance, pair, trial_x, trial_y)
                if clearance >= 0.6:
                    break
            clearance, pair, use_x, use_y = best if best else (999.0, "", base_x, base_y)
            record = {
                "id": text_of(item.get("id"), ("BUB-" if hole_type == "bubbler" else "BAF-") + str(hole_index + 1)),
                "xMm": round_n(use_x, 2),
                "yMm": round_n(use_y, 2),
                "zTopMm": z_top,
                "zBottomMm": z_bottom,
                "diaMm": round_n(hole_dia, 2),
                "type": hole_type,
                "plateId": core_plate["id"] if core_plate is not None else "",
                "insertId": "insert-" + text_of((core_insert or {}).get("id"), "core"),
                "clearanceToEjectorMm": round_n(clearance, 3),
                "clearancePair": pair,
                "standard": text_of(item.get("standard"), "厂标（参考）"),
                "source": STANDARD_REFERENCE_NOTE,
            }
            if clearance < 0.5:
                warnings.append((("喷泉管 " if hole_type == "bubbler" else "隔水片 ") + record["id"]
                                 + " 与顶针/螺钉/回针净距 " + str(round_n(clearance, 2)) + " mm，需调整位置"))
            if hole_type == "bubbler":
                bubblers.append(record)
            else:
                baffles.append(record)
    # 把隔水片/喷泉管挂到 B 板侧冷却回路；接口在同一回路上
    core_circuits = circuit_by_side.get("core") or []
    for circuit in circuits:
        circuit.setdefault("baffles", [])
        circuit.setdefault("bubblers", [])
    if core_circuits:
        core_circuits[0]["baffles"] = baffles
        core_circuits[0]["bubblers"] = bubblers
    # 集水块/水排：装在 B 板 -Y 侧，接口数与回路一致；与水路接头/镶件保持净距
    junction_block = None
    junction_clearance = 999.0
    if circuits and core_plate is not None:
        design_block = design_cooling.get("junctionBlock") if isinstance(design_cooling.get("junctionBlock"), dict) else {}
        block_width = clamp(finite(design_block.get("widthMm"), 140.0), 80.0, max(80.0, core_plate["widthMm"] - 40.0))
        block_length = clamp(finite(design_block.get("lengthMm"), 45.0), 30.0, 80.0)
        block_height = clamp(finite(design_block.get("heightMm"), 30.0), 20.0, 60.0)
        block_x = 0.0
        block_y = round_n(-(core_plate["lengthMm"] / 2.0 + block_length / 2.0 + 0.05), 2)
        block_z = round_n(core_plate["zBottomMm"] + block_height / 2.0 + 15.0, 2)
        ports = []
        port_index = 0
        for circuit in circuits:
            for key, suffix in (("inlet", "IN"), ("outlet", "OUT")):
                end = circuit.get(key)
                if not isinstance(end, dict):
                    continue
                port_index += 1
                ports.append({
                    "id": "JB-P" + str(port_index),
                    "circuitId": circuit.get("id"),
                    "side": suffix,
                    "xMm": round_n(block_x - block_width / 2.0 + 14.0 + (port_index - 1) * 22.0, 2),
                    "yMm": round_n(block_y + block_length / 2.0, 2),
                    "zMm": round_n(block_z, 2),
                    "thread": text_of((design.get("moldBase") or {}).get("water", {}).get("fittingThread")
                                      if isinstance(design.get("moldBase"), dict) else "", "1/4 英寸"),
                    "hoseTarget": {"xMm": end.get("xMm"), "yMm": end.get("yMm"), "zMm": end.get("zMm")},
                })
        junction_block = {
            "id": "JB-1",
            "type": text_of(design_block.get("type"), "集水块/水排"),
            "plateId": core_plate["id"],
            "xMm": block_x,
            "yMm": block_y,
            "zMm": block_z,
            "widthMm": round_n(block_width, 2),
            "lengthMm": round_n(block_length, 2),
            "heightMm": round_n(block_height, 2),
            "ports": ports,
            "inletCount": len(circuits),
            "outletCount": len(circuits),
            "standard": text_of(design_block.get("standard"), "厂标（参考）"),
            "source": text_of(design_block.get("source"), STANDARD_REFERENCE_NOTE),
        }
        for insert in inserts:
            flange = insert.get("flange") if isinstance(insert.get("flange"), dict) else {}
            gap_x = abs(block_x) - finite(flange.get("xMm"), 0.0) / 2.0 - block_width / 2.0
            gap_y = abs(block_y) - finite(flange.get("yMm"), 0.0) / 2.0 - block_length / 2.0
            distance_to_insert = max(gap_x, gap_y)
            junction_clearance = min(junction_clearance, distance_to_insert)
    if junction_block is not None and junction_clearance < 0.5:
        warnings.append("集水块与水路镶件净距 " + str(round_n(junction_clearance, 2)) + " mm 偏小，需调整安装位置")
    return {
        "circuits": circuits,
        "baffles": baffles,
        "bubblers": bubblers,
        "junctionBlock": junction_block,
        "clearanceToInsertsMm": round_n(junction_clearance if junction_clearance < 900.0 else 0.0, 3),
    }


def mechanism_axis(direction):
    """
    抽芯方向单位向量：+X/-X 沿宽度，+Y/-Y 沿长度
    """
    label = text_of(direction, "+X")
    sign = -1.0 if label.startswith("-") else 1.0
    if "Y" in label:
        return [0.0, sign, 0.0], sign, "Y"
    return [sign, 0.0, 0.0], sign, "X"


def mechanism_obstacles(plan, layout, exclude_ids):
    """
    机构运动避让障碍：回针/导柱/螺钉/弹簧/顶针/水路接头/其他机构在模板内的占位，
    只用于运动最小间隙估计，不替代装配干涉检查
    """
    obstacles = []
    core_plate = find_plate(layout, role="core")
    cavity_plate = find_plate(layout, role="cavity")
    for pin in plan.get("returnPins", []):
        obstacles.append({"id": "return-" + text_of(pin.get("id")), "xMm": finite(pin.get("xMm")),
                          "yMm": finite(pin.get("yMm")), "radiusMm": finite(pin.get("diaMm"), 16.0) / 2.0,
                          "zMinMm": -finite((core_plate or {}).get("thicknessMm"), 50.0), "zMaxMm": 1.0})
    for pin in plan.get("guidePins", []):
        obstacles.append({"id": "guide-" + text_of(pin.get("id")), "xMm": finite(pin.get("xMm")),
                          "yMm": finite(pin.get("yMm")), "radiusMm": finite(pin.get("diaMm"), 20.0) / 2.0,
                          "zMinMm": -finite((core_plate or {}).get("thicknessMm"), 50.0), "zMaxMm": 1.0})
    plate_map = {plate["id"]: plate for plate in layout.get("plates", [])}
    for screw in plan.get("screws", []):
        screw_plates = [plate_map.get(text_of(screw.get("fromPlateId"))), plate_map.get(text_of(screw.get("toPlateId")))]
        screw_plates = [item for item in screw_plates if item is not None]
        if screw_plates:
            z_min = min(item["zBottomMm"] for item in screw_plates)
            z_max = max(item["zTopMm"] for item in screw_plates)
        else:
            z_min, z_max = -finite((core_plate or {}).get("thicknessMm"), 50.0), finite((cavity_plate or {}).get("thicknessMm"), 50.0)
        obstacles.append({"id": "screw-" + text_of(screw.get("id")), "xMm": finite(screw.get("xMm")),
                          "yMm": finite(screw.get("yMm")), "radiusMm": finite(screw.get("headDiaMm"), 16.0) / 2.0,
                          "zMinMm": z_min, "zMaxMm": z_max})
    for pin in plan.get("ejectorPins", []):
        obstacles.append({"id": "ejector-" + text_of(pin.get("id")), "xMm": finite(pin.get("xMm")),
                          "yMm": finite(pin.get("yMm")), "radiusMm": finite(pin.get("diaMm"), 4.0) / 2.0,
                          "zMinMm": -10000.0, "zMaxMm": -1.0})
    support = find_plate(layout, role="support") or {}
    ejector = find_plate(layout, contains="ejector-plate") or {}
    for spring in plan.get("springs", []):
        obstacles.append({"id": "spring-" + text_of(spring.get("id")), "xMm": finite(spring.get("xMm")),
                          "yMm": finite(spring.get("yMm")), "radiusMm": finite(spring.get("outerDiaMm"), 25.0) / 2.0,
                          "zMinMm": ejector.get("zTopMm", -10000), "zMaxMm": support.get("zBottomMm", -1)})
    for pin in plan.get("dowelPins", []):
        obstacles.append({"id": pin["id"], "xMm": pin["xMm"], "yMm": pin["yMm"],
                          "radiusMm": pin["diaMm"] / 2, "zMinMm": pin["zBottomMm"], "zMaxMm": pin["zTopMm"]})
    excluded = set(exclude_ids or [])
    return [item for item in obstacles if item["id"] not in excluded]


def mechanism_clearance(x_mm, y_mm, z_min_mm, z_max_mm, obstacles, extra_radius=0.0):
    """
    估计参考点/包围盒到障碍物的最小水平净距（mm），返回 (clearance, pairId)；无重叠障碍返回 999
    """
    best = 999.0
    pair = ""
    for item in obstacles:
        if z_max_mm < item["zMinMm"] or z_min_mm > item["zMaxMm"]:
            continue
        distance = math.hypot(x_mm - item["xMm"], y_mm - item["yMm"]) - item["radiusMm"] - extra_radius
        if distance < best:
            best = distance
            pair = item["id"]
    return round_n(best, 3), pair


def mechanism_motion_samples(center, direction, stroke, angle_deg, mode):
    """
    合模→开模（滑块）或顶出（斜顶）全程 5 个采样位；滑块水平抽芯，斜顶随顶出板上移并侧向让位
    """
    axis, sign, which = mechanism_axis(direction)
    samples = []
    for index in range(5):
        t = index / 4.0
        offset_along = stroke * t
        lateral = offset_along * math.tan(math.radians(angle_deg)) if mode == "lifter" else offset_along
        x = finite(center.get("xMm")) + axis[0] * lateral
        y = finite(center.get("yMm")) + axis[1] * lateral
        z = finite(center.get("zMm")) + (stroke * t if mode == "lifter" else 0.0)
        samples.append({"t": round_n(t, 2), "xMm": round_n(x, 2), "yMm": round_n(y, 2), "zMm": round_n(z, 2)})
    return samples


def mechanism_plan_envelopes(plan, layout):
    """
    机构在模板上的占位包络：滑块体/耐磨板/滑座/限位块合并槽，斜顶导滑槽；用于螺钉让位与运动净距
    """
    envelopes = []
    core_plate = find_plate(layout, role="core")
    for slider in plan.get("sliders") or []:
        center = slider.get("center") or {}
        size = slider.get("bodySize") or {}
        direction = str(slider.get("direction") or "+Y")
        wear_thickness = 0.0
        for wear in slider.get("wearPlates") or []:
            wear_thickness = max(wear_thickness, finite(wear.get("thicknessMm"), 6.0))
        seat_z = finite((slider.get("seat") or {}).get("zMm"), 12.0)
        stop = slider.get("stopBlock") if isinstance(slider.get("stopBlock"), dict) else {}
        stop_center = (stop.get("center") or {}) if stop else {}
        x_half = finite(size.get("xMm"), 50.0) / 2.0 + 0.1
        y_half = finite(size.get("yMm"), 60.0) / 2.0 + 0.1
        if "Y" in direction:
            x_min = finite(center.get("xMm")) - x_half - wear_thickness
            x_max = finite(center.get("xMm")) + x_half + wear_thickness
            y_min = finite(center.get("yMm")) - y_half
            y_max = finite(center.get("yMm")) + y_half
            if stop:
                stop_half = finite(stop.get("yMm"), 26.0) / 2.0
                stop_y = finite(stop_center.get("yMm"), finite(center.get("yMm")))
                y_min = min(y_min, stop_y - stop_half - 0.1)
                y_max = max(y_max, stop_y + stop_half + 0.1)
        else:
            x_min = finite(center.get("xMm")) - x_half
            x_max = finite(center.get("xMm")) + x_half
            y_min = finite(center.get("yMm")) - y_half - wear_thickness
            y_max = finite(center.get("yMm")) + y_half + wear_thickness
            if stop:
                stop_half = finite(stop.get("xMm"), 30.0) / 2.0
                stop_x = finite(stop_center.get("xMm"), finite(center.get("xMm")))
                x_min = min(x_min, stop_x - stop_half - 0.1)
                x_max = max(x_max, stop_x + stop_half + 0.1)
        envelope = {
            "xMin": round_n(x_min - 2.0, 2), "xMax": round_n(x_max + 2.0, 2),
            "yMin": round_n(y_min - 2.0, 2), "yMax": round_n(y_max + 2.0, 2),
            "plateId": (slider.get("slot") or {}).get("plateId", ""),
            "kind": "slider",
        }
        envelopes.append(envelope)
    for lifter in plan.get("lifters") or []:
        guide_slot = lifter.get("guideSlot") or {}
        body = lifter.get("body") or {}
        head = body.get("center") or {}
        bottom = body.get("bottomCenter") or {}
        slot_body = guide_slot.get("body") or {}
        center_x = (finite(head.get("xMm")) + finite(bottom.get("xMm"))) / 2.0
        center_y = (finite(head.get("yMm")) + finite(bottom.get("yMm"))) / 2.0
        for plate_id in guide_slot.get("plateIds") or [guide_slot.get("plateId")]:
            if not plate_id:
                continue
            envelopes.append({
                "xMin": round_n(center_x - finite(slot_body.get("xMm"), 30.0) / 2.0 - 2.0, 2),
                "xMax": round_n(center_x + finite(slot_body.get("xMm"), 30.0) / 2.0 + 2.0, 2),
                "yMin": round_n(center_y - finite(slot_body.get("yMm"), 30.0) / 2.0 - 2.0, 2),
                "yMax": round_n(center_y + finite(slot_body.get("yMm"), 30.0) / 2.0 + 2.0, 2),
                "plateId": plate_id,
                "kind": "lifter",
            })
    return envelopes


def nudge_plan_screws_for_mechanisms(plan, layout, warnings):
    """
    滑块槽/斜顶导滑槽与模板螺钉冲突时，把螺钉沿板面平移到空位，保证加工计划孔系与真实几何一致
    """
    envelopes = mechanism_plan_envelopes(plan, layout)
    if not envelopes:
        return 0
    half_width = layout["widthMm"] / 2.0
    half_length = layout["lengthMm"] / 2.0
    guide_positions = []
    for pin in plan.get("guidePins") or []:
        guide_positions.append({"xMm": finite(pin.get("xMm")), "yMm": finite(pin.get("yMm")),
                                "radiusMm": finite(pin.get("headDiaMm"), 30.0) / 2.0 + 4.0})
    moved = 0
    for screw in plan.get("screws") or []:
        plates_of_screw = {text_of(screw.get("fromPlateId"), ""), text_of(screw.get("toPlateId"), "")}
        x_mm = finite(screw.get("xMm"))
        y_mm = finite(screw.get("yMm"))

        def conflicts(test_x, test_y):
            for envelope in envelopes:
                if envelope["plateId"] not in plates_of_screw:
                    continue
                if envelope["xMin"] <= test_x <= envelope["xMax"] and envelope["yMin"] <= test_y <= envelope["yMax"]:
                    return envelope["kind"]
            for guide in guide_positions:
                if math.hypot(test_x - guide["xMm"], test_y - guide["yMm"]) < guide["radiusMm"] + 4.0:
                    return "guide-pin"
            locating_ring = plan.get("locatingRing") if isinstance(plan.get("locatingRing"), dict) else {}
            ring_radius = finite(locating_ring.get("outerDiaMm"), 0.0) / 2.0
            if ring_radius > 0.0 and math.hypot(test_x, test_y) < ring_radius + 6.0:
                return "定位圈"
            for other in plan.get("screws") or []:
                if other is screw:
                    continue
                if abs(finite(other.get("xMm")) - test_x) < 16.0 and abs(finite(other.get("yMm")) - test_y) < 16.0:
                    return "other-screw"
            return ""

        conflict = conflicts(x_mm, y_mm)
        if not conflict:
            continue
        resolved = None
        for radius in range(10, 150, 10):
            for delta in ((radius, 0), (-radius, 0), (0, radius), (0, -radius),
                          (radius, radius), (-radius, radius), (radius, -radius), (-radius, -radius)):
                next_x = round_n(x_mm + delta[0], 1)
                next_y = round_n(y_mm + delta[1], 1)
                if abs(next_x) > half_width - 12.0 or abs(next_y) > half_length - 12.0:
                    continue
                if not conflicts(next_x, next_y):
                    resolved = (next_x, next_y)
                    break
            if resolved:
                break
        if resolved:
            screw["xMm"] = resolved[0]
            screw["yMm"] = resolved[1]
            moved += 1
            warnings.append("模板螺钉 " + text_of(screw.get("id")) + " 与" + conflict + "冲突，已从 ("
                            + str(round_n(x_mm, 1)) + ", " + str(round_n(y_mm, 1)) + ") 让位到 ("
                            + str(resolved[0]) + ", " + str(resolved[1]) + ") mm")
        else:
            warnings.append("模板螺钉 " + text_of(screw.get("id")) + " 与" + conflict + "冲突且无法让位，需人工调整")
    return moved


def build_sliders(design, layout, inserts, context, warnings):
    """
    滑块机构：滑块体/镶件/斜导柱/耐磨板/滑座/限位块/模板槽与运动采样

    行程与角度来自设计（倒扣尺寸 + 3~5 mm、12–20°），斜导柱长度按行程反算；
    模板孔与槽在装配侧真实切除，运动最小间隙按回针/导柱/螺钉/弹顶件等障碍估计
    """
    source = [item for item in (design.get("sliders") or [])
              if isinstance(item, dict) and text_of(item.get("kind"), "slider") != "lifter"]
    if not source:
        return []
    core_plate = find_plate(layout, role="core")
    cavity_plate = find_plate(layout, role="cavity")
    top_clamp = top_clamp_plate(layout)
    if core_plate is None or cavity_plate is None or top_clamp is None:
        warnings.append("模架缺少 A/B 板或面板，加工计划省略滑块")
        return []
    half_width = layout["widthMm"] / 2.0
    half_length = layout["lengthMm"] / 2.0
    product = design.get("product") if isinstance(design.get("product"), dict) else {}
    edge_mm = 6.0
    sliders = []
    for index, item in enumerate(source):
        direction = text_of(item.get("direction"), "+Y")
        axis, sign, which = mechanism_axis(direction)
        undercut = item.get("undercut") if isinstance(item.get("undercut"), dict) else {}
        size_mm = clamp(finite(undercut.get("sizeMm"), 10.0), 2.0, 200.0)
        stroke = clamp(finite(item.get("strokeMm"), size_mm + 4.0), 5.0, 200.0)
        angle = clamp(finite(item.get("angleDeg"), 15.0), 12.0, 20.0)
        center_source = undercut.get("centerMm") if isinstance(undercut.get("centerMm"), dict) else None
        body_size = item.get("size") if isinstance(item.get("size"), dict) else {}
        # 滑块体沿抽芯方向留足厚度（行程 + 斜导柱孔 + 镶件安装），避免斜导柱孔切到镶件结合面
        body_x = clamp(max(finite(body_size.get("xMm"), 0.0), stroke + 70.0 if which == "X" else size_mm + 60.0),
                       40.0, max(40.0, layout["widthMm"] * 0.42))
        body_y = clamp(max(finite(body_size.get("yMm"), 0.0), stroke + 70.0 if which == "Y" else size_mm + 60.0),
                       40.0, max(40.0, layout["lengthMm"] * 0.42))
        lateral = finite((center_source or {}).get("xMm" if which == "Y" else "yMm"), 0.0)
        undercut_z = finite((center_source or {}).get("zMm"), -1.0) if center_source else -1.0
        # 倒扣在分型面以上时滑块装在 A 板（型腔侧），以下时装在 B 板（型芯侧）
        cavity_side = undercut_z > 0.0
        slot_plate = cavity_plate if cavity_side else core_plate
        max_height = min(100.0, (slot_plate["thicknessMm"] - 5.0) / 1.35, slot_plate["thicknessMm"] - 15)
        if max_height < 16:
            raise PlanError("模板厚度不足以布置滑块、滑座及背衬，请加厚模板")
        # 预留孔口倒角与斜导柱导入锥退出空间。
        body_z = round_n(clamp(max(finite(body_size.get("zMm"), 40.0),
                                   stroke / math.tan(math.radians(angle)) + 8), 16.0, max_height), 2)
        extent_key = "xMm" if which == "X" else "yMm"
        half_span = half_width if which == "X" else half_length
        insert_limit = max((finite(i.get("flange", {}).get(extent_key)) / 2 for i in inserts), default=0)
        inner_limit = max(insert_limit, finite(product.get("widthMm" if which == "X" else "lengthMm")) / 2) + 1
        available = half_span - edge_mm - inner_limit
        if available < 24:
            raise PlanError("滑块与镶件之间空间不足，请扩大模架或更改抽芯方向")
        if which == "X":
            body_x = min(body_x, available)
        else:
            body_y = min(body_y, available)
        # 回针侧必须在耐磨板外保留实体隔墙，不能只核对滑块中心。
        if not cavity_side:
            transverse = "yMm" if which == "X" else "xMm"
            low, high = (-half_length, half_length) if which == "X" else (-half_width, half_width)
            for pin in context.get("returnPins", []):
                along = sign * pin[extent_key]
                if along + pin["diaMm"] / 2 < half_span - edge_mm - (body_x if which == "X" else body_y):
                    continue
                margin = pin["diaMm"] / 2 + 8.1
                if pin[transverse] >= lateral:
                    high = min(high, pin[transverse] - margin)
                else:
                    low = max(low, pin[transverse] + margin)
            # 滑块体可偏置，侧芯仍按真实侧孔轴线定位。刀具与螺钉需要足够横向安装空间。
            span = min(body_y if which == "X" else body_x, math.floor((high - low) * 100) / 100)
            if span >= max(52, size_mm + 20):
                lateral = clamp(lateral, low + span / 2, high - span / 2)
                if which == "X":
                    body_y = span
                else:
                    body_x = span
        seat_sign = 1.0 if cavity_side else -1.0
        body_center_z = round_n(seat_sign * (body_z / 2.0 + 0.8), 3)
        body_top = round_n(body_center_z + body_z / 2, 3)
        if which == "X":
            body_center_x = round_n(sign * (half_width - edge_mm - body_x / 2.0), 2)
            body_center_y = round_n(clamp(lateral, -half_length + body_y, half_length - body_y), 2)
            inner_face = body_center_x - sign * body_x / 2.0
        else:
            body_center_y = round_n(sign * (half_length - edge_mm - body_y / 2.0), 2)
            body_center_x = round_n(clamp(lateral, -half_width + body_x, half_width - body_x), 2)
            inner_face = body_center_y - sign * body_y / 2.0
        center = {"xMm": body_center_x, "yMm": body_center_y, "zMm": body_center_z}
        # 滑块镶件（侧型芯）：从滑块体内侧面沿抽芯轴伸向倒扣孔，圆柱直径取倒扣尺寸减配合间隙
        product_span = finite(product.get("lengthMm") if which == "Y" else product.get("widthMm"),
                              finite(product.get("lengthMm"), 120.0))
        hole_center = finite((center_source or {}).get("xMm" if which == "X" else "yMm"), 0.0)
        insert_dia = clamp(size_mm - 0.04, 2.0, 60.0)
        start_along = inner_face
        far_along = hole_center - sign * max(2.0, min(product_span / 2.0, 90.0) - 2.0)
        if abs(start_along - far_along) < 8.0:
            far_along = start_along - sign * 8.0
        insert_length = round_n(min(abs(start_along - far_along), 160.0), 2)
        end_along = start_along - sign * insert_length
        insert_center_along = (start_along + end_along) / 2.0
        insert_center_z = clamp(finite((center_source or {}).get("zMm"), body_center_z),
                                body_center_z - body_z / 2.0 + insert_dia / 2.0,
                                body_center_z + body_z / 2.0 - insert_dia / 2.0)
        if which == "X":
            insert_center = {"xMm": round_n(insert_center_along, 2), "yMm": body_center_y,
                             "zMm": round_n(insert_center_z, 2)}
            insert_bbox = {"xMm": insert_length, "yMm": round_n(insert_dia, 2), "zMm": round_n(insert_dia, 2)}
        else:
            insert_center = {"xMm": body_center_x, "yMm": round_n(insert_center_along, 2),
                             "zMm": round_n(insert_center_z, 2)}
            insert_bbox = {"xMm": round_n(insert_dia, 2), "yMm": insert_length, "zMm": round_n(insert_dia, 2)}
        start_point = {"xMm": round_n(body_center_x if which == "Y" else start_along, 2),
                       "yMm": round_n(body_center_y if which == "X" else start_along, 2),
                       "zMm": round_n(insert_center_z, 2)}
        end_point = {"xMm": round_n(insert_center["xMm"], 2), "yMm": round_n(insert_center["yMm"], 2),
                     "zMm": round_n(insert_center_z, 2)}
        if which == "Y":
            end_point["yMm"] = round_n(end_along, 2)
        else:
            end_point["xMm"] = round_n(end_along, 2)
        # 斜导柱：上端固定在面板，下端插入滑块体；按行程反算所需开模垂直行程与长度，并保证入口在板内
        angle_pin = item.get("anglePin") if isinstance(item.get("anglePin"), dict) else {}
        pin_dia = clamp(finite(angle_pin.get("diaMm"), 16.0), 10.0, 30.0)
        head_dia = clamp(finite(angle_pin.get("headDiaMm"), pin_dia * 1.6), pin_dia + 4.0, pin_dia * 2.0)
        head_thickness = clamp(finite(angle_pin.get("headThicknessMm"), 8.0), 5.0, 14.0)
        sizes = {"xMm": round_n(body_x, 2), "yMm": round_n(body_y, 2), "zMm": body_z}
        try:
            angle_pin_plan = angle_pin_plan_for_slider(
                core_plate if cavity_side else top_clamp,
                [core_plate] if cavity_side else [top_clamp, cavity_plate],
                axis, sizes, center, stroke, angle,
                {"diaMm": pin_dia, "headDiaMm": head_dia, "headThicknessMm": head_thickness,
                 "slotPlateId": slot_plate["id"]},
                HOLE_CLEARANCE_MM + 0.1, insert_limit)
        except ValueError as exc:
            raise PlanError(str(exc)) from exc
        if angle_pin_plan["driveInsufficient"]:
            warnings.append("%s 斜导柱仅能驱动 %g mm，低于计划 %g mm，请加厚滑块或改用独立驱动，禁止按当前方案开模" %
                            (item.get("id"), angle_pin_plan["driveStrokeMm"], stroke))
        # 耐磨板/滑座/限位块：两块耐磨板分列滑块两侧，滑座在滑块下方，限位块在抽芯方向外侧
        wear_plates = []
        for wear_index in range(2):
            wear_thickness = clamp(finite((item.get("wearPlateThicknessMm")), 6.0), 4.0, 12.0)
            if which == "X":
                wear_size = {"xMm": round_n(body_x * 0.8, 2), "yMm": round_n(wear_thickness, 2), "zMm": round_n(body_z * 0.8, 2)}
                wear_center = {"xMm": round_n(body_center_x, 2),
                               "yMm": round_n(body_center_y + (1 if wear_index == 0 else -1) * (body_y / 2.0 + wear_thickness / 2.0 + 0.05), 2),
                               "zMm": round_n(body_center_z, 2)}
            else:
                wear_size = {"xMm": round_n(wear_thickness, 2), "yMm": round_n(body_y * 0.8, 2), "zMm": round_n(body_z * 0.8, 2)}
                wear_center = {"xMm": round_n(body_center_x + (1 if wear_index == 0 else -1) * (body_x / 2.0 + wear_thickness / 2.0 + 0.05), 2),
                               "yMm": round_n(body_center_y, 2),
                               "zMm": round_n(body_center_z, 2)}
            wear_plates.append({
                "xMm": wear_size["xMm"], "yMm": wear_size["yMm"], "zMm": wear_size["zMm"],
                "thicknessMm": round_n(wear_thickness, 2),
                "plateId": slot_plate["id"],
                "center": wear_center,
                "standard": "厂标（参考）",
                "source": STANDARD_REFERENCE_NOTE,
            })
        # 安装面坐标以取整后的实物厚度为准，半厚保留千分位，避免螺钉和滑座微量咬入。
        seat_height = round_n(clamp(body_z * 0.25, 10.0, 30.0), 2)
        seat = {
            "xMm": round_n(body_x * 0.9, 2),
            "yMm": round_n(body_y * 0.9, 2),
            "zMm": seat_height,
            "center": {"xMm": round_n(body_center_x, 2), "yMm": round_n(body_center_y, 2),
                       "zMm": round_n(body_center_z + seat_sign * (body_z + seat_height) / 2, 3)},
            "standard": "厂标（参考）",
            "source": STANDARD_REFERENCE_NOTE,
        }
        stop_block = {
            "xMm": round_n(clamp(size_mm + 20.0, 30.0, 80.0), 2),
            "yMm": round_n(clamp(size_mm + 16.0, 24.0, 60.0), 2),
            "zMm": round_n(clamp(body_z * 0.3, 10.0, 25.0), 2),
            "center": {
                "xMm": round_n(body_center_x + (axis[0] * (body_x / 2.0
                                                              + clamp(size_mm + 20.0, 30.0, 80.0) / 2.0 + stroke)
                                                  if which == "X" else 0.0), 2),
                "yMm": round_n(body_center_y + (axis[1] * (body_y / 2.0
                                                              + clamp(size_mm + 16.0, 24.0, 60.0) / 2.0 + stroke)
                                                  if which == "Y" else 0.0), 2),
                "zMm": round_n(body_center_z, 2),
            },
            "standard": "厂标（参考）",
            "source": STANDARD_REFERENCE_NOTE,
        }
        # 延长滑座托住限位块，端面与滑块在行程末端接触。
        stop_block["zMm"] = round_n(body_z * 0.6)
        stop_block["center"]["zMm"] = round_n(body_center_z + seat_sign * (body_z - stop_block["zMm"]) / 2, 3)
        extension = stroke + stop_block[extent_key]
        seat[extent_key] = round_n(sizes[extent_key] + extension)
        seat["center"][extent_key] = round_n(center[extent_key] + sign * extension / 2)
        slot = {
            "plateId": slot_plate["id"],
            "body": {
                "xMm": round_n(body_x + 0.02, 2),
                "yMm": round_n(body_y + 0.02, 2),
                "zMm": round_n(body_z + 0.02, 2),
            },
        }
        samples = []
        opening = angle_pin_plan["openingMm"]
        for t in (0, angle_pin_plan["deadTravelMm"], opening / 4, opening / 2, opening * 0.75,
                  angle_pin_plan["shoulderOpeningMm"], opening, angle_pin_plan["releaseMm"]):
            distance = driven_distance(angle_pin_plan, t)
            samples.append({"t": round_n(t / angle_pin_plan["releaseMm"], 5), "openingMm": round_n(t, 5),
                            "xMm": round_n(center["xMm"] + axis[0] * distance, 5),
                            "yMm": round_n(center["yMm"] + axis[1] * distance, 5), "zMm": center["zMm"]})
        sliders.append({
            "id": text_of(item.get("id"), "SLD-" + str(index + 1)),
            "direction": direction,
            "axis": [round_n(axis[0], 3), round_n(axis[1], 3), 0.0],
            "undercut": {
                "axis": undercut.get("axis") if isinstance(undercut.get("axis"), list) else [axis[0], axis[1], 0.0],
                "sizeMm": round_n(size_mm, 2),
                "kind": text_of(undercut.get("kind"), "side-hole"),
                "note": text_of(undercut.get("note"), ""),
                "centerMm": ({k: round_n(v, 2) for k, v in center_source.items() if k in ("xMm", "yMm", "zMm")}
                             if center_source else None),
            },
            "strokeMm": round_n(stroke, 2),
            "angleDeg": round_n(angle, 2),
            "bodySize": {"xMm": round_n(body_x, 2), "yMm": round_n(body_y, 2), "zMm": round_n(body_z, 2)},
            "center": center,
            "insert": {
                "type": "side-core",
                "shape": "cylinder",
                "diaMm": round_n(insert_dia, 2),
                "lengthMm": insert_length,
                "axis": [round_n(axis[0], 3), round_n(axis[1], 3), 0.0],
                "xMm": insert_bbox["xMm"], "yMm": insert_bbox["yMm"], "zMm": insert_bbox["zMm"],
                "center": {k: round_n(v, 2) for k, v in insert_center.items()},
                "startMm": start_point,
                "endMm": end_point,
                "insertId": "SLD-INS-" + str(index + 1),
                "side": "cavity" if cavity_side else "core",
                "standard": "厂标（参考）",
                "source": STANDARD_REFERENCE_NOTE,
            },
            "anglePin": angle_pin_plan,
            "wearPlates": wear_plates,
            "seat": seat,
            "stopBlock": stop_block,
            "slot": slot,
            "screws": [
                {"id": "SLD-SC-" + str(index + 1) + "-1", "xMm": round_n(body_center_x + (body_x / 2.0 - 12.0) * (1 if which == "Y" else 0.0), 2),
                 "yMm": round_n(body_center_y + (body_y / 2.0 - 12.0) * (1 if which == "X" else 0.0), 2),
                 "zMm": body_top, "threadDiaMm": 8.0,
                 "standard": "GB/T 70.1-2008", "source": STANDARD_REFERENCE_NOTE},
                {"id": "SLD-SC-" + str(index + 1) + "-2", "xMm": round_n(body_center_x - (body_x / 2.0 - 12.0) * (1 if which == "Y" else 0.0), 2),
                 "yMm": round_n(body_center_y - (body_y / 2.0 - 12.0) * (1 if which == "X" else 0.0), 2),
                 "zMm": body_top, "threadDiaMm": 8.0,
                 "standard": "GB/T 70.1-2008", "source": STANDARD_REFERENCE_NOTE},
            ],
            "motion": {
                "samples": samples,
                "fitClearanceMm": round_n(HOLE_CLEARANCE_MM / 2.0, 3),
                "note": "矩形滑块全行程扫掠与立柱净距，不含设计滑配、热变形及弹性受力。行程未满足时轨迹仅代表目标。",
            },
            "standard": "厂标（参考）",
            "source": STANDARD_REFERENCE_NOTE,
        })
    # 螺钉/回针让位后重算滑块运动净距，保证计划与装配几何一致
    if sliders:
        nudge_plan_screws_for_mechanisms({"sliders": sliders, "lifters": [],
                                          "screws": context.get("screws", []),
                                          "guidePins": context.get("guidePins", []),
                                          "returnPins": context.get("returnPins", []),
                                          "locatingRing": context.get("locatingRing") or {}}, layout, warnings)
        clearance_obstacles = mechanism_obstacles(context, layout, [])
        for slider in sliders:
            (clearance, pair), bounds = swept_clearance(slider["center"], slider["bodySize"], slider["axis"],
                                                         slider["strokeMm"], clearance_obstacles)
            motion = slider["motion"]
            motion["sweptBoundsMm"] = bounds
            motion["minClearanceMm"] = round_n(clearance, 3) if clearance is not None else None
            motion["minClearancePair"] = pair
            motion["status"] = "warn" if clearance is None else ("clear" if clearance >= 0.5 else "block")
            if motion["status"] == "block":
                warnings.append("滑块 %s 全行程净距 %g mm（%s）不足，须重新布置" % (slider["id"], clearance, pair))
    return sliders


def build_lifters(design, layout, inserts, context, warnings):
    """
    斜顶机构：斜顶杆/头、导滑槽、耐磨板与随顶出板的运动采样

    角度 3–8°、行程取顶出行程；杆件从顶针板顶面伸到产品内倒扣下方，
    导滑槽在 B 板真实切除，斜顶头部按抽芯方向让位
    """
    source = [item for item in (design.get("sliders") or [])
              if isinstance(item, dict) and text_of(item.get("kind"), "slider") == "lifter"]
    if not source:
        return []
    core_plate = find_plate(layout, role="core")
    support_plate = find_plate(layout, role="support")
    ejector_plate = find_plate(layout, contains="ejector-plate")
    if core_plate is None or ejector_plate is None:
        warnings.append("模架缺少 B 板或顶针板，加工计划省略斜顶")
        return []
    product = design.get("product") if isinstance(design.get("product"), dict) else {}
    parting_position = finite(product.get("partingPositionMm"), 0.0)
    # 平底斜顶按产品底面定位，实体阶段还要确认整个头部运动域能进入型腔。
    product_lower = max(2.0, parting_position, build_product_summary(design)["lowerHeightMm"])
    head_top_z = round_n(-product_lower, 2)
    rod_bottom_z = round_n(ejector_plate["zTopMm"], 2)
    lifters = []
    obstacles = mechanism_obstacles(context, layout, [])
    for index, item in enumerate(source):
        direction = text_of(item.get("direction"), "+X")
        axis, sign, which = mechanism_axis(direction)
        undercut = item.get("undercut") if isinstance(item.get("undercut"), dict) else {}
        size_mm = clamp(finite(undercut.get("sizeMm"), 10.0), 2.0, 120.0)
        angle = clamp(finite(item.get("angleDeg"), 5.0), 3.0, 8.0)
        stroke = clamp(finite(item.get("strokeMm"), 40.0), 10.0, 150.0)
        center_source = undercut.get("centerMm") if isinstance(undercut.get("centerMm"), dict) else {}
        base_x = finite(center_source.get("xMm"), 0.0)
        base_y = finite(center_source.get("yMm"), 0.0)
        rod_dia = clamp(finite((item.get("lifterPin") or {}).get("diaMm"), max(8.0, size_mm * 0.8)), 8.0, 24.0)
        head_width = round_n(max(rod_dia + 6, clamp(size_mm + 4, 16, 80)))
        head_size = {"xMm": head_width, "yMm": head_width,
                     "zMm": round_n(clamp(size_mm * 0.8, 10.0, 30.0), 2)}
        wear_thickness = 6.0
        head_center_z = round_n(head_top_z - head_size["zMm"] / 2.0, 2)
        rod_length = round_n(max(20.0, head_center_z + head_size["zMm"] / 2.0 - rod_bottom_z), 2)
        lateral_total = round_n(rod_length * math.tan(math.radians(angle)), 2)
        # 杆底部按顶部倒扣位置反推，保证斜顶头顶到倒扣下方；随后对顶针/回针/螺钉做净距寻优
        head_center = {"xMm": round_n(base_x, 2), "yMm": round_n(base_y, 2), "zMm": head_center_z}
        bottom_center = {"xMm": round_n(base_x - axis[0] * lateral_total, 2),
                         "yMm": round_n(base_y - axis[1] * lateral_total, 2),
                         "zMm": rod_bottom_z}
        slot_extra_radius = math.hypot(2.0 * lateral_total / 2.0 + rod_dia / 2.0 + 2.0,
                                       head_size["xMm"] / 2.0 + wear_thickness + 0.1)
        best = None
        projected = stroke * math.tan(math.radians(angle))
        # 凸台位置由包围盒估算时，优先向型芯内侧退让，预留整个横移量。
        if undercut.get("kind") == "boss":
            inward = round_n(head_width / 2 + projected)
            base_x -= axis[0] * inward
            base_y -= axis[1] * inward
        along_steps = (0.0, -4.0, 4.0, -8.0, 8.0, -12.0, 12.0, -16.0, 16.0)
        perp_steps = (0.0, 10.0, -10.0, 20.0, -20.0, 30.0, -30.0, 40.0, -40.0, 50.0, -50.0)
        for along in along_steps:
            for perp in perp_steps:
                trial_x = round_n(base_x + (axis[0] * along + axis[1] * perp), 2)
                trial_y = round_n(base_y + (axis[1] * along + axis[0] * perp), 2)
                if abs(trial_x) + head_width / 2 > layout["widthMm"] / 2 - 5 or abs(trial_y) + head_width / 2 > layout["lengthMm"] / 2 - 5:
                    continue
                clearance, pair = mechanism_clearance(trial_x, trial_y, rod_bottom_z,
                                                      head_top_z + size_mm / 2.0, obstacles,
                                                      extra_radius=slot_extra_radius)
                if best is None or clearance > best[0]:
                    best = (clearance, pair, trial_x, trial_y)
                if clearance >= 0.8:
                    break
            if best is not None and best[0] >= 0.8:
                break
        clearance, pair, use_x, use_y = best if best else (999.0, "", base_x, base_y)
        head_center = {"xMm": use_x, "yMm": use_y, "zMm": head_center_z}
        bottom_center = {"xMm": round_n(use_x - axis[0] * lateral_total, 2),
                         "yMm": round_n(use_y - axis[1] * lateral_total, 2),
                         "zMm": rod_bottom_z}
        guide_slot = {
            "plateId": core_plate["id"],
            "plateIds": [core_plate["id"], support_plate["id"]] if support_plate is not None else [core_plate["id"]],
            "body": {
                "xMm": round_n(2.0 * lateral_total + rod_dia + 4.0, 2) if which == "X"
                        else round_n(head_size["xMm"] + 2.0 * wear_thickness + 0.2, 2),
                "yMm": round_n(2.0 * lateral_total + rod_dia + 4.0, 2) if which == "Y"
                        else round_n(head_size["yMm"] + 2.0 * wear_thickness + 0.2, 2),
                "zMm": round_n(core_plate["thicknessMm"], 2),
            },
            "clearanceMm": 0.05,
        }
        # 耐磨板外形收进导滑槽内，避免与 B 板槽壁接触；厚度方向按 6 mm 板建模
        if which == "X":
            wear_size = {"xMm": round_n(max(12.0, guide_slot["body"]["xMm"] - 2.0), 2),
                         "yMm": round_n(wear_thickness, 2),
                         "zMm": round_n(guide_slot["body"]["zMm"] * 0.8, 2)}
        else:
            wear_size = {"xMm": round_n(wear_thickness, 2),
                         "yMm": round_n(max(12.0, guide_slot["body"]["yMm"] - 2.0), 2),
                         "zMm": round_n(guide_slot["body"]["zMm"] * 0.8, 2)}
        slot_center_x = round_n((use_x + (use_x - axis[0] * lateral_total)) / 2.0, 2)
        slot_center_y = round_n((use_y + (use_y - axis[1] * lateral_total)) / 2.0, 2)
        wear_center = {
            "xMm": slot_center_x,
            "yMm": round_n(slot_center_y + (1 if which == "X" else 0) * (guide_slot["body"]["yMm"] / 2.0 - wear_thickness / 2.0 - 0.1), 2),
            "zMm": round_n(-core_plate["thicknessMm"] * 0.5, 2),
        } if which == "X" else {
            "xMm": round_n(slot_center_x + (guide_slot["body"]["xMm"] / 2.0 - wear_thickness / 2.0 - 0.1), 2),
            "yMm": slot_center_y,
            "zMm": round_n(-core_plate["thicknessMm"] * 0.5, 2),
        }
        # 支承板只通过杆身，单侧耐磨板背靠槽壁，工作面与杆身留导向间隙。
        guide_slot["center"] = {"xMm": slot_center_x, "yMm": slot_center_y}
        if support_plate:
            transverse = "yMm" if which == "X" else "xMm"
            support_center = dict(guide_slot["center"])
            support_center[transverse] += wear_thickness / 2
            support_body = dict(guide_slot["body"])
            support_body[transverse] = round_n(rod_dia + wear_thickness + 2 * guide_slot["clearanceMm"], 2)
            support_body["zMm"] = support_plate["thicknessMm"]
            guide_slot["support"] = {"plateId": support_plate["id"], "center": support_center, "body": support_body}
            wear_center[transverse] = round_n(support_center[transverse] + rod_dia / 2 + guide_slot["clearanceMm"], 2)
            wear_size["zMm"] = round_n(support_plate["thicknessMm"] * 0.8, 2)
            wear_center["zMm"] = round_n((support_plate["zTopMm"] + support_plate["zBottomMm"]) / 2, 2)
        samples = mechanism_motion_samples(head_center, direction, stroke, angle, "lifter")
        status = "clear" if clearance >= 0.5 else ("warn" if clearance >= 0.2 else "block")
        if status != "clear":
            warnings.append("斜顶 " + text_of(item.get("id")) + " 顶出净距 " + str(clearance)
                            + " mm（" + pair + "）偏小，需调整斜顶位置或让位")
        lifters.append({
            "id": text_of(item.get("id"), "LIFT-" + str(index + 1)),
            "direction": direction,
            "axis": [round_n(axis[0], 3), round_n(axis[1], 3), 0.0],
            "undercut": {
                "axis": undercut.get("axis") if isinstance(undercut.get("axis"), list) else [axis[0], axis[1], 0.0],
                "sizeMm": round_n(size_mm, 2),
                "kind": text_of(undercut.get("kind"), "boss"),
                "note": text_of(undercut.get("note"), ""),
                "centerMm": {k: round_n(v, 2) for k, v in center_source.items() if k in ("xMm", "yMm", "zMm")}
                             if center_source else None,
            },
            "angleDeg": round_n(angle, 2),
            "strokeMm": round_n(stroke, 2),
            "lifterPin": {
                "diaMm": round_n(rod_dia, 2),
                "lengthMm": round_n(rod_length / math.cos(math.radians(angle)), 4),
                "headDiaMm": round_n(head_size["xMm"], 2),
                "headThicknessMm": head_size["zMm"],
                "standard": "厂标（参考）",
                "source": STANDARD_REFERENCE_NOTE,
            },
            "body": {
                "xMm": head_size["xMm"], "yMm": head_size["yMm"], "zMm": head_size["zMm"],
                "center": head_center,
                "bottomCenter": bottom_center,
                "rodBottomZmm": rod_bottom_z,
                "headTopZmm": round_n(head_top_z, 2),
            },
            "guideSlot": guide_slot,
            "wearPlate": {
                "xMm": wear_size["xMm"], "yMm": wear_size["yMm"], "zMm": wear_size["zMm"],
                "thicknessMm": wear_thickness,
                "plateId": (support_plate or core_plate)["id"],
                "center": wear_center,
                "standard": "厂标（参考）",
                "source": STANDARD_REFERENCE_NOTE,
            },
            "motion": {
                "samples": samples,
                "minClearanceMm": round_n(clearance, 3),
                "minClearancePair": pair,
                "fitClearanceMm": 0.05,
                "status": status,
                "note": "运动采样 t=0 顶出前 → t=1 顶出到位；斜顶随顶针板上移并侧向让位，行程取顶出行程",
            },
            "standard": "厂标（参考）",
            "source": STANDARD_REFERENCE_NOTE,
        })
    return lifters


def place_connector_box(width, length, half_x, half_y, reserved, manifold_width, manifold_length, distance_to_box):
    """
    在面板四边找孔系无干涉的安装带，优先全支承再取最小悬伸
    """
    options = []
    for along_x in (True, False):
        half, across = (half_x, half_y) if along_x else (half_y, half_x)
        depth, span = (width, length) if along_x else (length, width)
        travel = across - span / 2.0 - 2
        if travel < 0:
            continue
        for sign in (-1, 1):
            for index in range(-12, 13):
                shift = round_n(travel * index / 12, 2)
                for overhang in range(0, int(depth - 24) + 1, 2):
                    center = sign * (half - depth / 2 + overhang)
                    x, y = (center, shift) if along_x else (shift, center)
                    if any(distance_to_box(point, x, y, width, length) < 2.0 for point in reserved):
                        continue
                    base = sign * (half - 12)
                    holes = []
                    for end in (-1, 1):
                        offset = shift + end * (span / 2 - 12)
                        hx, hy = (base, offset) if along_x else (offset, base)
                        if distance_to_box((hx, hy, 3.3), 0, 0, manifold_width, manifold_length) < 3.0:
                            break
                        holes.append({"xMm": round_n(hx, 2), "yMm": round_n(hy, 2),
                                      "diaMm": 6.6, "tapDrillDiaMm": 5.0, "depthMm": 12.0, "thread": "M6×1"})
                    if len(holes) == 2:
                        options.append((overhang, abs(shift), x, y, holes))
                        break
    if not options:
        raise PlanError("接线盒缺少双孔安装位置，请改用侧装支架或增大面板")
    overhang, _, x, y, holes = min(options, key=lambda item: item[:2])
    return round_n(x, 2), round_n(y, 2), overhang, holes


def build_hot_runner(design, layout, inserts, warnings, locating_ring=None, fixtures=None):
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
    fixtures = fixtures or {}
    screws = [(item["xMm"], item["yMm"], item["headDiaMm"] / 2.0)
              for item in fixtures.get("screws", [])
              if top_clamp["id"] in (item["fromPlateId"], item["toPlateId"])]
    guide_holes = [(pin["xMm"], pin["yMm"], pin["diaMm"] / 2.0)
                   for pin in fixtures.get("guidePins", [])]
    eye_heads = [(bolt["xMm"], bolt["yMm"], bolt["ringOuterDiaMm"] / 2.0)
                 for bolt in fixtures.get("eyeBolts", []) if bolt["plateId"] == top_clamp["id"]]
    angle_holes = []
    for slider in fixtures.get("sliders", []):
        pin = slider.get("anglePin") or {}
        if top_clamp["id"] in pin.get("holePlateIds", []):
            angle_holes.extend([(pin["entryX"], pin["entryY"], pin["headDiaMm"] / 2.0),
                                (pin["exitX"], pin["exitY"], pin["templateHoleDiaMm"] / 2.0)])
    obstacles = screws + guide_holes + eye_heads + angle_holes

    def distance_to_box(point, cx, cy, width, length):
        x, y, radius = point
        dx = max(0.0, abs(x - cx) - width / 2.0)
        dy = max(0.0, abs(y - cy) - length / 2.0)
        return math.hypot(dx, dy) - radius

    # 沉台需保留紧固孔与斜导柱的周边材料，角部障碍优先取损失较小的收缩方向。
    previous_width, previous_length = manifold_width, manifold_length
    for point in obstacles:
        x, y, radius = point
        if distance_to_box(point, 0, 0, manifold_width, manifold_length) >= 4.0:
            continue
        width = max(0, 2 * (abs(x) - radius - 4.0))
        length = max(0, 2 * (abs(y) - radius - 4.0))
        if width * manifold_length >= length * manifold_width:
            manifold_width = min(manifold_width, width)
        else:
            manifold_length = min(manifold_length, length)
    if min(manifold_width, manifold_length) < 40:
        raise PlanError("热流道分流板与面板孔系冲突，请增大模架或调整机构位置")
    if abs(manifold_width - previous_width) > 0.01 or abs(manifold_length - previous_length) > 0.01:
        warnings.append("热流道分流板为避让面板孔系调整到 "
                        + str(round_n(manifold_width, 1)) + "×" + str(round_n(manifold_length, 1))
                        + " mm（原 " + str(round_n(previous_width, 1)) + "×" + str(round_n(previous_length, 1)) + "）")
    # 两侧沉台不能贯通，预留 3 mm 参考腹板、底部 0.1 mm 和上部 0.05 mm 间隙。
    seat_depth = finite((locating_ring or {}).get("seatDepthMm"), 5.0)
    max_thickness = top_clamp["thicknessMm"] - seat_depth - 3.15
    if max_thickness < 10:
        raise PlanError("面板厚度不足以同时布置定位圈止口与分流板沉台，请加厚面板")
    requested = finite(manifold_geo.get("thicknessMm"), top_clamp["thicknessMm"] - 8.0)
    manifold_thickness = round_n(clamp(requested, 10.0, max_thickness), 2)
    if abs(manifold_thickness - requested) > 0.01:
        warnings.append("分流板厚度按定位圈止口和面板余厚调整至 %g mm，请复核供应商规格和面板强度" % manifold_thickness)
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
    if ring_inner and sprue_outer + 0.4 > ring_inner + 1e-5:
        raise PlanError("热浇口套外径超过定位圈内孔可用尺寸，请调整定位圈规格")
    manifold_bottom = round_n(top_clamp["zBottomMm"] + 0.1, 2)
    manifold_top = round_n(manifold_bottom + manifold_thickness, 2)
    pocket_depth = round_n(manifold_top + 0.05 - top_clamp["zBottomMm"], 2)
    roof = round_n(top_clamp["thicknessMm"] - pocket_depth, 2)
    mount_dia = round_n(sprue_outer + HOLE_CLEARANCE_MM, 2)
    nozzle_top = manifold_bottom
    nozzle_bottom = round_n(insert_top - 3.0, 2)
    if nozzle_top - nozzle_bottom <= 2.0:
        warnings.append("热喷嘴可用长度不足（" + str(round_n(nozzle_top - nozzle_bottom, 2))
                        + " mm），加工计划省略热流道实体")
        return {"enabled": False, "manifolds": [], "sprueBushings": [], "nozzleCount": 0}
    nozzle_tip_dia = clamp(finite(nozzle_geo.get("tipDiaMm"), 8.0), 4.0, nozzle_dia)
    gate_dia = clamp(finite(nozzle_geo.get("gateDiaMm"), 2.0), 0.6, 4.0)
    insert_id = ("insert-" + str(cavity_insert.get("id"))) if cavity_insert is not None else "insert-cavity"
    insert_top_z = finite(insert_top, cavity_plate["zTopMm"])
    nozzle_tip_z = round_n(min(nozzle_bottom + 2.0, insert_top_z - 0.5), 2)
    nozzles = []
    valve_pins = []
    for index, instance in enumerate(instances):
        if min(manifold_width / 2 - abs(instance["cxMm"]),
               manifold_length / 2 - abs(instance["cyMm"])) < nozzle_dia / 2 + 2.0:
            raise PlanError("分流板无法覆盖全部喷嘴座孔，请增大模架或调整型腔排位和面板孔系")
        nozzles.append({
            "id": "HR-N" + str(index + 1),
            "cavityLabel": instance["label"],
            "xMm": round_n(instance["cxMm"], 2),
            "yMm": round_n(instance["cyMm"], 2),
            "diaMm": round_n(nozzle_dia, 2),
            "boreDiaMm": valve_bore,
            "plateBoreDiaMm": nozzle_bore,
            "plateDepthMm": round_n(cavity_plate["zTopMm"] - insert_top_z, 2),
            "insertBoreDiaMm": nozzle_bore,
            "zTopMm": nozzle_top,
            "zBottomMm": nozzle_bottom,
            "tipDiaMm": round_n(nozzle_tip_dia, 2),
            "gateDiaMm": round_n(gate_dia, 2),
            "zTipMm": nozzle_tip_z,
            "insertId": insert_id,
            "clearanceToInsertMm": round_n(max(0.0, (nozzle_bore - nozzle_tip_dia) / 2.0), 3),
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
                   "zMm": round_n((manifold_top + manifold_bottom) / 2.0, 3)},
        "size": {"xMm": manifold_width, "yMm": manifold_length, "zMm": manifold_thickness},
        "pocketSize": {"xMm": round_n(manifold_width + 0.1, 2),
                       "yMm": round_n(manifold_length + 0.1, 2), "zMm": pocket_depth},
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
        "mountDiaMm": mount_dia,
        "mountDepthMm": roof,
        "fit": "热膨胀间隙待核",
        "boreDiaMm": round_n(sprue_bore, 2),
        "zBottomMm": manifold_top,
        "zTopMm": round_n(top_clamp["zTopMm"] + 6.0, 2),
        "standard": "供应商标准",
        "source": STANDARD_REFERENCE_NOTE,
    }]
    # 热电偶：每个热嘴附近 1 支 + 主浇口 1 支，从面板顶面装入分流板；
    # 接线盒放在面板顶面一侧，避开定位圈与吊环，电缆走线不建实体只写路径说明
    thermocouple_geo = geometry.get("thermocouple") or hot.get("thermocouple") or {}
    connector_geo = geometry.get("connectorBox") or hot.get("connectorBox") or {}
    tc_dia = clamp(finite(thermocouple_geo.get("diaMm"), 6.0), 3.0, 12.0)
    head_dia = max(tc_dia + 2, finite(thermocouple_geo.get("headDiaMm"), 1.8 * tc_dia))
    tc_top = round_n(top_clamp["zTopMm"] + 2.0, 2)
    tc_bottom = round_n(max(manifold_bottom + 2.0, manifold_top - 8.0), 2)
    ring_radius = finite((locating_ring or {}).get("outerDiaMm")) / 2.0
    reserved = obstacles + [(0.0, 0.0, max(ring_radius, sprue_outer / 2))]
    avoid = reserved + [(n["xMm"], n["yMm"], n["diaMm"] / 2) for n in nozzles]
    edge = tc_dia / 2 + 2.5
    hx, hy = manifold_width / 2 - edge, manifold_length / 2 - edge
    candidates = [(round_n(i * hx / 12, 2), round_n(j * hy / 12, 2))
                  for i in range(-12, 13) for j in range(-12, 13)]
    thermocouples = []
    for index, target in enumerate(nozzles + [{"id": "sprue", "xMm": 0.0, "yMm": 0.0}]):
        # 六角头要能从面板上方装入，感温端盲孔要落在分流板实体内。
        valid = [(x, y) for x, y in candidates
                 if all(math.hypot(x - ox, y - oy) >= r + head_dia / 2 + 2.0 for ox, oy, r in avoid)]
        if not valid:
            raise PlanError("分流板缺少热电偶安装空间，请增大分流板或调整定位圈和孔系")
        tx, ty = target["xMm"], target["yMm"]
        tc_x, tc_y = min(valid, key=lambda pos: math.hypot(pos[0] - tx, pos[1] - ty))
        avoid.append((tc_x, tc_y, head_dia / 2))
        reserved.append((tc_x, tc_y, head_dia / 2))
        thermocouples.append({
            "id": "HR-TC-" + str(index + 1), "nozzleId": target["id"],
            "xMm": tc_x, "yMm": tc_y, "zTopMm": tc_top, "zBottomMm": tc_bottom,
            "diaMm": round_n(tc_dia, 2), "headDiaMm": round_n(head_dia, 2),
            "lengthMm": round_n(tc_top - tc_bottom, 2),
            "libraryLengthMm": finite(thermocouple_geo.get("lengthMm"), 30.0),
            "mountDiaMm": round_n(tc_dia + 0.4, 2), "mountDepthMm": roof,
            "plateId": top_clamp["id"], "manifoldId": "HR-1",
            "standard": text_of(thermocouple_geo.get("standard"), "供应商标准（J 型热电偶）"),
            "source": text_of(thermocouple_geo.get("source"), STANDARD_REFERENCE_NOTE),
        })
    box_width = clamp(finite(connector_geo.get("widthMm"), 120.0), 60.0, 200.0)
    box_length = clamp(finite(connector_geo.get("lengthMm"), 80.0), 50.0, 160.0)
    box_height = clamp(finite(connector_geo.get("heightMm"), 40.0), 20.0, 80.0)
    half_x, half_y = top_clamp["widthMm"] / 2, top_clamp["lengthMm"] / 2
    box_x, box_y, overhang, mount_holes = place_connector_box(
        box_width, box_length, half_x, half_y, reserved, manifold_width, manifold_length, distance_to_box)
    if overhang:
        warnings.append("热流道接线盒沿面板边缘悬伸 %g mm，需复核支承、机台净空与电缆路径" % overhang)
    connector_box = {
        "id": "HR-CB-1",
        "type": text_of(hot.get("type"), "针阀式热流道") + " 接线盒",
        "plateId": top_clamp["id"],
        "xMm": box_x,
        "yMm": box_y,
        "zMm": round_n(top_clamp["zTopMm"] + box_height / 2.0, 2),
        "zBottomMm": round_n(top_clamp["zTopMm"], 2),
        "zTopMm": round_n(top_clamp["zTopMm"] + box_height, 2),
        "widthMm": round_n(box_width, 2),
        "lengthMm": round_n(box_length, 2),
        "heightMm": round_n(box_height, 2),
        "pins": max(8, len(nozzles) * 2 + 4),
        "mountHoles": mount_holes,
        "overhangMm": overhang,
        "standard": text_of(connector_geo.get("standard"), "供应商标准（接线盒）"),
        "source": text_of(connector_geo.get("source"), STANDARD_REFERENCE_NOTE),
    }
    plate_cuts = [
        {"plateId": top_clamp["id"], "feature": "pocket", "purpose": "热流道分流板沉台",
         "center": {"xMm": 0.0, "yMm": 0.0, "zMm": round_n(top_clamp["zBottomMm"] + pocket_depth / 2, 3)},
         "size": manifolds[0]["pocketSize"]},
        {"plateId": top_clamp["id"], "feature": "hole", "purpose": "热浇口套过孔",
         "xMm": 0.0, "yMm": 0.0, "diaMm": mount_dia, "depthMm": roof,
         "zTopMm": top_clamp["zTopMm"], "zBottomMm": round_n(top_clamp["zTopMm"] - roof, 2)},
        {"plateId": cavity_plate["id"], "feature": "hole", "purpose": "热喷嘴过孔",
         "count": len(nozzles), "diaMm": nozzle_bore,
         "zTopMm": cavity_plate["zTopMm"], "zBottomMm": insert_top_z},
        {"plateId": top_clamp["id"], "feature": "hole", "purpose": "热电偶安装孔",
         "count": len(thermocouples), "diaMm": round_n(tc_dia + 0.4, 2),
         "zTopMm": top_clamp["zTopMm"], "zBottomMm": round_n(top_clamp["zTopMm"] - roof, 2)},
        {"plateId": top_clamp["id"], "feature": "tapped-hole", "purpose": "接线盒安装螺纹孔",
         "count": len(connector_box["mountHoles"]), "diaMm": 5.0, "depthMm": 12.0, "thread": "M6×1"},
        {"plateId": insert_id, "feature": "hole", "purpose": "热喷嘴进胶孔（型腔镶件）",
         "count": len(nozzles), "diaMm": nozzle_bore, "zTipMm": nozzle_tip_z},
    ]
    # 热流道配合间隙：喷嘴与镶件孔、阀针与喷嘴孔、分流板与面板螺钉的最小距离
    manifold_to_screw = min((distance_to_box(point, 0, 0, manifold_width, manifold_length)
                             for point in screws), default=0.0)
    clearances = {
        "nozzleToInsertMm": round_n(min([item["clearanceToInsertMm"] for item in nozzles] or [0.0]), 3),
        "valvePinToNozzleMm": round_n(max(0.0, (valve_bore - valve_pin_dia) / 2.0), 3),
        "manifoldToScrewMm": round_n(manifold_to_screw, 3),
        "seatWebMm": round_n(roof - seat_depth, 2),
        "status": "pass",
        "note": "间隙为公称配合参考：喷嘴外径与镶件孔单边间隙、阀针与喷嘴孔单边间隙、分流板到面板螺钉净距",
    }
    if clearances["nozzleToInsertMm"] < 0.02 or clearances["valvePinToNozzleMm"] < 0.02:
        clearances["status"] = "warn"
    return {
        "enabled": True,
        "type": text_of(hot.get("type"), "针阀式热流道"),
        "drops": len(instances),
        "controller": text_of(hot.get("controller"), ""),
        "manifolds": manifolds,
        "sprueBushings": sprue_bushings,
        "nozzleCount": len(nozzles),
        "thermocouples": thermocouples,
        "thermocoupleCount": len(thermocouples),
        "connectorBox": connector_box,
        "plateCuts": plate_cuts,
        "clearances": clearances,
    }


def build_eye_bolts(design, layout, warnings):
    """
    吊环螺钉：螺纹规格/吊环直径优先取标准件几何，缺失时按模架宽度推导
    """
    standard_parts = design.get("standardParts") if isinstance(design.get("standardParts"), list) else []
    geometry = part_geometry(design, ("吊环",))
    thread = clamp(first_geometry_number(geometry, ("threadDiaMm",)) or 16.0, 10.0, 30.0)
    for item in standard_parts:
        if not isinstance(item, dict):
            continue
        if "吊环" in text_of(item.get("name")) or "吊环" in text_of(item.get("spec")):
            thread = clamp(first_number(r"M\s*(\d+(?:\.\d+)?)", text_of(item.get("spec")), thread), 10.0, 30.0)
            break
    top_plate = None
    for plate in layout["plates"]:
        if top_plate is None or plate["zTopMm"] > top_plate["zTopMm"]:
            top_plate = plate
    if top_plate is None:
        warnings.append("模架缺少面板，加工计划省略吊环")
        return []
    ring_outer = first_geometry_number(geometry, ("ringOuterDiaMm",)) or thread * 2.0
    ring_thickness = first_geometry_number(geometry, ("ringThicknessMm",)) or thread * 0.3
    shank_length = first_geometry_number(geometry, ("shankLengthMm",)) or thread * 1.4
    standard = part_standard(design, ("吊环",), "GB/T 825-1988")
    source = part_source(design, ("吊环",), STANDARD_REFERENCE_NOTE)
    half_width = layout["widthMm"] / 2.0
    half_length = layout["lengthMm"] / 2.0
    margin = max(thread * 1.5, 22.0)
    positions = [(round_n(sx * (half_width - margin), 2), round_n(sy * half_length / 2, 2))
                 for sy in (1, -1) for sx in (1, -1)]
    bolts = []
    for index, position in enumerate(positions):
        bolts.append({
            "id": "EB-" + str(index + 1),
            "xMm": position[0],
            "yMm": position[1],
            "plateId": top_plate["id"],
            "threadMm": round_n(thread, 2),
            "ringOuterDiaMm": round_n(ring_outer, 2),
            "ringThicknessMm": round_n(ring_thickness, 2),
            "shankLengthMm": round_n(min(shank_length, max(12.0, top_plate["thicknessMm"] - 4.0)), 2),
            "standard": standard,
            "source": source,
            "dataQuality": "reference",
        })
    return bolts


INCH_THREAD_MAJOR_MM = {
    (1, 8): 9.73, (1, 4): 13.16, (3, 8): 16.66, (1, 2): 20.96,
    (5, 8): 22.91, (3, 4): 26.44, (1, 1): 33.25,
}


def thread_diameter_from_spec(spec, fallback):
    """
    螺纹规格换算成公称大径参考值（英寸锥管螺纹按英制大径，公制按公称直径）
    """
    text = str(spec or "")
    match = re.search(r"M\s*(\d+(?:\.\d+)?)", text)
    if match:
        return clamp(float(match.group(1)), 6.0, 30.0)
    match = re.search(r"(\d+)\s*/\s*(\d+)", text)
    if match:
        numerator = int(match.group(1))
        denominator = max(1, int(match.group(2)))
        major = INCH_THREAD_MAJOR_MM.get((numerator, denominator))
        if major:
            return major
    match = re.search(r"(\d+(?:\.\d+)?)\s*(?:英寸|inch)", text)
    if match:
        # 英寸名义通径不是螺纹大径，按锥管螺纹经验比放大后取参考值
        return clamp(float(match.group(1)) * 25.4 * 2.07, 6.0, 30.0)
    return clamp(fallback, 6.0, 30.0)


def build_water_config(design, warnings):
    """
    水路接头规格：fittingThread/plugThread 与冷却孔径由设计数据统一给出

    data 里的 geometry.threadDiaMm 若小于冷却孔径，说明记录的是管路口径而不是螺纹大径，
    此时按规格文字换算锥管螺纹大径并写 warnings，避免堵头盖不住 8 mm 水路
    """
    mold_base = design.get("moldBase") if isinstance(design.get("moldBase"), dict) else {}
    water = mold_base.get("water") if isinstance(mold_base.get("water"), dict) else {}
    cooling = design.get("cooling") if isinstance(design.get("cooling"), dict) else {}
    fitting_geometry = part_geometry(design, ("水嘴",))
    plug_geometry = part_geometry(design, ("堵头",))
    circuit_dia = clamp(first_data_number(water, ("circuitDiaMm",))
                        or finite(cooling.get("diameterMm"), 8.0), 4.0, 20.0)
    fitting_spec = source_text(water, ("fittingThread",), "1/4 英寸")
    plug_spec = source_text(water, ("plugThread",), fitting_spec)
    fitting_thread = thread_diameter_from_spec(fitting_spec, 13.16)
    plug_thread = thread_diameter_from_spec(plug_spec, 13.16)
    geometry_fitting = first_geometry_number(fitting_geometry, ("threadDiaMm",))
    if geometry_fitting is not None:
        if geometry_fitting >= circuit_dia + 2.0:
            fitting_thread = geometry_fitting
        else:
            warnings.append("水嘴标称螺纹直径 " + str(round_n(geometry_fitting, 2))
                            + " mm 小于冷却孔径对应的密封需求，按 " + str(round_n(fitting_thread, 2))
                            + " mm 锥管螺纹大径参考值建模")
    geometry_plug = first_geometry_number(plug_geometry, ("threadDiaMm",))
    if geometry_plug is not None:
        if geometry_plug >= circuit_dia + 2.0:
            plug_thread = geometry_plug
        else:
            warnings.append("堵头标称螺纹直径 " + str(round_n(geometry_plug, 2))
                            + " mm 小于冷却孔径对应的密封需求，按 " + str(round_n(plug_thread, 2))
                            + " mm 锥管螺纹大径参考值建模")
    return {
        "fittingThread": fitting_spec,
        "plugThread": plug_spec,
        "fittingThreadDiaMm": round_n(fitting_thread, 2),
        "plugThreadDiaMm": round_n(plug_thread, 2),
        "circuitDiaMm": round_n(circuit_dia, 2),
        "fittingBodyDiaMm": round_n(first_geometry_number(fitting_geometry, ("bodyDiaMm",))
                                    or fitting_thread + 5.0, 2),
        "fittingLengthMm": round_n(first_geometry_number(fitting_geometry, ("lengthMm",)) or 24.0, 2),
        "fittingHexMm": round_n(first_geometry_number(fitting_geometry, ("hexMm",)) or fitting_thread + 2.0, 2),
        "plugLengthMm": round_n(first_geometry_number(plug_geometry, ("lengthMm",)) or 10.0, 2),
        "plugHexMm": round_n(first_geometry_number(plug_geometry, ("hexMm",)) or plug_thread + 1.0, 2),
        "fittingStandard": part_standard(design, ("水嘴",), "供应商标准（锥管螺纹）"),
        "plugStandard": part_standard(design, ("堵头",), "供应商标准（锥管螺纹）"),
        "source": STANDARD_REFERENCE_NOTE,
        "dataQuality": "reference",
    }


def attach_cooling_threads(cooling, water):
    """
    把水嘴/堵头螺纹规格挂到每个冷却进出口与堵头孔，供模板孔系与装配共用
    """
    fitting_thread = finite(water.get("fittingThreadDiaMm"), FITTING_THREAD_DIA_MM)
    plug_thread = finite(water.get("plugThreadDiaMm"), FITTING_THREAD_DIA_MM)
    fitting_depth = round_n(max(FITTING_BORE_DEPTH_MM, fitting_thread * 0.9), 2)
    plug_depth = round_n(max(8.0, plug_thread * 0.8), 2)
    for circuit in cooling.get("circuits", []) if isinstance(cooling, dict) else []:
        for key in ("inlet", "outlet"):
            end = circuit.get(key)
            if isinstance(end, dict):
                end["threadDiaMm"] = round_n(fitting_thread, 2)
                end["boreDepthMm"] = fitting_depth
        for hole in circuit.get("plugHoles", []):
            if isinstance(hole, dict):
                hole["threadDiaMm"] = round_n(plug_thread, 2)
                hole["boreDepthMm"] = plug_depth
    return cooling


def assign_water_parts(cooling, design, water, warnings):
    cooling_design = design.get("cooling") if isinstance(design.get("cooling"), dict) else {}
    spec = water.get("fittingThread") if isinstance(water, dict) else ""
    if not spec:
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
                "threadDiaMm": finite(end.get("threadDiaMm"), FITTING_THREAD_DIA_MM),
                "bodyDiaMm": finite(water.get("fittingBodyDiaMm"), 18.0),
                "lengthMm": finite(water.get("fittingLengthMm"), 24.0),
                "hexMm": finite(water.get("fittingHexMm"), 18.0),
                "standard": text_of(water.get("fittingStandard"), "供应商标准（锥管螺纹）"),
                "source": text_of(water.get("source"), STANDARD_REFERENCE_NOTE),
                "dataQuality": text_of(water.get("dataQuality"), "reference"),
            })
    if fitting_index < 2:
        warnings.append("冷却回路缺少侧面进水/出水口，未生成水嘴")
    return fittings


def build_support_pillars(design, layout, warnings):
    """
    支撑柱：直径/数量/坐标优先取设计数据，长度按底板顶面到支承板底面的板叠空间推导

    支撑柱在底板与支承板上做沉台座，中间各板开贯穿让位孔；沉台直径/深度取标准件几何
    """
    mold_base = design.get("moldBase") if isinstance(design.get("moldBase"), dict) else {}
    data = mold_base.get("supportPillars") if isinstance(mold_base.get("supportPillars"), dict) else {}
    geometry = part_geometry(design, ("支撑柱",))
    bottom_clamp = None
    for plate in layout["plates"]:
        if plate["role"] != "clamp":
            continue
        if bottom_clamp is None or plate["zBottomMm"] < bottom_clamp["zBottomMm"]:
            bottom_clamp = plate
    support_plate = find_plate(layout, role="support")
    if bottom_clamp is None or support_plate is None:
        warnings.append("模架缺少底板或支承板，加工计划省略支撑柱")
        return []
    dia = clamp(first_data_number(data, ("diaMm",))
                or first_geometry_number(geometry, ("diaMm",)) or 25.0, 12.0, 60.0)
    count = source_count(data, 2, 1, 8)
    half_width = layout["widthMm"] / 2.0
    half_length = layout["lengthMm"] / 2.0
    positions = resolve_positions(data, count, half_width, half_length, dia * 0.6 + 2.0,
                                  warnings, "支撑柱")
    if positions is None:
        offset = clamp(round_n(half_length * 0.44, 2), dia * 1.5, half_length - dia * 1.5)
        positions = [(0.0, offset), (0.0, -offset)][:count]
        if count > 2:
            positions.extend([
                (round_n(half_width * 0.52, 2), offset),
                (round_n(-half_width * 0.52, 2), -offset),
            ][:count - 2])
    length = round_n(support_plate["zBottomMm"] - bottom_clamp["zTopMm"], 2)
    if length <= 4.0:
        warnings.append("底板与支承板间距不足，加工计划省略支撑柱")
        return []
    seat_dia = clamp(first_geometry_number(geometry, ("seatDiaMm",)) or dia + 6.0,
                     dia + 1.0, dia + 20.0)
    seat_depth = clamp(first_geometry_number(geometry, ("seatDepthMm",)) or 5.0, 2.0, 15.0)
    # 两端都落在沉台底面，成品长度须包含两处座深。
    if seat_depth >= min(bottom_clamp["thicknessMm"], support_plate["thicknessMm"]):
        raise PlanError("支撑柱座深超过模板厚度，请重新选配")
    length = round_n(length + 2 * seat_depth, 3)
    through_plate_ids = []
    for plate in layout["plates"]:
        if plate["zBottomMm"] >= bottom_clamp["zTopMm"] - 0.01 and plate["zTopMm"] <= support_plate["zBottomMm"] + 0.01:
            through_plate_ids.append(plate["id"])
    standard = part_standard(design, ("支撑柱",), source_text(data, ("standard",), "厂标（参考）"))
    source = part_source(design, ("支撑柱",), source_text(data, ("source",), STANDARD_REFERENCE_NOTE))
    pillars = []
    for index, position in enumerate(positions):
        pillars.append({
            "id": "SPL-" + str(index + 1),
            "xMm": position[0],
            "yMm": position[1],
            "diaMm": round_n(dia, 2),
            "lengthMm": length,
            "seatDiaMm": round_n(seat_dia, 2),
            "seatDepthMm": round_n(seat_depth, 2),
            "throughPlateIds": through_plate_ids,
            "seatPlateIds": [bottom_clamp["id"], support_plate["id"]],
            "standard": standard,
            "source": source,
            "dataQuality": source_text(data, ("dataQuality",), "reference"),
        })
    return pillars


def build_dowel_pins(design, layout, guide_pins, screws, warnings):
    """
    销钉：规格取标准件几何；坐标按 B 板/支承板四角推导，避开导柱/螺钉/镶件沉台后落位

    销钉压入 B 板、与支承板滑动配合，长度按压入深度 + 导向深度分配
    """
    geometry = part_geometry(design, ("销钉", "圆柱销"))
    item = find_standard_part(design, ("销钉", "圆柱销"))
    core_plate = find_plate(layout, role="core")
    support_plate = find_plate(layout, role="support")
    if core_plate is None or support_plate is None:
        warnings.append("模架缺少 B 板或支承板，加工计划省略销钉")
        return []
    if not geometry and item is None:
        return []
    dia = clamp(first_geometry_number(geometry, ("diaMm",)) or 8.0, 4.0, 16.0)
    library_length = clamp(first_geometry_number(geometry, ("lengthMm",)) or 40.0, 10.0, 120.0)
    chamfer = clamp(first_geometry_number(geometry, ("chamferMm",)) or dia * 0.0625, 0.2, 1.5)
    standard = part_standard(design, ("销钉", "圆柱销"), "GB/T 119.2-2000")
    source = part_source(design, ("销钉", "圆柱销"), STANDARD_REFERENCE_NOTE)
    tolerance = source_text(geometry, ("tolerance",), "m6")
    requested = 4
    if isinstance(item, dict):
        requested = int(clamp(finite(item.get("qty"), 4), 2, 8))
    support_embed = clamp(round_n(library_length * 0.3, 1), 8.0, max(8.0, support_plate["thicknessMm"] * 0.5))
    core_embed = clamp(round_n(library_length - support_embed, 1), dia * 2.0, max(dia * 2.0, core_plate["thicknessMm"] - 3.0))
    length = round_n(support_embed + core_embed, 2)
    half_width = layout["widthMm"] / 2.0
    half_length = layout["lengthMm"] / 2.0
    flange = {}
    for insert in design.get("inserts") if isinstance(design.get("inserts"), list) else []:
        if isinstance(insert, dict) and insert.get("kind") == "core":
            flange = insert.get("size") if isinstance(insert.get("size"), dict) else {}
    pad = dia / 2.0 + 2.0
    obstacles = []
    for pin in guide_pins:
        obstacles.append({
            "xMm": finite(pin.get("xMm")), "yMm": finite(pin.get("yMm")),
            "radiusMm": max(finite(pin.get("diaMm"), 20.0), finite(pin.get("headDiaMm"), 30.0)) / 2.0,
        })
    for screw in screws:
        if screw.get("toPlateId") == support_plate["id"] or screw.get("fromPlateId") == core_plate["id"]:
            obstacles.append({
                "xMm": finite(screw.get("xMm")), "yMm": finite(screw.get("yMm")),
                "radiusMm": finite(screw.get("headDiaMm"), 16.0) / 2.0,
            })
    candidates = [
        (round_n(half_width - 14.0, 2), round_n(half_length - 14.0, 2)),
        (round_n(-half_width + 14.0, 2), round_n(half_length - 14.0, 2)),
        (round_n(half_width - 14.0, 2), round_n(-half_length + 14.0, 2)),
        (round_n(-half_width + 14.0, 2), round_n(-half_length + 14.0, 2)),
    ]
    positions = []
    for candidate in candidates:
        x, y = candidate
        if abs(x) > half_width - pad - 2.0 or abs(y) > half_length - pad - 2.0:
            continue
        if flange:
            half_x = finite(flange.get("xMm"), 0.0) / 2.0
            half_y = finite(flange.get("yMm"), 0.0) / 2.0
            if abs(x) <= half_x + pad and abs(y) <= half_y + pad:
                continue
        conflict = False
        for obstacle in obstacles:
            need = obstacle["radiusMm"] + dia / 2.0 + 1.5
            if math.hypot(x - obstacle["xMm"], y - obstacle["yMm"]) < need:
                conflict = True
                break
        if conflict:
            continue
        positions.append((x, y))
        if len(positions) >= requested:
            break
    if len(positions) < requested:
        warnings.append("销钉可用坐标 " + str(len(positions)) + " 个，少于标准件数量 " + str(requested)
                        + "，按可用坐标生成")
    if not positions:
        warnings.append("B 板/支承板四角没有避开导柱/螺钉/镶件的销钉位置，加工计划省略销钉")
        return []
    dowels = []
    for index, position in enumerate(positions):
        dowels.append({
            "id": "DP-" + str(index + 1),
            "xMm": position[0],
            "yMm": position[1],
            "diaMm": round_n(dia, 2),
            "lengthMm": length,
            "libraryLengthMm": round_n(library_length, 2),
            "chamferMm": round_n(chamfer, 2),
            "tolerance": tolerance,
            "supportEmbedMm": round_n(support_embed, 2),
            "coreEmbedMm": round_n(core_embed, 2),
            "zBottomMm": round_n(support_plate["zTopMm"] - support_embed, 2),
            "zTopMm": round_n(support_plate["zTopMm"] + core_embed, 2),
            "pressPlateId": core_plate["id"],
            "clearancePlateId": support_plate["id"],
            "standard": standard,
            "source": source,
            "dataQuality": "reference",
        })
    return dowels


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
        counts[plate["id"]] = {
            "holes": 0, "pockets": 0, "counterbores": 0,
            "tappedHoles": 0, "guidePinSeats": 0, "bushings": 0,
            "returnPinHoles": 0, "koHoles": 0, "supportPillarSeats": 0,
            "dowelHoles": 0, "screwHoles": 0,
        }

    def bump(plate_id, key, amount=1):
        if plate_id in counts:
            counts[plate_id][key] += amount

    for plate in layout_of(plan)["plates"]:
        if plate.get("windowMm"):
            bump(plate["id"], "pockets")
    for insert in plan.get("inserts", []):
        bump(insert["pocket"]["plateId"], "pockets")
    for pin in plan.get("guidePins", []):
        for fit in pin.get("plates", []):
            if fit.get("fit") in ("press", "clearance"):
                bump(fit["plateId"], "holes")
                bump(fit["plateId"], "guidePinSeats")
    for bushing in plan.get("guideBushings", []):
        bump(bushing["plateId"], "holes")
        bump(bushing["plateId"], "counterbores")
        bump(bushing["plateId"], "bushings")
    for pin in plan.get("returnPins", []):
        for plate_id in pin.get("plateIds", []):
            bump(plate_id, "holes")
            bump(plate_id, "returnPinHoles")
        head_plate_id = pin.get("headPlateId")
        if head_plate_id:
            bump(head_plate_id, "counterbores")
    for screw in plan.get("screws", []):
        for plate_id in screw.get("clearancePlateIds", []):
            bump(plate_id, "holes")
            bump(plate_id, "screwHoles")
        bump(screw["fromPlateId"], "counterbores")
        bump(screw["toPlateId"], "holes")
        bump(screw["toPlateId"], "tappedHoles")
        bump(screw["toPlateId"], "screwHoles")
    for pin in plan.get("ejectorPins", []):
        for fit in pin.get("plateIds", []):
            bump(fit["plateId"], "holes")
            if fit.get("fit") == "head-pocket":
                bump(fit["plateId"], "counterbores")
    for hole in plan.get("koHoles", []):
        bump(hole["plateId"], "holes")
        bump(hole["plateId"], "koHoles")
    for bolt in plan.get("eyeBolts", []):
        bump(bolt["plateId"], "holes")
        bump(bolt["plateId"], "tappedHoles")
    for pillar in plan.get("supportPillars", []):
        for plate_id in pillar.get("throughPlateIds", []):
            bump(plate_id, "holes")
        for plate_id in pillar.get("seatPlateIds", []):
            bump(plate_id, "counterbores")
            bump(plate_id, "supportPillarSeats")
    for pin in plan.get("dowelPins", []):
        press_plate_id = pin.get("pressPlateId")
        clearance_plate_id = pin.get("clearancePlateId")
        if press_plate_id:
            bump(press_plate_id, "holes")
            bump(press_plate_id, "dowelHoles")
        if clearance_plate_id:
            bump(clearance_plate_id, "holes")
            bump(clearance_plate_id, "dowelHoles")
    for circuit in plan.get("cooling", {}).get("circuits", []):
        for plug in circuit.get("plugHoles", []):
            bump(plug["plateId"], "counterbores")
            bump(plug["plateId"], "tappedHoles")
        if circuit.get("inlet"):
            bump(circuit["inlet"]["plateId"], "counterbores")
            bump(circuit["inlet"]["plateId"], "tappedHoles")
        if circuit.get("outlet"):
            bump(circuit["outlet"]["plateId"], "counterbores")
            bump(circuit["outlet"]["plateId"], "tappedHoles")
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
        if isinstance(slider.get("slot"), dict):
            bump(slider["slot"]["plateId"], "pockets")
        angle_pin = slider.get("anglePin") if isinstance(slider.get("anglePin"), dict) else {}
        for plate_id in angle_pin.get("holePlateIds") if isinstance(angle_pin.get("holePlateIds"), list) else []:
            bump(plate_id, "holes")
        if isinstance(slider.get("stopBlock"), dict):
            bump(slider["slot"]["plateId"], "pockets")
    for lifter in plan.get("lifters", []):
        guide_slot = lifter.get("guideSlot") if isinstance(lifter.get("guideSlot"), dict) else {}
        for plate_id in guide_slot.get("plateIds") if isinstance(guide_slot.get("plateIds"), list) else []:
            bump(plate_id, "pockets")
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
    for thermocouple in hot_runner.get("thermocouples", []) if isinstance(hot_runner, dict) else []:
        bump(thermocouple.get("plateId"), "holes")
    connector_box = hot_runner.get("connectorBox") if isinstance(hot_runner, dict) else None
    if isinstance(connector_box, dict):
        for hole in connector_box.get("mountHoles", []):
            bump(connector_box.get("plateId"), "tappedHoles")
            if hole is not None:
                bump(connector_box.get("plateId"), "holes")
    return counts



def feature_entry(plate_id, kind, x_mm, y_mm, z_mm, diameter_mm, depth_mm, tolerance="",
                  fit="", purpose="", standard="", counts=None, source=""):
    """
    单条模板加工特征；counts 与 plate_feature_counts 的 bump 口径一致，便于对账
    """
    return {
        "plateId": plate_id,
        "kind": kind,
        "positionMm": {"xMm": round_n(x_mm, 2), "yMm": round_n(y_mm, 2), "zMm": round_n(z_mm, 2)},
        "diameterMm": round_n(diameter_mm, 2) if diameter_mm not in (None, "") else None,
        "depthMm": round_n(depth_mm, 2) if depth_mm not in (None, "") else None,
        "tolerance": str(tolerance or ""),
        "fit": str(fit or ""),
        "purpose": str(purpose or ""),
        "standard": str(standard or ""),
        "counts": counts or {},
        "source": str(source or ""),
        "dataQuality": "reference",
    }


def plate_machining_features(plan):
    """
    从加工计划派生每块板的 features[]：导柱/导套/销/螺钉/顶针/弹簧/水路/开框/滑块等

    数量口径与 plate_feature_counts 完全一致：counts.holes/counterbores/pockets/tappedHoles 逐条累加，
    返回值 {plateId: [feature, ...]}，供 machining-plan.json、报告与 .mold 制造页读取
    """
    plates = plan.get("layout", {}).get("plates", [])
    plate_map = {plate["id"]: plate for plate in plates}
    features = {plate_id: [] for plate_id in plate_map}

    def thickness_of(plate_id):
        plate = plate_map.get(plate_id) or {}
        return finite(plate.get("thicknessMm"), 0.0)

    def z_of(plate_id):
        plate = plate_map.get(plate_id) or {}
        return (finite(plate.get("zBottomMm"), 0.0) + finite(plate.get("zTopMm"), 0.0)) / 2.0

    def add(plate_id, kind, x_mm, y_mm, diameter_mm=0.0, depth_mm=0.0, tolerance="", fit="",
            purpose="", standard="", counts=None, z_mm=None, source=""):
        if plate_id not in features:
            return
        feature = feature_entry(plate_id, kind, x_mm, y_mm, z_of(plate_id) if z_mm is None else z_mm,
                                 diameter_mm, depth_mm, tolerance, fit, purpose, standard, counts, source)
        features[plate_id].append(feature)

    for plate in plates:
        if plate.get("windowMm"):
            front = plate.get("frontOpeningMm", 0)
            add(plate["id"], "pocket", 0, -front / 2, depth_mm=plate["thicknessMm"], purpose="顶出机构通窗",
                counts={"pockets": 1}, source="spacer")
            features[plate["id"]][-1]["sizeMm"] = {**plate["windowMm"], "yMm": plate["windowMm"]["yMm"] + front}
    for insert in plan.get("inserts", []):
        pocket = insert.get("pocket") if isinstance(insert.get("pocket"), dict) else {}
        body = pocket.get("body") if isinstance(pocket.get("body"), dict) else {}
        add(pocket.get("plateId", ""), "pocket", 0.0, 0.0,
            body.get("xMm") or None, body.get("zMm") or pocket.get("backingMm") or thickness_of(pocket.get("plateId", "")),
            tolerance="H7", fit="开框配合", purpose="镶件开框/压板槽", standard="厂标（参考）",
            counts={"pockets": 1}, source="inserts")
    for pin in plan.get("guidePins", []):
        for fit_entry in pin.get("plates", []):
            plate_id = fit_entry.get("plateId", "")
            if fit_entry.get("fit") not in ("press", "clearance"):
                continue
            purpose = "导柱压入孔" if fit_entry.get("fit") == "press" else "导柱导滑孔"
            add(plate_id, "guide", pin.get("xMm", 0.0), pin.get("yMm", 0.0),
                pin.get("diaMm"), fit_entry.get("depthMm") or thickness_of(plate_id),
                tolerance="H7", fit=str(fit_entry.get("fit") or ""), purpose=purpose,
                standard=str(pin.get("standard") or ""), counts={"holes": 1, "guidePinSeats": 1},
                source="guidePins")
    for bushing in plan.get("guideBushings", []):
        plate_id = bushing.get("plateId", "")
        add(plate_id, "counterbore", bushing.get("xMm", 0.0), bushing.get("yMm", 0.0),
            bushing.get("outerDiaMm"), bushing.get("bodyLengthMm") or bushing.get("lengthMm") or thickness_of(plate_id),
            tolerance="H7", fit=str(bushing.get("pressFit") or "H7/r6"), purpose="导套压入孔",
            standard=str(bushing.get("standard") or ""),
            counts={"holes": 1, "counterbores": 1, "bushings": 1}, source="guideBushings")
    for pin in plan.get("returnPins", []):
        for plate_id in pin.get("plateIds", []):
            add(plate_id, "through", pin.get("xMm", 0.0), pin.get("yMm", 0.0), pin["diaMm"] + HOLE_CLEARANCE_MM,
                thickness_of(plate_id), tolerance="待核", fit="避空",
                purpose="回针过孔", standard=str(pin.get("standard") or ""),
                counts={"holes": 1, "returnPinHoles": 1}, source="returnPins")
        head_plate_id = pin.get("headPlateId")
        if head_plate_id:
            add(head_plate_id, "counterbore", pin.get("xMm", 0.0), pin.get("yMm", 0.0),
                pin["headDiaMm"] + HOLE_CLEARANCE_MM, pin.get("headThicknessMm") or thickness_of(head_plate_id),
                tolerance="待核", fit="避空", purpose="回针头沉孔",
                standard=str(pin.get("standard") or ""), counts={"counterbores": 1}, source="returnPins")
    for screw in plan.get("screws", []):
        thread_dia = screw.get("threadDiaMm", 0.0)
        for plate_id in screw.get("clearancePlateIds", []):
            add(plate_id, "through", screw.get("xMm", 0.0), screw.get("yMm", 0.0), thread_dia + HOLE_CLEARANCE_MM,
                thickness_of(plate_id), tolerance="待核", fit="避空", purpose="螺钉过孔",
                standard=str(screw.get("standard") or ""),
                counts={"holes": 1, "screwHoles": 1}, source="screws")
        add(screw.get("fromPlateId", ""), "counterbore", screw.get("xMm", 0.0), screw.get("yMm", 0.0),
            screw["headDiaMm"] + HOLE_CLEARANCE_MM, screw.get("headDepthMm") or thickness_of(screw.get("fromPlateId", "")),
            tolerance="待核", fit="避空", purpose="螺钉沉孔",
            standard=str(screw.get("standard") or ""), counts={"counterbores": 1}, source="screws")
        to_plate_id = screw.get("toPlateId", "")
        add(to_plate_id, "thread", screw.get("xMm", 0.0), screw.get("yMm", 0.0), thread_dia,
            screw.get("threadDepthMm") or thickness_of(to_plate_id),
            tolerance="6H", fit="6H/6g", purpose="螺钉螺纹底孔",
            standard=str(screw.get("standard") or ""),
            counts={"holes": 1, "tappedHoles": 1, "screwHoles": 1}, source="screws")
    for pin in plan.get("ejectorPins", []):
        for fit_entry in pin.get("plateIds", []):
            plate_id = fit_entry.get("plateId", "")
            if fit_entry.get("fit") == "head-pocket":
                add(plate_id, "counterbore", pin.get("xMm", 0.0), pin.get("yMm", 0.0), pin["headDiaMm"] + HOLE_CLEARANCE_MM,
                    pin["headThicknessMm"], tolerance="待核", fit="避空",
                    purpose="顶针头沉孔", standard=str(pin.get("standard") or ""),
                    counts={"holes": 1, "counterbores": 1}, source="ejectorPins")
            else:
                add(plate_id, "ejector", pin.get("xMm", 0.0), pin.get("yMm", 0.0), pin["diaMm"] + HOLE_CLEARANCE_MM,
                    fit_entry.get("depthMm") or thickness_of(plate_id), tolerance="待核", fit="避空",
                    purpose="顶针过孔", standard=str(pin.get("standard") or ""),
                    counts={"holes": 1}, source="ejectorPins")
    for hole in plan.get("koHoles", []):
        plate_id = hole.get("plateId", "")
        add(plate_id, "through", hole.get("xMm", 0.0), hole.get("yMm", 0.0), hole.get("diaMm"),
            thickness_of(plate_id), tolerance="H11", fit="KO 顶出孔", purpose="注塑机顶杆孔",
            standard="厂标（参考）", counts={"holes": 1, "koHoles": 1}, source="koHoles")
    for bolt in plan.get("eyeBolts", []):
        plate_id = bolt.get("plateId", "")
        add(plate_id, "thread", bolt.get("xMm", 0.0), bolt.get("yMm", 0.0), bolt.get("threadDiaMm") or bolt.get("diaMm"),
            thickness_of(plate_id), tolerance="6H", fit="吊环螺纹", purpose="吊环螺钉孔",
            standard=str(bolt.get("standard") or ""), counts={"holes": 1, "tappedHoles": 1}, source="eyeBolts")
    for pillar in plan.get("supportPillars", []):
        for plate_id in pillar.get("throughPlateIds", []):
            add(plate_id, "through", pillar.get("xMm", 0.0), pillar.get("yMm", 0.0), pillar["diaMm"] + HOLE_CLEARANCE_MM,
                thickness_of(plate_id), tolerance="待核", fit="避空", purpose="支撑柱过孔",
                standard=str(pillar.get("standard") or ""), counts={"holes": 1}, source="supportPillars")
        for plate_id in pillar.get("seatPlateIds", []):
            add(plate_id, "counterbore", pillar.get("xMm", 0.0), pillar.get("yMm", 0.0),
                pillar["seatDiaMm"] + HOLE_CLEARANCE_MM, pillar.get("seatDepthMm"),
                tolerance="待核", fit="避空", purpose="支撑柱座孔",
                standard=str(pillar.get("standard") or ""),
                counts={"counterbores": 1, "supportPillarSeats": 1}, source="supportPillars")
    for pin in plan.get("dowelPins", []):
        for plate_id, tolerance, fit_note, purpose in (
            (pin.get("pressPlateId"), pin.get("tolerance") or "m6", "H7/m6", "销压入孔"),
            (pin.get("clearancePlateId"), "H7", "H7/m6", "销过孔"),
        ):
            if not plate_id:
                continue
            add(plate_id, "dowel", pin.get("xMm", 0.0), pin.get("yMm", 0.0), pin.get("diaMm"),
                thickness_of(plate_id), tolerance=tolerance, fit=fit_note, purpose=purpose,
                standard=str(pin.get("standard") or ""), counts={"holes": 1, "dowelHoles": 1}, source="dowelPins")
    for circuit in plan.get("cooling", {}).get("circuits", []):
        circuit_plates = circuit.get("plateIds") if isinstance(circuit.get("plateIds"), list) else []
        for bore in circuit.get("bores", []):
            target = circuit_plates[0] if circuit_plates else ""
            x1 = finite(bore.get("x1Mm"))
            y1 = finite(bore.get("y1Mm"))
            z1 = finite(bore.get("z1Mm"))
            length = ((finite(bore.get("x2Mm")) - x1) ** 2 + (finite(bore.get("y2Mm")) - y1) ** 2
                      + (finite(bore.get("z2Mm")) - z1) ** 2) ** 0.5
            add(target, "cooling", x1, y1, circuit.get("diaMm"), length, tolerance="H11",
                fit="水路钻孔", purpose="冷却水路钻孔", standard="厂标（参考）",
                source="cooling", z_mm=z1)
        for plug in circuit.get("plugHoles", []):
            add(plug.get("plateId", ""), "thread", plug.get("xMm", 0.0), plug.get("yMm", 0.0),
                plug.get("threadDiaMm"), plug.get("depthMm") or thickness_of(plug.get("plateId", "")),
                tolerance="锥管螺纹", fit="水路堵头", purpose="水路堵头螺纹孔",
                standard="锥管螺纹（参考）", counts={"counterbores": 1, "tappedHoles": 1}, source="cooling")
        for end_key in ("inlet", "outlet"):
            end = circuit.get(end_key)
            if isinstance(end, dict):
                add(end.get("plateId", ""), "thread", end.get("xMm", 0.0), end.get("yMm", 0.0),
                    end.get("threadDiaMm") or circuit.get("diaMm"), end.get("depthMm") or thickness_of(end.get("plateId", "")),
                    tolerance="锥管螺纹", fit="水嘴螺纹", purpose="进/出水嘴螺纹孔",
                    standard="锥管螺纹（参考）", counts={"counterbores": 1, "tappedHoles": 1}, source="cooling")
    bushing = plan.get("sprueBushing") if isinstance(plan.get("sprueBushing"), dict) else None
    if bushing:
        center = bushing.get("center") or {}
        top_z = finite(center.get("zMm")) + finite(bushing.get("lengthMm")) / 2.0
        for plate in plates:
            if finite(plate.get("zBottomMm")) >= -0.01 and finite(plate.get("zTopMm")) <= top_z + 0.01:
                add(plate["id"], "through", finite(center.get("xMm")), finite(center.get("yMm")),
                    bushing["mountDiaMm"], thickness_of(plate["id"]),
                    tolerance="待核", fit=bushing["fit"], purpose="浇口套安装孔",
                    standard=str(bushing.get("standard") or ""), counts={"holes": 1}, source="sprueBushing")
        target = max(plates, key=lambda item: finite(item.get("zTopMm")), default=None)
        if target is not None:
            add(target["id"], "counterbore", finite(center.get("xMm")), finite(center.get("yMm")),
                bushing["flangeSeatDiaMm"], bushing["flangeThicknessMm"],
                tolerance="待核", fit="避空", purpose="浇口套法兰沉孔",
                standard=str(bushing.get("standard") or ""), counts={"counterbores": 1}, source="sprueBushing")
    ring = plan.get("locatingRing") if isinstance(plan.get("locatingRing"), dict) else None
    if ring:
        center = ring.get("center") or {}
        target = max(plates, key=lambda item: finite(item.get("zTopMm")), default=None)
        if target is not None:
            add(target["id"], "counterbore", finite(center.get("xMm")), finite(center.get("yMm")),
                ring["seatDiaMm"], ring["seatDepthMm"],
                tolerance="待核", fit=ring["fit"], purpose="定位圈安装止口",
                standard=str(ring.get("standard") or ""), counts={"counterbores": 1}, source="locatingRing")
    for slider in plan.get("sliders", []):
        slot = slider.get("slot") if isinstance(slider.get("slot"), dict) else {}
        if slot:
            add(slot.get("plateId", ""), "pocket", finite(slider.get("center", {}).get("xMm")),
                finite(slider.get("center", {}).get("yMm")), slot.get("widthMm") or slot.get("body", {}).get("xMm"),
                slot.get("depthMm") or thickness_of(slot.get("plateId", "")), tolerance="H7", fit="滑块槽",
                purpose="滑块运动槽", standard=str(slider.get("standard") or ""),
                counts={"pockets": 1}, source="sliders")
        if isinstance(slider.get("stopBlock"), dict) and slot:
            stop = slider.get("stopBlock")
            add(slot.get("plateId", ""), "pocket", finite(stop.get("center", {}).get("xMm")),
                finite(stop.get("center", {}).get("yMm")), stop.get("xMm"), stop.get("zMm"),
                tolerance="H7", fit="限位块让位", purpose="滑块限位块让位槽",
                standard=str(stop.get("standard") or ""), counts={"pockets": 1}, source="sliders")
        angle_pin = slider.get("anglePin") if isinstance(slider.get("anglePin"), dict) else {}
        for hole in angle_pin.get("holes", []):
            plate_id = hole["plateId"]
            add(plate_id, "guide", hole["top"][0], hole["top"][1], angle_pin["templateHoleDiaMm"],
                hole["lengthMm"], tolerance="待核", fit="斜导柱孔",
                purpose="斜导柱过孔", standard="厂标（参考）", counts={"holes": 1}, source="sliders")
            features[plate_id][-1]["axisMm"] = [hole["top"], hole["bottom"]]
    for lifter in plan.get("lifters", []):
        guide_slot = lifter.get("guideSlot") if isinstance(lifter.get("guideSlot"), dict) else {}
        for plate_id in guide_slot.get("plateIds") if isinstance(guide_slot.get("plateIds"), list) else []:
            support = guide_slot.get("support") or {}
            slot = support if plate_id == support.get("plateId") else guide_slot
            body = slot.get("body") or {}
            center = slot.get("center") or lifter.get("body", {}).get("center", {})
            add(plate_id, "pocket", finite(center.get("xMm")), finite(center.get("yMm")),
                body.get("xMm"), thickness_of(plate_id), tolerance="待核", fit="斜顶导滑槽",
                purpose="斜顶导滑槽", standard="厂标（参考）",
                counts={"pockets": 1}, source="lifters")
            features[plate_id][-1]["sizeMm"] = body
    hot_runner = plan.get("hotRunner") if isinstance(plan.get("hotRunner"), dict) else {}
    cavity_plate = None
    for plate in plates:
        if plate.get("role") == "cavity":
            cavity_plate = plate
            break
    for manifold in hot_runner.get("manifolds", []) if isinstance(hot_runner, dict) else []:
        pocket_plate_id = manifold.get("pocketPlateId", "")
        pocket_size = manifold.get("pocketSize") or manifold["size"]
        add(pocket_plate_id, "pocket", finite(manifold.get("center", {}).get("xMm")),
            finite(manifold.get("center", {}).get("yMm")), pocket_size.get("xMm"),
            pocket_size.get("zMm") or thickness_of(pocket_plate_id), tolerance="待核", fit="热流道分流板开框",
            purpose="热流道分流板安装框", standard="供应商标准", counts={"pockets": 1}, source="hotRunner")
        for nozzle in manifold.get("nozzles", []):
            if cavity_plate is None:
                continue
            add(cavity_plate["id"], "through", nozzle.get("xMm", 0.0), nozzle.get("yMm", 0.0),
                nozzle.get("plateBoreDiaMm") or nozzle.get("diaMm"),
                nozzle["plateDepthMm"],
                tolerance="待核", fit="热喷嘴安装孔", purpose="热喷嘴过孔",
                standard="供应商标准", counts={"holes": 1}, source="hotRunner")
    for bushing in hot_runner.get("sprueBushings", []) if isinstance(hot_runner, dict) else []:
        top_plate = max(plates, key=lambda item: finite(item.get("zTopMm")), default=None)
        if top_plate is not None:
            add(top_plate["id"], "through", finite(bushing.get("center", {}).get("xMm")),
                finite(bushing.get("center", {}).get("yMm")), bushing["mountDiaMm"],
                bushing["mountDepthMm"], tolerance="待核", fit=bushing["fit"], purpose="热浇口套过孔",
                standard=str(bushing.get("standard") or ""), counts={"holes": 1}, source="hotRunner")
    for thermocouple in hot_runner.get("thermocouples", []) if isinstance(hot_runner, dict) else []:
        add(thermocouple.get("plateId", ""), "through", finite(thermocouple.get("xMm")),
            finite(thermocouple.get("yMm")), thermocouple["mountDiaMm"], thermocouple["mountDepthMm"],
            tolerance="待核", fit="热电偶安装孔", purpose="热电偶安装孔",
            standard=str(thermocouple.get("standard") or ""), counts={"holes": 1}, source="hotRunner")
    connector_box = hot_runner.get("connectorBox") if isinstance(hot_runner, dict) else None
    if isinstance(connector_box, dict):
        for hole in connector_box.get("mountHoles", []):
            plate_id = connector_box.get("plateId", "")
            add(plate_id, "thread", finite(hole.get("xMm")), finite(hole.get("yMm")), hole["tapDrillDiaMm"],
                hole.get("depthMm") or thickness_of(plate_id), tolerance="待核", fit="接线盒 M6×1 底孔",
                purpose="热流道接线盒安装孔", standard=str(connector_box.get("standard") or "供应商标准"),
                counts={"holes": 1, "tappedHoles": 1}, source="hotRunner")
    for spring in plan.get("springs", []):
        plate_id = spring.get("plateId", "")
        add(plate_id, "spring", spring.get("xMm", 0.0), spring.get("yMm", 0.0), spring.get("outerDiaMm"),
            spring.get("freeLengthMm") - spring.get("compressedLengthMm"), tolerance="H8",
            fit="弹簧安装孔", purpose="复位弹簧安装孔", standard=str(spring.get("standard") or ""),
            source="springs")
    return features


def feature_totals(features):
    """
    按 counts 口径汇总 features，用于和 plate_feature_counts 对账
    """
    totals = {"holes": 0, "counterbores": 0, "pockets": 0, "tappedHoles": 0, "guidePinSeats": 0,
              "bushings": 0, "returnPinHoles": 0, "koHoles": 0, "supportPillarSeats": 0,
              "dowelHoles": 0, "screwHoles": 0}
    by_kind = {}
    for plate_features in features.values():
        for feature in plate_features:
            by_kind[feature.get("kind") or "through"] = by_kind.get(feature.get("kind") or "through", 0) + 1
            for key, amount in (feature.get("counts") or {}).items():
                if key in totals:
                    totals[key] += int(amount)
    return totals, by_kind


def attach_detail_features(plan, warnings):
    """
    把 features[] 写回每块板，并生成 detailFeatureSummary；与现有计数对账，不一致只 warning 不中断
    """
    features = plate_machining_features(plan)
    counts = plate_feature_counts(plan)
    mismatches = []
    for plate_id, plate in {plate["id"]: plate for plate in plan.get("layout", {}).get("plates", [])}.items():
        plate_features = features.get(plate_id, [])
        derived = {"holes": 0, "counterbores": 0, "pockets": 0, "tappedHoles": 0, "guidePinSeats": 0,
                   "bushings": 0, "returnPinHoles": 0, "koHoles": 0, "supportPillarSeats": 0,
                   "dowelHoles": 0, "screwHoles": 0}
        for feature in plate_features:
            for key, amount in (feature.get("counts") or {}).items():
                if key in derived:
                    derived[key] += int(amount)
        expected = counts.get(plate_id, {})
        for key in ("holes", "counterbores", "pockets"):
            if int(derived.get(key, 0)) != int(expected.get(key, 0)):
                mismatches.append(plate_id + "." + key + " features=" + str(derived.get(key, 0))
                                  + " counts=" + str(expected.get(key, 0)))
        plate["features"] = plate_features
    totals, by_kind = feature_totals(features)
    summary = {
        "schema": "planb-mold/detail-features/v1",
        "plateCount": len(features),
        "featureCount": sum(len(items) for items in features.values()),
        "byKind": by_kind,
        "totals": totals,
        "plateCounts": {plate_id: len(items) for plate_id, items in features.items()},
        "countsMatch": len(mismatches) == 0,
        "mismatches": mismatches[:8],
        "note": "features 来自加工计划孔系/镶件/水路/机构参数推导，坐标为模板局部中心坐标；公差带为规则参考值，需模具厂复核",
    }
    if mismatches:
        warnings.append("加工特征与孔、沉头、沉台计数不一致：" + "；".join(mismatches[:4]))
    plan["detailFeatureSummary"] = summary
    return summary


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
    count += len(plan.get("supportPillars", []))
    count += len(plan.get("dowelPins", []))
    for circuit in plan.get("cooling", {}).get("circuits", []):
        count += len(circuit.get("plugHoles", []))
    if plan.get("locatingRing"):
        count += 1
    if plan.get("sprueBushing"):
        count += 1
    for slider in plan.get("sliders", []):
        # 滑块体 + 斜导柱 + 2 耐磨板 + 滑座 + 限位块 + 镶件 + 固定螺钉
        count += 2 + len(slider.get("wearPlates", []))
        for key in ("seat", "stopBlock", "insert"):
            if slider.get(key):
                count += 1
        count += len(slider.get("screws", []))
    for lifter in plan.get("lifters", []):
        # 斜顶杆（含头）+ 耐磨板；导滑槽在模板上切除，不单独计零件
        count += 1
        if lifter.get("wearPlate"):
            count += 1
    hot_runner = plan.get("hotRunner") if isinstance(plan.get("hotRunner"), dict) else {}
    for manifold in hot_runner.get("manifolds", []) if isinstance(hot_runner, dict) else []:
        count += 1 + len(manifold.get("nozzles", [])) + len(manifold.get("valvePins", []))
    count += len(hot_runner.get("sprueBushings", [])) if isinstance(hot_runner, dict) else 0
    count += len(hot_runner.get("thermocouples", [])) if isinstance(hot_runner, dict) else 0
    if isinstance(hot_runner, dict) and hot_runner.get("connectorBox"):
        count += 1
    cooling = plan.get("cooling") if isinstance(plan.get("cooling"), dict) else {}
    for circuit in cooling.get("circuits", []) if isinstance(cooling, dict) else []:
        count += len(circuit.get("baffles", []))
        count += len(circuit.get("bubblers", []))
    if isinstance(cooling, dict) and cooling.get("junctionBlock"):
        count += 1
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
        "supportPillars": len(plan.get("supportPillars", [])),
        "dowelPins": len(plan.get("dowelPins", [])),
        "sliders": len(plan.get("sliders", [])),
        "lifters": len(plan.get("lifters", [])),
        "baffles": sum(len(circuit.get("baffles", [])) for circuit in plan.get("cooling", {}).get("circuits", [])),
        "bubblers": sum(len(circuit.get("bubblers", [])) for circuit in plan.get("cooling", {}).get("circuits", [])),
        "thermocouples": len((plan.get("hotRunner") or {}).get("thermocouples", [])),
        "standardParts": (len(plan.get("guidePins", [])) + len(plan.get("guideBushings", []))
                          + len(plan.get("returnPins", [])) + len(plan.get("ejectorPins", []))
                          + len(plan.get("screws", [])) + len(plan.get("springs", []))
                          + len(plan.get("eyeBolts", [])) + len(plan.get("waterFittings", []))
                          + len(plan.get("supportPillars", [])) + len(plan.get("dowelPins", []))
                          + (1 if plan.get("locatingRing") else 0)
                          + (1 if plan.get("sprueBushing") else 0)),
        "parts": component_count(plan, design),
    }


def build_mold_base_summary(design, layout):
    """
    模架/数据来源摘要：装配报告与结构校核共用，dataQuality 只写 reference
    """
    mold_base = design.get("moldBase") if isinstance(design.get("moldBase"), dict) else {}
    library = mold_base.get("library") if isinstance(mold_base.get("library"), dict) else {}
    return {
        "brand": text_of(mold_base.get("brand"), text_of(library.get("brand"), "")),
        "series": text_of(mold_base.get("seriesName"), text_of(library.get("series"), "")),
        "code": text_of(mold_base.get("code"), text_of(library.get("code"), "")),
        "widthMm": layout["widthMm"],
        "lengthMm": layout["lengthMm"],
        "heightMm": layout["heightMm"],
        "standard": text_of(mold_base.get("standard"), ""),
        "source": text_of(library.get("source"), text_of(mold_base.get("source"), STANDARD_REFERENCE_NOTE)),
        "dataQuality": text_of(library.get("dataQuality"), text_of(mold_base.get("dataQuality"), "reference")),
        "library": {
            "brand": text_of(library.get("brand"), ""),
            "series": text_of(library.get("series"), ""),
            "code": text_of(library.get("code"), ""),
            "source": text_of(library.get("source"), text_of(mold_base.get("source"), STANDARD_REFERENCE_NOTE)),
            "dataQuality": text_of(library.get("dataQuality"), text_of(mold_base.get("dataQuality"), "reference")),
        },
    }


def build_product_summary(design):
    """
    产品分型高度摘要：装配侧用它把浇口套/主流道截止到产品顶面，避免切穿产品
    """
    product = design.get("product") if isinstance(design.get("product"), dict) else {}
    cavity = design.get("cavity") if isinstance(design.get("cavity"), dict) else {}
    scale = clamp(finite(cavity.get("scaleFactor"), 1.0), 0.5, 1.5)
    height = max(0.0, finite(product.get("heightMm"), 0.0))
    parting = finite(product.get("partingPositionMm"), height / 2.0)
    # 设计阶段已经补偿收缩，只有原始产品实体需要再作比例变换。
    return {
        "widthMm": round_n(finite(product.get("widthMm"), 0.0), 2),
        "lengthMm": round_n(finite(product.get("lengthMm"), 0.0), 2),
        "heightMm": round_n(height, 2),
        "partingPositionMm": round_n(parting, 2),
        "scaleFactor": round_n(scale, 6),
        "upperHeightMm": round_n(max(0.0, height - parting), 2),
        "lowerHeightMm": round_n(max(0.0, parting), 2),
    }


def build_validation_inputs(plan, layout):
    """
    结构校核输入：板叠/啮合长度/顶出行程/弹簧压缩量/BOM 数量，供 assembly-check 与审图核对

    这里只做几何量汇总，判定逻辑在 host/assembly-check.js；缺失字段写 null，不编造
    """
    plates = layout.get("plates", [])
    plate_stack = [{
        "id": plate["id"],
        "role": plate["role"],
        "thicknessMm": round_n(plate["thicknessMm"], 2),
    } for plate in plates]
    stack_sum = round_n(sum(plate["thicknessMm"] for plate in plates if not plate.get("nestedIn")), 2)
    plate_by_id = {plate["id"]: plate for plate in plates}
    guide_pins = []
    for pin in plan.get("guidePins", []):
        dia = finite(pin.get("diaMm"), 0.0)
        shaft = finite(pin.get("shaftLengthMm"), 0.0)
        guide_pins.append({
            "id": pin.get("id"),
            "diaMm": round_n(dia, 2),
            "shaftLengthMm": round_n(shaft, 2),
            "engagementRatio": round_n(shaft / dia, 2) if dia > 0 else None,
        })
    bushings = []
    for bushing in plan.get("guideBushings", []):
        plate = plate_by_id.get(bushing.get("plateId"))
        thickness = finite((plate or {}).get("thicknessMm"), 0.0)
        length = finite(bushing.get("lengthMm"), 0.0)
        bushings.append({
            "id": bushing.get("id"),
            "lengthMm": round_n(length, 2),
            "plateThicknessMm": round_n(thickness, 2),
            "pressRatio": round_n(length / thickness, 2) if thickness > 0 else None,
            "fit": text_of(bushing.get("pressFit"), ""),
        })
    screws = []
    for screw in plan.get("screws", []):
        dia = finite(screw.get("threadDiaMm"), 0.0)
        depth = finite(screw.get("threadDepthMm"), 0.0)
        screws.append({
            "id": screw.get("id"),
            "threadDiaMm": round_n(dia, 2),
            "threadDepthMm": round_n(depth, 2),
            "engagementRatio": round_n(depth / dia, 2) if dia > 0 else None,
        })
    springs = []
    for spring in plan.get("springs", []):
        free = finite(spring.get("freeLengthMm"), 0.0)
        compressed = finite(spring.get("compressedLengthMm"), 0.0)
        springs.append({
            "id": spring.get("id"),
            "freeLengthMm": round_n(free, 2),
            "compressedLengthMm": round_n(compressed, 2),
            "compressionRatio": round_n(compressed / free, 3) if free > 0 else None,
            "rateNPerMm": round_n(spring.get("rateNPerMm"), 2),
        })
    support_plate = find_plate(layout, role="support")
    ejector_plate = find_plate(layout, contains="ejector-plate")
    stroke = None
    if support_plate is not None and ejector_plate is not None:
        stroke = round_n(support_plate["zBottomMm"] - ejector_plate["zTopMm"], 2)
    return {
        "plateStack": plate_stack,
        "plateStackSumMm": stack_sum,
        "moldHeightMm": round_n(layout.get("heightMm"), 2),
        "guidePinEngagement": guide_pins,
        "guideBushingPress": bushings,
        "screwEngagement": screws,
        "springCompression": springs,
        "ejectionStrokeMm": stroke,
        "bomQuantities": {
            "guidePins": len(plan.get("guidePins", [])),
            "guideBushings": len(plan.get("guideBushings", [])),
            "returnPins": len(plan.get("returnPins", [])),
            "ejectorPins": len(plan.get("ejectorPins", [])),
            "screws": len(plan.get("screws", [])),
            "springs": len(plan.get("springs", [])),
            "supportPillars": len(plan.get("supportPillars", [])),
            "dowelPins": len(plan.get("dowelPins", [])),
            "eyeBolts": len(plan.get("eyeBolts", [])),
            "waterFittings": len(plan.get("waterFittings", [])),
            "locatingRing": 1 if plan.get("locatingRing") else 0,
            "sprueBushing": 1 if plan.get("sprueBushing") else 0,
        },
    }


def build_mechanism_inputs(plan):
    """
    机构校核输入：数量/行程/角度/最小间隙汇总，供 host/mechanism-check.js 与报告直接读取
    """
    sliders = plan.get("sliders") if isinstance(plan.get("sliders"), list) else []
    lifters = plan.get("lifters") if isinstance(plan.get("lifters"), list) else []
    hot_runner = plan.get("hotRunner") if isinstance(plan.get("hotRunner"), dict) else {}
    cooling = plan.get("cooling") if isinstance(plan.get("cooling"), dict) else {}
    circuits = cooling.get("circuits") if isinstance(cooling.get("circuits"), list) else []
    baffles = []
    bubblers = []
    for circuit in circuits:
        if not isinstance(circuit, dict):
            continue
        for item in circuit.get("baffles") if isinstance(circuit.get("baffles"), list) else []:
            baffles.append(item)
        for item in circuit.get("bubblers") if isinstance(circuit.get("bubblers"), list) else []:
            bubblers.append(item)
    strokes = [finite(item.get("strokeMm"), 0.0) for item in sliders + lifters]
    clearances = [finite((item.get("motion") or {}).get("minClearanceMm"), 999.0) for item in sliders + lifters]
    hot_clearances = hot_runner.get("clearances") if isinstance(hot_runner.get("clearances"), dict) else {}
    return {
        "sliderCount": len(sliders),
        "lifterCount": len(lifters),
        "hotRunner": {
            "enabled": bool(hot_runner.get("enabled")),
            "drops": int(finite(hot_runner.get("drops"), 0)),
            "nozzleCount": int(finite(hot_runner.get("nozzleCount"), 0)),
            "thermocoupleCount": len(hot_runner.get("thermocouples") or []),
            "connectorBox": bool(hot_runner.get("connectorBox")),
            "clearances": hot_clearances,
        },
        "circuitCount": len(circuits),
        "baffleCount": len(baffles),
        "bubblerCount": len(bubblers),
        "strokes": {
            "sliders": [{"id": item.get("id"), "strokeMm": round_n(finite(item.get("strokeMm"), 0.0), 2),
                         "angleDeg": round_n(finite(item.get("angleDeg"), 0.0), 2)} for item in sliders],
            "lifters": [{"id": item.get("id"), "strokeMm": round_n(finite(item.get("strokeMm"), 0.0), 2),
                         "angleDeg": round_n(finite(item.get("angleDeg"), 0.0), 2)} for item in lifters],
            "ejectionStrokeMm": (plan.get("validationInputs") or {}).get("ejectionStrokeMm"),
        },
        "minClearanceMm": round_n(min(clearances) if clearances else 0.0, 3),
        "hotRunnerClearanceMm": round_n(finite(hot_clearances.get("nozzleToInsertMm"), 0.0), 3),
        "coolingClearanceMm": round_n(finite(cooling.get("clearanceToInsertsMm"), 0.0), 3),
        "note": "机构输入为规则化几何汇总；运动间隙按非导向障碍估计，不等同运动学/碰撞仿真",
    }


def nest_ejector_plates(layout, spacer, screws, pins, supports, springs):
    """
    复核推板全外形和螺钉扫掠区。整块框式方铁跨过推板直抵底板，前端开口供装拆
    """
    moving = [plate for plate in layout["plates"] if plate["role"] == "ejector"]
    if len(moving) != 2:
        raise PlanError("顶出板组不完整，请检查推板、固定板和方铁")
    bolts = [bolt for bolt in screws if bolt["fromPlateId"] == moving[0]["id"] and
             bolt["toPlateId"] == moving[1]["id"]]
    clearance = 2.0
    window = spacer["windowMm"]
    for axis, dimension, ratio in (("xMm", "widthMm", 0.12), ("yMm", "lengthMm", 0.04)):
        extent = spacer[dimension]
        half = max(window[axis] / 2 + 5, extent / 2 - max(12, round(extent * ratio)))
        if extent / 2 - half < 8:
            raise PlanError("推板让位后方铁壁厚不足，请加大模架或重新排位")
        window[axis] = round_n(half * 2, 3)
        for plate in moving:
            plate[dimension] = round_n((half - clearance) * 2, 3)
            plate["nestedIn"] = spacer["id"]
        for bolt in bolts:
            limit = half - clearance - bolt["headDiaMm"] / 2 - 5
            if limit <= 0:
                raise PlanError("推板无法容纳连接螺钉，请调整顶出机构尺寸")
            bolt[axis] = round_n(clamp(bolt[axis], -limit, limit), 2)
    for i, bolt in enumerate(bolts):
        for pin in pins + supports + springs + bolts[:i]:
            radius = max(pin.get(field, 0) for field in ("diaMm", "outerDiaMm", "headDiaMm")) / 2
            if math.hypot(pin["xMm"] - bolt["xMm"], pin["yMm"] - bolt["yMm"]) < bolt["headDiaMm"] / 2 + radius + 1:
                raise PlanError("推板螺钉与顶出件投影冲突，请移孔或增大模架")
    spacer["zBottomMm"] = min(plate["zBottomMm"] for plate in moving)
    spacer["thicknessMm"] = round_n(spacer["zTopMm"] - spacer["zBottomMm"], 3)
    spacer["name"] = "开口式方铁"
    spacer["frontOpeningMm"] = round_n((spacer["lengthMm"] - window["yMm"]) / 2, 3)
    spacer["sideClearanceMm"] = clearance


def build_plan(design, options=None):
    if not isinstance(design, dict) or not design:
        raise PlanError("缺少模具设计方案，无法生成加工计划")
    options = options if isinstance(options, dict) else {}
    warnings = []
    layout = build_layout(design, warnings)
    inserts, _integral = build_inserts(design, layout, warnings)
    water_config = build_water_config(design, warnings)
    locating_ring = build_locating_ring(design, layout, warnings)
    sprue = build_sprue(design, layout, warnings)
    sprue_bushing = build_sprue_bushing(design, layout, sprue, warnings)
    if sprue_bushing:
        big_dia = first_data_number(sprue_bushing, ("bigDiaMm",))
        small_dia = first_data_number(sprue_bushing, ("smallDiaMm",))
        if big_dia and small_dia and big_dia > small_dia:
            # 浇口套锥孔与模板主流道锥孔用同一组公称直径，避免装配互相咬入
            sprue["bigRadiusMm"] = round_n(big_dia / 2.0, 2)
            sprue["smallRadiusMm"] = round_n(small_dia / 2.0, 2)
    if locating_ring is not None:
        sprue["seatDiaMm"] = round_n(locating_ring["outerDiaMm"], 2)
    guide_pins, _guide_positions = build_guide_pins(design, layout, warnings)
    guide_bushings = build_guide_bushings(design, layout, guide_pins, warnings)
    guide_dia = finite(guide_pins[0].get("diaMm"), 20.0) if guide_pins else 20.0
    return_pins = build_return_pins(design, layout, guide_dia, warnings)
    product = design.get("product") or {}
    # 投影边界内的回针将穿透零件，先沿短边移出，再由实体干涉检查复核。
    for pin in return_pins:
        half_x = finite(product.get("widthMm")) / 2
        half_y = finite(product.get("lengthMm")) / 2
        radius = pin["diaMm"] / 2
        for instance in cavity_instances(design):
            dx = pin["xMm"] - instance["cxMm"]
            dy = pin["yMm"] - instance["cyMm"]
            if math.hypot(max(0, abs(dx) - half_x), max(0, abs(dy) - half_y)) < radius + 2:
                x = instance["cxMm"] + math.copysign(half_x + radius + 4, dx)
                if abs(x) + pin["headDiaMm"] / 2 < layout["widthMm"] / 2 - 5:
                    pin["xMm"] = round_n(x, 2)
                    warnings.append(pin["id"] + " 回针避开产品投影，按加工计划坐标配钻")
    screws = build_screws(design, layout, inserts, warnings)
    ko_holes = build_ko_holes(design, layout, warnings)
    # 支撑柱先算出来参与顶针避让，避免顶针被平移到支撑柱孔内
    support_pillars = build_support_pillars(design, layout, warnings)
    ejector_pins = build_ejector_pins(design, layout, warnings, return_pins=return_pins,
                                      guide_pins=guide_pins, ko_holes=ko_holes, screws=screws,
                                      support_pillars=support_pillars)
    springs = build_springs(design, layout, return_pins, warnings)
    spacer = find_plate(layout, role="spacer")
    if spacer and springs:
        window = {}
        for axis, dimension in [("xMm", "widthMm"), ("yMm", "lengthMm")]:
            half = max(abs(s[axis]) + s["outerDiaMm"] / 2 + 3 for s in springs)
            # 支撑柱贯穿顶出空间，若只按顶针和弹簧开窗，柱孔会在窗沿形成半孔。
            half = max([half] + [abs(pin[axis]) + pin["diaMm"] / 2 + 3 for pin in ejector_pins + support_pillars])
            if half > spacer[dimension] / 2 - 8:
                raise PlanError("方铁开窗后边缘余量不足，请增大模架或调整弹簧布置")
            window[axis] = round_n(2 * half, 2)
        spacer["windowMm"] = window
        if (design.get("parting") or {}).get("profiled"):
            nest_ejector_plates(layout, spacer, screws, ejector_pins + return_pins, support_pillars, springs)
            warnings.append("推板与固定板置入开口式方铁，侧隙 2 mm。按非标结构复核承压、导向及紧固。")
        # 窗内已无材料。保留装配间隙检查，避免在清单、制图和切削中重复开孔。
        for part in return_pins + ejector_pins + support_pillars:
            radius = (part["diaMm"] + HOLE_CLEARANCE_MM) / 2
            if any(abs(part[k]) + radius > half_size / 2 for k, half_size in window.items()):
                continue
            key = "throughPlateIds" if "throughPlateIds" in part else "plateIds"
            refs = part[key]
            part[key] = [ref for ref in refs
                         if (ref.get("plateId") if isinstance(ref, dict) else ref) != spacer["id"]]
            if len(part[key]) < len(refs):
                part["windowPlateId"] = spacer["id"]
    gating = build_gating(design, layout, warnings)
    mechanism_context = {
        "returnPins": return_pins,
        "guidePins": guide_pins,
        "screws": screws,
        "ejectorPins": ejector_pins,
        "springs": springs,
        "locatingRing": locating_ring or {},
    }
    sliders = build_sliders(design, layout, inserts, mechanism_context, warnings)
    lifters = build_lifters(design, layout, inserts, mechanism_context, warnings)
    eye_bolts = build_eye_bolts(design, layout, warnings)
    # 滑块会调整面板螺钉位置，流道和冷却孔必须按最终孔位避让。
    if locating_ring:
        locating_ring["seatDepthMm"] = sprue["seatDepthMm"]
    hot_runner = build_hot_runner(design, layout, inserts, warnings, locating_ring=locating_ring,
                                  fixtures={"screws": screws, "sliders": sliders,
                                            "guidePins": guide_pins, "eyeBolts": eye_bolts})
    if hot_runner.get("enabled"):
        sprue_bushing = None
        warnings.append("热流道方案：不生成冷流道浇口套，改由分流板 + 热喷嘴 + 热浇口套进胶")
    dowel_pins = build_dowel_pins(design, layout, guide_pins, screws, warnings)
    cooling = build_cooling(design, layout, inserts, guide_pins, guide_bushings, return_pins,
                            ejector_pins, screws, sprue_bushing, warnings, dowel_pins=dowel_pins, lifters=lifters)
    cooling = attach_cooling_threads(cooling, water_config)
    water_fittings = assign_water_parts(cooling, design, water_config, warnings)
    if options.get("skipCooling") is True:
        cooling = {"circuits": []}
        water_fittings = []
        warnings.append("调用方要求跳过冷却水路，加工计划不含水路钻孔")
    plan = {
        "schema": SCHEMA,
        "coordinate": {"origin": "mold-center-parting-plane", "zUp": True, "units": "mm"},
        "layout": layout,
        "moldBase": build_mold_base_summary(design, layout),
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
        "lifters": lifters,
        "springs": springs,
        "locatingRing": locating_ring,
        "sprueBushing": sprue_bushing,
        "eyeBolts": eye_bolts,
        "waterFittings": water_fittings,
        "supportPillars": support_pillars,
        "dowelPins": dowel_pins,
        "water": water_config,
        "standardSource": {
            "note": STANDARD_REFERENCE_NOTE,
            "dataQuality": "reference",
            "bomRows": len(standard_part_rows(design)),
        },
        "validationInputs": {},
        "stats": {},
        "warnings": warnings,
    }
    plan["product"] = build_product_summary(design)
    # 避空量描述模型几何，不能作为客户指定的孔轴配合公差。
    if locating_ring:
        locating_ring.update({
            "fit": "止口配合待核",
            "seatDepthMm": sprue["seatDepthMm"],
            "seatDiaMm": round_n(locating_ring["outerDiaMm"] + HOLE_CLEARANCE_MM, 3),
        })
    if sprue_bushing:
        top = sprue["topZmm"]
        bottom = max(top - sprue_bushing["lengthMm"], plan["product"]["upperHeightMm"] + 0.05)
        if gating.get("type") == "direct":
            gate = design["gating"]["gate"]
            bottom = gate_height = finite(gate.get("heightMm", design["product"]["heightMm"])) + finite(gate.get("extensionMm"), 0)
            if gate.get("extensionMm"):
                gating["extension"] = {"topZmm": gate_height, "bottomZmm": gate["heightMm"],
                                       "topRadiusMm": gate["bushingOutletMm"] / 2, "bottomRadiusMm": gate["widthMm"] / 2}
            if top - gate_height > sprue_bushing["lengthMm"] + 0.001:
                raise PlanError("直浇口套毛坯长度不足，请核对喷嘴到制品外底面的距离")
            sprue["smallRadiusMm"] = gate["inletMm"] / 2
            sprue["bigRadiusMm"] = gate.get("bushingOutletMm", gate["widthMm"]) / 2
        length = round_n(top - bottom, 6)
        if length < 10 or sprue["bigRadiusMm"] >= sprue_bushing["outerDiaMm"] / 2.0 - 0.8:
            raise PlanError("浇口套可用长度或内锥壁厚不足，请复核喷嘴、分型高度与供应商规格")
        sprue_bushing.update({
            "fit": "安装配合待核",
            "lengthMm": length,
            "mountDiaMm": round_n(sprue_bushing["outerDiaMm"] + HOLE_CLEARANCE_MM, 3),
            "flangeSeatDiaMm": round_n(sprue_bushing["flangeDiaMm"] + HOLE_CLEARANCE_MM, 3),
            "flangeThicknessMm": min(sprue_bushing["flangeThicknessMm"], round_n(0.6 * length, 3)),
            "smallDiaMm": 2 * sprue["smallRadiusMm"], "bigDiaMm": 2 * sprue["bigRadiusMm"],
            "boreMm": 2 * sprue["bigRadiusMm"],
        })
        sprue_bushing["center"]["zMm"] = round_n(top - length / 2, 4)
        gating["sprueBore"] = {
            "topRadiusMm": sprue["smallRadiusMm"], "bottomRadiusMm": sprue["bigRadiusMm"],
            "topZmm": top, "bottomZmm": round_n(bottom, 3),
        }
    plan["validationInputs"] = build_validation_inputs(plan, layout)
    plan["mechanismInputs"] = build_mechanism_inputs(plan)
    plan["detailFeatureSummary"] = attach_detail_features(plan, warnings)
    plan["guideFits"] = []
    if engineering_fits:
        engineering_fits.plate_limits(layout["plates"])
        for pin, bush in zip(guide_pins, guide_bushings):
            fit = engineering_fits.guide_fit(pin, bush, pin["diaMm"], bush["outerDiaMm"],
                                              pin["fit"], bush["pressFit"])
            fit["pinId"], fit["bushingId"] = pin["id"], bush["id"]
            if abs(bush["boreDiaMm"] - pin["diaMm"]) > 1e-6:
                fit["catalogBoreMm"] = bush["boreDiaMm"]
                fit["needsReview"] = True
                warnings.append(bush["id"] + " 目录孔径与导柱基本尺寸不一致，需复核目录与导向配合")
            plan["guideFits"].append(fit)
    else:
        warnings.append("缺少配合偏差表，导向极限尺寸未校核")
    plan["stats"] = build_stats(plan, design)
    plan["stats"]["features"] = plan["detailFeatureSummary"]["featureCount"]
    return plan


def looks_like_design(payload):
    return isinstance(payload, dict) and ("moldBase" in payload or "cavity" in payload or "product" in payload)


def run_plan(request):
    if not isinstance(request, dict):
        return {"ok": False, "plan": None, "warnings": [], "error": "请求内容异常，请重试"}
    design = request.get("design") if isinstance(request.get("design"), dict) else None
    if design is None and looks_like_design(request):
        design = request
    if design is None:
        return {"ok": False, "plan": None, "warnings": [], "error": "请求里没有可用的模具设计方案"}
    options = request.get("options") if isinstance(request.get("options"), dict) else {}
    try:
        plan = build_plan(design, options)
    except PlanError as exc:
        return {"ok": False, "plan": None, "warnings": [], "error": "加工计划生成失败，请检查设计方案与产品模型"}
    except Exception as exc:
        return {"ok": False, "plan": None, "warnings": [], "error": "加工计划生成失败，请检查设计方案与产品模型"}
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
