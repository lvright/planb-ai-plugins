"""
五金模具 4 张加工图（HLR 真实投影 + DXF DIMENSION 实体）

读取 design、machining-plan.json、逐件 STEP 与装配 STEP，用 OCC HLRBRep 做真实投影后生成：
01 模具总装图（A1）、02 排样图（A3）、03 凸模固定板 / 凹模板（A2）、04 零件明细与技术要求（A2）
每张图同时输出 R2010 DXF（含真实 DIMENSION 实体与工程图层）、无脚本 SVG、PDF 与 PNG；
单图 DIMENSION 目标 ≥4、全模 ≥20；产物回读自检，失败写 warnings 不静默

协议
    python3 hmold_drawings.py --input request.json --output result.json
    request:  { name, design, analysis, options, machiningPlanPath, partsDir, assemblyStepPath,
                workspacePath, outDir, formats, timeoutMs }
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

try:
    from OCP.BRep import BRep_Builder
    from OCP.BRepAdaptor import BRepAdaptor_Curve, BRepAdaptor_Surface
    from OCP.BRepGProp import BRepGProp
    from OCP.BRepPrimAPI import BRepPrimAPI_MakeBox, BRepPrimAPI_MakeCylinder
    from OCP.GCPnts import GCPnts_QuasiUniformDeflection
    from OCP.GeomAbs import GeomAbs_Circle, GeomAbs_Line
    from OCP.GProp import GProp_GProps
    from OCP.HLRAlgo import HLRAlgo_Projector
    from OCP.HLRBRep import HLRBRep_Algo, HLRBRep_HLRToShape
    from OCP.STEPControl import STEPControl_Reader
    from OCP.TopAbs import TopAbs_EDGE
    from OCP.TopExp import TopExp_Explorer
    from OCP.TopoDS import TopoDS, TopoDS_Compound
    from OCP.gp import gp_Ax2, gp_Dir, gp_Pnt

    OCP_ERROR = None
except ImportError as exc:
    OCP_ERROR = str(exc)

SCHEMA_REPORT = "planb-hardware-mold/drawings-report/v1"
EXIT_OK = 0
EXIT_ERROR = 1
EXIT_DEPENDENCY = 2

# 共享排版内核在 planb-cadquery 插件；与五金其他 Python 模块复用同一套插件目录约定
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
    from layout import notes_box_layout, table_layout, title_block_layout
    from layout.template import zone_count, zone_layout
    from layout.annotation import (place_dimension_text, place_free_label,
                                   place_leader_label, place_view_label,
                                   rect_contains, segment_hits_box)
    from layout.containers import Rect as LayoutRect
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
    place_dimension_text = None
    place_free_label = None
    rect_contains = None
    segment_hits_box = None
    place_leader_label = None
    place_view_label = None
    LayoutRect = None
    default_metrics = None
    Occupancy = None
    frame_of = None
    ReservedAreas = None
    LayoutTextBox = None
    LAYOUT_ERROR = str(layout_import_error)

PAGE_SIZES = {
    "A0": (1189.0, 841.0),
    "A1": (841.0, 594.0),
    "A2": (594.0, 420.0),
    "A3": (420.0, 297.0),
}
SHEET_DEFS = [
    {"id": "01-die-assembly", "title": "模具总装图", "sheetSize": "A1"},
    {"id": "02-strip-layout", "title": "排样图", "sheetSize": "A3"},
    {"id": "03-punch-die-plate", "title": "凸模固定板 / 凹模板", "sheetSize": "A2"},
    {"id": "04-parts-detail", "title": "零件明细与技术要求", "sheetSize": "A2"},
]
LAYER_ORDER = ["FRAME", "TITLE", "OUTLINE", "HIDDEN", "CENTER", "DIM", "TEXT", "HATCH", "BOM", "PUNCH", "STRIP"]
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
    "PUNCH": {"aci": 5, "svg": "#0f6fc5", "width": 0.3, "linetype": "CONTINUOUS"},
    "STRIP": {"aci": 2, "svg": "#15803d", "width": 0.3, "linetype": "CONTINUOUS"},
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
        "hole": "H7（+0.015/0）",
        "fit": "H7/h6",
        "flatness": "0.05",
        "parallelism": "0.05",
        "roughness": "Ra1.6",
        "workingRoughness": "Ra0.8（刃口）",
    },
    "precision": {
        "label": "精密级（GB/T 1804-f）",
        "linear": "±0.05",
        "hole": "H6（+0.010/0）",
        "fit": "H6/h5",
        "flatness": "0.03",
        "parallelism": "0.03",
        "roughness": "Ra0.8",
        "workingRoughness": "Ra0.4（刃口）",
    },
    "high": {
        "label": "高精密级",
        "linear": "±0.02",
        "hole": "H5（+0.006/0）",
        "fit": "H5/h4",
        "flatness": "0.02",
        "parallelism": "0.02",
        "roughness": "Ra0.4",
        "workingRoughness": "Ra0.2（刃口）",
    },
}
BOUNDARIES = [
    "本图纸由加工计划与逐件实体做 OCC HLR 真实投影生成，不是示意图线条",
    "没有冲压仿真（材料流动、回弹、成形极限、模具应力/疲劳）与真实试模数据，刃口间隙与回弹补偿需试模修正",
    "未做 GD&T 公差分配、CAM 刀路与电极设计；图中公差带仅为工艺参考值",
    "加工前须与模架标准件实物、压力机装模高度与 T 型槽尺寸核对",
]
DEFAULT_TIMEOUT_MS = 300000
MM_PER_PT = 25.4 / 72.0


class DependencyError(RuntimeError):
    """
    OCP / ezdxf / matplotlib 缺失
    """


class DrawingsError(RuntimeError):
    """
    可读的图纸生成错误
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


def finite(value, fallback=0.0):
    try:
        number = float(value)
    except (TypeError, ValueError):
        return fallback
    return number if math.isfinite(number) else fallback


def clamp(value, minimum, maximum):
    return max(minimum, min(maximum, finite(value, minimum)))


def positive(value, fallback):
    number = finite(value, 0.0)
    return number if number > 0 else fallback


def positive(value, fallback):
    """
    设计数据里 0 常表示未计算，排样参数为 0 时退回规则值
    """
    number = finite(value, 0.0)
    return number if number > 0 else fallback


def round_to(value, digits=1):
    return round(finite(value) * (10 ** digits)) / (10 ** digits)


def format_mm(value, digits=1):
    number = round_to(value, digits)
    if abs(number - round(number)) < 1e-9:
        return str(int(round(number)))
    return ("%.*f" % (digits, number)).rstrip("0").rstrip(".")


def format_int(value):
    return str(int(round(finite(value))))


def text_units(value):
    return len(str(value or ""))


def text_width(value, size):
    width = 0.0
    for char in str(value or ""):
        width += size * (0.95 if ord(char) > 127 else 0.56)
    return width


def clip_text(value, max_width, size):
    text = str(value or "")
    if text_width(text, size) <= max_width:
        return text
    result = ""
    for char in text:
        if text_width(result + char + "…", size) > max_width:
            break
        result += char
    return result + "…" if result else ""


def fit_text_size(value, max_width, base_size):
    size = finite(base_size, 2.5)
    width = text_width(value, size)
    if width <= max_width or width <= 0:
        return size
    return max(1.4, size * max_width / width)


def wrap_text(value, max_width, size):
    text = str(value or "")
    lines = []
    cursor = ""
    for char in text:
        if char == "\n" or text_width(cursor + char, size) > max_width:
            lines.append(cursor)
            cursor = char if char != "\n" else ""
            continue
        cursor += char
    if cursor:
        lines.append(cursor)
    return lines


def xml_escape(value):
    return (str(value or "").replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
            .replace('"', "&quot;"))


def svg_number(value):
    return ("%.2f" % finite(value)).rstrip("0").rstrip(".")


def slugify(value, fallback="DIE"):
    cleaned = []
    for char in str(value or ""):
        if char.isascii() and char.isalnum():
            cleaned.append(char.upper())
        elif ord(char) > 127:
            cleaned.append(char)
    text_value = "".join(cleaned)
    return text_value[:20] if text_value else fallback


def rotate_point(point, degrees):
    angle = math.radians(degrees)
    cos_value = math.cos(angle)
    sin_value = math.sin(angle)
    return (point[0] * cos_value - point[1] * sin_value, point[0] * sin_value + point[1] * cos_value)


def hatch_segments(loops, spacing=2.5, angle_deg=45.0):
    """
    45° 剖面线：把闭合环旋转到水平扫描，奇偶填充，支持外环 + 内孔多环
    """
    if not loops:
        return []
    rotated = []
    for loop in loops:
        points = [(finite(point[0]), finite(point[1])) for point in loop]
        if len(points) < 3:
            continue
        rotated.append([rotate_point(point, -angle_deg) for point in points])
    if not rotated:
        return []
    segments = []
    for loop in rotated:
        ys = [point[1] for point in loop]
        y = math.ceil(min(ys) / spacing) * spacing
        while y < max(ys):
            crossings = []
            count = len(loop)
            for index in range(count):
                first = loop[index]
                second = loop[(index + 1) % count]
                if (first[1] <= y < second[1]) or (second[1] <= y < first[1]):
                    if abs(second[1] - first[1]) < 1e-12:
                        continue
                    ratio = (y - first[1]) / (second[1] - first[1])
                    crossings.append(first[0] + ratio * (second[0] - first[0]))
            crossings.sort()
            for index in range(0, len(crossings) - 1, 2):
                start = rotate_point((crossings[index], y), angle_deg)
                end = rotate_point((crossings[index + 1], y), angle_deg)
                segments.append((start[0], start[1], end[0], end[1]))
            y += spacing
    return segments


def ensure_ocp():
    if OCP_ERROR is not None:
        raise DependencyError("需要 OCP（cadquery 的 OCP 绑定）才能做 HLR 投影与实体剖切：" + OCP_ERROR)


def make_axis(view):
    """
    HLR 投影坐标系：屏幕 x 向右、y 向上，Z 轴为观察方向
    """
    ensure_ocp()
    if view == "front":
        return gp_Ax2(gp_Pnt(0.0, 0.0, 0.0), gp_Dir(0.0, -1.0, 0.0), gp_Dir(1.0, 0.0, 0.0))
    if view == "top":
        return gp_Ax2(gp_Pnt(0.0, 0.0, 0.0), gp_Dir(0.0, 0.0, 1.0), gp_Dir(1.0, 0.0, 0.0))
    if view == "side":
        return gp_Ax2(gp_Pnt(0.0, 0.0, 0.0), gp_Dir(1.0, 0.0, 0.0), gp_Dir(0.0, 1.0, 0.0))
    if view == "iso":
        return gp_Ax2(gp_Pnt(0.0, 0.0, 0.0), gp_Dir(1.0, -1.0, 1.0))
    raise DrawingsError("未知投影视图：" + str(view))


def load_step_shape(path):
    ensure_ocp()
    if not path or not os.path.isfile(path):
        raise DrawingsError("找不到 STEP 文件：" + str(path))
    reader = STEPControl_Reader()
    status = reader.ReadFile(path)
    if status != 1:
        raise DrawingsError("STEP 读取失败（状态 " + str(status) + "）：" + os.path.basename(path))
    transferred = reader.TransferRoots()
    if transferred <= 0:
        raise DrawingsError("STEP 没有可转移的实体：" + os.path.basename(path))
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
        circle = adaptor.Circle()
        first_param = adaptor.FirstParameter()
        last_param = adaptor.LastParameter()
        if abs((last_param - first_param) - 2.0 * math.pi) < 1e-3:
            center = circle.Location()
            return {"type": "circle", "center": (center.X(), center.Y()), "radius": circle.Radius()}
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
    result = {"lines": [], "circles": [], "polylines": [], "edges": 0}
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
        else:
            result["polylines"].append(curve["points"])
    return result


def hlr_of(shapes, view, deflection=0.06, with_hidden=True):
    """
    对一组实体做 HLR 投影，返回可见与隐藏线的 2D 结果
    """
    ensure_ocp()
    if not shapes:
        return {"visible": {"lines": [], "circles": [], "polylines": [], "edges": 0},
                "hidden": {"lines": [], "circles": [], "polylines": [], "edges": 0},
                "ms": 0.0}
    started = time.time()
    algorithm = HLRBRep_Algo()
    for shape in shapes:
        algorithm.Add(shape)
    algorithm.Projector(HLRAlgo_Projector(make_axis(view)))
    algorithm.Update()
    algorithm.Hide()
    hlr_shapes = HLRBRep_HLRToShape(algorithm)
    visible = compound_curves(hlr_shapes.VCompound(), deflection)
    outline = compound_curves(hlr_shapes.OutLineVCompound(), deflection)
    visible["edges"] += outline["edges"]
    visible["lines"].extend(outline["lines"])
    visible["circles"].extend(outline["circles"])
    visible["polylines"].extend(outline["polylines"])
    hidden = {"lines": [], "circles": [], "polylines": [], "edges": 0}
    if with_hidden:
        hidden = compound_curves(hlr_shapes.HCompound(), deflection)
        hidden_outline = compound_curves(hlr_shapes.OutLineHCompound(), deflection)
        hidden["edges"] += hidden_outline["edges"]
        hidden["lines"].extend(hidden_outline["lines"])
        hidden["circles"].extend(hidden_outline["circles"])
        hidden["polylines"].extend(hidden_outline["polylines"])
    return {"visible": visible, "hidden": hidden, "ms": (time.time() - started) * 1000.0}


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
        self.frame = {"left": 25.0, "bottom": 10.0, "right": self.width_mm - 10.0,
                      "top": self.height_mm - 10.0}
        width = 180.0
        height = 56.0
        self.title_block = {"x": self.frame["right"] - width, "y": self.frame["bottom"],
                            "w": width, "h": height}
        self.entities = []
        self.dimensions = []
        self.active_scale = 1.0
        self.stats = {
            "lines": 0, "circles": 0, "texts": 0, "dims": 0, "hatchSegments": 0,
            "views": 0, "visibleEdges": 0, "hiddenEdges": 0, "hlrMs": 0.0,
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

    def emit_layout_texts(self, layer, texts):
        for item in texts or []:
            self.text(layer, item["x"], item["y"], item["text"], item["size"],
                      anchor=item.get("anchor", "start"), bold=item.get("bold", False),
                      rotate=item.get("rotate", 0.0))

    def record_layout(self, kind, layout, label, register=True):
        self.layout_stats["clipped"] = int(self.layout_stats.get("clipped", 0)) + int(layout.get("clipped", 0))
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


    def set_text_position(self, index, x, y):
        if index is None or index < 0 or index >= len(self.entities):
            return
        entity = self.entities[index]
        if entity.get("type") != "text":
            return
        entity["x"] = float(x)
        entity["y"] = float(y)
        for record in self.text_records:
            if record["index"] == index:
                record["x"] = float(x)
                record["y"] = float(y)
                break

    def set_line_geometry(self, index, x1, y1, x2, y2):
        if index is None or index < 0 or index >= len(self.entities):
            return
        entity = self.entities[index]
        if entity.get("type") != "line":
            return
        entity.update({"x1": float(x1), "y1": float(y1), "x2": float(x2), "y2": float(y2)})

    def update_leader_geometry(self, record, points):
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

    def register_occupancy_text(self, occupancy, text, x, baseline, size, anchor="start",
                                rotate=0.0):
        if LayoutTextBox is None:
            return None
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
        P2 标注求解：尺寸文字避让、视图标题避让、引线标签重排

        只移动登记过的标注文字与引线，不改变视图几何；相同输入得到相同结果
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
        movable_text_indices |= {record["text_index"] for record in self.dim_text_records}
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

        for record in [item for item in self.movable_records if item["kind"] == "view_label"]:
            base_x, base_y = record["base"]
            lines = [{"text": item["text"], "size": item["size"], "dy": item["dy"]}
                     for item in record.get("lines") or []]
            placed = place_view_label(base_x, base_y,
                                      [(item["text"], item["size"], item["dy"]) for item in lines],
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
            if record.get("text_index") is None:
                continue
            placed = place_leader_label(record["anchor"], record["text"], record["size"],
                                        occupancy, metrics=self.metrics, view_boxes=view_shapes)
            if placed is not None:
                self.set_text_position(record["text_index"], placed["text_x"], placed["baseline"])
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
        for record in self.dim_text_records:
            placed = place_dimension_text(record["x"], record["y"], record["text"],
                                          record["size"], record["rotate"], occupancy,
                                          metrics=self.metrics, max_shift=50.0)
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

        crossings = self.leader_view_crossings()
        self.annotation_diagnostics = {
            "enabled": True,
            "movable": len(self.movable_records) + len(self.dim_text_records),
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
        self.polyline(layer, [(x, y), (x + width, y), (x + width, y + height), (x, y + height)],
                      True, glyph)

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
        if end <= start + 1e-6:
            end += 360.0
        self.stats["circles"] += 1
        self.emit({"type": "arc", "layer": layer, "cx": cx, "cy": cy, "r": radius,
                   "startDeg": start, "endDeg": end, "glyph": glyph})

    def text(self, layer, x, y, value, size=2.5, anchor="start", bold=False, rotate=0.0,
             color=None, glyph=False, movable=False):
        content = str(value if value is not None else "")
        if content == "" or not all(math.isfinite(number) for number in (x, y)):
            return None
        self.stats["texts"] += 1
        self.emit({"type": "text", "layer": layer, "x": x, "y": y, "text": content,
                   "size": clamp(size, 1.2, 40.0), "anchor": anchor, "bold": bool(bold),
                   "rotate": finite(rotate), "color": color, "glyph": glyph})
        index = len(self.entities) - 1
        self.text_records.append({"index": index, "text": content, "x": float(x), "y": float(y),
                                  "size": clamp(size, 1.2, 40.0), "anchor": str(anchor),
                                  "rotate": finite(rotate), "layer": str(layer),
                                  "movable": bool(movable)})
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

    def dim_h(self, x1, x2, base_y, ref_y, value, text=None, size=3.5, layer="DIM"):
        left = min(x1, x2)
        right = max(x1, x2)
        direction = 1.0 if base_y >= ref_y else -1.0
        gap = 1.0
        over = 1.8
        self.line(layer, left, ref_y + direction * gap, left, base_y + direction * over, glyph=True)
        self.line(layer, right, ref_y + direction * gap, right, base_y + direction * over, glyph=True)
        label = text if text is not None else format_mm(value)
        # 尺寸线在文字处断开，避免线从数字下方穿过
        center = (left + right) / 2.0
        half_gap = text_width(label, size) / 2.0 + 0.9
        if right - left > half_gap * 2.0 + 2.0:
            self.line(layer, left, base_y, center - half_gap, base_y, glyph=True)
            self.line(layer, center + half_gap, base_y, right, base_y, glyph=True)
        else:
            self.line(layer, left, base_y, right, base_y, glyph=True)
        self.arrow_head(left, base_y, -1.0, 0.0, 1.4, layer)
        self.arrow_head(right, base_y, 1.0, 0.0, 1.4, layer)
        text_index = self.text(layer, center, base_y + direction * 1.8, label, size,
                               anchor="middle", glyph=True)
        self.dim_text_records.append({"text_index": text_index, "text": label,
                                      "x": float(center), "y": float(base_y + direction * 1.8),
                                      "size": finite(size, 3.5), "rotate": 0.0})
        self.stats["dims"] += 1
        self.dimensions.append({
            "layer": layer, "angle": 0.0, "p1": (left, ref_y), "p2": (right, ref_y),
            "base": ((left + right) / 2.0, base_y), "text": label,
            "lfac": 1.0 / self.active_scale if self.active_scale > 0 else 1.0,
        })

    def dim_v(self, y1, y2, base_x, ref_x, value, text=None, size=3.5, layer="DIM"):
        bottom = min(y1, y2)
        top = max(y1, y2)
        direction = 1.0 if base_x >= ref_x else -1.0
        gap = 1.0
        over = 1.8
        self.line(layer, ref_x + direction * gap, bottom, base_x + direction * over, bottom, glyph=True)
        self.line(layer, ref_x + direction * gap, top, base_x + direction * over, top, glyph=True)
        label = text if text is not None else format_mm(value)
        # 竖向尺寸线沿文字高度断开，文字偏移到线外
        center = (bottom + top) / 2.0
        half_gap = text_width(label, size) / 2.0 + 0.9
        if top - bottom > half_gap * 2.0 + 2.0:
            self.line(layer, base_x, bottom, base_x, center - half_gap, glyph=True)
            self.line(layer, base_x, center + half_gap, base_x, top, glyph=True)
        else:
            self.line(layer, base_x, bottom, base_x, top, glyph=True)
        self.arrow_head(base_x, bottom, 0.0, -1.0, 1.4, layer)
        self.arrow_head(base_x, top, 0.0, 1.0, 1.4, layer)
        text_index = self.text(layer, base_x + direction * 2.4, center, label, size,
                               anchor="middle", rotate=90.0, glyph=True)
        self.dim_text_records.append({"text_index": text_index, "text": label,
                                      "x": float(base_x + direction * 2.4), "y": float(center),
                                      "size": finite(size, 3.5), "rotate": 90.0})
        self.stats["dims"] += 1
        self.dimensions.append({
            "layer": layer, "angle": 90.0, "p1": (ref_x, bottom), "p2": (ref_x, top),
            "base": (base_x, (bottom + top) / 2.0), "text": label,
            "lfac": 1.0 / self.active_scale if self.active_scale > 0 else 1.0,
        })

    def leader(self, from_point, elbow, to_point, label, size=2.3, layer="DIM"):
        first = self.line(layer, from_point[0], from_point[1], elbow[0], elbow[1], glyph=True)
        second = self.line(layer, elbow[0], elbow[1], to_point[0], to_point[1], glyph=True)
        arrows = self.arrow_head(from_point[0], from_point[1], elbow[0] - from_point[0],
                                 elbow[1] - from_point[1], 1.4, layer)
        anchor = "start" if to_point[0] >= elbow[0] else "end"
        text_index = self.text(layer, to_point[0] + (0.6 if anchor == "start" else -0.6),
                               to_point[1] - 1.0, label, size, anchor=anchor)
        self.movable_records.append({
            "kind": "leader", "anchor": (float(from_point[0]), float(from_point[1])),
            "text": str(label), "size": finite(size, 2.3), "text_index": text_index,
            "line_indices": [first, second], "arrow_indices": list(arrows or []),
            "leader_index": None, "layer": layer,
        })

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
        frame = self.frame
        self.rect("FRAME", frame["left"], frame["bottom"],
                  frame["right"] - frame["left"], frame["top"] - frame["bottom"])
        span_x = frame["right"] - frame["left"]
        span_y = frame["top"] - frame["bottom"]
        columns = int(clamp(round(span_x / 90.0), 4, 8))
        rows = int(clamp(round(span_y / 90.0), 3, 6))
        letters = "ABCDEFGH"
        # 标题栏所在的分区不画底部刻线与分区号，避免压住栏内文字
        title_left = self.title_block["x"] - 2.0
        title_right = self.title_block["x"] + self.title_block["w"] + 2.0
        for index in range(1, columns):
            x = frame["left"] + span_x * index / columns
            self.line("FRAME", x, frame["top"], x, frame["top"] - 4.0)
            if not (title_left <= x <= title_right):
                self.line("FRAME", x, frame["bottom"], x, frame["bottom"] + 4.0)
        for index in range(columns):
            x = frame["left"] + span_x * (index + 0.5) / columns
            self.text("FRAME", x, frame["top"] - 4.0, str(index + 1), 2.6, anchor="middle")
            if not (title_left <= x <= title_right):
                self.text("FRAME", x, frame["bottom"] + 1.4, str(index + 1), 2.6, anchor="middle")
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
        self.line("FRAME", frame["left"], middle_y, frame["left"] - 5.0, middle_y)
        self.line("FRAME", frame["right"], middle_y, frame["right"] + 5.0, middle_y)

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
        self.emit_layout_texts("TEXT", layout["texts"])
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


SCALE_CHOICES = [
    (1.0, "1:1"),
    (0.5, "1:2"),
    (1.0 / 2.5, "1:2.5"),
    (0.4, "1:2.5"),
    (0.25, "1:4"),
    (0.2, "1:5"),
    (0.1, "1:10"),
]


def fit_scale(model_width, model_height, box_width, box_height):
    width = max(1.0, finite(model_width, 1.0))
    height = max(1.0, finite(model_height, 1.0))
    for scale, label in SCALE_CHOICES:
        if width * scale <= box_width and height * scale <= box_height:
            return scale, label
    return SCALE_CHOICES[-1]


def make_mapper(model_min, model_max, sheet_x, sheet_y, scale):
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


def shape_bounds_from_hlr(visible, hidden):
    points = []
    for curve in (visible, hidden):
        for line in curve.get("lines") or []:
            points.extend(line)
        for circle in curve.get("circles") or []:
            points.append((circle[0] - circle[2], circle[1] - circle[2]))
            points.append((circle[0] + circle[2], circle[1] + circle[2]))
        for polyline in curve.get("polylines") or []:
            points.extend(polyline)
    if not points:
        return None
    return (min(point[0] for point in points), min(point[1] for point in points),
            max(point[0] for point in points), max(point[1] for point in points))


def draw_hlr(sheet, result, mapper, visible_layer="OUTLINE", hidden_layer="HIDDEN",
             visible=True, hidden=False):
    sheet.add_view_box(mapper["x"], mapper["y"], mapper["widthMm"], mapper["heightMm"], "HLR")
    if visible and result.get("visible"):
        curve = result["visible"]
        for line in curve.get("lines") or []:
            start = map_point(mapper, line[0][0], line[0][1])
            end = map_point(mapper, line[1][0], line[1][1])
            sheet.line(visible_layer, start[0], start[1], end[0], end[1])
        for circle in curve.get("circles") or []:
            center = map_point(mapper, circle[0], circle[1])
            sheet.circle(visible_layer, center[0], center[1], circle[2] * mapper["s"])
        for polyline in curve.get("polylines") or []:
            points = [map_point(mapper, point[0], point[1]) for point in polyline]
            sheet.polyline(visible_layer, points)
        sheet.stats["visibleEdges"] += int(curve.get("edges") or 0)
    if hidden and result.get("hidden"):
        curve = result["hidden"]
        for line in curve.get("lines") or []:
            start = map_point(mapper, line[0][0], line[0][1])
            end = map_point(mapper, line[1][0], line[1][1])
            sheet.line(hidden_layer, start[0], start[1], end[0], end[1])
        for circle in curve.get("circles") or []:
            center = map_point(mapper, circle[0], circle[1])
            sheet.circle(hidden_layer, center[0], center[1], circle[2] * mapper["s"])
        for polyline in curve.get("polylines") or []:
            points = [map_point(mapper, point[0], point[1]) for point in polyline]
            sheet.polyline(hidden_layer, points)
        sheet.stats["hiddenEdges"] += int(curve.get("edges") or 0)


def draw_hlr_in_box(sheet, shapes, view, box, label="", sub_label="", with_hidden=True,
                    visible_layer="OUTLINE", hidden_layer="HIDDEN", label_y=None):
    """
    把一组实体的 HLR 投影缩放到图纸框内，返回 (mapper, result)
    """
    result = hlr_of(shapes, view, deflection=0.08, with_hidden=with_hidden)
    bounds = shape_bounds_from_hlr(result["visible"], result["hidden"])
    if bounds is None:
        return None, result
    model_width = max(1.0, bounds[2] - bounds[0])
    model_height = max(1.0, bounds[3] - bounds[1])
    scale, _label = fit_scale(model_width, model_height, box["w"] - 16.0, box["h"] - 24.0)
    offset_x = box["x"] + (box["w"] - model_width * scale) / 2.0
    offset_y = box["y"] + (box["h"] - model_height * scale) / 2.0 + 4.0
    mapper = make_mapper((bounds[0], bounds[1]), (bounds[2], bounds[3]), offset_x, offset_y, scale)
    old_scale = sheet.active_scale
    sheet.active_scale = scale
    draw_hlr(sheet, result, mapper, visible_layer, hidden_layer, True, with_hidden)
    sheet.active_scale = old_scale
    sheet.add_view_box(box["x"], box["y"], box["w"], box["h"], label or view)
    if label:
        y = box["y"] - 2.0 if label_y is None else label_y
        sheet.view_label(box["x"] + box["w"] / 2.0, y, label, sub_label)
    return mapper, result


def map_shape_points(mapper, points, rotate=False, feed_offset=0.0):
    mapped = []
    for point in points or []:
        if not isinstance(point, (list, tuple)) or len(point) < 2:
            continue
        x = finite(point[0], 0.0)
        y = finite(point[1], 0.0)
        if rotate:
            x, y = y, x
        mapped.append(map_point(mapper, x + feed_offset, y))
    return mapped


def map_feature_center(mapper, x, y, rotate=False, feed_offset=0.0):
    if rotate:
        x, y = y, x
    return map_point(mapper, x + feed_offset, y)


def opening_label(opening):
    shape = str(opening.get("shape") or "")
    if shape == "circle":
        return "Φ" + format_mm(opening.get("diameterMm"), 1)
    width = finite(opening.get("widthMm"), 0.0)
    height = finite(opening.get("heightMm"), 0.0)
    if width <= 0 or height <= 0:
        points = opening.get("points") or []
        if points:
            xs = [finite(point[0]) for point in points]
            ys = [finite(point[1]) for point in points]
            width = max(xs) - min(xs)
            height = max(ys) - min(ys)
    name = str(opening.get("name") or "异形开口")
    if width > 0 and height > 0:
        return name + " " + format_mm(width, 1) + "×" + format_mm(height, 1)
    return name


def draw_openings(sheet, mapper, openings, rotate=False, layer="PUNCH", label_leaders=0,
                  label_size=2.0, min_radius=0.3, feed_offset=0.0):
    """
    在视图上绘制全部开口：圆孔画圆、异形/长槽/矩形画闭合轮廓；可选引出标注前 N 个
    """
    drawn = 0
    for opening in openings or []:
        points = opening.get("points") or []
        is_circle = str(opening.get("shape")) == "circle" or (not points and finite(opening.get("diameterMm")) > 0)
        if is_circle:
            center = map_feature_center(mapper, finite(opening.get("xMm")), finite(opening.get("yMm")),
                                        rotate, feed_offset)
            radius = max(min_radius, finite(opening.get("diameterMm")) / 2.0 * mapper["s"])
            sheet.circle(layer, center[0], center[1], radius)
            if drawn < label_leaders:
                sheet.leader((center[0] + radius * 0.7, center[1] + radius * 0.7),
                             (center[0] + 8.0, center[1] + 7.0),
                             (center[0] + 16.0, center[1] + 8.0),
                             opening_label(opening), label_size, layer="DIM")
        else:
            mapped = map_shape_points(mapper, points, rotate, feed_offset)
            if len(mapped) >= 3:
                sheet.polyline(layer, mapped, True)
                if drawn < label_leaders:
                    center_x = sum(point[0] for point in mapped) / float(len(mapped))
                    center_y = sum(point[1] for point in mapped) / float(len(mapped))
                    sheet.leader((center_x, center_y),
                                 (center_x + 8.0, center_y + 7.0),
                                 (center_x + 16.0, center_y + 8.0),
                                 opening_label(opening), label_size, layer="DIM")
        drawn += 1
    return drawn


def draw_insert_openings(sheet, mapper, insert_openings, insert_holes, layer="PUNCH",
                         circle_layer="PUNCH", label_leaders=0, label_size=2.0):
    """
    凹模镶块顶面全部开口：落料口/异形开口轮廓 + 圆孔
    """
    drawn = 0
    for opening in insert_openings or []:
        points = opening.get("points") or []
        if len(points) < 3:
            continue
        mapped = map_shape_points(mapper, points)
        if len(mapped) < 3:
            continue
        sheet.polyline(layer, mapped, True)
        if drawn < label_leaders:
            center_x = sum(point[0] for point in mapped) / float(len(mapped))
            center_y = sum(point[1] for point in mapped) / float(len(mapped))
            kind = str(opening.get("kind") or "开口")
            label = "落料口" if kind == "blank-opening" else "异形让位"
            sheet.leader((center_x, center_y), (center_x + 8.0, center_y + 7.0),
                         (center_x + 16.0, center_y + 8.0), label, label_size, layer="DIM")
        drawn += 1
    for hole in insert_holes or []:
        center = map_point(mapper, finite(hole.get("xMm")), finite(hole.get("yMm")))
        radius = max(0.3, finite(hole.get("diameterMm")) / 2.0 * mapper["s"])
        sheet.circle(circle_layer, center[0], center[1], radius)
        drawn += 1
    return drawn


class DrawingsContext:
    """
    图纸生成输入：设计、加工计划、逐件 STEP、公差带与降级信息
    """

    def __init__(self, request):
        self.request = request if isinstance(request, dict) else {}
        self.warnings = []
        self.timings = {}
        timeout_ms = clamp(finite(self.request.get("timeoutMs"), DEFAULT_TIMEOUT_MS), 20000, DEFAULT_TIMEOUT_MS)
        self.deadline = time.time() + timeout_ms / 1000.0
        self.name = str(self.request.get("name") or "hardware-mold")
        self.design = self.request.get("design") if isinstance(self.request.get("design"), dict) else {}
        self.analysis = self.request.get("analysis") if isinstance(self.request.get("analysis"), dict) else {}
        self.options = self.request.get("options") if isinstance(self.request.get("options"), dict) else {}
        raw_out_dir = str(self.request.get("outDir") or "").strip()
        if raw_out_dir == "":
            raise DrawingsError("缺少 outDir，无法写出加工图")
        self.out_dir = os.path.abspath(raw_out_dir)
        ensure_directory(self.out_dir)
        base_dirs = [self.out_dir, os.path.dirname(self.out_dir),
                     str(self.request.get("workspacePath") or "")]
        self.plan_path = resolve_existing_path(self.request.get("machiningPlanPath"), base_dirs)
        self.parts_dir = resolve_existing_path(self.request.get("partsDir"), base_dirs) or ""
        self.assembly_step_path = resolve_existing_path(self.request.get("assemblyStepPath"), base_dirs) or ""
        self.plan = read_json(self.plan_path) if self.plan_path and os.path.isfile(self.plan_path) else {}
        if not self.plan:
            self.warnings.append("没有读到 machining-plan.json，图纸几何按设计参数推导（孔位与镶块轮廓为近似）")
        self.part = self.design.get("part") if isinstance(self.design.get("part"), dict) else {}
        self.die_base = self.design.get("dieBase") if isinstance(self.design.get("dieBase"), dict) else {}
        self.plates = self.plan.get("plates") or self.build_plate_fallback()
        self.layout = self.plan.get("layout") or self.build_layout_fallback()
        self.insert = self.plan.get("dieInsert") or {}
        self.punches = self.plan.get("punches") or []
        self.guides = self.plan.get("guides") or {}
        self.springs = self.plan.get("springs") or []
        self.fasteners = self.plan.get("fasteners") or {}
        self.strip = self.plan.get("strip") or {}
        if not self.strip:
            design_strip = self.design.get("strip") if isinstance(self.design.get("strip"), dict) else {}
            self.strip = design_strip or {}
        self.force = self.design.get("force") if isinstance(self.design.get("force"), dict) else {}
        self.press = self.design.get("press") if isinstance(self.design.get("press"), dict) else {}
        precision = str(self.options.get("precision") or "standard")
        self.precision = precision if precision in TOLERANCE_BANDS else "standard"
        self.tolerance = TOLERANCE_BANDS[self.precision]
        self.product = self.analysis.get("product") if isinstance(self.analysis.get("product"), dict) else {}
        self.product_holes = self.product.get("holes") if isinstance(self.product.get("holes"), list) else []
        self.material = str(self.part.get("materialName") or self.part.get("materialId")
                            or self.product.get("materialHint") or "SPCC 冷轧钢板")
        self.drawing_no = "HM-" + slugify(self.name, "DIE")
        self.shape_cache = {}
        self.synthetic_plates = 0
        self.synthetic_detail = 0
        self.used_parts = []
        self.hlr_used = False
        self.openings = self.normalize_openings()
        # blank 尺寸先就位：outline 回退矩形依赖它；outline 就位后 bounds 才能用 outline 兜底
        self.blank_length = finite(self.part.get("blankLengthMm"),
                                   finite((self.product.get("bboxMm") or {}).get("x"), 0.0))
        self.blank_width = finite(self.part.get("blankWidthMm"),
                                  finite((self.product.get("bboxMm") or {}).get("y"), 0.0))
        self.product_outline = self.normalize_product_outline()
        if self.blank_length <= 0 or self.blank_width <= 0:
            bounds = self.product_bounds()
            self.blank_length = max(1.0, bounds[2] - bounds[0])
            self.blank_width = max(1.0, bounds[3] - bounds[1])
        self.strip_width = positive(self.strip.get("widthMm"), self.blank_width + 10.0)
        self.strip_pitch = positive(self.strip.get("pitchMm"), self.blank_length + 6.0)
        self.strip_mode = str(self.strip.get("mode") or "none")
        stages = self.strip.get("stages") if isinstance(self.strip.get("stages"), list) else []
        stage_count = len(stages)
        if stage_count <= 0:
            stage_count = int(clamp(finite((self.design.get("processPlan") or {}).get("stationCount"), 0), 0, 8))
        if stage_count <= 0:
            stage_count = int(clamp(finite(self.strip.get("stageCount"), 0), 0, 8))
        if stage_count <= 0:
            stage_count = 1 if self.strip_mode == "none" else 3
        self.strip_stage_count = int(clamp(stage_count, 1, 8))
        # 细长件在连续模里常把长边横跨条宽，送料方向按短边步进；图纸必须与之一致
        self.strip_rotate = (self.blank_length > self.strip_pitch * 0.98
                             and self.strip_width >= self.blank_length * 0.98)

    def normalize_openings(self):
        """
        全部开口：product.openings 是首要数据源，缺失时用圆孔回退
        """
        product = self.product if isinstance(self.product, dict) else {}
        openings = []
        for index, item in enumerate(product.get("openings") or []):
            if not isinstance(item, dict):
                continue
            shape = str(item.get("shape") or "polygon")
            points = []
            for point in item.get("pointsMm") or []:
                if isinstance(point, (list, tuple)) and len(point) >= 2:
                    points.append([finite(point[0], 0.0), finite(point[1], 0.0)])
            diameter = finite(item.get("diameterMm"), 0.0)
            if shape == "circle":
                if diameter <= 0.2:
                    continue
            elif len(points) < 3:
                continue
            openings.append({
                "id": str(item.get("id") or ("O" + str(index + 1))),
                "shape": shape,
                "name": str(item.get("name") or ("圆孔" if shape == "circle" else "异形开口")),
                "points": points,
                "diameterMm": diameter,
                "widthMm": finite(item.get("widthMm"), 0.0),
                "heightMm": finite(item.get("heightMm"), 0.0),
                "xMm": finite(item.get("xMm"), 0.0),
                "yMm": finite(item.get("yMm"), 0.0),
                "areaMm2": finite(item.get("areaMm2"), 0.0),
                "perimeterMm": finite(item.get("perimeterMm"), 0.0),
                "stage": str(item.get("stage") or ""),
            })
        if openings:
            return openings
        for index, hole in enumerate(self.product_holes or []):
            if not isinstance(hole, dict):
                continue
            diameter = finite(hole.get("diameterMm"), 0.0)
            if diameter <= 0.2:
                continue
            openings.append({
                "id": str(hole.get("id") or ("H" + str(index + 1))), "shape": "circle",
                "name": "圆孔", "points": [], "diameterMm": diameter,
                "widthMm": diameter, "heightMm": diameter,
                "xMm": finite(hole.get("xMm"), 0.0), "yMm": finite(hole.get("yMm"), 0.0),
                "areaMm2": math.pi * (diameter / 2.0) ** 2,
                "perimeterMm": math.pi * diameter, "stage": "",
            })
        return openings

    def normalize_product_outline(self):
        product = self.product if isinstance(self.product, dict) else {}
        outline = []
        for point in product.get("outline") or []:
            if isinstance(point, (list, tuple)) and len(point) >= 2:
                outline.append([finite(point[0], 0.0), finite(point[1], 0.0)])
        if len(outline) >= 3:
            return outline
        return [[-self.blank_length / 2.0, -self.blank_width / 2.0],
                [self.blank_length / 2.0, -self.blank_width / 2.0],
                [self.blank_length / 2.0, self.blank_width / 2.0],
                [-self.blank_length / 2.0, self.blank_width / 2.0]]

    def product_bounds(self):
        points = self.product_outline or [[-self.blank_length / 2.0, -self.blank_width / 2.0],
                                          [self.blank_length / 2.0, self.blank_width / 2.0]]
        xs = [finite(point[0]) for point in points]
        ys = [finite(point[1]) for point in points]
        return min(xs), min(ys), max(xs), max(ys)

    def opening_counts(self):
        circle_count = sum(1 for item in self.openings if item["shape"] == "circle")
        profile_count = len(self.openings) - circle_count
        return circle_count, profile_count

    def profile_punches(self):
        return [punch for punch in (self.punches or []) if isinstance(punch, dict)
                and str(punch.get("kind")) == "profile"]

    def hole_punches(self):
        return [punch for punch in (self.punches or []) if isinstance(punch, dict)
                and str(punch.get("kind")) == "hole"]

    def blank_punch(self):
        for punch in self.punches or []:
            if isinstance(punch, dict) and str(punch.get("kind")) == "blank":
                return punch
        return None

    def insert_openings(self):
        return [item for item in (self.insert.get("openings") or []) if isinstance(item, dict)]

    def insert_holes(self):
        return [item for item in (self.insert.get("holes") or []) if isinstance(item, dict)]

    @staticmethod
    def opening_size_label(opening):
        shape = str(opening.get("shape") or "")
        if shape == "circle":
            return "Φ" + format_mm(opening.get("diameterMm"), 2)
        width = finite(opening.get("widthMm") if isinstance(opening, dict) else 0.0, 0.0)
        height = finite(opening.get("heightMm") if isinstance(opening, dict) else 0.0, 0.0)
        if width > 0 and height > 0:
            return format_mm(width, 1) + "×" + format_mm(height, 1)
        points = opening.get("points") or []
        if points:
            xs = [finite(point[0]) for point in points]
            ys = [finite(point[1]) for point in points]
            return format_mm(max(xs) - min(xs), 1) + "×" + format_mm(max(ys) - min(ys), 1)
        return "—"

    def build_plate_fallback(self):
        plates = self.design.get("plates") if isinstance(self.design.get("plates"), list) else []
        result = []
        z = 0.0
        for plate in plates:
            if not isinstance(plate, dict):
                continue
            thickness = max(1.0, finite(plate.get("thicknessMm"), 25.0))
            role = str(plate.get("role") or plate.get("id") or "plate")
            width = finite(plate.get("wMm"), finite(self.die_base.get("wMm"), 250.0))
            length = finite(plate.get("lMm"), finite(self.die_base.get("lMm"), 200.0))
            result.append({
                "id": role, "name": str(plate.get("name") or role), "role": role,
                "thicknessMm": round_to(thickness, 2), "z0Mm": round_to(z, 3),
                "z1Mm": round_to(z + thickness, 3), "wMm": round_to(width, 2),
                "lMm": round_to(length, 2), "materialId": str(plate.get("materialId") or ""),
                "hardnessHRC": str(plate.get("hardnessHRC") or ""),
                "holes": [], "counterbores": [], "threads": [], "pockets": [], "openings": [],
            })
            z += thickness
        return result

    def build_layout_fallback(self):
        width = finite(self.die_base.get("wMm"), 315.0)
        length = finite(self.die_base.get("lMm"), 250.0)
        height = 0.0
        for plate in self.plates:
            height = max(height, finite(plate.get("z1Mm")))
        return {"widthMm": width, "lengthMm": length, "heightMm": height,
                "dieTopZmm": height * 0.55, "materialThicknessMm": finite(self.part.get("thicknessMm"), 1.5)}

    def budget_left(self):
        return self.deadline - time.time()

    def plate_by_role(self, role):
        for plate in self.plates:
            if str(plate.get("role")) == role or str(plate.get("id")) == role:
                return plate
        return None

    def plate_shape(self, part_id):
        if part_id in self.shape_cache:
            return self.shape_cache[part_id]
        if not self.parts_dir:
            return None
        candidates = [os.path.join(self.parts_dir, part_id + ".step")]
        for pattern in (part_id + ".stp", part_id.upper() + ".step"):
            candidates.append(os.path.join(self.parts_dir, pattern))
        for candidate in candidates:
            if not os.path.isfile(candidate):
                continue
            try:
                shape = load_step_shape(candidate)
                self.shape_cache[part_id] = shape
                if part_id not in self.used_parts:
                    self.used_parts.append(part_id)
                return shape
            except Exception as exc:
                self.warnings.append("逐件 STEP " + part_id + " 读取失败：" + str(exc)[:160])
                break
        self.shape_cache[part_id] = None
        return None

    def plate_shapes(self):
        shapes = []
        for plate in self.plates:
            part_id = "plate-" + str(plate.get("id"))
            shape = self.plate_shape(part_id)
            if shape is None:
                self.synthetic_plates += 1
                continue
            shapes.append(shape)
        return shapes

    def insert_shape(self):
        return self.plate_shape("die-insert")

    def punch_shapes(self):
        shapes = []
        for punch in self.punches:
            shape = self.plate_shape(str(punch.get("id")))
            if shape is not None:
                shapes.append(shape)
        return shapes

    def guide_shapes(self):
        shapes = []
        for index in range(len(self.guides.get("posts") or [])):
            shape = self.plate_shape("guide-post-" + str(index + 1))
            if shape is not None:
                shapes.append(shape)
        return shapes

    def sheet_meta(self, title, material=None, weight=None):
        return {
            "title": title,
            "drawingNo": self.drawing_no + "-" + ("01" if "总装" in title else
                                                 "02" if "排样" in title else
                                                 "03" if "固定板" in title else "04"),
            "company": "iuniva 五金模具工程",
            "designer": "iuniva", "checker": "待审", "process": "待审", "standardizer": "—",
            "approver": "待批", "date": time.strftime("%Y-%m-%d"),
            "material": material or self.material,
            "weight": weight or format_mm(finite(self.part.get("weightG"), 0.0) / 1000.0, 3) + " kg",
            "scale": "见视图",
            "sheetTotal": len(SHEET_DEFS), "sheetIndex": 0, "stage": "设计", "revision": "A",
        }

    def new_sheet(self, sheet_def, sheet_index, scale_label="见视图"):
        sheet = Sheet(sheet_def["id"], sheet_def["title"], sheet_def["sheetSize"],
                      self.drawing_no + "-" + str(sheet_index).zfill(2), sheet_index,
                      len(SHEET_DEFS), scale_label)
        sheet.draw_frame()
        meta = self.sheet_meta(sheet_def["title"])
        meta["sheetIndex"] = sheet_index
        meta["scale"] = scale_label
        sheet.draw_title_block(meta)
        return sheet

    def document_markdown(self):
        lines = ["# " + self.name + " 加工图", ""]
        for sheet in self.sheets:
            lines.append("- " + sheet.id + " " + sheet.title + " " + sheet.sheet_size)
        return "\n".join(lines)

    def insert_material(self):
        return str(self.insert.get("materialId") or "Cr12MoV")

    def insert_hardness(self):
        return str(self.insert.get("hardnessHRC") or "58-62")


def draw_plate_section(sheet, ctx, mapper, plates):
    """
    主视图剖视：板件矩形 + 45° 剖面线 + 导向件/冲头/卸料弹簧中心线
    """
    for plate in plates:
        z0 = finite(plate.get("z0Mm"))
        z1 = finite(plate.get("z1Mm"))
        width = finite(plate.get("wMm"))
        left = map_point(mapper, -width / 2.0, z0)
        right = map_point(mapper, width / 2.0, z1)
        sheet.rect("OUTLINE", left[0], left[1], right[0] - left[0], right[1] - left[1])
        loop = [(left[0], left[1]), (right[0], left[1]), (right[0], right[1]), (left[0], right[1])]
        sheet.hatch([loop], spacing=2.6 if plate.get("role") == "die-plate" else 3.2, angle=45.0)
    stripper = ctx.plate_by_role("stripper")
    retainer = ctx.plate_by_role("punch-retainer")
    die_plate = ctx.plate_by_role("die-plate")
    material_thickness = finite(ctx.layout.get("materialThicknessMm"), 1.5)
    if die_plate:
        strip_top = finite(die_plate.get("z1Mm")) + material_thickness
        left = map_point(mapper, -finite(die_plate.get("wMm")) / 2.0, finite(die_plate.get("z1Mm")))
        right = map_point(mapper, finite(die_plate.get("wMm")) / 2.0, strip_top)
        sheet.rect("STRIP", left[0], left[1], right[0] - left[0], right[1] - left[1])
        sheet.text("STRIP", right[0] + 2.0, right[1] + 1.0, "条料 t=" + format_mm(material_thickness, 2), 2.2)
    for post in ctx.guides.get("posts") or []:
        x = finite(post.get("xMm"))
        left = map_point(mapper, x, finite(post.get("z0Mm")))
        right = map_point(mapper, x, finite(post.get("z1Mm")))
        sheet.line("CENTER", left[0], left[1], right[0], right[1])
        sheet.text("CENTER", left[0] + 1.4, right[1] + 2.0, "导柱", 2.1, rotate=90.0)
    for punch in ctx.punches:
        z0 = finite(punch.get("z0Mm"))
        z1 = finite(punch.get("z1Mm"))
        if punch.get("kind") == "blank":
            profile = punch.get("profile") or []
            if profile:
                bounds = (min(finite(point[0]) for point in profile),
                          min(finite(point[1]) for point in profile),
                          max(finite(point[0]) for point in profile),
                          max(finite(point[1]) for point in profile))
                left = map_point(mapper, bounds[0], z0)
                right = map_point(mapper, bounds[2], z1)
                sheet.rect("PUNCH", left[0], left[1], right[0] - left[0], right[1] - left[1])
                sheet.text("PUNCH", (left[0] + right[0]) / 2.0, (left[1] + right[1]) / 2.0,
                           "落料凸模", 2.2, anchor="middle")
        else:
            x = finite(punch.get("xMm"))
            left = map_point(mapper, x, z0)
            right = map_point(mapper, x, z1)
            sheet.line("PUNCH", left[0], left[1], right[0], right[1])
            sheet.line("PUNCH", right[0] - 1.0, right[1] - 6.0, right[0] + 1.0, right[1] - 6.0)
    for spring in ctx.springs:
        x = finite(spring.get("xMm"))
        left = map_point(mapper, x - finite(spring.get("outerDiameterMm"), 30.0) / 2.0,
                         finite(spring.get("z0Mm")))
        right = map_point(mapper, x + finite(spring.get("outerDiameterMm"), 30.0) / 2.0,
                          finite(spring.get("z1Mm")))
        sheet.rect("HIDDEN", left[0], left[1], right[0] - left[0], right[1] - left[1])
    sheet.line("CENTER", mapper["x"] + mapper["widthMm"] / 2.0, mapper["y"] - 6.0,
               mapper["x"] + mapper["widthMm"] / 2.0, mapper["y"] + mapper["heightMm"] + 6.0)


def draw_plate_top(sheet, ctx, mapper):
    """
    俯视：板件外框、镶件框、孔系、导向件、销钉、螺钉、弹簧、条料
    """
    width = finite(ctx.layout.get("widthMm"))
    length = finite(ctx.layout.get("lengthMm"))
    top = map_point(mapper, -width / 2.0, -length / 2.0)
    sheet.rect("OUTLINE", top[0], top[1], width * mapper["s"], length * mapper["s"])
    insert = ctx.insert
    if insert:
        insert_width = finite(insert.get("wMm"))
        insert_length = finite(insert.get("lMm"))
        corner = map_point(mapper, -insert_width / 2.0, -insert_length / 2.0)
        sheet.rect("OUTLINE", corner[0], corner[1], insert_width * mapper["s"], insert_length * mapper["s"])
        opening = insert.get("openings") or []
        if opening:
            points = opening[0].get("points") or []
            mapped = [map_point(mapper, point[0], point[1]) for point in points]
            if len(mapped) >= 3:
                sheet.polyline("PUNCH", mapped, True)
    for hole in (ctx.insert.get("holes") or []):
        center = map_point(mapper, finite(hole.get("xMm")), finite(hole.get("yMm")))
        sheet.circle("PUNCH", center[0], center[1],
                     max(0.35, finite(hole.get("diameterMm")) / 2.0 * mapper["s"]))
    for post in ctx.guides.get("posts") or []:
        center = map_point(mapper, finite(post.get("xMm")), finite(post.get("yMm")))
        radius = max(0.5, finite(post.get("diameterMm")) / 2.0 * mapper["s"])
        sheet.circle("OUTLINE", center[0], center[1], radius)
        sheet.center_cross(center[0], center[1], max(4.0, radius * 3.0))
        sheet.circle("HIDDEN", center[0], center[1], radius + 6.0 * mapper["s"])
    for screw in (ctx.fasteners.get("upperScrews") or []):
        center = map_point(mapper, finite(screw.get("xMm")), finite(screw.get("yMm")))
        sheet.circle("HIDDEN", center[0], center[1], max(0.4, 4.5 * mapper["s"]))
        sheet.center_cross(center[0], center[1], max(4.0, 9.0 * mapper["s"]))
    for dowel in (ctx.fasteners.get("upperDowels") or []):
        center = map_point(mapper, finite(dowel.get("xMm")), finite(dowel.get("yMm")))
        sheet.circle("CENTER", center[0], center[1], max(0.35, 4.0 * mapper["s"]))
    for spring in ctx.springs:
        center = map_point(mapper, finite(spring.get("xMm")), finite(spring.get("yMm")))
        sheet.circle("HIDDEN", center[0], center[1],
                     max(0.5, finite(spring.get("outerDiameterMm"), 30.0) / 2.0 * mapper["s"]))
    strip = ctx.strip or {}
    if str(strip.get("mode") or "none") != "none":
        strip_width = finite(strip.get("widthMm"), length * 0.4)
        strip_pitch = finite(strip.get("pitchMm"), width * 0.6)
        strip_length = max(strip_pitch * 2.0, 40.0)
        corner = map_point(mapper, -strip_length / 2.0, -strip_width / 2.0)
        sheet.rect("STRIP", corner[0], corner[1], strip_length * mapper["s"], strip_width * mapper["s"])
    for punch in ctx.punches:
        if punch.get("kind") == "blank":
            continue
        center = map_point(mapper, finite(punch.get("xMm")), finite(punch.get("yMm")))
        sheet.circle("PUNCH", center[0], center[1],
                     max(0.3, finite(punch.get("diameterMm")) / 2.0 * mapper["s"]))
    sheet.view_label(mapper["x"] + mapper["widthMm"] / 2.0, mapper["y"] - 6.0, "俯视图", "自上而下投影")


def draw_bom_table(sheet, ctx, x, y_top, max_rows=16):
    rows = []
    for plate in ctx.plates:
        rows.append([str(len(rows) + 1), str(plate.get("name")),
                     format_mm(plate.get("thicknessMm"), 1) + " mm", "1",
                     str(plate.get("materialId") or "Q235")])
    blank_punch = ctx.blank_punch()
    if blank_punch is not None:
        rows.append([str(len(rows) + 1), "落料凸模", "按展开轮廓",
                     str(blank_punch.get("quantity") or 1),
                     str(blank_punch.get("materialId") or "Cr12MoV")])
    hole_groups = {}
    for punch in ctx.hole_punches():
        diameter = round(finite(punch.get("diameterMm"), 0.0), 2)
        if diameter <= 0:
            continue
        group = hole_groups.setdefault(diameter, {"count": 0, "material": str(punch.get("materialId") or "SKD11")})
        group["count"] += int(clamp(finite(punch.get("quantity"), 1), 1, 99))
    for diameter in sorted(hole_groups):
        group = hole_groups[diameter]
        rows.append([str(len(rows) + 1), "冲孔凸模", "Φ" + format_mm(diameter, 2) + " / L"
                     + format_mm((ctx.hole_punches() or [{}])[0].get("lengthMm"), 1),
                     str(group["count"]), group["material"]])
    for punch in ctx.profile_punches():
        rows.append([str(len(rows) + 1), "异形冲头 " + str(punch.get("shape") or ""),
                     DrawingsContext.opening_size_label(punch), "1",
                     str(punch.get("materialId") or "SKD11")])
    for index, post in enumerate(ctx.guides.get("posts") or []):
        rows.append([str(len(rows) + 1), "导柱", "Φ" + format_mm(post.get("diameterMm"), 1), "1", "20# 渗碳"])
    for index, bushing in enumerate(ctx.guides.get("bushings") or []):
        rows.append([str(len(rows) + 1), "导套", "Φ" + format_mm(bushing.get("outerDiameterMm"), 1), "1", "20# 渗碳"])
    if ctx.springs:
        rows.append([str(len(rows) + 1), "模具弹簧", "Φ" + format_mm(ctx.springs[0].get("outerDiameterMm"), 1),
                     str(len(ctx.springs)), "65Mn"])
    screws = (ctx.fasteners.get("screws") or []) + (ctx.fasteners.get("upperScrews") or [])
    if screws:
        rows.append([str(len(rows) + 1), "内六角螺钉",
                     "M" + format_mm(screws[0].get("diameterMm"), 0), str(len(screws)), "12.9 级"])
    bolts = ctx.fasteners.get("stripperBolts") or []
    if bolts:
        rows.append([str(len(rows) + 1), "卸料螺钉",
                     "M" + format_mm(bolts[0].get("diameterMm"), 0), str(len(bolts)), "12.9 级"])
    dowels = (ctx.fasteners.get("dowels") or []) + (ctx.fasteners.get("upperDowels") or [])
    if dowels:
        rows.append([str(len(rows) + 1), "圆柱销",
                     "Φ" + format_mm(dowels[0].get("diameterMm"), 0), str(len(dowels)), "GCr15"])
    if len(rows) > max_rows:
        rows = rows[:max_rows]
        ctx.warnings.append("总装图明细表只列前 " + str(max_rows) + " 项；完整清单见 04 零件明细图与 3d/parts-manifest.json")
    columns = [
        {"title": "序号", "width": 10, "align": "middle"},
        {"title": "名称", "width": 38},
        {"title": "规格", "width": 34},
        {"title": "数量", "width": 12, "align": "middle"},
        {"title": "材料", "width": 30},
    ]
    return sheet.draw_table(x, y_top, columns, rows, row_height=4.6, header_height=6.0,
                            heading="明细表 / BOM", font_size=2.2)


def build_sheet_assembly(ctx, sheet_index):
    sheet = ctx.new_sheet(SHEET_DEFS[0], sheet_index)
    layout = ctx.layout
    width = finite(layout.get("widthMm"))
    height = finite(layout.get("heightMm"))
    box = {"x": 40.0, "y": 96.0, "w": 390.0, "h": 440.0}
    scale, scale_label = fit_scale(width, height, box["w"] - 40.0, box["h"] - 40.0)
    model_left = -width / 2.0 - 20.0
    model_bottom = -30.0
    offset_x = box["x"] + 20.0
    offset_y = box["y"] + 30.0
    mapper = make_mapper((model_left, model_bottom), (model_left + width + 40.0, model_bottom + height + 50.0),
                         offset_x, offset_y, scale)
    sheet.active_scale = scale
    sheets_mapper = mapper
    draw_plate_section(sheet, ctx, sheets_mapper, ctx.plates)
    plates_by_role = {str(plate.get("role")): plate for plate in ctx.plates}
    lower = plates_by_role.get("lower-shoe")
    die_plate = plates_by_role.get("die-plate")
    retainer = plates_by_role.get("punch-retainer")
    upper = plates_by_role.get("upper-shoe")
    base_left = map_point(mapper, -width / 2.0, 0.0)
    sheet.text("TEXT", base_left[0] - 8.0, base_left[1] - 6.0, "下模座底面 Z=0", 2.2, anchor="middle")
    if lower and upper:
        total = map_point(mapper, width / 2.0, finite(upper.get("z1Mm")))
        sheet.dim_v(map_point(mapper, width / 2.0, 0.0)[1], total[1],
                    map_point(mapper, width / 2.0 + 26.0, 0.0)[0],
                    map_point(mapper, width / 2.0, 0.0)[0], finite(upper.get("z1Mm")), text="闭合高度")
    chain = 0.0
    for plate in ctx.plates:
        thickness = finite(plate.get("thicknessMm"))
        bottom = map_point(mapper, -width / 2.0, chain)
        top = map_point(mapper, -width / 2.0, chain + thickness)
        sheet.dim_v(bottom[1], top[1], bottom[0] - 16.0, bottom[0], thickness)
        chain += thickness
    if die_plate:
        sheet.dim_h(map_point(mapper, -finite(die_plate.get("wMm")) / 2.0, 0.0)[0],
                    map_point(mapper, finite(die_plate.get("wMm")) / 2.0, 0.0)[0],
                    map_point(mapper, 0.0, 0.0)[1] - 24.0,
                    map_point(mapper, 0.0, 0.0)[1] - 6.0, finite(die_plate.get("wMm")),
                    text="模架宽 " + format_mm(die_plate.get("wMm"), 1))
    sheet.view_label(box["x"] + box["w"] / 2.0, box["y"] - 2.0, "A-A 剖视", "剖切位置：模具中心，向右看")
    top_box = {"x": 452.0, "y": 362.0, "w": 228.0, "h": 176.0}
    top_mapper = None
    top_shapes = []
    if die_plate is not None:
        die_shape_for_top = ctx.plate_shape("plate-" + str(die_plate.get("id")))
        if die_shape_for_top is not None:
            top_shapes.append(die_shape_for_top)
    insert_shape_for_top = ctx.insert_shape()
    if insert_shape_for_top is not None:
        top_shapes.append(insert_shape_for_top)
    if not top_shapes:
        top_shapes = ctx.plate_shapes()
    if top_shapes:
        try:
            top_mapper, result = draw_hlr_in_box(sheet, top_shapes, "top", top_box,
                                                 "俯视图（凹模面 HLR 真实投影）",
                                                 "镶件框/落料口/圆孔/异形开口（叠画全部开口）",
                                                 with_hidden=False)
            if top_mapper is not None:
                ctx.hlr_used = True
                sheet.stats["hlrMs"] += result.get("ms", 0.0)
        except Exception as exc:
            ctx.warnings.append("总装俯视 HLR 投影失败，改用参数化俯视：" + str(exc)[:180])
    if top_mapper is None:
        top_scale, _label = fit_scale(width, finite(layout.get("lengthMm")), top_box["w"] - 20.0,
                                      top_box["h"] - 24.0)
        top_mapper = make_mapper((-width / 2.0, -finite(layout.get("lengthMm")) / 2.0),
                                 (width / 2.0, finite(layout.get("lengthMm")) / 2.0),
                                 top_box["x"] + (top_box["w"] - width * top_scale) / 2.0,
                                 top_box["y"] + 6.0 + (top_box["h"] - 24.0
                                                       - finite(layout.get("lengthMm")) * top_scale) / 2.0,
                                 top_scale)
        draw_plate_top(sheet, ctx, top_mapper)
    if top_mapper is not None:
        sheet.dim_h(map_point(top_mapper, -width / 2.0, 0.0)[0],
                    map_point(top_mapper, width / 2.0, 0.0)[0],
                    map_point(top_mapper, 0.0, -finite(layout.get("lengthMm")) / 2.0)[1] - 12.0,
                    map_point(top_mapper, 0.0, -finite(layout.get("lengthMm")) / 2.0)[1] - 3.0,
                    width, text="模架宽 " + format_mm(width, 1))
        length_value = finite(layout.get("lengthMm"))
        sheet.dim_v(map_point(top_mapper, 0.0, -length_value / 2.0)[1],
                    map_point(top_mapper, 0.0, length_value / 2.0)[1],
                    map_point(top_mapper, width / 2.0, 0.0)[0] + 12.0,
                    map_point(top_mapper, width / 2.0, 0.0)[0], length_value,
                    text="模架长 " + format_mm(length_value, 1))
        posts = ctx.guides.get("posts") or []
        if len(posts) >= 2:
            first = map_point(top_mapper, finite(posts[0].get("xMm")), finite(posts[0].get("yMm")))
            second = map_point(top_mapper, finite(posts[1].get("xMm")), finite(posts[1].get("yMm")))
            sheet.dim_h(first[0], second[0], first[1] - 10.0, first[1],
                        abs(finite(posts[1].get("xMm")) - finite(posts[0].get("xMm"))),
                        text="导柱距 " + format_mm(abs(finite(posts[1].get("xMm"))
                                                     - finite(posts[0].get("xMm"))), 1))
    if top_mapper is not None:
        # HLR 可见线只给出板件外轮廓；凹模镶块的 22 个开口需要按加工计划叠画，否则俯视图看不出端子口
        insert_openings = ctx.insert_openings()
        insert_holes = ctx.insert_holes()
        if insert_openings or insert_holes:
            drawn = draw_insert_openings(sheet, top_mapper, insert_openings, insert_holes,
                                         label_leaders=2, label_size=1.8)
            if drawn:
                sheet.text("TEXT", top_box["x"] + 2.0, top_box["y"] - 12.0,
                           "叠画凹模镶块开口 " + str(drawn) + " 处（落料口 + 圆孔 + 异形端子口）",
                           2.1)
    draw_bom_table(sheet, ctx, 694.0, 540.0, max_rows=20)
    force = ctx.force
    force_rows = [
        ["冲裁力", format_mm(force.get("shearingKn"), 1) + " kN"],
        ["卸料力", format_mm(force.get("strippingKn"), 1) + " kN"],
        ["总冲压力", format_mm(force.get("totalKn"), 1) + " kN"],
        ["压力机", str(ctx.press.get("model") or "") + " / " + format_mm(force.get("pressTonnageT"), 0) + " T"],
        ["闭合高度", format_mm(finite(layout.get("heightMm")), 1) + " mm"],
    ]
    force_columns = [{"title": "项目", "width": 58}, {"title": "数值", "width": 66, "align": "middle"}]
    sheet.draw_table(694.0, 424.0, force_columns, force_rows, row_height=5.0, header_height=6.0,
                     heading="冲压力与设备", font_size=2.2)
    notes = [
        "1. 未注公差按 " + ctx.tolerance["label"] + "，未注圆角 R0.5。",
        "2. 工作件（凹模镶块/凸模）淬火 " + ctx.insert_hardness() + " HRC，刃口粗糙度 "
        + ctx.tolerance["workingRoughness"] + "。",
        "3. 上下模座、固定板、垫板配作销孔与螺纹孔，装配后导柱导套滑动无卡滞。",
        "4. 落料间隙单边 " + format_mm(finite(ctx.design.get("clearance", {}).get("punchingMm"), 0.09), 3)
        + " mm，试模后按毛刺与断面质量微调。",
        "5. 装配后总装高度 " + format_mm(finite(layout.get("heightMm")), 1) + " mm，压力机 "
        + str(ctx.press.get("model") or "") + "（" + format_mm(ctx.press.get("tonnageT"), 0) + " T）装模高度校核通过前不得试冲。",
        "6. 图中尺寸为参考尺寸，加工前须与工艺工程师复核。",
    ]
    sheet.draw_notes_box(452.0, 344.0, 228.0, 112.0, "技术要求", notes, base_size=2.1)
    return sheet


def build_sheet_strip(ctx, sheet_index):
    sheet = ctx.new_sheet(SHEET_DEFS[1], sheet_index)
    strip = ctx.strip or {}
    part = ctx.part
    blank_length = finite(part.get("blankLengthMm"), 180.0)
    blank_width = finite(part.get("blankWidthMm"), 95.0)
    mode = str(strip.get("mode") or "none")
    thickness = finite(part.get("thicknessMm"), 1.5)
    edge = positive(strip.get("edgeMm"), max(3.0, round_to(thickness * 2.0, 1)))
    bridge = positive(strip.get("bridgeMm"), max(3.0, round_to(thickness * 2.0, 1)))
    strip_width = positive(strip.get("widthMm"), blank_width + 2.0 * edge)
    pitch = positive(strip.get("pitchMm"), blank_length + bridge)
    rows = int(clamp(positive(strip.get("rowCount"), 1.0), 1, 2))
    stages = 1 if mode == "none" else int(clamp(ctx.strip_stage_count, 1, 6))
    rotate = bool(ctx.strip_rotate)
    feed_size = blank_width if rotate else blank_length
    cross_size = blank_length if rotate else blank_width
    utilization = finite(strip.get("utilizationPct"), 0.0)
    if utilization <= 0:
        utilization = round_to(max(0.0, (blank_length * blank_width) / max(1.0, strip_width * pitch) * 100.0), 1)
    box = {"x": 50.0, "y": 118.0, "w": 330.0, "h": 118.0}
    strip_left_model = -pitch / 2.0
    strip_right_model = pitch * (stages - 1) + pitch / 2.0
    model_min_x = strip_left_model - 8.0
    model_max_x = strip_right_model + 8.0
    model_width = model_max_x - model_min_x
    model_height = max(20.0, strip_width + 16.0)
    scale, scale_label = fit_scale(model_width, model_height, box["w"] - 40.0, box["h"] - 30.0)
    offset_x = box["x"] + (box["w"] - model_width * scale) / 2.0
    offset_y = box["y"] + 16.0
    mapper = make_mapper((model_min_x, -strip_width / 2.0 - 8.0),
                         (model_max_x, strip_width / 2.0 + 8.0), offset_x, offset_y, scale)
    sheet.active_scale = scale
    strip_corner = map_point(mapper, strip_left_model, -strip_width / 2.0)
    sheet.rect("STRIP", strip_corner[0], strip_corner[1],
               (strip_right_model - strip_left_model) * scale, strip_width * scale)
    product_outline = ctx.product_outline
    for stage in range(stages):
        center_x = stage * pitch
        mapped = []
        for point in product_outline:
            x = finite(point[0])
            y = finite(point[1])
            if rotate:
                x, y = y, x
            mapped.append(map_point(mapper, center_x + x, y))
        sheet.polyline("OUTLINE", mapped, True)
        sheet.center_cross(*map_point(mapper, center_x, 0.0), max(4.0, cross_size * scale * 0.32))
        # 每个站位都要画出全部开口（圆孔 + 矩形/长槽/异形），不能只画圆孔
        draw_openings(sheet, mapper, ctx.openings, rotate=rotate, feed_offset=center_x,
                      label_leaders=2 if stage == 0 else 0, label_size=1.8, min_radius=0.35)
        sheet.text("TEXT", map_point(mapper, center_x, strip_width / 2.0)[0],
                   map_point(mapper, center_x, strip_width / 2.0)[1] + 3.0,
                   "工位 " + str(stage + 1), 2.1, anchor="middle", bold=True)
    for stage in range(max(0, stages - 1)):
        x = pitch * (stage + 1) - pitch / 2.0
        line_x = map_point(mapper, x, -strip_width / 2.0)
        top = map_point(mapper, x, strip_width / 2.0)
        sheet.line("HIDDEN", line_x[0], line_x[1], top[0], top[1])
    if rows == 2:
        sheet.line("HIDDEN", strip_corner[0], strip_corner[1] + strip_width * scale / 2.0,
                   strip_corner[0] + (strip_right_model - strip_left_model) * scale,
                   strip_corner[1] + strip_width * scale / 2.0)
    strip_left_point = map_point(mapper, strip_left_model, 0.0)
    sheet.dim_h(map_point(mapper, 0.0, 0.0)[0], map_point(mapper, pitch, 0.0)[0],
                map_point(mapper, 0.0, -strip_width / 2.0)[1] - 14.0,
                map_point(mapper, 0.0, -strip_width / 2.0)[1] - 3.0, pitch,
                text="步距 " + format_mm(pitch, 1))
    sheet.dim_h(map_point(mapper, -feed_size / 2.0, 0.0)[0],
                map_point(mapper, feed_size / 2.0, 0.0)[0],
                map_point(mapper, 0.0, strip_width / 2.0)[1] + 10.0,
                map_point(mapper, 0.0, strip_width / 2.0)[1] + 3.0, feed_size,
                text="送料方向落料宽 " + format_mm(feed_size, 1))
    sheet.dim_v(map_point(mapper, 0.0, -cross_size / 2.0)[1],
                map_point(mapper, 0.0, cross_size / 2.0)[1],
                map_point(mapper, strip_left_model, 0.0)[0] - 16.0,
                map_point(mapper, strip_left_model, 0.0)[0], cross_size,
                text="落料长 " + format_mm(cross_size, 1))
    sheet.dim_v(map_point(mapper, strip_left_model, -strip_width / 2.0)[1],
                map_point(mapper, strip_left_model, strip_width / 2.0)[1],
                strip_left_point[0] - 16.0, strip_left_point[0], strip_width,
                text="条宽 " + format_mm(strip_width, 1))
    sheet.dim_v(map_point(mapper, strip_left_model, -strip_width / 2.0)[1],
                map_point(mapper, strip_left_model, -strip_width / 2.0 + edge)[1],
                strip_left_point[0] - 30.0, strip_left_point[0], edge,
                text="边距 " + format_mm(edge, 1))
    sheet.text("TEXT", strip_left_point[0] - 44.0,
               map_point(mapper, 0.0, 0.0)[1], "排样", 2.4, anchor="middle", rotate=90.0)
    circle_count, profile_count = ctx.opening_counts()
    if ctx.openings:
        first_profile = next((item for item in ctx.openings if item["shape"] != "circle"), None)
        if first_profile is not None:
            center = map_feature_center(mapper, finite(first_profile.get("xMm")),
                                        finite(first_profile.get("yMm")), rotate)
            sheet.leader((center[0], center[1]), (center[0] + 14.0, center[1] + 12.0),
                         (center[0] + 28.0, center[1] + 13.0),
                         opening_label(first_profile), 1.9, layer="DIM")
    sheet.view_label(box["x"] + box["w"] / 2.0, box["y"] - 2.0, "排样图",
                     "条料 " + format_mm(strip_width, 1) + " × 步距 " + format_mm(pitch, 1)
                     + " mm · " + ("双排" if rows == 2 else "单排") + " · " + str(stages)
                     + " 工位 · 开口 " + str(circle_count) + " 圆 + " + str(profile_count) + " 异形"
                     + (" · 长边横跨条宽" if rotate else ""))
    columns = [
        {"title": "项目", "width": 68},
        {"title": "数值", "width": 62, "align": "middle"},
    ]
    per1000 = finite(strip.get("materialWeightPer1000Kg"), 0.0)
    if per1000 <= 0:
        material_name = str(ctx.material).upper()
        density = 7.93 if "SUS" in material_name else (2.68 if "AL" in material_name else 7.85)
        per1000 = strip_width * pitch * thickness * density / 1000.0
    rows_data = [
        ["排样方式", "双排" if rows == 2 else "单排"],
        ["条料宽度", format_mm(strip_width, 1) + " mm"],
        ["步距", format_mm(pitch, 1) + " mm"],
        ["搭边 / 边距", format_mm(bridge, 1) + " / " + format_mm(edge, 1) + " mm"],
        ["材料利用率", format_mm(utilization, 1) + " %"],
        ["每千件条料重量", format_mm(per1000, 1) + " kg"],
        ["开口总数（圆 / 异形）", str(circle_count) + " / " + str(profile_count)
         + "（共 " + str(len(ctx.openings)) + "）"],
        ["工位数", str(stages) + "（" + ("含折弯工位" if finite((ctx.design.get("part") or {}).get("bendCount"), 0) > 0 else "冲裁工位") + "）"],
        ["工序数", str(len(ctx.design.get("processPlan", {}).get("operations") or []))],
        ["模具类型", str(ctx.design.get("dieType", {}).get("name") or "复合模")],
    ]
    sheet.draw_table(48.0, 92.0, columns, rows_data, row_height=5.0, header_height=6.0,
                     heading="排样参数", font_size=2.4)
    notes = [
        "1. 排样按规则排样生成，条宽取标准卷宽最近档；试模前须按材料宽度复核送料。",
        "2. 搭边与边距按板厚 " + format_mm(part.get("thicknessMm"), 2) + " mm 与材料 "
        + str(part.get("materialId") or "SPCC") + " 取经验值。",
        "3. 图中每个工位画出 product.openings 的全部开口：" + str(circle_count) + " 个圆孔 + "
        + str(profile_count) + " 个异形/长槽/矩形开口，异形轮廓由冲孔凸模轮廓决定。",
        "4. " + ("本件为细长展开毛坯，长边横跨条宽、短边沿送料方向步进。" if rotate
                 else "毛坯长边沿送料方向布置。")
        + "导正销孔与侧刃按连续模需要另设（本方案按 "
        + ("连续模" if mode != "none" else "复合/单工序模") + "）。",
        "5. 材料利用率 " + format_mm(utilization, 1) + " % 为几何估算，不含头尾料与废料带。",
    ]
    sheet.draw_notes_box(50.0, 282.0, 330.0, 42.0, "排样说明", notes, base_size=2.0)
    return sheet


def build_sheet_punch_die_plate(ctx, sheet_index):
    """
    03 图：凸模固定板 / 凹模板 / 凹模镶块顶面
    凹模板视图叠画镶块外框与全部开口，并增加镶块 HLR 子视图，保证 22 个端子开口可见
    """
    sheet = ctx.new_sheet(SHEET_DEFS[2], sheet_index)
    retainer = ctx.plate_by_role("punch-retainer")
    die_plate = ctx.plate_by_role("die-plate")
    width = finite(ctx.layout.get("widthMm"), 315.0)
    length = finite(ctx.layout.get("lengthMm"), 250.0)
    insert_width = finite(ctx.insert.get("wMm"), width * 0.7)
    insert_length = finite(ctx.insert.get("lMm"), length * 0.7)
    circle_count, profile_count = ctx.opening_counts()
    insert_openings = ctx.insert_openings()
    insert_holes = ctx.insert_holes()

    def hlr_or_fallback(label, shape, view, box, sub_label, dims_callback, label_y=None):
        mapper = None
        if shape is not None:
            try:
                mapper, result = draw_hlr_in_box(sheet, [shape], view, box,
                                                 label, sub_label, with_hidden=False, label_y=label_y)
                if mapper is not None:
                    ctx.hlr_used = True
                    sheet.stats["hlrMs"] += result.get("ms", 0.0)
            except Exception as exc:
                ctx.warnings.append(label + " HLR 投影失败，改用参数化绘制：" + str(exc)[:160])
        if mapper is None:
            scale, _label = fit_scale(box.get("modelWidth", width), box.get("modelLength", length),
                                      box["w"] - 20.0, box["h"] - 24.0)
            mapper = make_mapper((-box.get("modelWidth", width) / 2.0, -box.get("modelLength", length) / 2.0),
                                 (box.get("modelWidth", width) / 2.0, box.get("modelLength", length) / 2.0),
                                 box["x"] + (box["w"] - box.get("modelWidth", width) * scale) / 2.0,
                                 box["y"] + 8.0, scale)
            sheet.rect("OUTLINE", map_point(mapper, -box.get("modelWidth", width) / 2.0,
                                            -box.get("modelLength", length) / 2.0)[0],
                       map_point(mapper, -box.get("modelWidth", width) / 2.0,
                                 -box.get("modelLength", length) / 2.0)[1],
                       box.get("modelWidth", width) * scale, box.get("modelLength", length) * scale)
            dims_callback(mapper)
        return mapper

    box_retainer = {"x": 40.0, "y": 300.0, "w": 240.0, "h": 100.0,
                    "modelWidth": width, "modelLength": length}
    box_die = {"x": 314.0, "y": 300.0, "w": 240.0, "h": 100.0,
               "modelWidth": width, "modelLength": length}
    box_insert = {"x": 40.0, "y": 180.0, "w": 240.0, "h": 112.0,
                  "modelWidth": insert_width, "modelLength": insert_length}

    def plate_dims(mapper, plate_width, plate_length, prefix):
        corner = map_point(mapper, -plate_width / 2.0, -plate_length / 2.0)
        sheet.dim_h(corner[0], corner[0] + plate_width * mapper["s"],
                    corner[1] - 10.0, corner[1] - 3.0, plate_width,
                    text=prefix + "宽 " + format_mm(plate_width, 1))
        sheet.dim_v(corner[1], corner[1] + plate_length * mapper["s"],
                    corner[0] - 10.0, corner[0], plate_length,
                    text=prefix + "长 " + format_mm(plate_length, 1))

    def retainer_dims(mapper):
        plate_dims(mapper, width, length, "板")

    def die_dims(mapper):
        plate_dims(mapper, width, length, "板")

    def insert_dims(mapper):
        plate_dims(mapper, insert_width, insert_length, "镶件")

    retainer_shape = ctx.plate_shape("plate-" + str((retainer or {}).get("id") or "punch-retainer"))
    die_shape = ctx.plate_shape("plate-" + str((die_plate or {}).get("id") or "die-plate"))
    insert_shape = ctx.insert_shape()
    retainer_mapper = hlr_or_fallback("凸模固定板（HLR 真实投影）", retainer_shape, "top", box_retainer,
                                      "落料凸模型孔 / 冲孔凸模让位 / 导向孔",
                                      retainer_dims, label_y=box_retainer["y"] - 12.0)
    if retainer_mapper is not None:
        retainer_dims(retainer_mapper)
        blank_punch = ctx.blank_punch()
        if blank_punch and blank_punch.get("profile"):
            mapped = map_shape_points(retainer_mapper, blank_punch.get("profile"))
            if len(mapped) >= 3:
                sheet.polyline("PUNCH", mapped, True)
        draw_openings(sheet, retainer_mapper, [item for item in ctx.openings if item["shape"] != "circle"],
                      label_leaders=0, label_size=1.8)
        if retainer:
            sheet.text("TEXT", box_retainer["x"], box_retainer["y"] + box_retainer["h"] + 4.0,
                       "凸模固定板 t=" + format_mm(retainer.get("thicknessMm"), 1) + " mm", 2.2)

    die_mapper = hlr_or_fallback("凹模板（HLR 真实投影）", die_shape, "top", box_die,
                                 "镶件框 / 落料口 / 圆孔 / 异形开口（叠画）", die_dims,
                                 label_y=box_die["y"] - 12.0)
    if die_mapper is not None:
        die_dims(die_mapper)
        insert_corner = map_point(die_mapper, -insert_width / 2.0, -insert_length / 2.0)
        sheet.rect("OUTLINE", insert_corner[0], insert_corner[1],
                   insert_width * die_mapper["s"], insert_length * die_mapper["s"])
        drawn = draw_insert_openings(sheet, die_mapper, insert_openings, insert_holes,
                                     label_leaders=1, label_size=1.8)
        if die_plate:
            sheet.text("TEXT", box_die["x"], box_die["y"] + box_die["h"] + 4.0,
                       "凹模板 t=" + format_mm(die_plate.get("thicknessMm"), 1)
                       + " mm · 镶块开口 " + str(drawn) + " 处", 2.2)

    insert_mapper = hlr_or_fallback("凹模镶块（顶面 HLR 真实投影）", insert_shape, "top", box_insert,
                                    "落料口 + " + str(profile_count) + " 异形 + " + str(circle_count) + " 圆孔",
                                    insert_dims)
    if insert_mapper is not None:
        insert_dims(insert_mapper)
        drawn = draw_insert_openings(sheet, insert_mapper, insert_openings, insert_holes,
                                     label_leaders=3, label_size=1.8)
        sheet.text("TEXT", box_insert["x"], box_insert["y"] + box_insert["h"] + 4.0,
                   "凹模镶块 " + format_mm(insert_width, 1) + "×" + format_mm(insert_length, 1)
                   + "×" + format_mm(ctx.insert.get("thicknessMm"), 1) + " mm · 开口 " + str(drawn) + " 处",
                   2.2)

    # 开口明细表：落料口 + 圆孔分组 + 全部异形开口
    opening_rows = [["—", "落料口", format_mm(ctx.blank_length, 1) + "×" + format_mm(ctx.blank_width, 1),
                     format_mm(finite(ctx.product.get("flatAreaMm2"), 0.0), 0), "1", "落料"]]
    hole_groups = {}
    for opening in ctx.openings:
        if opening["shape"] != "circle":
            continue
        diameter = round(finite(opening.get("diameterMm")), 2)
        hole_groups[diameter] = hole_groups.get(diameter, 0) + 1
    for diameter in sorted(hole_groups):
        opening_rows.append(["—", "圆孔", "Φ" + format_mm(diameter, 2),
                             format_mm(math.pi * (diameter / 2.0) ** 2, 1),
                             str(hole_groups[diameter]), "冲孔"])
    for opening in ctx.openings:
        if opening["shape"] == "circle":
            continue
        opening_rows.append([str(opening.get("id")), str(opening.get("name")),
                             opening_label(opening).split(" ", 1)[-1],
                             format_mm(opening.get("areaMm2"), 1), "1",
                             str(opening.get("shape"))])
    opening_columns = [
        {"title": "编号", "width": 16, "align": "middle"},
        {"title": "类型", "width": 44},
        {"title": "尺寸 mm", "width": 50, "align": "middle"},
        {"title": "面积 mm²", "width": 34, "align": "end"},
        {"title": "数量", "width": 16, "align": "middle"},
        {"title": "工序", "width": 33, "align": "middle"},
    ]
    fit_columns = [{"title": "配合 / 项目", "width": 46},
                   {"title": "规格", "width": 48},
                   {"title": "公差 / 要求", "width": 54}]
    fit_rows = [
        ["导柱 / 导套", "Φ" + format_mm((ctx.guides.get("posts") or [{}])[0].get("diameterMm"), 1),
         ctx.tolerance["fit"]],
        ["销钉 / 销孔", "Φ" + format_mm((ctx.fasteners.get("upperDowels") or [{}])[0].get("diameterMm"), 1),
         "H7/m6（压入）"],
        ["落料间隙", "单边 " + format_mm(finite(ctx.design.get("clearance", {}).get("punchingMm"), 0.09), 3),
         "试模修正"],
        ["异形冲头 / 镶件", "单边 0.08–0.10", "配作"],
        ["刃口粗糙度", "—", ctx.tolerance["workingRoughness"]],
    ]
    # P4 同源：板件 features[] 汇总表 + 注记，与 3D/BOM/报告共用同一份加工计划
    feature_total = 0
    feature_rows = []
    for plate in (ctx.plates or []):
        features = plate.get("features") if isinstance(plate, dict) else None
        if not isinstance(features, list) or not features:
            continue
        counts = {}
        fits = set()
        for feature in features:
            item = feature if isinstance(feature, dict) else {}
            kind = str(item.get("kind") or "other")
            counts[kind] = counts.get(kind, 0) + 1
            if item.get("fit"):
                fits.add(str(item.get("fit")))
        feature_total += len(features)
        feature_rows.append([
            str(plate.get("name") or plate.get("id") or ""),
            " / ".join(kind + " " + str(value) for kind, value in sorted(counts.items())),
            str(len(features)),
            " / ".join(sorted(fits)) or "—",
        ])
    feature_columns = [
        {"title": "板件", "width": 54},
        {"title": "特征类型", "width": 96},
        {"title": "数量", "width": 14, "align": "middle"},
        {"title": "配合 / 公差", "width": 64},
    ]
    feature_heading = "板件加工特征（features[] 共 " + str(feature_total) + " 条）"
    feature_height = 5.5 + 5.5 + len(feature_rows) * 4.2 if feature_rows else 0.0
    fit_height_nominal = 6.0 + 6.0 + len(fit_rows) * 5.0
    gap = 8.0
    right_x = 314.0
    bottom_limit = 72.0
    cursor_top = 272.0
    opening_heading = "镶块开口明细（共 " + str(len(opening_rows)) + " 行）"
    opening_max = cursor_top - bottom_limit - fit_height_nominal - gap - (feature_height + gap if feature_rows else 0.0)
    opening_height = sheet.draw_table(right_x, cursor_top, opening_columns, opening_rows,
                                      row_height=4.8, header_height=6.0, heading=opening_heading,
                                      font_size=2.0, max_height=max(24.0, opening_max))
    cursor_top -= opening_height + gap
    fit_max = cursor_top - bottom_limit - (feature_height + gap if feature_rows else 0.0)
    fit_height = sheet.draw_table(right_x, cursor_top, fit_columns, fit_rows,
                                  row_height=5.0, header_height=6.0, heading="配合与公差",
                                  font_size=2.1, max_height=max(24.0, fit_max))
    cursor_top -= fit_height + gap
    if feature_rows:
        sheet.draw_table(right_x, cursor_top, feature_columns, feature_rows, row_height=4.2,
                         header_height=5.5, heading=feature_heading, font_size=1.9,
                         max_height=max(24.0, cursor_top - bottom_limit))
    notes = [
        "1. 凹模板视图按加工计划叠画镶块全部开口；镶块子视图用 OCP HLR 真实投影，开口形状与冲头轮廓一致。",
        "2. 本模共 " + str(len(ctx.openings)) + " 个端子开口：" + str(circle_count) + " 个圆孔 + "
        + str(profile_count) + " 个异形/长槽/矩形开口，逐件轮廓见 3d/parts 下 punch-O*.step。",
        "3. 凸模固定板、凹模板、垫板的异形让位轮廓按冲头轮廓外扩 0.2/0.3/0.5 mm 配作。",
        "4. 板上孔位/开口坐标以模具中心为原点，X 向右、Y 向上（俯视）。",
        "5. 加工前须与镶块实物、冲头轮廓和试模毛刺复核。",
        "6. 本模加工特征 " + str(feature_total) + " 条（machining-plan.plates[].features），与 3D/BOM/报告同源；逐板孔系/沉孔/螺纹/销孔/开框/导向孔见加工计划。",
    ]
    sheet.draw_notes_box(40.0, 172.0, 250.0, 60.0, "加工与配作要求", notes, base_size=2.0)
    return sheet


def build_sheet_parts_detail(ctx, sheet_index):
    """
    04 图：零件明细与技术要求，必须列出全部 kind='profile' 异形冲头，并给异形冲头 HLR 详图
    """
    sheet = ctx.new_sheet(SHEET_DEFS[3], sheet_index)
    plate_rows = []
    for plate in ctx.plates:
        plate_rows.append([str(len(plate_rows) + 1), str(plate.get("name")),
                           format_mm(plate.get("thicknessMm"), 1),
                           format_mm(plate.get("wMm"), 0) + "×" + format_mm(plate.get("lMm"), 0),
                           str(plate.get("materialId") or "Q235"),
                           str(plate.get("hardnessHRC") or "—")])
    sheet.draw_table(40.0, 405.0, [
        {"title": "序号", "width": 12, "align": "middle"},
        {"title": "名称", "width": 46},
        {"title": "厚度", "width": 22, "align": "middle"},
        {"title": "外形", "width": 56, "align": "middle"},
        {"title": "材料", "width": 32, "align": "middle"},
        {"title": "硬度 HRC", "width": 30, "align": "middle"},
    ], plate_rows, row_height=5.2, header_height=6.0, heading="模板明细", font_size=2.2)

    detail_rows = []
    blank_punch = ctx.blank_punch()
    if blank_punch is not None:
        detail_rows.append(["落料凸模", "按展开轮廓", "L" + format_mm(blank_punch.get("lengthMm"), 1),
                            "1", str(blank_punch.get("materialId") or "Cr12MoV"),
                            str(blank_punch.get("hardnessHRC") or "58-62")])
    hole_groups = {}
    for punch in ctx.hole_punches():
        diameter = round(finite(punch.get("diameterMm"), 0.0), 2)
        if diameter <= 0:
            continue
        group = hole_groups.setdefault(diameter, {"count": 0, "length": finite(punch.get("lengthMm"), 0.0),
                                                  "material": str(punch.get("materialId") or "SKD11"),
                                                  "hardness": str(punch.get("hardnessHRC") or "58-62")})
        group["count"] += int(clamp(finite(punch.get("quantity"), 1), 1, 99))
    for diameter in sorted(hole_groups):
        group = hole_groups[diameter]
        detail_rows.append(["冲孔凸模", "Φ" + format_mm(diameter, 2),
                            "L" + format_mm(group["length"], 1), str(group["count"]),
                            group["material"], group["hardness"]])
    profile_punches = ctx.profile_punches()
    for punch in profile_punches:
        detail_rows.append(["异形冲头 " + str(punch.get("shape") or ""),
                            DrawingsContext.opening_size_label(punch),
                            "L" + format_mm(punch.get("lengthMm"), 1), "1",
                            str(punch.get("materialId") or "SKD11"),
                            str(punch.get("hardnessHRC") or "58-62")])
    for index, post in enumerate((ctx.guides.get("posts") or [])[:2]):
        detail_rows.append(["导柱", "Φ" + format_mm(post.get("diameterMm"), 1),
                            "L" + format_mm(finite(post.get("z1Mm")) - finite(post.get("z0Mm")), 1),
                            "1", "20# 渗碳", "HRC58-62"])
    for index, bushing in enumerate((ctx.guides.get("bushings") or [])[:2]):
        detail_rows.append(["导套", "Φ" + format_mm(bushing.get("outerDiameterMm"), 1),
                            "L" + format_mm(finite(bushing.get("z1Mm")) - finite(bushing.get("z0Mm")), 1),
                            "1", "20# 渗碳", "HRC58-62"])
    if ctx.springs:
        detail_rows.append(["模具弹簧", "Φ" + format_mm(ctx.springs[0].get("outerDiameterMm"), 1),
                            "L" + format_mm(ctx.springs[0].get("compressedLengthMm"), 1),
                            str(len(ctx.springs)), "65Mn", "HRC45-50"])
    screws = (ctx.fasteners.get("screws") or []) + (ctx.fasteners.get("upperScrews") or [])
    if screws:
        detail_rows.append(["内六角螺钉", "M" + format_mm(screws[0].get("diameterMm"), 0),
                            "L" + format_mm(screws[0].get("lengthMm"), 0),
                            str(len(screws)), "12.9 级", "—"])
    bolts = ctx.fasteners.get("stripperBolts") or []
    if bolts:
        detail_rows.append(["卸料螺钉", "M" + format_mm(bolts[0].get("diameterMm"), 0),
                            "—", str(len(bolts)), "12.9 级", "—"])
    if ctx.insert:
        detail_rows.append(["凹模镶块", format_mm(ctx.insert.get("wMm"), 0) + "×"
                            + format_mm(ctx.insert.get("lMm"), 0),
                            "t" + format_mm(ctx.insert.get("thicknessMm"), 1), "1",
                            str(ctx.insert.get("materialId") or "Cr12MoV"),
                            str(ctx.insert.get("hardnessHRC") or "58-62")])
    max_detail_rows = 16
    display_rows = detail_rows[:max_detail_rows]
    sheet.draw_table(40.0, 355.0, [
        {"title": "名称", "width": 46},
        {"title": "规格", "width": 58, "align": "middle"},
        {"title": "尺寸", "width": 34, "align": "middle"},
        {"title": "数量", "width": 16, "align": "middle"},
        {"title": "材料", "width": 32, "align": "middle"},
        {"title": "硬度", "width": 28, "align": "middle"},
    ], display_rows, row_height=4.4, header_height=6.0,
        heading="冲头 / 标准件明细（共 " + str(len(detail_rows)) + " 行，显示前 "
                + str(len(display_rows)) + " 行；异形冲头 " + str(len(profile_punches))
                + " 件全部列入）", font_size=2.0)
    if len(detail_rows) > max_detail_rows:
        ctx.warnings.append("04 零件明细表只列前 " + str(max_detail_rows) + " 行；完整清单见 3d/parts-manifest.json")

    # 异形冲头 HLR 详图（正视 + 俯视轮廓）
    detail_punch = profile_punches[0] if profile_punches else None
    if detail_punch is not None:
        shape = ctx.plate_shape(str(detail_punch.get("id")))
        front_box = {"x": 300.0, "y": 276.0, "w": 130.0, "h": 86.0}
        top_box = {"x": 440.0, "y": 276.0, "w": 130.0, "h": 86.0}
        length = finite(detail_punch.get("lengthMm"), 60.0)
        width_value = finite(detail_punch.get("widthMm"), 30.0)
        height_value = finite(detail_punch.get("heightMm"), 12.0)
        front_mapper = None
        if shape is not None:
            try:
                front_mapper, result = draw_hlr_in_box(sheet, [shape], "front", front_box,
                                                       "异形冲头（HLR 正视）", str(detail_punch.get("name") or ""),
                                                       with_hidden=False)
                if front_mapper is not None:
                    ctx.hlr_used = True
                    sheet.stats["hlrMs"] += result.get("ms", 0.0)
            except Exception as exc:
                ctx.warnings.append("异形冲头 HLR 投影失败：" + str(exc)[:160])
        if front_mapper is None:
            ctx.synthetic_detail += 1
            scale, _label = fit_scale(width_value, length, front_box["w"] - 40, front_box["h"] - 30)
            front_mapper = make_mapper((-width_value / 2.0, 0.0), (width_value / 2.0, length),
                                       front_box["x"] + (front_box["w"] - width_value * scale) / 2.0,
                                       front_box["y"] + 14.0, scale)
            corner = map_point(front_mapper, -width_value / 2.0, 0.0)
            sheet.rect("PUNCH", corner[0], corner[1], width_value * scale, length * scale)
        if front_mapper is not None:
            bottom = map_point(front_mapper, 0.0, 0.0)
            top = map_point(front_mapper, 0.0, length)
            sheet.dim_v(bottom[1], top[1], bottom[0] + 26.0, bottom[0] + 4.0, length,
                        text="L" + format_mm(length, 1))
            sheet.dim_h(map_point(front_mapper, -width_value / 2.0, 0.0)[0],
                        map_point(front_mapper, width_value / 2.0, 0.0)[0],
                        bottom[1] - 10.0, bottom[1] - 3.0, width_value,
                        text="W" + format_mm(width_value, 1))
        top_mapper = None
        if shape is not None:
            try:
                top_mapper, result = draw_hlr_in_box(sheet, [shape], "top", top_box,
                                                     "异形冲头（HLR 俯视轮廓）",
                                                     str(detail_punch.get("shape") or ""), with_hidden=False)
                if top_mapper is not None:
                    ctx.hlr_used = True
                    sheet.stats["hlrMs"] += result.get("ms", 0.0)
            except Exception as exc:
                ctx.warnings.append("异形冲头俯视 HLR 失败：" + str(exc)[:160])
        if top_mapper is None:
            ctx.synthetic_detail += 1
            points = detail_punch.get("profile") or []
            if len(points) >= 3:
                scale, _label = fit_scale(width_value, height_value, top_box["w"] - 30, top_box["h"] - 30)
                top_mapper = make_mapper((-width_value / 2.0, -height_value / 2.0),
                                         (width_value / 2.0, height_value / 2.0),
                                         top_box["x"] + (top_box["w"] - width_value * scale) / 2.0,
                                         top_box["y"] + 14.0, scale)
                sheet.polyline("PUNCH", map_shape_points(top_mapper, points), True)
        if top_mapper is not None:
            sheet.dim_h(map_point(top_mapper, -width_value / 2.0, 0.0)[0],
                        map_point(top_mapper, width_value / 2.0, 0.0)[0],
                        map_point(top_mapper, 0.0, -height_value / 2.0)[1] - 9.0,
                        map_point(top_mapper, 0.0, -height_value / 2.0)[1] - 2.0, width_value,
                        text="W" + format_mm(width_value, 1))
            sheet.dim_v(map_point(top_mapper, 0.0, -height_value / 2.0)[1],
                        map_point(top_mapper, 0.0, height_value / 2.0)[1],
                        map_point(top_mapper, width_value / 2.0, 0.0)[0] + 10.0,
                        map_point(top_mapper, width_value / 2.0, 0.0)[0], height_value,
                        text="H" + format_mm(height_value, 1))
    else:
        # 无 profile 冲头时（纯圆孔件）仍给圆孔凸模详图与尺寸，保证 04 图有真实 DIMENSION
        hole_punch = ctx.hole_punches()[0] if ctx.hole_punches() else (ctx.punches[0] if ctx.punches else None)
        if hole_punch is not None:
            diameter = positive(hole_punch.get("diameterMm"), 8.0)
            head_diameter = positive(hole_punch.get("headDiameterMm"), diameter + 6.0)
            length = positive(hole_punch.get("lengthMm"), 60.0)
            head_height = positive(hole_punch.get("headHeightMm"), 6.0)
            detail_box = {"x": 300.0, "y": 276.0, "w": 270.0, "h": 86.0}
            scale, _label = fit_scale(head_diameter, length, detail_box["w"] - 40, detail_box["h"] - 30)
            mapper = make_mapper((-head_diameter / 2.0, 0.0), (head_diameter / 2.0, length),
                                 detail_box["x"] + (detail_box["w"] - head_diameter * scale) / 2.0,
                                 detail_box["y"] + 14.0, scale)
            shaft_left = map_point(mapper, -diameter / 2.0, 0.0)
            shaft_top = map_point(mapper, diameter / 2.0, length - head_height)
            sheet.rect("PUNCH", shaft_left[0], shaft_left[1], shaft_top[0] - shaft_left[0],
                       shaft_top[1] - shaft_left[1])
            head_left = map_point(mapper, -head_diameter / 2.0, length - head_height)
            head_top = map_point(mapper, head_diameter / 2.0, length)
            sheet.rect("PUNCH", head_left[0], head_left[1], head_top[0] - head_left[0],
                       head_top[1] - head_left[1])
            sheet.line("CENTER", shaft_left[0] - 4.0, shaft_left[1], shaft_left[0] - 4.0,
                       head_top[1] + 4.0)
            bottom = map_point(mapper, 0.0, 0.0)
            top = map_point(mapper, 0.0, length)
            sheet.dim_v(bottom[1], top[1], bottom[0] + 30.0, bottom[0] + 4.0, length,
                        text="L" + format_mm(length, 1))
            sheet.dim_h(map_point(mapper, -diameter / 2.0, 0.0)[0],
                        map_point(mapper, diameter / 2.0, 0.0)[0],
                        bottom[1] - 10.0, bottom[1] - 3.0, diameter,
                        text="Φ" + format_mm(diameter, 1))
            sheet.dim_h(map_point(mapper, -head_diameter / 2.0, length)[0],
                        map_point(mapper, head_diameter / 2.0, length)[0],
                        top[1] + 10.0, top[1] + 3.0, head_diameter,
                        text="Φ" + format_mm(head_diameter, 1))
            head_bottom_point = map_point(mapper, 0.0, length - head_height)
            sheet.dim_v(head_bottom_point[1], top[1], top[0] + 22.0, top[0] + 4.0, head_height,
                        text="h" + format_mm(head_height, 1))
            sheet.text("TEXT", detail_box["x"] + detail_box["w"] / 2.0, detail_box["y"] - 4.0,
                       "冲孔凸模（参数化详图）", 3.0, anchor="middle", bold=True)

    force = ctx.force
    sheet.draw_table(300.0, 262.0, [{"title": "项目", "width": 58},
                                    {"title": "数值", "width": 54, "align": "middle"}],
                     [["冲裁力", format_mm(force.get("shearingKn"), 1) + " kN"],
                      ["卸料力", format_mm(force.get("strippingKn"), 1) + " kN"],
                      ["总冲压力", format_mm(force.get("totalKn"), 1) + " kN"],
                      ["压力机吨位", format_mm(force.get("pressTonnageT"), 1) + " T"],
                      ["模架闭合高度", format_mm(finite(ctx.layout.get("heightMm")), 1) + " mm"]],
                     row_height=5.0, header_height=6.0, heading="冲压力与设备", font_size=2.1)
    circle_count, profile_count = ctx.opening_counts()
    notes = [
        "1. 未注公差按 " + ctx.tolerance["label"] + "；未注表面粗糙度 " + ctx.tolerance["roughness"] + "。",
        "2. 工作件（凸模、凹模镶块）淬火 " + ctx.insert_hardness() + " HRC；垫板 HRC28-32；上下模座正火。",
        "3. 本模共 " + str(len(ctx.openings)) + " 个开口：" + str(circle_count) + " 圆孔 + "
        + str(profile_count) + " 异形/长槽/矩形开口；异形冲头 " + str(len(profile_punches))
        + " 件已全部列入上表并给 HLR 详图。",
        "4. 装配后导柱导套滑动配合无卡滞，卸料板高出凹模面 " + format_mm(finite(ctx.layout.get("materialThicknessMm")), 2) + " mm。",
        "5. 试模 " + str(finite((ctx.options or {}).get("tryoutRuns"), 2))
        + " 轮，首件检查毛刺、断面质量、开口尺寸与孔位；完整零件清单见 3d/parts-manifest.json。",
        "6. 本图为参数化工程图，尺寸为参考尺寸，不是经审签的正式模具图纸；无冲压仿真、无 GD&T 公差分配与 CAM 刀路。",
    ]
    sheet.draw_notes_box(40.0, 260.0, 240.0, 150.0, "技术要求与能力边界", notes, base_size=2.0)
    return sheet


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
    parts.append("<desc>" + xml_escape("iuniva 五金模具加工图，图纸毫米坐标，图层：" + "/".join(LAYER_ORDER)
                                       + "，OCC HLR 真实投影") + "</desc>")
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
                radius = entity["r"]
                start = math.radians(entity["startDeg"])
                end = math.radians(entity["endDeg"])
                steps = max(4, int(abs(entity["endDeg"] - entity["startDeg"]) / 6.0))
                points = []
                for index in range(steps + 1):
                    angle = start + (end - start) * index / float(steps)
                    points.append((entity["cx"] + radius * math.cos(angle),
                                   entity["cy"] + radius * math.sin(angle)))
                first = points[0]
                path_parts.append("M " + svg_number(first[0]) + " " + svg_number(height - first[1]))
                for point in points[1:]:
                    path_parts.append("L " + svg_number(point[0]) + " " + svg_number(height - point[1]))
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
        raise DependencyError("需要 ezdxf 才能生成 DXF 图纸：" + str(exc))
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
    dimstyle = doc.dimstyles.add("HMOLD")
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
    for entity in sheet.entities:
        entity_type = entity["type"]
        # 尺寸/引线的 glyph 线继续跳过；glyph 文字保留，让 SVG/DXF 共用同一份文字位置
        if entity.get("glyph") and entity_type != "text":
            continue
        layer = entity["layer"]
        try:
            if entity_type == "line":
                modelspace.add_line((entity["x1"], entity["y1"]), (entity["x2"], entity["y2"]),
                                    dxfattribs={"layer": layer})
            elif entity_type == "polyline":
                modelspace.add_lwpolyline(entity["points"], close=entity["closed"],
                                          dxfattribs={"layer": layer})
            elif entity_type == "circle":
                modelspace.add_circle((entity["cx"], entity["cy"]), entity["r"],
                                      dxfattribs={"layer": layer})
            elif entity_type == "arc":
                modelspace.add_arc((entity["cx"], entity["cy"]), entity["r"],
                                   entity["startDeg"], entity["endDeg"], dxfattribs={"layer": layer})
            elif entity_type == "text":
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
    for dimension in sheet.dimensions:
        try:
            override = {}
            scale_factor = finite(dimension.get("lfac"), 1.0)
            if abs(scale_factor - 1.0) > 1e-6:
                override["dimlfac"] = scale_factor
            dim = modelspace.add_linear_dim(
                base=dimension["base"],
                p1=dimension["p1"],
                p2=dimension["p2"],
                angle=dimension["angle"],
                dimstyle="HMOLD",
                # DIMENSION 只保留几何与图层；文字由同一份 glyph TEXT 承载，避免 SVG/DXF 两套文字位置
                text="",
                override=override or None,
                dxfattribs={"layer": dimension.get("layer", "DIM")},
            )
            dim.render()
        except Exception:
            failed_dims += 1
            continue
    return doc, failed_dims


def read_dxf_stats(path):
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
        "counts": counts,
        "layerNames": sorted(layers),
        "entityCount": sum(counts.values()),
        "dimCount": counts.get("DIMENSION", 0),
        "insUnits": int(doc.header.get("$INSUNITS", 0)),
        "auditErrors": audit_errors,
        "version": doc.dxfversion,
    }


MATPLOTLIB_STATE = {"configured": False, "font": "", "warning": ""}


def configure_matplotlib():
    if MATPLOTLIB_STATE["configured"]:
        return MATPLOTLIB_STATE
    try:
        import matplotlib
        matplotlib.use("Agg")
        from matplotlib import font_manager
    except ImportError as exc:
        raise DependencyError("需要 matplotlib 才能把 DXF 渲染成 PDF/PNG：" + str(exc))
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


def check_svg_text(path):
    try:
        with open(path, "r", encoding="utf-8") as handle:
            text = handle.read()
    except Exception:
        return {"ok": False, "hasScript": False, "bytes": 0}
    lowered = text.lower()
    return {
        "ok": "<svg" in lowered and "</svg>" in lowered,
        "hasScript": "<script" in lowered or "javascript:" in lowered,
        "hasExternal": "xlink:href" in lowered or "<?xml-stylesheet" in lowered,
        "bytes": len(text.encode("utf-8")),
    }


def check_pdf_page(path, expected_width_mm, expected_height_mm):
    try:
        import fitz

        document = fitz.open(path)
        page = document[0]
        width_pt = float(page.rect.width)
        height_pt = float(page.rect.height)
        document.close()
        width_mm = width_pt * MM_PER_PT
        height_mm = height_pt * MM_PER_PT
        return {
            "checked": True,
            "ok": abs(width_mm - expected_width_mm) <= 3.0 and abs(height_mm - expected_height_mm) <= 3.0,
            "widthMm": round_to(width_mm, 1),
            "heightMm": round_to(height_mm, 1),
        }
    except ImportError:
        return {"checked": False, "ok": True, "note": "缺少 PyMuPDF，跳过 PDF 页幅检查"}
    except Exception as exc:
        return {"checked": False, "ok": False, "note": str(exc)[:120]}


def check_png(path):
    try:
        size = os.path.getsize(path)
    except Exception:
        return {"ok": False, "bytes": 0}
    return {"ok": size > 2000, "bytes": size}


def render_dpi_of(sheet):
    if sheet.sheet_size in ("A0", "A1"):
        return 90
    if sheet.sheet_size == "A2":
        return 105
    return 125


def write_sheet_outputs(ctx, sheet, formats):
    # P2 标注求解：移动尺寸文字/视图标题/引线标签，再汇总排版告警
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
        document, failed_dims = build_dxf(sheet)
    except DependencyError:
        raise
    except Exception as exc:
        raise DrawingsError("DXF 构造失败：" + str(exc)[:200])
    if failed_dims:
        ctx.warnings.append("图纸 " + sheet.id + " 有 " + str(failed_dims) + " 个标注实体渲染失败，已保留引线文本")
    try:
        document.saveas(dxf_path)
        make_dxf_deterministic(dxf_path)
    except Exception as exc:
        raise DrawingsError("DXF 写入失败：" + str(exc)[:200])
    timings["dxfMs"] = (time.time() - started) * 1000.0
    started = time.time()
    try:
        write_svg(sheet, svg_path)
    except Exception as exc:
        ctx.warnings.append("图纸 " + sheet.id + " 的 SVG 生成失败：" + str(exc)[:160])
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
            ctx.warnings.append("图纸 " + sheet.id + " 的 PDF/PNG 渲染失败：" + str(exc)[:200])
            try:
                import matplotlib.pyplot as plt
                plt.close("all")
            except Exception:
                pass
        timings["renderMs"] = (time.time() - started) * 1000.0
        if os.path.isfile(pdf_path) and os.path.getsize(pdf_path) > 400:
            pdf_result = check_pdf_page(pdf_path, sheet.width_mm, sheet.height_mm)
            if pdf_result.get("checked") and not pdf_result.get("ok"):
                ctx.warnings.append("图纸 " + sheet.id + " 的 PDF 页幅与 " + sheet.sheet_size + " 不符")
        elif "pdf" in formats:
            ctx.warnings.append("图纸 " + sheet.id + " 没有生成有效 PDF")
        if os.path.isfile(png_path):
            png_result = check_png(png_path)
            if not png_result.get("ok"):
                ctx.warnings.append("图纸 " + sheet.id + " 的 PNG 体积过小")
        elif "png" in formats:
            ctx.warnings.append("图纸 " + sheet.id + " 没有生成有效 PNG")
    stats = {}
    try:
        stats = read_dxf_stats(dxf_path)
    except Exception as exc:
        ctx.warnings.append("图纸 " + sheet.id + " 的 DXF 回读失败：" + str(exc)[:160])
    dim_count = stats.get("dimCount", len(sheet.dimensions))
    if dim_count < 4:
        ctx.warnings.append("图纸 " + sheet.id + " 的真实 DIMENSION 实体只有 " + str(dim_count)
                            + " 个（要求 ≥ 4）")
    missing_layers = [name for name in ("FRAME", "TITLE", "DIM") if name not in stats.get("layerNames", [])]
    if missing_layers:
        ctx.warnings.append("图纸 " + sheet.id + " 缺少图层：" + "/".join(missing_layers))
    if stats.get("insUnits") != 4:
        ctx.warnings.append("图纸 " + sheet.id + " 的 $INSUNITS 不是 4（毫米）")
    svg_result = check_svg_text(svg_path) if os.path.isfile(svg_path) else {"ok": False}
    if not svg_result.get("ok"):
        ctx.warnings.append("图纸 " + sheet.id + " 的 SVG 校验未通过")
    if svg_result.get("hasScript"):
        ctx.warnings.append("图纸 " + sheet.id + " 的 SVG 含脚本，已标记为不合规")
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
        "entityCount": int(stats.get("entityCount", len(sheet.entities))),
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


def build_report(ctx, entries, details, timings, started_at):
    total_dims = sum(entry["dimCount"] for entry in entries)
    total_entities = sum(entry["entityCount"] for entry in entries)
    layers_ok = all("FRAME" in detail["layerNames"] and "TITLE" in detail["layerNames"]
                    and "DIM" in detail["layerNames"] for detail in details)
    pdf_ok = all((detail["pdf"] or {}).get("ok") for detail in details if detail["pdf"])
    svg_ok = all(detail["svgNoScript"] for detail in details)
    layout_warnings = sum(len((detail.get("layout") or {}).get("warnings") or []) for detail in details)
    layout_clipped = sum(int(((detail.get("layout") or {}).get("stats") or {}).get("clipped", 0))
                         for detail in details)
    layout_reserved_overlaps = sum(int(((detail.get("layout") or {}).get("stats") or {}).get("reservedOverlaps", 0))
                                   for detail in details)
    layout_ok = all(isinstance((detail.get("layout") or {}).get("warnings"), list) for detail in details)
    return {
        "schema": SCHEMA_REPORT,
        "detail": "machining",
        "coordinate": {"origin": "lower-shoe-bottom-die-center", "zUp": True, "units": "mm"},
        "sources": {
            "design": bool(ctx.design),
            "machiningPlan": ctx.plan_path or None,
            "partsDir": ctx.parts_dir or None,
            "assemblyStep": ctx.assembly_step_path or None,
            "partsUsed": sorted(set(ctx.used_parts)),
            "syntheticPlates": ctx.synthetic_plates,
            "syntheticDetails": ctx.synthetic_detail,
            "hlrUsed": ctx.hlr_used,
            "hlrEngine": "OCP HLRBRep（可见线 VCompound + 轮廓线 OutLineVCompound）",
        },
        "sheets": details,
        "totals": {
            "sheets": len(entries),
            "dimensionEntities": total_dims,
            "entities": total_entities,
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
            "layoutOk": layout_ok,
            "layoutWarnings": layout_warnings,
            "layoutClipped": layout_clipped,
            "layoutReservedOverlaps": layout_reserved_overlaps,
            "svgNoScriptNote": "SVG 为自绘矢量，无 script、无外链、无 foreignObject",
        },
        "materials": {
            "part": ctx.material,
            "insert": ctx.insert.get("materialName") or ctx.insert.get("materialId") or "Cr12MoV",
            "hardness": {"insert": ctx.insert_hardness()},
        },
        "precision": {"id": ctx.precision, "label": ctx.tolerance["label"], "bands": ctx.tolerance},
        "timings": {
            "loadMs": round_to(timings.get("loadMs", 0.0), 1),
            "buildMs": round_to(timings.get("buildMs", 0.0), 1),
            "writeMs": round_to(timings.get("writeMs", 0.0), 1),
            "hlrMs": round_to(timings.get("hlrMs", 0.0), 1),
            "totalMs": round_to((time.time() - started_at) * 1000.0, 1),
        },
        "warnings": list(ctx.warnings),
        "boundaries": list(BOUNDARIES),
    }


def run_drawings(request):
    """
    生成 4 张加工图，返回契约结构
    """
    started_at = time.time()
    ensure_ocp()
    ctx = DrawingsContext(request)
    load_ms = (time.time() - started_at) * 1000.0
    formats = request.get("formats") if isinstance(request.get("formats"), list) else []
    formats = [str(item).lower() for item in formats] or ["dxf", "svg", "pdf", "png"]
    builders = [
        ("01-die-assembly", lambda: build_sheet_assembly(ctx, 1)),
        ("02-strip-layout", lambda: build_sheet_strip(ctx, 2)),
        ("03-punch-die-plate", lambda: build_sheet_punch_die_plate(ctx, 3)),
        ("04-parts-detail", lambda: build_sheet_parts_detail(ctx, 4)),
    ]
    build_started = time.time()
    sheets = []
    for sheet_id, builder in builders:
        if ctx.budget_left() < 20.0:
            ctx.warnings.append("2D 图纸时间预算不足，跳过剩余图幅：" + sheet_id)
            break
        try:
            sheets.append(builder())
        except DrawingsError as exc:
            ctx.warnings.append("图纸 " + sheet_id + " 生成失败：" + str(exc)[:220])
        except Exception as exc:
            ctx.warnings.append("图纸 " + sheet_id + " 生成异常：" + str(exc)[:220])
    build_ms = (time.time() - build_started) * 1000.0
    if not sheets:
        raise DrawingsError("4 张加工图全部生成失败：" + "；".join(ctx.warnings[-3:]))
    write_started = time.time()
    entries = []
    details = []
    timings = {"loadMs": load_ms, "buildMs": build_ms, "writeMs": 0.0,
               "hlrMs": sum(sheet.stats.get("hlrMs", 0.0) for sheet in sheets)}
    for sheet in sheets:
        try:
            entry, detail, sheet_timings = write_sheet_outputs(ctx, sheet, formats)
        except DependencyError:
            raise
        except Exception as exc:
            ctx.warnings.append("图纸 " + sheet.id + " 落盘失败：" + str(exc)[:220])
            continue
        entries.append(entry)
        details.append(detail)
    timings["writeMs"] = (time.time() - write_started) * 1000.0
    if not entries:
        raise DrawingsError("4 张加工图全部落盘失败：" + "；".join(ctx.warnings[-3:]))
    if ctx.synthetic_plates:
        ctx.warnings.append("有 " + str(ctx.synthetic_plates) + " 块模板没有匹配到逐件 STEP，"
                            "总装图按参数化轮廓绘制（孔系可见性下降）")
    if ctx.synthetic_detail:
        ctx.warnings.append("有 " + str(ctx.synthetic_detail) + " 个冲头没有匹配到逐件 STEP，明细图按参数化轮廓绘制")
    report = build_report(ctx, entries, details, timings, started_at)
    if len(entries) < len(builders):
        report["warnings"].append("只生成了 " + str(len(entries)) + " / " + str(len(builders)) + " 张图纸")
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
        print("用法：hmold_drawings.py --input request.json --output result.json", file=sys.stderr)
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
    notify("加工图：" + ("成功 " + str(len(result.get("sheets") or [])) + " 张" if result.get("ok")
                        else str(result.get("error"))))
    return code


if __name__ == "__main__":
    sys.exit(main())
