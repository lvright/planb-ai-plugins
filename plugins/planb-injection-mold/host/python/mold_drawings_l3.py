"""
模具加工图 L3：真实 HLR 投影、ezdxf 尺寸实体与 SVG/PDF/PNG 输出

读取加工计划与逐件实体，生成总装、型腔镶件、型芯镶件、顶针布置和冷却水路图。
精密件另生成制品、型芯与型腔的工作面结构图。
每张图同时输出 R2010 DXF（含真实 DIMENSION / LEADER / MTEXT 实体与工程图层）、无脚本 SVG、PDF 与 PNG。

P0-C 制图升级在原有 5 张图基础上追加：A1 BOM 气泡与序号明细表、导柱导套与浇口套定位圈
局部放大（含配合/粗糙度/热处理引线注记）、A2/A3 孔表、A3 水嘴/堵头注记与局部剖视。
所有新增标注的数据都取自 design / machining-plan / standardParts，缺字段时按旧数据降级并写 warnings。

协议
    python3 mold_drawings_l3.py --input request.json --output result.json
    request:  { name, design, analysis, options, machiningPlanPath, partsDir, assemblyStepPath,
                outDir, formats, timeoutMs, precisionSheets }
    result:   { ok, sheets, report, warnings, error }
    退出码 0 成功 / 1 可读错误 / 2 依赖缺失
"""
import json
import math
import os
import re
import sys
import time
import traceback

from mold_projection import arc_extrema, circular_edge, draw_marking_table, projection_sources, svg_arc

try:
    from OCP.BRep import BRep_Builder
    from OCP.BRepAdaptor import BRepAdaptor_Curve, BRepAdaptor_Surface
    from OCP.BRepAlgoAPI import BRepAlgoAPI_Cut
    from OCP.BRepPrimAPI import BRepPrimAPI_MakeBox, BRepPrimAPI_MakeCylinder
    from OCP.BRepTools import BRepTools_WireExplorer
    from OCP.GCPnts import GCPnts_QuasiUniformDeflection
    from OCP.GeomAbs import GeomAbs_Circle, GeomAbs_Line, GeomAbs_Plane
    from OCP.HLRAlgo import HLRAlgo_Projector
    from OCP.HLRBRep import HLRBRep_Algo, HLRBRep_HLRToShape
    from OCP.STEPControl import STEPControl_Reader
    from OCP.TopAbs import TopAbs_EDGE, TopAbs_FACE, TopAbs_WIRE
    from OCP.TopExp import TopExp_Explorer
    from OCP.TopoDS import TopoDS, TopoDS_Compound
    from OCP.gp import gp_Ax2, gp_Dir, gp_Pnt

    OCP_ERROR = None
except ImportError as exc:
    OCP_ERROR = str(exc)

SCHEMA_REPORT = "planb-mold/drawings-report/v1"
EXIT_OK = 0
EXIT_ERROR = 1
EXIT_DEPENDENCY = 2

# 共享排版内核在 planb-cadquery 插件里；与 mold_analyze 复用 CAD 模块同一套目录约定
PLUGINS_ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
CADQUERY_PLUGIN = os.path.join(PLUGINS_ROOT, "planb-cadquery")
if not os.path.isdir(CADQUERY_PLUGIN):
    fallback_cadquery = os.path.join(PLUGINS_ROOT, "fabbox-cadquery")
    if os.path.isdir(fallback_cadquery):
        CADQUERY_PLUGIN = fallback_cadquery
LAYOUT_PATH = os.path.join(CADQUERY_PLUGIN, "host", "drawing")
if os.path.isdir(LAYOUT_PATH) and LAYOUT_PATH not in sys.path:
    sys.path.insert(0, LAYOUT_PATH)

try:
    from dxf_dimensions import verify_sheet_dimensions, write_sheet_dimensions
    from engineering_fits import draw_linear_table, drawing_tolerances
except ImportError as exc:
    raise ImportError("缺少加工图尺寸与配合模块，请同步安装匹配版本的 planb-cadquery。 " + str(exc)) from exc

try:
    from layout import notes_box_layout, table_layout, title_block_layout
    from layout.template import zone_count, zone_layout
    from layout.annotation import (place_balloon, place_balloon_group, place_dimension_text,
                                   place_free_label, place_leader_label, place_view_label,
                                   rect_contains, segment_hits_box)
    from layout.containers import Rect as LayoutRect
    from layout.dimension import short_dimension_layout
    from layout.metrics import default_metrics
    from layout.occupancy import Occupancy, frame_of
    from layout.sheet import ReservedAreas
    from layout.textbox import TextBox as LayoutTextBox
    LAYOUT_ERROR = None
except Exception as layout_import_error:
    notes_box_layout = None
    table_layout = None
    title_block_layout = None
    zone_count = None
    zone_layout = None
    place_balloon = None
    place_balloon_group = None
    rect_contains = None
    segment_hits_box = None
    place_dimension_text = None
    place_free_label = None
    place_leader_label = None
    place_view_label = None
    LayoutRect = None
    short_dimension_layout = None
    default_metrics = None
    Occupancy = None
    frame_of = None
    ReservedAreas = None
    LayoutTextBox = None
    LAYOUT_ERROR = str(layout_import_error)

PAGE_SIZES = {
    "A1": (841.0, 594.0),
    "A2": (594.0, 420.0),
    "A3": (420.0, 297.0),
}

LAYER_ORDER = [
    "FRAME", "TITLE", "OUTLINE", "HIDDEN", "CENTER", "DIM", "TEXT", "HATCH", "BOM",
    "COOLING", "EJECTOR", "GATE",
]

LAYERS = {
    "FRAME": {"aci": 7, "svg": "#111827", "width": 0.5, "linetype": "CONTINUOUS"},
    "TITLE": {"aci": 7, "svg": "#111827", "width": 0.35, "linetype": "CONTINUOUS"},
    "OUTLINE": {"aci": 7, "svg": "#111827", "width": 0.35, "linetype": "CONTINUOUS"},
    "HIDDEN": {"aci": 8, "svg": "#6b7280", "width": 0.2, "linetype": "DASHED"},
    "CENTER": {"aci": 1, "svg": "#9a3412", "width": 0.18, "linetype": "CENTER"},
    "DIM": {"aci": 3, "svg": "#1d4ed8", "width": 0.2, "linetype": "CONTINUOUS"},
    "TEXT": {"aci": 7, "svg": "#111827", "width": 0.2, "linetype": "CONTINUOUS"},
    "HATCH": {"aci": 9, "svg": "#9ca3af", "width": 0.13, "linetype": "CONTINUOUS"},
    "BOM": {"aci": 7, "svg": "#111827", "width": 0.3, "linetype": "CONTINUOUS"},
    "COOLING": {"aci": 5, "svg": "#0f6fc5", "width": 0.3, "linetype": "CONTINUOUS"},
    "EJECTOR": {"aci": 2, "svg": "#15803d", "width": 0.3, "linetype": "CONTINUOUS"},
    "GATE": {"aci": 1, "svg": "#b91c1c", "width": 0.35, "linetype": "CONTINUOUS"},
}

LINETYPES = {
    "CONTINUOUS": {"description": "Solid line", "pattern": []},
    "DASHED": {"description": "Dashed __ __ __", "pattern": [5.0, 3.0, -2.0]},
    "CENTER": {"description": "Center ____ _ ____", "pattern": [10.0, 6.5, -1.5, 1.0, -1.5]},
}

FONT_CANDIDATES = [
    "Arial Unicode MS",
    "PingFang SC",
    "Heiti TC",
    "Noto Sans CJK SC",
    "Noto Sans SC",
    "Microsoft YaHei",
    "SimSun",
    "DejaVu Sans",
]

TOLERANCE_BANDS = {
    "standard": {
        "label": "标准级（GB/T 1804-m）",
        "linear": "±0.10",
        "fit": "±0.05",
        "hole": "±0.05",
        "pocket": "±0.05",
        "flatness": "0.05",
        "parallelism": "0.05",
        "roughness": "Ra1.6",
        "cavityRoughness": "Ra0.4（型面抛光）",
    },
    "precision": {
        "label": "精密级（GB/T 1804-f）",
        "linear": "±0.05",
        "fit": "±0.02",
        "hole": "±0.02",
        "pocket": "±0.02",
        "flatness": "0.03",
        "parallelism": "0.03",
        "roughness": "Ra0.8",
        "cavityRoughness": "Ra0.2（型面抛光）",
    },
    "high": {
        "label": "高精密级",
        "linear": "±0.02",
        "fit": "±0.01",
        "hole": "±0.01",
        "pocket": "±0.01",
        "flatness": "0.02",
        "parallelism": "0.02",
        "roughness": "Ra0.4",
        "cavityRoughness": "Ra0.1（镜面抛光）",
    },
}

BOUNDARIES = [
    "本图纸为加工级几何与投影结果，由三维实体真实投影生成，不是示意线条",
    "未做模流、冷却、翘曲仿真与结构强度校核，流道/水路/顶出布置需在正式模具设计阶段复核",
    "未做 GD&T 公差分配、电极设计与 CAM 刀路，图中的公差带仅为工艺参考值",
    "图中尺寸取自设计参数与逐件实体，加工前须与模架标准件实物、注塑机接口尺寸核对",
]

# 与 mold_machining / mold_assembly 的孔系口径保持一致，用于孔表标注过孔/压入孔名义直径
HOLE_CLEARANCE_MM = 0.16
THREAD_HOLE_CLEARANCE_MM = 0.1
# 明细表行数上限：A1 图幅上明细表可用高度有限，超出部分在表头与 warnings 里注明
BOM_ROW_LIMIT = 32
# MTEXT 对齐点：1 左上 / 4 左中 / 5 正中间 / 6 右中，按文字锚点换算
MTEXT_ATTACHMENT = {"start": 4, "middle": 5, "end": 6}
# 各图幅孔表行数下限（P0 契约 §4）
HOLE_TABLE_MINIMUMS = {
    "02-型腔镶件图": 10,
    "03-型芯镶件图": 10,
    "04-顶针布置图": 8,
    "05-冷却水路图": 8,
}

DEFAULT_TIMEOUT_MS = 180000


class DependencyError(RuntimeError):
    """
    OCP / ezdxf / matplotlib / fitz 缺失
    """


class DrawingsError(RuntimeError):
    """
    输入数据或图纸生成错误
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
        print("[mold-drawings-l3] " + str(message), file=sys.stderr)
    except Exception:
        pass


def finite(value, fallback=0.0):
    try:
        number = float(value)
    except (TypeError, ValueError):
        return fallback
    if math.isnan(number) or math.isinf(number):
        return fallback
    return number


def value_text(value, fallback=""):
    """
    轻量字符串归一：图纸只读字段，缺失时回退，不编造数值
    """
    if isinstance(value, str) and value.strip():
        return value.strip()
    if value is None:
        return fallback
    return str(value)


def clamp(value, minimum, maximum):
    return max(minimum, min(maximum, value))


def round_to(value, digits=1):
    factor = 10 ** int(digits)
    number = finite(value)
    return math.copysign(math.floor(abs(number) * factor + 0.5) / factor, number)


def format_mm(value, digits=1):
    number = round_to(value, digits)
    if abs(number - round(number)) < 0.0005:
        return "%d" % int(round(number))
    return ("%." + str(int(digits)) + "f") % number


def format_int(value):
    return str(int(round(finite(value))))


def text_units(value):
    units = 0.0
    for char in str(value):
        units += 1.0 if ord(char) > 127 else 0.56
    return units


def text_width(value, size):
    return text_units(value) * finite(size, 2.5)


def clip_text(value, max_width, size):
    source = str(value)
    if text_width(source, size) <= max_width:
        return source
    result = []
    width = 0.0
    for char in source:
        char_width = (1.0 if ord(char) > 127 else 0.56) * finite(size, 2.5)
        if width + char_width > max_width - finite(size, 2.5) * 1.2:
            break
        result.append(char)
        width += char_width
    return "".join(result) + "…"


def fit_text_size(value, max_width, base_size):
    width = text_width(value, base_size)
    if width <= 0 or max_width <= 0:
        return base_size
    return clamp(base_size * max_width / width, 1.8, base_size)


def wrap_text(value, max_width, size):
    lines = []
    current = ""
    width = 0.0
    for char in str(value or ""):
        if char == "\n":
            lines.append(current)
            current = ""
            width = 0.0
            continue
        char_width = (1.0 if ord(char) > 127 else 0.56) * finite(size, 2.5)
        if width + char_width > max_width and current != "":
            lines.append(current)
            current = ""
            width = 0.0
        current += char
        width += char_width
    if current != "":
        lines.append(current)
    return lines if lines else [""]


def xml_escape(value):
    return (
        str(value if value is not None else "")
        .replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
        .replace('"', "&quot;")
        .replace("'", "&apos;")
    )


def svg_number(value):
    number = round_to(value, 2)
    if abs(number - round(number)) < 0.005:
        return str(int(round(number)))
    return ("%.2f" % number).rstrip("0").rstrip(".")


def slugify(value, fallback="MOLD"):
    cleaned = []
    for char in str(value or ""):
        if char.isascii() and char.isalnum():
            cleaned.append(char.upper())
        elif ord(char) > 127:
            cleaned.append(char)
    text_value = "".join(cleaned)
    return text_value[:20] if text_value else fallback


def ensure_ocp():
    if OCP_ERROR is not None:
        raise DependencyError("缺少三维投影与实体剖切组件，请检查计算环境配置后重试")


def make_axis(view):
    """
    返回 HLR 投影坐标系：屏幕 x 向右、y 向上，Z 轴为观察方向
    """
    ensure_ocp()
    if view == "front":
        return gp_Ax2(gp_Pnt(0.0, 0.0, 0.0), gp_Dir(0.0, -1.0, 0.0), gp_Dir(1.0, 0.0, 0.0))
    if view == "top":
        return gp_Ax2(gp_Pnt(0.0, 0.0, 0.0), gp_Dir(0.0, 0.0, 1.0), gp_Dir(1.0, 0.0, 0.0))
    if view == "bottom":
        return gp_Ax2(gp_Pnt(0.0, 0.0, 0.0), gp_Dir(0.0, 0.0, -1.0), gp_Dir(-1.0, 0.0, 0.0))
    if view == "side":
        return gp_Ax2(gp_Pnt(0.0, 0.0, 0.0), gp_Dir(-1.0, 0.0, 0.0), gp_Dir(0.0, -1.0, 0.0))
    if view == "iso":
        return gp_Ax2(gp_Pnt(0.0, 0.0, 0.0), gp_Dir(1.0, -1.0, 1.0), gp_Dir(1.0, 1.0, 0.0))
    if view == "iso-bottom":
        return gp_Ax2(gp_Pnt(0.0, 0.0, 0.0), gp_Dir(1.0, 1.0, -1.0), gp_Dir(1.0, -1.0, 0.0))
    raise DrawingsError("未知投影视图：" + str(view))


def load_step_shape(path):
    """
    读取 STEP 的首个转移根实体
    """
    ensure_ocp()
    if not path or not os.path.isfile(path):
        raise DrawingsError("找不到三维模型文件：" + os.path.basename(path))
    reader = STEPControl_Reader()
    status = reader.ReadFile(path)
    if status != 1:
        raise DrawingsError("三维模型读取失败：" + os.path.basename(path))
    transferred = reader.TransferRoots()
    if transferred <= 0:
        raise DrawingsError("三维模型没有可用实体：" + os.path.basename(path))
    return reader.OneShape()


def compound_of(shapes):
    ensure_ocp()
    builder = BRep_Builder()
    compound = TopoDS_Compound()
    builder.MakeCompound(compound)
    for shape in shapes:
        builder.Add(compound, shape)
    return compound


def edge_curve(edge, deflection):
    """
    把 HLR 结果边转成 LINE / CIRCLE / ARC / LWPOLYLINE 描述
    """
    adaptor = BRepAdaptor_Curve(edge)
    kind = adaptor.GetType()
    if kind == GeomAbs_Line:
        point1 = adaptor.Value(adaptor.FirstParameter())
        point2 = adaptor.Value(adaptor.LastParameter())
        return {"type": "line", "points": [(point1.X(), point1.Y()), (point2.X(), point2.Y())]}
    if kind == GeomAbs_Circle:
        return circular_edge(adaptor)
    discretizer = GCPnts_QuasiUniformDeflection(adaptor, deflection)
    points = []
    if discretizer.IsDone():
        for index in range(1, discretizer.NbPoints() + 1):
            point = discretizer.Value(index)
            points.append((point.X(), point.Y()))
    else:
        point1 = adaptor.Value(adaptor.FirstParameter())
        point2 = adaptor.Value(adaptor.LastParameter())
        points = [(point1.X(), point1.Y()), (point2.X(), point2.Y())]
    if len(points) < 2:
        return None
    return {"type": "polyline", "points": points}


def compound_curves(compound, deflection):
    result = {"lines": [], "circles": [], "arcs": [], "polylines": [], "edges": 0}
    if compound is None:
        return result
    explorer = TopExp_Explorer(compound, TopAbs_EDGE)
    while explorer.More():
        edge = TopoDS.Edge_s(explorer.Current())
        explorer.Next()
        result["edges"] += 1
        try:
            curve = edge_curve(edge, deflection)
        except Exception:
            continue
        if not curve:
            continue
        if curve["type"] == "line":
            result["lines"].append(curve["points"])
        elif curve["type"] == "circle":
            result["circles"].append((curve["center"][0], curve["center"][1], curve["radius"]))
        elif curve["type"] == "arc":
            result["arcs"].append(curve["arc"])
        else:
            result["polylines"].append(curve["points"])
    return result


def hlr_of(shapes, view, deflection=0.06, with_hidden=True):
    """
    对一组实体做 HLR 投影，返回可见与隐藏线的 2D 结果
    """
    ensure_ocp()
    if not shapes:
        return {"visible": {"lines": [], "circles": [], "arcs": [], "polylines": [], "edges": 0},
                "hidden": {"lines": [], "circles": [], "arcs": [], "polylines": [], "edges": 0},
                "ms": 0.0}
    started = time.time()
    algo = HLRBRep_Algo()
    for shape in shapes:
        algo.Add(shape)
    algo.Projector(HLRAlgo_Projector(make_axis(view)))
    algo.Update()
    algo.Hide()
    hlr_shapes = HLRBRep_HLRToShape(algo)
    if view != "iso":
        deflection = min(deflection, 0.01)
    visible = compound_curves(hlr_shapes.VCompound(), deflection)
    outline = compound_curves(hlr_shapes.OutLineVCompound(), deflection)
    visible["edges"] += outline["edges"]
    visible["lines"].extend(outline["lines"])
    visible["circles"].extend(outline["circles"])
    visible["arcs"].extend(outline["arcs"])
    visible["polylines"].extend(outline["polylines"])
    hidden = {"lines": [], "circles": [], "arcs": [], "polylines": [], "edges": 0}
    if with_hidden:
        hidden = compound_curves(hlr_shapes.HCompound(), deflection)
        hidden_outline = compound_curves(hlr_shapes.OutLineHCompound(), deflection)
        hidden["edges"] += hidden_outline["edges"]
        hidden["lines"].extend(hidden_outline["lines"])
        hidden["circles"].extend(hidden_outline["circles"])
        hidden["arcs"].extend(hidden_outline["arcs"])
        hidden["polylines"].extend(hidden_outline["polylines"])
    return {"visible": visible, "hidden": hidden, "ms": (time.time() - started) * 1000.0}


def make_box_solid(width, length, thickness, z_bottom, center_x=0.0, center_y=0.0):
    ensure_ocp()
    half_w = width / 2.0
    half_l = length / 2.0
    corner = gp_Pnt(center_x - half_w, center_y - half_l, z_bottom)
    return BRepPrimAPI_MakeBox(corner, width, length, thickness).Shape()


def make_cylinder_solid(diameter, z_bottom, z_top, center_x=0.0, center_y=0.0):
    ensure_ocp()
    height = z_top - z_bottom
    if height <= 0:
        return None
    axis = gp_Ax2(gp_Pnt(center_x, center_y, z_bottom), gp_Dir(0.0, 0.0, 1.0))
    return BRepPrimAPI_MakeCylinder(axis, diameter / 2.0, height).Shape()


def half_space(plane_y, keep="above"):
    """
    保留 y >= plane_y（above）或 y <= plane_y（below）的半空间
    """
    ensure_ocp()
    span = 20000.0
    if keep == "above":
        corner = gp_Pnt(-span, plane_y, -span)
        return BRepPrimAPI_MakeBox(corner, span * 2.0, span, span * 2.0).Shape()
    corner = gp_Pnt(-span, -span, -span)
    return BRepPrimAPI_MakeBox(corner, span * 2.0, span + plane_y, span * 2.0).Shape()


def cut_half(shape, plane_y, keep="above"):
    ensure_ocp()
    if shape is None:
        return None
    try:
        operation = BRepAlgoAPI_Cut(shape, half_space(plane_y, keep))
        operation.Build()
        if not operation.IsDone():
            return None
        result = operation.Shape()
        if result is None or result.IsNull():
            return None
        return result
    except Exception:
        return None


def section_loops(shape, plane_y=0.0):
    """
    取剖切面上（法向 ±Y、位置 y=plane_y）的面轮廓，投影成 (x, z) 环
    """
    ensure_ocp()
    loops = []
    if shape is None:
        return loops
    explorer = TopExp_Explorer(shape, TopAbs_FACE)
    while explorer.More():
        face = TopoDS.Face_s(explorer.Current())
        explorer.Next()
        try:
            surface = BRepAdaptor_Surface(face)
            if surface.GetType() != GeomAbs_Plane:
                continue
            plane = surface.Plane()
            normal = plane.Axis().Direction()
            if abs(abs(normal.Y()) - 1.0) > 1e-4:
                continue
            if abs(plane.Location().Y() - plane_y) > 1e-3:
                continue
        except Exception:
            continue
        wire_explorer = TopExp_Explorer(face, TopAbs_WIRE)
        while wire_explorer.More():
            wire = TopoDS.Wire_s(wire_explorer.Current())
            wire_explorer.Next()
            loop = wire_points(wire)
            if len(loop) >= 3:
                loops.append(loop)
    return loops


def wire_points(wire, steps=10):
    ensure_ocp()
    points = []
    try:
        edge_explorer = BRepTools_WireExplorer(wire)
        while edge_explorer.More():
            edge = edge_explorer.Current()
            edge_explorer.Next()
            adaptor = BRepAdaptor_Curve(edge)
            first_param = adaptor.FirstParameter()
            last_param = adaptor.LastParameter()
            reversed_edge = edge.Orientation() == 1
            for index in range(steps + 1):
                ratio = index / float(steps)
                param = first_param + (last_param - first_param) * (1.0 - ratio if reversed_edge else ratio)
                point = adaptor.Value(param)
                entry = (point.X(), point.Z())
                if points and abs(points[-1][0] - entry[0]) < 1e-4 and abs(points[-1][1] - entry[1]) < 1e-4:
                    continue
                points.append(entry)
    except Exception:
        return []
    if len(points) >= 2 and abs(points[0][0] - points[-1][0]) < 1e-4 and abs(points[0][1] - points[-1][1]) < 1e-4:
        points = points[:-1]
    return points


def hatch_segments(loops, spacing=2.5, angle_deg=45.0):
    """
    按偶奇规则用扫描线把剖面环切成 45 度剖面线段
    """
    if not loops:
        return []
    radians = math.radians(angle_deg)
    cos_a = math.cos(radians)
    sin_a = math.sin(radians)
    rotated = []
    for loop in loops:
        rotated.append([(x * cos_a + y * sin_a, -x * sin_a + y * cos_a) for x, y in loop])
    all_y = [point[1] for loop in rotated for point in loop]
    if not all_y:
        return []
    step = max(0.6, finite(spacing, 2.5))
    y_start = math.ceil(min(all_y) / step) * step
    y_end = max(all_y)
    segments = []
    y = y_start
    guard = 0
    while y <= y_end + 1e-9 and guard < 20000:
        guard += 1
        crossings = []
        for loop in rotated:
            count = len(loop)
            for index in range(count):
                x1, y1 = loop[index]
                x2, y2 = loop[(index + 1) % count]
                if (y1 <= y < y2) or (y2 <= y < y1):
                    ratio = (y - y1) / (y2 - y1)
                    crossings.append(x1 + ratio * (x2 - x1))
        crossings.sort()
        index = 0
        while index + 1 < len(crossings):
            span_start = crossings[index]
            span_end = crossings[index + 1]
            if span_end - span_start > 1e-6:
                segments.append((
                    span_start * cos_a - y * sin_a,
                    span_start * sin_a + y * cos_a,
                    span_end * cos_a - y * sin_a,
                    span_end * sin_a + y * cos_a,
                ))
            index += 2
        y += step
    return segments



class Sheet:
    """
    单张图纸：图元用图纸毫米、y 向上的工程坐标，DXF/SVG 由此序列化
    """

    def __init__(self, sheet_id, title, sheet_size, drawing_no, sheet_index, sheet_total, scale_label):
        self.id = sheet_id
        self.title = title
        self.sheet_size = sheet_size
        self.width_mm, self.height_mm = PAGE_SIZES[sheet_size]
        self.drawing_no = drawing_no
        self.sheet_index = sheet_index
        self.sheet_total = sheet_total
        self.scale_label = scale_label
        self.frame = {"left": 25.0, "bottom": 10.0, "right": self.width_mm - 10.0, "top": self.height_mm - 10.0}
        width = 180.0
        # P0 起标题栏增加硬度与修订栏，高度由 56 提到 64，行高保持一致可读
        height = 64.0
        self.title_block = {
            "x": self.frame["right"] - width,
            "y": self.frame["bottom"],
            "w": width,
            "h": height,
        }
        self.entities = []
        self.dimensions = []
        # 真实 LEADER 实体（DXF 落 LEADER，SVG 用折线）；气泡与引线注记都进这里
        self.leaders = []
        self.balloons = []
        self.hole_tables = []
        self.detail_views = []
        self.annotations = []
        # 当前视图比例，标注实体用 dimlfac 还原真实模型尺寸
        self.active_scale = 1.0
        self.stats = {
            "lines": 0,
            "circles": 0,
            "texts": 0,
            "mtexts": 0,
            "dims": 0,
            "leaders": 0,
            "balloons": 0,
            "hatchSegments": 0,
            "views": 0,
            "visibleEdges": 0,
            "hiddenEdges": 0,
            "hlrMs": 0.0,
        }
        self.notes = []
        # P1 排版内核：度量、保留区与布局告警，渲染仍走本 Sheet 的图元
        self.metrics = None
        self.reserved = None
        self.layout_warnings = []
        self.layout_stats = {"tables": 0, "notesBoxes": 0, "clipped": 0, "reservedOverlaps": 0}
        self.layout_finalized = None
        # P2 标注求解：登记文字、视图盒、可移动标注与尺寸文字
        self.view_boxes = []
        self.text_records = []
        self.movable_records = []
        self.dim_text_records = []
        self.annotation_diagnostics = {}
        if ReservedAreas is not None and LayoutRect is not None:
            self.metrics = default_metrics()
            self.reserved = ReservedAreas(LayoutRect(self.frame["left"], self.frame["bottom"],
                                                     self.frame["right"], self.frame["top"]))
            title = self.title_block
            self.reserved.add("titleBlock", LayoutRect(title["x"], title["y"],
                                                       title["x"] + title["w"], title["y"] + title["h"]),
                              "标题栏")

    def layout_kernel_or_fail(self):
        if notes_box_layout is None or table_layout is None or title_block_layout is None:
            raise DrawingsError("排版内核缺失：需要启用 planb-cadquery 插件（" + str(LAYOUT_ERROR) + "）")
        return {"notes": notes_box_layout, "table": table_layout, "title": title_block_layout}

    def emit_layout_lines(self, layer, lines):
        for line in lines or []:
            if len(line) >= 4:
                self.line(layer, line[0], line[1], line[2], line[3])

    def emit_layout_texts(self, layer, texts, mtext_roles=None):
        roles = set(mtext_roles or [])
        for item in texts or []:
            self.text(layer, item["x"], item["y"], item["text"], item["size"],
                      anchor=item.get("anchor", "start"), bold=item.get("bold", False),
                      rotate=item.get("rotate", 0.0),
                      mtext=bool(item.get("role")) and item.get("role") in roles)

    def record_layout(self, kind, layout, label, register=True):
        self.layout_stats["clipped"] = int(self.layout_stats.get("clipped", 0)) + int(layout.get("clipped", 0))
        if layout.get("rowsTotal") is not None:
            self.layout_stats["rows"] = int(self.layout_stats.get("rows", 0)) + int(layout.get("rowsTotal", 0))
        for warning in layout.get("warnings") or []:
            self.layout_warnings.append(warning)
        if register and self.reserved is not None and layout.get("rect") is not None:
            self.reserved.add(kind, layout["rect"], label)

    def finalize_layout(self):
        if self.layout_finalized is not None:
            return self.layout_finalized
        overlaps = self.reserved.warnings() if self.reserved is not None else []
        self.layout_warnings.extend(overlaps)
        stats = dict(self.layout_stats)
        stats["reservedOverlaps"] = len(overlaps)
        stats["warnings"] = len(self.layout_warnings)
        self.layout_finalized = {
            "warnings": list(self.layout_warnings),
            "stats": stats,
            "reserved": self.reserved.summary() if self.reserved is not None else {},
        }
        return self.layout_finalized


    def set_text_position(self, index, x, y, anchor=None):
        if index is None or index < 0 or index >= len(self.entities):
            return
        entity = self.entities[index]
        if entity.get("type") != "text":
            return
        entity["x"] = float(x)
        entity["y"] = float(y)
        if anchor is not None:
            entity["anchor"] = anchor
        for record in self.text_records:
            if record["index"] == index:
                record["x"] = float(x)
                record["y"] = float(y)
                if anchor is not None:
                    record["anchor"] = anchor
                break

    def set_line_geometry(self, index, x1, y1, x2, y2):
        if index is None or index < 0 or index >= len(self.entities):
            return
        entity = self.entities[index]
        if entity.get("type") != "line":
            return
        entity.update({"x1": float(x1), "y1": float(y1), "x2": float(x2), "y2": float(y2)})

    def update_leader_geometry(self, record, points):
        """
        更新引线折线、箭头与 DXF LEADER 记录，段数与原记录一致时原地更新，多出的段折叠
        """
        clean = [(float(point[0]), float(point[1])) for point in points if point is not None]
        if len(clean) < 2:
            return
        line_indices = record.get("line_indices") or []
        segments = [(clean[index], clean[index + 1]) for index in range(len(clean) - 1)]
        for position, index in enumerate(line_indices):
            if position < len(segments):
                first, second = segments[position]
                self.set_line_geometry(index, first[0], first[1], second[0], second[1])
            else:
                anchor = clean[0]
                self.set_line_geometry(index, anchor[0], anchor[1], anchor[0], anchor[1])
        arrows = record.get("arrow_indices") or []
        if arrows and len(clean) >= 2:
            x, y = clean[0]
            dx = clean[1][0] - x
            dy = clean[1][1] - y
            norm = math.hypot(dx, dy)
            if norm > 1e-6:
                ux, uy = dx / norm, dy / norm
                px, py = -uy, ux
                length = 1.4
                width = length * 0.32
                coordinates = [
                    (x, y, x - ux * length + px * width, y - uy * length + py * width),
                    (x, y, x - ux * length - px * width, y - uy * length - py * width),
                ]
                for position, index in enumerate(arrows):
                    if position < len(coordinates):
                        self.set_line_geometry(index, *coordinates[position])
        leader_index = record.get("leader_index")
        if leader_index is not None and 0 <= leader_index < len(self.leaders):
            self.leaders[leader_index]["points"] = clean


    def build_annotation_occupancy(self, exclude_text=None, exclude_lines=None):
        """
        按当前图元重建占用索引：可用于标注收尾复检，排除正在移动的文字/引线
        """
        excludes_text = set(exclude_text or [])
        excludes_lines = set(exclude_lines or [])
        occupancy = Occupancy(frame_of(self), cell=20.0)
        for record in self.text_records:
            if record["index"] in excludes_text:
                continue
            self.register_occupancy_text(occupancy, record["text"], record["x"], record["y"],
                                         record["size"], record["anchor"], record["rotate"])
        if self.reserved is not None:
            for item in self.reserved.items:
                if item["kind"] == "frame":
                    continue
                occupancy.add_rect(item["rect"], item["kind"], item["label"])
        for view in self.view_boxes:
            occupancy.add_rect(LayoutRect(view[0], view[1], view[2], view[3]), "view", "视图")
        for index, entity in enumerate(self.entities):
            if index in excludes_lines:
                continue
            if entity.get("type") == "line":
                occupancy.add_segment((entity["x1"], entity["y1"], entity["x2"], entity["y2"]),
                                      entity.get("layer", ""))
            elif entity.get("type") == "polyline":
                points = entity.get("points") or []
                for position in range(len(points) - 1):
                    first, second = points[position], points[position + 1]
                    occupancy.add_segment((first[0], first[1], second[0], second[1]),
                                          entity.get("layer", ""))
        return occupancy

    def annotation_record_texts(self, record):
        """
        标注记录对应的文字索引列表
        """
        indices = []
        if record.get("text_index") is not None:
            indices.append(record["text_index"])
        indices.extend(record.get("text_indices") or [])
        return indices

    def annotation_record_lines(self, record):
        indices = list(record.get("line_indices") or [])
        indices.extend(record.get("arrow_indices") or [])
        return indices

    def annotation_text_box(self, text_index):
        entity = self.entities[text_index]
        return LayoutTextBox(entity["text"], entity["x"], entity["y"], entity["size"],
                             entity.get("anchor", "start"), entity.get("bold", False),
                             entity.get("rotate", 0.0), metrics=self.metrics).bbox()

    def annotation_conflicts(self, occupancy, boxes):
        for box in boxes:
            if occupancy.text_conflicts(box):
                return True
            if occupancy.rect_conflicts(box):
                return True
            if occupancy.segment_conflicts(box, layers=("DIM", "BOM", "TITLE", "FRAME"),
                                           tolerance=0.05):
                return True
        return False

    def fallback_leader_placement(self, entry, occupancy):
        """
        引线标签兜底：当前搜索半径内找不到候选时，放大到整张图范围找最近空位，
        再用三点折线重新连回锚点（路径可能跨越视图，仅作最后兜底）
        """
        text_indices = self.annotation_record_texts(entry)
        if not text_indices:
            return None
        entity = self.entities[text_indices[0]]
        anchor = entry.get("anchor") or (entity["x"], entity["y"])
        for radius in (18.0, 26.0, 36.0, 48.0, 62.0, 80.0, 100.0, 120.0):
            for step in range(0, 16):
                angle = step * math.pi / 8.0
                x = anchor[0] + radius * math.cos(angle)
                y = anchor[1] + radius * math.sin(angle)
                for anchor_mode in (("start", "end") if x >= anchor[0] else ("end", "start")):
                    box = LayoutTextBox(entity["text"], x, y, entity["size"], anchor_mode,
                                        False, 0.0, metrics=self.metrics).bbox()
                    if not occupancy.inside_frame(box, 0.8):
                        continue
                    if occupancy.text_conflicts(box) or occupancy.rect_conflicts(box):
                        continue
                    if occupancy.segment_conflicts(box, layers=("DIM", "BOM", "TITLE", "FRAME"),
                                                   tolerance=0.05):
                        continue
                    attach_x = x - 1.2 if anchor_mode == "start" else (
                        x + 1.2 if anchor_mode == "end" else x)
                    attach_y = y + entity["size"] * 0.35
                    elbow = (attach_x + (-4 if anchor_mode == "start" else 4), attach_y)
                    segments = [(*anchor, *elbow), (*elbow, attach_x, attach_y)]
                    if any(not rect_contains(view[:4], anchor) and segment_hits_box(seg, view[:4], inset=0.4)
                           for view in self.view_boxes for seg in segments):
                        continue
                    return {"text_x": x, "baseline": y, "anchor": anchor_mode,
                            "points": [(anchor[0], anchor[1]), elbow, (attach_x, attach_y)]}
        return None

    def cleanup_annotations(self, unresolved):
        """
        收尾复检：对仍有压线/互压的可移动标注做大范围搜索，最多三轮

        每轮按当前图元重建占用（排除自身文字与引线），确定性顺序处理冲突项
        """
        dim_entries = [{"kind": "dim", "text_index": record["text_index"],
                        "anchor": (record["x"], record["y"]), "text": record["text"],
                        "size": record["size"], "rotate": record["rotate"],
                        "line_indices": record.get("line_indices") or [],
                        "record": record} for record in self.dim_text_records if not record.get("fixed")]
        entries = list(self.movable_records) + dim_entries
        moves = 0
        for round_index in range(6):
            conflicted = []
            for entry in entries:
                text_indices = self.annotation_record_texts(entry)
                if not text_indices:
                    continue
                try:
                    boxes = [self.annotation_text_box(index) for index in text_indices]
                except (IndexError, KeyError):
                    continue
                occupancy = self.build_annotation_occupancy(
                    exclude_text=text_indices,
                    exclude_lines=self.annotation_record_lines(entry))
                if self.annotation_conflicts(occupancy, boxes):
                    conflicted.append(entry)
            if not conflicted:
                break
            changed = False
            for entry in conflicted:
                kind = entry.get("kind")
                text_indices = self.annotation_record_texts(entry)
                occupancy = self.build_annotation_occupancy(
                    exclude_text=text_indices,
                    exclude_lines=self.annotation_record_lines(entry))
                placed = None
                if kind == "leader":
                    placed = place_leader_label(entry["anchor"], entry["text"], entry["size"],
                                                occupancy, metrics=self.metrics,
                                                view_boxes=[tuple(view[:4]) for view in self.view_boxes],
                                                ignore_segments=[])
                    if placed is None:
                        placed = self.fallback_leader_placement(entry, occupancy)
                    if placed is not None:
                        self.set_text_position(entry["text_index"], placed["text_x"], placed["baseline"], placed["anchor"])
                        self.update_leader_geometry(entry, placed["points"])
                elif kind == "view_label":
                    lines = [(item["text"], item["size"], item["dy"])
                             for item in entry.get("lines") or []]
                    found = place_view_label(entry["base"][0], entry["base"][1], lines, occupancy,
                                             metrics=self.metrics,
                                             view_boxes=[tuple(view[:4]) for view in self.view_boxes],
                                             max_shift=44.0, step=2.0)
                    if found is not None:
                        for index, line in zip(text_indices, lines):
                            self.set_text_position(index, entry["base"][0] + found["dx"],
                                                   entry["base"][1] + found["dy"] + line[2])
                        placed = {"moved": abs(found["dx"]) + abs(found["dy"])}
                elif kind == "dim":
                    found = place_dimension_text(entry["record"]["x"], entry["record"]["y"],
                                                 entry["text"], entry["size"], entry["rotate"],
                                                 occupancy, metrics=self.metrics, max_shift=80.0,
                                                 ignore_segments=entry.get("line_indices") or [])
                    if found is not None:
                        self.set_text_position(entry["text_index"], found["x"], found["baseline"])
                        entry["record"]["x"] = found["x"]
                        entry["record"]["y"] = found["baseline"]
                        placed = found
                elif kind == "free":
                    entity = self.entities[entry["text_index"]]
                    found = place_free_label(entity["x"], entity["y"], entity["text"],
                                             entity["size"], entity.get("anchor", "start"),
                                             occupancy, metrics=self.metrics, max_shift=40.0, step=4.0)
                    if found is not None:
                        self.set_text_position(entry["text_index"], found["x"], found["baseline"])
                        placed = found
                elif kind == "balloon":
                    found = place_balloon(entry["anchor"], entry.get("radius", 3.0), 2.4,
                                          occupancy, metrics=self.metrics,
                                          view_boxes=[tuple(view[:4]) for view in self.view_boxes])
                    if found is not None:
                        circle_index = entry.get("circle_index")
                        if circle_index is not None and 0 <= circle_index < len(self.entities):
                            circle = self.entities[circle_index]
                            circle["cx"] = found["cx"]
                            circle["cy"] = found["cy"]
                        number = self.entities[entry["text_index"]]
                        self.set_text_position(entry["text_index"], found["cx"],
                                               found["cy"] - finite(number.get("size"), 2.4) * 0.36)
                        balloon = self.balloons[entry["balloon_index"]]
                        balloon.update(xMm=round_to(found["cx"], 1), yMm=round_to(found["cy"], 1))
                        self.update_leader_geometry(entry, found["points"])
                        placed = found
                if placed is not None:
                    moves += 1
                    changed = True
            if not changed:
                break
        return moves

    def register_occupancy_text(self, occupancy, text, x, baseline, size, anchor="start",
                                rotate=0.0):
        if LayoutTextBox is None:
            return
        box = LayoutTextBox(text, x, baseline, size, anchor, False, rotate,
                            metrics=self.metrics).bbox()
        occupancy.add_text(box, text)
        return box

    def leader_view_crossings(self):
        """
        统计可移动引线路径穿过“其他视图”的次数：锚点所在视图允许，其他视图不允许
        """
        if rect_contains is None or segment_hits_box is None:
            return {"count": 0, "details": []}
        crossings = 0
        details = []
        for record in self.movable_records:
            if record.get("kind") != "leader":
                continue
            anchor = record.get("anchor") or (0.0, 0.0)
            for index in record.get("line_indices") or []:
                if index is None or index < 0 or index >= len(self.entities):
                    continue
                entity = self.entities[index]
                if entity.get("type") != "line":
                    continue
                segment = (entity["x1"], entity["y1"], entity["x2"], entity["y2"])
                for view in self.view_boxes:
                    rect = (view[0], view[1], view[2], view[3])
                    if rect_contains(rect, anchor):
                        continue
                    if segment_hits_box(segment, rect, inset=0.4):
                        crossings += 1
                        details.append(str(record.get("text") or "")[:32])
                        break
        return {"count": crossings, "details": details[:12]}

    def resolve_annotations(self):
        """
        P2 标注求解：尺寸文字避让、视图标题避让、引线标签与 BOM 气泡重排

        只移动被登记的标注文字与引线，不改变视图几何；相同输入得到相同结果
        """
        if Occupancy is None or place_leader_label is None:
            return {"enabled": False, "reason": "排版内核缺失", "moved": 0, "unresolved": []}
        if self.annotation_diagnostics:
            return self.annotation_diagnostics
        frame = frame_of(self)
        occupancy = Occupancy(frame, cell=20.0)
        movable_text_indices = set()
        movable_line_indices = set()
        for record in self.movable_records:
            if record.get("text_index") is not None:
                movable_text_indices.add(record["text_index"])
            for index in record.get("text_indices") or []:
                movable_text_indices.add(index)
            for index in record.get("line_indices") or []:
                movable_line_indices.add(index)
            for index in record.get("arrow_indices") or []:
                movable_line_indices.add(index)
        movable_dims = [record for record in self.dim_text_records if not record.get("fixed")]
        dim_text_indices = {record["text_index"] for record in movable_dims}
        movable_text_indices |= dim_text_indices
        moves = 0
        unresolved = []
        view_shapes = [tuple(view[:4]) for view in self.view_boxes]

        for record in self.text_records:
            if record["index"] in movable_text_indices:
                continue
            self.register_occupancy_text(occupancy, record["text"], record["x"], record["y"],
                                         record["size"], record["anchor"], record["rotate"])
        if self.reserved is not None:
            for item in self.reserved.items:
                if item["kind"] == "frame":
                    continue
                occupancy.add_rect(item["rect"], item["kind"], item["label"])
        for view in view_shapes:
            occupancy.add_rect(LayoutRect(view[0], view[1], view[2], view[3]), "view", "视图")
        for index, entity in enumerate(self.entities):
            if index in movable_line_indices:
                continue
            if entity.get("type") == "line":
                occupancy.add_segment((entity["x1"], entity["y1"], entity["x2"], entity["y2"]),
                                      entity.get("layer", ""))
            elif entity.get("type") == "polyline":
                points = entity.get("points") or []
                for position in range(len(points) - 1):
                    first, second = points[position], points[position + 1]
                    occupancy.add_segment((first[0], first[1], second[0], second[1]),
                                          entity.get("layer", ""))

        # 尺寸文字先排一轮：给后续标注建立可用空隙；收尾时再按标签落位复排
        for record in movable_dims:
            placed = place_dimension_text(record["x"], record["y"], record["text"],
                                          record["size"], record["rotate"], occupancy,
                                          metrics=self.metrics, max_shift=40.0,
                                          ignore_segments=record.get("line_indices") or [])
            if placed is not None:
                self.set_text_position(record["text_index"], placed["x"], placed["baseline"])
                record["x"] = placed["x"]
                record["y"] = placed["baseline"]
                if placed["moved"] > 0.01:
                    moves += 1
            self.register_occupancy_text(occupancy, record["text"], record["x"], record["y"],
                                         record["size"], "middle", record["rotate"])

        for record in [item for item in self.movable_records if item["kind"] == "view_label"]:
            base_x, base_y = record["base"]
            lines = [{"text": item["text"], "size": item["size"], "dy": item["dy"]}
                     for item in record.get("lines") or []]
            placed = place_view_label(base_x, base_y, [(item["text"], item["size"], item["dy"])
                                                       for item in lines],
                                      occupancy, metrics=self.metrics, view_boxes=view_shapes)
            if placed is not None:
                dx, dy = placed["dx"], placed["dy"]
                for index, line in zip(record["text_indices"], lines):
                    self.set_text_position(index, base_x + dx, base_y + dy + line["dy"])
                    self.register_occupancy_text(occupancy, line["text"], base_x + dx,
                                                 base_y + dy + line["dy"], line["size"], "middle")
                if abs(dx) + abs(dy) > 0.01:
                    moves += 1
            else:
                unresolved.append("view_label:" + str(lines[0]["text"])[:24])
                for index, line in zip(record["text_indices"], lines):
                    self.register_occupancy_text(occupancy, line["text"], base_x,
                                                 base_y + line["dy"], line["size"], "middle")

        for record in [item for item in self.movable_records if item["kind"] == "leader"]:
            text_entity = self.entities[record["text_index"]] if record.get("text_index") is not None else None
            if text_entity is None:
                continue
            anchor = record["anchor"]
            placed = place_leader_label(anchor, record["text"], record["size"], occupancy,
                                        metrics=self.metrics, view_boxes=view_shapes)
            if placed is None:
                placed = self.fallback_leader_placement(record, occupancy)
            if placed is not None:
                self.set_text_position(record["text_index"], placed["text_x"], placed["baseline"], placed["anchor"])
                self.update_leader_geometry(record, placed["points"])
                self.register_occupancy_text(occupancy, record["text"], placed["text_x"],
                                             placed["baseline"], record["size"], placed["anchor"])
                moves += 1
            else:
                unresolved.append("leader:" + str(record["text"])[:24])
                entity = self.entities[record["text_index"]]
                self.register_occupancy_text(occupancy, record["text"], entity["x"], entity["y"],
                                             entity["size"], entity.get("anchor", "start"),
                                             entity.get("rotate", 0.0))

        for record in [item for item in self.movable_records if item["kind"] == "balloon"]:
            placed = place_balloon(record["anchor"], record["radius"], 2.4, occupancy,
                                   metrics=self.metrics, view_boxes=view_shapes)
            if placed is None:
                unresolved.append("balloon:%s" % str(record.get("balloon_index")))
                continue
            circle_index = record.get("circle_index")
            if circle_index is not None and 0 <= circle_index < len(self.entities):
                circle = self.entities[circle_index]
                circle["cx"] = placed["cx"]
                circle["cy"] = placed["cy"]
            text_entity = self.entities[record["text_index"]]
            number_y = placed["cy"] - finite(text_entity.get("size"), 2.4) * 0.36
            self.set_text_position(record["text_index"], placed["cx"], number_y)
            self.update_leader_geometry(record, placed["points"])
            balloon_index = record.get("balloon_index")
            if balloon_index is not None and 0 <= balloon_index < len(self.balloons):
                self.balloons[balloon_index]["xMm"] = round_to(placed["cx"], 1)
                self.balloons[balloon_index]["yMm"] = round_to(placed["cy"], 1)
            radius = record["radius"]
            occupancy.add_text((placed["cx"] - radius, placed["cy"] - radius,
                                placed["cx"] + radius, placed["cy"] + radius), "balloon")
            moves += 1

        for record in [item for item in self.movable_records if item["kind"] == "free"]:
            entity = self.entities[record["text_index"]]
            placed = place_free_label(entity["x"], entity["y"], entity["text"], entity["size"],
                                      entity.get("anchor", "start"), occupancy, metrics=self.metrics)
            if placed is not None:
                self.set_text_position(record["text_index"], placed["x"], placed["baseline"])
                self.register_occupancy_text(occupancy, entity["text"], placed["x"],
                                             placed["baseline"], entity["size"],
                                             entity.get("anchor", "start"))
                if placed["moved"] > 0.01:
                    moves += 1
            else:
                unresolved.append("free:" + str(entity["text"])[:24])

        # 尺寸文字最后排：前面所有标注已经落位，尺寸文字按剩余空隙避让
        for record in movable_dims:
            placed = place_dimension_text(record["x"], record["y"], record["text"],
                                          record["size"], record["rotate"], occupancy,
                                          metrics=self.metrics, max_shift=50.0,
                                          ignore_segments=record.get("line_indices") or [])
            if placed is not None:
                self.set_text_position(record["text_index"], placed["x"], placed["baseline"])
                record["x"] = placed["x"]
                record["y"] = placed["baseline"]
                if placed["moved"] > 0.01:
                    moves += 1
            else:
                unresolved.append("dim:" + str(record["text"])[:20])
            self.register_occupancy_text(occupancy, record["text"], record["x"], record["y"],
                                         record["size"], "middle", record["rotate"])

        # 第二轮：把已放置引线当作障碍，消除标注与标注之间的交叉（确定性两轮）
        leader_records = [item for item in self.movable_records if item["kind"] == "leader"]
        leader_orders = {}
        for position, record in enumerate(leader_records):
            orders = []
            for index in record.get("line_indices") or []:
                if index is None or index < 0 or index >= len(self.entities):
                    continue
                entity = self.entities[index]
                if entity.get("type") == "line":
                    orders.append(occupancy.add_segment(
                        (entity["x1"], entity["y1"], entity["x2"], entity["y2"]),
                        entity.get("layer", "")))
            leader_orders[position] = orders
        for round_index in range(2):
            changed = False
            for position, record in enumerate(leader_records):
                if record.get("text_index") is None:
                    continue
                entity = self.entities[record["text_index"]]
                box = LayoutTextBox(entity["text"], entity["x"], entity["y"], entity["size"],
                                    entity.get("anchor", "start"), entity.get("bold", False),
                                    entity.get("rotate", 0.0), metrics=self.metrics).bbox()
                own = leader_orders.get(position) or []
                conflicts = (occupancy.text_conflicts(box) or occupancy.rect_conflicts(box)
                             or occupancy.segment_conflicts(box, layers=("DIM", "BOM", "TITLE", "FRAME"),
                                                            tolerance=0.05, ignore=own))
                if not conflicts:
                    continue
                placed = place_leader_label(record["anchor"], record["text"], record["size"],
                                            occupancy, metrics=self.metrics,
                                            view_boxes=view_shapes, ignore_segments=own)
                if placed is None:
                    continue
                self.set_text_position(record["text_index"], placed["text_x"], placed["baseline"], placed["anchor"])
                self.update_leader_geometry(record, placed["points"])
                changed = True
                moves += 1
            if not changed:
                break

        # 第三轮：尺寸文字在引线与气泡落位后再检查一次，仍冲突则扩大搜索并记未收敛
        for record in movable_dims:
            entity = self.entities[record["text_index"]]
            box = LayoutTextBox(entity["text"], entity["x"], entity["y"], entity["size"],
                                "middle", False, record.get("rotate", 0.0),
                                metrics=self.metrics).bbox()
            if not (occupancy.text_conflicts(box) or occupancy.rect_conflicts(box)
                    or occupancy.segment_conflicts(box, layers=("DIM", "BOM", "TITLE", "FRAME"),
                                                   tolerance=0.05)):
                continue
            placed = place_dimension_text(record["x"], record["y"], record["text"],
                                          record["size"], record["rotate"], occupancy,
                                          metrics=self.metrics, max_shift=60.0,
                                          ignore_segments=record.get("line_indices") or [])
            if placed is None:
                unresolved.append("dim:" + str(record["text"])[:20])
                continue
            self.set_text_position(record["text_index"], placed["x"], placed["baseline"])
            record["x"] = placed["x"]
            record["y"] = placed["baseline"]
            self.register_occupancy_text(occupancy, record["text"], record["x"], record["y"],
                                         record["size"], "middle", record["rotate"])
            moves += 1

        # 收尾：对仍有压线的标注做大范围复检与重排
        moves += self.cleanup_annotations(unresolved)

        # 第一轮可能暂时无解，最终以移位后的实体和实际锚点复检。
        unresolved = [issue for issue in unresolved if not issue.startswith("leader:")]
        for record in leader_records:
            indices = self.annotation_record_texts(record)
            boxes = [self.annotation_text_box(index) for index in indices]
            occupancy = self.build_annotation_occupancy(indices, self.annotation_record_lines(record))
            if not boxes or self.annotation_conflicts(occupancy, boxes) or any(
                    not occupancy.inside_frame(box, 0.8) for box in boxes):
                unresolved.append("leader:" + str(record["text"])[:24])

        crossings = self.leader_view_crossings()
        self.annotation_diagnostics = {
            "enabled": True,
            "movable": len(self.movable_records) + len(movable_dims),
            "moved": moves,
            "unresolved": unresolved,
            "views": len(self.view_boxes),
            "leaderViewCrossings": crossings["count"],
            "leaderViewCrossingDetails": crossings["details"],
        }
        return self.annotation_diagnostics

    def emit(self, entity):
        self.entities.append(entity)

    def line(self, layer, x1, y1, x2, y2, glyph=False):
        if not all(math.isfinite(value) for value in (x1, y1, x2, y2)):
            return
        self.stats["lines"] += 1
        self.emit({"type": "line", "layer": layer, "x1": x1, "y1": y1, "x2": x2, "y2": y2, "glyph": glyph})
        return len(self.entities) - 1

    def polyline(self, layer, points, closed=False, glyph=False):
        clean = []
        for point in points or []:
            if len(point) < 2 or not all(math.isfinite(value) for value in (point[0], point[1])):
                continue
            if clean and abs(clean[-1][0] - point[0]) < 1e-4 and abs(clean[-1][1] - point[1]) < 1e-4:
                continue
            clean.append((float(point[0]), float(point[1])))
        if len(clean) < 2:
            return None
        self.stats["lines"] += 1
        self.emit({"type": "polyline", "layer": layer, "points": clean, "closed": bool(closed), "glyph": glyph})
        return len(self.entities) - 1

    def rect(self, layer, x, y, width, height, glyph=False):
        self.polyline(layer, [(x, y), (x + width, y), (x + width, y + height), (x, y + height)], True, glyph)

    def circle(self, layer, cx, cy, radius, glyph=False):
        if not all(math.isfinite(value) for value in (cx, cy, radius)) or radius <= 0:
            return
        self.stats["circles"] += 1
        self.emit({"type": "circle", "layer": layer, "cx": cx, "cy": cy, "r": radius, "glyph": glyph})
        return len(self.entities) - 1

    def arc(self, layer, cx, cy, radius, start_deg, end_deg, glyph=False):
        if not all(math.isfinite(value) for value in (cx, cy, radius)) or radius <= 0:
            return
        start = start_deg % 360.0
        end = end_deg % 360.0
        if end <= start:
            end += 360.0
        self.stats["circles"] += 1
        self.emit({"type": "arc", "layer": layer, "cx": cx, "cy": cy, "r": radius,
                   "startDeg": start, "endDeg": end, "glyph": glyph})

    def text(self, layer, x, y, value, size=2.5, anchor="start", bold=False, rotate=0.0, color=None,
             glyph=False, mtext=False, movable=False):
        """
        单行文字：mtext=True 时 DXF 落真实 MTEXT，SVG 仍按 <text> 输出；
        movable=True 的自由标签会进入标注求解候选
        """
        content = str(value if value is not None else "")
        if content == "" or not all(math.isfinite(number) for number in (x, y)):
            return None
        self.stats["texts"] += 1
        if mtext:
            self.stats["mtexts"] += 1
        # 标注字号不得低于共享审计下限 1.8 mm，宁可让求解器挪位也不压到不可读
        resolved_size = clamp(finite(size, 2.5), 1.8, 40.0)
        self.emit({"type": "text", "layer": layer, "x": x, "y": y, "text": content,
                   "size": resolved_size, "anchor": anchor,
                   "bold": bool(bold), "rotate": finite(rotate), "color": color, "glyph": glyph,
                   "mtext": bool(mtext)})
        index = len(self.entities) - 1
        self.text_records.append({"index": index, "text": content, "x": float(x), "y": float(y),
                                  "size": resolved_size,
                                  "anchor": str(anchor), "rotate": finite(rotate),
                                  "layer": str(layer), "movable": bool(movable)})
        if movable:
            self.movable_records.append({"kind": "free", "text_index": index})
        return index

    def arrow_head(self, x, y, dx, dy, size=1.5, layer="DIM"):
        length = finite(size, 1.5)
        norm = math.hypot(dx, dy)
        if norm < 1e-6:
            return
        ux = dx / norm
        uy = dy / norm
        px = -uy
        py = ux
        first = self.line(layer, x, y, x - ux * length + px * length * 0.32,
                          y - uy * length + py * length * 0.32, glyph=True)
        second = self.line(layer, x, y, x - ux * length - px * length * 0.32,
                           y - uy * length - py * length * 0.32, glyph=True)
        return [first, second]

    def dim_h(self, x1, x2, base_y, ref_y, value, text=None, size=3.5, layer="DIM", label_right=False):
        """
        水平尺寸：真实 DIMENSION 实体 + SVG 用图元
        """
        left = min(x1, x2)
        right = max(x1, x2)
        direction = 1.0 if base_y >= ref_y else -1.0
        gap = 1.0
        over = 1.8
        own_lines = []
        own_lines.append(self.line(layer, left, ref_y + direction * gap, left,
                                   base_y + direction * over, glyph=True))
        own_lines.append(self.line(layer, right, ref_y + direction * gap, right,
                                   base_y + direction * over, glyph=True))
        label = text if text is not None else f"{value:.3f}".rstrip("0").rstrip(".")
        # 尺寸线在文字处断开；短尺寸按降级方案把文字/箭头移到线外
        center = (left + right) / 2.0
        text_px = text_width(label, size)
        fallback = short_dimension_layout(right - left, text_px, size) if short_dimension_layout else {
            "mode": "normal", "text_offset": 0.0, "break_width": text_px + 1.8, "arrow_inside": True}
        if fallback["mode"] == "normal":
            half_gap = fallback["break_width"] / 2.0
            if right - left > half_gap * 2.0 + 2.0:
                own_lines.append(self.line(layer, left, base_y, center - half_gap, base_y, glyph=True))
                own_lines.append(self.line(layer, center + half_gap, base_y, right, base_y, glyph=True))
            else:
                own_lines.append(self.line(layer, left, base_y, right, base_y, glyph=True))
            text_offset = 1.8
        else:
            own_lines.append(self.line(layer, left, base_y, right, base_y, glyph=True))
            text_offset = fallback["text_offset"] + 1.8
        if fallback.get("arrow_inside", True):
            own_lines.extend(self.arrow_head(left, base_y, -1.0, 0.0, 1.4, layer) or [])
            own_lines.extend(self.arrow_head(right, base_y, 1.0, 0.0, 1.4, layer) or [])
        else:
            own_lines.extend(self.arrow_head(left, base_y, 1.0, 0.0, 1.4, layer) or [])
            own_lines.extend(self.arrow_head(right, base_y, -1.0, 0.0, 1.4, layer) or [])
        if label_right:
            # 行程短且下方紧邻下一张剖视时，将数字放在右侧引出段上方。
            own_lines.append(self.line(layer, right, base_y, right + text_px + 5, base_y, glyph=True))
            center = right + 3 + text_px / 2
            label_y = base_y + 1.4
        else:
            label_y = base_y + direction * (text_offset + 0.8)
        text_index = self.text(layer, center, label_y, label, size, anchor="middle", glyph=True)
        self.dim_text_records.append({"text_index": text_index, "text": label, "fixed": label_right,
                                      "x": float(center), "y": float(label_y if label_right else base_y + direction * 1.8),
                                      "size": finite(size, 3.5), "rotate": 0.0,
                                      "line_indices": [index for index in own_lines if index is not None]})
        self.stats["dims"] += 1
        self.dimensions.append({
            "layer": layer, "angle": 0.0, "p1": (left, ref_y), "p2": (right, ref_y),
            "base": ((left + right) / 2.0, base_y), "text": label,
            "value": value,
        })

    def dim_v(self, y1, y2, base_x, ref_x, value, text=None, size=3.5, layer="DIM"):
        bottom = min(y1, y2)
        top = max(y1, y2)
        direction = 1.0 if base_x >= ref_x else -1.0
        gap = 1.0
        over = 1.8
        own_lines = []
        own_lines.append(self.line(layer, ref_x + direction * gap, bottom,
                                   base_x + direction * over, bottom, glyph=True))
        own_lines.append(self.line(layer, ref_x + direction * gap, top,
                                   base_x + direction * over, top, glyph=True))
        label = text if text is not None else f"{value:.3f}".rstrip("0").rstrip(".")
        # 竖向尺寸线沿文字高度断开；短尺寸按降级方案把文字/箭头移到线外
        center = (bottom + top) / 2.0
        text_px = text_width(label, size)
        fallback = short_dimension_layout(top - bottom, text_px, size) if short_dimension_layout else {
            "mode": "normal", "text_offset": 0.0, "break_width": text_px + 1.8, "arrow_inside": True}
        if fallback["mode"] == "normal":
            half_gap = fallback["break_width"] / 2.0
            if top - bottom > half_gap * 2.0 + 2.0:
                own_lines.append(self.line(layer, base_x, bottom, base_x, center - half_gap, glyph=True))
                own_lines.append(self.line(layer, base_x, center + half_gap, base_x, top, glyph=True))
            else:
                own_lines.append(self.line(layer, base_x, bottom, base_x, top, glyph=True))
            text_offset = 2.4
        else:
            own_lines.append(self.line(layer, base_x, bottom, base_x, top, glyph=True))
            text_offset = fallback["text_offset"] + 1.8
        if fallback.get("arrow_inside", True):
            own_lines.extend(self.arrow_head(base_x, bottom, 0.0, -1.0, 1.4, layer) or [])
            own_lines.extend(self.arrow_head(base_x, top, 0.0, 1.0, 1.4, layer) or [])
        else:
            own_lines.extend(self.arrow_head(base_x, bottom, 0.0, 1.0, 1.4, layer) or [])
            own_lines.extend(self.arrow_head(base_x, top, 0.0, -1.0, 1.4, layer) or [])
        text_index = self.text(layer, base_x + direction * (text_offset + 0.8), center, label, size,
                               anchor="middle", rotate=90.0, glyph=True)
        self.dim_text_records.append({"text_index": text_index, "text": label,
                                      "x": float(base_x + direction * 2.4), "y": float(center),
                                      "size": finite(size, 3.5), "rotate": 90.0,
                                      "line_indices": [index for index in own_lines if index is not None]})
        self.stats["dims"] += 1
        self.dimensions.append({
            "layer": layer, "angle": 90.0, "p1": (ref_x, bottom), "p2": (ref_x, top),
            "base": (base_x, (bottom + top) / 2.0), "text": label,
            "value": value,
        })

    def pin_detail_dimensions(self, first):
        """
        局部剖视内已有标注带，避免避让整幅视图时把尺寸推到框外
        """
        for spec, record in zip(self.dimensions[first:], self.dim_text_records[first:], strict=True):
            bx, by = spec["base"]
            if spec["angle"] == 90:
                bx -= 3.0
            else:
                # 下端孔径文字置于尺寸线外侧，避开窄孔的两条尺寸界线与中心线。
                span = abs(spec["p2"][0] - spec["p1"][0])
                outside = 3.8 if span < text_width(record["text"], record["size"]) + 2 else 2.2
                by += 2.2 if by >= spec["p1"][1] else -outside
            record.update({"fixed": True, "x": bx, "y": by})
            self.set_text_position(record["text_index"], bx, by)

    def leader(self, from_point, elbow, to_point, label, size=2.3, layer="DIM"):
        first = self.line(layer, from_point[0], from_point[1], elbow[0], elbow[1], glyph=True)
        second = self.line(layer, elbow[0], elbow[1], to_point[0], to_point[1], glyph=True)
        arrows = self.arrow_head(from_point[0], from_point[1],
                                 elbow[0] - from_point[0], elbow[1] - from_point[1], 1.4, layer)
        anchor = "start" if to_point[0] >= elbow[0] else "end"
        text_index = self.text(layer, to_point[0] + (0.6 if anchor == "start" else -0.6),
                               to_point[1] - 1.0, label, size, anchor=anchor)
        self.leaders.append({"points": [(from_point[0], from_point[1]), (elbow[0], elbow[1]),
                                        (to_point[0], to_point[1])], "layer": layer})
        self.movable_records.append({
            "kind": "leader", "anchor": (float(from_point[0]), float(from_point[1])),
            "text": str(label), "size": finite(size, 2.3), "text_index": text_index,
            "line_indices": [first, second], "arrow_indices": list(arrows or []),
            "leader_index": len(self.leaders) - 1, "layer": layer,
        })
        self.stats["leaders"] += 1

    def leader_line(self, points, layer="DIM", arrow=True):
        """
        引线折线：SVG 同时画折线与箭头，DXF 由 build_dxf 落真实 LEADER 实体
        """
        clean = []
        for point in points or []:
            if point is None or len(point) < 2:
                continue
            if not all(math.isfinite(value) for value in (point[0], point[1])):
                continue
            entry = (float(point[0]), float(point[1]))
            if clean and abs(clean[-1][0] - entry[0]) < 1e-4 and abs(clean[-1][1] - entry[1]) < 1e-4:
                continue
            clean.append(entry)
        if len(clean) < 2:
            return None
        line_indices = []
        for index in range(len(clean) - 1):
            line_indices.append(self.line(layer, clean[index][0], clean[index][1],
                                          clean[index + 1][0], clean[index + 1][1], glyph=True))
        arrow_indices = []
        if arrow:
            direction_x = clean[1][0] - clean[0][0]
            direction_y = clean[1][1] - clean[0][1]
            arrow_indices = self.arrow_head(clean[0][0], clean[0][1], direction_x, direction_y,
                                            1.4, layer) or []
        self.leaders.append({"points": clean, "layer": layer})
        self.stats["leaders"] += 1
        return {"points": clean, "line_indices": line_indices, "arrow_indices": arrow_indices,
                "leader_index": len(self.leaders) - 1, "layer": layer}

    def annotate(self, points, label, layer="DIM", size=2.1, text_point=None, anchor="start", fixed=False):
        """
        配合/粗糙度/热处理引线注记：真实 LEADER 打向特征，MTEXT 写注记
        """
        content = str(label or "")
        if content == "":
            return False
        info = self.leader_line(points, layer)
        if not info:
            return False
        target = text_point if text_point is not None else points[-1]
        text_index = self.text(layer, target[0], target[1], content, size, anchor=anchor, mtext=True)
        self.annotations.append({"label": content, "layer": layer})
        if fixed:
            return True
        self.movable_records.append({
            "kind": "leader", "anchor": info["points"][0], "text": content,
            "size": finite(size, 2.1), "text_index": text_index,
            "line_indices": info["line_indices"], "arrow_indices": info["arrow_indices"],
            "leader_index": info["leader_index"], "layer": layer,
        })
        return True

    def balloon(self, number, cx, cy, points, layer="BOM", radius=3.0, size=2.4):
        """
        BOM 气泡：CIRCLE + LEADER + 序号 TEXT，序号与明细表行号一一对应
        """
        if not all(math.isfinite(value) for value in (cx, cy)):
            return False
        sequence = int(finite(number, 0))
        if sequence <= 0:
            return False
        circle_index = self.circle(layer, cx, cy, radius)
        text_index = self.text(layer, cx, cy - finite(size, 2.4) * 0.36, str(sequence),
                               finite(size, 2.4), anchor="middle", bold=True)
        clean = [(float(point[0]), float(point[1])) for point in points or []
                 if point is not None and len(point) >= 2
                 and all(math.isfinite(value) for value in (point[0], point[1]))]
        info = None
        if clean:
            last = clean[-1]
            dx = cx - last[0]
            dy = cy - last[1]
            norm = math.hypot(dx, dy)
            if norm > radius * 0.4:
                clean.append((cx - dx / norm * radius, cy - dy / norm * radius))
            info = self.leader_line(clean, layer)
        balloon_index = len(self.balloons)
        self.balloons.append({"no": sequence, "xMm": round_to(cx, 1), "yMm": round_to(cy, 1),
                              "radiusMm": round_to(radius, 1)})
        self.movable_records.append({
            "kind": "balloon", "anchor": (clean[0][0], clean[0][1]) if clean else (cx, cy),
            "circle_index": circle_index, "text_index": text_index,
            "radius": finite(radius, 3.0), "balloon_index": balloon_index,
            "line_indices": info["line_indices"] if info else [],
            "arrow_indices": info["arrow_indices"] if info else [],
            "leader_index": info["leader_index"] if info else None, "layer": layer,
        })
        self.stats["balloons"] += 1
        return True

    def detail_frame(self, x, y_bottom, width, height, label, scale_label, layer="BOM", sub_label=""):
        """
        局部放大/剖视的图框与标注，图框坐标是图纸毫米
        """
        self.add_view_box(x, y_bottom, width, height, label)
        self.rect(layer, x, y_bottom, width, height)
        self.text("TEXT", x, y_bottom + height + 2.6, label, 2.6, bold=True)
        self.text("TEXT", x + width, y_bottom + height + 2.6, scale_label, 2.2, anchor="end")
        if sub_label:
            self.text("TEXT", x, y_bottom - 3.6, sub_label, 2.0)
        self.detail_views.append({
            "label": label,
            "scale": scale_label,
            "widthMm": round_to(width, 1),
            "heightMm": round_to(height, 1),
            "subLabel": sub_label,
        })

    def hole_table(self, x, y_top, heading, columns, rows, row_height=5.0, header_height=6.0,
                   font_size=2.0, plate_id="", layer="BOM"):
        """
        孔表：线框 + 表头/单元格文字（DXF 里是 LINE/LWPOLYLINE + TEXT 组成的表框）
        """
        height = self.draw_table(x, y_top, columns, rows, row_height=row_height,
                                 header_height=header_height, heading=heading, layer=layer,
                                 font_size=font_size)
        self.hole_tables.append({
            "heading": heading,
            "rows": len(rows),
            "plateId": str(plate_id or ""),
            "columns": [str(column.get("title") or "") for column in columns],
            "rowHeightMm": round_to(row_height, 1),
        })
        return height

    def roughness(self, x, y, value, layer="TEXT", size=2.0):
        """
        表面粗糙度符号：简化双斜线 + 数值，SVG/PDF/DXF 同步
        """
        content = str(value or "")
        if content == "":
            return
        self.line(layer, x, y, x + 1.6, y + 1.6)
        self.line(layer, x + 1.6, y + 1.6, x + 3.6, y - 0.6)
        self.text("TEXT", x + 4.2, y - 0.2, content, size, mtext=True)

    def hatch(self, loops, spacing=2.5, angle=45.0, layer="HATCH"):
        segments = hatch_segments(loops, spacing, angle)
        for x1, y1, x2, y2 in segments:
            self.line(layer, x1, y1, x2, y2)
        self.stats["hatchSegments"] += len(segments)
        return len(segments)

    def draw_frame(self):
        frame = self.frame
        if zone_layout is not None and self.metrics is not None and LayoutRect is not None:
            outer = LayoutRect(5.0, 5.0, self.width_mm - 5.0, self.height_mm - 5.0)
            inner = LayoutRect(frame["left"], frame["bottom"], frame["right"], frame["top"])
            info = {
                "width": self.width_mm, "height": self.height_mm,
                "outer": outer, "frame": inner,
                "zoneColumns": zone_count(inner.width), "zoneRows": zone_count(inner.height),
            }
            self.rect("FRAME", inner.left, inner.bottom, inner.width, inner.height)
            self.rect("FRAME", outer.left, outer.bottom, outer.width, outer.height)
            layout = zone_layout(info, self.metrics)
            for x1, y1, x2, y2 in layout["lines"]:
                self.line("FRAME", x1, y1, x2, y2)
            for item in layout["texts"]:
                self.text("FRAME", item["x"], item["y"], item["text"], item["size"],
                          anchor=item.get("anchor", "middle"))
            return
        self.rect("FRAME", frame["left"], frame["bottom"],
                  frame["right"] - frame["left"], frame["top"] - frame["bottom"])
        span_x = frame["right"] - frame["left"]
        span_y = frame["top"] - frame["bottom"]
        columns = int(clamp(round(span_x / 90.0), 4, 8))
        rows = int(clamp(round(span_y / 90.0), 3, 6))
        letters = "ABCDEFGH"
        for index in range(1, columns):
            x = frame["left"] + span_x * index / columns
            self.line("FRAME", x, frame["top"], x, frame["top"] - 4.0)
            self.line("FRAME", x, frame["bottom"], x, frame["bottom"] + 4.0)
        for index in range(columns):
            x = frame["left"] + span_x * (index + 0.5) / columns
            self.text("FRAME", x, frame["top"] - 4.0, str(index + 1), 2.6, anchor="middle")
            # 底部编号放在图框外，避免被标题栏覆盖
            self.text("FRAME", x, frame["bottom"] - 1.6, str(index + 1), 2.6, anchor="middle")
        for index in range(1, rows):
            y = frame["bottom"] + span_y * index / rows
            self.line("FRAME", frame["left"], y, frame["left"] - 4.0, y)
            self.line("FRAME", frame["right"], y, frame["right"] + 4.0, y)
        for index in range(rows):
            y = frame["bottom"] + span_y * (index + 0.5) / rows
            label = letters[index] if index < len(letters) else str(index + 1)
            # 分区号放在刻线外侧，避免与中心标记的短刻线相交
            self.text("FRAME", frame["left"] - 6.0, y - 1.0, label, 2.6, anchor="middle")
            self.text("FRAME", frame["right"] + 6.0, y - 1.0, label, 2.6, anchor="middle")
        middle_x = (frame["left"] + frame["right"]) / 2.0
        middle_y = (frame["bottom"] + frame["top"]) / 2.0
        self.line("FRAME", middle_x, frame["top"], middle_x, frame["top"] + 5.0)
        self.line("FRAME", middle_x, frame["bottom"], middle_x, frame["bottom"] - 5.0)
        self.line("FRAME", frame["left"], middle_y, frame["left"] - 3.0, middle_y)
        self.line("FRAME", frame["right"], middle_y, frame["right"] + 3.0, middle_y)


    def draw_title_block(self, meta):
        kernel = self.layout_kernel_or_fail()
        block = self.title_block
        layout = kernel["title"](block["x"], block["y"], block["w"], block["h"], meta,
                                 metrics=self.metrics)
        self.emit_layout_lines("TITLE", layout["lines"])
        self.emit_layout_texts("TITLE", layout["texts"])
        self.record_layout("titleBlock", layout, "标题栏", register=False)
        return layout

    def draw_notes_box(self, x, y_top, width, height, heading, notes, base_size=2.6):
        kernel = self.layout_kernel_or_fail()
        layout = kernel["notes"](x, y_top, width, height, heading, notes,
                                 metrics=self.metrics, base_size=base_size)
        self.emit_layout_lines("TITLE", layout["lines"])
        self.emit_layout_texts("TEXT", layout["texts"], mtext_roles=("body",))
        self.record_layout("notes", layout, heading or "注释框")
        return layout

    def draw_table(self, x, y_top, columns, rows, row_height=5.0, header_height=6.0,
                   heading="", layer="BOM", font_size=2.3, max_height=None):
        kernel = self.layout_kernel_or_fail()
        layout = kernel["table"](x, y_top, columns, rows, row_height=row_height,
                                 header_height=header_height, heading=heading,
                                 font_size=font_size, max_height=max_height,
                                 metrics=self.metrics)
        self.emit_layout_lines(layer, layout["lines"])
        self.emit_layout_texts(layer, layout["texts"])
        self.record_layout("table", layout, heading or "表格")
        return layout["height"]

    def add_view_box(self, x, y, width, height, label=""):
        """
        登记视图包围盒：标注求解时标签与引线不得穿过其他视图
        """
        self.view_boxes.append((float(x), float(y), float(x) + float(width),
                                float(y) + float(height), str(label or "view")))

    def view_label(self, x, y, label, sub_label="", size=3.4):
        indices = [self.text("TEXT", x, y, label, size, anchor="middle", bold=True)]
        lines = [{"text": label, "size": finite(size, 3.4), "dy": 0.0}]
        if sub_label:
            indices.append(self.text("TEXT", x, y - 4.4, sub_label, 2.4, anchor="middle"))
            lines.append({"text": sub_label, "size": 2.4, "dy": -4.4})
        self.movable_records.append({"kind": "view_label", "text_indices": indices,
                                     "base": (float(x), float(y)), "lines": lines})

    def center_cross(self, cx, cy, size=6.0, layer="CENTER"):
        self.line(layer, cx - size / 2.0, cy, cx + size / 2.0, cy)
        self.line(layer, cx, cy - size / 2.0, cx, cy + size / 2.0)


def draw_layer_legend(sheet, x, y_top, width=210.0):
    """
    图线与图层说明：同时给 HATCH / HIDDEN / CENTER / BOM 图层提供实体样例
    """
    rows = [
        ("OUTLINE", "可见轮廓 / 粗实线"),
        ("HIDDEN", "不可见轮廓 / 虚线"),
        ("CENTER", "中心线 / 点划线"),
        ("DIM", "尺寸标注 / 尺寸界线"),
        ("HATCH", "剖面线 / 45° 细实线"),
    ]
    header_height = 6.0
    row_height = 5.6
    height = header_height + len(rows) * row_height
    sheet.rect("BOM", x, y_top - height, width, height)
    sheet.line("BOM", x, y_top - header_height, x + width, y_top - header_height)
    sheet.text("BOM", x + 2.0, y_top - header_height + 1.7, "图线与图层说明", 2.3, bold=True)
    sheet.text("BOM", x + 44.0, y_top - header_height + 1.7, "图层 / LAYER", 2.0, bold=True)
    sheet.text("BOM", x + 96.0, y_top - header_height + 1.7, "用途", 2.0, bold=True)
    for index, (layer, label) in enumerate(rows):
        y = y_top - header_height - index * row_height
        top = y - row_height
        if index > 0:
            sheet.line("BOM", x, y, x + width, y)
        sheet.line("BOM", x + 42.0, y, x + 42.0, top)
        sheet.line("BOM", x + 92.0, y, x + 92.0, top)
        middle = y - row_height / 2.0
        if layer == "HATCH":
            loop = [(x + 6.0, middle - 1.8), (x + 34.0, middle - 1.8), (x + 34.0, middle + 1.8),
                    (x + 6.0, middle + 1.8)]
            sheet.polyline("OUTLINE", loop, True)
            sheet.hatch([loop], spacing=1.6, angle=45.0)
        else:
            sheet.line(layer, x + 6.0, middle, x + 34.0, middle)
            if layer in ("HIDDEN", "CENTER"):
                sheet.text("TEXT", x + 35.0, middle - 0.7, "─", 2.0)
        sheet.text("TEXT", x + 44.0, top + 1.7, layer, 2.0)
        sheet.text("TEXT", x + 94.0, top + 1.7, label, 2.0)
    return height


def write_svg(sheet, path):
    """
    纯 SVG 字符串：图纸毫米 viewBox、中文系统字体栈、无 script 无外链
    """
    width = sheet.width_mm
    height = sheet.height_mm
    parts = ['<?xml version="1.0" encoding="UTF-8"?>']
    parts.append(
        '<svg xmlns="http://www.w3.org/2000/svg" width="' + svg_number(width) + 'mm" height="'
        + svg_number(height) + 'mm" viewBox="0 0 ' + svg_number(width) + " " + svg_number(height)
        + '" font-family="Noto Sans SC, PingFang SC, Microsoft YaHei, sans-serif">'
    )
    parts.append("<title>" + xml_escape(sheet.title + " " + sheet.drawing_no) + "</title>")
    parts.append(
        "<desc>" + xml_escape("iuniva 模具加工图，图纸毫米坐标，图层：" + "/".join(LAYER_ORDER))
        + "，三维实体真实投影</desc>"
    )
    parts.append('<rect x="0" y="0" width="' + svg_number(width) + '" height="' + svg_number(height)
                 + '" fill="#ffffff"/>')
    for layer_name in LAYER_ORDER:
        layer = LAYERS[layer_name]
        path_parts = []
        circles = []
        for entity in sheet.entities:
            if entity["layer"] != layer_name or entity["type"] == "text":
                continue
            if entity["type"] == "line":
                path_parts.append("M " + svg_number(entity["x1"]) + " " + svg_number(height - entity["y1"])
                                  + " L " + svg_number(entity["x2"]) + " " + svg_number(height - entity["y2"]))
            elif entity["type"] == "polyline":
                first = entity["points"][0]
                path_parts.append("M " + svg_number(first[0]) + " " + svg_number(height - first[1]))
                for point in entity["points"][1:]:
                    path_parts.append("L " + svg_number(point[0]) + " " + svg_number(height - point[1]))
                if entity["closed"]:
                    path_parts.append("Z")
            elif entity["type"] == "circle":
                circles.append(entity)
            elif entity["type"] == "arc":
                path_parts.append(svg_arc(entity, height))
        if not path_parts and not circles:
            continue
        dash = ""
        if layer_name == "HIDDEN":
            dash = ' stroke-dasharray="3 2"'
        elif layer_name == "CENTER":
            dash = ' stroke-dasharray="6.5 1.5 1 1.5"'
        parts.append('<g data-layer="' + layer_name + '" fill="none" stroke="' + layer["svg"]
                     + '" stroke-width="' + svg_number(layer["width"])
                     + '" stroke-linecap="round" stroke-linejoin="round"' + dash + ">")
        if path_parts:
            parts.append('<path d="' + " ".join(path_parts) + '"/>')
        for circle in circles:
            parts.append('<circle cx="' + svg_number(circle["cx"]) + '" cy="'
                         + svg_number(height - circle["cy"]) + '" r="' + svg_number(circle["r"]) + '"/>')
        parts.append("</g>")
    text_entities = [entity for entity in sheet.entities if entity["type"] == "text"]
    if text_entities:
        parts.append('<g data-layer="TEXT" stroke="none">')
        for entity in text_entities:
            layer = LAYERS.get(entity["layer"], LAYERS["TEXT"])
            color = entity.get("color") or layer["svg"]
            weight = ' font-weight="600"' if entity["bold"] else ""
            rotate = ""
            if abs(finite(entity.get("rotate"))) > 0.0001:
                rotate = (' transform="rotate(' + svg_number(-entity["rotate"]) + " "
                          + svg_number(entity["x"]) + " " + svg_number(height - entity["y"]) + ')"')
            parts.append(
                '<text x="' + svg_number(entity["x"]) + '" y="' + svg_number(height - entity["y"])
                + '" font-size="' + svg_number(entity["size"]) + '" fill="' + color + '" text-anchor="'
                + entity["anchor"] + '"' + weight + rotate + ">" + xml_escape(entity["text"]) + "</text>"
            )
        parts.append("</g>")
    parts.append("</svg>")
    payload = "\n".join(parts) + "\n"
    with open(path, "w", encoding="utf-8") as handle:
        handle.write(payload)
    return len(payload.encode("utf-8"))


def make_dxf_deterministic(path):
    """
    清除 ezdxf 写入的随机 GUID 与版本时间戳，保证同一输入两次输出字节一致
    """
    try:
        with open(path, "r", encoding="utf-8", errors="replace") as handle:
            text = handle.read()
    except Exception:
        return
    text = re.sub(r"\{[0-9A-Fa-f]{8}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{12}\}",
                  "{00000000-0000-0000-0000-000000000000}", text)
    # ezdxf 保存时会用当前时间重写 $TDCREATE / $TDUPDATE（儒略日浮点数）
    text = re.sub(r"\b24\d{5}\.\d+", "2460000.5", text)
    text = re.sub(r"(\d+\.\d+\.\d+) @ \d{4}-\d{2}-\d{2}T[0-9:.+\-]+",
                  r"\1 @ 2026-01-01T00:00:00+00:00", text)
    try:
        with open(path, "w", encoding="utf-8", newline="") as handle:
            handle.write(text)
    except Exception:
        pass


def build_dxf(sheet):
    """
    构造 R2010 DXF：图层/线型/CN 文字样式/MOLD 标注样式 + 真实 DIMENSION 实体
    """
    try:
        import ezdxf
    except ImportError as exc:
        raise DependencyError("缺少二维图纸生成组件，请检查计算环境配置后重试")
    from ezdxf.enums import TextEntityAlignment

    doc = ezdxf.new("R2010", setup=True)
    # 确定性：固定 DXF 创建/修改时间（ezdxf 默认写入当前时间，两次输出会不同）
    doc.header["$TDCREATE"] = 2457388.5
    doc.header["$TDUPDATE"] = 2457388.5
    doc.units = ezdxf.units.MM
    doc.header["$INSUNITS"] = 4
    doc.header["$MEASUREMENT"] = 1
    doc.header["$LTSCALE"] = 1.0
    doc.header["$EXTMIN"] = (0.0, 0.0, 0.0)
    doc.header["$EXTMAX"] = (sheet.width_mm, sheet.height_mm, 0.0)
    for name, spec in LINETYPES.items():
        if name in doc.linetypes:
            continue
        pattern = list(spec["pattern"])
        if pattern:
            pattern[0] = sum(abs(value) for value in pattern[1:])
        try:
            doc.linetypes.add(name, pattern=pattern, description=spec["description"])
        except Exception:
            continue
    for name in LAYER_ORDER:
        layer_spec = LAYERS[name]
        try:
            if name in doc.layers:
                layer = doc.layers.get(name)
                layer.color = layer_spec["aci"]
                layer.dxf.linetype = layer_spec["linetype"]
                layer.dxf.lineweight = 25
            else:
                doc.layers.add(name, color=layer_spec["aci"], linetype=layer_spec["linetype"], lineweight=25)
        except Exception:
            doc.layers.add(name, color=layer_spec["aci"])
    try:
        if "CN" not in doc.styles:
            doc.styles.add("CN", font="simsun.ttc")
    except Exception:
        pass
    dimstyle = doc.dimstyles.add("MOLD")
    dimstyle.dxf.dimtxt = 3.5
    dimstyle.dxf.dimasz = 2.0
    dimstyle.dxf.dimexe = 1.5
    dimstyle.dxf.dimexo = 1.0
    dimstyle.dxf.dimgap = 0.8
    dimstyle.dxf.dimdec = 1
    dimstyle.dxf.dimtad = 1
    dimstyle.dxf.dimlunit = 2
    dimstyle.dxf.dimzin = 8
    dimstyle.dxf.dimscale = 1.0
    dimstyle.dxf.dimtxsty = "CN" if "CN" in doc.styles else "Standard"
    dimstyle.dxf.dimclrd = 256
    dimstyle.dxf.dimclre = 256
    dimstyle.dxf.dimclrt = 256
    dimstyle.dxf.dimtih = 0
    dimstyle.dxf.dimtoh = 0

    modelspace = doc.modelspace()
    anchor_map = {
        "start": TextEntityAlignment.LEFT,
        "middle": TextEntityAlignment.MIDDLE_CENTER,
        "end": TextEntityAlignment.RIGHT,
    }
    dimension_indices = write_sheet_dimensions(sheet, modelspace, "MOLD")
    for index, entity in enumerate(sheet.entities):
        entity_type = entity["type"]
        if index in dimension_indices or (entity.get("glyph") and entity_type != "text"):
            continue
        layer = entity["layer"]
        try:
            if entity_type == "line":
                modelspace.add_line((entity["x1"], entity["y1"]), (entity["x2"], entity["y2"]),
                                    dxfattribs={"layer": layer})
            elif entity_type == "polyline":
                modelspace.add_lwpolyline(entity["points"], close=entity["closed"], dxfattribs={"layer": layer})
            elif entity_type == "circle":
                modelspace.add_circle((entity["cx"], entity["cy"]), entity["r"], dxfattribs={"layer": layer})
            elif entity_type == "arc":
                modelspace.add_arc((entity["cx"], entity["cy"]), entity["r"],
                                   entity["startDeg"], entity["endDeg"], dxfattribs={"layer": layer})
            elif entity_type == "text":
                if entity.get("mtext"):
                    # P0 契约要求 DXF 有真实 MTEXT：引线注记与部分说明文字走 MTEXT
                    mtext_entity = modelspace.add_mtext(
                        entity["text"],
                        dxfattribs={"layer": layer,
                                    "style": "CN" if "CN" in doc.styles else "Standard",
                                    "char_height": entity["size"],
                                    "rotation": entity.get("rotate") or 0.0},
                    )
                    mtext_entity.set_location(
                        (entity["x"], entity["y"] + entity["size"] * 0.35),
                        attachment_point=MTEXT_ATTACHMENT.get(entity.get("anchor"), 4),
                    )
                else:
                    text_entity = modelspace.add_text(
                        entity["text"], height=entity["size"],
                        dxfattribs={"layer": layer, "style": "CN" if "CN" in doc.styles else "Standard",
                                    "rotation": entity.get("rotate") or 0.0},
                    )
                    text_entity.set_placement(
                        (entity["x"], entity["y"]),
                        align=anchor_map.get(entity.get("anchor"), TextEntityAlignment.LEFT),
                    )
        except Exception:
            continue
    failed_dims = 0
    failed_leaders = 0
    for leader in sheet.leaders:
        try:
            points = [(float(point[0]), float(point[1])) for point in leader.get("points") or []
                      if point is not None and len(point) >= 2]
            if len(points) < 2:
                continue
            modelspace.add_leader(points, dimstyle="MOLD",
                                  dxfattribs={"layer": str(leader.get("layer") or "DIM")})
        except Exception:
            failed_leaders += 1
            continue
    return doc, failed_dims, failed_leaders


def read_dxf_stats(path, dimensions):
    """
    用 ezdxf 读回 DXF 做自检，返回实体统计
    """
    import ezdxf

    doc = ezdxf.readfile(path)
    modelspace = doc.modelspace()
    counts = {}
    layers = set()
    for entity in modelspace:
        entity_type = entity.dxftype()
        counts[entity_type] = counts.get(entity_type, 0) + 1
        layers.add(entity.dxf.layer)
    audit_errors = 0
    try:
        auditor = doc.audit()
        audit_errors = len(auditor.errors)
    except Exception:
        audit_errors = -1
    return {
        **verify_sheet_dimensions(modelspace, dimensions),
        "counts": counts,
        "layerNames": sorted(layers),
        "entityCount": sum(counts.values()),
        "dimCount": counts.get("DIMENSION", 0),
        "leaderCount": counts.get("LEADER", 0),
        "mtextCount": counts.get("MTEXT", 0),
        "textCount": counts.get("TEXT", 0),
        "circleCount": counts.get("CIRCLE", 0),
        "lineCount": counts.get("LINE", 0) + counts.get("LWPOLYLINE", 0),
        "insUnits": int(doc.header.get("$INSUNITS", 0)),
        "auditErrors": audit_errors,
        "version": doc.dxfversion,
    }


MATPLOTLIB_STATE = {"configured": False, "font": "", "warning": ""}


def configure_matplotlib():
    """
    配置 matplotlib 中文字体，与 L1 图纸方案一致
    """
    if MATPLOTLIB_STATE["configured"]:
        return MATPLOTLIB_STATE
    try:
        import matplotlib
        matplotlib.use("Agg")
        from matplotlib import font_manager
    except ImportError as exc:
        raise DependencyError("缺少图纸打印与图片生成组件，请检查计算环境配置后重试")
    names = set()
    for font in font_manager.fontManager.ttflist:
        try:
            names.add(font.name)
        except Exception:
            continue
    chosen = ""
    for candidate in FONT_CANDIDATES:
        if candidate in names:
            chosen = candidate
            break
    warning = ""
    if not chosen:
        chosen = "DejaVu Sans"
        warning = "系统中没有找到中文字体（Arial Unicode MS / PingFang SC / Heiti TC），中文标注可能显示为方框"
    matplotlib.rcParams["font.family"] = "sans-serif"
    matplotlib.rcParams["font.sans-serif"] = [chosen, "DejaVu Sans", "sans-serif"]
    matplotlib.rcParams["axes.unicode_minus"] = False
    matplotlib.rcParams["pdf.fonttype"] = 42
    MATPLOTLIB_STATE.update({"configured": True, "font": chosen, "warning": warning})
    return MATPLOTLIB_STATE


def render_sheet_pdf_png(doc, sheet, pdf_path, png_path, dpi):
    """
    用 ezdxf 的 matplotlib 后端把整张图纸渲染成白底黑线的 PDF 与 PNG
    """
    state = configure_matplotlib()
    import matplotlib.pyplot as plt
    from ezdxf.addons.drawing import Frontend, RenderContext
    from ezdxf.addons.drawing.config import BackgroundPolicy, ColorPolicy, Configuration
    from ezdxf.addons.drawing.matplotlib import MatplotlibBackend

    figure = plt.figure(figsize=(sheet.width_mm / 25.4, sheet.height_mm / 25.4))
    axis = figure.add_axes([0.0, 0.0, 1.0, 1.0])
    backend = MatplotlibBackend(axis, adjust_figure=False)
    configuration = Configuration(background_policy=BackgroundPolicy.WHITE, color_policy=ColorPolicy.BLACK)
    Frontend(RenderContext(doc), backend, config=configuration).draw_layout(doc.modelspace(), finalize=True)
    axis.set_xlim(0.0, sheet.width_mm)
    axis.set_ylim(0.0, sheet.height_mm)
    axis.set_aspect("equal")
    axis.set_axis_off()
    figure.patch.set_facecolor("white")
    axis.set_facecolor("white")
    figure.savefig(pdf_path, format="pdf", dpi=dpi, facecolor="white")
    figure.savefig(png_path, format="png", dpi=dpi, facecolor="white")
    plt.close(figure)
    return state["warning"]



SCALE_CHOICES = [
    (1.0, "1:1"),
    (0.5, "1:2"),
    (0.4, "1:2.5"),
    (0.25, "1:4"),
    (0.2, "1:5"),
    (0.1, "1:10"),
    (0.05, "1:20"),
    (0.02, "1:50"),
]


def fit_scale(model_width, model_height, box_width, box_height, allow_enlargement=False):
    """
    从标准比例里挑一个能放进视图框的最大比例
    """
    width = max(1.0, finite(model_width, 1.0))
    height = max(1.0, finite(model_height, 1.0))
    choices = [(2.0, "2:1"), *SCALE_CHOICES] if allow_enlargement else SCALE_CHOICES
    for scale, label in choices:
        if width * scale <= box_width and height * scale <= box_height:
            return scale, label
    return SCALE_CHOICES[-1]


def make_mapper(model_min, model_max, sheet_x, sheet_y, scale):
    """
    把模型二维坐标映射到图纸坐标：sheet_x/sheet_y 是模型左下角对应的图纸点
    """
    return {
        "mx": finite(model_min[0]),
        "my": finite(model_min[1]),
        "widthMm": (finite(model_max[0]) - finite(model_min[0])) * scale,
        "heightMm": (finite(model_max[1]) - finite(model_min[1])) * scale,
        "x": finite(sheet_x),
        "y": finite(sheet_y),
        "s": scale,
    }


def map_point(mapper, x, y):
    return (mapper["x"] + (finite(x) - mapper["mx"]) * mapper["s"],
            mapper["y"] + (finite(y) - mapper["my"]) * mapper["s"])


def resolve_existing_path(value, base_dirs):
    if not isinstance(value, str) or value.strip() == "":
        return ""
    candidate = value.strip()
    if os.path.isabs(candidate):
        return candidate if os.path.exists(candidate) else ""
    for base in base_dirs:
        if not base:
            continue
        path = os.path.abspath(os.path.join(base, candidate))
        if os.path.exists(path):
            return path
    return ""


def translate_shape(shape, dx, dy, dz):
    try:
        from OCP.BRepBuilderAPI import BRepBuilderAPI_Transform
        from OCP.gp import gp_Trsf, gp_Vec

        transform = gp_Trsf()
        transform.SetTranslation(gp_Vec(dx, dy, dz))
        return BRepBuilderAPI_Transform(shape, transform, True).Shape()
    except Exception:
        return shape


class DrawingsContext:
    """
    图纸生成的输入上下文：design、加工计划、逐件 STEP、标注公差带与降级信息
    """

    def __init__(self, request):
        self.request = request if isinstance(request, dict) else {}
        self.warnings = []
        self.timings = {}
        self.sheet_total = 8 if self.request.get("precisionSheets") is True else 5
        maximum = 360000 if self.sheet_total == 8 else DEFAULT_TIMEOUT_MS
        self.deadline = time.time() + clamp(finite(self.request.get("timeoutMs"), maximum),
                                           20000.0, maximum) / 1000.0
        self.name = str(self.request.get("name") or "mold")
        self.out_dir = os.path.abspath(str(self.request.get("outDir") or ""))
        if not self.out_dir:
            raise DrawingsError("缺少图纸输出目录")
        ensure_directory(self.out_dir)
        self.design = self.request.get("design") if isinstance(self.request.get("design"), dict) else {}
        if not self.design:
            raise DrawingsError("缺少模具设计方案，无法生成加工图")
        self.analysis = self.request.get("analysis") if isinstance(self.request.get("analysis"), dict) else {}
        self.options = self.request.get("options") if isinstance(self.request.get("options"), dict) else {}
        self.workspace = str(self.request.get("workspacePath") or "")
        work_dir = os.path.dirname(self.out_dir)
        search_bases = [self.workspace, work_dir, os.path.dirname(work_dir), os.getcwd()]
        self.parts_dir = resolve_existing_path(self.request.get("partsDir"), search_bases)
        self.assembly_step_path = resolve_existing_path(self.request.get("assemblyStepPath"), search_bases)
        plan_path = resolve_existing_path(self.request.get("machiningPlanPath"), search_bases)
        if not plan_path:
            plan_path = resolve_existing_path(
                os.path.join(os.path.dirname(work_dir), "3d", "machining-plan.json"), search_bases
            )
        if not plan_path:
            plan_path = resolve_existing_path(
                os.path.join(os.path.dirname(self.out_dir), "3d", "machining-plan.json"), search_bases
            )
        self.plan_path = plan_path
        self.plan = {}
        if plan_path:
            try:
                payload = read_json(plan_path)
                if isinstance(payload, dict):
                    self.plan = payload
            except Exception as exc:
                self.warnings.append("加工计划读取失败")
        if not self.plan:
            self.plan = self.fallback_plan()
            self.warnings.append("没有可用的加工计划，图纸几何按设计参数推导")
        self.manifest = self.load_manifest()
        self.projections = projection_sources(self.parts_dir, self.manifest.values(), self.plan.get("marking"))
        self.solid_cache = {}
        self.hlr_cache = {}
        self.section_cache = None
        self.parts_used = []
        self.synthetic_plates = 0
        self.synthetic_inserts = 0
        self.synthetic_plate_ids = set()
        self.synthetic_insert_ids = set()
        self.product_step_path = self.resolve_product_step(search_bases)
        self.precision = str(self.options.get("precision") or "standard")
        if self.precision not in TOLERANCE_BANDS:
            self.precision = "standard"
        self.tolerance = drawing_tolerances(self.precision, TOLERANCE_BANDS[self.precision])
        self.material = self.material_label()
        self.drawing_prefix = slugify(self.design.get("product", {}).get("name") or self.name)
        # 2D 机构视图是否已绘制：供 report.mechanism.checks 与验收统计，缺数据时保持 False
        self.mechanism_views = {
            "slider": False, "lifter": False, "hotRunner": False,
            "baffle": False, "junctionBlock": False,
            "sliderStrokeAnnotated": False, "lifterStrokeAnnotated": False,
        }

    def budget_left(self):
        return self.deadline - time.time()

    def load_manifest(self):
        if not self.parts_dir:
            return {}
        manifest_path = os.path.join(os.path.dirname(self.parts_dir), "parts-manifest.json")
        if not os.path.isfile(manifest_path):
            return {}
        try:
            payload = read_json(manifest_path)
        except Exception as exc:
            self.warnings.append("逐件模型清单读取失败")
            return {}
        parts = payload.get("parts") if isinstance(payload, dict) else None
        if not isinstance(parts, list):
            return {}
        index = {}
        for item in parts:
            if not isinstance(item, dict):
                continue
            part_id = str(item.get("id") or "").strip()
            file_name = str(item.get("file") or "").strip()
            if not part_id or not file_name:
                continue
            resolved = os.path.join(self.parts_dir, os.path.basename(file_name))
            if not os.path.isfile(resolved):
                continue
            entry = dict(item)
            entry["path"] = resolved
            index[part_id] = entry
        return index

    def resolve_product_step(self, search_bases):
        candidates = []
        for key in ("productStepPath", "productStep"):
            value = self.analysis.get(key) or self.request.get(key)
            if isinstance(value, str) and value.strip():
                candidates.append(value)
        if self.parts_dir:
            candidates.append(os.path.join(self.parts_dir, "product.step"))
        for candidate in candidates:
            resolved = resolve_existing_path(candidate, search_bases)
            if resolved:
                return resolved
        return ""

    def material_label(self):
        base = self.design.get("moldBase", {}).get("material") or "S50C"
        return str(base)

    def product_name(self):
        return str(self.design.get("product", {}).get("name") or self.name)

    def weight_label(self):
        from solid_check import assembly_mass_label

        return assembly_mass_label(self.parts_dir)

    def mold_size(self):
        base = self.design.get("moldBase", {})
        width = finite(self.plan.get("layout", {}).get("widthMm"), finite(base.get("wMm"), 200.0))
        length = finite(self.plan.get("layout", {}).get("lengthMm"), finite(base.get("lMm"), 250.0))
        height = finite(self.plan.get("layout", {}).get("heightMm"), finite(base.get("heightMm"), 285.0))
        return width, length, height

    def plate_stack(self):
        layout = self.plan.get("layout", {})
        plates = layout.get("plates") if isinstance(layout.get("plates"), list) else None
        if plates:
            result = []
            for index, plate in enumerate(plates):
                if not isinstance(plate, dict):
                    continue
                result.append({
                    "id": str(plate.get("id") or "plate-%d" % (index + 1)),
                    "name": str(plate.get("name") or "模板"),
                    "role": str(plate.get("role") or "plate"),
                    "nestedIn": plate.get("nestedIn"),
                    "zBottomMm": finite(plate.get("zBottomMm"), 0.0),
                    "zTopMm": finite(plate.get("zTopMm"), finite(plate.get("thicknessMm"), 25.0)),
                    "thicknessMm": finite(plate.get("thicknessMm"),
                                          finite(plate.get("zTopMm"), 0.0) - finite(plate.get("zBottomMm"), 0.0)),
                    "widthMm": finite(plate.get("widthMm"), self.mold_size()[0]),
                    "lengthMm": finite(plate.get("lengthMm"), self.mold_size()[1]),
                    "material": str(plate.get("material") or self.material),
                    "features": plate.get("features") or [],
                })
            if result:
                return result
        derived = []
        base = self.design.get("moldBase", {})
        width, length, _height = self.mold_size()
        below = 0.0
        for plate in base.get("plates") or []:
            thickness = finite(plate.get("thicknessMm"), 25.0)
            below += thickness
            if str(plate.get("role") or "") == "core":
                break
        cursor = -below
        for index, plate in enumerate(base.get("plates") or []):
            thickness = finite(plate.get("thicknessMm"), 25.0)
            derived.append({
                "id": str(plate.get("id") or "plate-%d" % (index + 1)),
                "name": str(plate.get("name") or "模板"),
                "role": str(plate.get("role") or "plate"),
                "zBottomMm": round_to(cursor, 3),
                "zTopMm": round_to(cursor + thickness, 3),
                "thicknessMm": thickness,
                "widthMm": finite(plate.get("wMm"), width),
                "lengthMm": finite(plate.get("lMm"), length),
                "material": str(plate.get("material") or self.material),
            })
            cursor += thickness
        return derived

    def plate_by_role(self, role):
        for plate in self.plate_stack():
            if plate["role"] == role:
                return plate
        return None

    def plate_by_id(self, plate_id):
        for plate in self.plate_stack():
            if plate["id"] == plate_id:
                return plate
        return None

    def inserts(self):
        items = self.plan.get("inserts")
        result = []
        if isinstance(items, list) and items:
            for index, item in enumerate(items):
                if not isinstance(item, dict):
                    continue
                size = item.get("size") or {}
                center = item.get("center") or {}
                result.append({
                    "id": str(item.get("id") or ("cavity" if index == 0 else "core")),
                    "kind": "cavity" if str(item.get("kind")) == "cavity" else "core",
                    "size": {
                        "xMm": finite(size.get("xMm"), 120.0),
                        "yMm": finite(size.get("yMm"), 160.0),
                        "zMm": finite(size.get("zMm"), 25.0),
                    },
                    "flange": item.get("flange") or {},
                    "body": item.get("body") if isinstance(item.get("body"), dict) else {},
                    "pocket": item.get("pocket") if isinstance(item.get("pocket"), dict) else {},
                    "name": str(item.get("name") or ""),
                    "center": {
                        "xMm": finite(center.get("xMm"), 0.0),
                        "yMm": finite(center.get("yMm"), 0.0),
                        "zMm": finite(center.get("zMm"), 0.0),
                    },
                    "instances": item.get("instances") or [],
                })
            return result
        cavity_plate = self.plate_by_role("cavity") or self.plate_by_role("core")
        core_plate = self.plate_by_role("core")
        for insert in self.design.get("inserts") or []:
            kind = str(insert.get("kind") or "cavity")
            size = insert.get("size") or {}
            plate = cavity_plate if kind == "cavity" else core_plate
            z_center = 0.0
            if plate:
                z_center = (plate["zTopMm"] + plate["zBottomMm"]) / 2.0
            result.append({
                "id": str(insert.get("id") or kind),
                "kind": "cavity" if kind == "cavity" else "core",
                "size": {
                    "xMm": finite(size.get("xMm"), 120.0),
                    "yMm": finite(size.get("yMm"), 160.0),
                    "zMm": finite(size.get("zMm"), 25.0),
                },
                "flange": {},
                "body": {},
                "pocket": {},
                "name": str(insert.get("name") or ""),
                "center": {"xMm": 0.0, "yMm": 0.0, "zMm": z_center},
                "instances": (self.design.get("cavity", {}).get("instances") or []),
            })
        return result

    def insert_of(self, kind):
        for insert in self.inserts():
            if insert["kind"] == kind:
                return insert
        return None

    def insert_design(self, kind):
        """
        设计里的镶件条目（材料、硬度、热处理）
        """
        for item in self.design.get("inserts") or []:
            if not isinstance(item, dict):
                continue
            if str(item.get("id") or item.get("kind") or "") == kind:
                return item
        for item in self.design.get("inserts") or []:
            if isinstance(item, dict) and str(item.get("kind") or "") == kind:
                return item
        return {}

    def insert_material_label(self, kind):
        item = self.insert_design(kind)
        return str(item.get("materialName") or item.get("materialId") or self.material)

    def insert_hardness_label(self, kind):
        item = self.insert_design(kind)
        return str(item.get("hardnessHRC") or "—")

    def guide_pins(self):
        pins = self.plan.get("guidePins")
        if isinstance(pins, list) and pins:
            result = []
            for index, pin in enumerate(pins):
                if not isinstance(pin, dict):
                    continue
                result.append({
                    "id": str(pin.get("id") or "guide-pin-%d" % (index + 1)),
                    "xMm": finite(pin.get("xMm")),
                    "yMm": finite(pin.get("yMm")),
                    "diaMm": finite(pin.get("diaMm"), 20.0),
                    "shaftLengthMm": finite(pin.get("shaftLengthMm"), 120.0),
                    "headDiaMm": finite(pin.get("headDiaMm"), 30.0),
                    "headThicknessMm": finite(pin.get("headThicknessMm"), 12.0),
                    "neckDiaMm": finite(pin.get("neckDiaMm"), 0.0),
                    "neckLengthMm": finite(pin.get("neckLengthMm"), 0.0),
                    "plates": [entry for entry in pin.get("plates") or [] if isinstance(entry, dict)],
                    "standard": str(pin.get("standard") or ""),
                    "material": str(pin.get("material") or ""),
                    "hardnessHRC": str(pin.get("hardnessHRC") or ""),
                    "fitPin": str(pin.get("fitPin") or pin.get("fit") or ""),
                    "fitBushing": str(pin.get("fitBushing") or ""),
                })
            if result:
                return result
        width, length, _height = self.mold_size()
        dia = finite(self.design.get("moldBase", {}).get("guide", {}).get("pinDiaMm"), 20.0)
        margin = max(25.0, dia * 1.5)
        return [{
            "id": "guide-pin-%d" % (index + 1), "xMm": sx * (width / 2.0 - margin),
            "yMm": sy * (length / 2.0 - margin), "diaMm": dia, "shaftLengthMm": 120.0,
            "headDiaMm": dia * 1.5, "headThicknessMm": 12.0,
        } for index, (sx, sy) in enumerate([(-1, -1), (1, -1), (1, 1), (-1, 1)])]

    def guide_bushings(self):
        bushings = self.plan.get("guideBushings")
        if isinstance(bushings, list) and bushings:
            result = []
            for index, item in enumerate(bushings):
                if not isinstance(item, dict):
                    continue
                result.append({
                    "id": str(item.get("id") or "guide-bushing-%d" % (index + 1)),
                    "xMm": finite(item.get("xMm")),
                    "yMm": finite(item.get("yMm")),
                    "boreDiaMm": finite(item.get("boreDiaMm"), 20.0),
                    "modelBoreDiaMm": finite(item.get("modelBoreDiaMm"), finite(item.get("boreDiaMm"), 20.0)),
                    "outerDiaMm": finite(item.get("outerDiaMm"), 30.0),
                    "lengthMm": finite(item.get("lengthMm"), 40.0),
                    "headDiaMm": finite(item.get("headDiaMm"), 40.0),
                    "headThicknessMm": finite(item.get("headThicknessMm"), 10.0),
                    "plateId": str(item.get("plateId") or ""),
                    "standard": str(item.get("standard") or ""),
                    "material": str(item.get("material") or ""),
                    "hardnessHRC": str(item.get("hardnessHRC") or ""),
                    "pressFit": str(item.get("pressFit") or ""),
                })
            if result:
                return result
        return [{
            "id": pin["id"].replace("guide-pin", "guide-bushing"), "xMm": pin["xMm"], "yMm": pin["yMm"],
            "boreDiaMm": pin["diaMm"], "outerDiaMm": pin["diaMm"] * 1.5, "lengthMm": 40.0,
            "headDiaMm": pin["diaMm"] * 2.0, "headThicknessMm": 10.0,
        } for pin in self.guide_pins()]

    def return_pins(self):
        pins = self.plan.get("returnPins")
        if isinstance(pins, list) and pins:
            result = []
            for index, item in enumerate(pins):
                if not isinstance(item, dict):
                    continue
                result.append({
                    "id": str(item.get("id") or "return-pin-%d" % (index + 1)),
                    "xMm": finite(item.get("xMm")),
                    "yMm": finite(item.get("yMm")),
                    "diaMm": finite(item.get("diaMm"), 16.0),
                    "lengthMm": finite(item.get("lengthMm"), 120.0),
                    "plateIds": list(item.get("plateIds") or item.get("plates") or []),
                    "standard": str(item.get("standard") or ""),
                    "material": str(item.get("material") or ""),
                    "hardnessHRC": str(item.get("hardnessHRC") or ""),
                })
            if result:
                return result
        width, length, _height = self.mold_size()
        return [{
            "id": "return-pin-%d" % (index + 1), "xMm": sx * (width / 2.0 - 40.0),
            "yMm": sy * (length / 2.0 - 40.0), "diaMm": 16.0, "lengthMm": 120.0,
        } for index, (sx, sy) in enumerate([(-1, -1), (1, -1), (1, 1), (-1, 1)])]

    def ejector_pins(self):
        pins = self.plan.get("ejectorPins")
        result = []
        if isinstance(pins, list) and pins:
            for index, item in enumerate(pins):
                if not isinstance(item, dict):
                    continue
                result.append({
                    "id": str(item.get("id") or "ejector-pin-%d" % (index + 1)),
                    "xMm": finite(item.get("xMm")),
                    "yMm": finite(item.get("yMm")),
                    "diaMm": finite(item.get("diaMm"), 4.0),
                    "lengthMm": finite(item.get("lengthMm"), 200.0),
                    "headDiaMm": finite(item.get("headDiaMm"), 8.0),
                    "headThicknessMm": finite(item.get("headThicknessMm"), 4.0),
                    "plateIds": list(item.get("plateIds") or item.get("plates") or []),
                    "standard": str(item.get("standard") or ""),
                    "material": str(item.get("material") or ""),
                    "hardnessHRC": str(item.get("hardnessHRC") or ""),
                })
            if result:
                return result
        for index, item in enumerate(self.design.get("ejection", {}).get("pins") or []):
            if not isinstance(item, dict):
                continue
            result.append({
                "id": str(item.get("id") or "ejector-pin-%d" % (index + 1)),
                "xMm": finite(item.get("xMm")),
                "yMm": finite(item.get("yMm")),
                "diaMm": finite(item.get("diaMm"), 4.0),
                "lengthMm": finite(item.get("lengthMm"), 200.0),
                "headDiaMm": finite(item.get("diaMm"), 4.0) * 1.8,
                "headThicknessMm": 4.0,
            })
        return result

    def ko_holes(self):
        holes = self.plan.get("koHoles")
        if isinstance(holes, list) and holes:
            return [{
                "xMm": finite(item.get("xMm")),
                "yMm": finite(item.get("yMm")),
                "diaMm": finite(item.get("diaMm"), 32.0),
                "plateId": str(item.get("plateId") or ""),
            } for item in holes if isinstance(item, dict)]
        ko = self.design.get("ejection", {}).get("koHole") or {}
        count = int(finite(ko.get("count"), 2))
        dia = finite(ko.get("diaMm"), 32.0)
        return [{"xMm": (index - (count - 1) / 2.0) * 70.0, "yMm": 0.0, "diaMm": dia,
                 "plateId": "ejector-plate"} for index in range(max(0, count))]

    def sprue(self):
        sprue = self.plan.get("sprue") if isinstance(self.plan.get("sprue"), dict) else {}
        width, length, height = self.mold_size()
        return {
            "xMm": finite(sprue.get("xMm"), 0.0),
            "yMm": finite(sprue.get("yMm"), 0.0),
            "topZmm": finite(sprue.get("topZmm"), height / 2.0),
            "partingZmm": finite(sprue.get("partingZmm"), 0.0),
            "bigRadiusMm": finite(sprue.get("bigRadiusMm"), 8.5),
            "smallRadiusMm": finite(sprue.get("smallRadiusMm"), 2.5),
            "seatDiaMm": finite(sprue.get("seatDiaMm"), 24.0),
            "seatDepthMm": finite(sprue.get("seatDepthMm"), 8.0),
        }

    def runner_segments(self):
        gating = self.plan.get("gating") if isinstance(self.plan.get("gating"), dict) else {}
        segments = gating.get("runnerSegments")
        result = []
        if isinstance(segments, list):
            for segment in segments:
                if not isinstance(segment, dict):
                    continue
                result.append(((finite(segment.get("x1Mm")), finite(segment.get("y1Mm"))),
                               (finite(segment.get("x2Mm")), finite(segment.get("y2Mm")))))
            return result
        gate_point = self.default_gate_point()
        return [((0.0, 0.0), (0.0, gate_point[1])), ((0.0, gate_point[1]), gate_point)]

    def runner_radius(self):
        gating = self.plan.get("gating") if isinstance(self.plan.get("gating"), dict) else {}
        radius = finite(gating.get("runnerRadiusMm"), 0.0)
        if radius > 0:
            return radius
        return finite(self.design.get("gating", {}).get("runner", {}).get("diameterMm"), 8.5) / 2.0

    def gates(self):
        gating = self.plan.get("gating") if isinstance(self.plan.get("gating"), dict) else {}
        items = gating.get("gates")
        result = []
        if isinstance(items, list) and items:
            for item in items:
                if not isinstance(item, dict):
                    continue
                result.append({
                    "cavityLabel": str(item.get("cavityLabel") or "C1"),
                    "type": str(item.get("type") or gating.get("type") or ""),
                    "xMm": finite(item.get("xMm")),
                    "yMm": finite(item.get("yMm")),
                    "widthMm": finite(item.get("widthMm"), 6.0),
                    "depthMm": finite(item.get("depthMm"), 2.5),
                    "landMm": finite(item.get("landMm"), 1.5),
                })
            return result
        gate = self.design.get("gating", {}).get("gate") or {}
        point = self.default_gate_point()
        return [{
            "cavityLabel": "C1", "xMm": point[0], "yMm": point[1],
            "type": str(self.design.get("gating", {}).get("type") or ""),
            "widthMm": finite(gate.get("widthMm"), 6.0),
            "depthMm": finite(gate.get("depthMm"), 2.5),
            "landMm": finite(gate.get("landMm"), 1.5),
        }]

    def default_gate_point(self):
        footprint = self.product_footprint()
        return (footprint[0] / 2.0, 0.0)

    def product_footprint(self):
        # 排位先把短边对齐 X，再对各腔位施加旋转和平移。腔距不能计入单腔尺寸。
        product = self.design.get("product", {})
        return finite(product.get("widthMm"), 80.0), finite(product.get("lengthMm"), 100.0)

    def cavity_instances(self):
        instances = self.design.get("cavity", {}).get("instances") or []
        result = []
        for index, item in enumerate(instances):
            if not isinstance(item, dict):
                continue
            result.append({
                "label": str(item.get("label") or "C%d" % (index + 1)),
                "cxMm": finite(item.get("cxMm")),
                "cyMm": finite(item.get("cyMm")),
                "rotationDeg": finite(item.get("rotationDeg")),
            })
        if not result:
            result = [{"label": "C1", "cxMm": 0.0, "cyMm": 0.0, "rotationDeg": 0.0}]
        return result

    def cooling_circuits(self):
        cooling = self.plan.get("cooling") if isinstance(self.plan.get("cooling"), dict) else {}
        circuits = cooling.get("circuits")
        result = []
        if isinstance(circuits, list) and circuits:
            for index, item in enumerate(circuits):
                if not isinstance(item, dict):
                    continue
                bores = []
                for bore in item.get("bores") or []:
                    if not isinstance(bore, dict):
                        continue
                    bores.append((finite(bore.get("x1Mm")), finite(bore.get("y1Mm")), finite(bore.get("z1Mm")),
                                  finite(bore.get("x2Mm")), finite(bore.get("y2Mm")), finite(bore.get("z2Mm"))))
                result.append({
                    "id": str(item.get("id") or "C%d" % (index + 1)),
                    "side": "cavity" if str(item.get("side")) == "cavity" else "core",
                    "diaMm": finite(item.get("diaMm"), 8.0),
                    "plateIds": item.get("plateIds") or [],
                    "bores": bores,
                    "inlet": item.get("inlet") or {},
                    "outlet": item.get("outlet") or {},
                    "plugHoles": item.get("plugHoles") or [],
                })
            return result
        circuit_list = self.design.get("cooling", {}).get("circuits") or []
        dia = finite(self.design.get("cooling", {}).get("diameterMm"), 8.0)
        pitch = finite(self.design.get("cooling", {}).get("pitchMm"), 24.0)
        width, length, _height = self.mold_size()
        for index, item in enumerate(circuit_list):
            side = "cavity" if str(item.get("side")) == "cavity" else "core"
            plate = self.plate_by_role(side)
            loops = int(clamp(finite(item.get("loops"), 4), 1, 12))
            z_mid = ((plate["zTopMm"] + plate["zBottomMm"]) / 2.0) if plate else 0.0
            bores = []
            start_y = -(loops - 1) * pitch / 2.0
            for loop_index in range(loops):
                y = start_y + loop_index * pitch
                left = -width / 2.0 - 10.0
                right = width / 2.0 + 10.0
                if loop_index % 2 == 0:
                    bores.append((left, y, z_mid, right, y, z_mid))
                else:
                    bores.append((right, y, z_mid, left, y, z_mid))
            result.append({
                "id": str(item.get("id") or "C%d" % (index + 1)), "side": side, "diaMm": dia,
                "plateIds": [plate["id"]] if plate else [], "bores": bores,
                "inlet": {"face": "+X", "xMm": width / 2.0 + 10.0, "yMm": start_y, "zMm": z_mid},
                "outlet": {"face": "-X", "xMm": -width / 2.0 - 10.0, "yMm": start_y, "zMm": z_mid},
                "plugHoles": [],
            })
        if not result:
            self.warnings.append("没有冷却水路数据，冷却图只画模板与标注")
        return result

    def water_fittings(self):
        fittings = self.plan.get("waterFittings")
        if isinstance(fittings, list) and fittings:
            return [{
                "id": str(item.get("id") or "fitting-%d" % (index + 1)),
                "circuitId": str(item.get("circuitId") or ""),
                "xMm": finite(item.get("xMm")), "yMm": finite(item.get("yMm")),
                "zMm": finite(item.get("zMm")), "spec": str(item.get("spec") or '1/4"'),
            } for index, item in enumerate(fittings) if isinstance(item, dict)]
        result = []
        for circuit in self.cooling_circuits():
            for role, point in (("in", circuit.get("inlet") or {}), ("out", circuit.get("outlet") or {})):
                result.append({
                    "id": "fitting-%s-%s" % (circuit["id"], role),
                    "circuitId": circuit["id"],
                    "xMm": finite(point.get("xMm")),
                    "yMm": finite(point.get("yMm")),
                    "zMm": finite(point.get("zMm")),
                    "spec": '1/4"',
                })
        return result

    def sprue_bushing(self):
        hot_runner = self.plan.get("hotRunner") or {}
        hot = bool(hot_runner.get("enabled"))
        if hot:
            bushings = hot_runner.get("sprueBushings") or []
            item = next((row for row in bushings if isinstance(row, dict)), {})
            key = re.sub(r"[^0-9A-Za-z._-]+", "-", str(item.get("id") or "")).strip("-")
            part_id = "hot-runner-sprue-bushing-" + key if key else ""
            top = finite(item.get("zTopMm"))
            bottom = finite(item.get("zBottomMm"))
        else:
            item = self.plan.get("sprueBushing") or {}
            part_id = "sprue-bushing"
            top = self.sprue()["topZmm"]
            bottom = top - finite(item.get("lengthMm"))
        return {
            "partId": part_id, "hot": hot, "source": item,
            "outerDiaMm": finite(item.get("outerDiaMm")),
            "boreMm": finite(item.get("boreDiaMm") if hot else item.get("boreMm")),
            "flangeDiaMm": finite(item.get("flangeDiaMm")),
            "flangeThicknessMm": finite(item.get("flangeThicknessMm")),
            "lengthMm": top - bottom, "topZmm": top, "bottomZmm": bottom,
        }

    def locating_ring(self):
        item = self.plan.get("locatingRing") or {}
        # 圈体在定模座板上方，只有止口伸入座板。
        return {
            "outerDiaMm": finite(item.get("outerDiaMm")),
            "innerDiaMm": finite(item.get("innerDiaMm")),
            "thicknessMm": finite(item.get("thicknessMm"), finite(item.get("heightMm"))),
            "bottomZmm": max((p["zTopMm"] for p in self.plate_stack()), default=self.sprue()["topZmm"]),
            "seatDepthMm": finite(item.get("seatDepthMm"), self.sprue()["seatDepthMm"]),
        }

    def standard_parts(self):
        items = self.design.get("standardParts") or []
        return [item for item in items if isinstance(item, dict)]

    def screws(self):
        """
        加工计划螺钉：头部/螺纹/板叠字段在 P0 之前就已有，缺失时返回空表
        """
        items = self.plan.get("screws")
        result = []
        if isinstance(items, list):
            for index, item in enumerate(items):
                if not isinstance(item, dict):
                    continue
                result.append({
                    "id": str(item.get("id") or "screw-%d" % (index + 1)),
                    "fromPlateId": str(item.get("fromPlateId") or ""),
                    "toPlateId": str(item.get("toPlateId") or ""),
                    "xMm": finite(item.get("xMm")),
                    "yMm": finite(item.get("yMm")),
                    "threadDiaMm": finite(item.get("threadDiaMm"), 10.0),
                    "lengthMm": finite(item.get("lengthMm"), 30.0),
                    "headDiaMm": finite(item.get("headDiaMm"), 16.0),
                    "headDepthMm": finite(item.get("headDepthMm"), 10.0),
                    "clearancePlateIds": [str(value) for value in item.get("clearancePlateIds") or []],
                })
        return result

    def springs(self):
        items = self.plan.get("springs")
        result = []
        if isinstance(items, list):
            for index, item in enumerate(items):
                if not isinstance(item, dict):
                    continue
                result.append({
                    "id": str(item.get("id") or "spring-%d" % (index + 1)),
                    "xMm": finite(item.get("xMm")),
                    "yMm": finite(item.get("yMm")),
                    "outerDiaMm": finite(item.get("outerDiaMm"), 25.0),
                    "wireDiaMm": finite(item.get("wireDiaMm"), 4.0),
                    "freeLengthMm": finite(item.get("freeLengthMm"), 75.0),
                    "compressedLengthMm": finite(item.get("compressedLengthMm"), 0.0),
                    "rateNPerMm": finite(item.get("rateNPerMm"), 0.0),
                })
        return result

    def support_pillars(self):
        items = self.plan.get("supportPillars")
        result = []
        if isinstance(items, list):
            for index, item in enumerate(items):
                if not isinstance(item, dict):
                    continue
                result.append({
                    "id": str(item.get("id") or "support-pillar-%d" % (index + 1)),
                    "xMm": finite(item.get("xMm")),
                    "yMm": finite(item.get("yMm")),
                    "diaMm": finite(item.get("diaMm"), 30.0),
                    "lengthMm": finite(item.get("lengthMm"), 60.0),
                    "plateId": str(item.get("plateId") or "support-plate"),
                    "seatPlateIds": item.get("seatPlateIds") or [],
                    "throughPlateIds": item.get("throughPlateIds") or [],
                    "seatDiaMm": finite(item.get("seatDiaMm")),
                    "seatDepthMm": finite(item.get("seatDepthMm")),
                })
        return result


    def mechanism_entry(self, item, kind, index, plan_geometry=True):
        """
        机构条目归一：滑块/斜顶共用行程、角度、体量与运动字段，供 2D 剖视与报告统计
        """
        undercut = item.get("undercut") if isinstance(item.get("undercut"), dict) else {}
        body = item.get("bodySize") if isinstance(item.get("bodySize"), dict) else {}
        if not body and isinstance(item.get("body"), dict):
            body = item.get("body")
        center = item.get("center") if isinstance(item.get("center"), dict) else {}
        insert = item.get("insert") if isinstance(item.get("insert"), dict) else {}
        angle_pin = item.get("anglePin") if isinstance(item.get("anglePin"), dict) else {}
        lifter_pin = item.get("lifterPin") if isinstance(item.get("lifterPin"), dict) else {}
        slot = item.get("slot") if isinstance(item.get("slot"), dict) else {}
        guide_slot = item.get("guideSlot") if isinstance(item.get("guideSlot"), dict) else {}
        motion = item.get("motion") if isinstance(item.get("motion"), dict) else {}
        if not plan_geometry and not body:
            size = item.get("size") if isinstance(item.get("size"), dict) else {}
            body = {"xMm": size.get("xMm"), "yMm": size.get("yMm"), "zMm": size.get("zMm")}
        slot_body = slot.get("body") if isinstance(slot.get("body"), dict) else {}
        guide_body = guide_slot.get("body") if isinstance(guide_slot.get("body"), dict) else {}
        samples = []
        for sample in motion.get("samples") or []:
            if not isinstance(sample, dict):
                continue
            samples.append({
                "t": finite(sample.get("t")),
                "xMm": finite(sample.get("xMm")),
                "yMm": finite(sample.get("yMm")),
                "zMm": finite(sample.get("zMm")),
            })
        clearance = motion.get("minClearanceMm")
        clearance_value = None
        if clearance is not None and str(clearance).strip() != "":
            clearance_value = finite(clearance, None)
        wear_plates = []
        for plate in item.get("wearPlates") or []:
            if not isinstance(plate, dict):
                continue
            wear_plates.append({
                "xMm": finite(plate.get("xMm")),
                "yMm": finite(plate.get("yMm")),
                "zMm": finite(plate.get("zMm")),
                "thicknessMm": finite(plate.get("thicknessMm"), 5.0),
                "plateId": value_text(plate.get("plateId")),
            })
        return {
            "id": value_text(item.get("id"), ("LIFT-%d" if kind == "lifter" else "SLD-%d") % (index + 1)),
            "kind": "lifter" if kind == "lifter" else "slider",
            "direction": value_text(item.get("direction"), "+X"),
            "undercut": {
                "kind": value_text(undercut.get("kind")),
                "axis": undercut.get("axis") if isinstance(undercut.get("axis"), list) else [],
                "sizeMm": finite(undercut.get("sizeMm")),
                "note": value_text(undercut.get("note")),
            },
            "strokeMm": finite(item.get("strokeMm")),
            "angleDeg": finite(item.get("angleDeg"), 15.0 if kind == "slider" else 5.0),
            "body": {
                "xMm": finite(body.get("xMm"), 60.0),
                "yMm": finite(body.get("yMm"), 70.0),
                "zMm": finite(body.get("zMm"), 50.0),
            },
            "center": {
                "xMm": finite(center.get("xMm")),
                "yMm": finite(center.get("yMm")),
                "zMm": finite(center.get("zMm")),
            },
            "insert": {
                "xMm": finite(insert.get("xMm"), 20.0),
                "yMm": finite(insert.get("yMm"), 20.0),
                "zMm": finite(insert.get("zMm"), 15.0),
                "diaMm": finite(insert.get("diaMm")),
                "axisVerified": insert.get("axisVerified") is True,
                "engagementMm": finite(insert.get("engagementMm")),
                "strokeInsufficient": bool(insert.get("strokeInsufficient")),
            },
            "anglePin": {
                "diaMm": finite(angle_pin.get("diaMm"), 16.0),
                "angleDeg": finite(angle_pin.get("angleDeg"), finite(item.get("angleDeg"), 15.0)),
                "lengthMm": finite(angle_pin.get("lengthMm")),
                "headDiaMm": finite(angle_pin.get("headDiaMm"), 24.0),
                "headThicknessMm": finite(angle_pin.get("headThicknessMm"), 12.0),
                "plateId": value_text(angle_pin.get("plateId")),
                "entryX": finite(angle_pin.get("entryX")),
                "entryY": finite(angle_pin.get("entryY")),
                "exitX": finite(angle_pin.get("exitX")),
                "exitY": finite(angle_pin.get("exitY")),
                "zTopMm": finite(angle_pin.get("zTopMm")),
                "zBottomMm": finite(angle_pin.get("zBottomMm")),
            },
            "lifterPin": {
                "diaMm": finite(lifter_pin.get("diaMm"), 8.0),
                "lengthMm": finite(lifter_pin.get("lengthMm")),
            },
            "slot": {
                "plateId": value_text(slot.get("plateId")),
                "body": {
                    "xMm": finite(slot_body.get("xMm")),
                    "yMm": finite(slot_body.get("yMm")),
                    "zMm": finite(slot_body.get("zMm")),
                },
            },
            "guideSlot": {
                "plateId": value_text(guide_slot.get("plateId")),
                "body": {
                    "xMm": finite(guide_body.get("xMm")),
                    "yMm": finite(guide_body.get("yMm")),
                    "zMm": finite(guide_body.get("zMm")),
                },
            },
            "wearPlates": wear_plates,
            "wearPlateCount": int(bool(item.get("wearPlate"))) if kind == "lifter" else len(wear_plates),
            "motion": {
                "samples": samples,
                "minClearanceMm": clearance_value,
                "status": value_text(motion.get("status")),
                "note": value_text(motion.get("note")),
                "minClearancePair": value_text(motion.get("minClearancePair")),
            },
            "hasPlan": bool(plan_geometry),
        }

    def sliders(self):
        """
        滑块机构：优先加工计划几何，旧方案回退设计参数（只有行程/角度/体量可用）
        """
        items = self.plan.get("sliders")
        result = []
        if isinstance(items, list) and items:
            for index, item in enumerate(items):
                if isinstance(item, dict):
                    result.append(self.mechanism_entry(item, "slider", index))
            return result
        for index, item in enumerate(self.design.get("sliders") or []):
            if not isinstance(item, dict):
                continue
            if value_text(item.get("kind"), "slider") == "lifter":
                continue
            result.append(self.mechanism_entry(item, "slider", index, plan_geometry=False))
        return result

    def lifters(self):
        """
        斜顶机构：优先 plan.lifters，其次 design.sliders 里 kind=lifter 的条目
        """
        items = self.plan.get("lifters")
        result = []
        if isinstance(items, list) and items:
            for index, item in enumerate(items):
                if isinstance(item, dict):
                    result.append(self.mechanism_entry(item, "lifter", index))
            return result
        for index, item in enumerate(self.design.get("sliders") or []):
            if not isinstance(item, dict):
                continue
            if value_text(item.get("kind"), "slider") != "lifter":
                continue
            result.append(self.mechanism_entry(item, "lifter", index, plan_geometry=False))
        return result

    def hot_runner(self):
        """
        热流道：分流板/热喷嘴/阀针/热电偶/接线盒与模板切除，缺失时给出 enabled=False
        """
        raw = self.plan.get("hotRunner") if isinstance(self.plan.get("hotRunner"), dict) else {}
        gating = self.design.get("gating") if isinstance(self.design.get("gating"), dict) else {}
        declared = value_text(gating.get("type")) == "hot-runner"
        manifolds = []
        raw_manifolds = raw.get("manifolds")
        if raw_manifolds is None:
            raw_manifolds = raw.get("manifold")
        if isinstance(raw_manifolds, dict):
            raw_manifolds = [raw_manifolds]
        for index, item in enumerate(raw_manifolds or []):
            if not isinstance(item, dict):
                continue
            size = item.get("size") if isinstance(item.get("size"), dict) else {}
            center = item.get("center") if isinstance(item.get("center"), dict) else {}
            manifolds.append({
                "id": value_text(item.get("id"), "MAN-%d" % (index + 1)),
                "widthMm": finite(size.get("xMm"), finite(item.get("widthMm"), 0.0)),
                "lengthMm": finite(size.get("yMm"), finite(item.get("lengthMm"), 0.0)),
                "thicknessMm": finite(size.get("zMm"), finite(item.get("thicknessMm"), 0.0)),
                "center": {
                    "xMm": finite(center.get("xMm"), finite(item.get("xMm"))),
                    "yMm": finite(center.get("yMm"), finite(item.get("yMm"))),
                    "zMm": finite(center.get("zMm"), finite(item.get("zMm"))),
                },
            })
        nozzles = []
        valve_pins = []
        # 加工计划把热喷嘴/阀针挂在 manifolds[].nozzles/valvePins 下，兼容顶层旧字段
        raw_nozzles = list(raw.get("nozzles") or [])
        raw_valve_pins = list(raw.get("valvePins") or [])
        for manifold in raw_manifolds or []:
            if not isinstance(manifold, dict):
                continue
            raw_nozzles.extend(manifold.get("nozzles") or [])
            raw_valve_pins.extend(manifold.get("valvePins") or [])
        seen_nozzles = set()
        for index, item in enumerate(raw_nozzles):
            if not isinstance(item, dict):
                continue
            nozzle_id = value_text(item.get("id"), "NZ-%d" % (index + 1))
            if nozzle_id in seen_nozzles:
                continue
            seen_nozzles.add(nozzle_id)
            center = item.get("center") if isinstance(item.get("center"), dict) else {}
            nozzles.append({
                "id": nozzle_id,
                "xMm": finite(item.get("xMm"), finite(center.get("xMm"))),
                "yMm": finite(item.get("yMm"), finite(center.get("yMm"))),
                "zTipMm": finite(item.get("zTipMm")),
                "tipDiaMm": finite(item.get("tipDiaMm")),
                "gateDiaMm": finite(item.get("gateDiaMm")),
                "insertId": value_text(item.get("insertId")),
                "clearanceToInsertMm": finite(item.get("clearanceToInsertMm")),
                "nozzleLengthMm": finite(item.get("nozzleLengthMm"), finite(item.get("lengthMm"))),
            })
        seen_valve_pins = set()
        for index, item in enumerate(raw_valve_pins):
            if not isinstance(item, dict):
                continue
            pin_id = value_text(item.get("id"), "VP-%d" % (index + 1))
            if pin_id in seen_valve_pins:
                continue
            seen_valve_pins.add(pin_id)
            valve_pins.append({
                "id": pin_id,
                "xMm": finite(item.get("xMm")),
                "yMm": finite(item.get("yMm")),
                "diaMm": finite(item.get("diaMm")),
            })
        thermocouples = [item for item in (raw.get("thermocouples") or []) if isinstance(item, dict)]
        connector = raw.get("connectorBox") if isinstance(raw.get("connectorBox"), dict) else {}
        clearances = raw.get("clearances") if isinstance(raw.get("clearances"), dict) else {}
        plate_cuts = [item for item in (raw.get("plateCuts") or []) if isinstance(item, dict)]
        return {
            "enabled": raw.get("enabled") is not False and bool(nozzles and manifolds)
                       and (raw.get("enabled") is True or declared or "enabled" not in raw),
            "manifolds": manifolds,
            "nozzles": nozzles,
            "valvePins": valve_pins,
            "thermocouples": thermocouples,
            "connectorBox": connector,
            "clearances": clearances,
            "plateCuts": plate_cuts,
        }

    def cooling_baffles(self):
        """
        冷却隔水片/喷泉管：plan.cooling.circuits[] 下的 baffles/bubblers
        """
        cooling = self.plan.get("cooling") if isinstance(self.plan.get("cooling"), dict) else {}
        circuits = cooling.get("circuits") if isinstance(cooling.get("circuits"), list) else []
        baffles = []
        bubblers = []
        seen = set()

        def add_baffle(target, item, default_type, circuit_id, fallback_dia):
            if not isinstance(item, dict):
                return
            item_id = value_text(item.get("id"), default_type + "-%d" % (len(target) + 1))
            if (default_type, item_id) in seen:
                return
            seen.add((default_type, item_id))
            target.append({
                "id": item_id,
                "circuitId": value_text(item.get("circuitId"), circuit_id),
                "type": value_text(item.get("type"), default_type),
                "xMm": finite(item.get("xMm")),
                "yMm": finite(item.get("yMm")),
                "zTopMm": finite(item.get("zTopMm")),
                "zBottomMm": finite(item.get("zBottomMm")),
                "diaMm": finite(item.get("diaMm"), fallback_dia),
            })

        for index, circuit in enumerate(circuits):
            if not isinstance(circuit, dict):
                continue
            circuit_id = value_text(circuit.get("id"), "C%d" % (index + 1))
            circuit_dia = finite(circuit.get("diaMm"), 10.0)
            for item in circuit.get("baffles") or []:
                add_baffle(baffles, item, "baffle", circuit_id, circuit_dia)
            for item in circuit.get("bubblers") or []:
                add_baffle(bubblers, item, "bubbler", circuit_id, circuit_dia)
        cooling = self.plan.get("cooling") if isinstance(self.plan.get("cooling"), dict) else {}
        for item in cooling.get("baffles") or []:
            add_baffle(baffles, item, "baffle", "", 10.0)
        for item in cooling.get("bubblers") or []:
            add_baffle(bubblers, item, "bubbler", "", 10.0)
        return {"baffles": baffles, "bubblers": bubblers}

    def junction_block(self):
        """
        集水块/水排：plan.cooling.junctionBlock，缺失时返回空字典
        """
        cooling = self.plan.get("cooling") if isinstance(self.plan.get("cooling"), dict) else {}
        raw = cooling.get("junctionBlock") if isinstance(cooling.get("junctionBlock"), dict) else {}
        if not raw:
            return {}
        ports = []
        for index, item in enumerate(raw.get("ports") or []):
            if not isinstance(item, dict):
                continue
            ports.append({
                "id": value_text(item.get("id"), "P%d" % (index + 1)),
                "xMm": finite(item.get("xMm")),
                "yMm": finite(item.get("yMm")),
                "diaMm": finite(item.get("diaMm"), 10.0),
            })
        return {
            "id": value_text(raw.get("id"), "JUNCTION"),
            "type": value_text(raw.get("type"), "集水块"),
            "plateId": value_text(raw.get("plateId")),
            "xMm": finite(raw.get("xMm")),
            "yMm": finite(raw.get("yMm")),
            "zMm": finite(raw.get("zMm")),
            "widthMm": finite(raw.get("widthMm")),
            "lengthMm": finite(raw.get("lengthMm")),
            "heightMm": finite(raw.get("heightMm")),
            "ports": ports,
        }

    def mechanism_totals(self):
        """
        机构统计：滑块/斜顶/斜导柱/热喷嘴/阀针/隔水片/喷泉管/集水块与最小间隙
        """
        sliders = self.sliders()
        lifters = self.lifters()
        hot_runner = self.hot_runner()
        baffles = self.cooling_baffles()
        junction = self.junction_block()
        clearances = []
        for entry in sliders + lifters:
            value = entry["motion"].get("minClearanceMm")
            if value is not None:
                clearances.append(value)
        return {
            "sliderCount": len(sliders),
            "lifterCount": len(lifters),
            "anglePins": len([item for item in sliders if item["anglePin"].get("lengthMm")]),
            "hotRunner": bool(hot_runner.get("enabled")),
            "hotRunnerNozzles": len(hot_runner.get("nozzles") or []),
            "valvePins": len(hot_runner.get("valvePins") or []),
            "thermocouples": len(hot_runner.get("thermocouples") or []),
            "circuits": len(self.cooling_circuits()),
            "baffles": len(baffles["baffles"]),
            "bubblers": len(baffles["bubblers"]),
            "junctionBlocks": 1 if junction else 0,
            "minClearanceMm": min(clearances) if clearances else None,
            "sliderStrokes": [item["strokeMm"] for item in sliders if item["strokeMm"] > 0],
            "lifterStrokes": [item["strokeMm"] for item in lifters if item["strokeMm"] > 0],
        }

    def standard_part_lookup(self):
        """
        在 design.standardParts 里按名称/规格关键词归类，供 BOM、注记和局部放大引用

        P0-A 后标准件条目会带 geometry / standard / source / dataQuality，
        旧数据只有 name/spec/material/qty，这里两者都兼容
        """
        # 顺序有意义：顶针板导柱含“导柱”子串，必须排在导柱之前
        keywords = [
            ("ejector-guide-pin", ("顶针板导柱",)),
            ("guide-pin", ("导柱", "导正")),
            ("guide-bushing", ("导套",)),
            ("return-pin", ("回针", "复位杆")),
            ("ejector-pin", ("顶针",)),
            ("spring", ("弹簧",)),
            ("screw", ("螺钉", "螺丝")),
            ("dowel-pin", ("圆柱销", "销钉")),
            ("eye-bolt", ("吊环",)),
            ("locating-ring", ("定位圈",)),
            ("sprue-bushing", ("浇口套",)),
            ("water-fitting", ("水嘴", "接头")),
            ("water-plug", ("堵头",)),
            ("support-pillar", ("支撑柱", "支柱")),
        ]
        groups = {}
        for part in self.standard_parts():
            name = str(part.get("name") or "")
            spec = str(part.get("spec") or "")
            for key, words in keywords:
                if key in groups:
                    continue
                if any(word in name or word in spec for word in words):
                    groups[key] = part
                    break
        return groups

    def standard_part_key(self, part):
        """
        单个标准件的类别键：与 standard_part_lookup 的关键词口径一致
        """
        if not isinstance(part, dict):
            return ""
        name = str(part.get("name") or "")
        spec = str(part.get("spec") or "")
        keywords = [
            ("ejector-guide-pin", ("顶针板导柱",)),
            ("guide-pin", ("导柱", "导正")),
            ("guide-bushing", ("导套",)),
            ("return-pin", ("回针", "复位杆")),
            ("ejector-pin", ("顶针",)),
            ("spring", ("弹簧",)),
            ("screw", ("螺钉", "螺丝")),
            ("dowel-pin", ("圆柱销", "销钉")),
            ("eye-bolt", ("吊环",)),
            ("locating-ring", ("定位圈",)),
            ("sprue-bushing", ("浇口套",)),
            ("water-fitting", ("水嘴", "接头")),
            ("water-plug", ("堵头",)),
            ("support-pillar", ("支撑柱", "支柱")),
        ]
        for key, words in keywords:
            if any(word in name or word in spec for word in words):
                return key
        return ""

    def part_meta(self, key):
        """
        标准件注记数据：优先 design.standardParts，其次加工计划里的同名字段
        """
        entry = self.standard_part_lookup().get(key) or {}
        if key == "sprue-bushing" and self.sprue_bushing()["hot"]:
            entry = self.sprue_bushing()["source"]
        geometry = entry.get("geometry") if isinstance(entry.get("geometry"), dict) else {}
        meta = {
            "name": str(entry.get("name") or ""),
            "spec": str(entry.get("spec") or ""),
            "standard": str(entry.get("standard") or ""),
            "material": str(entry.get("material") or ""),
            "hardnessHRC": str(entry.get("hardnessHRC") or ""),
            "qty": int(finite(entry.get("qty"), 0)),
            "source": str(entry.get("source") or ""),
            "dataQuality": str(entry.get("dataQuality") or ""),
            "geometry": geometry,
        }
        plan_source = self.plan_source_meta(key)
        for field in ("name", "spec", "standard", "material", "hardnessHRC"):
            if not meta[field] and plan_source.get(field):
                meta[field] = str(plan_source.get(field))
        return meta

    def plan_source_meta(self, key):
        """
        加工计划里与标准件同源的单件字段（P0-B 后导柱/导套/顶针等会带 material/hardness/standard）
        """
        source = {}
        if key == "guide-pin":
            pins = self.plan.get("guidePins") if isinstance(self.plan.get("guidePins"), list) else []
            source = pins[0] if pins and isinstance(pins[0], dict) else {}
        elif key == "guide-bushing":
            items = self.plan.get("guideBushings") if isinstance(self.plan.get("guideBushings"), list) else []
            source = items[0] if items and isinstance(items[0], dict) else {}
        elif key == "return-pin":
            pins = self.return_pins()
            return pins[0] if pins else {}
        elif key == "ejector-pin":
            pins = self.ejector_pins()
            return pins[0] if pins else {}
        elif key == "sprue-bushing":
            standard_part = self.sprue_bushing()["source"]
            return {"standard": str(standard_part.get("standard") or ""),
                    "material": str(standard_part.get("material") or ""),
                    "hardnessHRC": str(standard_part.get("hardnessHRC") or ""),
                    "spec": str(standard_part.get("spec") or "")}
        elif key == "locating-ring":
            standard_part = self.plan.get("locatingRing") if isinstance(self.plan.get("locatingRing"), dict) else {}
            return {"standard": str(standard_part.get("standard") or ""),
                    "material": str(standard_part.get("material") or ""),
                    "hardnessHRC": str(standard_part.get("hardnessHRC") or ""),
                    "spec": str(standard_part.get("spec") or "")}
        return {
            "name": str(source.get("name") or ""),
            "spec": str(source.get("spec") or ""),
            "standard": str(source.get("standard") or ""),
            "material": str(source.get("material") or ""),
            "hardnessHRC": str(source.get("hardnessHRC") or ""),
        }

    def guide_fit_labels(self):
        """
        导柱/导套配合：优先 design.moldBase.guide 的 P0 字段，其次加工计划，最后退回常用配合
        """
        base = self.design.get("moldBase") if isinstance(self.design.get("moldBase"), dict) else {}
        guide = base.get("guide") if isinstance(base.get("guide"), dict) else {}
        pin_fit = str(guide.get("fitPin") or "")
        bushing_fit = str(guide.get("fitBushing") or "")
        pins = self.guide_pins()
        if pins:
            pin_fit = pin_fit or str(pins[0].get("fitPin") or "")
            bushing_fit = bushing_fit or str(pins[0].get("fitBushing") or "")
        return pin_fit or "H7/g6", bushing_fit or "H7/r6"

    def insert_plate_id(self, kind):
        """
        镶件所在模板：优先加工计划 pocket.plateId，旧数据显示按 role 推导
        """
        insert = self.insert_of(kind)
        pocket = insert.get("pocket") if insert and isinstance(insert.get("pocket"), dict) else {}
        plate_id = str(pocket.get("plateId") or "")
        if plate_id:
            return plate_id
        plate = self.plate_by_role("cavity" if kind == "cavity" else "core")
        return plate["id"] if plate else ""

    def insert_heat_label(self, kind):
        """
        镶件热处理：设计里未指定时如实标注“供货态/需复核”，不臆造硬度
        """
        item = self.insert_design(kind)
        heat = item.get("heatTreatment")
        if isinstance(heat, dict):
            label = str(heat.get("type") or heat.get("name") or "").strip()
            if label:
                return label
        elif isinstance(heat, str) and heat.strip():
            return heat.strip()
        return "按 %s 供货态（热处理未指定，需复核）" % self.insert_material_label(kind)

    def insert_heat_method(self, kind):
        """
        热处理工艺方法（淬火/渗碳等）与硬度分离，便于图面分开标注
        """
        item = self.insert_design(kind)
        heat = item.get("heatTreatment")
        if isinstance(heat, dict):
            method = str(heat.get("method") or heat.get("process") or "").strip()
            if method:
                return method
        return ""

    def plate_detail_lookup(self):
        base = self.design.get("moldBase") if isinstance(self.design.get("moldBase"), dict) else {}
        details = base.get("plateDetails")
        index = {}
        if isinstance(details, list):
            for item in details:
                if isinstance(item, dict) and item.get("id"):
                    index[str(item.get("id"))] = item
        return index

    def plate_meta(self, plate):
        detail = self.plate_detail_lookup().get(plate["id"], {})
        return {
            "material": str(detail.get("material") or plate.get("material") or self.material),
            "hardnessHRC": str(detail.get("hardnessHRC") or "—"),
            "finish": str(detail.get("finish") or ""),
            "role": str(detail.get("role") or plate.get("role") or ""),
        }

    def mold_hardness_label(self):
        cavity = self.insert_hardness_label("cavity")
        core = self.insert_hardness_label("core")
        usable = [value for value in (cavity, core) if value and value != "—"]
        if not usable:
            return "—"
        if cavity and cavity == core:
            return "%s HRC" % cavity
        if cavity and core and cavity != "—" and core != "—":
            return "型腔 %s / 型芯 %s HRC" % (cavity, core)
        return "%s HRC" % usable[0]

    def plate_thickness_of(self, plate_id):
        plate = self.plate_by_id(plate_id)
        return plate["thicknessMm"] if plate else 0.0

    def plate_hole_records(self, plate_id):
        """
        从加工计划还原指定模板的孔位记录：坐标/直径/深度/公差/用途

        只读取计划里已有的特征位置，不臆造孔位；计划缺字段时对应特征跳过，
        由调用方在 warnings 里提示孔表行数不足。
        """
        records = []
        plate = self.plate_by_id(plate_id)
        if plate is None:
            return records
        thickness = finite(plate["thicknessMm"], 20.0)

        def add(x, y, dia, depth, tolerance, purpose, note=""):
            diameter = finite(dia, 0.0)
            hole_depth = finite(depth, 0.0)
            if diameter <= 0.0 or hole_depth <= 0.0:
                return
            point_x = round_to(finite(x), 1)
            point_y = round_to(finite(y), 1)
            for record in records:
                if record["purpose"] != purpose:
                    continue
                if abs(record["xMm"] - point_x) < 0.05 and abs(record["yMm"] - point_y) < 0.05:
                    return
            records.append({
                "xMm": point_x,
                "yMm": point_y,
                "diaMm": round_to(diameter, 2),
                "depthMm": round_to(hole_depth, 1),
                "tolerance": str(tolerance or "—"),
                "purpose": str(purpose or ""),
                "note": str(note or ""),
            })

        bushing_index = {}
        for bushing in self.guide_bushings():
            bushing_index[(round_to(bushing["xMm"], 1), round_to(bushing["yMm"], 1))] = bushing
        for pin in self.guide_pins():
            for entry in pin.get("plates") or []:
                if str(entry.get("plateId") or "") != plate_id:
                    continue
                fit = str(entry.get("fit") or "")
                depth = finite(entry.get("depthMm"), thickness)
                if fit == "press":
                    add(pin["xMm"], pin["yMm"], pin["diaMm"], depth, "H7", "导柱压入孔")
                elif fit == "clearance":
                    add(pin["xMm"], pin["yMm"], pin["diaMm"] + HOLE_CLEARANCE_MM, depth,
                        "避空", "导柱过孔")
                elif fit == "bushing":
                    bushing = bushing_index.get((round_to(pin["xMm"], 1), round_to(pin["yMm"], 1)))
                    if bushing is not None:
                        add(pin["xMm"], pin["yMm"], bushing["outerDiaMm"], thickness - bushing["headThicknessMm"],
                            bushing.get("pressFit") or "待核", "导套安装孔")
                        if bushing["headDiaMm"] > bushing["outerDiaMm"] and bushing["headThicknessMm"] > 0:
                            add(pin["xMm"], pin["yMm"], bushing["headDiaMm"] + HOLE_CLEARANCE_MM,
                                bushing["headThicknessMm"], "避空", "导套法兰沉孔")
            if not pin.get("plates"):
                # P0-B 前的计划可能没有 per-plate 配合，按常见角色补一条压入孔
                cavity_plate = self.plate_by_role("cavity")
                core_plate = self.plate_by_role("core")
                if cavity_plate is not None and cavity_plate["id"] == plate_id:
                    bushing = bushing_index.get((round_to(pin["xMm"], 1), round_to(pin["yMm"], 1)))
                    if bushing is not None:
                        add(pin["xMm"], pin["yMm"], bushing["outerDiaMm"], thickness - bushing["headThicknessMm"],
                            bushing.get("pressFit") or "待核", "导套安装孔")
                if core_plate is not None and core_plate["id"] == plate_id:
                    add(pin["xMm"], pin["yMm"], pin["diaMm"], thickness, "H7", "导柱压入孔")
        for bushing in self.guide_bushings():
            if str(bushing.get("plateId") or "") == plate_id:
                add(bushing["xMm"], bushing["yMm"], bushing["outerDiaMm"], thickness - bushing["headThicknessMm"],
                    bushing.get("pressFit") or "待核", "导套安装孔")
                if bushing["headDiaMm"] > bushing["outerDiaMm"] and bushing["headThicknessMm"] > 0:
                    add(bushing["xMm"], bushing["yMm"], bushing["headDiaMm"] + HOLE_CLEARANCE_MM,
                        bushing["headThicknessMm"], "避空", "导套法兰沉孔")
        for pin in self.ejector_pins():
            for entry in pin.get("plateIds") or []:
                if not isinstance(entry, dict) or str(entry.get("plateId") or "") != plate_id:
                    continue
                fit = str(entry.get("fit") or "clearance")
                depth = finite(entry.get("depthMm"), thickness)
                if fit == "head-pocket":
                    add(pin["xMm"], pin["yMm"], pin["headDiaMm"] + HOLE_CLEARANCE_MM,
                        pin["headThicknessMm"], "避空", "顶针头部落座孔")
                else:
                    add(pin["xMm"], pin["yMm"], pin["diaMm"] + HOLE_CLEARANCE_MM, depth,
                        "避空", "顶针过孔")
        for pin in self.return_pins():
            entries = pin.get("plateIds") or []
            did_add = False
            for entry in entries:
                if isinstance(entry, dict):
                    if str(entry.get("plateId") or "") != plate_id:
                        continue
                    add(pin["xMm"], pin["yMm"], pin["diaMm"] + HOLE_CLEARANCE_MM,
                        finite(entry.get("depthMm"), thickness), "避空", "回针过孔")
                    did_add = True
            if not did_add and any(str(value) == plate_id for value in entries if not isinstance(value, dict)):
                add(pin["xMm"], pin["yMm"], pin["diaMm"] + HOLE_CLEARANCE_MM, thickness,
                    "避空", "回针过孔")
        for hole in self.ko_holes():
            if str(hole.get("plateId") or "") == plate_id:
                add(hole["xMm"], hole["yMm"], hole["diaMm"], thickness, "H7", "KO 顶棍孔")
        for screw in self.screws():
            thread_dia = screw["threadDiaMm"]
            head_dia = screw["headDiaMm"]
            if screw["fromPlateId"] == plate_id or plate_id in screw["clearancePlateIds"]:
                depth = self.plate_thickness_of(screw["fromPlateId"] if screw["fromPlateId"] == plate_id
                                                else plate_id) or thickness
                add(screw["xMm"], screw["yMm"], thread_dia + HOLE_CLEARANCE_MM, depth,
                    "避空", "螺钉过孔")
                if screw["fromPlateId"] == plate_id:
                    add(screw["xMm"], screw["yMm"], head_dia + HOLE_CLEARANCE_MM,
                        screw["headDepthMm"], "避空", "螺钉沉头孔")
            if screw["toPlateId"] == plate_id:
                tapped_depth = max(5.0, min(self.plate_thickness_of(plate_id),
                                            screw["lengthMm"] - self.plate_thickness_of(screw["fromPlateId"])))
                add(screw["xMm"], screw["yMm"], thread_dia, tapped_depth,
                    "6H", "螺纹孔 M%s" % format_mm(thread_dia, 0))
        for pillar in self.support_pillars():
            if plate_id in pillar["seatPlateIds"] and pillar["seatDiaMm"] and pillar["seatDepthMm"]:
                add(pillar["xMm"], pillar["yMm"], pillar["seatDiaMm"] + HOLE_CLEARANCE_MM,
                    pillar["seatDepthMm"], "避空", "支撑柱座孔")
            if plate_id in pillar["throughPlateIds"]:
                add(pillar["xMm"], pillar["yMm"], pillar["diaMm"] + HOLE_CLEARANCE_MM, thickness, "避空", "支撑柱过孔")
        bushing = self.sprue_bushing()
        ring = self.plan.get("locatingRing") or {}
        for feature in plate.get("features", []):
            source = feature.get("source")
            is_bushing = (source == "hotRunner" and feature.get("purpose") == "热浇口套过孔"
                          if bushing["hot"] else source == "sprueBushing")
            is_ring = source == "locatingRing" and ring.get("seatDiaMm")
            if not (is_ring or is_bushing and bushing["source"].get("mountDiaMm")):
                continue
            position = feature.get("positionMm") or {}
            add(position.get("xMm"), position.get("yMm"), feature.get("diameterMm"),
                feature.get("depthMm"), feature.get("tolerance"), feature.get("purpose"))
        for bolt in self.plan.get("eyeBolts") or []:
            if not isinstance(bolt, dict) or str(bolt.get("plateId") or "") != plate_id:
                continue
            thread = finite(bolt.get("threadMm"), 16.0)
            add(bolt.get("xMm"), bolt.get("yMm"), thread, thread * 1.5, "6H",
                "吊环螺纹孔 M%s" % format_mm(thread, 0))
        order = [
            "导套压入孔", "导套法兰沉孔", "导柱压入孔", "导柱过孔",
            "浇口套安装孔", "浇口套法兰沉孔", "主流道衬套座孔",
            "螺纹孔", "螺钉过孔", "螺钉沉头孔",
            "顶针过孔", "顶针头部落座孔", "回针过孔", "KO 顶棍孔",
            "支撑柱座孔", "吊环螺纹孔",
        ]

        def rank(record):
            purpose = str(record.get("purpose") or "")
            for index, key in enumerate(order):
                if purpose.startswith(key):
                    return index
            return len(order)

        records.sort(key=lambda item: (rank(item), item["purpose"], -item["yMm"], item["xMm"]))
        return records

    def ejector_hole_records(self):
        """
        顶针/回针/KO/弹簧坐标表：供 A3 顶针布置图孔表使用
        """
        records = []
        for pin in self.ejector_pins():
            records.append({
                "kind": "ejector", "label": pin["id"], "xMm": round_to(pin["xMm"], 1),
                "yMm": round_to(pin["yMm"], 1), "diaMm": round_to(pin["diaMm"] + HOLE_CLEARANCE_MM, 2),
                "lengthMm": round_to(pin["lengthMm"], 2), "lengthKind": "针总长",
                "purpose": "顶针过孔 Φ%s" % format_mm(pin["diaMm"]),
            })
        for hole in self.ko_holes():
            records.append({
                "kind": "ko", "label": "KO", "xMm": round_to(hole["xMm"], 1),
                "yMm": round_to(hole["yMm"], 1), "diaMm": round_to(hole["diaMm"], 2),
                "lengthMm": self.plate_thickness_of(hole.get("plateId")), "lengthKind": "底板通孔", "purpose": "KO 顶棍孔",
            })
        for pin in self.return_pins():
            records.append({
                "kind": "return", "label": pin["id"], "xMm": round_to(pin["xMm"], 1),
                "yMm": round_to(pin["yMm"], 1), "diaMm": round_to(pin["diaMm"] + HOLE_CLEARANCE_MM, 2),
                "lengthMm": round_to(pin["lengthMm"], 2), "lengthKind": "针总长", "purpose": "回针过孔",
            })
        for spring in self.springs():
            records.append({
                "kind": "spring", "label": spring["id"], "xMm": round_to(spring["xMm"], 1),
                "yMm": round_to(spring["yMm"], 1), "diaMm": round_to(spring["outerDiaMm"], 2),
                "lengthMm": round_to(spring["freeLengthMm"], 2), "lengthKind": "自由长",
                "purpose": "复位弹簧外径",
            })
        return records

    def cooling_bore_records(self):
        """
        水路钻孔表：每条钻孔的入口坐标/孔径/长度/公差/用途
        """
        records = []
        for circuit in self.cooling_circuits():
            for index, (x1, y1, z1, x2, y2, z2) in enumerate(circuit["bores"]):
                delta = (x2 - x1, y2 - y1, z2 - z1)
                length = math.hypot(*delta)
                axes = [("+" if size > 0 else "-") + axis for size, axis in zip(delta, "XYZ") if abs(size) > 1e-6]
                records.append({
                    "circuit": circuit["id"],
                    "side": circuit["side"],
                    "index": index + 1,
                    "xMm": round_to(x1, 3),
                    "yMm": round_to(y1, 3),
                    "zMm": round_to(z1, 3),
                    "endMm": [round_to(value, 3) for value in (x2, y2, z2)],
                    "direction": axes[0] if len(axes) == 1 else "见端点",
                    "diaMm": round_to(circuit["diaMm"], 2),
                    "depthMm": round_to(length, 3),
                    "tolerance": "H8",
                    "purpose": "直钻水路（%s板侧面钻入）" % ("定模" if circuit["side"] == "cavity" else "动模"),
                })
        return records

    def fallback_plan(self):
        width, length, _height = (finite(self.design.get("moldBase", {}).get("wMm"), 200.0),
                                  finite(self.design.get("moldBase", {}).get("lMm"), 250.0),
                                  finite(self.design.get("moldBase", {}).get("heightMm"), 285.0))
        return {
            "schema": "planb-mold/machining/v1",
            "coordinate": {"origin": "mold-center-parting-plane", "zUp": True, "units": "mm"},
            "layout": {"widthMm": width, "lengthMm": length, "heightMm": _height, "partingZ": 0, "plates": []},
            "inserts": [],
            "guidePins": [],
            "guideBushings": [],
            "returnPins": [],
            "ejectorPins": [],
            "koHoles": [],
            "cooling": {"circuits": []},
            "gating": {},
            "stats": {},
            "warnings": ["加工计划缺失，按设计参数推导"],
        }

    def find_part(self, candidates):
        """
        按 id 在逐件 STEP 清单里找零件

        逐件 STEP 的 id 带类别前缀（plate-/insert-/guide-pin-），这里把裸 id 与
        带前缀的写法都试一遍，避免明明有实体却退化成合成毛坯
        """
        keys = []
        for candidate in candidates:
            if not candidate:
                continue
            value = str(candidate)
            keys.extend([value, "plate-" + value, "insert-" + value])
        for key in keys:
            if key in self.manifest:
                return self.manifest[key]
        return None

    def find_product_part(self):
        """
        逐件清单里的产品实体（产品零件 id 带腔位后缀，按类别找）
        """
        for entry in self.manifest.values():
            if str(entry.get("category")) == "product":
                return entry
        return None

    def load_solid(self, path):
        if not path:
            return None
        if path in self.solid_cache:
            return self.solid_cache[path]
        shape = None
        try:
            if path in self.projections and os.path.isfile(path):
                try:
                    shape = load_step_shape(self.projections[path])
                except Exception:
                    self.warnings.append("刻字前的投影基体不可用，改用零件实体投影。")
                    shape = load_step_shape(path)
            else:
                shape = load_step_shape(path)
        except Exception as exc:
            self.warnings.append("零件三维模型读取失败：" + os.path.basename(path))
            shape = None
        self.solid_cache[path] = shape
        return shape

    def find_plate_part(self, plate):
        """
        按外形尺寸 + 体积在逐件清单里配对模板，避免 id 不同导致配错板
        """
        expected_volume = plate["widthMm"] * plate["lengthMm"] * plate["thicknessMm"]
        if expected_volume <= 0:
            return None
        best = None
        best_score = None
        for entry in self.manifest.values():
            if str(entry.get("category")) != "plate":
                continue
            bbox = entry.get("bbox") if isinstance(entry.get("bbox"), dict) else {}
            width = finite(bbox.get("xMm"))
            length = finite(bbox.get("yMm"))
            if abs(width - plate["widthMm"]) > 2.0 or abs(length - plate["lengthMm"]) > 2.0:
                continue
            volume = finite(entry.get("volumeMm3"), 0.0)
            if volume <= 0:
                continue
            score = abs(volume - expected_volume) / expected_volume
            if best_score is None or score < best_score:
                best = entry
                best_score = score
        if best is not None and best_score is not None and best_score <= 0.25:
            return best
        return None

    def plate_solid(self, plate):
        candidates = ["plate-" + plate["id"], plate["id"], plate["id"].replace("-", "_"), plate["role"] + "-plate"]
        entry = self.find_part(candidates)
        if entry is None:
            entry = self.find_plate_part(plate)
        if entry:
            shape = self.load_solid(entry["path"])
            if shape is not None:
                self.parts_used.append(entry["id"])
                return shape
        if plate["id"] not in self.synthetic_plate_ids:
            self.synthetic_plate_ids.add(plate["id"])
            self.synthetic_plates += 1
        return make_box_solid(plate["widthMm"], plate["lengthMm"], plate["thicknessMm"], plate["zBottomMm"])

    def insert_solid(self, insert):
        candidates = [insert["id"], insert["kind"], insert["kind"] + "-insert", "insert-" + insert["kind"]]
        entry = self.find_part(candidates)
        if entry:
            shape = self.load_solid(entry["path"])
            if shape is not None:
                self.parts_used.append(entry["id"])
                return shape
        if insert["id"] not in self.synthetic_insert_ids:
            self.synthetic_insert_ids.add(insert["id"])
            self.synthetic_inserts += 1
        size = insert["size"]
        center = insert["center"]
        z_bottom = center["zMm"] - size["zMm"] / 2.0
        shape = make_box_solid(size["xMm"], size["yMm"], size["zMm"], z_bottom, center["xMm"], center["yMm"])
        return shape

    def product_solid(self):
        path = self.product_step_path
        if not path:
            entry = self.find_part(["product"]) or self.find_product_part()
            if entry:
                path = entry["path"]
        shape = self.load_solid(path) if path else None
        if shape is None:
            return None
        try:
            from OCP.Bnd import Bnd_Box
            from OCP.BRepBndLib import BRepBndLib

            box = Bnd_Box()
            BRepBndLib.Add_s(shape, box)
            _xmin, _ymin, _zmin, _xmax, _ymax, zmax = box.Get()
            cavity_depth = finite(self.design.get("product", {}).get("cavityDepthMm"), 9.2)
            target_top = cavity_depth
            dz = target_top - zmax
            return translate_shape(shape, 0.0, 0.0, dz)
        except Exception:
            return shape

    def hlr(self, key, shapes, view):
        cache_key = (key, view)
        if cache_key in self.hlr_cache:
            return self.hlr_cache[cache_key]
        try:
            result = hlr_of(shapes, view)
        except Exception as exc:
            self.warnings.append("投影生成失败（" + str(key) + " / " + view + "）")
            result = {"visible": {"lines": [], "circles": [], "arcs": [], "polylines": [], "edges": 0},
                      "hidden": {"lines": [], "circles": [], "arcs": [], "polylines": [], "edges": 0}, "ms": 0.0}
        self.hlr_cache[cache_key] = result
        return result


def draw_hlr(sheet, result, mapper, visible_layer="OUTLINE", hidden_layer="HIDDEN",
             include_hidden=True, include_visible=True):
    """
    把 HLR 结果画到图纸上，返回可见/隐藏线数量
    """
    counts = {"visible": 0, "hidden": 0}
    sheet.add_view_box(mapper["x"], mapper["y"], mapper["widthMm"], mapper["heightMm"], "真实投影")
    groups = []
    if include_visible:
        groups.append((result.get("visible") or {}, visible_layer, "visible"))
    if include_hidden:
        groups.append((result.get("hidden") or {}, hidden_layer, "hidden"))
    for group, layer, kind in groups:
        for line in group.get("lines") or []:
            (x1, y1), (x2, y2) = line
            sheet.line(layer, *map_point(mapper, x1, y1), *map_point(mapper, x2, y2))
            counts[kind] += 1
        for cx, cy, radius in group.get("circles") or []:
            mapped = map_point(mapper, cx, cy)
            sheet.circle(layer, mapped[0], mapped[1], radius * mapper["s"])
            counts[kind] += 1
        for cx, cy, radius, start, end in group.get("arcs") or []:
            sheet.arc(layer, *map_point(mapper, cx, cy), radius * mapper["s"], start, end)
            counts[kind] += 1
        for points in group.get("polylines") or []:
            sheet.polyline(layer, [map_point(mapper, x, y) for x, y in points])
            counts[kind] += 1
    return counts



def sheet_meta(ctx, sheet, title, material=None):
    assembly = sheet.id == "01-模具总装图"
    weight = ctx.weight_label() if assembly else "—"
    hardness = "—"
    if sheet.id.startswith(("02-", "03-", "07-", "08-")):
        kind = "cavity" if sheet.id.startswith(("02-", "08-")) else "core"
        part = ctx.find_part(["insert-" + kind, kind + "-insert"]) or {}
        volume = finite(part.get("volumeMm3"))
        if volume > 0 and re.search(r"P20|1\.2311|718|H13|S136|NAK80|SKD61", material or "", re.I):
            weight = "约%.2f kg" % (volume * 7.85e-6)
        value = ctx.insert_hardness_label(kind)
        if value and value != "—":
            hardness = value if "HRC" in value.upper() else value + " HRC"
    return {
        "title": title,
        "drawingNo": sheet.drawing_no,
        "designer": "iUniva",
        "checker": "待复核",
        "process": "待复核",
        "standardizer": "—",
        "approver": "—",
        "date": "—",
        "material": material or ("见明细表" if assembly else "见零件图"),
        "weight": weight,
        "hardness": hardness,
        "scale": sheet.scale_label,
        "sheetTotal": sheet.sheet_total,
        "sheetIndex": sheet.sheet_index,
        "company": "iUniva 注塑模具工程",
        "stage": "设计复核",
        "revision": "A",
        "version": "A",
        "revisionNote": "尺寸、材料及工艺待审签",
    }


def draw_furniture(ctx, sheet, title, material=None):
    sheet.draw_frame()
    sheet.draw_title_block(sheet_meta(ctx, sheet, title, material))
    sheet.text("TEXT", sheet.frame["left"] + 6, sheet.frame["bottom"] + 6,
               "图纸单位 mm · 未注公差按 " + ctx.tolerance["label"] + " · 加工前须审签", 2.2)
    sheet.notes = list(BOUNDARIES)


def plate_short_name(plate):
    """
    剖面标注用短名，避免压到图框与尺寸线
    """
    mapping = {
        "bottom-clamp": "动模座板",
        "ejector-retainer": "顶针固定板",
        "ejector-plate": "顶针推板",
        "spacer": "方铁",
        "support-plate": "支承板",
        "core-plate": "动模板 B",
        "cavity-plate": "定模板 A",
        "top-clamp": "定模座板",
    }
    if plate["id"] in mapping:
        return mapping[plate["id"]]
    role_names = {
        "clamp": "座板", "cavity": "定模板", "core": "动模板",
        "support": "支承板", "spacer": "方铁", "ejector": "顶出板",
    }
    return role_names.get(plate["role"], clip_text(plate["name"], 10.0, 2.1))


def build_assembly_section(ctx):
    """
    总装主剖视：板叠 + 镶件 + 产品 + 导柱导套 + 回针 + 顶针 + 浇口套 + 定位圈

    阶梯剖：模板与镶件按 y=0 剖切，导柱/回针/顶针按各自轴线所在平面剖切后
    平移到同一投影面，符合模具总装图的阶梯剖画法
    """
    if ctx.section_cache is not None:
        return ctx.section_cache
    started = time.time()
    shapes = []
    hatches = []
    features = []
    plate_list = ctx.plate_stack()
    for index, plate in enumerate(plate_list):
        solid = ctx.plate_solid(plate)
        cut = cut_half(solid, 0.0, "above") if solid is not None else None
        if cut is None:
            width = plate["widthMm"]
            loops = [[(-width / 2.0, plate["zBottomMm"]), (width / 2.0, plate["zBottomMm"]),
                      (width / 2.0, plate["zTopMm"]), (-width / 2.0, plate["zTopMm"])]]
            hatches.append({"loops": loops, "angle": 45.0 if index % 2 == 0 else -45.0, "group": "plate"})
            features.append({"kind": "plate", "id": plate["id"], "synthetic": True})
            continue
        shapes.append(cut)
        loops = section_loops(cut, 0.0)
        if loops:
            hatches.append({"loops": loops, "angle": 45.0 if index % 2 == 0 else -45.0, "group": "plate"})
        features.append({"kind": "plate", "id": plate["id"], "synthetic": False})

    for index, insert in enumerate(ctx.inserts()):
        solid = ctx.insert_solid(insert)
        cut = cut_half(solid, 0.0, "above") if solid is not None else None
        if cut is None:
            features.append({"kind": "insert", "id": insert["id"], "synthetic": True})
            continue
        shapes.append(cut)
        loops = section_loops(cut, 0.0)
        if loops:
            hatches.append({"loops": loops, "angle": 30.0 if insert["kind"] == "cavity" else -30.0,
                            "group": "insert"})
        features.append({"kind": "insert", "id": insert["id"], "synthetic": False})

    product = ctx.product_solid()
    if product is not None:
        cut = cut_half(product, 0.0, "above")
        if cut is not None:
            shapes.append(cut)
            features.append({"kind": "product", "id": "product", "synthetic": False})

    core_plate = ctx.plate_by_role("core")
    cavity_plate = ctx.plate_by_role("cavity")
    ejector_plate = ctx.plate_by_role("ejector")
    core_bottom = core_plate["zBottomMm"] if core_plate else -40.0
    core_top = core_plate["zTopMm"] if core_plate else 0.0
    cavity_bottom = cavity_plate["zBottomMm"] if cavity_plate else 0.0
    ejector_bottom = ejector_plate["zBottomMm"] if ejector_plate else -175.0

    def add_part(part_id, plane_y, optional=False):
        entry = ctx.find_part([part_id])
        shape = ctx.load_solid(entry["path"]) if entry else None
        cut = cut_half(shape, plane_y, "above") if shape is not None else None
        if cut is None:
            message = "，该件未绘制" if optional else "，按加工计划简化表示"
            ctx.warnings.append("剖视缺少 " + (part_id or "浇口套") + " 的实体" + message)
            return False
        shapes.append(cut)
        ctx.parts_used.append(entry["id"])
        features.append({"kind": entry.get("category"), "id": part_id, "synthetic": False})
        return True

    def add_cylinder(shape, plane_y, label):
        if shape is None:
            return
        cut = cut_half(shape, plane_y, "above")
        if cut is None:
            return
        shapes.append(cut)
        features.append({"kind": label, "id": label, "synthetic": True})

    top_limit = plate_list[-1]["zTopMm"] if plate_list else core_bottom + 120.0
    for i, pin in enumerate(ctx.guide_pins(), 1):
        if add_part("guide-pin-%d" % i, pin["yMm"]):
            continue
        shaft_top = min(core_bottom + pin["shaftLengthMm"], top_limit)
        add_cylinder(make_cylinder_solid(pin["diaMm"], core_bottom, shaft_top,
                                         pin["xMm"], pin["yMm"]), pin["yMm"], "guide-pin")
        add_cylinder(make_cylinder_solid(pin["headDiaMm"], core_bottom - pin["headThicknessMm"],
                                         core_bottom, pin["xMm"], pin["yMm"]),
                     pin["yMm"], "guide-pin-head")
    for i, bushing in enumerate(ctx.guide_bushings(), 1):
        if add_part("guide-bushing-%d" % i, bushing["yMm"]):
            continue
        bushing_top = cavity_bottom + bushing["lengthMm"] - bushing["headThicknessMm"]
        add_cylinder(make_cylinder_solid(bushing["outerDiaMm"], cavity_bottom, bushing_top,
                                         bushing["xMm"], bushing["yMm"]), bushing["yMm"], "guide-bushing")
        add_cylinder(make_cylinder_solid(bushing["headDiaMm"], bushing_top,
                                         bushing_top + bushing["headThicknessMm"],
                                         bushing["xMm"], bushing["yMm"]), bushing["yMm"], "guide-bushing-head")
    for i, pin in enumerate(ctx.return_pins(), 1):
        if add_part("return-pin-%d" % i, pin["yMm"]):
            continue
        add_cylinder(make_cylinder_solid(pin["diaMm"], ejector_bottom, core_top,
                                         pin["xMm"], pin["yMm"]), pin["yMm"], "return-pin")
    for pin in ctx.ejector_pins():
        if add_part("ejector-pin-" + pin["id"], pin["yMm"]):
            continue
        top = max(ejector_bottom + 10.0, min(core_top - 1.0, ejector_bottom + pin["lengthMm"]))
        bottom = max(ejector_bottom, top - pin["lengthMm"])
        add_cylinder(make_cylinder_solid(pin["diaMm"], bottom, top, pin["xMm"], pin["yMm"]),
                     pin["yMm"], "ejector-pin")
    sprue_bushing = ctx.sprue_bushing()
    add_part(sprue_bushing["partId"], 0.0, optional=True)
    add_part("locating-ring", 0.0, optional=True)

    hlr = ctx.hlr("assembly-section", shapes, "front")
    result = {
        "shapes": shapes,
        "hatches": hatches,
        "features": features,
        "hlr": hlr,
        "ms": (time.time() - started) * 1000.0,
        "plates": plate_list,
    }
    ctx.section_cache = result
    return result


def draw_top_view_overlay(sheet, ctx, mapper, show_cooling=True, show_pins=True, show_gates=True,
                          show_guide=True, show_sprue=True):
    """
    俯视图叠加：镶件、型腔轮廓、流道、浇口、水路、顶针、导柱
    """
    width, length, _height = ctx.mold_size()
    for insert in ctx.inserts():
        size = insert["size"]
        center = insert["center"]
        mapped = map_point(mapper, center["xMm"] - size["xMm"] / 2.0, center["yMm"] - size["yMm"] / 2.0)
        sheet.rect("OUTLINE", mapped[0], mapped[1], size["xMm"] * mapper["s"], size["yMm"] * mapper["s"])
        flange = insert.get("flange") or {}
        flange_x = finite(flange.get("xMm"), 0.0)
        flange_y = finite(flange.get("yMm"), 0.0)
        if flange_x > 0 and flange_y > 0:
            mapped_flange = map_point(mapper, center["xMm"] - flange_x / 2.0, center["yMm"] - flange_y / 2.0)
            sheet.rect("HIDDEN", mapped_flange[0], mapped_flange[1],
                       flange_x * mapper["s"], flange_y * mapper["s"])
    footprint = ctx.product_footprint()
    for instance in ctx.cavity_instances():
        cx = instance["cxMm"]
        cy = instance["cyMm"]
        radians = math.radians(instance["rotationDeg"])
        points = []
        for px, py in ((-footprint[0] / 2.0, -footprint[1] / 2.0), (footprint[0] / 2.0, -footprint[1] / 2.0),
                       (footprint[0] / 2.0, footprint[1] / 2.0), (-footprint[0] / 2.0, footprint[1] / 2.0)):
            rx = px * math.cos(radians) - py * math.sin(radians)
            ry = px * math.sin(radians) + py * math.cos(radians)
            points.append(map_point(mapper, cx + rx, cy + ry))
        sheet.polyline("CENTER", points, True)
        if mapper["s"] > 0.6:
            sheet.text("TEXT", *map_point(mapper, cx + footprint[0] / 2.0 + 3.0, cy), instance["label"], 2.6)
    if show_gates:
        radius = ctx.runner_radius()
        for (x1, y1), (x2, y2) in ctx.runner_segments():
            sheet.line("GATE", *map_point(mapper, x1, y1), *map_point(mapper, x2, y2))
            sheet.line("GATE", *map_point(mapper, x1 + radius, y1), *map_point(mapper, x2 + radius, y2))
            sheet.line("GATE", *map_point(mapper, x1 - radius, y1), *map_point(mapper, x2 - radius, y2))
        for gate in ctx.gates():
            center = map_point(mapper, gate["xMm"], gate["yMm"])
            if gate["type"] == "direct":
                sheet.circle("GATE", *center, gate["widthMm"] * mapper["s"] / 2)
                continue
            half_w = max(0.6, gate["widthMm"] * mapper["s"] / 2.0)
            half_d = max(0.6, gate["depthMm"] * mapper["s"] / 2.0)
            sheet.rect("GATE", center[0] - half_w, center[1] - half_d, half_w * 2.0, half_d * 2.0)
    if show_cooling:
        for circuit in ctx.cooling_circuits():
            dia = circuit["diaMm"]
            half = max(0.5, dia * mapper["s"] / 2.0)
            for x1, y1, z1, x2, y2, z2 in circuit["bores"]:
                start = (clamp(x1, -width / 2.0, width / 2.0), clamp(y1, -length / 2.0, length / 2.0))
                end = (clamp(x2, -width / 2.0, width / 2.0), clamp(y2, -length / 2.0, length / 2.0))
                p1 = map_point(mapper, start[0], start[1])
                p2 = map_point(mapper, end[0], end[1])
                if abs(start[1] - end[1]) < 0.01:
                    sheet.rect("COOLING", p1[0], p1[1] - half, p2[0] - p1[0], half * 2.0)
                elif abs(start[0] - end[0]) < 0.01:
                    sheet.rect("COOLING", p1[0] - half, p1[1], half * 2.0, p2[1] - p1[1])
                else:
                    sheet.line("COOLING", p1[0], p1[1], p2[0], p2[1])
            for role in ("inlet", "outlet"):
                point_data = circuit.get(role) or {}
                if not point_data:
                    continue
                point = map_point(mapper, finite(point_data.get("xMm")), finite(point_data.get("yMm")))
                sheet.circle("COOLING", point[0], point[1], 1.8)
                sheet.center_cross(point[0], point[1], 7.0, "COOLING")
    if show_pins:
        for pin in ctx.ejector_pins():
            point = map_point(mapper, pin["xMm"], pin["yMm"])
            sheet.circle("EJECTOR", point[0], point[1], max(0.6, pin["diaMm"] * mapper["s"] / 2.0))
        for hole in ctx.ko_holes():
            point = map_point(mapper, hole["xMm"], hole["yMm"])
            sheet.circle("EJECTOR", point[0], point[1], max(1.0, hole["diaMm"] * mapper["s"] / 2.0))
    if show_guide:
        for pin in ctx.guide_pins():
            point = map_point(mapper, pin["xMm"], pin["yMm"])
            sheet.circle("CENTER", point[0], point[1], max(0.8, pin["diaMm"] * mapper["s"] / 2.0))
        for bushing in ctx.guide_bushings():
            point = map_point(mapper, bushing["xMm"], bushing["yMm"])
            sheet.circle("CENTER", point[0], point[1], max(1.0, bushing["outerDiaMm"] * mapper["s"] / 2.0))
    if show_sprue:
        sprue = ctx.sprue()
        point = map_point(mapper, sprue["xMm"], sprue["yMm"])
        bushing = ctx.sprue_bushing()
        if bushing["boreMm"] > 0:
            sheet.circle("GATE", point[0], point[1], bushing["boreMm"] * mapper["s"] / 2.0)
        sheet.center_cross(point[0], point[1], 10.0, "CENTER")


def draw_guide_bushing_detail(ctx, sheet, x, y_bottom, width, height):
    """
    局部放大 I：导柱导套配合（按加工计划尺寸参数化绘制，2:1）

    尺寸取自 plan.guidePins / plan.guideBushings；缺数据时返回 False 由调用方写 warnings。
    图内用真实 LEADER + MTEXT 标注配合、粗糙度与热处理来源，不写未经数据支持的硬度值。
    """
    pins = ctx.guide_pins()
    bushings = ctx.guide_bushings()
    if not pins or not bushings:
        ctx.warnings.append("A1 局部放大 I（导柱导套配合）缺少导柱/导套数据，已降级为文字说明")
        return False
    pin = pins[0]
    bushing = bushings[0]
    fit_pin, fit_bushing = ctx.guide_fit_labels()
    pin_meta = ctx.part_meta("guide-pin")
    bushing_meta = ctx.part_meta("guide-bushing")
    pin_dia = pin["diaMm"]
    head_dia = pin["headDiaMm"]
    head_th = pin["headThicknessMm"]
    bush_outer = bushing["outerDiaMm"]
    bush_bore = bushing.get("modelBoreDiaMm", bushing["boreDiaMm"])
    bush_head = bushing["headDiaMm"]
    bush_head_th = bushing["headThicknessMm"]
    bush_len = bushing["lengthMm"] - bush_head_th
    core = ctx.plate_by_role("core")
    if not core or bush_len <= 0 or bush_bore >= bush_outer:
        ctx.warnings.append("导向副缺少固定模板或导套参数不完整，请核对配合尺寸")
        return False
    fixed = core["zTopMm"] - core["zBottomMm"]
    left = -fixed - head_th
    shaft_end = pin["shaftLengthMm"] - fixed
    total_model = max(shaft_end, bushing["lengthMm"]) - left
    scale, label = fit_scale(total_model, max(head_dia, bush_head, bush_outer + 6),
                             width - 24, height - 20, allow_enlargement=True)
    sheet.detail_frame(x, y_bottom, width, height, "局部剖视 I（导柱导套配合）", label)
    box_x = x + 12.0
    plot_width = total_model * scale
    x_start = box_x + (width - 24.0 - plot_width) / 2.0 - left * scale
    cy = y_bottom + height / 2.0

    def px(u):
        return x_start + finite(u) * scale

    def py(radius):
        return cy + finite(radius) * scale

    u_plate_left = 0.0
    u_plate_right = bush_len
    u_bush_head = bush_len + bush_head_th
    plate_top = bush_outer / 2.0 + 3.0
    plate_bottom = -plate_top
    # 模板剖面（导套外圈上下的板料）
    for radius_from, radius_to, angle in ((bush_outer / 2.0, plate_top, 45.0),
                                          (-plate_top, -bush_outer / 2.0, -45.0)):
        loop = [(px(u_plate_left), py(radius_from)), (px(u_plate_right), py(radius_from)),
                (px(u_plate_right), py(radius_to)), (px(u_plate_left), py(radius_to))]
        sheet.polyline("OUTLINE", loop, True)
        sheet.hatch([loop], spacing=2.4, angle=angle)
    # 导套本体与法兰（剖开后的上下两条）
    for radius_from, radius_to in ((bush_bore / 2.0, bush_outer / 2.0),
                                   (-bush_outer / 2.0, -bush_bore / 2.0)):
        sheet.rect("OUTLINE", px(u_plate_left), py(radius_from), bush_len * scale,
                   (radius_to - radius_from) * scale)
    for radius_from, radius_to in ((bush_bore / 2.0, bush_head / 2.0),
                                   (-bush_head / 2.0, -bush_bore / 2.0)):
        sheet.rect("OUTLINE", px(u_plate_right), py(radius_from), bush_head_th * scale,
                   (radius_to - radius_from) * scale)
    # 导柱头与杆
    sheet.rect("OUTLINE", px(left), py(-head_dia / 2.0), head_th * scale, head_dia * scale)
    sheet.rect("OUTLINE", px(-fixed), py(-pin_dia / 2.0), pin["shaftLengthMm"] * scale, pin_dia * scale)
    for a, b in ((pin_dia / 2.0, plate_top), (plate_bottom, -pin_dia / 2.0)):
        loop = [(px(-fixed), py(a)), (px(0), py(a)), (px(0), py(b)), (px(-fixed), py(b))]
        sheet.polyline("OUTLINE", loop, True)
        sheet.hatch([loop], spacing=2.4, angle=-45.0)
    sheet.line("CENTER", px(left - 3.0), cy, px(max(u_bush_head, shaft_end) + 5.0), cy)
    sheet.line("CENTER", px(0.0), py(plate_top + 4.0), px(0.0), py(-plate_top - 4.0))
    sheet.line("CENTER", px(u_plate_right), py(plate_top + 4.0), px(u_plate_right), py(-plate_top - 4.0))
    # 尺寸：长度/头部厚度用真实 DIMENSION
    sheet.active_scale = scale
    dimension_start = len(sheet.dimensions)
    dim_base = y_bottom + 6.0
    sheet.dim_h(px(0.0), px(u_plate_right), dim_base, py(-plate_top), bush_len,
                text="%s（本体）" % format_mm(bush_len), size=1.8)
    sheet.dim_h(px(u_plate_right), px(u_bush_head), dim_base, py(-plate_top), bush_head_th,
                text=format_mm(bush_head_th), size=1.8)
    sheet.dim_h(px(-fixed), px(0.0), dim_base, py(-plate_top), fixed,
                text="%s（固定段）" % format_mm(fixed), size=1.8)
    sheet.dim_h(px(left), px(-fixed), dim_base, py(-head_dia / 2.0), head_th,
                text=format_mm(head_th), size=1.8)
    sheet.dim_v(py(-head_dia / 2.0), py(head_dia / 2.0), x + 6.0, px(left),
                head_dia, text="Φ%s" % format_mm(head_dia), size=1.8)
    sheet.active_scale = 1.0
    sheet.pin_detail_dimensions(dimension_start)
    pin_material = pin_meta.get("material") or pin.get("material") or "标准件目录"
    pin_standard = pin_meta.get("standard") or pin.get("standard") or "GB/T 4169.4-2006（参考）"
    pin_hardness = pin_meta.get("hardnessHRC") or pin.get("hardnessHRC") or ""
    bush_material = bushing_meta.get("material") or bushing.get("material") or "标准件目录"
    bush_standard = bushing_meta.get("standard") or bushing.get("standard") or "GB/T 4169.3-2006（参考）"
    bush_hardness = bushing_meta.get("hardnessHRC") or ""
    # 短引线注记放在剖面上方空白带，完整说明放在图框下方文字块
    for fraction, level, label, direction in (
        (0.35, pin_dia / 2, "%s Ra%s" % (fit_pin, ctx.tolerance["roughness"]), -1),
        (0.8, bush_outer / 2, "%s 压入" % fit_bushing, 1),
    ):
        anchor = px(u_plate_right * fraction)
        baseline = y_bottom + height - 7
        sheet.annotate([(anchor, py(level)), (anchor + 3 * direction, baseline),
                        (anchor + 6 * direction, baseline)], label, size=1.8, fixed=True,
                       text_point=(anchor + 7 * direction, baseline - 0.5),
                       anchor="start" if direction > 0 else "end")
    note_y = y_bottom - 6.0
    notes = [
        "导柱 Φ%s %s，Ra%s（%s，%s）" % (format_mm(pin_dia), fit_pin,
                                        ctx.tolerance["roughness"], pin_material, pin_standard),
        "导套 Φ%s %s 压入，总长 %s，Ra%s（%s，%s）" % (format_mm(bush_outer), fit_bushing,
                  format_mm(bushing["lengthMm"]), ctx.tolerance["roughness"], bush_material, bush_standard),
        "热处理：%s；%s" % (
            ("导柱淬火回火 %s HRC" % pin_hardness) if pin_hardness
            else "导柱按 %s 供货，热处理后复核" % pin_standard,
            ("导套淬火回火 %s HRC" % bush_hardness) if bush_hardness
            else "导套按 %s 供货，热处理后复核" % bush_standard),
    ]
    for index, line in enumerate(notes):
        sheet.text("TEXT", x + 4.0, note_y - index * 4.6, line, 1.6, mtext=True)
    return True


def axial_section(ctx, part_id):
    """
    取同轴回转件的实体截面与两端孔径，外缘倒角不影响最大直径
    """
    entry = ctx.find_part([part_id])
    shape = ctx.load_solid(entry["path"]) if entry else None
    loops = section_loops(cut_half(shape, 0.0, "above")) if shape is not None else []
    if not loops:
        return None
    points = [(abs(x), z) for loop in loops for x, z in loop]
    bottom = min(z for r, z in points)
    top = max(z for r, z in points)
    radius = max(r for r, z in points)
    inlet = min(r for r, z in points if abs(z - top) < 0.001)
    outlet = min(r for r, z in points if abs(z - bottom) < 0.001)
    if min(inlet, outlet, radius - max(inlet, outlet), top - bottom) <= 0.001:
        return None
    ctx.parts_used.append(entry["id"])
    return {"loops": loops, "points": points, "bottom": bottom, "top": top,
            "radius": radius, "inlet": inlet, "outlet": outlet}


def draw_sprue_locating_detail(ctx, sheet, x, y_bottom, width, height):
    """
    用实际轴向剖面生成局部剖视，孔腔内不能出现材料剖面线
    """
    data = ctx.sprue_bushing()
    sleeve = axial_section(ctx, data["partId"])
    ring = axial_section(ctx, "locating-ring")
    name = "热浇口套" if data["hot"] else "浇口套"
    title = "局部剖视 II（%s / 定位圈）" % name
    if not sleeve or not ring:
        missing = "、".join(label for label, section in [(name, sleeve), ("定位圈", ring)] if not section)
        message = "缺少%s有效剖面，请重新生成逐件三维模型后复核。" % missing
        ctx.warnings.append(title + message)
        sheet.rect("BOM", x, y_bottom, width, height)
        sheet.text("TEXT", x + 5, y_bottom + height - 8, title, 2.6)
        sheet.text("TEXT", x + 5, y_bottom + height - 16, message, 2.5)
        return False
    radius = max(ring["radius"], sleeve["radius"])
    low = min(ring["bottom"], sleeve["bottom"])
    high = max(ring["top"], sleeve["top"])
    scale, label = fit_scale(2 * radius, high - low, width - 100, height - 40)
    sheet.detail_frame(x, y_bottom, width, height, title, label)
    cx = x + width * 0.45

    def py(z):
        return y_bottom + height / 2 + (z - (low + high) / 2) * scale

    def px(offset):
        return cx + scale * offset

    for section, angle in [(sleeve, 45), (ring, 135)]:
        mapped = [[(px(r), py(z)) for r, z in loop] for loop in section["loops"]]
        for loop in mapped:
            sheet.polyline("OUTLINE", loop, True)
        sheet.hatch(mapped, spacing=2.2, angle=angle)
    sheet.line("CENTER", cx, py(low) - 3, cx, py(high) + 3)
    # 取法兰以下直段的实测半径，热浇口套无独立法兰。
    body_z = sleeve["bottom"] + 0.25 * (sleeve["top"] - sleeve["bottom"])
    body = max(r for r, z in sleeve["points"] if z <= body_z + 0.001)
    plane = ctx.locating_ring()["bottomZmm"]
    outer = ring["radius"]
    sheet.active_scale = scale

    def diameter(r, z, base):
        sheet.dim_h(px(-r), px(r), base, py(z), 2 * r, text="Φ" + format_mm(2 * r, 2), size=2.0)

    dimension_start = len(sheet.dimensions)
    diameter(ring["inlet"], ring["top"], py(high) + 5)
    diameter(outer, ring["top"], py(high) + 12)
    diameter(sleeve["outlet"], sleeve["bottom"], py(low) - 5)
    diameter(body, sleeve["bottom"], py(low) - 12)
    length = sleeve["top"] - sleeve["bottom"]
    sheet.dim_v(py(sleeve["bottom"]), py(sleeve["top"]), px(-radius) - 18, px(-body),
                length, text=format_mm(length, 2), size=2.0)
    ring_height = ring["top"] - ring["bottom"]
    sheet.dim_v(py(ring["bottom"]), py(ring["top"]), px(-radius) - 8, px(-outer),
                ring_height, text=format_mm(ring_height, 2), size=2.0)
    sheet.active_scale = 1.0
    sheet.pin_detail_dimensions(dimension_start)
    target_x = px(radius) + 20
    for anchor, offset, text in [
        ((px(body), py(body_z)), -12, name + " Φ" + format_mm(2 * body, 2)),
        ((px(outer), py((plane + ring["top"]) / 2)), 12, "定位圈 Φ" + format_mm(2 * outer, 2)),
    ]:
        ty = y_bottom + height / 2 + offset
        sheet.annotate([anchor, (target_x - 7, ty), (target_x, ty)], text,
                       size=2.0, text_point=(target_x + 2, ty + 0.8), fixed=True)

    top_plate = max(ctx.plate_stack(), key=lambda p: p["zTopMm"], default=None)
    holes = ctx.plate_hole_records(top_plate["id"]) if top_plate else []
    seats = ["%s Φ%s 深 %s" % (h["purpose"], format_mm(h["diaMm"], 2), format_mm(h["depthMm"], 2))
             for h in holes if "浇口套" in h["purpose"] or "定位圈" in h["purpose"]]
    inlet = format_mm(2 * sleeve["inlet"], 2)
    outlet = format_mm(2 * sleeve["outlet"], 2)
    notes = [
        ("热浇口套直孔 Φ%s，接口与热膨胀余量按供应商图复核。" % inlet
         if data["hot"] and inlet == outlet else "浇口套内锥，喷嘴侧 Φ%s，分型面侧 Φ%s。" % (inlet, outlet)),
        "定位圈外露 %s mm，止口深 %s mm。" % (format_mm(ring["top"] - plane, 2), format_mm(plane - ring["bottom"], 2)),
        "定模座板参考孔系　" + ("，".join(seats) or "待核"),
        "配合等级、同轴度与热处理须按注塑机接口及供应商图复核。",
    ]
    for index, line in enumerate(notes):
        sheet.text("TEXT", x + 4, y_bottom - 6 - index * 4.6, line, 2.0, mtext=True)
    return True


def draw_insert_pocket_detail(ctx, sheet, kind, x, y_bottom, width, height):
    """
    局部放大 III：镶件与模板沉台配合剖视（按加工计划 pocket 尺寸参数化）

    A2/A3 图幅共用；只画加工计划里给出的沉台/背衬尺寸，缺数据时返回 False。
    """
    insert = ctx.insert_of(kind)
    if not insert:
        ctx.warnings.append("局部放大（镶件沉台配合）缺少镶件数据，已跳过")
        return False
    plate = ctx.plate_by_role("cavity" if kind == "cavity" else "core")
    if plate is None:
        ctx.warnings.append("局部放大（镶件沉台配合）缺少 A/B 板数据，已跳过")
        return False
    size = insert["size"]
    flange = insert.get("flange") if isinstance(insert.get("flange"), dict) else {}
    pocket = insert.get("pocket") if isinstance(insert.get("pocket"), dict) else {}
    flange_x = finite(flange.get("xMm"), size["xMm"] + 14.0)
    flange_z = finite(flange.get("zMm"), 8.8)
    backing = finite(pocket.get("backingMm"), 0.0)
    plate_top = finite(plate["thicknessMm"])
    pocket_body = pocket.get("body") or {}
    pocket_flange = pocket.get("flange") or {}
    recess = finite(pocket_body.get("xMm"), size["xMm"])
    shoulder = finite(pocket_flange.get("xMm"), flange_x)
    if abs(plate_top - size["zMm"] - backing) > 0.01 or backing < 0:
        raise DrawingsError("模板厚度与镶件、背衬尺寸不闭合")
    model_width = max(recess, shoulder) + 24.0
    scale, label = fit_scale(model_width, plate_top, width - 28, height - 20, allow_enlargement=True)
    sheet.detail_frame(x, y_bottom, width, height,
                       "局部剖视 %s（镶件沉台配合）" % ("III" if kind == "cavity" else "IV"), label)
    cx = x + width / 2.0

    def px(offset):
        return cx + offset * scale

    def py(z):
        return y_bottom + (height - plate_top * scale) / 2 + z * scale

    # 截面沿分型面向背面展开，背衬为模板的一部分，孔台阶按加工计划而非镶件外形画。
    step = plate_top - flange_z
    body_half, flange_half, half = recess / 2, shoulder / 2, model_width / 2
    plate_path = [(-half, 0), (half, 0), (half, plate_top), (flange_half, plate_top),
                  (flange_half, step), (body_half, step), (body_half, backing),
                  (-body_half, backing), (-body_half, step), (-flange_half, step),
                  (-flange_half, plate_top), (-half, plate_top)]
    body_half, flange_half = size["xMm"] / 2, flange_x / 2
    insert_path = [(-body_half, backing), (body_half, backing), (body_half, step), (flange_half, step),
                   (flange_half, plate_top), (-flange_half, plate_top), (-flange_half, step), (-body_half, step)]
    for path, angle in ((plate_path, 45), (insert_path, -45)):
        loop = [(px(u), py(v)) for u, v in path]
        sheet.polyline("OUTLINE", loop, True)
        sheet.hatch([loop], spacing=2.6, angle=angle)
    sheet.line("CENTER", cx, py(0) - 2, cx, py(plate_top) + 2)
    sheet.dim_h(px(-flange_half), px(flange_half), py(plate_top) + 5.0, py(plate_top), flange_x,
                text="%s（法兰）" % format_mm(flange_x), size=1.9)
    sheet.dim_h(px(-body_half), px(body_half), py(0) - 3.0, py(backing), size["xMm"],
                text="%s（本体）" % format_mm(size["xMm"]), size=1.9)
    sheet.dim_v(py(step), py(plate_top), px(-half) - 5, px(-flange_half), flange_z,
                text=format_mm(flange_z), size=1.7)
    if backing > 0:
        sheet.dim_v(py(0.0), py(backing), px(half) + 5, px(half), backing,
                    text="背衬 %s" % format_mm(backing), size=1.7)
    fit = "按沉台尺寸复核"
    material = ctx.insert_material_label(kind)
    hardness = ctx.insert_hardness_label(kind)
    heat = ctx.insert_heat_label(kind)
    sheet.text("TEXT", x + 4.0, y_bottom - 4.0,
               "本体单边间隙 %s，%s。配合面 %s，型面 %s，%s %s HRC，%s" % (
                   format_mm((recess - size["xMm"]) / 2, 3), fit, ctx.tolerance["roughness"],
                   ctx.tolerance["cavityRoughness"], material, hardness,
                   ("热处理 " + heat) if "供货态" not in heat else "供货态（热处理待定）"),
               1.4, mtext=True)
    return True


def draw_fit_table(sheet, plan):
    rows = []
    for pair in plan.get("guideFits") or []:
        for key, label in (("running", "导柱 / 导套"), ("pinSeat", "导柱 / 模板"), ("seat", "导套 / 模板")):
            fit = pair.get(key)
            if fit:
                row = [label, fit["fit"], " ~ ".join(f"{v:.3f}" for v in fit["holeMm"]),
                       " ~ ".join(f"{v:.3f}" for v in fit["shaftMm"]),
                       " ~ ".join(str(v) for v in fit["diametralClearanceUm"])]
                if row not in rows:
                    rows.append(row)
    if rows:
        columns = [{"title": title, "width": width} for title, width in
                   (("部件", 42), ("配合", 40), ("孔极限 mm", 58), ("轴极限 mm", 58), ("直径间隙 μm", 52))]
        sheet.draw_table(455, 226, columns, rows, row_height=7, header_height=7, font_size=2.5,
                         heading="导向件设计极限  GB/T 1800.2 / ISO 286-2（负间隙表示过盈）", max_height=60)


def draw_open_base(ctx, sheet):
    if ctx.sliders() or ctx.lifters() or not ctx.manifest:
        return
    width, length, _ = ctx.mold_size()
    separation = max(35.0, 0.28 * min(width, length))
    shapes = []
    for plate in ctx.plate_stack():
        record = ctx.find_part([plate["id"], plate["id"].replace("-", "_")])
        if not record:
            return
        shape = ctx.load_solid(record["path"])
        if shape is None:
            return
        shapes.append(translate_shape(shape, 0, 0, separation) if plate["zBottomMm"] >= 0 else shape)
    for kind in ("cavity", "core"):
        entry = ctx.find_part(["insert-" + kind, kind + "-insert"])
        shape = ctx.load_solid(entry["path"]) if entry else None
        if shape is None:
            return
        shapes.append(translate_shape(shape, 0, 0, separation) if kind == "cavity" else shape)
    result = hlr_of(shapes, "iso", with_hidden=False)
    visible = result["visible"]
    vertices = [p for curve in visible["lines"] + visible["polylines"] for p in curve]
    for cx, cy, radius in visible["circles"]:
        vertices.extend([(cx - radius, cy - radius), (cx + radius, cy + radius)])
    for arc in visible["arcs"]:
        vertices.extend(arc_extrema(arc))
    if not vertices:
        raise DrawingsError("开模轴测未获得可见轮廓")
    xs, ys = zip(*vertices)
    w, h = max(xs) - min(xs), max(ys) - min(ys)
    ratio, label = fit_scale(w, h, 196, 222)
    mapper = make_mapper((min(xs), min(ys)), (max(xs), max(ys)),
                         340 - w * ratio / 2, 308 - h * ratio / 2, ratio)
    counts = draw_hlr(sheet, result, mapper, include_hidden=False)
    sheet.stats["views"] += 1
    sheet.stats["visibleEdges"] += counts["visible"]
    sheet.stats["hlrMs"] += result["ms"]
    sheet.view_label(340, mapper["y"] - 10, "模架与镶件轴测  " + label,
                     "分型面展开示意，省略标准件，不表示开模行程")


def build_sheet_assembly(ctx, sheet_index):
    width, length, height = ctx.mold_size()
    plates = ctx.plate_stack()
    z_min = plates[0]["zBottomMm"] if plates else -height / 2.0
    z_max = plates[-1]["zTopMm"] if plates else height / 2.0
    scale, scale_label = fit_scale(width, z_max - z_min, 150.0, 200.0)
    sheet = Sheet("01-模具总装图", "模具总装图", "A1",
                  "MD-%s-01" % ctx.drawing_prefix, sheet_index, ctx.sheet_total, scale_label)
    draw_furniture(ctx, sheet, "模具总装图")

    section = build_assembly_section(ctx)
    section_mapper = make_mapper((-width / 2.0, z_min), (width / 2.0, z_max), 60.0, 330.0, scale)
    sheet.stats["views"] += 1
    for hatch in section["hatches"]:
        mapped = [[map_point(section_mapper, x, y) for x, y in loop] for loop in hatch["loops"]]
        sheet.hatch(mapped, spacing=2.2, angle=hatch["angle"])
    counts = draw_hlr(sheet, section["hlr"], section_mapper)
    sheet.stats["visibleEdges"] += counts["visible"]
    sheet.stats["hiddenEdges"] += counts["hidden"]
    sheet.stats["hlrMs"] += section["hlr"].get("ms", 0.0)

    section_left = section_mapper["x"]
    section_right = section_mapper["x"] + section_mapper["widthMm"]
    section_bottom = section_mapper["y"]
    section_top = section_mapper["y"] + section_mapper["heightMm"]
    sheet.line("CENTER", *map_point(section_mapper, 0.0, z_min - 10.0),
               *map_point(section_mapper, 0.0, z_max + 10.0))
    sheet.line("CENTER", *map_point(section_mapper, -width / 2.0 - 12.0, 0.0),
               *map_point(section_mapper, width / 2.0 + 12.0, 0.0))
    sheet.text("TEXT", section_right + 3.0, map_point(section_mapper, 0.0, 0.0)[1] + 1.2, "分型面 Z=0", 2.2)
    sheet.view_label(section_left + section_mapper["widthMm"] / 2.0, 316.0, "A—A",
                     "阶梯剖视 1:%s" % scale_label.split(":")[1])

    for plate in plates:
        y_center = (plate["zBottomMm"] + plate["zTopMm"]) / 2.0
        mapped = map_point(section_mapper, -width / 2.0 - 2.0, y_center)
        sheet.text("TEXT", 41.0, mapped[1] - 0.8, plate_short_name(plate), 2.0, anchor="end")

    top_scale, top_label = fit_scale(width, length, 150.0, 170.0)
    top_mapper = make_mapper((-width / 2.0, -length / 2.0), (width / 2.0, length / 2.0),
                             60.0, 145.0, top_scale)
    sheet.stats["views"] += 1
    core_plate = ctx.plate_by_role("core")
    if core_plate is not None:
        core_solid = ctx.plate_solid(core_plate)
        if core_solid is not None:
            top_hlr = ctx.hlr("plate-" + core_plate["id"] + "-top", [core_solid], "top")
            counts = draw_hlr(sheet, top_hlr, top_mapper)
            sheet.stats["visibleEdges"] += counts["visible"]
            sheet.stats["hiddenEdges"] += counts["hidden"]
            sheet.stats["hlrMs"] += top_hlr.get("ms", 0.0)
    draw_top_view_overlay(sheet, ctx, top_mapper)
    sheet.line("CENTER", *map_point(top_mapper, 0.0, -length / 2.0 - 12.0),
               *map_point(top_mapper, 0.0, length / 2.0 + 12.0))
    sheet.line("CENTER", *map_point(top_mapper, -width / 2.0 - 12.0, 0.0),
               *map_point(top_mapper, width / 2.0 + 12.0, 0.0))
    for y_offset in (-length / 2.0 + 5.0, length / 2.0 - 5.0):
        point = map_point(top_mapper, 0.0, y_offset)
        sheet.text("TEXT", point[0] + 4, point[1] - 1.0, "A", 3.0, anchor="middle", bold=True)
    sheet.line("DIM", *map_point(top_mapper, 0.0, length / 2.0 - 2.0),
               *map_point(top_mapper, 0.0, length / 2.0 + 6.0))
    sheet.line("DIM", *map_point(top_mapper, 0.0, -length / 2.0 + 2.0),
               *map_point(top_mapper, 0.0, -length / 2.0 - 6.0))
    sheet.arrow_head(*map_point(top_mapper, 0.0, length / 2.0 + 6.0), 0.0, 1.0, 1.4)
    sheet.arrow_head(*map_point(top_mapper, 0.0, -length / 2.0 - 6.0), 0.0, -1.0, 1.4)
    sheet.view_label(top_mapper["x"] + top_mapper["widthMm"] / 2.0, 124.0,
                     "俯视（动模板顶面）", "比例 1:%s" % top_label.split(":")[1])

    top_bottom = top_mapper["y"]
    top_right = top_mapper["x"] + top_mapper["widthMm"]
    sheet.active_scale = top_scale
    sheet.dim_h(top_mapper["x"], top_right, top_bottom - 14.0, top_bottom, width)
    sheet.dim_v(top_bottom, top_bottom + top_mapper["heightMm"], top_right + 12.0, top_right, length)
    sheet.active_scale = scale
    sheet.dim_v(section_bottom, section_top, 45.0, section_left - 2.0, height)
    for plate in plates:
        y_bottom = map_point(section_mapper, 0.0, plate["zBottomMm"])[1]
        y_top = map_point(section_mapper, 0.0, plate["zTopMm"])[1]
        if plate.get("nestedIn"):
            sheet.dim_v(y_bottom, y_top, 218.0, section_right + 2.0, plate["thicknessMm"], size=2.5)
        else:
            sheet.dim_v(y_bottom, y_top, 52.0, section_left - 2.0, plate["thicknessMm"], size=2.5)
    for role in ("cavity", "core"):
        plate = ctx.plate_by_role(role)
        if not plate:
            continue
        y_bottom = map_point(section_mapper, 0.0, plate["zBottomMm"])[1]
        y_top = map_point(section_mapper, 0.0, plate["zTopMm"])[1]
        sheet.dim_v(y_bottom, y_top, 212.0 if role == "cavity" else 222.0,
                    section_right + 2.0, plate["thicknessMm"])
    sheet.active_scale = 1.0

    sprue_bushing = ctx.sprue_bushing()
    locating = ctx.locating_ring()
    guide_pin = ctx.guide_pins()[0] if ctx.guide_pins() else None
    ejector_pin = ctx.ejector_pins()[0] if ctx.ejector_pins() else None
    return_pin = ctx.return_pins()[0] if ctx.return_pins() else None
    guide_bushing = ctx.guide_bushings()[0] if ctx.guide_bushings() else None
    # 标准件在剖视图上的引线锚点（图纸坐标），BOM 气泡从这里拉引线
    std_anchors = {}
    if guide_pin:
        std_anchors["guide-pin"] = {
            "anchor": map_point(section_mapper, abs(guide_pin["xMm"]), 20.0),
            "elbow": (224.0, map_point(section_mapper, 0.0, 20.0)[1] + 8.0),
            "circle": (252.0, 500.0),
        }
    if guide_bushing:
        anchor = map_point(section_mapper, abs(guide_bushing["xMm"]), 34.0)
        std_anchors["guide-bushing"] = {
            "anchor": anchor,
            "elbow": (224.0, anchor[1] + 10.0),
            "circle": (252.0, 518.0),
        }
    if return_pin:
        anchor = map_point(section_mapper, abs(return_pin["xMm"]), -100.0)
        std_anchors["return-pin"] = {
            "anchor": anchor,
            "elbow": (220.0, anchor[1] + 26.0),
            "circle": (252.0, 450.0),
        }
    if ejector_pin:
        anchor = map_point(section_mapper, abs(ejector_pin["xMm"]), -60.0)
        std_anchors["ejector-pin"] = {
            "anchor": anchor,
            "elbow": (220.0, anchor[1] - 10.0),
            "circle": (252.0, 425.0),
        }
    std_anchors["sprue-bushing"] = {
        "anchor": map_point(section_mapper, (sprue_bushing["outerDiaMm"] + sprue_bushing["boreMm"]) / 4,
                            (sprue_bushing["topZmm"] + sprue_bushing["bottomZmm"]) / 2),
        "elbow": (196.0, section_top + 16.0),
        "circle": (236.0, 545.0),
    }
    std_anchors["locating-ring"] = {
        "anchor": map_point(section_mapper, (locating["outerDiaMm"] + locating["innerDiaMm"]) / 4,
                            locating["bottomZmm"] + locating["thicknessMm"] * 0.5),
        "elbow": (200.0, section_bottom - 20.0),
        "circle": (232.0, 300.0),
    }

    footprint = ctx.product_footprint()
    # P1：A1 中部区域让给机构剖视，镶件只保留定位缩略图（正式尺寸见 A2/A3 镶件加工图）
    insert_detail_boxes = {}
    for index, kind in enumerate(("cavity", "core")):
        insert = ctx.insert_of(kind)
        if not insert:
            continue
        size = insert["size"]
        box_width = 86.0
        box_height = 44.0
        detail_scale, detail_scale_label = fit_scale(size["xMm"], size["yMm"],
                                                     box_width - 6.0, box_height - 6.0)
        origin_x = 252.0 + index * 98.0
        view_top = 500.0
        detail_x = origin_x + (box_width - size["xMm"] * detail_scale) / 2.0
        mapper = make_mapper((-size["xMm"] / 2.0, -size["yMm"] / 2.0),
                             (size["xMm"] / 2.0, size["yMm"] / 2.0),
                             detail_x, view_top - size["yMm"] * detail_scale, detail_scale)
        insert_detail_boxes[kind] = {
            "left": mapper["x"],
            "right": mapper["x"] + mapper["widthMm"],
            "bottom": mapper["y"],
            "top": mapper["y"] + mapper["heightMm"],
        }
        solid = ctx.insert_solid(insert)
        if solid is not None:
            detail_hlr = ctx.hlr("insert-" + kind + "-detail", [solid], "top")
            # A1 的镶件缩略图只作定位用，隐藏线会让小图过密，正式视图在 02/03 镶件加工图
            counts = draw_hlr(sheet, detail_hlr, mapper, include_hidden=False)
            sheet.stats["visibleEdges"] += counts["visible"]
            sheet.stats["hiddenEdges"] += counts["hidden"]
            sheet.stats["hlrMs"] += detail_hlr.get("ms", 0.0)
        for instance in ctx.cavity_instances():
            mapped = map_point(mapper, instance["cxMm"] - footprint[0] / 2.0,
                               instance["cyMm"] - footprint[1] / 2.0)
            sheet.rect("CENTER", mapped[0], mapped[1], footprint[0] * detail_scale,
                       footprint[1] * detail_scale)
        sheet.stats["views"] += 1
        sheet.text("TEXT", origin_x, 449.0,
                   "型腔镶件位置（详见 02）" if kind == "cavity" else "型芯镶件位置（详见 03）",
                   1.8, movable=True)

    table_columns = [
        {"title": "序号", "width": 12.0, "align": "middle"},
        {"title": "名称", "width": 52.0},
        {"title": "厚度", "width": 16.0, "align": "end"},
        {"title": "材料", "width": 24.0, "align": "middle"},
    ]
    table_rows = [[str(index + 1), plate_short_name(plate), format_mm(plate["thicknessMm"]), plate["material"]]
                  for index, plate in enumerate(plates)]
    sheet.draw_table(250.0, 570.0, table_columns, table_rows, row_height=5.0, header_height=6.0,
                     heading="模板明细表（自下而上）", font_size=2.2)
    sheet.text("TEXT", 250.0, 514.0, "镶件：%s / %s 材料，硬度 %s / %s HRC" % (
        ctx.insert_material_label("cavity"), ctx.insert_material_label("core"),
        ctx.insert_hardness_label("cavity"), ctx.insert_hardness_label("core")), 2.2)

    bom_columns = [
        {"title": "序号", "width": 12.0, "align": "middle"},
        {"title": "名称", "width": 44.0},
        {"title": "规格 / 尺寸", "width": 52.0},
        {"title": "材料", "width": 24.0},
        {"title": "数量", "width": 12.0, "align": "middle"},
        {"title": "备注（标准号 / 来源）", "width": 76.0},
    ]
    bom_items = []
    for plate in plates:
        meta = ctx.plate_meta(plate)
        hardness = meta["hardnessHRC"]
        bom_items.append({
            "kind": "plate", "ref": plate["id"], "name": plate_short_name(plate),
            "spec": "%sx%sx%s" % (format_mm(plate["widthMm"]), format_mm(plate["lengthMm"]),
                                  format_mm(plate["thicknessMm"])),
            "material": meta["material"], "qty": "1",
            "remark": "自制" + ((" / %s HRC" % hardness) if hardness not in ("", "—") else ""),
        })
    for insert in ctx.inserts():
        size = insert["size"]
        bom_items.append({
            "kind": "insert", "ref": insert["kind"],
            "name": "型腔镶件" if insert["kind"] == "cavity" else "型芯镶件",
            "spec": "%sx%sx%s" % (format_mm(size["xMm"]), format_mm(size["yMm"]), format_mm(size["zMm"])),
            "material": ctx.insert_material_label(insert["kind"]), "qty": "1",
            "remark": "自制 / %s HRC" % ctx.insert_hardness_label(insert["kind"]),
        })
    standard_items = ctx.standard_parts()
    for part in standard_items:
        standard = str(part.get("standard") or "")
        source = str(part.get("source") or "")
        data_quality = str(part.get("dataQuality") or "")
        if standard:
            remark = standard
            if data_quality and data_quality != "reference":
                remark += "（" + data_quality + "）"
        elif source:
            remark = source
        else:
            remark = "外购（参考）"
        bom_items.append({
            "kind": "standard", "ref": ctx.standard_part_key(part),
            "name": str(part.get("name") or "标准件"),
            "spec": str(part.get("spec") or ""),
            "material": str(part.get("material") or ""),
            "qty": str(int(finite(part.get("qty"), 1))),
            "remark": remark,
        })
    truncated = 0
    if len(bom_items) > BOM_ROW_LIMIT:
        truncated = len(bom_items) - BOM_ROW_LIMIT
        bom_items = bom_items[:BOM_ROW_LIMIT]
        ctx.warnings.append("A1 明细表按图幅高度保留前 %d 行，其余 %d 项见《标准件清单》"
                            % (BOM_ROW_LIMIT, truncated))
    bom_rows = [[str(index + 1), item["name"], item["spec"], item["material"], item["qty"], item["remark"]]
                for index, item in enumerate(bom_items)]
    bom_heading = "明细表 BOM（模板 + 镶件 + 标准件）"
    if truncated:
        bom_heading = "明细表 BOM（图示前 %d 行，共 %d 项）" % (BOM_ROW_LIMIT, BOM_ROW_LIMIT + truncated)
    sheet.draw_table(455.0, 570.0, bom_columns, bom_rows, row_height=4.0, header_height=6.0,
                     heading=bom_heading, font_size=1.85)

    # ---- P0-C：BOM 气泡，序号与明细表行号一致 ----
    balloon_specs = []
    for index, item in enumerate(bom_items):
        row_no = index + 1
        if item["kind"] == "plate":
            plate = ctx.plate_by_id(item["ref"])
            if plate is None:
                continue
            y_center = map_point(section_mapper, 0.0,
                                 (plate["zBottomMm"] + plate["zTopMm"]) / 2.0)[1]
            balloon_specs.append({
                "no": row_no,
                "circle": (238.0, y_center),
                "points": [(section_right - 0.5, y_center), (233.0, y_center)],
            })
        elif item["kind"] == "insert":
            box = insert_detail_boxes.get(item["ref"])
            if not box:
                continue
            # 明细表气泡放在详图左上角，避开右侧材料/热处理注记
            anchor = (box["left"], box["top"] - 2.0)
            balloon_specs.append({
                "no": row_no,
                "circle": (box["left"] - 14.0, box["top"] + 4.0),
                "points": [anchor, (box["left"] - 7.0, box["top"] + 1.0)],
            })
        else:
            slot = std_anchors.get(item["ref"])
            if not slot:
                continue
            balloon_specs.append({
                "no": row_no,
                "circle": slot["circle"],
                "points": [slot["anchor"], slot["elbow"]],
            })
    balloon_count = 0
    group = None
    if balloon_specs and place_balloon_group is not None:
        try:
            occupancy = sheet.build_annotation_occupancy()
            group = place_balloon_group(
                [spec["points"][0] for spec in balloon_specs], 3.0, 2.4, occupancy,
                metrics=sheet.metrics,
                view_boxes=[tuple(view[:4]) for view in sheet.view_boxes])
        except Exception as exc:
            ctx.warnings.append("A1 BOM 气泡成组求解失败，退回固定位置：" + str(exc)[:160])
    if group is not None:
        for trunk in group.get("trunk") or []:
            sheet.line("BOM", trunk[0], trunk[1], trunk[2], trunk[3])
        for spec, leader in zip(balloon_specs, group.get("leaders") or []):
            try:
                if sheet.balloon(spec["no"], leader["cx"], leader["cy"], leader["points"]):
                    balloon_count += 1
            except Exception as exc:
                ctx.warnings.append("A1 BOM 气泡 %d 绘制失败：%s" % (spec["no"], str(exc)[:120]))
    else:
        for spec in balloon_specs:
            try:
                if sheet.balloon(spec["no"], spec["circle"][0], spec["circle"][1], spec["points"]):
                    balloon_count += 1
            except Exception as exc:
                ctx.warnings.append("A1 BOM 气泡 %d 绘制失败：%s" % (spec["no"], str(exc)[:120]))
    if balloon_count < 8:
        ctx.warnings.append("A1 BOM 气泡只有 %d 个（要求 ≥8），明细表与视图对应关系不完整" % balloon_count)

    # ---- P0-C：局部放大 I（导柱导套配合）与 II（浇口套/定位圈）----
    try:
        draw_guide_bushing_detail(ctx, sheet, 220.0, 62.0, 172.0, 88.0)
    except Exception as exc:
        ctx.warnings.append("A1 局部放大 I（导柱导套配合）生成失败：" + str(exc)[:160])
    try:
        draw_sprue_locating_detail(ctx, sheet, 404.0, 62.0, 244.0, 88.0)
    except Exception as exc:
        ctx.warnings.append("A1 局部放大 II（浇口套/定位圈）生成失败：" + str(exc)[:160])

    # ---- P1：机构剖视（滑块/斜顶/热流道）+ 行程标注 ----
    draw_assembly_mechanism_views(ctx, sheet)
    try:
        draw_open_base(ctx, sheet)
    except Exception as exc:
        ctx.warnings.append("模架开模轴测生成失败，请核对逐件几何。" + str(exc)[:160])

    cavity_plate = ctx.plate_by_role("cavity")
    core_plate = ctx.plate_by_role("core")
    fit_pin, fit_bushing = ctx.guide_fit_labels()
    notes = [
        "模架 %s×%s×%s mm，A/B 板厚 %s/%s mm，分型面在 Z=0。" % (
            format_mm(width), format_mm(length), format_mm(height),
            format_mm(cavity_plate["thicknessMm"]) if cavity_plate else "—",
            format_mm(core_plate["thicknessMm"]) if core_plate else "—"),
        "装配顺序：底板 → 顶针板/推板 → 方铁/支承板 → B 板与型芯镶件 → A 板与型腔镶件 → "
        "面板/浇口套/定位圈 → 导柱导套 → 顶针/回针/弹簧 → 水路件；合模前复核分型面与配合面研配。",
        "镶件与沉台尺寸见局部剖面，按实测外形配作。压入端、背衬与定位方式须专项复核。",
        "导柱导套配合 %s / %s。顶针工作段配合须另行审定，顶出板须全行程无卡滞。" % (
            fit_pin, fit_bushing),
        "试模前复核开合模运动与顶出行程，首件全尺寸检验并记录工艺窗口。",
        "水路孔径与布置见冷却图，按批准的试验规程确定试压压力和保压时间。",
        "%s外径 %s，定位圈外径 %s，复核注塑机 %s 接口与同轴要求。" % (
            "热浇口套" if sprue_bushing["hot"] else "浇口套",
            "Φ" + format_mm(sprue_bushing["outerDiaMm"], 2) if sprue_bushing["outerDiaMm"] else "待核",
            "Φ" + format_mm(locating["outerDiaMm"], 2) if locating["outerDiaMm"] else "待核",
            str(ctx.design.get("machine", {}).get("modelHint") or "—")),
        "未注线性尺寸公差按 %s，倒角按批准图样。建议配合面 Ra%s，型面 Ra%s。" % (
            ctx.tolerance["label"], ctx.tolerance["roughness"], ctx.tolerance["cavityRoughness"]),
        "总装质量按钢材密度 7.85 g/cm³ 估算，不含产品，吊装前须实测。",
        "未做模流 / CAE 分析，加工前须复核流道、水路与顶出布置；本图为 L3-A 加工级几何结果，"
        "不替代正式模具设计签图。",
    ]
    sliders = ctx.sliders()
    blocked = [s for s in sliders if s["insert"]["strokeInsufficient"]]
    if blocked:
        worst = max(blocked, key=lambda s: s["insert"]["engagementMm"] - s["strokeMm"])
        notes[4] = "禁止按当前方案开模。%s 侧孔有效长度 %s mm，抽芯行程仅 %s mm。共 %d 处行程不足，须重设抽芯机构。" % (
            worst["id"], format_mm(worst["insert"]["engagementMm"], 3), format_mm(worst["strokeMm"]), len(blocked))
    elif any(not s["insert"]["axisVerified"] for s in sliders):
        notes[4] = "侧孔轴线或有效长度未确认，须逐腔复核抽芯方向、行程与脱离余量，确认前禁止开模。"
    sheet.draw_notes_box(455.0, 426.0, 370.0, 90.0, "技术要求", notes, base_size=2.7)

    param_columns = [
        {"title": "项目", "width": 78.0},
        {"title": "数值", "width": 292.0},
    ]
    param_rows = [
        ["产品", "%s（%s，收缩率 %s%%）" % (ctx.product_name(),
                                         str(ctx.design.get("product", {}).get("materialId") or "—"),
                                         format_mm(ctx.design.get("product", {}).get("shrinkagePct"), 2))],
        ["腔数 / 排位", "%d（%s）" % (int(finite(ctx.design.get("cavity", {}).get("count"), 1)),
                                    str(ctx.design.get("cavity", {}).get("layout") or "1x1"))],
        ["浇注", "直浇口 Φ%s mm，外底面中央，无分流道" % format_mm(ctx.gates()[0]["widthMm"], 4)
            if ctx.gates()[0]["type"] == "direct" else "%s，流道 Φ%s，浇口 %s×%s mm" % (
            str(ctx.design.get("gating", {}).get("gate", {}).get("kind") or "侧浇口"),
            format_mm(ctx.runner_radius() * 2.0),
            format_mm(ctx.gates()[0]["widthMm"]) if ctx.gates() else "—",
            format_mm(ctx.gates()[0]["depthMm"]) if ctx.gates() else "—")],
        ["冷却", "Φ%s × %d 回路" % (
            format_mm(ctx.cooling_circuits()[0]["diaMm"]) if ctx.cooling_circuits() else "8",
            len(ctx.cooling_circuits()))],
        ["顶出", "顶针 %d 支，KO 孔 %d 个" % (len(ctx.ejector_pins()), len(ctx.ko_holes()))],
        ["注塑机", str(ctx.design.get("machine", {}).get("modelHint") or "—")],
        ["精度等级", ctx.tolerance["label"]],
        ["图纸来源", "方案设计、加工计划与逐件三维模型（真实投影）"],
        ["机构", "滑块 %d / 斜顶 %d / 热喷嘴 %d / 隔水片 %d / 集水块 %d；最小间隙 %s mm" % (
            len(ctx.sliders()), len(ctx.lifters()), len(ctx.hot_runner().get("nozzles") or []),
            len(ctx.cooling_baffles()["baffles"]) + len(ctx.cooling_baffles()["bubblers"]),
            1 if ctx.junction_block() else 0,
            format_mm(ctx.mechanism_totals()["minClearanceMm"], 2)
            if ctx.mechanism_totals()["minClearanceMm"] is not None else "未采样")],
    ]
    sheet.draw_table(455.0, 334.0, param_columns, param_rows, row_height=5.0, header_height=6.0,
                     heading="方案参数摘要", font_size=2.1)
    sheet.draw_notes_box(455.0, 272.0, 370.0, 43.0, "加工前复核", BOUNDARIES, base_size=2.5)
    draw_linear_table(sheet, ctx.tolerance, 718, 226)
    draw_fit_table(sheet, ctx.plan)
    draw_marking_table(sheet, ctx.plan.get("marking"), 681, 570, 21)
    draw_layer_legend(sheet, 32.0, 112.0, 180.0)
    return sheet


def build_sheet_insert(ctx, kind, sheet_index):
    insert = ctx.insert_of(kind)
    if not insert:
        raise DrawingsError("设计里没有" + ("型腔" if kind == "cavity" else "型芯") + "镶件，无法生成镶件加工图")
    size = insert["size"]
    center = insert["center"]
    is_cavity = kind == "cavity"
    checks = [record for record in (ctx.plan.get("cavityVerification") or {}).get("checks", [])
              if record.get("partId") == "insert-" + kind]
    pocket_depth = max((finite(record.get("depthMm")) for record in checks), default=0)
    boss_height = 0
    if not is_cavity and ctx.plan.get("rimParting"):
        boss_height = max((finite(record.get("depthMm")) for record in checks if record.get("addedMm3")), default=0)
    z_bottom = center["zMm"] - size["zMm"] / 2
    z_top = center["zMm"] + size["zMm"] / 2 + boss_height
    full_height = z_top - z_bottom
    title = "型腔镶件加工图" if is_cavity else "型芯镶件加工图"
    sheet_id = "02-型腔镶件图" if is_cavity else "03-型芯镶件图"
    sheet_suffix = "02" if is_cavity else "03"
    flange = insert.get("flange") or {}
    full_x = finite(flange.get("xMm"), size["xMm"])
    full_y = finite(flange.get("yMm"), size["yMm"])
    view_box_width = 150.0
    view_scale, view_scale_label = fit_scale(max(full_x, full_y), max(full_y, full_height * 3),
                                             view_box_width, 157.0)
    sheet = Sheet(sheet_id, title, "A2", "MD-%s-%s" % (ctx.drawing_prefix, sheet_suffix),
                  sheet_index, ctx.sheet_total, view_scale_label)
    draw_furniture(ctx, sheet, title, material=ctx.insert_material_label(kind))
    solid = ctx.insert_solid(insert)

    front_x = 30.0 + (view_box_width - full_x * view_scale) / 2.0
    top_x = front_x
    front_mapper = make_mapper((-full_x / 2.0, z_bottom), (full_x / 2.0, z_top),
                               front_x, 320.0, view_scale)
    top_mapper = make_mapper((-full_x / 2.0, -full_y / 2.0), (full_x / 2.0, full_y / 2.0),
                             top_x, 205 - full_y * view_scale / 2, view_scale)
    side_x = 196.0 + (view_box_width - full_y * view_scale) / 2.0
    side_mapper = make_mapper((-full_y / 2.0, z_bottom), (full_y / 2.0, z_top),
                              side_x, 320.0, view_scale)
    if solid is not None:
        for view, mapper, key in (("front", front_mapper, "front"), ("top", top_mapper, "top"),
                                  ("side", side_mapper, "side")):
            result = ctx.hlr("insert-" + kind + "-" + key, [solid], view)
            counts = draw_hlr(sheet, result, mapper, include_hidden=True)
            sheet.stats["views"] += 1
            sheet.stats["visibleEdges"] += counts["visible"]
            sheet.stats["hiddenEdges"] += counts["hidden"]
            sheet.stats["hlrMs"] += result.get("ms", 0.0)
    else:
        ctx.warnings.append(title + "缺少三维实体，三视图退化为外形框")
        sheet.rect("OUTLINE", front_mapper["x"], front_mapper["y"], front_mapper["widthMm"],
                   front_mapper["heightMm"])
        sheet.rect("OUTLINE", top_mapper["x"], top_mapper["y"], top_mapper["widthMm"],
                   top_mapper["heightMm"])
        sheet.rect("OUTLINE", side_mapper["x"], side_mapper["y"], side_mapper["widthMm"],
                   side_mapper["heightMm"])
        sheet.stats["views"] += 3

    footprint = ctx.product_footprint()
    for index, instance in enumerate(ctx.cavity_instances()):
        cx, cy = instance["cxMm"], instance["cyMm"]
        measurement = next((row for row in checks if row.get("cavity") == index + 1), {})
        # 实体的包络已含排位旋转、收缩与实际应用的拔模量。
        span_x = finite(measurement.get("spanXMm"))
        span_y = finite(measurement.get("spanYMm"))
        verified = span_x > 0 and span_y > 0
        angle = 0 if verified else math.radians(instance["rotationDeg"])
        if not verified:
            span_x, span_y = footprint
        points = []
        for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
            px, py = sx * span_x / 2, sy * span_y / 2
            rx = px * math.cos(angle) - py * math.sin(angle)
            ry = px * math.sin(angle) + py * math.cos(angle)
            points.append(map_point(top_mapper, cx + rx, cy + ry))
        if not verified or solid is None:
            sheet.polyline("CENTER", points, True)
        end = map_point(top_mapper, cx + span_x / 2, cy) if verified else max(points)
        label_x = top_mapper["x"] + top_mapper["widthMm"] + 20
        label = instance["label"] + (" 型芯凸台" if boss_height else " 型腔" if is_cavity else " 型芯")
        label += ("包络 " if verified else "参考 ") + "%s×%s" % (format_mm(span_x, 4), format_mm(span_y, 4))
        sheet.leader(end, (label_x - 3, end[1] + 4), (label_x, end[1] + 4), label, size=2.2)

    gates = ctx.gates()
    gate = gates[0] if gates else None
    for entry in gates:
        direct = entry["type"] == "direct"
        if direct and not is_cavity:
            continue
        if abs(entry["xMm"]) > size["xMm"] / 2.0 + 6 or abs(entry["yMm"]) > size["yMm"] / 2.0 + 6:
            continue
        point = map_point(top_mapper, entry["xMm"], entry["yMm"])
        if direct:
            sheet.circle("GATE", *point, entry["widthMm"] * view_scale / 2)
            label = "直浇口 Φ%s" % format_mm(entry["widthMm"], 4)
        else:
            label = "浇口 %s×%s" % (format_mm(entry["widthMm"], 3), format_mm(entry["depthMm"], 3))
        sheet.leader(point, (point[0] - 8, point[1] + 10), (top_mapper["x"] - 10, point[1] + 12),
                     label, size=2.2)

    sheet.view_label(front_mapper["x"] + front_mapper["widthMm"] / 2.0, 356.0,
                     "主视（第一角法）", "比例 %s" % view_scale_label)
    sheet.view_label(side_mapper["x"] + side_mapper["widthMm"] / 2.0, 356.0,
                     "左视（从 -X 观察）", "比例 %s" % view_scale_label)
    sheet.view_label(top_mapper["x"] + top_mapper["widthMm"] / 2.0, 300.0,
                     "俯视（%s）" % ("背面" if is_cavity else "分型面"), "比例 %s" % view_scale_label)
    sheet.line("CENTER", *map_point(top_mapper, 0.0, -size["yMm"] / 2.0 - 8.0),
               *map_point(top_mapper, 0.0, size["yMm"] / 2.0 + 8.0))
    sheet.line("CENTER", *map_point(top_mapper, -size["xMm"] / 2.0 - 8.0, 0.0),
               *map_point(top_mapper, size["xMm"] / 2.0 + 8.0, 0.0))
    sheet.line("CENTER", *map_point(front_mapper, 0.0, z_bottom - 6.0),
               *map_point(front_mapper, 0.0, z_top + 6.0))

    if solid is not None:
        result = ctx.hlr("insert-" + kind + "-iso", [solid], "iso-bottom" if is_cavity else "iso")
        half_w = (full_x + full_y) / math.sqrt(8)
        half_h = (full_x + full_y + 2 * full_height) / math.sqrt(24)
        ratio, label = fit_scale(2 * half_w, 2 * half_h, 126, 121)
        z_center = (z_top + z_bottom) / 2 * math.sqrt(2 / 3)
        iso_mapper = make_mapper((-half_w, z_center - half_h), (half_w, z_center + half_h),
                                 283 - half_w * ratio, 208 - half_h * ratio, ratio)
        counts = draw_hlr(sheet, result, iso_mapper, include_hidden=False)
        sheet.stats["views"] += 1
        sheet.stats["visibleEdges"] += counts["visible"]
        sheet.stats["hlrMs"] += result.get("ms", 0)
        sheet.text("TEXT", 283, 132, "分型面轴测  " + label, 3.5, anchor="middle")
    body_base = front_mapper["y"] + (front_mapper["heightMm"] if is_cavity else 0)
    sheet.dim_h(map_point(front_mapper, -size["xMm"] / 2, 0)[0], map_point(front_mapper, size["xMm"] / 2, 0)[0],
                body_base + (8 if is_cavity else -8), body_base, size["xMm"], size=2.5)
    sheet.dim_v(front_mapper["y"], front_mapper["y"] + front_mapper["heightMm"],
                front_mapper["x"] + front_mapper["widthMm"] + 10.0,
                front_mapper["x"] + front_mapper["widthMm"], full_height, text=format_mm(full_height, 4), size=2.8)
    sheet.dim_h(top_mapper["x"], top_mapper["x"] + top_mapper["widthMm"],
                top_mapper["y"] - 10.0, top_mapper["y"], full_x, text=format_mm(full_x, 3), size=3.0)
    sheet.dim_v(top_mapper["y"], top_mapper["y"] + top_mapper["heightMm"],
                top_mapper["x"] + top_mapper["widthMm"] + 10.0,
                top_mapper["x"] + top_mapper["widthMm"], full_y, text=format_mm(full_y, 3), size=3.0)
    sheet.dim_h(map_point(side_mapper, -size["yMm"] / 2, 0)[0], map_point(side_mapper, size["yMm"] / 2, 0)[0],
                body_base + (8 if is_cavity else -8), body_base, size["yMm"], size=2.5)
    if pocket_depth > 0:
        end_z = pocket_depth if is_cavity or boss_height else -pocket_depth
        sheet.dim_v(map_point(front_mapper, 0, 0)[1], map_point(front_mapper, 0, end_z)[1],
                    base_x=front_mapper["x"] - 10, ref_x=front_mapper["x"], value=pocket_depth,
                    text=("凸高" if boss_height else "深") + format_mm(pocket_depth, 4), size=2.2)
        if boss_height:
            sheet.dim_v(map_point(side_mapper, 0, z_bottom)[1], map_point(side_mapper, 0, 0)[1],
                        base_x=side_mapper["x"] - 10, ref_x=side_mapper["x"], value=size["zMm"],
                        text="基体" + format_mm(size["zMm"], 4), size=2.2)
    else:
        ctx.warnings.append(title + " 缺少产品分型实测深度，未标注估算值")
    depth_text = format_mm(pocket_depth, 4) + " mm" if pocket_depth else "待复核"

    columns = [
        {"title": "项目", "width": 62.0},
        {"title": "数值", "width": 148.0},
    ]
    heat_text = ctx.insert_heat_label(kind)
    heat_method = ctx.insert_heat_method(kind)
    if heat_method:
        heat_text = "%s（%s）" % (heat_text, heat_method)
    rows = [
        ["材料", ctx.insert_material_label(kind)],
        ["硬度", "%s HRC" % ctx.insert_hardness_label(kind)],
        ["法兰外形 × 总厚", "%s×%s×%s mm" % (format_mm(full_x), format_mm(full_y),
                                     format_mm(full_height, 4))],
        ["型腔数", "%d（%s）" % (int(finite(ctx.design.get("cavity", {}).get("count"), 1)),
                                str(ctx.design.get("cavity", {}).get("layout") or "1x1"))],
        ["型芯凸高" if boss_height else "分型面最大切深", depth_text],
        ["浇口", ("直浇口 Φ%s mm（仅型腔顶部）" % format_mm(gate["widthMm"], 4)
                if gate and gate["type"] == "direct" else "%s / %s×%s mm" % (
                    str(ctx.design.get("gating", {}).get("gate", {}).get("kind") or "侧浇口"),
                    format_mm(gate["widthMm"], 3) if gate else "—",
                    format_mm(gate["depthMm"], 3) if gate else "—"))],
        ["热处理", heat_text],
        ["精度等级", ctx.tolerance["label"]],
    ]
    if not is_cavity:
        rows[5] = ["顶针", "%d 支 Φ%s" % (len(ctx.ejector_pins()),
                                        format_mm(ctx.ejector_pins()[0]["diaMm"]) if ctx.ejector_pins() else "4")]
    sheet.draw_table(364.0, 400.0, columns, rows, row_height=5.4, header_height=6.0,
                     heading="镶件加工参数", font_size=2.2)

    tolerance_columns = [
        {"title": "部位", "width": 82.0},
        {"title": "参考公差 / 要求", "width": 108.0},
    ]
    tolerance_rows = [
        ["镶件与沉台", "按实测外形配作，间隙见局部剖面"],
        ["型腔 / 型芯轮廓", ctx.tolerance["pocket"]],
        ["孔位（顶针、螺钉）", ctx.tolerance["hole"]],
        ["平面度 / 平行度", "%s / %s" % (ctx.tolerance["flatness"], ctx.tolerance["parallelism"])],
        ["型面粗糙度", ctx.tolerance["cavityRoughness"]],
        ["基准面粗糙度", ctx.tolerance["roughness"]],
    ]
    # ---- P0-C：局部放大（镶件沉台配合）+ 公差注释 + 孔表 ----
    try:
        draw_insert_pocket_detail(ctx, sheet, kind, 364.0, 278.0, 220.0, 58.0)
    except Exception as exc:
        ctx.warnings.append(title + " 局部放大（沉台配合）生成失败：" + str(exc)[:160])
    sheet.draw_table(364.0, 272.0, tolerance_columns, tolerance_rows, row_height=4.6, header_height=6.0,
                     heading="尺寸公差注释（加工参考）", font_size=1.9)
    plate_id = ctx.insert_plate_id(kind)
    hole_records = ctx.plate_hole_records(plate_id)
    hole_row_limit = 14
    shown_records = hole_records[:hole_row_limit]
    hole_columns = [
        {"title": "序号", "width": 9.0, "align": "middle"},
        {"title": "用途", "width": 56.0},
        {"title": "X", "width": 17.0, "align": "end"},
        {"title": "Y", "width": 17.0, "align": "end"},
        {"title": "直径", "width": 15.0, "align": "end"},
        {"title": "深度", "width": 15.0, "align": "end"},
        {"title": "公差", "width": 26.0, "align": "middle"},
    ]
    hole_rows = [[str(index + 1), record["purpose"], format_mm(record["xMm"], 3),
                  format_mm(record["yMm"], 3), "Φ%s" % format_mm(record["diaMm"], 3),
                  format_mm(record["depthMm"], 3), str(record["tolerance"])]
                 for index, record in enumerate(shown_records)]
    plate = ctx.plate_by_id(plate_id)
    plate_label = plate_short_name(plate) if plate else "镶件配合板"
    hole_heading = "配合板孔表 / HOLE TABLE（%s，非镶件钻孔，坐标自模具中心）" % plate_label
    if len(hole_records) > hole_row_limit:
        hole_heading += " 共 %d 行，图示前 %d 行" % (len(hole_records), hole_row_limit)
    if hole_rows:
        sheet.hole_table(364.0, 230.0, hole_heading, hole_columns, hole_rows,
                         row_height=5.0, header_height=6.0, font_size=1.8, plate_id=plate_id)
    else:
        ctx.warnings.append(title + "没有可用的模板孔位数据，孔表已降级为文字说明")
        sheet.draw_notes_box(364.0, 230.0, 220.0, 24.0, "孔表 / HOLE TABLE",
                             ["加工计划缺少 %s 的孔位特征，孔表见加工计划。" % plate_label],
                             base_size=1.9)
    minimum_rows = HOLE_TABLE_MINIMUMS.get(sheet_id, 10)
    if len(hole_records) < minimum_rows:
        ctx.warnings.append(title + " 孔表只有 %d 行（契约下限 %d 行），已按现有加工计划降级"
                            % (len(hole_records), minimum_rows))
    compensation = ctx.plan.get("compensation") if isinstance(ctx.plan.get("compensation"), dict) else {}
    draft_record = compensation.get("draft") if isinstance(compensation.get("draft"), dict) else {}
    shrink_pct = finite(compensation.get("shrinkagePct"),
                        finite(ctx.design.get("product", {}).get("shrinkagePct"), 0.0))
    scale_factor = finite(compensation.get("scaleFactor"), 1.0)
    if draft_record.get("applied"):
        draft_note = "已按 %s° 拔模补偿（实际应用侧壁 %s 面，体积变化 %s%%）" % (
            format_mm(draft_record.get("angleDeg"), 2),
            int(finite(draft_record.get("facesAdded"), 0)),
            format_mm(draft_record.get("volumeDeltaPct"), 3))
    elif draft_record.get("enabled") is False and draft_record.get("mode") == "rim":
        draft_note = "未采用拔模补偿，当前按口沿分型保留直壁；内外壁拔模与顶出条件须复核"
    else:
        draft_note = "拔模补偿未应用（%s），加工前须按 DFM 补拔模斜度" % str(
            draft_record.get("reason") or "实体拔模失败")
    notes = [
        "单腔排位参考尺寸 %s×%s mm，已含 %s%% 收缩（×%s），型面以三维实体为准；%s。试模后按样件修配。" % (
            format_mm(footprint[0]), format_mm(footprint[1]),
            format_mm(shrink_pct, 2), round(scale_factor, 4), draft_note),
        "镶件装入 A/B 板沉台后一起精加工型面，避免二次装夹误差。",
        "浇口位置与尺寸按加工计划，试模后按熔接痕与填充情况修正。",
        "加工前须按 DFM 复核拔模角（当前最小 %s°），型面抛光方向沿脱模方向。" % (
            format_mm(ctx.design.get("product", {}).get("draftMinDeg"), 1)),
        "未做模流 / CAE 分析，冷却与变形风险需在正式设计阶段校核。",
        "未注线性尺寸公差按 %s，圆角与锐边处理按批准图样。" % ctx.tolerance["label"],
        "材料与硬度为设计选型值，热处理后需复检硬度并做探伤。",
    ]
    sheet.draw_notes_box(45.0, 106.0, 305.0, 70.0, "技术要求", notes, base_size=2.0)
    # 材料 / 硬度 / 热处理 / 粗糙度注记（P0 契约 §4）
    material_notes = [
        "材料：%s；硬度：%s HRC（设计选型值）" % (ctx.insert_material_label(kind),
                                              ctx.insert_hardness_label(kind)),
        "热处理：%s" % heat_text,
        "型面粗糙度 %s；配合面 %s；基准面 %s" % (
            ctx.tolerance["cavityRoughness"], ctx.tolerance["roughness"], ctx.tolerance["roughness"]),
        "沉台配合：%s，单边间隙 0.01 mm；镶件装配后与 A/B 板一起精加工型面。" % ctx.tolerance["fit"],
        "数据口径：材料/硬度为设计参考值，热处理后复检硬度并做探伤，不替代正式签图。",
    ]
    sheet.draw_notes_box(364.0, 104.0, 220.0, 28.0, "材料 / 热处理注记", material_notes, base_size=1.7)
    draw_layer_legend(sheet, 364.0, 146.0, 216.0)
    return sheet


def draw_water_fitting_detail(ctx, sheet, x, y_bottom, width, height):
    """
    局部放大 V：水路与水嘴/堵头配合剖视（1:1，相对总装 1:2.5 为放大）

    按 plan.cooling.circuits 的水路直径/距型面距离与 design.cooling.fittings 的水嘴/堵头规格绘制。
    """
    circuits = ctx.cooling_circuits()
    if not circuits:
        ctx.warnings.append("A3 局部放大 V（水路/水嘴）缺少冷却回路数据，已跳过")
        return False
    circuit = circuits[0]
    dia = clamp(circuit["diaMm"], 4.0, 20.0)
    cooling = ctx.design.get("cooling") if isinstance(ctx.design.get("cooling"), dict) else {}
    distance = finite(cooling.get("distanceToSurfaceMm"), 1.8 * dia)
    fitting = ctx.part_meta("water-fitting")
    plug = ctx.part_meta("water-plug")
    fitting_spec = fitting.get("spec") or "1/4″（1/4 英寸）"
    plug_spec = plug.get("spec") or fitting_spec
    model_width = 140.0
    model_height = max(36.0, distance + 18.0)
    scale, label = fit_scale(model_width, model_height, width - 20, height - 14)
    sheet.detail_frame(x, y_bottom, width, height, "局部剖视 V（水路 / 水嘴 / 堵头）", label)
    cx = x + width / 2.0
    y_surface = y_bottom + height - 12.0

    def px(offset):
        return cx + finite(offset) * scale

    def py(depth):
        return y_surface - finite(depth) * scale

    plate_half = 60.0
    plate_depth = model_height
    plate_loop = [(px(-plate_half), py(0.0)), (px(plate_half), py(0.0)),
                  (px(plate_half), py(plate_depth)), (px(-plate_half), py(plate_depth))]
    sheet.polyline("OUTLINE", plate_loop, True)
    sheet.hatch([plate_loop], spacing=2.8, angle=45.0)
    bore_radius = dia / 2.0
    for sign in (-1.0, 1.0):
        sheet.line("COOLING", px(-plate_half), py(distance + sign * bore_radius),
                   px(plate_half), py(distance + sign * bore_radius))
    sheet.line("CENTER", px(-plate_half - 4.0), py(distance), px(plate_half + 4.0), py(distance))
    # 右侧堵头、左侧水嘴（外形近似，螺纹用细实线示意）
    plug_bottom = py(distance + bore_radius + 2.0)
    plug_top = py(distance - bore_radius - 2.0)
    sheet.rect("OUTLINE", px(plate_half - 8.0), plug_bottom, 8.0 * scale, (plug_top - plug_bottom))
    for offset in (-4.0, -1.0, 2.0, 5.0):
        sheet.line("OUTLINE", px(plate_half - 8.0 + offset), plug_bottom,
                   px(plate_half - 8.0 + offset), plug_top)
    sheet.rect("OUTLINE", px(-plate_half - 10.0), py(distance + 7.0), 10.0 * scale,
               (py(distance - 7.0) - py(distance + 7.0)))
    sheet.line("CENTER", px(-plate_half - 10.0), py(distance), px(-plate_half - 14.0), py(distance))
    sheet.active_scale = scale
    sheet.dim_v(py(0.0), py(distance), px(-plate_half) - 2.0, px(-plate_half), distance,
                text="%s（距型面）" % format_mm(distance), size=1.6)
    sheet.dim_h(px(-plate_half + 20.0), px(-plate_half + 20.0 + dia), py(distance - bore_radius) + 2.6,
                py(distance - bore_radius), dia, text="Φ%s" % format_mm(dia), size=1.6)
    sheet.active_scale = 1.0
    # 水嘴/堵头规格已在水路件位置表列出，详图不再重复引线注记，避免拥挤区压线
    return True



def mechanism_frame_mapper(x, y_bottom, width, height, model_left, model_right, model_bottom, model_top):
    """
    机构剖视图的模型→图纸映射：等比缩放并居中，留出标注与图框文字空间
    """
    model_w = max(1.0, model_right - model_left)
    model_h = max(1.0, model_top - model_bottom)
    scale = min((width - 24.0) / model_w, (height - 32.0) / model_h)
    scale = clamp(scale, 0.15, 2.0)
    origin_x = x + width / 2.0 - (model_left + model_right) / 2.0 * scale
    origin_y = y_bottom + 12.0 - model_bottom * scale

    def px(u):
        return origin_x + finite(u) * scale

    def py(v):
        return origin_y + finite(v) * scale

    return scale, px, py


def draw_slider_section(ctx, sheet, x, y_bottom, width, height, entry):
    """
    滑块抽芯剖视：滑块体/镶件/斜导柱/耐磨板/滑座 + 行程与倒扣标注

    剖切面沿抽芯方向展开，尺寸取自 plan.sliders；旧设计只有行程/角度时降级为示意。
    """
    body = entry["body"]
    insert = entry["insert"]
    angle_pin = entry["anglePin"]
    motion = entry["motion"]
    stroke = clamp(entry["strokeMm"], 1.0, 200.0)
    angle = clamp(angle_pin["angleDeg"] or entry["angleDeg"], 3.0, 35.0)
    along = "yMm" if "Y" in entry["direction"] else "xMm"
    body_x = body[along]
    body_z = body["zMm"]
    insert_x = insert[along]
    if insert.get("modeled") is False:
        ctx.warnings.append(entry["id"] + " 侧型芯未建模，机构图省略实体并标注待复核")
        sheet.text("TEXT", x + 4, y_bottom + height - 15,
                   "非圆/未确认侧型芯待复核", 2.1, mtext=True)
        ctx.mechanism_views["slider"] = True
        ctx.mechanism_views["sliderStrokeAnnotated"] = True
        return True
    insert_z = insert["zMm"]
    pocket_gap = 3.0
    cavity_top = 26.0
    pocket_depth = body_z + 14.0
    core_bottom = -(pocket_depth + 18.0)
    model_left = -(body_x / 2.0 + insert_x + 24.0)
    model_right = body_x / 2.0 + max(30.0, body_x * 0.4, stroke) + 18.0
    model_bottom = core_bottom - 14.0
    model_top = cavity_top + 18.0
    scale, px, py = mechanism_frame_mapper(x, y_bottom, width, height, model_left, model_right,
                                           model_bottom, model_top)
    # 滑块图框内的留白用于行程、孔径和引线，只将实际剖切区域登记为避让区。
    if sheet.view_boxes and sheet.view_boxes[-1][:4] == (x, y_bottom, x + width, y_bottom + height):
        sheet.view_boxes[-1] = (px(model_left), py(core_bottom), px(model_right), py(cavity_top),
                               sheet.view_boxes[-1][4])
    pin_dia = clamp(angle_pin["diaMm"], 6.0, 40.0)
    pin_half = max(3.0, pin_dia / 2.0 + 1.2)
    pin_top_u = -body_x * 0.1
    # 定模板剖切（斜导柱孔位置断开）
    for u0, u1 in ((model_left, pin_top_u - pin_half), (pin_top_u + pin_half, model_right)):
        if u1 - u0 <= 0.5:
            continue
        loop = [(px(u0), py(0.0)), (px(u1), py(0.0)), (px(u1), py(cavity_top)), (px(u0), py(cavity_top))]
        sheet.polyline("OUTLINE", loop, True)
        sheet.hatch([loop], spacing=2.4, angle=45.0)
    # 动模板剖切（滑块槽与底部让位）
    pocket_left = -body_x / 2.0 - pocket_gap
    pocket_right = body_x / 2.0 + pocket_gap
    pocket_floor = -pocket_gap - pocket_depth
    for loop in (
        [(px(model_left), py(-pocket_gap - insert_z)), (px(pocket_left), py(-pocket_gap - insert_z)), (px(pocket_left), py(core_bottom)),
         (px(model_left), py(core_bottom))],
        [(px(pocket_right), py(0.0)), (px(model_right), py(0.0)), (px(model_right), py(core_bottom)),
         (px(pocket_right), py(core_bottom))],
        [(px(pocket_left), py(pocket_floor)), (px(pocket_right), py(pocket_floor)),
         (px(pocket_right), py(core_bottom)), (px(pocket_left), py(core_bottom))],
    ):
        sheet.polyline("OUTLINE", loop, True)
        sheet.hatch([loop], spacing=2.4, angle=-45.0)
    # 滑块体、镶件、耐磨板、滑座与限位块
    sheet.rect("OUTLINE", px(-body_x / 2.0), py(-pocket_gap - body_z), body_x * scale, body_z * scale)
    sheet.rect("OUTLINE", px(-body_x / 2.0 - insert_x), py(-pocket_gap - insert_z), insert_x * scale,
               insert_z * scale)
    hatched = [(px(-body_x / 2.0 - insert_x), py(-pocket_gap - insert_z)),
               (px(-body_x / 2.0), py(-pocket_gap - insert_z)),
               (px(-body_x / 2.0), py(-pocket_gap)), (px(-body_x / 2.0 - insert_x), py(-pocket_gap))]
    sheet.polyline("OUTLINE", hatched, True)
    sheet.hatch([hatched], spacing=1.8, angle=30.0)
    wear = clamp(entry["wearPlates"][0]["thicknessMm"] if entry["wearPlates"] else 5.0, 2.0, 12.0)
    sheet.rect("OUTLINE", px(-body_x / 2.0), py(-pocket_gap - body_z - wear), body_x * scale, wear * scale)
    sheet.rect("OUTLINE", px(pocket_right - wear), py(-pocket_gap - body_z), wear * scale, body_z * scale)
    seat_width = max(18.0, body_x * 0.3)
    sheet.rect("OUTLINE", px(pocket_right), py(-pocket_gap - body_z * 0.72), seat_width * scale,
               body_z * 0.72 * scale)
    sheet.rect("OUTLINE", px(pocket_right + seat_width), py(-pocket_gap - body_z * 0.5), 10.0 * scale,
               body_z * 0.5 * scale)
    # 开模终了位置（虚线）：突出行程
    sheet.rect("HIDDEN", px(-body_x / 2.0 + stroke), py(-pocket_gap - body_z), body_x * scale, body_z * scale)
    sheet.rect("HIDDEN", px(-body_x / 2.0 - insert_x + stroke), py(-pocket_gap - insert_z), insert_x * scale,
               insert_z * scale)
    # 斜导柱：按角度和行程关系画两根平行线 + 中心线
    pin_bottom_v = -pocket_gap - body_z * 0.72
    run = cavity_top - pin_bottom_v
    pin_bottom_u = pin_top_u - math.tan(math.radians(angle)) * run
    dx = pin_bottom_u - pin_top_u
    dy = pin_bottom_v - cavity_top
    length = max(0.001, math.hypot(dx, dy))
    ux = dx / length
    uy = dy / length
    nx = -uy
    ny = ux
    for sign in (-1.0, 1.0):
        sheet.line("OUTLINE", px(pin_top_u + nx * pin_half * sign), py(cavity_top + ny * pin_half * sign),
                   px(pin_bottom_u + nx * pin_half * sign), py(pin_bottom_v + ny * pin_half * sign))
    sheet.line("CENTER", px(pin_top_u), py(cavity_top + 3.0), px(pin_bottom_u), py(pin_bottom_v - 3.0))
    sheet.line("CENTER", px(-body_x / 2.0 - insert_x - 4.0), py(-pocket_gap - insert_z / 2.0),
               px(pocket_right + seat_width + 12.0), py(-pocket_gap - insert_z / 2.0))
    # 行程与倒扣尺寸
    sheet.active_scale = scale
    stroke_x1 = px(-body_x / 2.0 - insert_x)
    stroke_x2 = px(-body_x / 2.0 - insert_x + stroke)
    sheet.dim_h(stroke_x1, stroke_x2, py(model_bottom) + 1.0, py(-pocket_gap - insert_z),
                stroke, text="%s（抽芯行程）" % format_mm(stroke), size=1.9, label_right=True)
    undercut = finite(entry["undercut"].get("sizeMm"))
    if undercut <= 0:
        undercut = insert_z
    sheet.dim_v(py(-pocket_gap - undercut), py(-pocket_gap), px(model_left) - 5.0,
                px(-body_x / 2.0 - insert_x), undercut, text="倒扣 %s" % format_mm(undercut), size=1.8)
    sheet.active_scale = 1.0
    # 角度与间隙注记
    pin_mid = (px((pin_top_u + pin_bottom_u) / 2.0), py((cavity_top + pin_bottom_v) / 2.0))
    label_y = y_bottom + height - 10
    sheet.leader_line([pin_mid, (pin_mid[0] - 8, label_y), (pin_mid[0] - 14, label_y)])
    sheet.text("DIM", pin_mid[0] - 16, label_y - 0.8, "斜导柱 Φ%s / %s°" % (
        format_mm(pin_dia), format_mm(angle, 1)), 2.2, anchor="end", mtext=True)
    clearance = motion.get("minClearanceMm")
    clearance_text = "间隙未采样" if clearance is None else "障碍物采样净距 %s mm" % format_mm(clearance, 2)
    sheet.text("TEXT", x + 4, label_y - 0.8, "抽芯行程 %s mm，%s" % (
        format_mm(stroke), clearance_text), 2.2, mtext=True)
    caption = "%s 抽芯 %s，型芯长 %s mm" % (entry["id"], entry["direction"], format_mm(insert_x, 2))
    if insert["axisVerified"]:
        caption += "，侧孔有效长度 %s mm" % format_mm(insert["engagementMm"], 3)
        if insert["strokeInsufficient"]:
            caption += "，行程不足，禁止开模"
    else:
        caption += "，侧孔位置与脱离行程待核"
    sheet.text("TEXT", x + 4.0, y_bottom + 4.0, caption, 2.2)
    ctx.mechanism_views["slider"] = True
    ctx.mechanism_views["sliderStrokeAnnotated"] = True
    return True


def draw_lifter_section(ctx, sheet, x, y_bottom, width, height, entry):
    """
    斜顶剖视：斜顶头/杆、导滑槽、耐磨板与顶出行程标注

    角度与行程取自 plan.lifters；顶出方向按 +Z 绘制，斜顶沿角度偏移。
    """
    body = entry["body"]
    lifter_pin = entry["lifterPin"]
    motion = entry["motion"]
    angle = clamp(entry["angleDeg"], 2.0, 15.0)
    stroke = clamp(entry["strokeMm"], 1.0, 160.0)
    body_x = clamp(body["xMm"], 8.0, 80.0)
    body_z = clamp(body["zMm"], 20.0, 140.0)
    pin_dia = clamp(lifter_pin["diaMm"], 4.0, 24.0)
    pin_len = clamp(lifter_pin["lengthMm"] or (body_z + 60.0), 40.0, 260.0)
    core_bottom = -(body_z + 26.0)
    ejector_bottom = core_bottom - 46.0
    model_left = -(body_x + 40.0)
    model_right = body_x + 40.0
    model_bottom = ejector_bottom - 18.0
    model_top = 18.0
    scale, px, py = mechanism_frame_mapper(x, y_bottom, width, height, model_left, model_right,
                                           model_bottom, model_top)
    shift = math.tan(math.radians(angle)) * body_z
    lateral = math.tan(math.radians(angle)) * stroke
    if sheet.view_boxes and sheet.view_boxes[-1][:4] == (x, y_bottom, x + width, y_bottom + height):
        sheet.view_boxes[-1] = (px(model_left), py(ejector_bottom), px(model_right), py(0.0),
                               sheet.view_boxes[-1][4])
    # 动模板与顶出板（两级）剖切
    for loop in (
        [(px(model_left), py(0.0)), (px(model_right), py(0.0)), (px(model_right), py(core_bottom)),
         (px(model_left), py(core_bottom))],
        [(px(-body_x - 30.0), py(core_bottom)), (px(body_x + 30.0), py(core_bottom)),
         (px(body_x + 30.0), py(core_bottom - 24.0)), (px(-body_x - 30.0), py(core_bottom - 24.0))],
        [(px(-body_x - 30.0), py(ejector_bottom)), (px(body_x + 30.0), py(ejector_bottom)),
         (px(body_x + 30.0), py(ejector_bottom + 20.0)), (px(-body_x - 30.0), py(ejector_bottom + 20.0))],
    ):
        sheet.polyline("OUTLINE", loop, True)
        sheet.hatch([loop], spacing=2.4, angle=45.0)
    # 斜顶头与斜顶杆
    head_top = -2.0
    head_bottom = head_top - min(body_z * 0.42, 40.0)
    for sign in (-1.0, 1.0):
        sheet.line("OUTLINE", px(sign * body_x / 2.0 + shift), py(head_top),
                   px(sign * body_x / 2.0), py(head_bottom))
    sheet.polyline("OUTLINE", [(px(-body_x / 2.0), py(head_top)), (px(body_x / 2.0), py(head_top)),
                               (px(body_x / 2.0 + shift), py(head_bottom)),
                               (px(-body_x / 2.0 + shift), py(head_bottom))], True)
    rod_bottom = ejector_bottom + 16.0
    for sign in (-1.0, 1.0):
        sheet.line("OUTLINE", px(sign * pin_dia / 2.0 + shift), py(head_bottom),
                   px(sign * pin_dia / 2.0), py(rod_bottom))
    sheet.rect("OUTLINE", px(-pin_dia / 2.0 - 6.0), py(rod_bottom), (pin_dia + 12.0) * scale, 8.0 * scale)
    # 导滑槽与耐磨板
    slot_width = body_x + 10.0
    for sign in (-1.0, 1.0):
        sheet.line("HIDDEN", px(sign * slot_width / 2.0), py(0.0), px(sign * slot_width / 2.0), py(core_bottom))
    if entry["wearPlateCount"]:
        sheet.rect("OUTLINE", px(slot_width / 2.0), py(core_bottom + 6.0), 3.0 * scale, 16.0 * scale)
    sheet.line("CENTER", px(0.0), py(model_bottom + 4.0), px(0.0), py(model_top - 4.0))
    # 顶出行程（顶出板位移）与斜顶角度标注
    sheet.active_scale = scale
    sheet.dim_v(py(ejector_bottom + 20.0), py(ejector_bottom + 20.0 + stroke), px(model_right) + 6.0,
                px(body_x + 30.0), stroke, text="顶出行程 %s" % format_mm(stroke), size=1.8)
    if lateral > 0:
        sheet.dim_h(px(-body_x / 2.0), px(-body_x / 2.0 + lateral), py(model_top) - 4.0, py(0.0),
                    lateral, text="侧移 %s" % format_mm(lateral, 3), size=1.8)
    sheet.active_scale = 1.0
    pin_mid = (px((shift - pin_dia) / 2.0), py((head_bottom + rod_bottom) / 2.0))
    label_y = y_bottom + height - 12
    sheet.leader_line([pin_mid, (px(model_left) - 5, label_y), (px(model_left) - 9, label_y)])
    sheet.text("DIM", px(model_left) - 11, label_y - 0.8, "斜顶 %s° / 杆 Φ%s" % (
        format_mm(angle, 1), format_mm(pin_dia)), 2.2, anchor="end", mtext=True)
    clearance = motion.get("minClearanceMm")
    clearance_text = "间隙未采样" if clearance is None else "最小间隙 %s mm" % format_mm(clearance, 2)
    sheet.text("TEXT", x + 4.0, y_bottom + 4.0,
               "斜顶行程 %s mm，理论侧移 %s mm，耐磨板 %d 件，采样%s" % (
                   format_mm(stroke), format_mm(lateral, 3), entry["wearPlateCount"], clearance_text), 2.2)
    ctx.mechanism_views["lifter"] = True
    ctx.mechanism_views["lifterStrokeAnnotated"] = True
    return True


def draw_hot_runner_section(ctx, sheet, x, y_bottom, width, height, hot_runner):
    """
    热流道剖视：分流板、热喷嘴、阀针、热浇口套与热电偶/接线盒

    喷嘴与浇口同轴，尺寸取自 plan.hotRunner；数据不足时按设计浇注类型标注示意。
    """
    nozzles = hot_runner.get("nozzles") or []
    manifolds = hot_runner.get("manifolds") or []
    manifold = manifolds[0] if manifolds else {}
    manifold_w = clamp(finite(manifold.get("widthMm"), 160.0), 60.0, 320.0)
    manifold_t = clamp(finite(manifold.get("thicknessMm"), 26.0), 12.0, 60.0)
    nozzle_count = max(1, len(nozzles))
    spacing = 0.0
    if nozzle_count >= 2 and nozzles:
        xs = sorted({round_to(finite(item.get("xMm")), 2) for item in nozzles})
        if len(xs) >= 2:
            spacing = xs[1] - xs[0]
    if spacing <= 0:
        spacing = clamp(manifold_w / (nozzle_count + 1), 20.0, 80.0)
    model_half = max(manifold_w / 2.0 + 26.0, spacing * (nozzle_count - 1) / 2.0 + 26.0)
    cavity_top = 34.0
    nozzle_len = clamp(max([finite(item.get("nozzleLengthMm"), 0.0) for item in nozzles] + [40.0]), 24.0, 80.0)
    model_top = cavity_top + manifold_t + 24.0
    model_bottom = -(nozzle_len + 16.0)
    scale, px, py = mechanism_frame_mapper(x, y_bottom, width, height, -model_half, model_half,
                                           model_bottom, model_top)
    # 定模板与分流板
    for loop in (
        [(px(-model_half), py(0.0)), (px(-manifold_w / 2.0), py(0.0)),
         (px(-manifold_w / 2.0), py(cavity_top)), (px(-model_half), py(cavity_top))],
        [(px(manifold_w / 2.0), py(0.0)), (px(model_half), py(0.0)),
         (px(model_half), py(cavity_top)), (px(manifold_w / 2.0), py(cavity_top))],
    ):
        sheet.polyline("OUTLINE", loop, True)
        sheet.hatch([loop], spacing=2.4, angle=45.0)
    sheet.rect("OUTLINE", px(-manifold_w / 2.0), py(cavity_top), manifold_w * scale, manifold_t * scale)
    manifold_loop = [(px(-manifold_w / 2.0), py(cavity_top)), (px(manifold_w / 2.0), py(cavity_top)),
                     (px(manifold_w / 2.0), py(cavity_top + manifold_t)),
                     (px(-manifold_w / 2.0), py(cavity_top + manifold_t))]
    sheet.hatch([manifold_loop], spacing=2.2, angle=-45.0)
    # 热浇口套与定位圈中心
    sheet.rect("OUTLINE", px(-14.0), py(cavity_top + manifold_t), 28.0 * scale, 16.0 * scale)
    sheet.line("CENTER", px(0.0), py(cavity_top + manifold_t + 20.0), px(0.0), py(-nozzle_len - 6.0))
    centers = [spacing * (index - (nozzle_count - 1) / 2.0) for index in range(nozzle_count)]
    if nozzle_count == 1:
        centers = [finite(nozzles[0].get("xMm")) if nozzles else 0.0]
    for index, center_u in enumerate(centers):
        nozzle = nozzles[index] if index < len(nozzles) else {}
        tip = clamp(finite(nozzle.get("tipDiaMm"), 3.0), 1.0, 10.0)
        gate = clamp(finite(nozzle.get("gateDiaMm"), 1.5), 0.6, tip)
        body_half = max(5.0, tip * 2.2)
        sheet.rect("OUTLINE", px(center_u - body_half), py(-nozzle_len), body_half * 2.0 * scale,
                   (cavity_top + nozzle_len) * scale)
        sheet.polyline("OUTLINE", [(px(center_u - body_half), py(-nozzle_len)),
                                   (px(center_u - gate / 2.0 - 0.8), py(0.0)),
                                   (px(center_u + gate / 2.0 + 0.8), py(0.0)),
                                   (px(center_u + body_half), py(-nozzle_len))], True)
        sheet.line("GATE", px(center_u - gate / 2.0), py(0.0), px(center_u + gate / 2.0), py(0.0))
        sheet.line("CENTER", px(center_u), py(cavity_top), px(center_u), py(-nozzle_len - 2.0))
        sheet.text("TEXT", px(center_u), py(-nozzle_len - 6) - 3, "Φ%s/浇口 Φ%s" % (format_mm(tip), format_mm(gate)),
                   1.8, anchor="middle")
    for index, pin in enumerate(hot_runner.get("valvePins") or []):
        pin_u = finite(pin.get("xMm"))
        if pin_u == 0.0 and centers:
            pin_u = centers[min(index, len(centers) - 1)]
        if abs(pin_u) > model_half:
            continue
        sheet.line("OUTLINE", px(pin_u - 0.5), py(cavity_top + manifold_t - 4.0), px(pin_u - 0.5), py(-nozzle_len + 2.0))
        sheet.line("OUTLINE", px(pin_u + 0.5), py(cavity_top + manifold_t - 4.0), px(pin_u + 0.5), py(-nozzle_len + 2.0))
    # 热电偶与接线盒
    connector = hot_runner.get("connectorBox") or {}
    sheet.rect("OUTLINE", px(manifold_w / 2.0 - 18.0), py(cavity_top + manifold_t + 2.0),
               16.0 * scale, 10.0 * scale)
    thermocouples = hot_runner.get("thermocouples") or []
    if thermocouples:
        thermo_u = centers[0] if centers else 0.0
        sheet.line("HIDDEN", px(thermo_u + 6.0), py(cavity_top + manifold_t * 0.5),
                   px(thermo_u + 16.0), py(cavity_top + manifold_t * 1.5))
        sheet.text("TEXT", px(thermo_u + 17.0), py(cavity_top + manifold_t * 1.6), "热电偶", 1.4)
    sheet.text("TEXT", px(manifold_w / 2.0 - 18.0), py(cavity_top + manifold_t + 14.0), "接线盒", 1.8,
               movable=True)
    # 尺寸与注记
    sheet.active_scale = scale
    sheet.dim_v(py(cavity_top), py(cavity_top + manifold_t), px(-manifold_w / 2.0) - 6.0,
                px(-manifold_w / 2.0), manifold_t, text="分流板 %s" % format_mm(manifold_t), size=1.7)
    if len(centers) >= 2:
        sheet.dim_h(px(centers[0]), px(centers[1]), py(-nozzle_len) - 6.0, py(-nozzle_len),
                    spacing, text="喷嘴距 %s" % format_mm(spacing), size=1.7)
    sheet.dim_h(px(-manifold_w / 2.0), px(manifold_w / 2.0), py(cavity_top + manifold_t) + 8.0,
                py(cavity_top + manifold_t), manifold_w, text="分流板 %s" % format_mm(manifold_w), size=1.7)
    sheet.active_scale = 1.0
    first = nozzles[0] if nozzles else {}
    clearance_text = "喷嘴-镶件间隙 %s mm" % format_mm(finite(first.get("clearanceToInsertMm")), 2)
    anchor = (px(centers[0] if centers else 0.0), py(-nozzle_len + 4.0))
    sheet.annotate([anchor, (anchor[0] - 12.0, anchor[1] - 10.0), (anchor[0] - 16.0, anchor[1] - 11.0)],
                   clearance_text, size=1.4, anchor="end",
                   text_point=(anchor[0] - 18.0, anchor[1] - 12.0))
    sheet.text("TEXT", x + 4.0, y_bottom + 4.0,
               "热流道：分流板 %s×%s×%s，喷嘴 %d 支，阀针 %d 支，同轴 ≤0.2 mm" % (
                   format_mm(manifold_w), format_mm(finite(manifold.get("lengthMm"), 0.0)), format_mm(manifold_t),
                   nozzle_count, len(hot_runner.get("valvePins") or [])), 1.5)
    ctx.mechanism_views["hotRunner"] = True
    return True


def draw_baffle_section(ctx, sheet, x, y_bottom, width, height):
    """
    隔水片 / 喷泉管剖视：深孔水路、隔水片与喷泉管内管

    按 plan.cooling.circuits[].baffles/bubblers 绘制；无数据时给出降级注记。
    """
    baffles = ctx.cooling_baffles()
    baffle = baffles["baffles"][0] if baffles["baffles"] else {}
    bubbler = baffles["bubblers"][0] if baffles["bubblers"] else {}
    dia = clamp(finite(baffle.get("diaMm"), finite(bubbler.get("diaMm"), 10.0)), 4.0, 20.0)
    depth = clamp(abs(finite(baffle.get("zTopMm"), -20.0) - finite(baffle.get("zBottomMm"), -70.0)), 16.0, 120.0)
    model_w = 150.0
    model_h = depth + 24.0
    scale, px, py = mechanism_frame_mapper(x, y_bottom, width, height, -model_w / 2.0, model_w / 2.0,
                                           -depth - 8.0, 12.0)
    # 模板剖面
    plate_loop = [(px(-model_w / 2.0), py(0.0)), (px(model_w / 2.0), py(0.0)),
                  (px(model_w / 2.0), py(-depth)), (px(-model_w / 2.0), py(-depth))]
    sheet.polyline("OUTLINE", plate_loop, True)
    sheet.hatch([plate_loop], spacing=2.6, angle=45.0)
    bore_radius = dia / 2.0
    entries = [kind for kind, item in (("baffle", baffle), ("bubbler", bubbler)) if item]
    for center_u, kind in zip((-34.0, 34.0), entries):
        for sign in (-1.0, 1.0):
            sheet.line("COOLING", px(center_u + sign * bore_radius), py(0.0),
                       px(center_u + sign * bore_radius), py(-depth))
        sheet.line("CENTER", px(center_u), py(4.0), px(center_u), py(-depth - 2.0))
        if kind == "baffle" and baffle:
            sheet.line("COOLING", px(center_u), py(-6.0), px(center_u), py(-depth + 3.0))
            sheet.line("OUTLINE", px(center_u - 1.3), py(-8.0), px(center_u + 1.3), py(-8.0))
            sheet.text("TEXT", px(center_u), py(-depth - 2.0) - 4, "隔水片", 1.8, anchor="middle")
        elif kind == "bubbler" and bubbler:
            sheet.line("COOLING", px(center_u - 2.0), py(-6.0), px(center_u - 2.0), py(-depth + 4.0))
            sheet.line("COOLING", px(center_u + 2.0), py(-6.0), px(center_u + 2.0), py(-depth + 4.0))
            sheet.text("TEXT", px(center_u), py(-depth - 2.0) - 4, "喷泉管", 1.8, anchor="middle")
    sheet.active_scale = scale
    sheet.dim_h(px(-34.0 - bore_radius), px(-34.0 + bore_radius), py(2.0) + 2.0, py(0.0),
                dia, text="Φ%s" % format_mm(dia), size=1.5)
    sheet.dim_v(py(0.0), py(-depth), px(-model_w / 2.0) - 4.0, px(-model_w / 2.0),
                depth, text="深 %s" % format_mm(depth), size=1.5)
    sheet.active_scale = 1.0
    ctx.mechanism_views["baffle"] = True
    sheet.text("TEXT", x + 4.0, y_bottom + 4.0,
               "隔水片 %d / 喷泉管 %d，Φ%s 深 %s" % (
                   len(baffles["baffles"]), len(baffles["bubblers"]), format_mm(dia), format_mm(depth)), 1.5)
    return True


def draw_junction_block_detail(ctx, sheet, x, y_bottom, width, height):
    """
    集水块 / 水排视图：进出水接口、回路接管与安装孔

    按 plan.cooling.junctionBlock 的宽×长×高与 ports 绘制；缺失时给出降级注记。
    """
    junction = ctx.junction_block()
    block_w = clamp(finite(junction.get("widthMm"), 0.0), 0.0, 120.0)
    block_l = clamp(finite(junction.get("lengthMm"), 0.0), 0.0, 160.0)
    block_h = clamp(finite(junction.get("heightMm"), 0.0), 0.0, 80.0)
    has_data = bool(junction) and block_w > 0 and block_l > 0
    if not has_data:
        block_w, block_l, block_h = 70.0, 40.0, 26.0
    model_w = max(block_l, 90.0)
    model_h = max(block_w, block_h + 30.0)
    scale, px, py = mechanism_frame_mapper(x, y_bottom, width, height, -model_w / 2.0, model_w / 2.0,
                                           -model_h / 2.0, model_h / 2.0)
    # 正投影：长×宽 的矩形 + 高度注记 + 接口圆
    rect_w = block_l * scale
    rect_h = block_w * scale
    cx = (px(-model_w / 2.0) + px(model_w / 2.0)) / 2.0 - rect_w / 2.0
    cy = (py(-model_h / 2.0) + py(model_h / 2.0)) / 2.0 - rect_h / 2.0
    sheet.rect("OUTLINE", cx, cy, rect_w, rect_h)
    ports = junction.get("ports") or []
    port_count = len(ports) if ports else 4
    port_points = []
    for index in range(port_count):
        u = -block_l / 2.0 + (index + 1) * block_l / (port_count + 1)
        v = block_w / 2.0 - max(4.0, block_w * 0.12)
        point = (px(u), py(v))
        port_points.append(point)
        sheet.circle("COOLING", point[0], point[1], max(1.4, min(4.0, 2.4 * scale + 1.4)))
        sheet.line("CENTER", point[0] - 4.0, point[1], point[0] + 4.0, point[1])
        sheet.line("COOLING", point[0], point[1] + 3.0, point[0], py(block_w / 2.0))
        label = str((ports[index] if index < len(ports) else {}).get("id") or "P%d" % (index + 1))
        sheet.text("TEXT", point[0], py(block_w / 2.0) + 1.6, label, 1.8, anchor="middle",
                   movable=True)
    for index, point in enumerate(port_points[1:], start=1):
        if index > 3:
            break
        previous = port_points[index - 1]
        sheet.line("COOLING", previous[0], previous[1], point[0], point[1])
    sheet.active_scale = scale
    sheet.dim_h(cx, cx + rect_w, cy - 5.0, cy, block_l, text="长 %s" % format_mm(block_l), size=1.5)
    sheet.dim_v(cy, cy + rect_h, cx + rect_w + 5.0, cx + rect_w, block_w, text="宽 %s" % format_mm(block_w), size=1.5)
    sheet.active_scale = 1.0
    if has_data:
        ctx.mechanism_views["junctionBlock"] = True
        sheet.text("TEXT", x + 4.0, y_bottom + 4.0,
                   "集水块 %s×%s×%s，接口 %d 个（%s）" % (
                       format_mm(block_l), format_mm(block_w), format_mm(block_h), len(ports),
                       junction.get("type") or "集水块"), 1.8, movable=True)
    else:
        sheet.text("TEXT", x + 4.0, y_bottom + 4.0,
                   "加工计划未包含集水块/水排，接口布置需按实际水路确认", 1.5)
        ctx.warnings.append("A3 集水块视图降级：加工计划没有 junctionBlock 数据")
    return True


def draw_assembly_mechanism_views(ctx, sheet):
    """
    A1 机构剖视布局：滑块、斜顶与热流道方案剖视 + 行程标注

    滑块/斜顶各占一框（左侧纵列），热流道使用右下方空闲框；缺机构时不占位。
    """
    sliders = ctx.sliders()
    lifters = ctx.lifters()
    hot_runner = ctx.hot_runner()
    if sliders:
        try:
            sheet.detail_frame(250.0, 294.0, 195.0, 130.0, "机构剖视 I（滑块抽芯 / 行程）", "示意")
            draw_slider_section(ctx, sheet, 250.0, 294.0, 195.0, 130.0, sliders[0])
        except Exception as exc:
            ctx.warnings.append("A1 机构剖视 I（滑块）生成失败：" + str(exc)[:160])
    if lifters:
        try:
            sheet.detail_frame(250.0, 158.0, 195.0, 128.0, "机构剖视 II（斜顶顶出 / 行程）", "示意")
            draw_lifter_section(ctx, sheet, 250.0, 158.0, 195.0, 128.0, lifters[0])
        except Exception as exc:
            ctx.warnings.append("A1 机构剖视 II（斜顶）生成失败：" + str(exc)[:160])
    if hot_runner.get("enabled"):
        try:
            sheet.detail_frame(651.0, 76.0, 178.0, 72.0, "热流道剖视（分流板 / 喷嘴）", "示意")
            draw_hot_runner_section(ctx, sheet, 651.0, 76.0, 178.0, 72.0, hot_runner)
        except Exception as exc:
            ctx.warnings.append("A1 热流道剖视生成失败：" + str(exc)[:160])


def draw_cooling_mechanism_views(ctx, sheet):
    """
    A3 冷却机构视图布局：隔水片/喷泉管与集水块两框

    图线说明移到图幅上方空带，底部两框放机构剖视，避免与水泵/堵头局部放大重叠。
    """
    try:
        baffles = ctx.cooling_baffles()
        if baffles["baffles"] or baffles["bubblers"]:
            sheet.detail_frame(32, 14, 94, 66, "冷却机构剖视（隔水片 / 喷泉管）", "示意")
            draw_baffle_section(ctx, sheet, 32, 14, 94, 66)
        else:
            records = ctx.cooling_bore_records()
            rows = [[circuit["id"], "定模" if circuit["side"] == "cavity" else "动模",
                     str(len(circuit["bores"])), format_mm(sum(
                         item["depthMm"] for item in records if item["circuit"] == circuit["id"]), 2)]
                    for circuit in ctx.cooling_circuits()]
            if rows:
                sheet.draw_table(32, 79, [{"title": name, "width": width} for name, width in
                                 (("回路", 21), ("位置", 18), ("孔段数", 20), ("段长合计 mm", 35))],
                                 rows, row_height=5, header_height=6, font_size=2.2,
                                 heading="直钻水路汇总（未配置隔水片与喷泉管）", max_height=60)
    except Exception as exc:
        ctx.warnings.append("A3 局部放大 VI（隔水片/喷泉管）生成失败：" + str(exc)[:160])
    try:
        sheet.detail_frame(134.0, 14.0, 94.0, 66.0, "局部放大 VII（集水块 / 水排）", "示意")
        draw_junction_block_detail(ctx, sheet, 134.0, 14.0, 94.0, 66.0)
    except Exception as exc:
        ctx.warnings.append("A3 局部放大 VII（集水块/水排）生成失败：" + str(exc)[:160])

def build_sheet_ejector(ctx, sheet_index):
    width, length, _height = ctx.mold_size()
    scale, scale_label = fit_scale(width, length, 108.0, 128.0)
    sheet = Sheet("04-顶针布置图", "顶针布置图", "A3",
                  "MD-%s-04" % ctx.drawing_prefix, sheet_index, ctx.sheet_total, scale_label)
    draw_furniture(ctx, sheet, "顶针布置图")
    core_plate = ctx.plate_by_role("core")
    mapper = make_mapper((-width / 2.0, -length / 2.0), (width / 2.0, length / 2.0), 32.0, 112.0, scale)
    if core_plate is not None:
        solid = ctx.plate_solid(core_plate)
        if solid is not None:
            result = ctx.hlr("plate-" + core_plate["id"] + "-ejector-top", [solid], "top")
            counts = draw_hlr(sheet, result, mapper, include_hidden=False)
            sheet.stats["visibleEdges"] += counts["visible"]
            sheet.stats["hiddenEdges"] += counts["hidden"]
            sheet.stats["hlrMs"] += result.get("ms", 0.0)
        else:
            sheet.rect("OUTLINE", mapper["x"], mapper["y"], mapper["widthMm"], mapper["heightMm"])
    sheet.stats["views"] += 1
    draw_top_view_overlay(sheet, ctx, mapper, show_cooling=False, show_gates=False)
    sheet.line("CENTER", *map_point(mapper, 0.0, -length / 2.0 - 10.0),
               *map_point(mapper, 0.0, length / 2.0 + 10.0))
    sheet.line("CENTER", *map_point(mapper, -width / 2.0 - 10.0, 0.0),
               *map_point(mapper, width / 2.0 + 10.0, 0.0))
    sheet.view_label(mapper["x"] + mapper["widthMm"] / 2.0, 72.0,
                     "俯视（动模板顶面，顶针布置）", "比例 %s" % scale_label)
    pins = ctx.ejector_pins()
    if pins:
        first = pins[0]
        anchor = map_point(mapper, first["xMm"], first["yMm"])
        sheet.leader(anchor, (anchor[0] + 12.0, anchor[1] + 2.0), (anchor[0] + 26.0, anchor[1] + 6.0),
                     "顶针 Φ%s 共 %d 支" % (format_mm(first["diaMm"]), len(pins)), size=2.0)
    sheet.active_scale = scale
    sheet.dim_h(mapper["x"], mapper["x"] + mapper["widthMm"], mapper["y"] - 13.0, mapper["y"], width)
    sheet.dim_v(mapper["y"], mapper["y"] + mapper["heightMm"],
                mapper["x"] + mapper["widthMm"] + 13.0, mapper["x"] + mapper["widthMm"], length)
    if pins:
        xs = [finite(pin["xMm"]) for pin in pins]
        ys = [finite(pin["yMm"]) for pin in pins]
        span_x = max(xs) - min(xs)
        span_y = max(ys) - min(ys)
        row_y = max(ys)
        sheet.dim_h(map_point(mapper, min(xs), 0.0)[0], map_point(mapper, max(xs), 0.0)[0],
                    base_y=mapper["y"] + mapper["heightMm"] + 8.0,
                    ref_y=map_point(mapper, 0.0, row_y)[1],
                    value=span_x, text="%s（跨距）" % format_mm(span_x), size=2.2)
        column_x = max(xs)
        sheet.dim_v(map_point(mapper, 0.0, min(ys))[1], map_point(mapper, 0.0, max(ys))[1],
                    base_x=mapper["x"] + mapper["widthMm"] + 22.0,
                    ref_x=map_point(mapper, column_x, 0.0)[0],
                    value=span_y, text="%s（跨距）" % format_mm(span_y), size=2.2)
        sheet.dim_h(map_point(mapper, 0.0, 0.0)[0], map_point(mapper, max(xs), 0.0)[0],
                    base_y=map_point(mapper, 0.0, 0.0)[1] - 10.0,
                    ref_y=map_point(mapper, 0.0, 0.0)[1], value=max(xs), size=2.2)
        sheet.dim_v(map_point(mapper, 0.0, 0.0)[1], map_point(mapper, 0.0, max(ys))[1],
                    base_x=mapper["x"] - 6.0,
                    ref_x=map_point(mapper, 0.0, 0.0)[0], value=max(ys), size=2.2)
    sheet.active_scale = 1.0

    # ---- P0-C：孔表（顶针 + KO + 回针，坐标/直径/深度/公差/用途）----
    records = ctx.ejector_hole_records()
    row_limit = 16
    shown_records = records[:row_limit]
    columns = [
        {"title": "序号", "width": 9.0, "align": "middle"},
        {"title": "用途", "width": 40.0},
        {"title": "孔径 / 外径", "width": 28, "align": "end"},
        {"title": "长度", "width": 20, "align": "end"},
        {"title": "X", "width": 22, "align": "end"},
        {"title": "Y", "width": 22, "align": "end"},
        {"title": "长度含义", "width": 27, "align": "middle"},
    ]
    rows = [[str(index + 1), record["purpose"], "Φ%s" % format_mm(record["diaMm"], 3),
             format_mm(record["lengthMm"], 3), format_mm(record["xMm"], 3), format_mm(record["yMm"], 3),
             record["lengthKind"]]
            for index, record in enumerate(shown_records)]
    hole_heading = "顶出孔位与零件长度（模具中心为原点，针总长与自由长不作孔深）"
    if len(records) > row_limit:
        hole_heading += " 前 %d / %d 行，余见出图报告" % (row_limit, len(records))
    if rows:
        # 图框顶部刻线伸入 4 mm，孔表顶从 285 下移到 281.5，避免表头压刻线
        sheet.hole_table(165.0, 281.5, hole_heading, columns, rows, row_height=4.2,
                         header_height=6.0, font_size=1.8, plate_id="ejector")
    else:
        ctx.warnings.append("顶针布置图没有可用的顶出孔位数据，孔表已降级为文字说明")
        sheet.draw_notes_box(165.0, 285.0, 240.0, 20.0, "孔表 / HOLE TABLE",
                             ["加工计划缺少顶针/回针/KO 孔位置，孔表见加工计划。"], base_size=1.9)
    if len(records) < HOLE_TABLE_MINIMUMS["04-顶针布置图"]:
        ctx.warnings.append("顶针布置图孔表只有 %d 行（契约下限 %d 行），已按现有加工计划降级"
                            % (len(records), HOLE_TABLE_MINIMUMS["04-顶针布置图"]))
    summary_rows = [
        ["顶针总数", "%d 支" % len(pins)],
        ["顶针直径", "Φ%s mm" % format_mm(pins[0]["diaMm"]) if pins else "—"],
        ["KO 孔", "%d 个 Φ%s" % (len(ctx.ko_holes()),
                                 format_mm(ctx.ko_holes()[0]["diaMm"]) if ctx.ko_holes() else "—")],
        ["复位弹簧", "%d 支" % len(ctx.springs()) if ctx.springs() else "%d 支（设计值）" % int(
            finite(((ctx.design.get("ejection", {}).get("springs") or [{}])[0]).get("count"), 4))],
        ["顶出行程", "按产品高度 %s mm + 10 mm 校核" % format_mm(
            ctx.design.get("product", {}).get("heightMm"), 1)],
    ]
    sheet.draw_table(165.0, 200.0, [
        {"title": "项目", "width": 52.0},
        {"title": "数值", "width": 114.0},
    ], summary_rows, row_height=4.6, header_height=6.0, heading="顶出系统摘要", font_size=2.0)
    ejector_meta = ctx.part_meta("ejector-pin")
    return_meta = ctx.part_meta("return-pin")
    spring_meta = ctx.part_meta("spring")
    notes = [
        "顶针布置按产品投影面积与脱模力经验布点，图中坐标自模具中心 (0,0) 起算。",
        "复核产品孔位、滑块及镶件拼缝，顶针移位须重新校核薄壁和顶出受力。",
        "顶针 / 回针 / 弹簧材料与标准号按标准件目录：顶针 %s（%s），回针 %s（%s），弹簧 %s（%s）；"
        "硬度以供应商实物复检为准。" % (
            ejector_meta.get("material") or "—", ejector_meta.get("standard") or "—",
            return_meta.get("material") or "—", return_meta.get("standard") or "—",
            spring_meta.get("material") or "—", spring_meta.get("standard") or "—"),
        "KO 孔位置须与注塑机顶棍间距核对。避空孔不作导向，顶针与镶件工作段配合须另行审定。",
        "未注公差按 %s，顶针孔 Ra%s；未做模流 / 脱模力仿真，数量与直径加工前须复核。" % (
            ctx.tolerance["label"], ctx.tolerance["roughness"]),
    ]
    pending = next((s for s in ctx.plan.get("springs", []) if s.get("selectionRequired")), None)
    if pending:
        notes[2] = "复位弹簧目录外径 Φ%s 与回针冲突，模型按 Φ%s 避空。须按负载、行程与压并长度重选，禁止据此采购。" % (
            format_mm(pending["libraryOuterDiaMm"]), format_mm(pending["outerDiaMm"]))
    sheet.draw_notes_box(165.0, 163.0, 240.0, 38.5, "技术要求", notes, base_size=1.9)
    draw_layer_legend(sheet, 165.0, 122.5, 190.0)
    return sheet


def build_sheet_cooling(ctx, sheet_index):
    width, length, _height = ctx.mold_size()
    scale, scale_label = fit_scale(width, length, 108.0, 128.0)
    sheet = Sheet("05-冷却水路图", "冷却水路图", "A3",
                  "MD-%s-05" % ctx.drawing_prefix, sheet_index, ctx.sheet_total, scale_label)
    draw_furniture(ctx, sheet, "冷却水路图")
    circuits = ctx.cooling_circuits()
    positions = []
    for index, circuit in enumerate(circuits[:2]):
        plate = ctx.plate_by_role(circuit["side"])
        origin_x = 32.0 + index * 133.0
        top_mapper = make_mapper((-width / 2.0, -length / 2.0), (width / 2.0, length / 2.0),
                                 origin_x, 115.0, scale)
        positions.append((circuit, top_mapper))
        if plate is not None:
            solid = ctx.plate_solid(plate)
            if solid is not None:
                result = ctx.hlr("plate-" + plate["id"] + "-cooling-top", [solid], "top")
                counts = draw_hlr(sheet, result, top_mapper, include_hidden=False)
                sheet.stats["visibleEdges"] += counts["visible"]
                sheet.stats["hiddenEdges"] += counts["hidden"]
                sheet.stats["hlrMs"] += result.get("ms", 0.0)
        sheet.stats["views"] += 1
        dia = circuit["diaMm"]
        for x1, y1, z1, x2, y2, z2 in circuit["bores"]:
            start = (clamp(x1, -width / 2.0, width / 2.0), clamp(y1, -length / 2.0, length / 2.0))
            end = (clamp(x2, -width / 2.0, width / 2.0), clamp(y2, -length / 2.0, length / 2.0))
            p1 = map_point(top_mapper, start[0], start[1])
            p2 = map_point(top_mapper, end[0], end[1])
            half = max(0.4, dia * scale / 2.0)
            if abs(start[1] - end[1]) < 0.01 and abs(p2[0] - p1[0]) > 0.5:
                sheet.rect("COOLING", p1[0], p1[1] - half, p2[0] - p1[0], half * 2.0)
                sheet.line("CENTER", p1[0], p1[1], p2[0], p2[1])
            elif abs(start[0] - end[0]) < 0.01 and abs(p2[1] - p1[1]) > 0.5:
                sheet.rect("COOLING", p1[0] - half, p1[1], half * 2.0, p2[1] - p1[1])
                sheet.line("CENTER", p1[0], p1[1], p2[0], p2[1])
            else:
                sheet.line("COOLING", p1[0], p1[1], p2[0], p2[1])
        for role, label in (("inlet", "进水"), ("outlet", "出水")):
            point_data = circuit.get(role) or {}
            if not point_data:
                continue
            point = map_point(top_mapper, clamp(finite(point_data.get("xMm")), -width / 2.0, width / 2.0),
                              clamp(finite(point_data.get("yMm")), -length / 2.0, length / 2.0))
            # 方向信息统一写进注记，图上只保留进出水口圆点，避免拥挤区引线压线
            sheet.circle("COOLING", point[0], point[1], 1.8)
        sheet.view_label(top_mapper["x"] + top_mapper["widthMm"] / 2.0, 92.0,
                         "俯视（%s板）" % ("定模" if circuit["side"] == "cavity" else "动模"),
                         "比例 %s · Φ%s 水路" % (scale_label, format_mm(dia)))
        sheet.line("CENTER", *map_point(top_mapper, -width / 2.0 - 8.0, 0.0),
                   *map_point(top_mapper, width / 2.0 + 8.0, 0.0))

    sheet.active_scale = scale
    for index, (circuit, mapper) in enumerate(positions):
        sheet.dim_h(mapper["x"], mapper["x"] + mapper["widthMm"],
                    mapper["y"] - 13.0, mapper["y"], width)
        # 第二个回路的竖向尺寸会落到右栏表格上，只给首个回路标注竖向总长
        if index == 0:
            sheet.dim_v(mapper["y"], mapper["y"] + mapper["heightMm"],
                        mapper["x"] + mapper["widthMm"] + 10.0, mapper["x"] + mapper["widthMm"], length)
    if positions:
        first_circuit, first_mapper = positions[0]
        values = sorted({round_to(finite(y1), 2) for x1, y1, z1, x2, y2, z2 in first_circuit["bores"]})
        if len(values) >= 2:
            pitch = values[1] - values[0]
            y1 = map_point(first_mapper, 0.0, values[0])[1]
            y2 = map_point(first_mapper, 0.0, values[1])[1]
            sheet.dim_v(y1, y2, base_x=first_mapper["x"] + 10.0, ref_x=first_mapper["x"] + 6.0,
                        value=pitch, text="%s（孔距）" % format_mm(pitch), size=2.1)
        dia = finite(first_circuit["diaMm"], 8.0)
        bore_anchor = None
        for x1, y1, z1, x2, y2, z2 in first_circuit["bores"]:
            if abs(y1 - y2) < 0.01:
                bore_anchor = map_point(first_mapper, finite(x1) + 20.0, finite(y1))
                break
        if bore_anchor:
            sheet.leader(bore_anchor, (bore_anchor[0] + 8.0, bore_anchor[1] - 8.0),
                         (bore_anchor[0] + 12.0, bore_anchor[1] - 10.0),
                         "实钻 Φ%s 直孔" % format_mm(dia), size=2.0)
    sheet.active_scale = 1.0

    # ---- P0-C：水路钻孔表（坐标/孔径/长度/公差/用途）----
    bore_records = ctx.cooling_bore_records()
    row_limit = 18
    bore_columns = [{"title": title, "width": width, "align": align} for title, width, align in (
        ("序号", 9, "middle"), ("回路", 15, "middle"), ("孔径", 13, "end"), ("X", 18, "end"),
        ("Y", 18, "end"), ("Z", 18, "end"), ("方向", 14, "middle"), ("段长", 20, "end"))]
    bore_rows = [[str(index + 1), record["circuit"], "Φ%s" % format_mm(record["diaMm"], 3),
                  format_mm(record["xMm"], 3), format_mm(record["yMm"], 3), format_mm(record["zMm"], 3),
                  record["direction"], format_mm(record["depthMm"], 3)]
                 for index, record in enumerate(bore_records[:row_limit])]
    bore_heading = "水路钻孔表（起点自模具中心，Z=0 为分型面）"
    if len(bore_records) > row_limit:
        bore_heading += " 前 %d / %d 段，余见出图报告" % (row_limit, len(bore_records))
    if bore_rows:
        sheet.hole_table(280, 281.5, bore_heading, bore_columns, bore_rows, row_height=4.0,
                         header_height=5.5, font_size=1.8, plate_id="cooling")
    else:
        ctx.warnings.append("冷却水路图没有可用的钻孔数据，孔表已降级为文字说明")
        sheet.draw_notes_box(270.0, 285.0, 132.0, 20.0, "水路钻孔表",
                             ["加工计划缺少冷却钻孔数据，孔表见加工计划。"], base_size=1.9)
    if len(bore_records) < HOLE_TABLE_MINIMUMS["05-冷却水路图"]:
        ctx.warnings.append("冷却水路图孔表只有 %d 行（契约下限 %d 行），已按现有加工计划降级"
                            % (len(bore_records), HOLE_TABLE_MINIMUMS["05-冷却水路图"]))
    fitting_rows = []
    for fitting in ctx.water_fittings()[:4]:
        fitting_rows.append([fitting["id"], fitting["spec"],
                             "X%s / Y%s" % (format_mm(fitting["xMm"]), format_mm(fitting["yMm"]))])
    if fitting_rows:
        sheet.draw_table(280, 197, [
            {"title": "水嘴编号", "width": 40},
            {"title": "规格", "width": 31},
            {"title": "位置（mm）", "width": 54},
        ], fitting_rows, row_height=4.6, header_height=5.5, heading="水路件位置（水嘴 / 堵头）", font_size=1.8)
    notes = [
        "水路 Φ%s mm，距型面约 %s mm，孔距 %s mm。按批准规程逐回路试压并记录。" % (
            format_mm(circuits[0]["diaMm"]) if circuits else "8",
            format_mm(finite(ctx.design.get("cooling", {}).get("distanceToSurfaceMm"), 14.4)),
            format_mm(finite(ctx.design.get("cooling", {}).get("pitchMm"), 24))),
        "水嘴 %d 件、堵头 %d 件：进水端装水嘴，非入水端用堵头封堵，锥管螺纹按供应商标准（参考）。" % (
            len([item for item in ctx.design.get("cooling", {}).get("fittings") or []
                 if str(item.get("category")) == "water-fitting"]),
            len([item for item in ctx.design.get("cooling", {}).get("fittings") or []
                 if str(item.get("category")) == "water-plug"])),
        "进出水方向：进水 %s，出水 %s。" % (
            " / ".join(sorted({str((item.get("inlet") or {}).get("face"))
                               for item in circuits if (item.get("inlet") or {}).get("face")})) or "—",
            " / ".join(sorted({str((item.get("outlet") or {}).get("face"))
                               for item in circuits if (item.get("outlet") or {}).get("face")})) or "—"),
        "钻孔去毛刺，水路内壁不得残留铁屑；O 形密封圈按 GB/T 3452.1。",
        "未做冷却仿真，距型面/孔距与流量需按模流结果复核。",
    ]
    notes.append("表中段长取模型中心线长度，含布尔延伸。实际钻深、交叉孔及封堵位置须按板边复核。")
    sheet.draw_notes_box(270, 164, 135, 35, "水路 / 接头注记", notes, base_size=1.8)
    try:
        draw_water_fitting_detail(ctx, sheet, 270.0, 76.0, 140.0, 44.0)
    except Exception as exc:
        ctx.warnings.append("冷却水路图局部放大 V 生成失败：" + str(exc)[:160])
    # ---- P1：隔水片/喷泉管与集水块视图；图线说明移到图幅上方空带 ----
    draw_cooling_mechanism_views(ctx, sheet)
    draw_layer_legend(sheet, 32.0, 287.0, 180.0)
    return sheet


def check_svg_text(path):
    """
    校验 SVG 可解析、无脚本、无外链
    """
    try:
        with open(path, "r", encoding="utf-8") as handle:
            text = handle.read()
    except Exception as exc:
        return {"ok": False, "error": "SVG 读取失败：" + str(exc)[:120]}
    lowered = text.lower()
    has_script = "<script" in lowered or "onload=" in lowered or "javascript:" in lowered
    external = "<?xml-stylesheet" in lowered or "<image" in lowered or "xlink:href" in lowered
    result = {
        "ok": text.lstrip().startswith("<?xml") and "<svg" in lowered and "</svg>" in lowered,
        "hasScript": has_script,
        "hasExternalRef": external,
        "bytes": len(text.encode("utf-8")),
    }
    if has_script or external:
        result["ok"] = False
    return result


def check_pdf_page(path, expected_width_mm, expected_height_mm):
    """
    用 PyMuPDF 检查 PDF 页幅（毫米）
    """
    try:
        import fitz
    except ImportError:
        return {"checked": False, "reason": "没有 PyMuPDF，未校验 PDF 页幅"}
    try:
        document = fitz.open(path)
    except Exception as exc:
        return {"checked": False, "reason": "PDF 打开失败：" + str(exc)[:120]}
    try:
        if document.page_count < 1:
            return {"checked": False, "reason": "PDF 没有页面"}
        rect = document[0].rect
        width_mm = round_to(rect.width / 72.0 * 25.4, 1)
        height_mm = round_to(rect.height / 72.0 * 25.4, 1)
        return {
            "checked": True,
            "pageCount": document.page_count,
            "widthMm": width_mm,
            "heightMm": height_mm,
            "ok": abs(width_mm - expected_width_mm) <= 2.0 and abs(height_mm - expected_height_mm) <= 2.0,
        }
    finally:
        try:
            document.close()
        except Exception:
            pass


def check_png(path):
    try:
        stat = os.stat(path)
    except Exception:
        return {"ok": False, "bytes": 0}
    return {"ok": stat.st_size > 1024, "bytes": stat.st_size}


def render_dpi_of(sheet):
    return 150 if sheet.sheet_size == "A3" else 110


def write_sheet_outputs(ctx, sheet, formats):
    """
    落盘 DXF / SVG / PDF / PNG 并做回读自检
    """
    # P2 标注求解：移动尺寸文字/视图标题/引线标签/BOM 气泡，再汇总排版告警
    annotation_state = sheet.resolve_annotations()
    sheet.layout_stats["annotationsMoved"] = int(annotation_state.get("moved", 0))
    sheet.layout_stats["annotationUnresolved"] = len(annotation_state.get("unresolved") or [])
    for reason in annotation_state.get("unresolved") or []:
        message = "图纸 " + sheet.id + " 标注求解未收敛：" + str(reason)
        if message not in ctx.warnings:
            ctx.warnings.append(message)
    # P1 排版验收：先汇总保留区与容器告警，再落盘
    layout_state = sheet.finalize_layout()
    layout_state["annotations"] = annotation_state
    for warning in layout_state["warnings"]:
        message = "图纸 " + sheet.id + " 排版：" + warning
        if message not in ctx.warnings:
            ctx.warnings.append(message)
    dxf_path = os.path.join(ctx.out_dir, sheet.id + ".dxf")
    svg_path = os.path.join(ctx.out_dir, sheet.id + ".svg")
    pdf_path = os.path.join(ctx.out_dir, sheet.id + ".pdf")
    png_path = os.path.join(ctx.out_dir, sheet.id + ".png")
    timings = {"dxfMs": 0.0, "svgMs": 0.0, "renderMs": 0.0}

    started = time.time()
    try:
        document, failed_dims, failed_leaders = build_dxf(sheet)
    except DependencyError:
        raise
    except Exception as exc:
        raise DrawingsError("二维图纸生成失败")
    if failed_dims:
        ctx.warnings.append("图纸 " + sheet.id + " 有 %d 个标注实体渲染失败，已保留引线文本" % failed_dims)
    if failed_leaders:
        ctx.warnings.append("图纸 " + sheet.id + " 有 %d 条引线标注写入失败，矢量预览仍保留" % failed_leaders)
    try:
        document.saveas(dxf_path)
        make_dxf_deterministic(dxf_path)
    except Exception as exc:
        raise DrawingsError("二维图纸写入失败")
    timings["dxfMs"] = (time.time() - started) * 1000.0

    started = time.time()
    try:
        write_svg(sheet, svg_path)
    except Exception as exc:
        ctx.warnings.append("图纸 " + sheet.id + " 的矢量预览生成失败")
    timings["svgMs"] = (time.time() - started) * 1000.0

    pdf_result = None
    png_result = None
    if "pdf" in formats or "png" in formats:
        started = time.time()
        try:
            font_warning = render_sheet_pdf_png(document, sheet, pdf_path, png_path, render_dpi_of(sheet))
            if font_warning and font_warning not in ctx.warnings:
                ctx.warnings.append(font_warning)
        except Exception as exc:
            ctx.warnings.append("图纸 " + sheet.id + " 的打印版与图片生成失败")
            try:
                import matplotlib.pyplot as plt
                plt.close("all")
            except Exception:
                pass
        timings["renderMs"] = (time.time() - started) * 1000.0
        if os.path.isfile(pdf_path) and os.path.getsize(pdf_path) > 400:
            pdf_result = check_pdf_page(pdf_path, sheet.width_mm, sheet.height_mm)
            if pdf_result.get("checked") and not pdf_result.get("ok"):
                ctx.warnings.append("图纸 " + sheet.id + " 的打印版页幅与 %s 不符" % sheet.sheet_size)
        elif "pdf" in formats:
            ctx.warnings.append("图纸 " + sheet.id + " 没有生成有效打印版")
        if os.path.isfile(png_path):
            png_result = check_png(png_path)
            if not png_result.get("ok"):
                ctx.warnings.append("图纸 " + sheet.id + " 的图片文件过小")
        elif "png" in formats:
            ctx.warnings.append("图纸 " + sheet.id + " 没有生成有效图片")

    stats = read_dxf_stats(dxf_path, sheet.dimensions)
    dim_count = stats["dimCount"]
    if dim_count < 4:
        ctx.warnings.append("图纸 " + sheet.id + " 的尺寸标注只有 %d 处（要求 ≥ 4）" % dim_count)
    missing_layers = [name for name in ("FRAME", "TITLE", "DIM") if name not in stats.get("layerNames", [])]
    if missing_layers:
        ctx.warnings.append("图纸 " + sheet.id + " 缺少图层：" + "/".join(missing_layers))
    if stats.get("insUnits") != 4:
        ctx.warnings.append("图纸 " + sheet.id + " 的图纸单位不是毫米")
    svg_result = check_svg_text(svg_path) if os.path.isfile(svg_path) else {"ok": False}
    if not svg_result.get("ok"):
        ctx.warnings.append("图纸 " + sheet.id + " 的矢量预览校验未通过")
    if svg_result.get("hasScript"):
        ctx.warnings.append("图纸 " + sheet.id + " 的矢量预览含有可执行内容，已标记为不合规")

    entry = {
        "id": sheet.id,
        "fileBase": sheet.id,
        "title": sheet.title,
        "sheetSize": sheet.sheet_size,
        "widthMm": round_to(sheet.width_mm, 1),
        "heightMm": round_to(sheet.height_mm, 1),
        "dxf": os.path.abspath(dxf_path),
        "svg": os.path.abspath(svg_path) if os.path.isfile(svg_path) else None,
        "pdf": os.path.abspath(pdf_path) if os.path.isfile(pdf_path) else None,
        "png": os.path.abspath(png_path) if os.path.isfile(png_path) else None,
        "viewCount": int(sheet.stats["views"]),
        "dimCount": int(dim_count),
        "verifiedDimensions": stats["verifiedDimensions"],
        "maxDimensionErrorMm": stats["maxDimensionErrorMm"],
        "entityCount": int(stats.get("entityCount", len(sheet.entities))),
        "balloonCount": len(sheet.balloons),
        "holeTableRows": sum(int(table.get("rows", 0)) for table in sheet.hole_tables),
        "detailViewCount": len(sheet.detail_views),
        "leaderCount": int(stats.get("leaderCount", 0)),
        "mtextCount": int(stats.get("mtextCount", 0)),
    }
    detail = {
        "id": sheet.id,
        "title": sheet.title,
        "sheetSize": sheet.sheet_size,
        "scaleLabel": sheet.scale_label,
        "drawingNo": sheet.drawing_no,
        "widthMm": entry["widthMm"],
        "heightMm": entry["heightMm"],
        "viewCount": entry["viewCount"],
        "dimCount": entry["dimCount"],
        "entityCount": entry["entityCount"],
        "layerNames": stats.get("layerNames", []),
        "entityTypes": stats.get("counts", {}),
        "balloonCount": len(sheet.balloons),
        "balloons": list(sheet.balloons),
        "leaderCount": int(stats.get("leaderCount", 0)),
        "mtextCount": int(stats.get("mtextCount", 0)),
        "textCount": int(stats.get("textCount", 0)),
        "circleCount": int(stats.get("circleCount", 0)),
        "annotationCount": len(sheet.annotations),
        "annotations": list(sheet.annotations)[:24],
        "holeTables": list(sheet.hole_tables),
        "holeTableRows": sum(int(table.get("rows", 0)) for table in sheet.hole_tables),
        "detailViews": list(sheet.detail_views),
        "detailViewCount": len(sheet.detail_views),
        "hatchSegments": int(sheet.stats["hatchSegments"]),
        "hlrVisibleEdges": int(sheet.stats["visibleEdges"]),
        "hlrHiddenEdges": int(sheet.stats["hiddenEdges"]),
        "hlrMs": round_to(sheet.stats["hlrMs"], 1),
        "auditErrors": stats.get("auditErrors", 0),
        "layout": layout_state,
        "insUnits": stats.get("insUnits", 0),
        "dxfBytes": os.path.getsize(dxf_path) if os.path.isfile(dxf_path) else 0,
        "svgBytes": svg_result.get("bytes", 0),
        "svgNoScript": bool(svg_result.get("ok")) and not svg_result.get("hasScript"),
        "pdf": pdf_result,
        "png": png_result,
        "timings": {key: round_to(value, 1) for key, value in timings.items()},
    }
    return entry, detail, timings


def build_mechanism_report(ctx):
    """
    图纸机构统计：滑块/斜顶/热流道/冷却机构数量、视图与行程标注是否出图

    缺机构时对应视图不算缺失；有机构但视图未出图时写 warning，供验收与审图定位
    """
    totals = ctx.mechanism_totals()
    views = dict(ctx.mechanism_views)
    # 有机构数据才要求对应视图；没有数据时图框内已有降级注记，不额外记 warning
    has_cooling_baffle = (totals["baffles"] + totals["bubblers"]) > 0
    has_junction = totals["junctionBlocks"] > 0
    checks = {
        "sliderViewOk": totals["sliderCount"] == 0 or bool(views.get("slider")),
        "lifterViewOk": totals["lifterCount"] == 0 or bool(views.get("lifter")),
        "hotRunnerViewOk": not totals["hotRunner"] or bool(views.get("hotRunner")),
        "coolingBaffleViewOk": (not has_cooling_baffle) or bool(views.get("baffle")),
        "junctionBlockViewOk": (not has_junction) or bool(views.get("junctionBlock")),
        "sliderStrokeAnnotated": bool(views.get("sliderStrokeAnnotated")),
        "lifterStrokeAnnotated": bool(views.get("lifterStrokeAnnotated")),
    }
    checks["mechanismViewsOk"] = all([
        checks["sliderViewOk"], checks["lifterViewOk"], checks["hotRunnerViewOk"],
        checks["coolingBaffleViewOk"], checks["junctionBlockViewOk"],
    ])
    if totals["sliderCount"] > 0 and not views.get("slider"):
        ctx.warnings.append("A1 有 %d 组滑块但未绘制机构剖视 I" % totals["sliderCount"])
    if totals["lifterCount"] > 0 and not views.get("lifter"):
        ctx.warnings.append("A1 有 %d 组斜顶但未绘制机构剖视 II" % totals["lifterCount"])
    if totals["hotRunner"] and not views.get("hotRunner"):
        ctx.warnings.append("方案为热流道但未绘制分流板/喷嘴剖视")
    if has_cooling_baffle and not views.get("baffle"):
        ctx.warnings.append("A3 有隔水片/喷泉管数据但未绘制对应视图")
    if has_junction and not views.get("junctionBlock"):
        ctx.warnings.append("A3 有集水块数据但未绘制集水块/水排视图")
    return {
        "totals": {
            "sliderCount": totals["sliderCount"],
            "lifterCount": totals["lifterCount"],
            "anglePins": totals["anglePins"],
            "hotRunner": totals["hotRunner"],
            "hotRunnerNozzles": totals["hotRunnerNozzles"],
            "valvePins": totals["valvePins"],
            "thermocouples": totals["thermocouples"],
            "circuits": totals["circuits"],
            "baffles": totals["baffles"],
            "bubblers": totals["bubblers"],
            "junctionBlocks": totals["junctionBlocks"],
            "minClearanceMm": totals["minClearanceMm"],
            "sliderStrokes": totals["sliderStrokes"],
            "lifterStrokes": totals["lifterStrokes"],
        },
        "views": views,
        "checks": checks,
    }


def build_report(ctx, entries, details, timings, started_at):
    total_dims = sum(entry["dimCount"] for entry in entries)
    total_entities = sum(entry["entityCount"] for entry in entries)
    layers_ok = all("FRAME" in detail["layerNames"] and "TITLE" in detail["layerNames"]
                    and "DIM" in detail["layerNames"] for detail in details)
    pdf_ok = all((detail["pdf"] or {}).get("ok") for detail in details if detail["pdf"])
    svg_ok = all(detail["svgNoScript"] for detail in details)
    audit_ok = all(int(detail.get("auditErrors", 0)) == 0 for detail in details)
    # P1 排版统计：告警是显式记录（裁切/超行/保留区重叠），不是静默溢出
    layout_warnings = sum(len((detail.get("layout") or {}).get("warnings") or []) for detail in details)
    layout_clipped = sum(int(((detail.get("layout") or {}).get("stats") or {}).get("clipped", 0))
                         for detail in details)
    layout_reserved_overlaps = sum(int(((detail.get("layout") or {}).get("stats") or {}).get("reservedOverlaps", 0))
                                   for detail in details)
    layout_ok = all(isinstance((detail.get("layout") or {}).get("warnings"), list) for detail in details)
    total_balloons = sum(int(detail.get("balloonCount", 0)) for detail in details)
    total_hole_rows = sum(int(detail.get("holeTableRows", 0)) for detail in details)
    total_leaders = sum(int(detail.get("leaderCount", 0)) for detail in details)
    total_mtexts = sum(int(detail.get("mtextCount", 0)) for detail in details)
    total_details = sum(int(detail.get("detailViewCount", 0)) for detail in details)
    sheets_by_id = {detail["id"]: detail for detail in details}
    assembly_detail = sheets_by_id.get("01-模具总装图") or {}
    cavity_detail = sheets_by_id.get("02-型腔镶件图") or {}
    core_detail = sheets_by_id.get("03-型芯镶件图") or {}
    ejector_detail = sheets_by_id.get("04-顶针布置图") or {}
    cooling_detail = sheets_by_id.get("05-冷却水路图") or {}

    def hole_rows_of(detail):
        return int(detail.get("holeTableRows", 0))

    def table_ok(detail, minimum):
        return hole_rows_of(detail) >= minimum

    balloons_ok = int(assembly_detail.get("balloonCount", 0)) >= 8
    hole_tables_ok = (table_ok(cavity_detail, HOLE_TABLE_MINIMUMS["02-型腔镶件图"])
                      and table_ok(core_detail, HOLE_TABLE_MINIMUMS["03-型芯镶件图"])
                      and table_ok(ejector_detail, HOLE_TABLE_MINIMUMS["04-顶针布置图"])
                      and table_ok(cooling_detail, HOLE_TABLE_MINIMUMS["05-冷却水路图"]))
    # A1 至少两个局部放大/剖视（导柱导套配合、浇口套/定位圈），A2 各一个，A3 至少一个
    assembly_details = int(assembly_detail.get("detailViewCount", 0))
    a3_detail_count = int(ejector_detail.get("detailViewCount", 0)) + int(cooling_detail.get("detailViewCount", 0))
    detail_views_ok = assembly_details >= 2 and int(cavity_detail.get("detailViewCount", 0)) >= 1 \
        and int(core_detail.get("detailViewCount", 0)) >= 1 and a3_detail_count >= 1
    leaders_ok = total_leaders >= 20
    mtexts_ok = total_mtexts >= 30
    if not balloons_ok:
        ctx.warnings.append("A1 BOM 气泡不足 8 个（实际 %d 个），明细表与视图标注可能不完整"
                            % int(assembly_detail.get("balloonCount", 0)))
    if not hole_tables_ok:
        ctx.warnings.append("孔表行数不足契约下限（A2 ≥10、A3 ≥8），已按现有加工计划降级出表")
    if not detail_views_ok:
        ctx.warnings.append("局部放大视图不足（A1 ≥2、A2 各 ≥1、A3 ≥1），部分视图已降级为文字注记")
    if not leaders_ok:
        ctx.warnings.append("引线标注只有 %d 条（目标 ≥20）" % total_leaders)
    if not mtexts_ok:
        ctx.warnings.append("文字注记只有 %d 条（目标 ≥30）" % total_mtexts)
    if not audit_ok:
        ctx.warnings.append("有图纸未通过出图校验，需检查图元引用")
    return {
        "schema": SCHEMA_REPORT,
        "detail": "machining",
        "coordinate": ctx.plan.get("coordinate") or {
            "origin": "mold-center-parting-plane", "zUp": True, "units": "mm",
        },
        "sources": {
            "design": bool(ctx.design),
            "machiningPlan": ctx.plan_path,
            "partsDir": ctx.parts_dir or None,
            "assemblyStep": ctx.assembly_step_path or None,
            "productStep": ctx.product_step_path or None,
            "partsInManifest": len(ctx.manifest),
            "partsUsed": sorted(set(ctx.parts_used)),
            "syntheticPlates": ctx.synthetic_plates,
            "syntheticInserts": ctx.synthetic_inserts,
            "standardParts": len(ctx.standard_parts()),
            "hlrEngine": "OCP HLRBRep（可见线 VCompound + 轮廓线 OutLineVCompound）",
        },
        "sheets": details,
        "coordinateTables": {
            "unit": "mm", "origin": "模具中心，分型面 Z=0",
            "ejector": ctx.ejector_hole_records(), "cooling": ctx.cooling_bore_records(),
            "waterFittings": ctx.water_fittings(),
            "plates": {plate["id"]: ctx.plate_hole_records(plate["id"]) for plate in ctx.plate_stack()},
        },
        "totals": {
            "sheets": len(entries),
            "dimensionEntities": total_dims,
            "entities": total_entities,
            "balloons": total_balloons,
            "holeTableRows": total_hole_rows,
            "leaderEntities": total_leaders,
            "mtextEntities": total_mtexts,
            "detailViews": total_details,
            "dxfBytes": sum(detail["dxfBytes"] for detail in details),
            "svgBytes": sum(detail["svgBytes"] for detail in details),
            "pdfBytes": sum(os.path.getsize(entry["pdf"]) for entry in entries
                            if entry.get("pdf") and os.path.isfile(entry["pdf"])),
            "pngBytes": sum(os.path.getsize(entry["png"]) for entry in entries
                            if entry.get("png") and os.path.isfile(entry["png"])),
        },
        "checks": {
            "dimPerSheetMin": 4,
            "dimTotalMin": 20,
            "dimTotal": total_dims,
            "dimOk": total_dims >= 20,
            "layersOk": layers_ok,
            "svgNoScript": svg_ok,
            "pdfPageSizeOk": pdf_ok,
            "auditOk": audit_ok,
            "layoutOk": layout_ok,
            "layoutWarnings": layout_warnings,
            "layoutClipped": layout_clipped,
            "layoutReservedOverlaps": layout_reserved_overlaps,
            "svgNoScriptNote": "SVG 为自绘矢量，无 script、无外链、无 foreignObject",
            "balloonMin": 8,
            "balloonTotal": int(assembly_detail.get("balloonCount", 0)),
            "balloonsOk": balloons_ok,
            "holeTableMinimums": dict(HOLE_TABLE_MINIMUMS),
            "holeTableRows": {
                "assembly": int(assembly_detail.get("holeTableRows", 0)),
                "cavity": hole_rows_of(cavity_detail),
                "core": hole_rows_of(core_detail),
                "ejector": hole_rows_of(ejector_detail),
                "cooling": hole_rows_of(cooling_detail),
            },
            "holeTablesOk": hole_tables_ok,
            "detailViews": {
                "assembly": assembly_details,
                "cavity": int(cavity_detail.get("detailViewCount", 0)),
                "core": int(core_detail.get("detailViewCount", 0)),
                "a3": a3_detail_count,
            },
            "detailViewsOk": detail_views_ok,
            "leaderMin": 20,
            "leaderEntities": total_leaders,
            "leadersOk": leaders_ok,
            "mtextMin": 30,
            "mtextEntities": total_mtexts,
            "mtextsOk": mtexts_ok,
            "revisionTitleBlock": ["材料", "重量", "硬度", "比例", "修订"],
        },
        "materials": {
            "mold": ctx.material,
            "cavityInsert": ctx.insert_material_label("cavity"),
            "coreInsert": ctx.insert_material_label("core"),
            "hardness": {
                "cavity": ctx.insert_hardness_label("cavity"),
                "core": ctx.insert_hardness_label("core"),
            },
        },
        "precision": {"id": ctx.precision, "label": ctx.tolerance["label"],
                      "bands": ctx.tolerance},
        "timings": {
            "loadMs": round_to(timings.get("loadMs", 0.0), 1),
            "buildMs": round_to(timings.get("buildMs", 0.0), 1),
            "writeMs": round_to(timings.get("writeMs", 0.0), 1),
            "totalMs": round_to((time.time() - started_at) * 1000.0, 1),
        },
        "mechanism": build_mechanism_report(ctx),
        "warnings": list(ctx.warnings),
        "boundaries": list(BOUNDARIES),
    }


def run_drawings(request):
    """
    生成加工图并逐张回读
    """
    started_at = time.time()
    ensure_ocp()
    ctx = DrawingsContext(request)
    load_ms = (time.time() - started_at) * 1000.0
    formats = request.get("formats") if isinstance(request.get("formats"), list) else []
    formats = [str(item).lower() for item in formats] or ["dxf", "svg", "pdf", "png"]
    builders = [
        ("01-模具总装图", lambda: build_sheet_assembly(ctx, 1)),
        ("02-型腔镶件图", lambda: build_sheet_insert(ctx, "cavity", 2)),
        ("03-型芯镶件图", lambda: build_sheet_insert(ctx, "core", 3)),
        ("04-顶针布置图", lambda: build_sheet_ejector(ctx, 4)),
        ("05-冷却水路图", lambda: build_sheet_cooling(ctx, 5)),
    ]
    if request.get("precisionSheets") is True:
        from mold_precision_drawings import precision_builders
        builders.extend(precision_builders(ctx, sys.modules[__name__]))
    build_started = time.time()
    sheets = []
    for sheet_id, builder in builders:
        if ctx.budget_left() < 8.0:
            ctx.warnings.append("二维图纸时间预算不足，跳过剩余图幅：" + sheet_id)
            break
        try:
            sheets.append(builder())
        except DrawingsError as exc:
            ctx.warnings.append("图纸 " + sheet_id + " 生成失败")
        except Exception as exc:
            ctx.warnings.append("图纸 " + sheet_id + " 生成异常")
    build_ms = (time.time() - build_started) * 1000.0
    if not sheets:
        raise DrawingsError("加工图全部生成失败，请检查设计方案、加工计划与逐件模型")

    write_started = time.time()
    entries = []
    details = []
    timings = {"loadMs": load_ms, "buildMs": build_ms, "writeMs": 0.0}
    for sheet in sheets:
        try:
            entry, detail, sheet_timings = write_sheet_outputs(ctx, sheet, formats)
        except DependencyError:
            raise
        except Exception as exc:
            ctx.warnings.append("图纸 " + sheet.id + " 保存失败")
            continue
        entries.append(entry)
        details.append(detail)
    timings["writeMs"] = (time.time() - write_started) * 1000.0
    if not entries:
        raise DrawingsError("加工图全部保存失败，请检查输出目录权限")

    if ctx.synthetic_plates:
        ctx.warnings.append("有 %d 块模板没有匹配到逐件模型，轮廓按设计尺寸合成（孔与镶件框不可见）"
                            % ctx.synthetic_plates)
    if ctx.synthetic_inserts:
        ctx.warnings.append("有 %d 件镶件没有匹配到逐件模型，剖面按毛坯长方体合成" % ctx.synthetic_inserts)
    report = build_report(ctx, entries, details, timings, started_at)
    if len(entries) < len(builders):
        missing = [name for name, _ in builders if name not in {entry["id"] for entry in entries}]
        raise DrawingsError("加工图不完整，缺少 " + "、".join(missing) + "；请检查设计方案、加工计划与逐件模型")
    return {
        "ok": True,
        "sheets": entries,
        "report": report,
        "warnings": list(ctx.warnings),
        "error": None,
    }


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
        print("用法：mold_drawings_l3.py --input request.json --output result.json", file=sys.stderr)
        return EXIT_ERROR
    try:
        request = read_json(input_path)
    except Exception as exc:
        notify("请求文件读取失败：" + str(exc))
        return EXIT_ERROR
    code = EXIT_ERROR
    try:
        result = run_drawings(request)
        code = EXIT_OK
    except DependencyError as exc:
        result = {"ok": False, "sheets": [], "report": None, "warnings": [], "error": str(exc)}
        code = EXIT_DEPENDENCY
    except DrawingsError as exc:
        result = {"ok": False, "sheets": [], "report": None, "warnings": [], "error": str(exc)}
        code = EXIT_ERROR
    except Exception as exc:
        result = {
            "ok": False,
            "sheets": [],
            "report": None,
            "warnings": [],
            "error": "加工图生成失败：" + str(exc)[:400],
            "trace": traceback.format_exc(limit=5),
        }
        code = EXIT_ERROR
    try:
        write_json(output_path, result)
    except Exception as exc:
        notify("结果文件写入失败：" + str(exc))
        return EXIT_ERROR
    notify("加工图：" + ("成功 %d 张" % len(result.get("sheets") or []) if result.get("ok")
                        else str(result.get("error"))))
    return code


if __name__ == "__main__":
    sys.exit(main())
