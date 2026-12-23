"""
五金模具标准件几何库：按 GB/T 公开参数表生成可装配的真实标准件实体

设计口径：全部零件轴向 +Z、坐标原点在零件最低点；长度单位 mm，质量单位 g。
几何为参数化近似实体：螺纹按光杆简化、弹簧按等螺距螺旋线扫掠、油槽与倒角按公称尺寸，
用于装配干涉检查、图纸与报价参考，不替代供应商标准件实物。

返回 dict 键：shape / partNumber / name / spec / material / standard / category / massG，
另附 volumeMm3、bboxMm、faceCount、solidCount、valid 供装配与图纸使用。

公开接口：
- list_standard_categories() / list_standard_specs(category)
- resolve_standard_spec(category, spec=None)
- build_standard_part(category, spec=None) -> dict
- guide_post / guide_bushing / socket_screw / dowel_pin / die_spring /
  stripper_bolt / limit_block / stock_guide / pilot_pin / lifter
- shape_metrics / move_shape / export_step

命令行：python3 hmold_standard_parts.py --self-test [--step-dir DIR]
       python3 hmold_standard_parts.py --input request.json --output result.json
"""

import argparse
import json
import re
import sys
from pathlib import Path

STANDARD_SCHEMA = "planb-hardware-mold/standard-parts/v1"
TABLE_SCHEMA = "planb-hardware-mold/standard-table/v1"
CATEGORY_ORDER = [
    "guide-post",
    "guide-bushing",
    "socket-screw",
    "dowel-pin",
    "die-spring",
    "stripper-bolt",
    "limit-block",
    "stock-guide",
    "pilot-pin",
    "lifter",
]
CATEGORY_NAMES = {
    "guide-post": "台阶导柱",
    "guide-bushing": "法兰导套",
    "socket-screw": "内六角圆柱头螺钉",
    "dowel-pin": "圆柱销",
    "die-spring": "圆柱螺旋压缩弹簧",
    "stripper-bolt": "卸料螺钉",
    "limit-block": "限位块",
    "stock-guide": "挡料块",
    "pilot-pin": "导正销",
    "lifter": "斜楔顶升块",
}
MASS_RANGES_G = {
    "guide-post": (60.0, 6000.0),
    "guide-bushing": (30.0, 3000.0),
    "socket-screw": (0.3, 800.0),
    "dowel-pin": (0.2, 600.0),
    "die-spring": (2.0, 3000.0),
    "stripper-bolt": (2.0, 600.0),
    "limit-block": (20.0, 1500.0),
    "stock-guide": (30.0, 2500.0),
    "pilot-pin": (2.0, 600.0),
    "lifter": (20.0, 1500.0),
}
DEFAULT_SPECS = {
    "guide-post": {"guideDiaMm": 25, "lengthMm": 180},
    "guide-bushing": {"boreMm": 25, "lengthMm": 100},
    "socket-screw": {"size": "M8", "lengthMm": 40},
    "dowel-pin": {"dMm": 8, "lengthMm": 40},
    "die-spring": {"designation": "DS-25-60-M"},
    "stripper-bolt": {"size": "M8", "lengthMm": 70},
    "limit-block": {"designation": "LB-40"},
    "stock-guide": {"designation": "SG-100"},
    "pilot-pin": {"designation": "PP-10"},
    "lifter": {"designation": "LF-50"},
}
CADQUERY_MODULE = None
TABLE_CACHE = {}


class StandardPartError(RuntimeError):
    """
    标准件参数或几何构建失败
    """


def cadquery_module():
    global CADQUERY_MODULE
    if CADQUERY_MODULE is None:
        try:
            import cadquery as cq
        except Exception as error:
            raise StandardPartError("缺少 cadquery/OCP 依赖，无法生成标准件实体：" + str(error))
        CADQUERY_MODULE = cq
    return CADQUERY_MODULE


def plugin_root():
    return Path(__file__).resolve().parents[2]


def standards_dir():
    return plugin_root() / "data" / "standards"


def round_number(value, digits=3):
    return round(float(value), digits)


def nearest_value(values, target):
    numbers = [float(item) for item in values]
    if not numbers:
        return float(target)
    return min(numbers, key=lambda item: abs(item - float(target)))


def load_json(file_name):
    path = standards_dir() / file_name
    if not path.is_file():
        raise StandardPartError("缺少标准参数表：" + str(path))
    with path.open("r", encoding="utf-8") as handle:
        return json.load(handle)


def load_standard_tables():
    if TABLE_CACHE:
        return TABLE_CACHE
    index = load_json("index.json")
    TABLE_CACHE["index"] = index
    for entry in index.get("tables", []):
        file_name = str(entry.get("file") or "")
        table_id = str(entry.get("id") or "")
        if not table_id or not file_name:
            continue
        TABLE_CACHE[table_id] = load_json(file_name)
    return TABLE_CACHE


def standard_table(table_id):
    tables = load_standard_tables()
    if table_id not in tables:
        raise StandardPartError("标准参数表不存在：" + table_id)
    return tables[table_id]


def material_info(material_key):
    index = load_standard_tables().get("index", {})
    materials = index.get("materials") or {}
    entry = materials.get(str(material_key)) or {}
    density = float(entry.get("densityGCm3") or 7.85)
    name = str(entry.get("name") or material_key)
    return {"key": str(material_key), "name": name, "densityGCm3": density}


def parse_spec_text(text_value):
    text_value = str(text_value or "").strip()
    spec = {}
    size = re.search(r"[Mm]\s*(\d+(?:\.\d+)?)", text_value)
    if size:
        spec["size"] = "M" + size.group(1)
        spec["diameterMm"] = float(size.group(1))
    dia = re.search(r"[ΦφΦ]\s*(\d+(?:\.\d+)?)", text_value)
    if dia:
        spec["diameterMm"] = float(dia.group(1))
    length = re.search(r"[×xX*]\s*(\d+(?:\.\d+)?)", text_value)
    if length:
        spec["lengthMm"] = float(length.group(1))
    designation = re.search(r"(DS|SB|LB|SG|PP|LF|GP|GBU|SC|DP)[-_A-Za-z0-9.×x]*", text_value)
    if designation:
        spec["designation"] = designation.group(0)
    return spec


def merge_spec_input(spec):
    if spec is None:
        return {}
    if isinstance(spec, dict):
        merged = {}
        for key, value in spec.items():
            if value is None:
                continue
            merged[key] = value
        return merged
    if isinstance(spec, (int, float)):
        return {"diameterMm": float(spec)}
    return parse_spec_text(spec)


def pick_first(source, keys, fallback=None):
    for key in keys:
        if key in source and source[key] is not None:
            return source[key]
    return fallback


def resolve_guide_post(spec):
    table = standard_table("gb-t-2861-guide-components").get("guidePosts") or {}
    series = table.get("sizeSeries") or []
    if not series:
        raise StandardPartError("GB/T 2861 导柱参数表为空")
    guide_dia = float(pick_first(spec, ["guideDiaMm", "diameterMm", "dMm"], DEFAULT_SPECS["guide-post"]["guideDiaMm"]))
    entry = min(series, key=lambda item: abs(float(item.get("guideDiaMm", 0)) - guide_dia))
    length = nearest_value(entry.get("lengthsMm") or [entry.get("lengthMm", 160)], pick_first(spec, ["lengthMm", "lMm", "length"], DEFAULT_SPECS["guide-post"]["lengthMm"]))
    groove = table.get("oilGroove") or {}
    material = material_info(table.get("material") or "GCr15")
    diameter = float(entry.get("guideDiaMm"))
    return {
        "category": "guide-post",
        "partNumber": "GP-" + format_number(diameter) + "x" + format_number(length),
        "name": CATEGORY_NAMES["guide-post"],
        "spec": "Φ" + format_number(diameter) + "×" + format_number(length),
        "material": material["name"],
        "materialKey": material["key"],
        "standard": str(table.get("standard") or "GB/T 2861.1"),
        "guideDiaMm": diameter,
        "fixedDiaMm": float(pick_first(spec, ["fixedDiaMm"], entry.get("fixedDiaMm", diameter + 6))),
        "fixedLengthMm": float(pick_first(spec, ["fixedLengthMm"], entry.get("fixedLengthMm", 40))),
        "lengthMm": float(length),
        "chamferMm": float(pick_first(spec, ["chamferMm"], entry.get("chamferMm", 2.0))),
        "oilGrooveWidthMm": float(pick_first(spec, ["oilGrooveWidthMm"], groove.get("widthMm", 2.0))),
        "oilGrooveDepthMm": float(pick_first(spec, ["oilGrooveDepthMm"], groove.get("depthMm", 0.5))),
        "oilGroovePositionsPct": list(pick_first(spec, ["oilGroovePositionsPct"], groove.get("positionsFromGuideStartPct", [30, 65]))),
        "description": "台阶导柱：导向段 Φ" + format_number(diameter) + "，固定段 Φ" + format_number(entry.get("fixedDiaMm")) + "，长 " + format_number(length) + " mm，带端部倒角与两条油槽",
    }


def resolve_guide_bushing(spec):
    table = standard_table("gb-t-2861-guide-components").get("guideBushings") or {}
    series = table.get("sizeSeries") or []
    if not series:
        raise StandardPartError("GB/T 2861 导套参数表为空")
    bore = float(pick_first(spec, ["boreMm", "diameterMm", "dMm"], DEFAULT_SPECS["guide-bushing"]["boreMm"]))
    entry = min(series, key=lambda item: abs(float(item.get("boreMm", 0)) - bore))
    length = nearest_value(entry.get("lengthsMm") or [100], pick_first(spec, ["lengthMm", "lMm", "length"], DEFAULT_SPECS["guide-bushing"]["lengthMm"]))
    groove = table.get("oilGroove") or {}
    material = material_info(table.get("material") or "GCr15")
    bore_value = float(entry.get("boreMm"))
    return {
        "category": "guide-bushing",
        "partNumber": "GBU-" + format_number(bore_value) + "x" + format_number(length),
        "name": CATEGORY_NAMES["guide-bushing"],
        "spec": "Φ" + format_number(bore_value) + "×" + format_number(length) + "（法兰 Φ" + format_number(entry.get("flangeDiaMm")) + "）",
        "material": material["name"],
        "materialKey": material["key"],
        "standard": str(table.get("standard") or "GB/T 2861.3"),
        "boreMm": bore_value,
        "outerDiaMm": float(pick_first(spec, ["outerDiaMm"], entry.get("outerDiaMm", bore_value + 13))),
        "flangeDiaMm": float(pick_first(spec, ["flangeDiaMm"], entry.get("flangeDiaMm", bore_value + 26))),
        "flangeHeightMm": float(pick_first(spec, ["flangeHeightMm"], entry.get("flangeHeightMm", 7.0))),
        "lengthMm": float(length),
        "chamferMm": float(pick_first(spec, ["chamferMm"], entry.get("chamferMm", 2.0))),
        "oilGrooveWidthMm": float(pick_first(spec, ["oilGrooveWidthMm"], groove.get("widthMm", 2.0))),
        "oilGrooveDepthMm": float(pick_first(spec, ["oilGrooveDepthMm"], groove.get("depthMm", 0.4))),
        "oilGroovePositionsPct": list(pick_first(spec, ["oilGroovePositionsPct"], groove.get("positionsFromFlangePct", [25, 55]))),
        "description": "法兰导套：内孔 Φ" + format_number(bore_value) + "，外圆 Φ" + format_number(entry.get("outerDiaMm")) + "，法兰 Φ" + format_number(entry.get("flangeDiaMm")) + "，带端部倒角与内孔油槽",
    }


def resolve_socket_screw(spec):
    table = standard_table("gb-t-70-1-fasteners")
    sizes = table.get("sizes") or []
    if not sizes:
        raise StandardPartError("GB/T 70.1 螺钉参数表为空")
    wanted = str(pick_first(spec, ["size"], "")).upper()
    wanted_d = float(pick_first(spec, ["diameterMm", "dMm", "threadDiaMm"], parse_spec_text(wanted).get("diameterMm", 8.0)))
    entry = None
    if wanted:
        entry = next((item for item in sizes if str(item.get("size")).upper() == wanted), None)
    if entry is None:
        entry = min(sizes, key=lambda item: abs(float(item.get("dMm", 0)) - wanted_d))
    length = nearest_value(entry.get("lengthsMm") or [30], pick_first(spec, ["lengthMm", "lMm", "length"], 40.0))
    material = material_info(table.get("material") or "SCM435")
    size_label = str(entry.get("size"))
    return {
        "category": "socket-screw",
        "partNumber": "SC-" + size_label + "x" + format_number(length),
        "name": CATEGORY_NAMES["socket-screw"],
        "spec": size_label + "×" + format_number(length) + "（" + str(table.get("propertyClass") or "12.9 级") + "）",
        "material": material["name"] + " " + str(table.get("propertyClass") or ""),
        "materialKey": material["key"],
        "standard": str(table.get("standard") or "GB/T 70.1"),
        "size": size_label,
        "diameterMm": float(entry.get("dMm")),
        "pitchMm": float(entry.get("pitchMm", 1.0)),
        "headDiaMm": float(pick_first(spec, ["headDiaMm"], entry.get("headDiaMm"))),
        "headHeightMm": float(pick_first(spec, ["headHeightMm"], entry.get("headHeightMm"))),
        "hexAcrossFlatsMm": float(pick_first(spec, ["hexAcrossFlatsMm"], entry.get("hexAcrossFlatsMm"))),
        "socketDepthMm": float(pick_first(spec, ["socketDepthMm"], entry.get("socketDepthMm"))),
        "lengthMm": float(length),
        "description": "内六角圆柱头螺钉 " + size_label + "×" + format_number(length) + " mm，头部 Φ" + format_number(entry.get("headDiaMm")) + "，内六角对边 " + format_number(entry.get("hexAcrossFlatsMm")) + " mm",
    }


def resolve_dowel_pin(spec):
    table = standard_table("gb-t-119-2-pins")
    sizes = table.get("sizes") or []
    if not sizes:
        raise StandardPartError("GB/T 119.2-2000 圆柱销参数表为空")
    diameter = float(pick_first(spec, ["diameterMm", "dMm", "d"], DEFAULT_SPECS["dowel-pin"]["dMm"]))
    entry = min(sizes, key=lambda item: abs(float(item.get("dMm", 0)) - diameter))
    length = nearest_value(entry.get("lengthsMm") or [30], pick_first(spec, ["lengthMm", "lMm", "length"], DEFAULT_SPECS["dowel-pin"]["lengthMm"]))
    material = material_info(table.get("material") or "GCr15")
    diameter = float(entry.get("dMm"))
    return {
        "category": "dowel-pin",
        "partNumber": "DP-" + format_number(diameter) + "x" + format_number(length),
        "name": CATEGORY_NAMES["dowel-pin"],
        "spec": "Φ" + format_number(diameter) + "×" + format_number(length),
        "material": material["name"],
        "materialKey": material["key"],
        "standard": str(table.get("standard") or "GB/T 119.2-2000"),
        "diameterMm": diameter,
        "lengthMm": float(length),
        "chamferMm": float(pick_first(spec, ["chamferMm"], entry.get("chamferMm", max(0.4, diameter * 0.12)))),
        "hardnessHRC": str(table.get("hardnessHRC") or ""),
        "description": "圆柱销 Φ" + format_number(diameter) + "×" + format_number(length) + " mm，两端倒角，直径公差按配合选用",
    }


def resolve_die_spring(spec):
    table = standard_table("gb-t-2089-springs")
    springs = table.get("springs") or []
    if not springs:
        raise StandardPartError("GB/T 2089 弹簧参数表为空")
    wanted = str(pick_first(spec, ["designation", "partNumber"], "")).upper()
    entry = None
    if wanted:
        entry = next((item for item in springs if str(item.get("designation")).upper() == wanted), None)
    if entry is None:
        outer = float(pick_first(spec, ["outerDiaMm", "coilDiaMm", "diameterMm"], 25.0))
        free_length = float(pick_first(spec, ["freeLengthMm", "lengthMm"], 60.0))
        entry = min(springs, key=lambda item: abs(float(item.get("outerDiaMm", 0)) - outer) * 2 + abs(float(item.get("freeLengthMm", 0)) - free_length))
    material = material_info(table.get("material") or "65Mn")
    return {
        "category": "die-spring",
        "partNumber": str(entry.get("designation")),
        "name": CATEGORY_NAMES["die-spring"],
        "spec": "外径 Φ" + format_number(entry.get("outerDiaMm")) + " × 自由长 " + format_number(entry.get("freeLengthMm")) + " mm（线径 Φ" + format_number(entry.get("wireDiaMm")) + "）",
        "material": material["name"],
        "materialKey": material["key"],
        "standard": str(table.get("standard") or "GB/T 2089"),
        "wireDiaMm": float(entry.get("wireDiaMm")),
        "outerDiaMm": float(entry.get("outerDiaMm")),
        "freeLengthMm": float(entry.get("freeLengthMm")),
        "activeTurns": float(entry.get("activeTurns", 5.5)),
        "totalTurns": float(entry.get("totalTurns", float(entry.get("activeTurns", 5.5)) + 2)),
        "loadClass": str(entry.get("loadClass") or "medium"),
        "description": "圆柱螺旋压缩弹簧 " + str(entry.get("designation")) + "，线径 Φ" + format_number(entry.get("wireDiaMm")) + "，外径 Φ" + format_number(entry.get("outerDiaMm")) + "，自由长 " + format_number(entry.get("freeLengthMm")) + " mm（简化等螺距实体）",
    }


def resolve_simple_category(category, spec):
    tables = load_standard_tables()
    source = tables.get("other-common-parts") or {}
    key_map = {
        "stripper-bolt": ("stripperBolts", "sizes", "size"),
        "limit-block": ("limitBlocks", "sizes", "designation"),
        "stock-guide": ("stockGuides", "sizes", "designation"),
        "pilot-pin": ("pilotPins", "sizes", "designation"),
        "lifter": ("lifters", "sizes", "designation"),
    }
    if category not in key_map:
        raise StandardPartError("未知标准件类别：" + str(category))
    group_key, list_key, id_key = key_map[category]
    group = source.get(group_key) or {}
    entries = group.get(list_key) or []
    if not entries:
        raise StandardPartError("参数表缺少类别：" + category)
    wanted = str(pick_first(spec, ["designation", "partNumber", "size"], "")).upper()
    entry = None
    if wanted:
        entry = next((item for item in entries if str(item.get(id_key)).upper() == wanted), None)
    if entry is None and category == "stripper-bolt":
        wanted_d = float(pick_first(spec, ["diameterMm", "threadDiaMm", "dMm"], 8.0))
        entry = min(entries, key=lambda item: abs(float(item.get("threadDiaMm", 0)) - wanted_d))
    if entry is None:
        target = float(pick_first(spec, ["lengthMm", "lMm", "length"], 0.0))
        if target > 0:
            entry = min(entries, key=lambda item: abs(float(item.get("lengthMm", 0)) - target))
        else:
            entry = entries[len(entries) // 2]
    material = material_info(group.get("material") or "45")
    standard = str(group.get("standard") or "公开资料整理")
    result = {
        "category": category,
        "name": CATEGORY_NAMES[category],
        "material": material["name"],
        "materialKey": material["key"],
        "standard": standard,
    }
    if category == "stripper-bolt":
        length = nearest_value(entry.get("lengthsMm") or [entry.get("lengthMm", 60)], pick_first(spec, ["lengthMm", "lMm", "length"], 60.0))
        size_label = str(entry.get("size"))
        result.update({
            "partNumber": "SB-" + size_label + "x" + format_number(length),
            "spec": size_label + "×" + format_number(length),
            "size": size_label,
            "threadDiaMm": float(entry.get("threadDiaMm")),
            "headDiaMm": float(entry.get("headDiaMm")),
            "headHeightMm": float(entry.get("headHeightMm")),
            "shoulderDiaMm": float(entry.get("shoulderDiaMm")),
            "shoulderLengthMm": float(entry.get("shoulderLengthMm")),
            "hexAcrossFlatsMm": float(entry.get("hexAcrossFlatsMm")),
            "lengthMm": float(length),
            "description": "卸料螺钉 " + size_label + "×" + format_number(length) + " mm，头部 Φ" + format_number(entry.get("headDiaMm")) + "，台肩 Φ" + format_number(entry.get("shoulderDiaMm")),
        })
        return result
    result["partNumber"] = str(entry.get("designation"))
    if category == "limit-block":
        result.update({
            "spec": format_number(entry.get("lengthMm")) + "×" + format_number(entry.get("widthMm")) + "×" + format_number(entry.get("heightMm")) + " mm",
            "lengthMm": float(entry.get("lengthMm")),
            "widthMm": float(entry.get("widthMm")),
            "heightMm": float(entry.get("heightMm")),
            "holeDiaMm": float(entry.get("holeDiaMm")),
            "holeSpacingMm": float(entry.get("holeSpacingMm")),
            "chamferMm": float(entry.get("chamferMm", 1.0)),
            "description": "限位块 " + format_number(entry.get("lengthMm")) + "×" + format_number(entry.get("widthMm")) + "×" + format_number(entry.get("heightMm")) + " mm，带两个沉头安装孔",
        })
        return result
    if category == "stock-guide":
        result.update({
            "spec": format_number(entry.get("lengthMm")) + "×" + format_number(entry.get("widthMm")) + "×" + format_number(entry.get("heightMm")) + " mm",
            "lengthMm": float(entry.get("lengthMm")),
            "widthMm": float(entry.get("widthMm")),
            "heightMm": float(entry.get("heightMm")),
            "slotWidthMm": float(entry.get("slotWidthMm")),
            "slotDepthMm": float(entry.get("slotDepthMm")),
            "holeDiaMm": float(entry.get("holeDiaMm")),
            "holeSpacingMm": float(entry.get("holeSpacingMm")),
            "chamferMm": float(entry.get("chamferMm", 1.0)),
            "description": "挡料块 " + format_number(entry.get("lengthMm")) + "×" + format_number(entry.get("widthMm")) + "×" + format_number(entry.get("heightMm")) + " mm，带挡料槽与两个安装孔",
        })
        return result
    if category == "pilot-pin":
        result.update({
            "spec": "Φ" + format_number(entry.get("pilotDiaMm")) + "×" + format_number(entry.get("pilotLengthMm")) + "（杆 Φ" + format_number(entry.get("bodyDiaMm")) + "）",
            "pilotDiaMm": float(entry.get("pilotDiaMm")),
            "bodyDiaMm": float(entry.get("bodyDiaMm")),
            "headDiaMm": float(entry.get("headDiaMm")),
            "pilotLengthMm": float(entry.get("pilotLengthMm")),
            "bodyLengthMm": float(entry.get("bodyLengthMm")),
            "headHeightMm": float(entry.get("headHeightMm")),
            "chamferMm": float(entry.get("chamferMm", 1.0)),
            "description": "导正销：导向段 Φ" + format_number(entry.get("pilotDiaMm")) + "，杆 Φ" + format_number(entry.get("bodyDiaMm")) + "，头部 Φ" + format_number(entry.get("headDiaMm")),
        })
        return result
    result.update({
        "spec": format_number(entry.get("lengthMm")) + "×" + format_number(entry.get("widthMm")) + "×" + format_number(entry.get("heightMm")) + " mm（升程 " + format_number(entry.get("riseMm")) + "）",
        "lengthMm": float(entry.get("lengthMm")),
        "widthMm": float(entry.get("widthMm")),
        "heightMm": float(entry.get("heightMm")),
        "riseMm": float(entry.get("riseMm")),
        "holeDiaMm": float(entry.get("holeDiaMm")),
        "holeSpacingMm": float(entry.get("holeSpacingMm")),
        "description": "斜楔顶升块 " + format_number(entry.get("lengthMm")) + "×" + format_number(entry.get("widthMm")) + "×" + format_number(entry.get("heightMm")) + " mm，升程 " + format_number(entry.get("riseMm")) + " mm",
    })
    return result


def resolve_standard_spec(category, spec=None):
    normalized = merge_spec_input(spec)
    resolvers = {
        "guide-post": resolve_guide_post,
        "guide-bushing": resolve_guide_bushing,
        "socket-screw": resolve_socket_screw,
        "dowel-pin": resolve_dowel_pin,
        "die-spring": resolve_die_spring,
    }
    if category in resolvers:
        resolved = resolvers[category](normalized)
    else:
        resolved = resolve_simple_category(category, normalized)
    resolved["category"] = category
    resolved["tableSchema"] = TABLE_SCHEMA
    return resolved


def list_standard_categories():
    categories = []
    for category in CATEGORY_ORDER:
        categories.append({"id": category, "name": CATEGORY_NAMES[category]})
    return categories


def list_standard_specs(category):
    try:
        specs = []
        table = load_standard_tables()
        if category == "guide-post":
            for entry in (table.get("gb-t-2861-guide-components", {}).get("guidePosts", {}).get("sizeSeries") or []):
                for length in entry.get("lengthsMm") or []:
                    specs.append(resolve_standard_spec(category, {"guideDiaMm": entry.get("guideDiaMm"), "lengthMm": length}))
        elif category == "guide-bushing":
            for entry in (table.get("gb-t-2861-guide-components", {}).get("guideBushings", {}).get("sizeSeries") or []):
                for length in entry.get("lengthsMm") or []:
                    specs.append(resolve_standard_spec(category, {"boreMm": entry.get("boreMm"), "lengthMm": length}))
        elif category == "socket-screw":
            for entry in (table.get("gb-t-70-1-fasteners", {}).get("sizes") or []):
                for length in entry.get("lengthsMm") or []:
                    specs.append(resolve_standard_spec(category, {"size": entry.get("size"), "lengthMm": length}))
        elif category == "dowel-pin":
            for entry in (table.get("gb-t-119-2-pins", {}).get("sizes") or []):
                for length in entry.get("lengthsMm") or []:
                    specs.append(resolve_standard_spec(category, {"diameterMm": entry.get("dMm"), "lengthMm": length}))
        elif category == "die-spring":
            for entry in (table.get("gb-t-2089-springs", {}).get("springs") or []):
                specs.append(resolve_standard_spec(category, {"designation": entry.get("designation")}))
        else:
            key_map = {
                "stripper-bolt": ("stripperBolts", "sizes"),
                "limit-block": ("limitBlocks", "sizes"),
                "stock-guide": ("stockGuides", "sizes"),
                "pilot-pin": ("pilotPins", "sizes"),
                "lifter": ("lifters", "sizes"),
            }
            group_key, list_key = key_map.get(category, (None, None))
            if group_key is None:
                raise StandardPartError("未知标准件类别：" + str(category))
            group = table.get("other-common-parts", {}).get(group_key) or {}
            for entry in group.get(list_key) or []:
                specs.append(resolve_standard_spec(category, {"designation": entry.get("designation")}))
        return specs
    except StandardPartError:
        raise
    except Exception as error:
        raise StandardPartError("列举标准件参数失败：" + str(error))


def material_density_g_cm3(resolved):
    info = material_info(resolved.get("materialKey") or "45")
    return float(info.get("densityGCm3") or 7.85)


def shape_metrics(shape):
    if shape is None:
        raise StandardPartError("几何为空")
    box = shape.BoundingBox()
    volume = abs(float(shape.Volume()))
    return {
        "volumeMm3": round_number(volume, 3),
        "bboxMm": [round_number(box.xlen, 3), round_number(box.ylen, 3), round_number(box.zlen, 3)],
        "bboxMinMm": [round_number(box.xmin, 3), round_number(box.ymin, 3), round_number(box.zmin, 3)],
        "faceCount": len(shape.Faces()),
        "solidCount": len(shape.Solids()),
        "edgeCount": len(shape.Edges()),
        "valid": bool(shape.isValid()),
    }


def wrap_shape(shape):
    return cadquery_module().Workplane(obj=shape)


def chamfer_face_edges(shape, selector, amount):
    if amount <= 0:
        return shape
    return wrap_shape(shape).faces(selector).edges().chamfer(float(amount)).val()


def solid_cylinder(radius, height, z0=0.0):
    return cadquery_module().Workplane("XY").workplane(offset=float(z0)).circle(float(radius)).extrude(float(height)).val()


def solid_box(length, width, height, z0=0.0, center_xy=True):
    cq = cadquery_module()
    return cq.Workplane("XY").workplane(offset=float(z0)).box(float(length), float(width), float(height), centered=(bool(center_xy), bool(center_xy), False)).val()


def solid_annulus(inner_radius, outer_radius, height, z0=0.0):
    outer = solid_cylinder(outer_radius, height, z0)
    inner = solid_cylinder(inner_radius, height + 0.4, z0 - 0.2)
    return outer.cut(inner)


def solid_hex_prism(across_flats, height, z0=0.0):
    return cadquery_module().Workplane("XY").workplane(offset=float(z0)).polygon(6, float(across_flats)).extrude(float(height)).val()


def fuse_shapes(*shapes):
    result = None
    for shape in shapes:
        if shape is None:
            continue
        result = shape if result is None else result.fuse(shape)
    if result is None:
        raise StandardPartError("没有可合并的几何")
    return result.clean() if hasattr(result, "clean") else result


def cut_shapes(shape, *cutters):
    result = shape
    for cutter in cutters:
        if cutter is not None:
            result = result.cut(cutter)
    return result.clean() if hasattr(result, "clean") else result


def format_number(value, digits=2):
    number = round(float(value), int(digits))
    if abs(number - round(number)) < 1e-9:
        return str(int(round(number)))
    return ("%.*f" % (int(digits), number)).rstrip("0").rstrip(".")


def build_guide_post(resolved):
    guide_radius = resolved["guideDiaMm"] / 2.0
    fixed_radius = resolved["fixedDiaMm"] / 2.0
    length = resolved["lengthMm"]
    fixed_length = min(max(resolved["fixedLengthMm"], 8.0), length * 0.6)
    fixed = solid_cylinder(fixed_radius, fixed_length, 0.0)
    guide = solid_cylinder(guide_radius, length - fixed_length, fixed_length)
    post = fuse_shapes(fixed, guide)
    post = chamfer_face_edges(post, ">Z", resolved["chamferMm"])
    post = chamfer_face_edges(post, "<Z", max(0.5, resolved["chamferMm"] * 0.5))
    groove_positions = resolved.get("oilGroovePositionsPct") or [30, 65]
    groove_height = resolved["oilGrooveWidthMm"]
    groove_depth = resolved["oilGrooveDepthMm"]
    guide_length = length - fixed_length
    for percent in groove_positions:
        z0 = fixed_length + guide_length * float(percent) / 100.0 - groove_height / 2.0
        ring = solid_annulus(max(0.5, guide_radius - groove_depth), guide_radius + 0.3, groove_height, z0)
        post = cut_shapes(post, ring)
    return post


def build_guide_bushing(resolved):
    outer_radius = resolved["outerDiaMm"] / 2.0
    flange_radius = resolved["flangeDiaMm"] / 2.0
    length = resolved["lengthMm"]
    flange_height = min(resolved["flangeHeightMm"], length * 0.4)
    body = solid_cylinder(outer_radius, length, 0.0)
    flange = solid_cylinder(flange_radius, flange_height, 0.0)
    bushing = fuse_shapes(body, flange)
    bushing = chamfer_face_edges(bushing, ">Z", resolved["chamferMm"])
    bushing = chamfer_face_edges(bushing, "<Z", max(0.5, resolved["chamferMm"] * 0.5))
    bore = solid_cylinder(resolved["boreMm"] / 2.0, length + 2.0, -1.0)
    bushing = cut_shapes(bushing, bore)
    groove_height = resolved["oilGrooveWidthMm"]
    groove_depth = resolved["oilGrooveDepthMm"]
    positions = resolved.get("oilGroovePositionsPct") or [25, 55]
    for percent in positions:
        z0 = flange_height + (length - flange_height) * float(percent) / 100.0 - groove_height / 2.0
        ring = solid_annulus(resolved["boreMm"] / 2.0, resolved["boreMm"] / 2.0 + groove_depth, groove_height, z0)
        bushing = cut_shapes(bushing, ring)
    return bushing


def build_socket_screw(resolved):
    # 螺纹按光杆简化，仅保留头部、杆部与内六角孔，用于装配占位
    length = resolved["lengthMm"]
    head_height = resolved["headHeightMm"]
    shank = solid_cylinder(resolved["diameterMm"] / 2.0, length, 0.0)
    shank = chamfer_face_edges(shank, "<Z", min(1.0, resolved["diameterMm"] * 0.1))
    head = solid_cylinder(resolved["headDiaMm"] / 2.0, head_height, length)
    screw = fuse_shapes(shank, head)
    socket_depth = min(resolved["socketDepthMm"], head_height * 0.8)
    socket = solid_hex_prism(resolved["hexAcrossFlatsMm"], socket_depth + 0.2, length + head_height - socket_depth)
    screw = cut_shapes(screw, socket)
    screw = chamfer_face_edges(screw, ">Z", min(0.6, head_height * 0.08))
    return screw


def build_dowel_pin(resolved):
    pin = solid_cylinder(resolved["diameterMm"] / 2.0, resolved["lengthMm"], 0.0)
    pin = chamfer_face_edges(pin, ">Z", resolved["chamferMm"])
    pin = chamfer_face_edges(pin, "<Z", resolved["chamferMm"])
    return pin


def build_die_spring(resolved):
    cq = cadquery_module()
    wire_radius = resolved["wireDiaMm"] / 2.0
    mean_radius = max(wire_radius + 0.5, (resolved["outerDiaMm"] - resolved["wireDiaMm"]) / 2.0)
    free_length = resolved["freeLengthMm"]
    height = max(resolved["wireDiaMm"] * 2.0, free_length - resolved["wireDiaMm"])
    total_turns = max(3.0, resolved["totalTurns"])
    pitch = height / total_turns
    if pitch < resolved["wireDiaMm"] * 1.05:
        total_turns = max(3.0, height / (resolved["wireDiaMm"] * 1.05))
        pitch = height / total_turns
    # 等螺距螺旋线扫掠，面数保持个位数；螺距过密时增大圈数避免自相交
    helix = cq.Wire.makeHelix(pitch=float(pitch), height=float(height), radius=float(mean_radius))
    profile = cq.Workplane("XZ").center(float(mean_radius), 0).circle(float(wire_radius))
    spring = profile.sweep(cq.Workplane(obj=helix), isFrenet=True).val()
    return spring


def build_stripper_bolt(resolved):
    length = resolved["lengthMm"]
    head_height = resolved["headHeightMm"]
    shoulder_length = min(resolved["shoulderLengthMm"], max(4.0, length - head_height - 4.0))
    thread_length = max(4.0, length - head_height - shoulder_length)
    thread = solid_cylinder(resolved["threadDiaMm"] / 2.0, thread_length, 0.0)
    shoulder = solid_cylinder(resolved["shoulderDiaMm"] / 2.0, shoulder_length, thread_length)
    head = solid_cylinder(resolved["headDiaMm"] / 2.0, head_height, thread_length + shoulder_length)
    bolt = fuse_shapes(thread, shoulder, head)
    socket = solid_hex_prism(resolved["hexAcrossFlatsMm"], min(head_height * 0.7, 8.0), length - head_height * 0.7)
    bolt = cut_shapes(bolt, socket)
    bolt = chamfer_face_edges(bolt, "<Z", min(1.0, resolved["threadDiaMm"] * 0.1))
    return bolt


def build_limit_block(resolved):
    length = resolved["lengthMm"]
    width = resolved["widthMm"]
    height = resolved["heightMm"]
    block = solid_box(length, width, height, 0.0)
    block = chamfer_face_edges(block, ">Z", resolved["chamferMm"])
    hole_radius = resolved["holeDiaMm"] / 2.0
    counterbore_radius = hole_radius * 1.8
    counterbore_depth = min(height * 0.5, 8.0)
    cutters = []
    for offset in (-resolved["holeSpacingMm"] / 2.0, resolved["holeSpacingMm"] / 2.0):
        through = solid_cylinder(hole_radius, height + 2.0, -1.0).translate(cadquery_module().Vector(offset, 0, 0))
        counterbore = solid_cylinder(counterbore_radius, counterbore_depth + 0.2, height - counterbore_depth).translate(cadquery_module().Vector(offset, 0, 0))
        cutters.extend([through, counterbore])
    return cut_shapes(block, *cutters)


def build_stock_guide(resolved):
    length = resolved["lengthMm"]
    width = resolved["widthMm"]
    height = resolved["heightMm"]
    guide = solid_box(length, width, height, 0.0)
    guide = chamfer_face_edges(guide, ">Z", resolved["chamferMm"])
    slot_width = resolved["slotWidthMm"]
    slot_depth = resolved["slotDepthMm"]
    slot = solid_box(slot_width, width + 4.0, slot_depth + 0.2, height - slot_depth, center_xy=True)
    guide = cut_shapes(guide, slot)
    hole_radius = resolved["holeDiaMm"] / 2.0
    cutters = []
    for offset in (-resolved["holeSpacingMm"] / 2.0, resolved["holeSpacingMm"] / 2.0):
        through = solid_cylinder(hole_radius, height + 2.0, -1.0).translate(cadquery_module().Vector(offset, 0, 0))
        cutters.append(through)
    return cut_shapes(guide, *cutters)


def build_pilot_pin(resolved):
    pilot = solid_cylinder(resolved["pilotDiaMm"] / 2.0, resolved["pilotLengthMm"], 0.0)
    body = solid_cylinder(resolved["bodyDiaMm"] / 2.0, resolved["bodyLengthMm"], resolved["pilotLengthMm"])
    head = solid_cylinder(resolved["headDiaMm"] / 2.0, resolved["headHeightMm"], resolved["pilotLengthMm"] + resolved["bodyLengthMm"])
    pin = fuse_shapes(pilot, body, head)
    pin = chamfer_face_edges(pin, "<Z", resolved["chamferMm"])
    pin = chamfer_face_edges(pin, ">Z", max(0.4, resolved["chamferMm"] * 0.6))
    return pin


def build_lifter(resolved):
    cq = cadquery_module()
    length = resolved["lengthMm"]
    width = resolved["widthMm"]
    height = resolved["heightMm"]
    rise = min(resolved["riseMm"], height * 0.6)
    profile = [
        (-length / 2.0, 0.0),
        (length / 2.0, 0.0),
        (length / 2.0, height - rise),
        (-length / 2.0, height),
    ]
    # XZ 平面沿法向拉伸，先按宽度拉伸再把厚度方向平移到关于原点对称
    lifter = (
        cq.Workplane("XZ")
        .polyline(profile)
        .close()
        .extrude(width)
        .val()
    )
    box = lifter.BoundingBox()
    y_center = (box.ymin + box.ymax) / 2.0
    lifter = lifter.translate(cq.Vector(0, -y_center, 0))
    hole_radius = resolved["holeDiaMm"] / 2.0
    cutters = []
    for offset in (-resolved["holeSpacingMm"] / 2.0, resolved["holeSpacingMm"] / 2.0):
        through = solid_cylinder(hole_radius, height + 2.0, -1.0)
        through = through.translate(cq.Vector(offset, 0, 0))
        cutters.append(through)
    return cut_shapes(lifter, *cutters)


BUILDERS = {
    "guide-post": build_guide_post,
    "guide-bushing": build_guide_bushing,
    "socket-screw": build_socket_screw,
    "dowel-pin": build_dowel_pin,
    "die-spring": build_die_spring,
    "stripper-bolt": build_stripper_bolt,
    "limit-block": build_limit_block,
    "stock-guide": build_stock_guide,
    "pilot-pin": build_pilot_pin,
    "lifter": build_lifter,
}


def assemble_part_dict(resolved, shape):
    metrics = shape_metrics(shape)
    density = material_density_g_cm3(resolved)
    mass_g = round_number(metrics["volumeMm3"] / 1000.0 * density, 3)
    return {
        "schema": STANDARD_SCHEMA,
        "shape": shape,
        "partNumber": resolved["partNumber"],
        "name": resolved["name"],
        "spec": resolved["spec"],
        "material": resolved["material"],
        "standard": resolved["standard"],
        "category": resolved["category"],
        "massG": mass_g,
        "volumeMm3": metrics["volumeMm3"],
        "bboxMm": metrics["bboxMm"],
        "faceCount": metrics["faceCount"],
        "edgeCount": metrics["edgeCount"],
        "solidCount": metrics["solidCount"],
        "valid": metrics["valid"],
        "description": resolved.get("description") or "",
        "resolution": {key: value for key, value in resolved.items() if key not in ("description",)},
    }


def build_standard_part(category, spec=None):
    if category not in BUILDERS:
        raise StandardPartError("未知标准件类别：" + str(category) + "；可选：" + "、".join(CATEGORY_ORDER))
    resolved = resolve_standard_spec(category, spec)
    shape = BUILDERS[category](resolved)
    part = assemble_part_dict(resolved, shape)
    if not part["valid"]:
        raise StandardPartError("标准件几何无效：" + category + " " + part["partNumber"])
    if part["solidCount"] < 1:
        raise StandardPartError("标准件几何没有实体：" + category + " " + part["partNumber"])
    return part


def guide_post(spec=None):
    return build_standard_part("guide-post", spec)


def guide_bushing(spec=None):
    return build_standard_part("guide-bushing", spec)


def socket_screw(spec=None):
    return build_standard_part("socket-screw", spec)


def dowel_pin(spec=None):
    return build_standard_part("dowel-pin", spec)


def die_spring(spec=None):
    return build_standard_part("die-spring", spec)


def stripper_bolt(spec=None):
    return build_standard_part("stripper-bolt", spec)


def limit_block(spec=None):
    return build_standard_part("limit-block", spec)


def stock_guide(spec=None):
    return build_standard_part("stock-guide", spec)


def pilot_pin(spec=None):
    return build_standard_part("pilot-pin", spec)


def lifter(spec=None):
    return build_standard_part("lifter", spec)


def validate_part_geometry(category, part, resolved):
    bbox = [float(value) for value in part.get("bboxMm") or [0, 0, 0]]
    mass = float(part.get("massG") or 0.0)
    checks = []

    def expect(label, expected, actual, tolerance):
        checks.append({"check": label, "ok": abs(float(actual) - float(expected)) <= tolerance, "value": round_number(actual, 3), "expected": round_number(expected, 3)})

    if category == "guide-post":
        expect("长度 = 公称 L", resolved["lengthMm"], bbox[2], 0.01)
        expect("外径 = 固定段直径", resolved["fixedDiaMm"], bbox[0], 0.01)
    elif category == "guide-bushing":
        expect("长度 = 公称 L", resolved["lengthMm"], bbox[2], 0.01)
        expect("外径 = 法兰直径", resolved["flangeDiaMm"], bbox[0], 0.01)
    elif category == "socket-screw":
        expect("总长 = 杆长 + 头高", resolved["lengthMm"] + resolved["headHeightMm"], bbox[2], 0.01)
        expect("头径 = dk", resolved["headDiaMm"], bbox[0], 0.01)
    elif category == "dowel-pin":
        expect("长度 = 公称 L", resolved["lengthMm"], bbox[2], 0.01)
        expect("直径 = 公称 d", resolved["diameterMm"], bbox[0], 0.01)
    elif category == "die-spring":
        expect("自由长度", resolved["freeLengthMm"], bbox[2], 0.6)
        expect("外径", resolved["outerDiaMm"], bbox[0], 0.6)
        checks.append({"check": "面数受控 <= 12", "ok": int(part.get("faceCount") or 0) <= 12, "value": part.get("faceCount")})
    elif category == "stripper-bolt":
        expect("长度 = 公称 L", resolved["lengthMm"], bbox[2], 0.01)
        expect("头径", resolved["headDiaMm"], bbox[0], 0.01)
    elif category == "limit-block":
        expect("长度", resolved["lengthMm"], bbox[0], 0.01)
        expect("宽度", resolved["widthMm"], bbox[1], 0.01)
        expect("高度", resolved["heightMm"], bbox[2], 0.01)
    elif category == "stock-guide":
        expect("长度", resolved["lengthMm"], bbox[0], 0.01)
        expect("宽度", resolved["widthMm"], bbox[1], 0.01)
        expect("高度", resolved["heightMm"], bbox[2], 0.01)
    elif category == "pilot-pin":
        expect("总长", resolved["pilotLengthMm"] + resolved["bodyLengthMm"] + resolved["headHeightMm"], bbox[2], 0.01)
        expect("头径", resolved["headDiaMm"], bbox[0], 0.01)
    elif category == "lifter":
        expect("长度", resolved["lengthMm"], bbox[0], 0.01)
        expect("宽度", resolved["widthMm"], bbox[1], 0.01)
        expect("高度", resolved["heightMm"], bbox[2], 0.01)
    checks.append({"check": "质量 > 0", "ok": mass > 0, "value": mass})
    return checks


def build_all_defaults():
    parts = []
    warnings = []
    for category in CATEGORY_ORDER:
        try:
            parts.append(build_standard_part(category, DEFAULT_SPECS.get(category)))
        except Exception as error:
            warnings.append(category + "：" + str(error))
    return parts, warnings


def move_shape(shape, x_mm=0.0, y_mm=0.0, z_mm=0.0, rotate_z_deg=0.0):
    cq = cadquery_module()
    moved = shape
    if abs(float(rotate_z_deg)) > 1e-9:
        moved = moved.rotate(cq.Vector(0, 0, 0), cq.Vector(0, 0, 1), float(rotate_z_deg))
    return moved.translate(cq.Vector(float(x_mm), float(y_mm), float(z_mm)))


def export_step(shape, output_path):
    cq = cadquery_module()
    path = Path(output_path)
    path.parent.mkdir(parents=True, exist_ok=True)
    cq.exporters.export(cq.Workplane(obj=shape), str(path))
    return str(path)


def part_summary(part):
    return {
        "category": part.get("category"),
        "partNumber": part.get("partNumber"),
        "name": part.get("name"),
        "spec": part.get("spec"),
        "material": part.get("material"),
        "standard": part.get("standard"),
        "massG": part.get("massG"),
        "volumeMm3": part.get("volumeMm3"),
        "bboxMm": part.get("bboxMm"),
        "faceCount": part.get("faceCount"),
        "solidCount": part.get("solidCount"),
        "valid": part.get("valid"),
        "description": part.get("description"),
    }


def validate_tables():
    tables = load_standard_tables()
    checks = []
    posts = tables.get("gb-t-2861-guide-components", {}).get("guidePosts", {}).get("sizeSeries") or []
    bushings = tables.get("gb-t-2861-guide-components", {}).get("guideBushings", {}).get("sizeSeries") or []
    screws = tables.get("gb-t-70-1-fasteners", {}).get("sizes") or []
    pins = tables.get("gb-t-119-2-pins", {}).get("sizes") or []
    springs = tables.get("gb-t-2089-springs", {}).get("springs") or []
    validations = [
        ("导柱规格系列 >= 8", len(posts) >= 8, len(posts)),
        ("导套规格系列 >= 8", len(bushings) >= 8, len(bushings)),
        ("内六角螺钉规格 >= 9", len(screws) >= 9, len(screws)),
        ("圆柱销规格 >= 10", len(pins) >= 10, len(pins)),
        ("弹簧规格 >= 15", len(springs) >= 15, len(springs)),
    ]
    other = tables.get("other-common-parts", {})
    for group_key in ("stripperBolts", "limitBlocks", "stockGuides", "pilotPins", "lifters"):
        entries = other.get(group_key, {}).get("sizes") or []
        validations.append(("常用结构件 " + group_key + " >= 3", len(entries) >= 3, len(entries)))
    die_bases = tables.get("gb-t-2851-die-bases", {}).get("series") or []
    size_total = sum(len(series.get("sizes") or []) for series in die_bases)
    validations.append(("模架系列 >= 4 且规格 >= 40", len(die_bases) >= 4 and size_total >= 40, str(len(die_bases)) + "/" + str(size_total)))
    for label, ok, value in validations:
        checks.append({"check": label, "ok": bool(ok), "value": value})
    return checks


def run_self_test(step_dir=None):
    cq = cadquery_module()
    checks = []
    parts = []
    for category in CATEGORY_ORDER:
        resolved = resolve_standard_spec(category, DEFAULT_SPECS.get(category))
        part_a = build_standard_part(category, DEFAULT_SPECS.get(category))
        part_b = build_standard_part(category, DEFAULT_SPECS.get(category))
        mass_min, mass_max = MASS_RANGES_G[category]
        volume_a = round(float(part_a["volumeMm3"]), 3)
        volume_b = round(float(part_b["volumeMm3"]), 3)
        deterministic = volume_a == volume_b and part_a["bboxMm"] == part_b["bboxMm"]
        range_ok = mass_min <= float(part_a["massG"]) <= mass_max
        bbox_ok = all(float(value) > 0.5 for value in part_a["bboxMm"])
        validations = [
            ("有效实体", part_a["valid"] and part_a["solidCount"] >= 1, part_a["solidCount"]),
            ("体积 > 0", volume_a > 0.01, volume_a),
            ("质量区间 " + format_number(mass_min, 1) + "-" + format_number(mass_max, 1) + " g", range_ok, part_a["massG"]),
            ("bbox 合理", bbox_ok, part_a["bboxMm"]),
            ("确定性", deterministic, str(volume_a) + " / " + str(volume_b)),
        ]
        for geometry_check in validate_part_geometry(category, part_a, resolved):
            validations.append((geometry_check["check"], geometry_check["ok"], geometry_check["value"]))
        step_path = ""
        if step_dir:
            step_path = export_step(part_a["shape"], Path(step_dir) / (part_a["partNumber"] + ".step"))
            imported = cq.importers.importStep(step_path).val()
            imported_volume = abs(float(imported.Volume()))
            validations.append(("STEP 可回读且体积一致", abs(imported_volume - volume_a) <= max(0.5, volume_a * 0.001), round_number(imported_volume, 2)))
        entry_ok = all(item[1] for item in validations)
        checks.append({"category": category, "partNumber": part_a["partNumber"], "ok": entry_ok, "checks": [{"check": item[0], "ok": bool(item[1]), "value": item[2]} for item in validations], "stepPath": step_path})
        summary = part_summary(part_a)
        summary["stepPath"] = step_path
        parts.append(summary)
    table_checks = validate_tables()
    checks.append({"category": "tables", "partNumber": "standards", "ok": all(item["ok"] for item in table_checks), "checks": table_checks})
    ok = all(item["ok"] for item in checks)
    return {
        "schema": "planb-hardware-mold/standard-parts-selftest/v1",
        "ok": ok,
        "python": sys.version.split()[0],
        "cadquery": getattr(cq, "__version__", ""),
        "standardsDir": str(standards_dir()),
        "parts": parts,
        "checks": checks,
    }


def write_json(path, payload):
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    with Path(path).open("w", encoding="utf-8") as handle:
        json.dump(payload, handle, ensure_ascii=False, indent=2)
        handle.write("\n")


def handle_request(request, output_path=None):
    request = request if isinstance(request, dict) else {}
    items = request.get("items") or []
    export_steps = bool(request.get("exportStep"))
    step_dir = request.get("stepDir") or ""
    warnings = []
    parts = []
    for index, item in enumerate(items):
        if not isinstance(item, dict):
            warnings.append("第 " + str(index + 1) + " 项不是对象，已跳过")
            continue
        category = str(item.get("category") or "").strip()
        if not category:
            warnings.append("第 " + str(index + 1) + " 项缺少 category，已跳过")
            continue
        try:
            part = build_standard_part(category, item.get("spec"))
            summary = part_summary(part)
            if export_steps and step_dir:
                summary["stepPath"] = export_step(part["shape"], Path(step_dir) / (part["partNumber"] + ".step"))
            parts.append(summary)
        except Exception as error:
            warnings.append(category + "：" + str(error))
    result = {"ok": len(parts) > 0 or len(items) == 0, "schema": STANDARD_SCHEMA, "parts": parts, "warnings": warnings}
    if output_path:
        write_json(output_path, result)
    return result


def main(argv=None):
    parser = argparse.ArgumentParser(description="五金模具标准件几何库与 GB/T 参数表")
    parser.add_argument("--input", default="", help="请求 JSON：{items:[{category,spec}], exportStep, stepDir}")
    parser.add_argument("--output", default="", help="结果 JSON 输出路径")
    parser.add_argument("--self-test", action="store_true", help="构建全部默认标准件并校验")
    parser.add_argument("--step-dir", default="", help="自测时导出 STEP 的目录")
    parser.add_argument("--list", action="store_true", help="列出标准件类别与参数")
    args = parser.parse_args(argv)
    try:
        if args.self_test:
            try:
                payload = run_self_test(args.step_dir or None)
            except StandardPartError as error:
                print("[hardware-mold] 标准件自测缺少依赖：" + str(error))
                return 2
            print("PLANB_HMOLD_STANDARD_PARTS " + json.dumps(payload, ensure_ascii=False))
            if args.output:
                write_json(args.output, payload)
            return 0 if payload["ok"] else 1
        if args.list:
            payload = {"ok": True, "categories": [], "specs": {}}
            for category in CATEGORY_ORDER:
                payload["categories"].append({"id": category, "name": CATEGORY_NAMES[category]})
                payload["specs"][category] = [part_summary(item) for item in list_standard_specs(category)]
            print(json.dumps(payload, ensure_ascii=False))
            return 0
        request = {}
        if args.input:
            with Path(args.input).open("r", encoding="utf-8") as handle:
                request = json.load(handle)
        result = handle_request(request, args.output or None)
        if not args.output:
            print(json.dumps(result, ensure_ascii=False))
        return 0 if result["ok"] else 1
    except StandardPartError as error:
        message = {"ok": False, "error": str(error), "schema": STANDARD_SCHEMA}
        if args.output:
            write_json(args.output, message)
        else:
            print(json.dumps(message, ensure_ascii=False))
        return 2 if "cadquery" in str(error) or "OCP" in str(error) else 1
    except Exception as error:
        message = {"ok": False, "error": str(error), "schema": STANDARD_SCHEMA}
        if args.output:
            write_json(args.output, message)
        else:
            print(json.dumps(message, ensure_ascii=False))
        return 1


if __name__ == "__main__":
    sys.exit(main())
