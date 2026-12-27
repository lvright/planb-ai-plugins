"""
五金模具 3D 装配生成

detail=machining 时先生成加工计划，再按计划建加工级装配：模板是毛坯减去孔系/开框/镶件框后的
真实实体，冲头与凹模镶块按展开轮廓与孔径建实体，导向件/弹簧/紧固件按计划位姿建实体；
同步输出 XCAF 命名着色装配 STEP、逐件 STEP、受三角预算约束的预览网格、HLR 等轴测 SVG、
干涉/间隙报告与 machining-plan.json
detail=schematic 时只做盒体/圆柱示意装配，不要求 XCAF

坐标：下模座底面 Z=0，+Z 向上，模具中心 (0,0)；板件在凹模板上表面附近
协议
    python3 hmold_assembly.py --input request.json --output result.json
    request:  { name, detail, design, analysis, options, outDir, preview, timeoutMs }
    result:   { ok, files, report, warnings, degraded, error }
    退出码 0 成功 / 1 可读错误 / 2 依赖缺失
"""
import json
import math
import os
import re
import sys
import time
import traceback
from pathlib import Path

DRAWING_DIR = Path(__file__).resolve().parents[3] / "planb-cadquery" / "host" / "drawing"
if (DRAWING_DIR / "engineering_fits.py").is_file():
    sys.path.insert(0, str(DRAWING_DIR))
    import engineering_fits
else:
    engineering_fits = None

try:
    import hmold_detail as detail_lib
except Exception:
    detail_lib = None
import vendor_step
from hmold_marking import mark_components, projection_record
from hmold_motion import inspect_motion

try:
    from OCP.BRepAdaptor import BRepAdaptor_Curve
    from OCP.BRepAlgoAPI import BRepAlgoAPI_Common
    from OCP.BRepBndLib import BRepBndLib
    from OCP.BRepBuilderAPI import BRepBuilderAPI_Transform
    from OCP.BRepExtrema import BRepExtrema_DistShapeShape
    from OCP.Bnd import Bnd_Box
    from OCP.GCPnts import GCPnts_QuasiUniformDeflection
    from OCP.GProp import GProp_GProps
    from OCP.HLRAlgo import HLRAlgo_Projector
    from OCP.HLRBRep import HLRBRep_Algo, HLRBRep_HLRToShape
    from OCP.Interface import Interface_Static
    from OCP.Quantity import Quantity_Color, Quantity_TOC_RGB
    from OCP.STEPCAFControl import STEPCAFControl_Writer
    from OCP.STEPControl import STEPControl_StepModelType
    from OCP.TCollection import TCollection_ExtendedString
    from OCP.TDataStd import TDataStd_Name
    from OCP.TDocStd import TDocStd_Document
    from OCP.TopAbs import TopAbs_EDGE, TopAbs_FACE
    from OCP.TopExp import TopExp_Explorer
    from OCP.TopoDS import TopoDS
    from OCP.XCAFDoc import XCAFDoc_ColorType, XCAFDoc_DocumentTool
    from OCP.BRepGProp import BRepGProp
    from OCP.gp import gp_Ax2, gp_Dir, gp_Pnt, gp_Trsf, gp_Vec

    OCP_ERROR = None
except ImportError as exc:
    OCP_ERROR = str(exc)

SCHEMA_MACHINING = "planb-hardware-mold/machining/v1"
SCHEMA_PREVIEW = "planb-hardware-mold/preview-meshes/v1"
SCHEMA_MANIFEST = "planb-hardware-mold/parts/v1"
SCHEMA_REPORT = "planb-hardware-mold/assembly-report/v1"
SCHEMA_MESH = "planb-hardware-mold/assembly-meshes/v1"
EXIT_OK = 0
EXIT_ERROR = 1
EXIT_DEPENDENCY = 2

PLATE_ROLE_ORDER = ["lower-shoe", "lower-backing", "die-plate", "stripper", "punch-retainer", "backing-plate", "upper-shoe"]
PLATE_NAMES = {
    "lower-backing": "下垫板",
    "lower-shoe": "下模座",
    "die-plate": "凹模板",
    "stripper": "卸料板",
    "punch-retainer": "凸模固定板",
    "backing-plate": "垫板",
    "upper-shoe": "上模座",
}
PLATE_DEFAULT_THICKNESS = {
    "lower-backing": 20.0,
    "lower-shoe": 35.0,
    "die-plate": 25.0,
    "stripper": 14.0,
    "punch-retainer": 22.0,
    "backing-plate": 10.0,
    "upper-shoe": 30.0,
}
PLATE_DEFAULT_MATERIAL = {
    "lower-backing": ("45#", "45# 钢", "HRC28-32", "non-working"),
    "lower-shoe": ("Q235", "Q235 钢板", "", "non-working"),
    "die-plate": ("Cr12MoV", "Cr12MoV 模具钢", "58-62", "working"),
    "stripper": ("45#", "45# 钢", "", "non-working"),
    "punch-retainer": ("Cr12MoV", "Cr12MoV 模具钢", "58-62", "working"),
    "backing-plate": ("45#", "45# 钢", "HRC28-32", "non-working"),
    "upper-shoe": ("Q235", "Q235 钢板", "", "non-working"),
}
PLATE_ROLE_KEYWORDS = {
    "lower-backing": ["lower-backing", "下垫板"],
    "lower-shoe": ["lower-shoe", "lower shoe", "lowershoe", "下模座", "下座", "底座"],
    "die-plate": ["die-plate", "die plate", "dieplate", "凹模板", "凹模", "下模板"],
    "stripper": ["stripper", "卸料板", "退料板"],
    "punch-retainer": ["punch-retainer", "punchretainer", "punch-holder", "punchholder", "retainer",
                       "凸模固定板", "冲头固定板", "固定板"],
    "backing-plate": ["backing-plate", "backingplate", "backing", "垫板", "支承板", "垫块"],
    "upper-shoe": ["upper-shoe", "upper shoe", "uppershoe", "上模座", "上座", "顶座"],
}
PART_COLORS = {
    "plate": "#7f8c9b",
    "punch": "#c08a4a",
    "die": "#5a7d8c",
    "guide": "#9aa6b2",
    "spring": "#a9b4bf",
    "fastener": "#7d8794",
    "strip": "#d9a441",
    "other": "#8d7cc0",
}
CATEGORY_BY_ROLE = {
    "lower-backing": "plate",
    "lower-shoe": "plate",
    "die-plate": "plate",
    "stripper": "plate",
    "punch-retainer": "plate",
    "backing-plate": "plate",
    "upper-shoe": "plate",
}
PART_ROLE_COLORS = {
    "lower-backing": "#64748b",
    "lower-shoe": "#1e40af",
    "die-plate": "#b91c1c",
    "stripper": "#0f766e",
    "punch-retainer": "#7c3aed",
    "backing-plate": "#64748b",
    "upper-shoe": "#2563eb",
}
PAIR_RULES = {
    "contact": {"label": "配合面接触", "maxGapMm": 0.12, "maxOverlapMm3": 0.01},
    "guided": {"label": "导向/滑动配合", "maxGapMm": 0.35, "maxOverlapMm3": 0.01},
    "fastener": {"label": "螺纹/螺钉连接", "maxGapMm": 0.2, "maxOverlapMm3": 0.01},
    "clear": {"label": "应有间隙", "maxGapMm": None, "maxOverlapMm3": 0.01},
}
PAIR_ALIASES = {"expected": "contact", "fit": "contact"}
INTERFERENCE_CRITERION = ("按 pair 设计关系与孔径间隙判定：contact ≤0.12 mm；guided 按配合间隙（默认 ≤0.35 mm，"
                          "导柱/导套/凸模按计划孔径覆盖）；fastener 按螺纹或沉头孔配合（默认 ≤0.20 mm）；"
                          "clear 类不限间隙但实体重叠体积 >0.01 mm3 判为干涉；"
                          "无法自动判定的 pair 记 needs-review")
DEFAULT_PREVIEW_MAX_PARTS = 80
DEFAULT_PREVIEW_MAX_TRIANGLES = 60000
MIN_PREVIEW_TRIANGLES = 9000
INTERFERENCE_SAMPLE_LIMIT = 8


class DependencyError(RuntimeError):
    """
    CADQuery/OCP 缺失
    """


class AssemblyError(RuntimeError):
    """
    可读的装配生成错误
    """


def read_json(path):
    with open(path, "r", encoding="utf-8") as handle:
        return json.load(handle)


def write_json(path, payload):
    ensure_directory(os.path.dirname(os.path.abspath(path)))
    with open(path, "w", encoding="utf-8") as handle:
        json.dump(payload, handle, ensure_ascii=False)


def ensure_directory(path):
    if path:
        os.makedirs(path, exist_ok=True)
    return path


def notify(message):
    try:
        print("[hardware-mold] " + str(message), file=sys.stderr)
    except Exception:
        pass


def finite_number(value, fallback=0.0):
    try:
        number = float(value)
    except (TypeError, ValueError):
        return fallback
    return number if math.isfinite(number) else fallback


def round_number(value, digits=3):
    return round(finite_number(value) * (10 ** digits)) / (10 ** digits)


def clamp_number(value, low, high, fallback=0.0):
    number = finite_number(value, fallback)
    return max(low, min(high, number))


def clean_text(value):
    return re.sub(r"\s+", " ", str(value or "")).strip()


def import_cadquery():
    if OCP_ERROR is not None:
        raise DependencyError("需要 cadquery/OCP 才能生成加工级 3D 装配：" + OCP_ERROR)
    try:
        import cadquery as cq
    except ImportError as exc:
        raise DependencyError(
            "需要安装 cadquery/OCP 才能生成 3D 装配：python3 -m pip install cadquery（" + str(exc) + "）")
    return cq


def ensure_ocp():
    if OCP_ERROR is not None:
        raise DependencyError("需要 OCP 才能做 HLR 投影与干涉检查：" + OCP_ERROR)


def design_part(design):
    part = design.get("part") if isinstance(design.get("part"), dict) else {}
    product = design.get("product") if isinstance(design.get("product"), dict) else {}
    merged = dict(product)
    merged.update(part)
    return merged


def design_die_base(design):
    return design.get("dieBase") if isinstance(design.get("dieBase"), dict) else {}


def find_standard_part(design, categories):
    for part in design.get("standardParts") or []:
        if not isinstance(part, dict):
            continue
        if str(part.get("category")) in categories:
            return part
    return None


def parse_first_number(text, pattern, fallback=0.0):
    match = re.search(pattern, str(text or ""))
    if not match:
        return fallback
    try:
        return float(match.group(1))
    except (TypeError, ValueError):
        return fallback


def match_design_plate(design, role):
    plates = design.get("plates") if isinstance(design.get("plates"), list) else []
    for plate in plates:
        if not isinstance(plate, dict):
            continue
        if str(plate.get("id")) == role or str(plate.get("role")) == role:
            return plate
    for plate in plates:
        if not isinstance(plate, dict):
            continue
        text = (str(plate.get("id")) + " " + str(plate.get("role")) + " " + str(plate.get("name"))).lower()
        for keyword in PLATE_ROLE_KEYWORDS.get(role, []):
            if keyword.lower() in text:
                return plate
    return None


def build_layout(design, warnings):
    """
    板件叠装：下模座→下垫板→凹模板→(材料)→卸料板→(弹簧空间)→凸模固定板→垫板→上模座
    """
    die_base = design_die_base(design)
    part = design_part(design)
    blank_length = max(10.0, finite_number(part.get("blankLengthMm") or part.get("lengthMm"), 180.0))
    blank_width = max(10.0, finite_number(part.get("blankWidthMm") or part.get("widthMm"), 95.0))
    material_thickness = max(0.2, finite_number(part.get("thicknessMm"), 1.5))
    width = finite_number(die_base.get("wMm"), 0.0)
    length = finite_number(die_base.get("lMm"), 0.0)
    if width <= 0 or length <= 0:
        width = blank_length + 130.0
        length = blank_width + 110.0
        warnings.append("设计方案缺少模架外形尺寸，按展开件四周留 55–65 mm 余量取 " + str(round_number(width, 1))
                        + " × " + str(round_number(length, 1)) + " mm 示意")
    if width < blank_length + 60.0 or length < blank_width + 60.0:
        width = max(width, blank_length + 120.0)
        length = max(length, blank_width + 100.0)
        warnings.append("模架外形相对展开件偏小，已放大到 " + str(round_number(width, 1)) + " × "
                        + str(round_number(length, 1)) + " mm 以容纳镶件与导向件")
    heights = {}
    plate_meta = {}
    for role in PLATE_ROLE_ORDER:
        source = match_design_plate(design, role)
        thickness = finite_number(source.get("thicknessMm") if source else 0.0, 0.0)
        if thickness <= 0:
            thickness = PLATE_DEFAULT_THICKNESS[role]
        width_value = finite_number((source or {}).get("wMm"), 0.0) or width
        length_value = finite_number((source or {}).get("lMm"), 0.0) or length
        heights[role] = thickness
        default_material = PLATE_DEFAULT_MATERIAL[role]
        plate_meta[role] = {
            "source": source or {},
            "wMm": round_number(width_value, 2),
            "lMm": round_number(length_value, 2),
            "materialId": str((source or {}).get("materialId") or default_material[0]),
            "materialName": str((source or {}).get("materialName") or default_material[1]),
            "hardnessHRC": str((source or {}).get("hardnessHRC") or default_material[2]),
        }
        if source and finite_number(source.get("thicknessMm"), 0.0) <= 0:
            warnings.append("板件 " + PLATE_NAMES[role] + " 缺少厚度，按 " + str(thickness) + " mm 规则值")
    plate_sum = sum(heights.values())
    target_height = finite_number(die_base.get("closingHeightMm") or die_base.get("hMm"), 0.0)
    # 模架标准闭合高度包含弹簧压缩空间：高出板件叠装的部分作为卸料弹簧行程
    spring_gap = clamp_number(target_height - plate_sum - material_thickness, 45.0, 68.0)
    total_height = plate_sum + material_thickness + spring_gap
    if target_height > 0 and abs(target_height - total_height) > 15.0:
        warnings.append("设计方案闭合高度 " + str(round_number(target_height, 1)) + " mm 与板件叠装推得 "
                        + str(round_number(total_height, 1)) + " mm 相差较大，压力机装模高度需人工复核")
    plates = []
    z = 0.0
    for role in PLATE_ROLE_ORDER:
        if role == "stripper":
            z += material_thickness
        if role == "punch-retainer":
            z += spring_gap
        thickness = heights[role]
        meta = plate_meta[role]
        plates.append({
            "id": role,
            "name": PLATE_NAMES[role],
            "role": role,
            "thicknessMm": round_number(thickness, 2),
            "z0Mm": round_number(z, 3),
            "z1Mm": round_number(z + thickness, 3),
            "wMm": meta["wMm"],
            "lMm": meta["lMm"],
            "materialId": meta["materialId"],
            "materialName": meta["materialName"],
            "hardnessHRC": meta["hardnessHRC"],
        })
        z += thickness
    layout = {
        "widthMm": round_number(width, 2),
        "lengthMm": round_number(length, 2),
        "heightMm": round_number(z, 2),
        "materialThicknessMm": round_number(material_thickness, 3),
        "springGapMm": round_number(spring_gap, 2),
        "plates": plates,
    }
    for plate in plates:
        if plate["role"] == "die-plate":
            layout["dieTopZmm"] = plate["z1Mm"]
        if plate["role"] == "lower-shoe":
            layout["lowerShoeZmm"] = plate["z1Mm"]
    layout["materialTopZmm"] = round_number(layout.get("dieTopZmm", 0.0) + material_thickness, 3)
    return layout


def plate_by_role(layout, role):
    for plate in layout["plates"]:
        if plate["role"] == role:
            return plate
    return None


def product_outline_of(analysis, part):
    """
    展开轮廓：优先 2D 图纸主视图，其次设计板件尺寸矩形，坐标已居中
    """
    product = analysis.get("product") if isinstance(analysis.get("product"), dict) else {}
    outline = product.get("outline") if isinstance(product.get("outline"), list) else []
    points = []
    for point in outline:
        if isinstance(point, (list, tuple)) and len(point) >= 2:
            points.append([finite_number(point[0]), finite_number(point[1])])
    if len(points) >= 3:
        return points
    blank_length = max(5.0, finite_number(part.get("blankLengthMm") or part.get("lengthMm"), 180.0))
    blank_width = max(5.0, finite_number(part.get("blankWidthMm") or part.get("widthMm"), 95.0))
    return [[-blank_length / 2.0, -blank_width / 2.0], [blank_length / 2.0, -blank_width / 2.0],
            [blank_length / 2.0, blank_width / 2.0], [-blank_length / 2.0, blank_width / 2.0]]


def product_holes_of(analysis):
    product = analysis.get("product") if isinstance(analysis.get("product"), dict) else {}
    holes = []
    for index, hole in enumerate(product.get("holes") or []):
        if not isinstance(hole, dict):
            continue
        diameter = finite_number(hole.get("diameterMm"), 0.0)
        if diameter <= 0.2:
            continue
        holes.append({
            "id": str(hole.get("id") or ("H" + str(index + 1))),
            "xMm": round_number(finite_number(hole.get("xMm")), 3),
            "yMm": round_number(finite_number(hole.get("yMm")), 3),
            "diameterMm": round_number(diameter, 3),
            "through": hole.get("through") is not False,
        })
    return holes


def product_openings_of(analysis):
    """
    产品全部开口（圆孔/矩形/长槽/异形），坐标以产品中心为原点；无 openings 时回退圆孔
    """
    product = analysis.get("product") if isinstance(analysis.get("product"), dict) else {}
    openings = []
    for index, item in enumerate(product.get("openings") or []):
        if not isinstance(item, dict):
            continue
        shape = str(item.get("shape") or item.get("kind") or "polygon")
        diameter = finite_number(item.get("diameterMm"), 0.0)
        points = []
        for point in item.get("pointsMm") or []:
            if isinstance(point, (list, tuple)) and len(point) >= 2:
                points.append([finite_number(point[0]), finite_number(point[1])])
        if shape == "circle" and diameter <= 0.2:
            continue
        if shape != "circle" and len(points) < 3:
            continue
        openings.append({
            "id": str(item.get("id") or ("O" + str(index + 1))),
            "shape": shape,
            "name": str(item.get("name") or ("圆孔" if shape == "circle" else "异形开口")),
            "stage": str(item.get("stage") or "web"),
            "diameterMm": round_number(diameter, 3),
            "widthMm": round_number(finite_number(item.get("widthMm")), 3),
            "heightMm": round_number(finite_number(item.get("heightMm")), 3),
            "areaMm2": round_number(finite_number(item.get("areaMm2")), 3),
            "perimeterMm": round_number(finite_number(item.get("perimeterMm")), 3),
            "xMm": round_number(finite_number(item.get("xMm")), 3),
            "yMm": round_number(finite_number(item.get("yMm")), 3),
            "points": [[round_number(point[0], 3), round_number(point[1], 3)] for point in points],
            "through": item.get("through") is not False,
        })
    if openings:
        return openings
    for index, hole in enumerate(product.get("holes") or []):
        if not isinstance(hole, dict):
            continue
        diameter = finite_number(hole.get("diameterMm"), 0.0)
        if diameter <= 0.2:
            continue
        openings.append({
            "id": str(hole.get("id") or ("H" + str(index + 1))),
            "shape": "circle", "name": "圆孔", "stage": "web",
            "diameterMm": round_number(diameter, 3), "widthMm": round_number(diameter, 3),
            "heightMm": round_number(diameter, 3),
            "areaMm2": round_number(math.pi * diameter * diameter / 4.0, 3),
            "perimeterMm": round_number(math.pi * diameter, 3),
            "xMm": round_number(finite_number(hole.get("xMm")), 3),
            "yMm": round_number(finite_number(hole.get("yMm")), 3),
            "points": [], "through": hole.get("through") is not False,
        })
    return openings


def expand_outline(points, distance):
    """
    按轮廓各边的法线等距偏移，正值外放、负值内缩
    """
    if len(points or []) < 3:
        raise AssemblyError("冲裁轮廓至少需要三个有效顶点")
    coords = [(float(p[0]), float(p[1])) for p in points]
    if any(not all(map(math.isfinite, p)) for p in coords):
        raise AssemblyError("冲裁轮廓坐标包含非有限值")
    try:
        from shapely.geometry import Polygon
    except ImportError:
        import cadquery as cq
        wire = cq.Workplane("XY").polyline(coords).close().val()
        loops = wire.offset2D(distance, kind="intersection")
        if len(loops) != 1 or not loops[0].isValid() or not loops[0].IsClosed():
            raise AssemblyError("轮廓等距偏移后不闭合或分裂，请复核最小筋宽")
        from OCP.BRepTools import BRepTools_WireExplorer
        from OCP.BRep import BRep_Tool
        cursor = BRepTools_WireExplorer(loops[0].wrapped)
        output = []
        while cursor.More():
            point = BRep_Tool.Pnt_s(cursor.CurrentVertex())
            output.append((point.X(), point.Y()))
            cursor.Next()
    else:
        source = Polygon(coords)
        if not source.is_valid or source.area <= 1e-8:
            raise AssemblyError("冲裁轮廓自交或退化，无法确定刃口间隙")
        offset = source.buffer(distance, join_style=2, mitre_limit=5)
        if offset.is_empty or offset.geom_type != "Polygon" or offset.interiors or not offset.is_valid:
            raise AssemblyError("偏移 %.4g mm 后轮廓分裂、产生孤岛或退化，请检查最小筋宽" % distance)
        output = list(offset.exterior.coords)[:-1]
    if len(output) < 3 or (abs(polygon_area(output)) - abs(polygon_area(coords))) * distance <= 0:
        raise AssemblyError("冲裁轮廓偏移方向异常或尺寸退化")
    return [[round_number(x, 6), round_number(y, 6)] for x, y in output]


def polygon_bounds(points):
    xs = [finite_number(point[0]) for point in points]
    ys = [finite_number(point[1]) for point in points]
    return min(xs), min(ys), max(xs), max(ys)


def polygon_area(points):
    area = 0.0
    count = len(points or [])
    for index in range(count):
        current = points[index]
        following = points[(index + 1) % count]
        area += finite_number(current[0]) * finite_number(following[1]) \
            - finite_number(following[0]) * finite_number(current[1])
    return area / 2.0


def build_positions(layout, part, design, insert_width, insert_length):
    """
    导向件/螺钉/销钉/卸料螺钉位置：以中间板件的最小外形为基准布置，避开导柱、镶件框与落料凸模
    板件宽度必须取所有模板的交集，否则螺钉/销钉可能落在凹模板或垫板之外（模型里就没有对应孔）
    """
    plate_widths = [finite_number(plate.get("wMm"), layout["widthMm"]) for plate in layout["plates"]]
    plate_lengths = [finite_number(plate.get("lMm"), layout["lengthMm"]) for plate in layout["plates"]]
    inner_width = max(80.0, min(plate_widths) if plate_widths else layout["widthMm"])
    inner_length = max(80.0, min(plate_lengths) if plate_lengths else layout["lengthMm"])
    blank_length = max(10.0, finite_number(part.get("blankLengthMm") or part.get("lengthMm"), 180.0))
    blank_width = max(10.0, finite_number(part.get("blankWidthMm") or part.get("widthMm"), 95.0))
    die_base = design_die_base(design)
    guide_diameter = finite_number(die_base.get("guidePostDiaMm"), 0.0)
    if guide_diameter <= 0:
        guide_part = find_standard_part(design, ("guide-post",))
        guide_diameter = parse_first_number((guide_part or {}).get("spec"), r"[Φφ]?\s*(\d+(?:\.\d+)?)", 25.0)
    if guide_diameter <= 0:
        guide_diameter = 25.0
    guide_count = int(finite_number(die_base.get("guidePostCount"), 0))
    if guide_count not in (2, 4):
        guide_count = 2
    guide_inset = guide_diameter / 2.0 + 8.0
    half_width = max(inner_width / 2.0, guide_inset + 16.0)
    half_length = max(inner_length / 2.0, guide_inset + 16.0)
    if guide_count == 4:
        guides = [(-(half_width - guide_inset), -(half_length - guide_inset)),
                  (half_width - guide_inset, -(half_length - guide_inset)),
                  (-(half_width - guide_inset), half_length - guide_inset),
                  (half_width - guide_inset, half_length - guide_inset)]
    else:
        guides = [(-(half_width - guide_inset), -(half_length - guide_inset)),
                  (half_width - guide_inset, -(half_length - guide_inset))]

    def distance(first, second):
        return math.hypot(first[0] - second[0], first[1] - second[1])

    def inside_bounds(point, margin):
        return abs(point[0]) <= inner_width / 2.0 - margin and abs(point[1]) <= inner_length / 2.0 - margin

    def near_guide(point, clearance):
        return any(distance(point, guide) < guide_diameter / 2.0 + clearance for guide in guides)

    def inside_insert(point, margin):
        return abs(point[0]) <= insert_width / 2.0 + margin and abs(point[1]) <= insert_length / 2.0 + margin

    def inside_blank(point, margin):
        return abs(point[0]) <= blank_length / 2.0 + margin and abs(point[1]) <= blank_width / 2.0 + margin

    screw_candidates = [
        (-(inner_width / 2.0 - 20.0), inner_length / 2.0 - 20.0),
        (inner_width / 2.0 - 20.0, inner_length / 2.0 - 20.0),
        (-(inner_width / 2.0 - 20.0), -(inner_length / 2.0 - 20.0)),
        (inner_width / 2.0 - 20.0, -(inner_length / 2.0 - 20.0)),
        (-(inner_width / 4.0), inner_length / 2.0 - 20.0),
        (inner_width / 4.0, inner_length / 2.0 - 20.0),
        (-(inner_width / 4.0), -(inner_length / 2.0 - 20.0)),
        (inner_width / 4.0, -(inner_length / 2.0 - 20.0)),
    ]
    screws = []
    for point in screw_candidates:
        if not inside_bounds(point, 14.0) or near_guide(point, 23.0) or inside_insert(point, 12.0):
            continue
        if any(distance(point, other) < 30.0 for other in screws):
            continue
        screws.append(point)
        if len(screws) >= 4:
            break
    dowel_candidates = [
        (0.0, inner_length / 2.0 - 14.0),
        (0.0, -(inner_length / 2.0 - 14.0)),
        (inner_width / 2.0 - 14.0, 0.0),
        (-(inner_width / 2.0 - 14.0), 0.0),
    ]
    dowels = []
    for point in dowel_candidates:
        if not inside_bounds(point, 10.0) or near_guide(point, 19.0) or inside_insert(point, 10.0):
            continue
        if any(distance(point, other) < 18.0 for other in screws):
            continue
        if any(distance(point, other) < 20.0 for other in dowels):
            continue
        dowels.append(point)
        if len(dowels) >= 2:
            break
    bolt_x = min(inner_width / 2.0 - 30.0, blank_length / 2.0 + 26.0)
    bolt_y = min(inner_length / 2.0 - 34.0, max(28.0, blank_width / 2.0 + 24.0))
    # 导套法兰直径比导柱大 24 mm，按法兰、沉孔及弹簧包络成组避让，保留对称载荷。
    stripper_bolts = []
    for x, y in ((bolt_x, bolt_y), (bolt_x * 0.75, bolt_y), (bolt_x, bolt_y * 0.75),
                 (bolt_x * 0.5, bolt_y), (bolt_x, bolt_y * 0.5)):
        if min(x, y) < 17:
            continue
        group = [(-x, y), (x, y), (-x, -y), (x, -y)]
        if any(not inside_bounds(p, 17) or near_guide(p, 26) or inside_blank(p, 16) or
               any(distance(p, other) < 27.0 for other in screws + dowels) for p in group):
            continue
        stripper_bolts = group
        break
    return {
        "guides": guides,
        "screws": screws,
        "dowels": dowels,
        "stripperBolts": stripper_bolts,
        "guidePostDiaMm": round_number(guide_diameter, 2),
        "innerWidthMm": round_number(inner_width, 2),
        "innerLengthMm": round_number(inner_length, 2),
    }


def build_machining_plan(design, analysis, options, warnings):
    """
    加工计划：板件孔系/开框、冲头与凹模镶块、导向件、弹簧、紧固件、条料
    """
    started = time.time()
    layout = build_layout(design, warnings)
    part = design_part(design)
    die_base = design_die_base(design)
    clearance = design.get("clearance") if isinstance(design.get("clearance"), dict) else {}
    punching_clearance = max(0.01, finite_number(clearance.get("punchingMm"), 0.09))
    material_thickness = layout["materialThicknessMm"]
    width = layout["widthMm"]
    length = layout["lengthMm"]
    outline = product_outline_of(analysis, part)
    bounds = polygon_bounds(outline)
    blank_length = bounds[2] - bounds[0]
    blank_width = bounds[3] - bounds[1]
    holes = product_holes_of(analysis)
    openings = product_openings_of(analysis)
    profile_openings = [opening for opening in openings
                        if opening.get("shape") != "circle" and len(opening.get("points") or []) >= 3]
    design_hole_punches = [punch for punch in (design.get("punches") or [])
                           if isinstance(punch, dict) and str(punch.get("kind")) == "hole"
                           and finite_number(punch.get("quantity"), 0) > 0]
    if not holes and design_hole_punches:
        warnings.append("产品分析没有可定位的孔清单，加工级装配只布置落料凸模；冲孔凸模需按图纸孔位人工补充")
    strip_info = design.get("strip") if isinstance(design.get("strip"), dict) else {}
    strip_mode = str(strip_info.get("mode") or "none")
    screw_diameter = 10.0
    screw_head_diameter = 18.0
    screw_head_depth = 11.0
    if detail_lib is not None:
        screw_resolved = detail_lib.standard_spec("socket-screw", {"diameterMm": screw_diameter})
        if screw_resolved:
            screw_head_diameter = round_number(screw_resolved.get("headDiaMm", screw_head_diameter), 2)
            screw_head_depth = round_number(screw_resolved.get("headHeightMm", screw_head_depth), 2)
    dowel_diameter = 8.0
    # 肩部穿过上模各板，螺纹段仅旋入卸料板。行程取穿料、刃入和脱离余量之和。
    bolt_diameter = 10.0
    bolt_shoulder = 13.0
    bolt_head_diameter = 20.0
    bolt_head_depth = 7.0
    release = round_number(material_thickness + 0.2 + 1.5, 3)
    spring_outer = 30.0
    spring_free = 60.0 if layout["springGapMm"] + release <= 58.0 else 80.0
    spring_wire = 3.5 if spring_free == 60 else 4.5
    spring_inner = spring_outer - 2 * spring_wire
    plate_map = {plate["role"]: plate for plate in layout["plates"]}
    lower = plate_map["lower-shoe"]
    lower_backing = plate_map["lower-backing"]
    die_plate = plate_map["die-plate"]
    stripper = plate_map["stripper"]
    engagement = min(15.0, stripper["thicknessMm"] - 2.0)
    retainer = plate_map["punch-retainer"]
    backing = plate_map["backing-plate"]
    upper = plate_map["upper-shoe"]
    die_top = die_plate["z1Mm"]
    material_top = layout["materialTopZmm"]
    retainer_top = retainer["z1Mm"]
    insert_width = max(blank_length + 2 * punching_clearance + 20.0,
                       min(blank_length + 50.0, width - 50.0))
    insert_length = max(blank_width + 2 * punching_clearance + 20.0,
                        min(blank_width + 50.0, length - 50.0))
    if insert_width > width - 20.0 or insert_length > length - 20.0:
        insert_width = min(insert_width, width - 20.0)
        insert_length = min(insert_length, length - 20.0)
        warnings.append("凹模镶块按模架尺寸收缩到 " + str(round_number(insert_width, 1)) + " × "
                        + str(round_number(insert_length, 1)) + " mm，落料轮廓与镶块边距需人工复核")
    positions = build_positions(layout, part, design, insert_width, insert_length)
    guide_diameter = positions["guidePostDiaMm"]
    guide_positions = positions["guides"]
    if guide_diameter < 20.0:
        warnings.append("导柱直径 " + str(round_number(guide_diameter, 1)) + " mm 偏小，导柱/导套位置需人工复核")
    insert = {
        "id": "die-insert",
        "name": "凹模镶块",
        "wMm": round_number(insert_width, 2),
        "lMm": round_number(insert_length, 2),
        "thicknessMm": die_plate["thicknessMm"],
        "z0Mm": die_plate["z0Mm"],
        "z1Mm": die_plate["z1Mm"],
        "materialId": "Cr12MoV",
        "materialName": "Cr12MoV 模具钢",
        "hardnessHRC": "58-62",
    }
    guide_holes = [{"xMm": round_number(point[0], 3), "yMm": round_number(point[1], 3),
                    "diameterMm": round_number(guide_diameter, 3)} for point in guide_positions]
    bushing_outer = round_number(guide_diameter + 12.0, 2)
    flange_height = 8.0 if guide_diameter >= 32 else 6.0
    flange_diameter = bushing_outer + 12.0
    piercing_holes = []
    for hole in holes:
        piercing_holes.append({
            "xMm": hole["xMm"],
            "yMm": hole["yMm"],
            "diameterMm": round_number(hole["diameterMm"] + 2.0 * punching_clearance, 3),
            "kind": "pierce-clearance",
        })
    piercing_profiles = []
    for opening in profile_openings:
        piercing_profiles.append({
            "points": expand_outline(opening.get("points") or [], punching_clearance),
            "kind": "pierce-opening",
            "shape": opening.get("shape"),
            "clearanceMm": round_number(punching_clearance, 3),
        })
    punches = []
    # 落料以凹模为尺寸基准；冲孔以凸模为尺寸基准，冲孔刃口位于对侧凸凹模。
    blank_profile = expand_outline(outline, -punching_clearance)
    insert_opening = {
        "points": outline,
        "kind": "blank-opening",
        "clearanceMm": round_number(punching_clearance, 3),
    }
    blank_punch = {
        "id": "punch-blank",
        "name": "落料凸凹模" if holes or profile_openings else "落料凸模",
        "kind": "blank",
        "profile": blank_profile,
        "holes": piercing_holes,
        "openings": piercing_profiles,
        "clearanceMm": round_number(punching_clearance, 3),
        "z0Mm": round_number(die_top - 0.2, 3),
        "z1Mm": round_number(retainer_top, 3),
        "lengthMm": round_number(retainer_top - die_top + 0.2, 2),
        "quantity": 1,
        "materialId": "Cr12MoV",
        "materialName": "Cr12MoV 模具钢",
        "hardnessHRC": "58-62",
    }
    punches.append(blank_punch)
    for index, hole in enumerate(holes):
        punches.append({
            "id": "punch-" + hole["id"],
            "name": "冲孔凸模 Φ" + str(round_number(hole["diameterMm"], 1)),
            "kind": "hole",
            "diameterMm": hole["diameterMm"],
            "headDiameterMm": round_number(hole["diameterMm"] + 6.0, 3),
            "headHeightMm": 6.0,
            "xMm": hole["xMm"],
            "yMm": hole["yMm"],
            "z0Mm": lower_backing["z0Mm"],
            "z1Mm": round_number(material_top + 0.2, 3),
            "lengthMm": round_number(material_top + 0.2 - lower_backing["z0Mm"], 3),
            "mount": "lower",
            "quantity": 1,
            "materialId": "SKD11",
            "materialName": "SKD11",
            "hardnessHRC": "58-62",
        })
    for opening in profile_openings:
        punches.append({
            "id": "punch-" + str(opening.get("id")),
            "name": "异形冲孔凸模 " + str(opening.get("name") or opening.get("shape")),
            "kind": "profile",
            "shape": opening.get("shape"),
            "profile": opening.get("points") or [],
            "widthMm": opening.get("widthMm"),
            "heightMm": opening.get("heightMm"),
            "areaMm2": opening.get("areaMm2"),
            "perimeterMm": opening.get("perimeterMm"),
            "xMm": opening.get("xMm"),
            "yMm": opening.get("yMm"),
            "z0Mm": lower_backing["z0Mm"],
            "z1Mm": round_number(material_top + 0.2, 3),
            "lengthMm": round_number(material_top + 0.2 - lower_backing["z0Mm"], 3),
            "mount": "lower",
            "quantity": 1,
            "materialId": "SKD11",
            "materialName": "SKD11",
            "hardnessHRC": "58-62",
        })
    def feature_holes(points, diameter, kind="through"):
        return [{"xMm": round_number(point[0], 3), "yMm": round_number(point[1], 3),
                 "diameterMm": round_number(diameter, 3), "kind": kind, "through": True}
                for point in points]

    def counterbores(points, diameter, depth, side="top"):
        return [{"xMm": round_number(point[0], 3), "yMm": round_number(point[1], 3),
                 "diameterMm": round_number(diameter, 3), "depthMm": round_number(depth, 2),
                 "side": side, "kind": "counterbore"} for point in points]

    lower_screws = feature_holes(positions["screws"], screw_diameter + 1.0, "screw-clearance")
    lower_cbs = counterbores(positions["screws"], screw_head_diameter, screw_head_depth, "bottom")
    lower_guides = feature_holes(guide_positions, guide_diameter, "guide-press")
    lower_dowels = feature_holes(positions["dowels"], dowel_diameter, "dowel-press")
    die_screws = []
    die_threads = []
    for point in positions["screws"]:
        inside_insert = abs(point[0]) <= insert_width / 2.0 and abs(point[1]) <= insert_length / 2.0
        (die_threads if inside_insert else die_screws).append(point)
    die_plate_holes = feature_holes(guide_positions, guide_diameter + 0.6, "guide-clearance")
    die_plate_holes += feature_holes(positions["dowels"], dowel_diameter, "dowel-press")
    die_plate_threads = [{"xMm": round_number(point[0], 3), "yMm": round_number(point[1], 3),
                          "diameterMm": screw_diameter, "depthMm": 18.0, "side": "bottom",
                          "kind": "screw-thread"} for point in die_screws]
    die_plate_pockets = [{
        "xMm": 0.0, "yMm": 0.0, "wMm": insert["wMm"], "lMm": insert["lMm"],
        "depthMm": die_plate["thicknessMm"], "through": True, "kind": "insert-pocket",
    }]
    stripper_holes = feature_holes(guide_positions, guide_diameter + 0.6, "guide-clearance")
    stripper_holes.append({"xMm": 0.0, "yMm": 0.0, "diameterMm": 0.0, "kind": "blank-clearance"})
    stripper_threads = [{"xMm": round_number(point[0], 3), "yMm": round_number(point[1], 3),
                         "diameterMm": bolt_diameter, "depthMm": engagement, "side": "top",
                         "kind": "bolt-thread"} for point in positions["stripperBolts"]]
    retainer_holes = feature_holes(guide_positions, guide_diameter + 0.6, "guide-clearance")
    retainer_holes += feature_holes(positions["stripperBolts"], bolt_shoulder + 0.5, "bolt-clearance")
    retainer_threads = [{"xMm": round_number(point[0], 3), "yMm": round_number(point[1], 3),
                         "diameterMm": screw_diameter, "depthMm": 16.0, "side": "top",
                         "kind": "screw-thread"} for point in positions["screws"]]
    lower_backing_cbs = [{"xMm": hole["xMm"], "yMm": hole["yMm"],
                     "diameterMm": round_number(hole["diameterMm"] + 6.0, 3),
                     "depthMm": 6.0, "side": "bottom", "kind": "punch-head-pocket"} for hole in holes]
    lower_seats = [{"xMm": hole["xMm"], "yMm": hole["yMm"], "diameterMm": hole["diameterMm"],
                    "kind": "punch-seat", "through": True} for hole in holes]
    lower_profile_openings = [{"points": opening.get("points") or [],
                                  "kind": "punch-seat", "shape": opening.get("shape")}
                                 for opening in profile_openings]
    relief = punching_clearance + 0.6
    backing_profile_openings = [{"points": expand_outline(opening.get("points") or [], relief),
                                 "kind": "punch-clearance", "shape": opening.get("shape")}
                                for opening in profile_openings]
    waste_holes = [{"xMm": h["xMm"], "yMm": h["yMm"], "diameterMm": round_number(h["diameterMm"] + 2*relief, 3),
                    "kind": "scrap-relief", "through": True} for h in holes]
    backing_holes = feature_holes(guide_positions, guide_diameter + 0.6, "guide-clearance")
    backing_holes += feature_holes(positions["screws"], screw_diameter + 1.0, "screw-clearance")
    backing_holes += feature_holes(positions["stripperBolts"], bolt_shoulder + 0.5, "bolt-clearance")
    backing_holes += feature_holes(positions["dowels"], dowel_diameter, "dowel-press")
    upper_holes = feature_holes(guide_positions, bushing_outer, "bushing-press")
    upper_holes += feature_holes(positions["dowels"], dowel_diameter, "dowel-press")
    upper_holes += feature_holes(positions["screws"], screw_diameter + 1.0, "screw-clearance")
    upper_holes += feature_holes(positions["stripperBolts"], bolt_shoulder + 0.5, "bolt-clearance")
    upper_cbs = counterbores(positions["screws"], screw_head_diameter, screw_head_depth, "top")
    upper_cbs += counterbores(guide_positions, flange_diameter + 0.5, flange_height)
    upper_cbs += counterbores(positions["stripperBolts"], bolt_head_diameter + 0.5, bolt_head_depth + release)
    insert_extra_holes = [{"xMm": point[0], "yMm": point[1], "diameterMm": screw_diameter,
                           "depthMm": 18.0, "side": "bottom", "kind": "screw-thread"}
                          for point in die_threads]
    plates_plan = [
        {"id": lower["id"], "name": lower["name"], "role": lower["role"],
         "thicknessMm": lower["thicknessMm"], "z0Mm": lower["z0Mm"], "z1Mm": lower["z1Mm"],
         "wMm": lower["wMm"], "lMm": lower["lMm"], "materialId": lower["materialId"],
         "hardnessHRC": lower["hardnessHRC"],
         "holes": lower_guides + lower_screws + lower_dowels, "counterbores": lower_cbs,
         "threads": [], "pockets": [], "openings": []},
        {**lower_backing,
         "holes": feature_holes(guide_positions, guide_diameter + 0.6, "guide-clearance")
                  + lower_screws + lower_dowels + lower_seats,
         "counterbores": lower_backing_cbs, "threads": [], "pockets": [], "openings": lower_profile_openings},
        {"id": die_plate["id"], "name": die_plate["name"], "role": die_plate["role"],
         "thicknessMm": die_plate["thicknessMm"], "z0Mm": die_plate["z0Mm"], "z1Mm": die_plate["z1Mm"],
         "wMm": die_plate["wMm"], "lMm": die_plate["lMm"], "materialId": die_plate["materialId"],
         "hardnessHRC": die_plate["hardnessHRC"],
         "holes": die_plate_holes, "counterbores": [], "threads": die_plate_threads,
         "pockets": die_plate_pockets, "openings": []},
        {"id": stripper["id"], "name": stripper["name"], "role": stripper["role"],
         "thicknessMm": stripper["thicknessMm"], "z0Mm": stripper["z0Mm"], "z1Mm": stripper["z1Mm"],
         "wMm": stripper["wMm"], "lMm": stripper["lMm"], "materialId": stripper["materialId"],
         "hardnessHRC": stripper["hardnessHRC"],
         "holes": [item for item in stripper_holes if item.get("diameterMm", 0) > 0],
         "counterbores": [], "threads": stripper_threads, "pockets": [],
         "openings": [{"points": expand_outline(blank_profile, 0.8), "kind": "blank-clearance"}]},
        {"id": retainer["id"], "name": retainer["name"], "role": retainer["role"],
         "thicknessMm": retainer["thicknessMm"], "z0Mm": retainer["z0Mm"], "z1Mm": retainer["z1Mm"],
         "wMm": retainer["wMm"], "lMm": retainer["lMm"], "materialId": retainer["materialId"],
         "hardnessHRC": retainer["hardnessHRC"],
         "holes": retainer_holes, "counterbores": [], "threads": retainer_threads,
         "pockets": [], "openings": [{"points": expand_outline(blank_profile, 0.15), "kind": "blank-punch-seat"}]},
        {"id": backing["id"], "name": backing["name"], "role": backing["role"],
         "thicknessMm": backing["thicknessMm"], "z0Mm": backing["z0Mm"], "z1Mm": backing["z1Mm"],
         "wMm": backing["wMm"], "lMm": backing["lMm"], "materialId": backing["materialId"],
         "hardnessHRC": backing["hardnessHRC"],
         "holes": backing_holes + waste_holes, "counterbores": [], "threads": [], "pockets": [], "openings": backing_profile_openings},
        {"id": upper["id"], "name": upper["name"], "role": upper["role"],
         "thicknessMm": upper["thicknessMm"], "z0Mm": upper["z0Mm"], "z1Mm": upper["z1Mm"],
         "wMm": upper["wMm"], "lMm": upper["lMm"], "materialId": upper["materialId"],
         "hardnessHRC": upper["hardnessHRC"],
         "holes": upper_holes + waste_holes, "counterbores": upper_cbs, "threads": [], "pockets": [], "openings": backing_profile_openings},
    ]
    insert["holes"] = []
    insert["threads"] = insert_extra_holes
    insert["openings"] = [insert_opening]
    feature_records = []
    for plate in plates_plan + [insert]:
        features = detail_lib.plate_feature_list(plate) if detail_lib is not None else []
        counts = {}
        for item in features:
            counts[item["kind"]] = counts.get(item["kind"], 0) + 1
        plate["features"] = features
        plate["featureCounts"] = counts
        plate["featureTotal"] = len(features)
        feature_records.extend(features)
    springs = []
    for index, point in enumerate(positions["stripperBolts"]):
        springs.append({
            "id": "spring-" + str(index + 1),
            "xMm": round_number(point[0], 3),
            "yMm": round_number(point[1], 3),
            "outerDiameterMm": spring_outer,
            "innerDiameterMm": spring_inner,
            "z0Mm": stripper["z1Mm"],
            "z1Mm": retainer["z0Mm"],
            "freeLengthMm": spring_free,
            "wireDiaMm": spring_wire,
            "compressedLengthMm": layout["springGapMm"],
        })
    strip_stages = strip_info.get("stages") if isinstance(strip_info.get("stages"), list) else []
    station_count = len(strip_stages)
    if station_count <= 0:
        station_count = int(finite_number((design.get("processPlan") or {}).get("stationCount"), 0))
    if station_count <= 0:
        station_count = 3
    strip_plan = {
        "mode": strip_mode if strip_mode in ("none", "single-row", "double-row") else "none",
        "widthMm": round_number(finite_number(strip_info.get("widthMm"), blank_width + 30.0), 2),
        "pitchMm": round_number(finite_number(strip_info.get("pitchMm"), blank_length + 8.0), 2),
        "bridgeMm": round_number(finite_number(strip_info.get("bridgeMm"), 4.0), 2),
        "edgeMm": round_number(finite_number(strip_info.get("edgeMm"), 4.0), 2),
        "rotationDeg": strip_info.get("rotationDeg"),
        "rowSpacingMm": strip_info.get("rowSpacingMm"),
        "materialWeightPer1000Kg": strip_info.get("materialWeightPer1000Kg"),
        "thicknessMm": material_thickness,
        "rowCount": int(clamp_number(finite_number(strip_info.get("rowCount"), 1), 1, 2)),
        "stageCount": int(clamp_number(station_count, 1, 8)),
        "utilizationPct": round_number(finite_number(strip_info.get("utilizationPct"), 0.0), 2),
        "z0Mm": round_number(die_top, 3),
        "z1Mm": round_number(die_top + material_thickness, 3),
    }
    plan = {
        "schema": SCHEMA_MACHINING,
        "name": str(design.get("part", {}).get("name") or analysis.get("source", {}).get("name") or "part"),
        "positions": {
            "innerWidthMm": positions.get("innerWidthMm"),
            "innerLengthMm": positions.get("innerLengthMm"),
            "guideCount": len(guide_positions),
            "screwCount": len(positions["screws"]),
            "dowelCount": len(positions["dowels"]),
            "stripperBoltCount": len(positions["stripperBolts"]),
        },
        "coordinate": {
            "origin": "lower-shoe-bottom-die-center",
            "zUp": True,
            "units": "mm",
            "dieCenter": [0.0, 0.0],
            "lowerShoeBottomZmm": 0.0,
        },
        "layout": layout,
        "plates": plates_plan,
        "dieInsert": insert,
        "cuttingEdges": {"layout": "opposed-compound", "clearancePerSideMm": punching_clearance,
                         "blankingDatum": "die-insert", "piercingDatum": "lower-punch",
                         "piercingCount": len(piercing_holes) + len(piercing_profiles),
                         "requiresReview": True},
        "punches": punches,
        "guides": {
            "posts": [{"xMm": round_number(point[0], 3), "yMm": round_number(point[1], 3),
                       "diameterMm": round_number(guide_diameter, 3),
                       "fixedLengthMm": round_number(lower["z1Mm"] - lower["z0Mm"] - 5.0, 3),
                       "z0Mm": round_number(lower["z0Mm"] + 5.0, 3),
                       "z1Mm": round_number(upper["z1Mm"] - 8.0, 3)} for point in guide_positions],
            "bushings": [{"xMm": round_number(point[0], 3), "yMm": round_number(point[1], 3),
                          "outerDiameterMm": bushing_outer,
                          "innerDiameterMm": guide_diameter,
                          "flangeHeightMm": flange_height, "flangeDiameterMm": flange_diameter,
                          "z0Mm": round_number(upper["z0Mm"], 3),
                          "z1Mm": round_number(upper["z1Mm"], 3)} for point in guide_positions],
        },
        "springs": springs,
        "fasteners": {
            "screws": [{
                "id": "screw-lower-" + str(index + 1),
                "module": "lower",
                "xMm": round_number(point[0], 3),
                "yMm": round_number(point[1], 3),
                "diameterMm": screw_diameter,
                "headDiameterMm": screw_head_diameter,
                "headDepthMm": screw_head_depth,
                "z0Mm": round_number(lower["z0Mm"], 3),
                "threadPlateId": die_plate["id"],
                "threadInsert": point in die_threads,
                "throughPlateIds": [lower["id"], lower_backing["id"]],
                "lengthMm": round_number(lower["thicknessMm"] + lower_backing["thicknessMm"] + 18.0, 2),
            } for index, point in enumerate(positions["screws"])],
            "upperScrews": [{
                "id": "screw-upper-" + str(index + 1),
                "module": "upper",
                "xMm": round_number(point[0], 3),
                "yMm": round_number(point[1], 3),
                "diameterMm": screw_diameter,
                "headDiameterMm": screw_head_diameter,
                "headDepthMm": screw_head_depth,
                "z1Mm": round_number(upper["z1Mm"], 3),
                "threadPlateId": retainer["id"],
                "throughPlateIds": [upper["id"], backing["id"]],
                "lengthMm": round_number(upper["thicknessMm"] + backing["thicknessMm"] + 16.0, 2),
            } for index, point in enumerate(positions["screws"])],
            "dowels": [{
                "id": "dowel-lower-" + str(index + 1),
                "module": "lower",
                "xMm": round_number(point[0], 3),
                "yMm": round_number(point[1], 3),
                "diameterMm": dowel_diameter,
                "z0Mm": round_number(lower["z1Mm"] - 15.0, 3),
                "z1Mm": round_number(die_plate["z0Mm"] + 15.0, 3),
            } for index, point in enumerate(positions["dowels"])],
            "upperDowels": [{
                "id": "dowel-upper-" + str(index + 1),
                "module": "upper",
                "xMm": round_number(point[0], 3),
                "yMm": round_number(point[1], 3),
                "diameterMm": dowel_diameter,
                "z0Mm": round_number(backing["z1Mm"] - 15.0, 3),
                "z1Mm": round_number(backing["z1Mm"] + 15.0, 3),
            } for index, point in enumerate(positions["dowels"])],
            "stripperBolts": [{
                "id": "stripper-bolt-" + str(index + 1),
                "xMm": round_number(point[0], 3),
                "yMm": round_number(point[1], 3),
                "diameterMm": bolt_diameter,
                "shoulderDiameterMm": bolt_shoulder, "engagementMm": engagement, "releaseMm": release,
                "headDiameterMm": bolt_head_diameter,
                "headDepthMm": bolt_head_depth,
                "z1Mm": round_number(upper["z1Mm"], 3),
                "z0Mm": round_number(stripper["z1Mm"] - engagement, 3),
                "threadPlateId": stripper["id"],
            } for index, point in enumerate(positions["stripperBolts"])],
        },
        "strip": strip_plan,
        "stats": {
            "plateCount": len(plates_plan),
            "plateFeatureTotal": int(sum(plate["featureTotal"] for plate in plates_plan)) + int(insert.get("featureTotal") or 0),
            "punchCount": len(punches),
            "holePunchCount": len(holes),
            "guidePostCount": len(guide_positions),
            "springCount": len(springs),
            "screwCount": len(positions["screws"]) * 2,
            "dowelCount": len(positions["dowels"]) * 2,
            "stripperBoltCount": len(positions["stripperBolts"]),
            "insertCount": 1,
            "stripMode": strip_plan["mode"],
            "dieOpeningCount": 1,
            "totalHoles": int(sum(len(plate["holes"]) for plate in plates_plan)),
        },
        "warnings": [
            "加工计划由设计参数推导：孔位/板厚/镶块尺寸取自设计方案与产品分析，正式加工前须人工复核",
            "落料按凹模外形、冲孔按凸模尺寸定基准，单边间隙 " + str(round_number(punching_clearance, 3)) + " mm",
            "工作零件按单工位复合冲裁复核，需确认上下模固定、顶件、排废通道及实际行程，不代表连续模工位排布",
        ],
    }
    plan["guideFits"] = []
    if engineering_fits:
        for post, bush in zip(plan["guides"]["posts"], plan["guides"]["bushings"]):
            fit = engineering_fits.guide_fit(post, bush, post["diameterMm"], bush["outerDiameterMm"])
            plan["guideFits"].append(fit)
        engineering_fits.plate_limits(plates_plan)
    else:
        warnings.append("缺少配合偏差表，导向极限尺寸未校核")
    if detail_lib is not None:
        plan["detailFeatureSummary"] = detail_lib.feature_summary(feature_records)
        plan["detailFeatureTotal"] = len(feature_records)
    plan["timings"] = {"planMs": round_number((time.time() - started) * 1000.0, 1)}
    return plan


def solid_box(cq, center_x, center_y, z0, z1, width, length):
    height = max(0.01, z1 - z0)
    return cq.Solid.makeBox(max(0.01, width), max(0.01, length), height,
                            pnt=cq.Vector(center_x - width / 2.0, center_y - length / 2.0, z0))


def solid_cylinder(cq, center_x, center_y, z0, z1, radius):
    height = max(0.01, z1 - z0)
    return cq.Solid.makeCylinder(max(0.01, radius), height,
                                 pnt=cq.Vector(center_x, center_y, z0), dir=cq.Vector(0, 0, 1))


def solid_tube(cq, center_x, center_y, z0, z1, outer_radius, inner_radius):
    outer = solid_cylinder(cq, center_x, center_y, z0, z1, outer_radius)
    inner = solid_cylinder(cq, center_x, center_y, z0 - 1.0, z1 + 1.0, inner_radius)
    return outer.cut(inner)


def solid_profile(cq, points, z0, z1, warnings, label="轮廓"):
    height = max(0.01, z1 - z0)
    local = [[finite_number(point[0]), finite_number(point[1])] for point in points]
    try:
        workplane = cq.Workplane("XY").polyline(local).close().extrude(height)
        solid = workplane.val()
        if not shape_usable(solid):
            raise AssemblyError("拉伸实体无效")
        return solid.translate(cq.Vector(0, 0, z0))
    except Exception as exc:
        raise AssemblyError(label + "无法按轮廓拉伸，请检查闭合与自交：" + str(exc)[:120]) from exc


def hole_cutter(cq, hole, z0, z1):
    diameter = finite_number(hole.get("diameterMm"), 0.0)
    if diameter <= 0.05:
        return None
    return solid_cylinder(cq, finite_number(hole.get("xMm")), finite_number(hole.get("yMm")),
                          z0 - 0.5, z1 + 0.5, diameter / 2.0)


def shape_usable(shape):
    """
    实体可用性：布尔失败时 OCC 会返回空 compound 而不抛异常，必须显式校验
    """
    if shape is None:
        return False
    try:
        if len(shape.Solids()) < 1:
            return False
        if shape_volume(shape) <= 1e-6:
            return False
        return bool(shape.isValid())
    except Exception:
        return False


def cut_groups(base, groups, warnings, label=""):
    """
    分组布尔切除：同一组内切刀可能重叠/嵌套（0.2–4 mm 让位轮廓、头部沉孔），
    compound 一次切除在 OCC 上可能静默丢刀甚至返回空实体，所以每次切除后校验
    结果体积/实体数/有效性，异常时退化为逐件切除并逐件校验，绝不让空实体进入装配
    """
    result = base
    for index, cutters in enumerate(groups):
        tools = []
        for tool in cutters or []:
            if tool is None:
                continue
            if not shape_usable(tool):
                warnings.append(label + " 第 " + str(index + 1) + " 组有无效切刀，已跳过")
                continue
            tools.append(tool)
        if not tools:
            continue
        before_volume = shape_volume(result)
        candidate = None
        try:
            compound = tools[0] if len(tools) == 1 else cq_compound(tools)
            candidate = result.cut(compound)
        except Exception as exc:
            warnings.append(label + " 第 " + str(index + 1) + " 组批量切除异常，改用逐件切除："
                            + str(exc)[:140])
        if candidate is not None and shape_usable(candidate) \
                and shape_volume(candidate) <= before_volume + 1e-3:
            result = candidate
            continue
        warnings.append(label + " 第 " + str(index + 1) + " 组批量切除结果异常（空实体/体积反向），改用逐件切除")
        fallback = result
        for tool in tools:
            try:
                trial = fallback.cut(tool)
            except Exception as exc:
                warnings.append(label + " 单件切除异常，已跳过该切刀：" + str(exc)[:120])
                continue
            if shape_usable(trial) and shape_volume(trial) <= shape_volume(fallback) + 1e-3:
                fallback = trial
            else:
                warnings.append(label + " 单件切除后实体异常，已跳过该切刀")
        result = fallback
    if not shape_usable(result):
        warnings.append(label + " 布尔切除后没有有效实体，保留切除前毛坯")
        return base
    return result


def cut_many(base, cutters, warnings, label=""):
    return cut_groups(base, [cutters], warnings, label)


def cq_compound(shapes):
    import cadquery as cq

    return cq.Compound.makeCompound(shapes)


def build_plate_solids(cq, plan, warnings):
    components = []
    for plate in plan["plates"]:
        z0 = finite_number(plate.get("z0Mm"))
        z1 = finite_number(plate.get("z1Mm"))
        width = finite_number(plate.get("wMm"))
        length = finite_number(plate.get("lMm"))
        solid = solid_box(cq, 0.0, 0.0, z0, z1, width, length)
        hole_cutters = []
        counterbore_cutters = []
        thread_cutters = []
        pocket_cutters = []
        opening_cutters = []
        for hole in plate.get("holes") or []:
            hole_cutters.append(hole_cutter(cq, hole, z0, z1))
        for counterbore in plate.get("counterbores") or []:
            diameter = finite_number(counterbore.get("diameterMm"))
            depth = finite_number(counterbore.get("depthMm"), 11.0)
            center_x = finite_number(counterbore.get("xMm"))
            center_y = finite_number(counterbore.get("yMm"))
            if counterbore.get("side") == "bottom":
                counterbore_cutters.append(solid_cylinder(cq, center_x, center_y, z0 - 0.5,
                                                          z0 + depth, diameter / 2.0))
            else:
                counterbore_cutters.append(solid_cylinder(cq, center_x, center_y, z1 - depth,
                                                          z1 + 0.5, diameter / 2.0))
        for thread in plate.get("threads") or []:
            diameter = finite_number(thread.get("diameterMm"))
            depth = finite_number(thread.get("depthMm"), 16.0)
            center_x = finite_number(thread.get("xMm"))
            center_y = finite_number(thread.get("yMm"))
            if thread.get("side") == "bottom":
                thread_cutters.append(solid_cylinder(cq, center_x, center_y, z0 - 0.5,
                                                     z0 + depth, diameter / 2.0))
            else:
                thread_cutters.append(solid_cylinder(cq, center_x, center_y, z1 - depth,
                                                     z1 + 0.5, diameter / 2.0))
        for pocket in plate.get("pockets") or []:
            pocket_cutters.append(solid_box(cq, finite_number(pocket.get("xMm")),
                                            finite_number(pocket.get("yMm")),
                                            z0 - 0.5, z1 + 0.5,
                                            finite_number(pocket.get("wMm")),
                                            finite_number(pocket.get("lMm"))))
        for opening in plate.get("openings") or []:
            opening_cutters.append(solid_profile(cq, opening.get("points") or [], z0 - 0.5, z1 + 0.5,
                                                 warnings, plate["name"] + " 让位轮廓"))
        solid = cut_groups(solid, [hole_cutters, counterbore_cutters, thread_cutters,
                                   pocket_cutters, opening_cutters], warnings, plate["name"])
        components.append({
            "id": "plate-" + plate["id"],
            "role": plate["role"],
            "name": plate["name"],
            "category": CATEGORY_BY_ROLE.get(plate["role"], "plate"),
            "color": PART_ROLE_COLORS.get(plate["role"], PART_COLORS.get("plate", "#7f8c9b")),
            "shape": solid,
            "standard": False,
            "visible": True,
            "opacity": 1.0,
            "explode": {"xMm": 0.0, "yMm": 0.0,
                        "zMm": round_number((finite_number(plate.get("z0Mm")) + finite_number(plate.get("z1Mm"))) / 2.0
                                            - plan["layout"]["heightMm"] / 2.0, 2) * 0.3},
        })
    return components


def build_die_insert(cq, plan, warnings):
    insert = plan["dieInsert"]
    z0 = finite_number(insert.get("z0Mm"))
    z1 = finite_number(insert.get("z1Mm"))
    solid = solid_box(cq, 0.0, 0.0, z0, z1, finite_number(insert.get("wMm")), finite_number(insert.get("lMm")))
    opening_cutters = []
    hole_cutters = []
    thread_cutters = []
    relief_cutters = []
    # 漏料斜度：刃口段（上 1/3 厚度）保持直壁，其余落料口/孔沿高度外扩形成背锥，
    # 让废料下落顺畅也符合线切割锥度加工的常见做法。
    land_height = min(max((z1 - z0) / 3.0, 2.0), (z1 - z0) * 0.5)
    relief_taper = min(1.2, max(0.4, (z1 - z0) * 0.012))
    land_z1 = z1 - land_height
    for opening in insert.get("openings") or []:
        points = opening.get("points") or []
        opening_cutters.append(solid_profile(cq, points, z0 - 0.5, z1 + 0.5,
                                             warnings, "凹模落料口"))
        if land_z1 > z0 + 0.5:
            relief_cutters.append(solid_profile(cq, expand_outline(points, relief_taper),
                                                z0 - 0.5, land_z1, warnings,
                                                "凹模漏料斜度"))
    for hole in insert.get("holes") or []:
        hole_cutters.append(hole_cutter(cq, hole, z0, z1))
        if land_z1 > z0 + 0.5:
            diameter = finite_number(hole.get("diameterMm"), 0.0)
            if diameter > 0:
                relief_cutters.append(solid_cylinder(cq, finite_number(hole.get("xMm")),
                                                     finite_number(hole.get("yMm")),
                                                     z0 - 0.5, land_z1,
                                                     (diameter + 2.0 * relief_taper) / 2.0))
    for thread in insert.get("threads") or []:
        diameter = finite_number(thread.get("diameterMm"))
        depth = finite_number(thread.get("depthMm"), 16.0)
        thread_cutters.append(solid_cylinder(cq, finite_number(thread.get("xMm")),
                                             finite_number(thread.get("yMm")),
                                             z0 - 0.5, z0 + depth, diameter / 2.0))
    solid = cut_groups(solid, [hole_cutters, thread_cutters, opening_cutters, relief_cutters], warnings, "凹模镶块")
    return {
        "id": "die-insert",
        "name": insert.get("name") or "凹模镶块",
        "category": "die",
        "color": PART_COLORS.get("die", "#5a7d8c"),
        "shape": solid,
        "standard": False,
        "visible": True,
        "opacity": 1.0,
        "explode": {"xMm": 0.0, "yMm": 0.0, "zMm": -20.0},
    }


def build_punches(cq, plan, warnings):
    components = []
    for punch in plan.get("punches") or []:
        z0 = finite_number(punch.get("z0Mm"))
        z1 = finite_number(punch.get("z1Mm"))
        if punch.get("kind") == "blank":
            solid = solid_profile(cq, punch.get("profile") or [], z0, z1, warnings, "落料凸模")
            cutting = [hole_cutter(cq, hole, z0, z1) for hole in punch.get("holes") or []]
            cutting.extend(solid_profile(cq, entry["points"], z0 - 0.5, z1 + 0.5, warnings, "凸凹模冲孔刃口")
                           for entry in punch.get("openings") or [])
            solid = cut_groups(solid, [cutting], warnings, "凸凹模冲孔刃口")
            if not shape_usable(solid) or len(solid.Solids()) != 1:
                raise AssemblyError("凸凹模刃口分裂或退化，请核实轮廓、孔距和单边间隙")
        elif punch.get("kind") == "profile":
            solid = solid_profile(cq, punch.get("profile") or [], z0, z1, warnings,
                                  "异形冲孔凸模 " + str(punch.get("id")))
            if solid is None:
                diameter = max(finite_number(punch.get("widthMm")), finite_number(punch.get("heightMm")), 2.0)
                solid = solid_cylinder(cq, finite_number(punch.get("xMm")), finite_number(punch.get("yMm")),
                                       z0, z1, diameter / 2.0)
        else:
            diameter = finite_number(punch.get("diameterMm"))
            center_x = finite_number(punch.get("xMm"))
            center_y = finite_number(punch.get("yMm"))
            head_diameter = finite_number(punch.get("headDiameterMm"), diameter + 6.0)
            head_height = finite_number(punch.get("headHeightMm"), 6.0)
            shaft = solid_cylinder(cq, center_x, center_y, z0 + head_height, z1, diameter / 2.0)
            head = solid_cylinder(cq, center_x, center_y, z0, z0 + head_height, head_diameter / 2.0)
            solid = shaft.fuse(head)
            if not shape_usable(solid) or len(solid.Solids()) != 1:
                raise AssemblyError("冲头 " + str(punch.get("id")) + " 头部融合失败")
        components.append({
            "id": str(punch.get("id")),
            "name": punch.get("name") or punch.get("id"),
            "category": "punch",
            "punchKind": str(punch.get("kind") or "hole"),
            "color": PART_COLORS.get("punch", "#c08a4a"),
            "shape": solid,
            "standard": False,
            "visible": True,
            "opacity": 1.0,
            "explode": {"xMm": 0.0, "yMm": 0.0, "zMm": -24.0 if punch.get("mount") == "lower" else 24.0},
        })
    return components


def build_standard_components(cq, plan, warnings):
    """
    导向件/弹簧/紧固件统一走 hmold_standard_parts 真实标准件几何；
    标准件库不可用或规格无法解析时退回简化圆柱并明确 dataQuality=approximate
    """
    components = []
    guides = plan.get("guides") or {}

    def fallback(component_id, name, role, category, color, shape, explode, data_quality="approximate"):
        record = {
            "id": component_id, "name": name, "role": role, "category": category,
            "color": color, "shape": shape, "standard": True, "visible": True,
            "opacity": 1.0, "explode": explode,
        }
        if detail_lib is not None:
            detail_lib.default_metadata(record, data_quality=data_quality)
        return record

    for index, post in enumerate(guides.get("posts") or []):
        diameter = finite_number(post.get("diameterMm"), 25.0)
        model_diameter = finite_number(post.get("modelShaftDiaMm"), diameter)
        span = finite_number(post.get("z1Mm"), 0.0) - finite_number(post.get("z0Mm"), 0.0)
        fixed_length = finite_number(post.get("fixedLengthMm"), min(40.0, span * 0.55))
        if not 0 < fixed_length < span:
            raise ValueError("导柱固定段长度与下模座不匹配")
        component = None
        if detail_lib is not None:
            component, error = detail_lib.standard_component(
                cq, "guide-post", {"guideDiaMm": diameter, "lengthMm": span},
                "guide-post-" + str(index + 1), "导柱 Φ" + str(round_number(diameter, 1)),
                "guide-post", PART_COLORS.get("guide", "#9aa6b2"),
                finite_number(post.get("xMm")), finite_number(post.get("yMm")),
                finite_number(post.get("z0Mm")), finite_number(post.get("z1Mm")),
                fit="H7/g6", data_quality="library",
                overrides={"fixedDiaMm": diameter, "guideDiaMm": model_diameter, "fixedLengthMm": fixed_length})
        if component is None:
            if detail_lib is not None:
                warnings.append("导柱标准件库回退简化几何：" + str(error))
            x, y, z = post["xMm"], post["yMm"], post["z0Mm"]
            fixed = solid_cylinder(cq, x, y, z, z + fixed_length, diameter / 2.0)
            solid = fixed.fuse(solid_cylinder(cq, x, y, z + fixed_length, post["z1Mm"], model_diameter / 2.0))
            component = fallback("guide-post-" + str(index + 1), "导柱 Φ" + str(round_number(diameter, 1)),
                                 "guide-post", "guide", PART_COLORS.get("guide", "#9aa6b2"), solid,
                                 {"xMm": 0.0, "yMm": 0.0, "zMm": 30.0})
        components.append(component)
    for index, bushing in enumerate(guides.get("bushings") or []):
        outer = finite_number(bushing.get("outerDiameterMm"), 40.0)
        inner = finite_number(bushing.get("innerDiameterMm"), outer - 8.0)
        model_bore = finite_number(bushing.get("modelBoreDiaMm"), inner)
        component = None
        if detail_lib is not None:
            component, error = detail_lib.standard_component(
                cq, "guide-bushing",
                {"boreMm": inner, "outerDiaMm": outer, "flangeDiaMm": outer + 12.0,
                 "lengthMm": finite_number(bushing.get("z1Mm")) - finite_number(bushing.get("z0Mm"))},
                "guide-bushing-" + str(index + 1), "导套 Φ" + str(round_number(outer, 1)),
                "guide-bushing", PART_COLORS.get("guide", "#9aa6b2"),
                finite_number(bushing.get("xMm")), finite_number(bushing.get("yMm")),
                finite_number(bushing.get("z0Mm")), finite_number(bushing.get("z1Mm")),
                fit="H7/r6", data_quality="library", flip_x=True,
                overrides={"boreMm": model_bore, "flangeHeightMm": bushing["flangeHeightMm"]})
        if component is None:
            if detail_lib is not None:
                warnings.append("导套标准件库回退简化几何：" + str(error))
            solid = solid_tube(cq, finite_number(bushing.get("xMm")), finite_number(bushing.get("yMm")),
                               finite_number(bushing.get("z0Mm")), finite_number(bushing.get("z1Mm")),
                               outer / 2.0, model_bore / 2.0)
            component = fallback("guide-bushing-" + str(index + 1), "导套 Φ" + str(round_number(outer, 1)),
                                 "guide-bushing", "guide", PART_COLORS.get("guide", "#9aa6b2"), solid,
                                 {"xMm": 0.0, "yMm": 0.0, "zMm": 40.0})
        components.append(component)
    for spring in plan.get("springs") or []:
        outer = finite_number(spring.get("outerDiameterMm"), 30.0)
        inner = finite_number(spring.get("innerDiameterMm"), outer * 0.5)
        wire = max(1.0, (outer - inner) / 2.0)
        component = None
        if detail_lib is not None:
            component, error = detail_lib.standard_component(
                cq, "die-spring",
                {"outerDiaMm": outer, "wireDiaMm": wire,
                 "freeLengthMm": finite_number(spring.get("freeLengthMm"), 60.0)},
                str(spring.get("id")), "模具弹簧 Φ" + str(round_number(outer, 1)),
                "spring", PART_COLORS.get("spring", "#a9b4bf"),
                finite_number(spring.get("xMm")), finite_number(spring.get("yMm")),
                finite_number(spring.get("z0Mm")), finite_number(spring.get("z1Mm")),
                fit="H9/h8", data_quality="library")
        if component is None:
            if detail_lib is not None:
                warnings.append("弹簧标准件库回退简化几何：" + str(error))
            solid = solid_tube(cq, finite_number(spring.get("xMm")), finite_number(spring.get("yMm")),
                               finite_number(spring.get("z0Mm")), finite_number(spring.get("z1Mm")),
                               outer / 2.0, inner / 2.0)
            component = fallback(str(spring.get("id")), "模具弹簧 Φ" + str(round_number(outer, 1)),
                                 "spring", "spring", PART_COLORS.get("spring", "#a9b4bf"), solid,
                                 {"xMm": 0.0, "yMm": 0.0, "zMm": 26.0})
        components.append(component)
    fasteners = plan.get("fasteners") or {}
    screw_groups = [("screw-lower-", fasteners.get("screws") or [], True),
                    ("screw-upper-", fasteners.get("upperScrews") or [], False)]
    for prefix, screws, flip in screw_groups:
        for index, screw in enumerate(screws):
            diameter = finite_number(screw.get("diameterMm"), 10.0)
            if screw.get("module") == "lower" or flip:
                z0 = finite_number(screw.get("z0Mm"))
                z1 = z0 + finite_number(screw.get("lengthMm"), 40.0)
            else:
                z1 = finite_number(screw.get("z1Mm"))
                z0 = z1 - finite_number(screw.get("lengthMm"), 40.0)
            component = None
            if detail_lib is not None:
                component, error = detail_lib.standard_component(
                    cq, "socket-screw",
                    {"diameterMm": diameter, "lengthMm": finite_number(screw.get("lengthMm"), 40.0)},
                    str(screw.get("id") or (prefix + str(index + 1))),
                    "内六角螺钉 M" + str(round_number(diameter, 1)), "screw", PART_COLORS.get("fastener", "#7d8794"),
                    finite_number(screw.get("xMm")), finite_number(screw.get("yMm")), z0, z1,
                    fit="6H/6g", data_quality="library", flip_x=bool(flip))
            if component is None:
                if detail_lib is not None:
                    warnings.append("螺钉标准件库回退简化几何：" + str(error))
                head_diameter = finite_number(screw.get("headDiameterMm"), 18.0)
                head_depth = finite_number(screw.get("headDepthMm"), 11.0)
                center_x = finite_number(screw.get("xMm"))
                center_y = finite_number(screw.get("yMm"))
                head = solid_cylinder(cq, center_x, center_y, z0, z0 + head_depth, head_diameter / 2.0)
                shaft = solid_cylinder(cq, center_x, center_y, z0 + head_depth, z1, diameter / 2.0)
                try:
                    solid = head.fuse(shaft)
                except Exception:
                    solid = shaft
                component = fallback(str(screw.get("id") or (prefix + str(index + 1))),
                                     "内六角螺钉 M" + str(round_number(diameter, 1)),
                                     "screw", "fastener", PART_COLORS.get("fastener", "#7d8794"), solid,
                                     {"xMm": 0.0, "yMm": 0.0, "zMm": 12.0})
            components.append(component)
    dowel_groups = [fasteners.get("dowels") or [], fasteners.get("upperDowels") or []]
    for group_index, dowels in enumerate(dowel_groups):
        for index, dowel in enumerate(dowels):
            diameter = finite_number(dowel.get("diameterMm"), 8.0)
            z0 = finite_number(dowel.get("z0Mm"))
            z1 = finite_number(dowel.get("z1Mm"))
            component = None
            if detail_lib is not None:
                component, error = detail_lib.standard_component(
                    cq, "dowel-pin", {"diameterMm": diameter, "lengthMm": max(1.0, z1 - z0)},
                    str(dowel.get("id") or ("dowel-" + str(group_index) + "-" + str(index + 1))),
                    "圆柱销 Φ" + str(round_number(diameter, 1)), "dowel", PART_COLORS.get("fastener", "#7d8794"),
                    finite_number(dowel.get("xMm")), finite_number(dowel.get("yMm")), z0, z1,
                    fit="H7/m6", data_quality="library")
            if component is None:
                if detail_lib is not None:
                    warnings.append("圆柱销标准件库回退简化几何：" + str(error))
                solid = solid_cylinder(cq, finite_number(dowel.get("xMm")), finite_number(dowel.get("yMm")),
                                       z0, z1, diameter / 2.0)
                component = fallback(str(dowel.get("id") or ("dowel-" + str(group_index) + "-" + str(index + 1))),
                                     "圆柱销 Φ" + str(round_number(diameter, 1)),
                                     "dowel", "fastener", PART_COLORS.get("fastener", "#7d8794"), solid,
                                     {"xMm": 0.0, "yMm": 0.0, "zMm": 10.0})
            components.append(component)
    for index, bolt in enumerate(fasteners.get("stripperBolts") or []):
        diameter = finite_number(bolt.get("diameterMm"), 12.0)
        head_diameter = finite_number(bolt.get("headDiameterMm"), 20.0)
        head_depth = finite_number(bolt.get("headDepthMm"), 12.0)
        z_top = finite_number(bolt.get("z1Mm"))
        z_bottom = finite_number(bolt.get("z0Mm"))
        center_x = finite_number(bolt.get("xMm"))
        center_y = finite_number(bolt.get("yMm"))
        shoulder = bolt["shoulderDiameterMm"]
        thread_top = z_bottom + bolt["engagementMm"]
        component, error = detail_lib.standard_component(
            cq, "stripper-bolt", {"diameterMm": diameter}, bolt["id"], "卸料螺钉 M" + str(int(diameter)),
            "stripper-bolt", PART_COLORS["fastener"], center_x, center_y, z_bottom, z_top,
            fit="6H/6g", data_quality="parametric",
            overrides={"shoulderLengthMm": z_top - head_depth - thread_top,
                       "shoulderDiaMm": shoulder, "headDiaMm": head_diameter, "headHeightMm": head_depth,
                       "spec": f"M{diameter:g} × {z_top - z_bottom:g}，肩径 Φ{shoulder:g}（配作）"})
        if component is None:
            raise AssemblyError("无法生成带肩卸料螺钉：" + str(error))
        components.append(component)
    return components


def load_product_shape(cq, product_step_path, warnings):
    if not product_step_path or not isinstance(product_step_path, str) or not os.path.isfile(product_step_path):
        return None
    try:
        return cq.importers.importStep(product_step_path).val()
    except Exception as exc:
        warnings.append("产品实体 STEP 读取失败，条料按展开轮廓拉伸：" + str(exc)[:160])
        return None


def build_strip(cq, plan, design, analysis, product_shape, warnings):
    strip_info = plan.get("strip") or {}
    layout = plan["layout"]
    part = design_part(design)
    outline = product_outline_of(analysis, part)
    holes = product_holes_of(analysis)
    openings = product_openings_of(analysis)
    material_thickness = layout["materialThicknessMm"]
    z0 = finite_number(strip_info.get("z0Mm"))
    z1 = finite_number(strip_info.get("z1Mm"))
    mode = str(strip_info.get("mode") or "none")
    if mode == "none" and product_shape is not None:
        try:
            shape = product_shape
            box = shape.BoundingBox()
            center_z = box.zmin + box.zlen / 2.0
            placed = shape.translate(cq.Vector(0, 0, z0 + material_thickness / 2.0 - center_z))
            return {
                "id": "strip-1",
                "name": "落料件 / 工件",
                "category": "strip",
                "color": PART_COLORS.get("strip", "#d9a441"),
                "shape": placed,
                "standard": False,
                "visible": True,
                "opacity": 1.0,
                "explode": {"xMm": 0.0, "yMm": 0.0, "zMm": 0.0},
            }
        except Exception as exc:
            warnings.append("产品实体放置失败，落料件按展开轮廓拉伸：" + str(exc)[:140])
    if mode != "none":
        width = max(finite_number(strip_info.get("widthMm"), 120.0), 20.0)
        pitch = max(finite_number(strip_info.get("pitchMm"), 100.0), 20.0)
        length = max(pitch * 3.0, 60.0)
        solid = solid_box(cq, 0.0, 0.0, z0, z1, length, width)
        profile_cutters = [solid_profile(cq, outline, z0 - 0.5, z1 + 0.5, warnings, "条料落料口")]
        hole_cutters = [hole_cutter(cq, hole, z0, z1) for hole in holes]
        opening_cutters = [solid_profile(cq, opening.get("points") or [], z0 - 0.5, z1 + 0.5,
                                         warnings, "条料异形开口")
                           for opening in openings if opening.get("shape") != "circle"]
        pilot_cutters = []
        for stage in (-1, 0, 1):
            for side in (-1, 1):
                pilot_cutters.append(solid_cylinder(cq, stage * pitch, side * width / 4.0,
                                                    z0 - 0.5, z1 + 0.5, 3.0))
        solid = cut_groups(solid, [profile_cutters, hole_cutters, opening_cutters, pilot_cutters], warnings, "条料")
        return {
            "id": "strip-1",
            "name": "条料（排样 " + ("单排" if mode == "single-row" else "双排") + "）",
            "category": "strip",
            "color": PART_COLORS.get("strip", "#d9a441"),
            "shape": solid,
            "standard": False,
            "visible": True,
            "opacity": 1.0,
            "explode": {"xMm": 0.0, "yMm": 0.0, "zMm": 0.0},
        }
    solid = solid_profile(cq, outline, z0, z1, warnings, "落料件")
    cutters = [hole_cutter(cq, hole, z0, z1) for hole in holes]
    cutters.extend([solid_profile(cq, opening.get("points") or [], z0, z1, warnings, "落料件异形开口")
                    for opening in openings if opening.get("shape") != "circle"])
    solid = cut_many(solid, cutters, warnings, "落料件")
    return {
        "id": "strip-1",
        "name": "落料件 / 工件",
        "category": "strip",
        "color": PART_COLORS.get("strip", "#d9a441"),
        "shape": solid,
        "standard": False,
        "visible": True,
        "opacity": 1.0,
        "explode": {"xMm": 0.0, "yMm": 0.0, "zMm": 0.0},
    }


def build_machining_components(cq, plan, design, analysis, warnings):
    started = time.time()
    components = []
    components.extend(build_plate_solids(cq, plan, warnings))
    components.append(build_die_insert(cq, plan, warnings))
    components.extend(build_punches(cq, plan, warnings))
    components.extend(build_standard_components(cq, plan, warnings))
    product_shape = load_product_shape(cq, analysis.get("productStepPath") or analysis.get("productStepPathAbsolute"),
                                       warnings)
    strip_component = build_strip(cq, plan, design, analysis, product_shape, warnings)
    if strip_component:
        components.append(strip_component)
    try:
        replaced = vendor_step.apply_vendor_geometries(cq, components, design, warnings)
        if replaced > 0:
            warnings.append("供应商 STEP 几何已替换标准件 " + str(replaced) + " 件")
    except Exception as error:
        warnings.append("供应商 STEP 几何导入失败，保留参数化几何：" + str(error)[:160])
    return components, round_number((time.time() - started) * 1000.0, 1)


def shape_volume(shape):
    try:
        props = GProp_GProps()
        BRepGProp.VolumeProperties_s(shape.wrapped, props)
        return float(props.Mass())
    except Exception:
        try:
            return float(shape.Volume())
        except Exception:
            return 0.0


def shape_bbox(shape):
    try:
        box = Bnd_Box()
        BRepBndLib.AddOptimal_s(shape.wrapped, box, False, False)
        bounds = box.Get()
        return {
            "xMin": float(bounds[0]), "yMin": float(bounds[1]), "zMin": float(bounds[2]),
            "xMax": float(bounds[3]), "yMax": float(bounds[4]), "zMax": float(bounds[5]),
            "xMm": float(bounds[3] - bounds[0]), "yMm": float(bounds[4] - bounds[1]),
            "zMm": float(bounds[5] - bounds[2]),
        }
    except Exception:
        try:
            box = shape.BoundingBox()
            return {"xMin": box.xmin, "yMin": box.ymin, "zMin": box.zmin,
                    "xMax": box.xmax, "yMax": box.ymax, "zMax": box.zmax,
                    "xMm": box.xlen, "yMm": box.ylen, "zMm": box.zlen}
        except Exception:
            return {"xMin": 0.0, "yMin": 0.0, "zMin": 0.0, "xMax": 0.0, "yMax": 0.0, "zMax": 0.0,
                    "xMm": 0.0, "yMm": 0.0, "zMm": 0.0}


def tessellate_shape(shape, tolerance, angular=0.5):
    try:
        from solid_check import preview_mesh
    except ImportError as exc:
        raise ImportError("缺少网格校验模块，请同步安装匹配版本的 planb-cadquery。") from exc

    return preview_mesh(shape, tolerance, angular)


def preview_priority_of(component):
    """
    预览裁剪优先级（数字越小越优先保留）：异形冲头最高，其次板件/凹模，
    普通冲头再次，条料之后才是导向/弹簧/紧固件
    """
    category = str(component.get("category") or "other")
    if category == "punch":
        return 0 if str(component.get("punchKind") or "") == "profile" else 3
    rank = {"plate": 1, "die": 2, "strip": 4, "guide": 5, "spring": 6, "fastener": 7}
    return rank.get(category, 8)


def preview_motion_group(component):
    """
    分组只来自装配定义。未建顶出驱动，顶件和产品维持闭模参考位置
    """
    key = component["id"]
    role = component.get("role")
    if role in ("stripper", "blank-holder", "stripper-bolt"):
        return "stripper"
    if role == "spring":
        return "spring"
    if role in ("upper-shoe", "upper-backing", "backing-plate", "punch-holder", "punch-retainer", "guide-bushing"):
        return "upper"
    if key in ("punch-blank", "punch-draw") or key.startswith(("screw-upper-", "dowel-upper-")):
        return "upper"
    if (role in ("lower-shoe", "lower-backing", "die-plate", "guide-post", "ejector", "ejector-pin")
            or key in ("die-insert", "strip-1", "product-ghost")
            or key.startswith(("screw-lower-", "dowel-lower-")) or component.get("punchKind") in ("hole", "profile")):
        return "fixed"
    return ""


def build_preview_records(components, max_parts, max_triangles, warnings):
    ordered = sorted(components, key=lambda item: preview_priority_of(item))
    selected = ordered[:max(1, max_parts)]
    if len(selected) < len(ordered):
        warnings.append("预览零件数 " + str(len(ordered)) + " 超过上限 " + str(max_parts)
                        + "，已按 异形冲头/板件/凹模/普通冲头/条料/导向/弹簧/紧固件 优先级保留 "
                        + str(len(selected)) + " 件（逐件 STEP 与明细完整）")
    tolerance = 0.15
    angular = 0.5
    best = None
    for attempt in range(3):
        records = []
        total = 0
        for component in selected:
            try:
                points, indices = tessellate_shape(component.get("projectionShape", component["shape"]), tolerance, angular)
            except Exception as exc:
                warnings.append("零件 " + component["name"] + " 三角化失败：" + str(exc)[:120])
                continue
            triangle_count = len(indices) // 3
            if triangle_count <= 0:
                continue
            total += triangle_count
            records.append({
                "id": component["id"],
                "name": component["name"],
                "role": component.get("role") or ("punch" if component["category"] == "punch" else ""),
                "motionGroup": preview_motion_group(component),
                "category": component["category"],
                "color": component["color"],
                "visible": bool(component.get("visible", True)),
                "opacity": round_number(component.get("opacity", 1.0), 2),
                "explode": component.get("explode") or {"xMm": 0.0, "yMm": 0.0, "zMm": 0.0},
                "mesh": {"vertices": points, "indices": indices},
            })
        if best is None or total <= max_triangles or total < best["triangles"]:
            best = {"records": records, "triangles": total, "tolerance": tolerance}
        if MIN_PREVIEW_TRIANGLES <= total <= max_triangles:
            break
        if total > max_triangles:
            tolerance *= 2.0
            angular *= 1.35
        elif attempt == 0:
            tolerance *= 0.5
            angular *= 0.65
        else:
            break
    records = best["records"]
    total = best["triangles"]
    if total > max_triangles:
        # 保留优先零件的完整网格，逐面抽样会把封闭曲面变成破面。
        removed = []
        while records and total > max_triangles:
            part = records.pop()
            removed.append(part["id"])
            total -= len(part["mesh"]["indices"]) // 3
        warnings.append("预览三角预算不足，未显示 " + str(len(removed)) + " 件，详见完整 STEP。"
                        + "、".join(removed[:12]))
    if total < MIN_PREVIEW_TRIANGLES:
        warnings.append("预览三角总量仅 " + str(total) + " 个，低于建议的 " + str(MIN_PREVIEW_TRIANGLES)
                        + " 个，网格精度可能不足")
    return records, total


def sanitize_part_id(value):
    cleaned = re.sub(r"[^0-9A-Za-z._-]+", "-", str(value or "")).strip("-._")
    return cleaned[:64] or "part"


def export_parts_and_manifest(cq, components, parts_dir, warnings):
    ensure_directory(parts_dir)
    manifest_parts = []
    file_entries = []
    for component in components:
        file_name = sanitize_part_id(component["id"]) + ".step"
        file_path = os.path.join(parts_dir, file_name)
        written = False
        try:
            cq.exporters.export(component["shape"], file_path)
            written = os.path.isfile(file_path) and os.path.getsize(file_path) > 100
        except Exception as exc:
            warnings.append("零件 " + component["name"] + " 逐件 STEP 导出失败：" + str(exc)[:160])
        if not written:
            warnings.append("零件 " + component["name"] + " 的逐件 STEP 为空，已跳过文件登记")
        bbox = shape_bbox(component["shape"])
        manifest_parts.append({
            **projection_record(cq, component, parts_dir, file_name, warnings),
            "id": component["id"],
            "name": component["name"],
            "category": component["category"],
            "color": component["color"],
            "file": ("parts/" + file_name) if written else None,
            "bbox": {"xMm": round_number(bbox["xMm"], 2), "yMm": round_number(bbox["yMm"], 2),
                     "zMm": round_number(bbox["zMm"], 2)},
            "volumeMm3": round_number(shape_volume(component["shape"]), 2),
            "standard": bool(component.get("standard")),
        })
        if written:
            file_entries.append({"id": component["id"], "name": component["name"],
                                 "file": os.path.abspath(file_path)})
    return {"schema": SCHEMA_MANIFEST, "parts": manifest_parts}, file_entries


def write_xcaf_assembly_step(cq, components, name, path, warnings):
    if not components:
        raise AssemblyError("没有零件可写入 XCAF 装配 STEP")
    doc = TDocStd_Document(TCollection_ExtendedString("MDTV-XCAF"))
    shape_tool = XCAFDoc_DocumentTool.ShapeTool_s(doc.Main())
    color_tool = XCAFDoc_DocumentTool.ColorTool_s(doc.Main())
    root = shape_tool.NewShape()
    TDataStd_Name.Set_s(root, TCollection_ExtendedString("iuniva 五金模具 " + str(name)))
    colors = {}
    failed = 0
    for component in components:
        try:
            label = shape_tool.AddShape(component["shape"].wrapped, False)
            TDataStd_Name.Set_s(label, TCollection_ExtendedString(component["name"]))
            color_hex = str(component.get("color") or "#7f8c9b").lstrip("#")
            if color_hex not in colors:
                colors[color_hex] = Quantity_Color(int(color_hex[0:2], 16) / 255.0,
                                                   int(color_hex[2:4], 16) / 255.0,
                                                   int(color_hex[4:6], 16) / 255.0, Quantity_TOC_RGB)
            color_tool.SetColor(label, colors[color_hex], XCAFDoc_ColorType.XCAFDoc_ColorGen)
            shape_tool.AddComponent(root, label, cq.Location(cq.Vector(0, 0, 0)).wrapped)
        except Exception as exc:
            failed += 1
            warnings.append("零件 " + str(component.get("name")) + " 写入 XCAF 失败：" + str(exc)[:140])
    if failed == len(components):
        raise AssemblyError("所有零件都写入 XCAF 失败")
    try:
        shape_tool.UpdateAssemblies()
    except Exception as exc:
        warnings.append("XCAF 装配更新失败：" + str(exc)[:140])
    writer = STEPCAFControl_Writer()
    writer.SetColorMode(True)
    writer.SetNameMode(True)
    try:
        Interface_Static.SetCVal_s("write.step.unit", "MM")
    except Exception:
        pass
    if writer.Transfer(doc, STEPControl_StepModelType.STEPControl_AsIs) is not True:
        raise AssemblyError("XCAF 文档转到 STEP 写出器失败")
    status = writer.Write(path)
    if not os.path.isfile(path) or os.path.getsize(path) < 500:
        raise AssemblyError("XCAF 装配 STEP 写出为空（" + str(status) + "）")
    restore_step_utf8(path, [component["name"] for component in components], warnings)
    return path


def restore_step_utf8(path, component_names, warnings):
    """
    OCC 写 STEP 时把 UTF-8 名称按 latin-1 写，这里还原；失败则退化为注释补充
    """
    try:
        with open(path, "rb") as handle:
            raw = handle.read()
        text = raw.decode("utf-8")
        recovered = text.encode("latin-1").decode("utf-8")
        with open(path, "w", encoding="utf-8") as handle:
            handle.write(recovered)
        return True
    except (UnicodeDecodeError, UnicodeEncodeError) as exc:
        warnings.append("STEP 中文名按 UTF-8 还原失败，改用注释补充零件名：" + str(exc)[:120])
    except Exception as exc:
        warnings.append("STEP 中文名还原异常：" + str(exc)[:120])
    try:
        with open(path, "r", encoding="utf-8", errors="replace") as handle:
            text = handle.read()
        names = [str(item or "").strip() for item in component_names if str(item or "").strip()]
        legend = "/* 组件名称（UTF-8 注释）：" + "；".join(names[:120]) + " */\n"
        if "DATA;" in text:
            text = text.replace("DATA;", "DATA;\n" + legend, 1)
            with open(path, "w", encoding="utf-8") as handle:
                handle.write(text)
            return True
    except Exception as exc:
        warnings.append("STEP 中文名注释补充也失败：" + str(exc)[:120])
    return False


def export_stl(cq, shapes, path):
    compound = cq.Compound.makeCompound(shapes) if len(shapes) > 1 else shapes[0]
    if not compound.exportStl(path, tolerance=0.04, angularTolerance=0.28, relative=False):
        raise AssemblyError("STL 网格导出失败")


def collect_projected_edges(shape, deflection=0.35):
    polylines = []
    try:
        explorer = TopExp_Explorer(shape, TopAbs_EDGE)
        while explorer.More():
            edge = TopoDS.Edge_s(explorer.Current())
            explorer.Next()
            try:
                curve = BRepAdaptor_Curve(edge)
                discretizer = GCPnts_QuasiUniformDeflection(curve, deflection)
                if discretizer.IsDone() and discretizer.NbPoints() >= 2:
                    points = []
                    for index in range(1, discretizer.NbPoints() + 1):
                        point = discretizer.Value(index)
                        points.append((point.X(), point.Y()))
                    polylines.append(points)
            except Exception:
                continue
    except Exception:
        return polylines
    return polylines


def escape_xml(value):
    return (str(value or "").replace("&", "&amp;").replace("<", "&lt;")
            .replace(">", "&gt;").replace('"', "&quot;"))


def write_polylines_svg(polylines, name, layout, part_count, path):
    points = [point for polyline in polylines for point in polyline]
    if not points:
        raise AssemblyError("HLR 投影没有可用线段")
    min_x = min(point[0] for point in points)
    max_x = max(point[0] for point in points)
    min_y = min(point[1] for point in points)
    max_y = max(point[1] for point in points)
    padding = 34.0
    header = 52.0
    footer = 28.0
    width = max(360.0, (max_x - min_x) + padding * 2.0)
    height = max(280.0, (max_y - min_y) + padding * 2.0 + header + footer)
    offset_x = padding - min_x
    offset_y = padding + header - min_y
    body = []
    for polyline in polylines:
        if len(polyline) < 2:
            continue
        commands = []
        for index, point in enumerate(polyline):
            command = "M" if index == 0 else "L"
            commands.append(command + " " + str(round_number(point[0] + offset_x, 2)) + " "
                            + str(round_number(point[1] + offset_y, 2)))
        body.append('<path d="' + " ".join(commands) + '" fill="none" stroke="#33415a" stroke-width="0.55"'
                    + ' stroke-linecap="round"/>')
    title = escape_xml(name) + " · 五金模具三维装配等轴测图"
    subtitle = ("模架 " + str(round_number(layout["widthMm"], 1)) + " × " + str(round_number(layout["lengthMm"], 1))
                + " × " + str(round_number(layout["heightMm"], 1)) + " mm · 零件 " + str(part_count)
                + " 件 · 下模座底面 Z=0 · 可见轮廓投影")
    svg = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + str(round_number(width, 2)) + " "
           + str(round_number(height, 2)) + '" width="' + str(round_number(width, 2)) + '" height="'
           + str(round_number(height, 2)) + '" font-family="Noto Sans SC, PingFang SC, Microsoft YaHei, sans-serif">'
           + '<rect x="0" y="0" width="' + str(round_number(width, 2)) + '" height="'
           + str(round_number(height, 2)) + '" fill="#f8fafc"/>'
           + '<text x="' + str(round_number(padding, 2)) + '" y="26" font-size="15" font-weight="600" fill="#0b1526">'
           + title + '</text>'
           + '<text x="' + str(round_number(padding, 2)) + '" y="45" font-size="11" fill="#5b6b80">'
           + escape_xml(subtitle) + '</text>'
           + "".join(body)
           + '<text x="' + str(round_number(padding, 2)) + '" y="' + str(round_number(height - 10, 2))
           + '" font-size="10" fill="#7a8798">等轴测图：按实体棱线投影，加工级装配示意，不替代正式装配图</text>'
           + '</svg>')
    with open(path, "w", encoding="utf-8") as handle:
        handle.write(svg)
    return path


def build_hlr_isometric_svg(cq, components, name, layout, path, warnings, timings):
    started = time.time()
    wrote = False
    try:
        shapes = [component.get("projectionShape", component["shape"]) for component in components if component.get("shape") is not None]
        if not shapes:
            raise AssemblyError("没有实体可用于 HLR 投影")
        compound = cq.Compound.makeCompound(shapes) if len(shapes) > 1 else shapes[0]
        algorithm = HLRBRep_Algo()
        algorithm.Add(compound.wrapped)
        projector = HLRAlgo_Projector(gp_Ax2(gp_Pnt(0.0, 0.0, 0.0), gp_Dir(1.0, -1.0, 1.0)))
        algorithm.Projector(projector)
        algorithm.Update()
        algorithm.Hide()
        extractor = HLRBRep_HLRToShape(algorithm)
        polylines = []
        for candidate in (extractor.VCompound(), extractor.OutLineVCompound()):
            if candidate is None:
                continue
            try:
                if candidate.IsNull():
                    continue
            except Exception:
                pass
            polylines.extend(collect_projected_edges(candidate, 0.35))
        if not polylines:
            raise AssemblyError("HLR 投影没有生成可见线")
        write_polylines_svg(polylines, name, layout, len(components), path)
        wrote = True
    except Exception as exc:
        warnings.append("HLR 等轴测投影失败，退回包围盒示意投影：" + str(exc)[:200])
    finally:
        timings["hlrMs"] = timings.get("hlrMs", 0.0) + (time.time() - started) * 1000.0
    if wrote:
        return os.path.abspath(path)
    try:
        min_x = min(shape_bbox(item["shape"])["xMin"] for item in components)
        max_x = max(shape_bbox(item["shape"])["xMax"] for item in components)
        min_y = min(shape_bbox(item["shape"])["yMin"] for item in components)
        max_y = max(shape_bbox(item["shape"])["yMax"] for item in components)
        padding = 40.0
        width = max(320.0, (max_x - min_x) + padding * 2.0)
        height = max(220.0, (max_y - min_y) + padding * 2.0 + 50.0)
        svg = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + str(round_number(width, 2)) + " "
               + str(round_number(height, 2)) + '" width="' + str(round_number(width, 2)) + '" height="'
               + str(round_number(height, 2)) + '"><rect width="100%" height="100%" fill="#f8fafc"/>'
               + '<text x="20" y="30" font-size="14" fill="#0b1526">' + escape_xml(name)
               + ' · 三维装配等轴测图（降级示意）</text>'
               + '<text x="20" y="50" font-size="11" fill="#5b6b80">轮廓投影不可用，仅显示模架外形轮廓 · 零件 '
               + str(len(components)) + " 件</text>"
               + '<rect x="' + str(round_number(padding, 2)) + '" y="' + str(round_number(50 + padding, 2))
               + '" width="' + str(round_number(max(10.0, width - padding * 2.0), 2)) + '" height="'
               + str(round_number(max(10.0, height - 50.0 - padding * 2.0), 2))
               + '" fill="none" stroke="#33415a" stroke-width="1"/></svg>')
        with open(path, "w", encoding="utf-8") as handle:
            handle.write(svg)
        return os.path.abspath(path)
    except Exception as exc:
        warnings.append("等轴测 SVG 降级投影也失败：" + str(exc)[:160])
        return None


def pair_min_distance(shape_a, shape_b):
    try:
        distance = BRepExtrema_DistShapeShape(shape_a.wrapped, shape_b.wrapped)
        distance.Perform()
        if not distance.IsDone():
            return None
        value = finite_number(distance.Value(), None)
        return value if value is not None and value >= 0.0 else None
    except Exception:
        return None


def bbox_gap_of(shape_a, shape_b):
    """
    包围盒间隙（下界）：复杂轮廓/布尔体精确距离失败时用于降级判定
    """
    try:
        box_a = shape_bbox(shape_a)
        box_b = shape_bbox(shape_b)
        for box in (box_a, box_b):
            if any(not math.isfinite(n) for n in box.values()) or min(box["xMm"], box["yMm"], box["zMm"]) <= 0:
                return None
    except Exception:
        return None
    dx = max(box_a["xMin"] - box_b["xMax"], box_b["xMin"] - box_a["xMax"], 0.0)
    dy = max(box_a["yMin"] - box_b["yMax"], box_b["yMin"] - box_a["yMax"], 0.0)
    dz = max(box_a["zMin"] - box_b["zMax"], box_b["zMin"] - box_a["zMax"], 0.0)
    return math.sqrt(dx * dx + dy * dy + dz * dz)


def pair_distance(shape_a, shape_b):
    """
    最小距离：优先 BRepExtrema 精确值；失败时退化为包围盒间隙
    返回 (distance, method, exact)
    """
    exact = pair_min_distance(shape_a, shape_b)
    if exact is not None:
        return exact, "exact", True
    gap = bbox_gap_of(shape_a, shape_b)
    if gap is None:
        return None, "unavailable", False
    if gap > 0.02:
        return gap, "bbox", False
    # 包围盒不能证明贴合，求交可确认干涉，未发现干涉时仍需复核距离。
    return 0.0, "bbox-overlap", False


def pair_common_volume(shape_a, shape_b):
    """
    直接测量求交结果，保留零体积与计算失败的区别
    """
    try:
        operation = BRepAlgoAPI_Common(shape_a.wrapped, shape_b.wrapped)
        operation.Build()
        if not operation.IsDone():
            return None
        common = operation.Shape()
        if common is None or common.IsNull():
            return None
        props = GProp_GProps()
        BRepGProp.VolumeProperties_s(common, props)
        volume = float(props.Mass())
        return volume if math.isfinite(volume) and volume >= 0 else None
    except Exception:
        return None


def check_interference(cq, components, pairs, warnings):
    shapes = {component["id"]: component for component in components}
    checked = 0
    expected_contacts = []
    intended_pairs = []
    clear_pairs = []
    unexpected = []
    needs_review = []
    seen = set()
    by_kind = {}
    fallback_pairs = 0
    overlap_unverified = 0
    started = time.time()
    for pair in pairs:
        fit = {}
        if isinstance(pair, dict):
            a_id = str(pair.get("a") or "")
            b_id = str(pair.get("b") or "")
            raw_kind = str(pair.get("kind") or "contact")
            fit = {"maxGapMm": pair.get("expectedGapMm"), "basis": pair.get("basis") or ""}
        else:
            if len(pair) < 2:
                continue
            a_id, b_id = str(pair[0]), str(pair[1])
            raw_kind = str(pair[2]) if len(pair) > 2 else "contact"
            if len(pair) > 3 and isinstance(pair[3], dict):
                fit = pair[3]
        part_a = shapes.get(a_id)
        part_b = shapes.get(b_id)
        if part_a is None or part_b is None:
            needs_review.append({"a": a_id, "b": b_id, "kind": raw_kind,
                                 "reason": "missing-part", "reasonText": "缺少配对零件，无法校核装配关系"})
            continue
        kind = PAIR_ALIASES.get(raw_kind, raw_kind)
        rule = PAIR_RULES.get(kind)
        if rule is None:
            needs_review.append({"a": a_id, "b": b_id, "kind": raw_kind,
                                 "reason": "unknown-kind", "reasonText": "pair 设计意图类别未登记"})
            continue
        checked += 1
        stats = by_kind.setdefault(kind, {"label": rule["label"], "checked": 0, "expected": 0, "unexpected": 0})
        stats["checked"] += 1
        tolerance = {"maxGapMm": rule["maxGapMm"], "maxOverlapMm3": rule["maxOverlapMm3"]}
        basis = str(fit.get("basis") or "")
        if fit.get("maxGapMm") is not None:
            tolerance["maxGapMm"] = finite_number(fit.get("maxGapMm"), rule["maxGapMm"])
            tolerance["basis"] = basis
        max_gap = tolerance.get("maxGapMm")
        # 包围盒间隙是真实距离下界，只能据此排除干涉或确认间隙过大。
        bbox_gap = bbox_gap_of(part_a["shape"], part_b["shape"])
        if bbox_gap is not None and bbox_gap > max(1.0, max_gap or 0.0):
            distance, distance_method, distance_exact = bbox_gap, "bbox", False
        else:
            distance, distance_method, distance_exact = pair_distance(part_a["shape"], part_b["shape"])
        if distance is None:
            needs_review.append({"a": a_id, "b": b_id, "aName": part_a["name"], "bName": part_b["name"],
                                 "kind": kind, "reason": "distance-unavailable",
                                 "reasonText": "精确距离与包围盒距离都不可用"})
            warnings.append("干涉检查无法判定一对（距离计算失败）：" + part_a["name"] + " / " + part_b["name"])
            continue
        if not distance_exact:
            fallback_pairs += 1
        if kind == "clear" and distance > 0.02:
            clear_pairs.append({"a": a_id, "b": b_id, "aName": part_a["name"], "bName": part_b["name"],
                                "kind": kind, "minDistMm": round_number(distance, 3),
                                "expectedGapMm": None, "basis": basis,
                                "method": distance_method, "overlapChecked": True})
            stats["expected"] += 1
            continue
        if distance <= 1e-6 or kind == "clear":
            volume = pair_common_volume(part_a["shape"], part_b["shape"])
            if volume is None:
                overlap_unverified += 1
                needs_review.append({"a": a_id, "b": b_id, "aName": part_a["name"], "bName": part_b["name"],
                                     "kind": kind, "reason": "overlap-unavailable", "reasonText": "公共体积计算失败",
                                     "minDistMm": round_number(distance, 3), "tolerance": tolerance,
                                     "method": distance_method, "overlapChecked": False})
                continue
            if volume > rule["maxOverlapMm3"]:
                entry = {"a": a_id, "b": b_id, "aName": part_a["name"], "bName": part_b["name"],
                         "kind": kind, "kindLabel": rule["label"], "reason": "overlap-beyond-tolerance",
                         "reasonText": "实体重叠体积超过该类别容差",
                         "minDistMm": round_number(distance, 3), "overlapMm3": round_number(volume, 3),
                         "expectedGapMm": tolerance.get("maxGapMm"), "basis": basis,
                         "method": distance_method, "tolerance": tolerance}
                key = (a_id, b_id, "overlap")
                if key not in seen:
                    seen.add(key)
                    unexpected.append(entry)
                    stats["unexpected"] += 1
                    warnings.append("检测到非预期重叠（" + rule["label"] + "）：" + part_a["name"] + " / "
                                    + part_b["name"] + " 重叠体积 " + str(round_number(volume, 2)) + " mm3")
                continue
        if not distance_exact and (max_gap is None or distance <= max_gap + 1e-9):
            needs_review.append({"a": a_id, "b": b_id, "aName": part_a["name"], "bName": part_b["name"],
                                 "kind": kind, "reason": "distance-unavailable",
                                 "reasonText": "仅有包围盒距离下界，无法确认装配间隙",
                                 "method": distance_method, "tolerance": tolerance})
            continue
        if kind == "clear":
            needs_review.append({"a": a_id, "b": b_id, "aName": part_a["name"], "bName": part_b["name"],
                                 "kind": kind, "reason": "clear-pair-touching",
                                 "reasonText": "设计应有间隙，实测距离不超过 0.02 mm，需人工确认",
                                 "minDistMm": round_number(distance, 3), "tolerance": tolerance})
            continue
        if max_gap is None or distance <= max_gap + 1e-9:
            if kind in ("contact",):
                expected_contacts.append({"a": a_id, "b": b_id, "aName": part_a["name"], "bName": part_b["name"],
                                          "minDistMm": round_number(distance, 3), "kind": kind,
                                          "expectedGapMm": max_gap, "basis": basis,
                                          "method": distance_method})
            else:
                intended_pairs.append({"a": a_id, "b": b_id, "aName": part_a["name"], "bName": part_b["name"],
                                       "kind": kind, "kindLabel": rule["label"],
                                       "minDistMm": round_number(distance, 3),
                                       "expectedGapMm": max_gap, "basis": basis,
                                       "method": distance_method,
                                       "tolerance": tolerance})
            stats["expected"] += 1
        else:
            entry = {"a": a_id, "b": b_id, "aName": part_a["name"], "bName": part_b["name"],
                     "kind": kind, "kindLabel": rule["label"], "reason": "gap-beyond-expected-clearance",
                     "reasonText": "最小距离超出装配关系允许间隙（" + str(max_gap) + " mm）"
                                   + ("：" + basis if basis else ""),
                     "minDistMm": round_number(distance, 3), "overlapMm3": 0.0,
                     "expectedGapMm": max_gap, "basis": basis,
                     "method": distance_method, "tolerance": tolerance}
            key = (a_id, b_id, "gap")
            if key not in seen:
                seen.add(key)
                unexpected.append(entry)
                stats["unexpected"] += 1
                warnings.append("配合间隙超出类别容差（" + rule["label"] + "）：" + part_a["name"] + " / "
                                + part_b["name"] + " 最小距离 " + str(round_number(distance, 2)) + " mm，允许 "
                                + str(max_gap) + " mm")
    elapsed = (time.time() - started) * 1000.0
    if unexpected:
        status = "deviation"
    elif needs_review:
        status = "review"
    else:
        status = "ok"
    fallback_text = ""
    if fallback_pairs or overlap_unverified:
        fallback_text = ("（包围盒距离下界 " + str(fallback_pairs) + " 对，公共体积不可用 "
                         + str(overlap_unverified) + " 对）")
    summary_text = ("检查 " + str(checked) + " 对：配合接触 " + str(len(expected_contacts))
                    + " / 配合间隙 " + str(len(intended_pairs)) + " / 应有间隙 " + str(len(clear_pairs))
                    + " / 非预期 " + str(len(unexpected)) + " / 待确认 " + str(len(needs_review))
                    + fallback_text + "；判据：" + INTERFERENCE_CRITERION)
    summary = {
        "checkedPairs": checked,
        "expectedContacts": len(expected_contacts),
        "intendedPairs": len(intended_pairs),
        "clearPairs": len(clear_pairs),
        "unexpected": len(unexpected),
        "needsReview": len(needs_review),
        "status": status,
        "criterion": INTERFERENCE_CRITERION,
        "text": summary_text,
        "byKind": by_kind,
        "fallbackPairs": fallback_pairs,
        "overlapUnverifiedPairs": overlap_unverified,
        "elapsedMs": round_number(elapsed, 0),
    }
    if fallback_pairs > 0:
        warnings.append(str(fallback_pairs) + " 对干涉检查采用包围盒距离下界，已在逐对记录里标注 method")
    if overlap_unverified > 0:
        warnings.append(str(overlap_unverified) + " 对公共体积不可用，已列入待复核清单")
    if needs_review:
        warnings.append(str(len(needs_review)) + " 对干涉检查无法自动判定，已写入 needsReview，需人工确认")
    return {
        "checkedPairs": checked,
        "expectedContacts": expected_contacts,
        "intendedPairs": intended_pairs,
        "clearPairs": clear_pairs,
        "unexpected": unexpected,
        "needsReview": needs_review,
        "summary": summary,
    }


def build_interference_pairs(plan, layout, design):
    """
    按装配关系生成干涉检查对：每对带类别与期望间隙（期望值来自计划里的孔径/配合间隙），
    不是一刀切阈值；真实重叠体积仍由 check_interference 独立判定为 unexpected
    """
    pairs = []
    seen = set()

    def add(a_id, b_id, kind="contact", expected_gap=None, basis=""):
        if not a_id or not b_id or a_id == b_id:
            return
        key = (a_id, b_id, kind)
        if key in seen:
            return
        seen.add(key)
        pairs.append({
            "a": a_id,
            "b": b_id,
            "kind": kind,
            "expectedGapMm": expected_gap,
            "basis": basis,
        })

    # 只有真正贴合的两块板才算接触；卸料板与凹模板之间是材料间隙、与固定板之间是弹簧空间
    add("plate-lower-shoe", "plate-lower-backing", "contact", 0.12, "下垫板贴合面")
    add("plate-lower-backing", "plate-die-plate", "contact", 0.12, "模板贴合面")
    add("plate-punch-retainer", "plate-backing-plate", "contact", 0.12, "模板贴合面")
    add("plate-backing-plate", "plate-upper-shoe", "contact", 0.12, "模板贴合面")
    add("die-insert", "plate-die-plate", "contact", 0.12, "镶块与凹模板框配合 H7/m6")
    add("die-insert", "plate-lower-backing", "contact", 0.12, "镶块底面贴合下垫板")
    for punch in plan.get("punches") or []:
        punch_id = str(punch.get("id"))
        if punch.get("kind") == "blank":
            add(punch_id, "plate-punch-retainer", "guided", 0.15, "落料凸模与固定板型孔单边 0.15 mm")
            add(punch_id, "plate-stripper", "clear", 0.5, "落料凸模穿过卸料板让位口")
            add(punch_id, "die-insert", "clear", plan["cuttingEdges"]["clearancePerSideMm"], "落料凸模与凹模刃口单边间隙")
            add(punch_id, "plate-backing-plate", "contact", 0.12, "凸模端面顶住垫板")
        else:
            add(punch_id, "plate-lower-shoe", "contact", 0.05, "下模座支承冲孔凸模底面")
            add(punch_id, "plate-lower-backing", "contact", 0.05, "下垫板安装孔与冲孔凸模")
            add(punch_id, "die-insert", "clear", None, "冲孔凸模位于落料口内")
            add(punch_id, "punch-blank", "clear", plan["cuttingEdges"]["clearancePerSideMm"],
                "冲孔凸模与凸凹模内刃口单边间隙")
    for index, post in enumerate((plan.get("guides") or {}).get("posts") or []):
        post_id = "guide-post-" + str(index + 1)
        add(post_id, "plate-lower-shoe", "contact", 0.08, "导柱压入下模座（H7/r6）")
        add(post_id, "plate-lower-backing", "guided", 0.4, "导柱穿过下垫板过孔")
        add(post_id, "plate-die-plate", "guided", 0.4, "导柱穿过凹模板过孔，单边约 0.3 mm")
        add(post_id, "plate-stripper", "guided", 0.4, "导柱与卸料板导向孔单边约 0.3 mm")
        add(post_id, "plate-punch-retainer", "guided", 0.4, "导柱与固定板过孔单边约 0.3 mm")
        add(post_id, "plate-backing-plate", "guided", 0.4, "导柱与垫板过孔单边约 0.3 mm")
        add(post_id, "plate-upper-shoe", "clear", 0.5, "导柱穿过导套，不与上模座接触")
        add(post_id, "guide-bushing-" + str(index + 1), "guided", 0.2, "导柱与导套内孔按 H7/g6 配合")
    for index in range(len((plan.get("guides") or {}).get("bushings") or [])):
        add("guide-bushing-" + str(index + 1), "plate-upper-shoe", "contact", 0.08, "导套压入上模座（H7/r6）")
    for index, spring in enumerate(plan.get("springs") or []):
        spring_id = "spring-" + str(index + 1)
        add(spring_id, "plate-stripper", "contact", 0.12, "弹簧端面贴合卸料板")
        add(spring_id, "plate-punch-retainer", "contact", 0.12, "弹簧端面贴合固定板")
    samples = INTERFERENCE_SAMPLE_LIMIT
    fasteners = plan.get("fasteners") or {}
    for index, screw in enumerate((fasteners.get("screws") or [])[:samples]):
        screw_id = str(screw.get("id"))
        add(screw_id, "plate-lower-shoe", "contact", 0.12, "螺钉头落在下模座沉孔底")
        add(screw_id, "plate-lower-backing", "clear", 0.5, "下垫板过孔")
        if screw.get("threadInsert"):
            add(screw_id, "die-insert", "fastener", 0.15, "螺钉与镶块螺纹连接（攻丝孔 Φ10）")
        else:
            add(screw_id, "plate-die-plate", "fastener", 0.15, "螺钉与凹模板螺纹连接（攻丝孔 Φ10）")
    for index, screw in enumerate((fasteners.get("upperScrews") or [])[:samples]):
        screw_id = str(screw.get("id"))
        add(screw_id, "plate-upper-shoe", "contact", 0.12, "螺钉头落在上模座沉孔底")
        add(screw_id, "plate-backing-plate", "clear", 0.5, "螺钉与垫板通孔单边 0.5 mm")
        add(screw_id, "plate-punch-retainer", "fastener", 0.15, "螺钉与固定板螺纹连接（攻丝孔 Φ10）")
    for dowel in (fasteners.get("dowels") or [])[:samples]:
        dowel_id = str(dowel.get("id"))
        add(dowel_id, "plate-lower-shoe", "contact", 0.08, "圆柱销压入下模座销孔（H7/m6）")
        add(dowel_id, "plate-lower-backing", "contact", 0.08, "下垫板销孔")
        add(dowel_id, "plate-die-plate", "contact", 0.08, "圆柱销压入凹模板销孔（H7/m6）")
    for dowel in (fasteners.get("upperDowels") or [])[:samples]:
        dowel_id = str(dowel.get("id"))
        add(dowel_id, "plate-upper-shoe", "contact", 0.08, "圆柱销压入上模座销孔（H7/m6）")
        add(dowel_id, "plate-backing-plate", "contact", 0.08, "圆柱销压入垫板销孔（H7/m6）")
    for index, bolt in enumerate(fasteners.get("stripperBolts") or []):
        bolt_id = str(bolt.get("id"))
        add(bolt_id, "plate-upper-shoe", "clear", None, "闭模时卸料螺钉头与沉孔底保留卸料行程")
        add(bolt_id, "spring-" + str(index + 1), "clear", None, "弹簧内孔避开螺钉肩部")
        add(bolt_id, "plate-backing-plate", "guided", 0.5, "卸料螺钉与垫板过孔单边 0.5 mm")
        add(bolt_id, "plate-punch-retainer", "guided", 0.5, "卸料螺钉与固定板过孔单边 0.5 mm")
        add(bolt_id, "plate-stripper", "fastener", 0.15, "卸料螺钉与卸料板螺纹连接")
    add("strip-1", "die-insert", "contact", 0.3, "条料/工件落在凹模面，允许 0.3 mm 装配贴合偏差")
    return pairs


def summarize_plate_features(plan):
    features = {}
    for plate in plan.get("plates") or []:
        features[plate["id"]] = {
            "holes": len(plate.get("holes") or []),
            "counterbores": len(plate.get("counterbores") or []),
            "threads": len(plate.get("threads") or []),
            "pockets": len(plate.get("pockets") or []),
            "openings": len(plate.get("openings") or []),
        }
    insert = plan.get("dieInsert") or {}
    features[str(insert.get("id") or "die-insert")] = {
        "holes": len(insert.get("holes") or []),
        "counterbores": 0,
        "threads": len(insert.get("threads") or []),
        "pockets": 0,
        "openings": len(insert.get("openings") or []),
    }
    return features


def build_machining_report(plan, components, interference, timings, warnings):
    plates_report = []
    total_volume = 0.0
    for component in components:
        volume = shape_volume(component["shape"])
        total_volume += volume
    counts = {c["id"]: len(c["shape"].Solids()) for c in components if c.get("shape") is not None}
    for plate in plan["plates"]:
        plates_report.append({
            "id": plate["id"],
            "name": plate["name"],
            "role": plate["role"],
            "thicknessMm": plate["thicknessMm"],
            "solidCount": counts.get("plate-" + plate["id"], 0),
        })
    features = summarize_plate_features(plan)
    stats = plan.get("stats") or {}
    bounds = None
    for component in components:
        bbox = shape_bbox(component["shape"])
        if bounds is None:
            bounds = {"xMin": bbox["xMin"], "yMin": bbox["yMin"], "zMin": bbox["zMin"],
                      "xMax": bbox["xMax"], "yMax": bbox["yMax"], "zMax": bbox["zMax"]}
        else:
            bounds["xMin"] = min(bounds["xMin"], bbox["xMin"])
            bounds["yMin"] = min(bounds["yMin"], bbox["yMin"])
            bounds["zMin"] = min(bounds["zMin"], bbox["zMin"])
            bounds["xMax"] = max(bounds["xMax"], bbox["xMax"])
            bounds["yMax"] = max(bounds["yMax"], bbox["yMax"])
            bounds["zMax"] = max(bounds["zMax"], bbox["zMax"])
    bbox_payload = {
        "xMm": round_number((bounds["xMax"] - bounds["xMin"]) if bounds else 0.0, 2),
        "yMm": round_number((bounds["yMax"] - bounds["yMin"]) if bounds else 0.0, 2),
        "zMm": round_number((bounds["zMax"] - bounds["zMin"]) if bounds else 0.0, 2),
    }
    return {
        "schema": SCHEMA_REPORT,
        "detail": "machining",
        "coordinate": plan.get("coordinate") or {},
        "partsCount": len(components),
        "solidCount": sum(counts.values()),
        "guideFits": plan.get("guideFits", []),
        "cuttingEdges": plan.get("cuttingEdges"),
        "totalVolumeMm3": round_number(total_volume, 2),
        "bbox": bbox_payload,
        "plates": plates_report,
        "machining": {
            "plates": features,
            "plateFeatures": features,
            "holes": int(stats.get("totalHoles") or 0),
            "punches": int(stats.get("punchCount") or 0),
            "holePunches": int(stats.get("holePunchCount") or 0),
            "guidePosts": int(stats.get("guidePostCount") or 0),
            "springs": int(stats.get("springCount") or 0),
            "screws": int(stats.get("screwCount") or 0),
            "dowels": int(stats.get("dowelCount") or 0),
            "stripperBolts": int(stats.get("stripperBoltCount") or 0),
            "dieOpenings": int(stats.get("dieOpeningCount") or 0),
            "stripMode": str(stats.get("stripMode") or "none"),
            "detailFeatureSummary": plan.get("detailFeatureSummary") or {},
            "detailFeatureTotal": int(plan.get("detailFeatureTotal") or 0),
            "standardParts": detail_lib.component_metadata_list(
                [component for component in components if component.get("standard") is True]
            ) if detail_lib is not None else [],
        },
        "interference": interference,
        "timings": {
            "planMs": round_number(timings.get("planMs"), 0),
            "partsMs": round_number(timings.get("partsMs"), 0),
            "hlrMs": round_number(timings.get("hlrMs"), 0),
            "totalMs": round_number(timings.get("totalMs"), 0),
        },
        "warnings": list(warnings),
    }


def product_step_path_of(request):
    analysis = request.get("analysis") if isinstance(request.get("analysis"), dict) else {}
    for key in ("productStepPath", "productStepAbsolute"):
        value = analysis.get(key)
        if isinstance(value, str) and value.strip() and os.path.isfile(value):
            return value
    value = request.get("productStepPath")
    if isinstance(value, str) and value.strip() and os.path.isfile(value):
        return value
    return ""


def run_machining_assembly(request):
    cq = import_cadquery()
    ensure_ocp()
    design = request.get("design")
    if not isinstance(design, dict) or not design:
        raise AssemblyError("缺少模具设计方案，无法生成加工级 3D 装配")
    raw_out_dir = str(request.get("outDir") or "").strip()
    if raw_out_dir == "":
        raise AssemblyError("缺少 outDir，无法写出加工级 3D 装配文件")
    out_dir = os.path.abspath(raw_out_dir)
    ensure_directory(out_dir)
    name = str(request.get("name") or design_part(design).get("name") or "五金模具方案")
    warnings = []
    timings = {"planMs": 0.0, "partsMs": 0.0, "hlrMs": 0.0, "totalMs": 0.0}
    started = time.time()
    analysis_input = dict(request.get("analysis") or {}) if isinstance(request.get("analysis"), dict) else {}
    resolved_product_step = product_step_path_of(request)
    if resolved_product_step:
        analysis_input["productStepPath"] = resolved_product_step
    plan = build_machining_plan(design, analysis_input, request.get("options") or {}, warnings)
    timings["planMs"] = round_number(plan.get("timings", {}).get("planMs", 0.0), 0)
    plan_path = os.path.join(out_dir, "machining-plan.json")
    plan["warnings"] = list(dict.fromkeys(list(plan.get("warnings") or []) + warnings))
    for warning in plan.get("warnings") or []:
        text = str(warning or "").strip()
        if text and text not in warnings:
            warnings.append(text)
    components, parts_ms = build_machining_components(cq, plan, design, analysis_input, warnings)
    timings["partsMs"] = parts_ms
    if not components:
        raise AssemblyError("加工级装配没有生成任何实体")
    pairs = build_interference_pairs(plan, plan["layout"], design)
    interference = check_interference(cq, components, pairs, warnings)
    plan["motion"] = inspect_motion(plan, design, components, warnings)
    plan["marking"] = mark_components(cq, components, warnings)
    write_json(plan_path, plan)
    parts_dir = os.path.join(out_dir, "parts")
    manifest, part_files = export_parts_and_manifest(cq, components, parts_dir, warnings)
    manifest_path = os.path.join(out_dir, "parts-manifest.json")
    write_json(manifest_path, manifest)
    files = {
        "step": None,
        "stl": None,
        "isometricSvg": None,
        "machiningPlan": os.path.abspath(plan_path),
        "partsManifest": os.path.abspath(manifest_path),
        "assemblyReport": None,
        "previewMeshes": None,
        "parts": part_files,
    }
    step_path = os.path.join(out_dir, "模具装配.step")
    try:
        write_xcaf_assembly_step(cq, components, name, step_path, warnings)
        files["step"] = os.path.abspath(step_path)
    except Exception as exc:
        warnings.append("XCAF 装配 STEP 导出失败：" + str(exc)[:240])
        try:
            solids = [component["shape"] for component in components if component.get("shape") is not None]
            compound = cq.Compound.makeCompound(solids) if len(solids) > 1 else solids[0]
            cq.exporters.export(compound, step_path)
            if os.path.isfile(step_path) and os.path.getsize(step_path) > 500:
                files["step"] = os.path.abspath(step_path)
                warnings.append("已改为无颜色/无名称的普通装配 STEP 兜底")
        except Exception as fallback_exc:
            warnings.append("普通装配 STEP 兜底也失败：" + str(fallback_exc)[:200])
    solids = [component["shape"] for component in components if component.get("shape") is not None]
    step_check = {"valid": False}
    if files["step"]:
        try:
            from solid_check import check_assembly
        except ImportError as exc:
            raise ImportError("缺少实体校验模块，请同步安装匹配版本的 planb-cadquery。") from exc
        step_check = check_assembly(files["step"], components)
        if step_check["multiSolidComponents"]:
            warnings.append("请复核多实体零件 " + "、".join(step_check["multiSolidComponents"]))
    stl_path = os.path.join(out_dir, "模具装配.stl")
    try:
        if solids:
            export_stl(cq, solids, stl_path)
            if os.path.isfile(stl_path) and os.path.getsize(stl_path) > 200:
                files["stl"] = os.path.abspath(stl_path)
    except Exception as exc:
        warnings.append("STL 导出失败：" + str(exc)[:240])
    preview_config = request.get("preview") if isinstance(request.get("preview"), dict) else {}
    max_parts = int(clamp_number(finite_number(preview_config.get("maxParts"), DEFAULT_PREVIEW_MAX_PARTS), 1, 200))
    max_triangles = int(clamp_number(finite_number(preview_config.get("maxTriangles"),
                                                  DEFAULT_PREVIEW_MAX_TRIANGLES), 2000, DEFAULT_PREVIEW_MAX_TRIANGLES))
    preview_records, preview_triangles = build_preview_records(components, max_parts, max_triangles, warnings)
    preview_path = os.path.join(out_dir, "preview-meshes.json")
    write_json(preview_path, {"schema": SCHEMA_PREVIEW, "parts": preview_records})
    files["previewMeshes"] = os.path.abspath(preview_path)
    svg_path = os.path.join(out_dir, "等轴测图.svg")
    files["isometricSvg"] = build_hlr_isometric_svg(cq, components, name, plan["layout"], svg_path, warnings, timings)
    timings["totalMs"] = round_number((time.time() - started) * 1000.0, 0)
    report = build_machining_report(plan, components, interference, timings, warnings)
    report["motion"] = plan["motion"]
    report["marking"] = plan["marking"]
    report["stepVerification"] = step_check
    if step_check and step_check.get("valid"):
        from solid_check import steel_equivalent_mass
        report["massEstimate"] = steel_equivalent_mass(manifest["parts"], step_check)
    report_path = os.path.join(out_dir, "assembly-report.json")
    write_json(report_path, report)
    files["assemblyReport"] = os.path.abspath(report_path)
    if files["step"] is None and files["stl"] is None:
        raise AssemblyError("加工级装配 STEP 与 STL 都导出失败：" + "；".join(warnings[-3:]))
    if preview_triangles <= 0:
        warnings.append("预览网格为空，3D 预览将退回示意几何")
    return {
        "ok": True,
        "detail": "machining",
        "files": files,
        "warnings": warnings,
        "degraded": (plan["motion"]["status"] == "fail" or not step_check["valid"] or bool(interference.get("unexpected")) or bool(interference.get("needsReview")) or
                     bool(step_check.get("multiSolidComponents"))),
        "partCount": len(components),
        "previewTriangles": preview_triangles,
        "report": report,
        "error": None,
    }


def build_schematic_components(cq, design, analysis, warnings):
    """
    示意级装配：盒体板件 + 真实孔位冲头（圆/异形）+ 圆柱导柱/弹簧/螺钉 + 条料，不做布尔开孔
    """
    layout = build_layout(design, warnings)
    part = design_part(design)
    outline = product_outline_of(analysis, part)
    bounds = polygon_bounds(outline)
    blank_length = bounds[2] - bounds[0]
    plate_map = {plate["role"]: plate for plate in layout["plates"]}
    die_plate = plate_map["die-plate"]
    retainer = plate_map["punch-retainer"]
    # 冲头位置优先取设计方案 punches 的 positionsMm（scheme 按分析孔位聚合生成），
    # 缺位置时回退产品分析 openings 的原始孔位，避免示意装配丢孔或假排线
    openings = product_openings_of(analysis)
    design_punches = design.get("punches") if isinstance(design.get("punches"), list) else []
    hole_specs = []
    profile_specs = []
    for punch in design_punches:
        if not isinstance(punch, dict):
            continue
        kind = str(punch.get("kind") or "hole")
        positions = []
        for item in punch.get("positionsMm") or []:
            if isinstance(item, dict):
                positions.append([finite_number(item.get("xMm")), finite_number(item.get("yMm"))])
        if kind == "hole":
            diameter = finite_number(punch.get("diameterMm"), 0.0)
            if diameter <= 0.2:
                continue
            if positions:
                for position in positions:
                    hole_specs.append((diameter, position[0], position[1]))
            else:
                quantity = int(clamp_number(finite_number(punch.get("quantity"), 1), 1, 24))
                for index in range(quantity):
                    hole_specs.append((diameter, 0.0, 0.0))
        elif kind == "profile":
            points = [[finite_number(point[0]), finite_number(point[1])]
                      for point in (punch.get("pointsMm") or [])
                      if isinstance(point, (list, tuple)) and len(point) >= 2]
            if len(points) < 3:
                continue
            if positions:
                for position in positions:
                    profile_specs.append((points, position[0], position[1]))
            else:
                profile_specs.append((points, 0.0, 0.0))
    if not hole_specs and not profile_specs:
        # 设计方案没有可定位冲头时回退产品分析的开口清单，保证端子口/孔位不丢
        for opening in openings:
            if opening.get("shape") == "circle" and opening.get("diameterMm", 0) > 0.2:
                hole_specs.append((opening["diameterMm"], opening["xMm"], opening["yMm"]))
            elif len(opening.get("points") or []) >= 3:
                profile_specs.append((opening["points"], opening["xMm"], opening["yMm"]))
    components = []
    for plate in layout["plates"]:
        solid = solid_box(cq, 0.0, 0.0, plate["z0Mm"], plate["z1Mm"], plate["wMm"], plate["lMm"])
        components.append({
            "id": "plate-" + plate["id"],
            "role": plate["role"],
            "name": plate["name"],
            "category": "plate",
            "color": PART_ROLE_COLORS.get(plate.get("role"), PART_COLORS.get("plate", "#7f8c9b")),
            "shape": solid,
            "standard": False,
            "visible": True,
            "opacity": 1.0,
            "explode": {"xMm": 0.0, "yMm": 0.0,
                        "zMm": round_number((plate["z0Mm"] + plate["z1Mm"]) / 2.0 - layout["heightMm"] / 2.0, 2) * 0.3},
        })
    insert_box = solid_box(cq, 0.0, 0.0, die_plate["z0Mm"], die_plate["z1Mm"],
                           max(blank_length + 20.0, 40.0), max(bounds[3] - bounds[1] + 20.0, 30.0))
    components.append({
        "id": "die-insert",
        "name": "凹模镶块（示意）",
        "category": "die",
        "color": PART_COLORS.get("die", "#5a7d8c"),
        "shape": insert_box,
        "standard": False,
        "visible": True,
        "opacity": 1.0,
        "explode": {"xMm": 0.0, "yMm": 0.0, "zMm": -20.0},
    })
    blank_punch = solid_box(cq, 0.0, 0.0, die_plate["z1Mm"] - 0.2, retainer["z1Mm"],
                            max(blank_length, 10.0), max(bounds[3] - bounds[1], 10.0))
    components.append({
        "id": "punch-blank",
        "name": "落料凸模（示意）",
        "category": "punch",
        "color": PART_COLORS.get("punch", "#c08a4a"),
        "shape": blank_punch,
        "standard": False,
        "visible": True,
        "opacity": 1.0,
        "explode": {"xMm": 0.0, "yMm": 0.0, "zMm": 24.0},
    })
    for index, (diameter, x, y) in enumerate(hole_specs):
        solid = solid_cylinder(cq, x, y, die_plate["z1Mm"] - 0.2, retainer["z1Mm"], max(1.0, diameter / 2.0))
        components.append({
            "id": "punch-p" + str(index + 1),
            "name": "冲孔凸模 Φ" + str(round_number(diameter, 1)),
            "category": "punch",
            "color": PART_COLORS.get("punch", "#c08a4a"),
            "shape": solid,
            "standard": False,
            "visible": True,
            "opacity": 1.0,
            "explode": {"xMm": 0.0, "yMm": 0.0, "zMm": 24.0},
        })
    for index, (points, x, y) in enumerate(profile_specs):
        solid = solid_profile(cq, points, die_plate["z1Mm"] - 0.2, retainer["z1Mm"], warnings, "异形冲头（示意）")
        try:
            solid = solid.translate(cq.Vector(x, y, 0))
        except Exception:
            pass
        components.append({
            "id": "punch-profile-" + str(index + 1),
            "name": "异形冲头（示意）",
            "category": "punch",
            "color": PART_COLORS.get("punch", "#c08a4a"),
            "shape": solid,
            "standard": False,
            "visible": True,
            "opacity": 1.0,
            "explode": {"xMm": 0.0, "yMm": 0.0, "zMm": 24.0},
        })
    width = layout["widthMm"]
    length = layout["lengthMm"]
    guide_diameter = finite_number(design_die_base(design).get("guidePostDiaMm"), 25.0)
    guide_inset = guide_diameter / 2.0 + 10.0
    for index, point in enumerate([(-(width / 2.0 - guide_inset), -(length / 2.0 - guide_inset)),
                                   (width / 2.0 - guide_inset, -(length / 2.0 - guide_inset))]):
        solid = solid_cylinder(cq, point[0], point[1], 5.0, layout["heightMm"] - 8.0, guide_diameter / 2.0)
        components.append({
            "id": "guide-post-" + str(index + 1),
            "name": "导柱 Φ" + str(round_number(guide_diameter, 1)),
            "category": "guide",
            "color": PART_COLORS.get("guide", "#9aa6b2"),
            "shape": solid,
            "standard": True,
            "visible": True,
            "opacity": 1.0,
            "explode": {"xMm": 0.0, "yMm": 0.0, "zMm": 30.0},
        })
    spring_gap = max(10.0, finite_number(layout.get("springGapMm"), 20.0))
    for index in range(4):
        x = (1 if index % 2 == 0 else -1) * (blank_length / 2.0 + 26.0)
        y = (1 if index < 2 else -1) * (bounds[3] - bounds[1]) / 4.0
        solid = solid_tube(cq, x, y, plate_map["stripper"]["z1Mm"], plate_map["punch-retainer"]["z0Mm"], 15.0, 7.1)
        components.append({
            "id": "spring-" + str(index + 1),
            "name": "模具弹簧 Φ30",
            "category": "spring",
            "color": PART_COLORS.get("spring", "#a9b4bf"),
            "shape": solid,
            "standard": True,
            "visible": True,
            "opacity": 0.9,
            "explode": {"xMm": 0.0, "yMm": 0.0, "zMm": 26.0},
        })
    strip_info = design.get("strip") if isinstance(design.get("strip"), dict) else {}
    strip_mode = str(strip_info.get("mode") or "none")
    if strip_mode == "none":
        strip_mesh = solid_box(cq, 0.0, 0.0, die_plate["z1Mm"], die_plate["z1Mm"] + layout["materialThicknessMm"],
                               max(blank_length, 10.0), max(bounds[3] - bounds[1], 10.0))
    else:
        strip_width = finite_number(strip_info.get("widthMm"), (bounds[3] - bounds[1]) + 30.0)
        strip_pitch = finite_number(strip_info.get("pitchMm"), blank_length + 8.0)
        strip_mesh = solid_box(cq, 0.0, 0.0, die_plate["z1Mm"], die_plate["z1Mm"] + layout["materialThicknessMm"],
                               max(strip_pitch * 3.0, 60.0), max(strip_width, 20.0))
    components.append({
        "id": "strip-1",
        "name": "条料 / 落料件",
        "category": "strip",
        "color": PART_COLORS.get("strip", "#d9a441"),
        "shape": strip_mesh,
        "standard": False,
        "visible": True,
        "opacity": 1.0,
        "explode": {"xMm": 0.0, "yMm": 0.0, "zMm": 0.0},
    })
    return components, layout


def run_schematic_assembly(request):
    cq = import_cadquery()
    design = request.get("design")
    if not isinstance(design, dict) or not design:
        raise AssemblyError("缺少模具设计方案，无法生成 3D 装配")
    raw_out_dir = str(request.get("outDir") or "").strip()
    if raw_out_dir == "":
        raise AssemblyError("缺少 outDir，无法写出 3D 装配文件")
    out_dir = os.path.abspath(raw_out_dir)
    ensure_directory(out_dir)
    name = str(request.get("name") or design_part(design).get("name") or "五金模具方案")
    warnings = []
    timings = {"hlrMs": 0.0}
    started = time.time()
    components, layout = build_schematic_components(cq, design, request.get("analysis"), warnings)
    marking = mark_components(cq, components, warnings)
    shapes = [component["shape"] for component in components if component.get("shape") is not None]
    if not shapes:
        raise AssemblyError("示意装配没有生成任何实体，请检查设计方案")
    files = {"step": None, "stl": None, "isometricSvg": None, "parts": None}
    step_path = os.path.join(out_dir, "模具装配.step")
    try:
        compound = cq.Compound.makeCompound(shapes) if len(shapes) > 1 else shapes[0]
        cq.exporters.export(compound, step_path)
        if os.path.isfile(step_path) and os.path.getsize(step_path) > 500:
            files["step"] = os.path.abspath(step_path)
    except Exception as exc:
        warnings.append("示意装配 STEP 导出失败：" + str(exc)[:240])
    stl_path = os.path.join(out_dir, "模具装配.stl")
    try:
        export_stl(cq, shapes, stl_path)
        if os.path.isfile(stl_path) and os.path.getsize(stl_path) > 200:
            files["stl"] = os.path.abspath(stl_path)
    except Exception as exc:
        warnings.append("示意装配 STL 导出失败：" + str(exc)[:240])
    if files["step"] is None and files["stl"] is None:
        raise AssemblyError("示意装配 STEP 与 STL 都导出失败：" + "；".join(warnings[-3:]))
    part_records = []
    for component in components:
        try:
            points, indices = tessellate_shape(component.get("projectionShape", component["shape"]), 1.2, 0.8)
        except Exception:
            continue
        if len(indices) < 3:
            continue
        part_records.append({
            "id": component["id"],
            "name": component["name"],
            "category": component["category"],
            "color": component["color"],
            "visible": True,
            "opacity": component.get("opacity", 1.0),
            "explode": component.get("explode") or {"xMm": 0.0, "yMm": 0.0, "zMm": 0.0},
            "mesh": {"vertices": points, "indices": indices},
        })
    meshes_path = os.path.join(out_dir, "assembly-meshes.json")
    write_json(meshes_path, {"schema": SCHEMA_MESH, "parts": part_records})
    files["parts"] = os.path.abspath(meshes_path)
    svg_path = os.path.join(out_dir, "等轴测图.svg")
    files["isometricSvg"] = build_hlr_isometric_svg(cq, components, name, layout, svg_path, warnings, timings)
    return {
        "ok": True,
        "detail": "schematic",
        "marking": marking,
        "files": files,
        "warnings": warnings,
        "degraded": False,
        "partCount": len(part_records),
        "previewTriangles": sum(len(record["mesh"]["indices"]) // 3 for record in part_records),
        "layout": {
            "widthMm": round_number(layout["widthMm"], 2),
            "lengthMm": round_number(layout["lengthMm"], 2),
            "heightMm": round_number(layout["heightMm"], 2),
            "dieTopZmm": round_number(layout.get("dieTopZmm", 0.0), 2),
            "timings": {"totalMs": round_number((time.time() - started) * 1000.0, 0)},
        },
        "error": None,
    }


def run_assembly(request):
    detail = str(request.get("detail") or "schematic").strip().lower()
    analysis = request.get("analysis") if isinstance(request.get("analysis"), dict) else {}
    product = analysis.get("product") if isinstance(analysis.get("product"), dict) else {}
    if str(product.get("processType") or "") == "deep-draw" and detail in ("machining", "forming", "schematic"):
        import hmold_forming_assembly
        return hmold_forming_assembly.run_forming_assembly(request)
    if detail == "machining":
        return run_machining_assembly(request)
    return run_schematic_assembly(request)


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
        print("用法：hmold_assembly.py --input request.json --output result.json", file=sys.stderr)
        return EXIT_ERROR
    try:
        request = read_json(input_path)
    except Exception as exc:
        notify("请求文件读取失败：" + str(exc))
        return EXIT_ERROR
    code = EXIT_ERROR
    try:
        result = run_assembly(request)
        code = EXIT_OK
    except DependencyError as exc:
        result = {"ok": False, "error": str(exc), "warnings": []}
        code = EXIT_DEPENDENCY
    except AssemblyError as exc:
        result = {"ok": False, "error": str(exc), "warnings": []}
        code = EXIT_ERROR
    except Exception as exc:
        result = {
            "ok": False,
            "error": "3D 装配生成失败：" + str(exc)[:400],
            "warnings": [],
            "trace": traceback.format_exc(limit=5),
        }
        code = EXIT_ERROR
    try:
        write_json(output_path, result)
    except Exception as exc:
        notify("结果文件写入失败：" + str(exc))
        return EXIT_ERROR
    notify("3D 装配：" + ("成功" if result.get("ok") else str(result.get("error"))))
    return code


if __name__ == "__main__":
    sys.exit(main())
