"""
模具加工图 L3：真实 HLR 投影、ezdxf 尺寸实体与 SVG/PDF/PNG 输出

读取 design、machining-plan.json 与逐件 STEP，用 OCC HLRBRep 做真实投影后生成 5 张加工图：
总装（A1）、型腔镶件（A2）、型芯镶件（A2）、顶针布置（A3）、冷却水路（A3）。
每张图同时输出 R2010 DXF（含真实 DIMENSION 实体与工程图层）、无脚本 SVG、PDF 与 PNG。

协议
    python3 mold_drawings_l3.py --input request.json --output result.json
    request:  { name, design, analysis, options, machiningPlanPath, partsDir, assemblyStepPath,
                outDir, formats, timeoutMs }
    result:   { ok, sheets, report, warnings, error }
    退出码 0 成功 / 1 可读错误 / 2 依赖缺失
"""
import json
import math
import os
import sys
import time
import traceback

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

SCHEMA_REPORT = "fabbox-mold/drawings-report/v1"
EXIT_OK = 0
EXIT_ERROR = 1
EXIT_DEPENDENCY = 2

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
    "本图纸为 L3-A 加工级几何与投影结果，由 OCC HLR 真实投影生成，不是示意线条",
    "未做模流、冷却、翘曲仿真与结构强度校核，流道/水路/顶出布置需在正式模具设计阶段复核",
    "未做 GD&T 公差分配、电极设计与 CAM 刀路，图中的公差带仅为工艺参考值",
    "图中尺寸取自设计参数与逐件实体，加工前须与模架标准件实物、注塑机接口尺寸核对",
]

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


def clamp(value, minimum, maximum):
    return max(minimum, min(maximum, value))


def round_to(value, digits=1):
    factor = 10 ** int(digits)
    return math.floor(finite(value) * factor + (0.5 if finite(value) >= 0 else -0.5)) / factor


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
        raise DependencyError("需要 OCP（cadquery 的 OCP 绑定）才能做 HLR 投影与实体剖切：" + OCP_ERROR)


def make_axis(view):
    """
    返回 HLR 投影坐标系：屏幕 x 向右、y 向上，Z 轴为观察方向
    """
    ensure_ocp()
    if view == "front":
        return gp_Ax2(gp_Pnt(0.0, 0.0, 0.0), gp_Dir(0.0, -1.0, 0.0), gp_Dir(1.0, 0.0, 0.0))
    if view == "top":
        return gp_Ax2(gp_Pnt(0.0, 0.0, 0.0), gp_Dir(0.0, 0.0, 1.0), gp_Dir(1.0, 0.0, 0.0))
    if view == "side":
        return gp_Ax2(gp_Pnt(0.0, 0.0, 0.0), gp_Dir(1.0, 0.0, 0.0), gp_Dir(0.0, 1.0, 0.0))
    raise DrawingsError("未知投影视图：" + str(view))


def load_step_shape(path):
    """
    读取 STEP 的首个转移根实体
    """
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
    algo = HLRBRep_Algo()
    for shape in shapes:
        algo.Add(shape)
    algo.Projector(HLRAlgo_Projector(make_axis(view)))
    algo.Update()
    algo.Hide()
    hlr_shapes = HLRBRep_HLRToShape(algo)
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
        height = 56.0
        self.title_block = {
            "x": self.frame["right"] - width,
            "y": self.frame["bottom"],
            "w": width,
            "h": height,
        }
        self.entities = []
        self.dimensions = []
        # 当前视图比例，标注实体用 dimlfac 还原真实模型尺寸
        self.active_scale = 1.0
        self.stats = {
            "lines": 0,
            "circles": 0,
            "texts": 0,
            "dims": 0,
            "hatchSegments": 0,
            "views": 0,
            "visibleEdges": 0,
            "hiddenEdges": 0,
            "hlrMs": 0.0,
        }
        self.notes = []

    def emit(self, entity):
        self.entities.append(entity)

    def line(self, layer, x1, y1, x2, y2, glyph=False):
        if not all(math.isfinite(value) for value in (x1, y1, x2, y2)):
            return
        self.stats["lines"] += 1
        self.emit({"type": "line", "layer": layer, "x1": x1, "y1": y1, "x2": x2, "y2": y2, "glyph": glyph})

    def polyline(self, layer, points, closed=False, glyph=False):
        clean = []
        for point in points or []:
            if len(point) < 2 or not all(math.isfinite(value) for value in (point[0], point[1])):
                continue
            if clean and abs(clean[-1][0] - point[0]) < 1e-4 and abs(clean[-1][1] - point[1]) < 1e-4:
                continue
            clean.append((float(point[0]), float(point[1])))
        if len(clean) < 2:
            return
        self.stats["lines"] += 1
        self.emit({"type": "polyline", "layer": layer, "points": clean, "closed": bool(closed), "glyph": glyph})

    def rect(self, layer, x, y, width, height, glyph=False):
        self.polyline(layer, [(x, y), (x + width, y), (x + width, y + height), (x, y + height)], True, glyph)

    def circle(self, layer, cx, cy, radius, glyph=False):
        if not all(math.isfinite(value) for value in (cx, cy, radius)) or radius <= 0:
            return
        self.stats["circles"] += 1
        self.emit({"type": "circle", "layer": layer, "cx": cx, "cy": cy, "r": radius, "glyph": glyph})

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

    def text(self, layer, x, y, value, size=2.5, anchor="start", bold=False, rotate=0.0, color=None, glyph=False):
        content = str(value if value is not None else "")
        if content == "" or not all(math.isfinite(number) for number in (x, y)):
            return
        self.stats["texts"] += 1
        self.emit({"type": "text", "layer": layer, "x": x, "y": y, "text": content,
                   "size": clamp(finite(size, 2.5), 1.2, 40.0), "anchor": anchor,
                   "bold": bool(bold), "rotate": finite(rotate), "color": color, "glyph": glyph})

    def arrow_head(self, x, y, dx, dy, size=1.5, layer="DIM"):
        length = finite(size, 1.5)
        norm = math.hypot(dx, dy)
        if norm < 1e-6:
            return
        ux = dx / norm
        uy = dy / norm
        px = -uy
        py = ux
        self.line(layer, x, y, x - ux * length + px * length * 0.32, y - uy * length + py * length * 0.32, glyph=True)
        self.line(layer, x, y, x - ux * length - px * length * 0.32, y - uy * length - py * length * 0.32, glyph=True)

    def dim_h(self, x1, x2, base_y, ref_y, value, text=None, size=3.5, layer="DIM"):
        """
        水平尺寸：真实 DIMENSION 实体 + SVG 用图元
        """
        left = min(x1, x2)
        right = max(x1, x2)
        direction = 1.0 if base_y >= ref_y else -1.0
        gap = 1.0
        over = 1.8
        self.line(layer, left, ref_y + direction * gap, left, base_y + direction * over, glyph=True)
        self.line(layer, right, ref_y + direction * gap, right, base_y + direction * over, glyph=True)
        self.line(layer, left, base_y, right, base_y, glyph=True)
        self.arrow_head(left, base_y, -1.0, 0.0, 1.4, layer)
        self.arrow_head(right, base_y, 1.0, 0.0, 1.4, layer)
        label = text if text is not None else format_mm(value)
        self.text(layer, (left + right) / 2.0, base_y + direction * 1.7, label, size, anchor="middle", glyph=True)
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
        self.line(layer, base_x, bottom, base_x, top, glyph=True)
        self.arrow_head(base_x, bottom, 0.0, -1.0, 1.4, layer)
        self.arrow_head(base_x, top, 0.0, 1.0, 1.4, layer)
        label = text if text is not None else format_mm(value)
        self.text(layer, base_x + direction * 1.6, (bottom + top) / 2.0, label, size,
                  anchor="middle", rotate=90.0, glyph=True)
        self.stats["dims"] += 1
        self.dimensions.append({
            "layer": layer, "angle": 90.0, "p1": (ref_x, bottom), "p2": (ref_x, top),
            "base": (base_x, (bottom + top) / 2.0), "text": label,
            "lfac": 1.0 / self.active_scale if self.active_scale > 0 else 1.0,
        })

    def leader(self, from_point, elbow, to_point, label, size=2.3, layer="DIM"):
        self.line(layer, from_point[0], from_point[1], elbow[0], elbow[1], glyph=True)
        self.line(layer, elbow[0], elbow[1], to_point[0], to_point[1], glyph=True)
        self.arrow_head(from_point[0], from_point[1], elbow[0] - from_point[0], elbow[1] - from_point[1], 1.4, layer)
        anchor = "start" if to_point[0] >= elbow[0] else "end"
        self.text(layer, to_point[0] + (0.6 if anchor == "start" else -0.6), to_point[1] - 1.0,
                  label, size, anchor=anchor)

    def hatch(self, loops, spacing=2.5, angle=45.0, layer="HATCH"):
        segments = hatch_segments(loops, spacing, angle)
        for x1, y1, x2, y2 in segments:
            self.line(layer, x1, y1, x2, y2)
        self.stats["hatchSegments"] += len(segments)
        return len(segments)

    def draw_frame(self):
        frame = self.frame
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
            self.text("FRAME", x, frame["bottom"] + 1.4, str(index + 1), 2.6, anchor="middle")
        for index in range(1, rows):
            y = frame["bottom"] + span_y * index / rows
            self.line("FRAME", frame["left"], y, frame["left"] - 4.0, y)
            self.line("FRAME", frame["right"], y, frame["right"] + 4.0, y)
        for index in range(rows):
            y = frame["bottom"] + span_y * (index + 0.5) / rows
            label = letters[index] if index < len(letters) else str(index + 1)
            self.text("FRAME", frame["left"] - 2.0, y - 1.0, label, 2.6, anchor="middle")
            self.text("FRAME", frame["right"] + 2.0, y - 1.0, label, 2.6, anchor="middle")
        middle_x = (frame["left"] + frame["right"]) / 2.0
        middle_y = (frame["bottom"] + frame["top"]) / 2.0
        self.line("FRAME", middle_x, frame["top"], middle_x, frame["top"] + 5.0)
        self.line("FRAME", middle_x, frame["bottom"], middle_x, frame["bottom"] - 5.0)
        self.line("FRAME", frame["left"], middle_y, frame["left"] - 5.0, middle_y)
        self.line("FRAME", frame["right"], middle_y, frame["right"] + 5.0, middle_y)

    def draw_title_block(self, meta):
        block = self.title_block
        row_height = block["h"] / 4.0
        self.rect("TITLE", block["x"], block["y"], block["w"], block["h"])
        for index in range(1, 4):
            y = block["y"] + row_height * index
            self.line("TITLE", block["x"], y, block["x"] + block["w"], y)

        def cell(x, y, width, label, value, value_size, bold=False):
            inner = 1.4
            if label:
                self.text("TITLE", x + inner, y + row_height - 1.2, clip_text(label, width - inner * 2.0, 2.1), 2.1)
            if value in (None, ""):
                return
            size = clamp(finite(value_size, 3.2), 2.0, 7.0)
            fitted = fit_text_size(str(value), width - inner * 2.0, size)
            self.text("TITLE", x + inner, y + 2.6, clip_text(value, width - inner * 2.0, fitted), fitted, bold=bold)

        name_width = block["w"] * 0.56
        cell(block["x"], block["y"] + row_height * 3.0, name_width, "名称 / TITLE", meta.get("title"), 5.0, True)
        self.line("TITLE", block["x"] + name_width, block["y"] + row_height * 3.0, block["x"] + name_width,
                  block["y"] + block["h"])
        cell(block["x"] + name_width, block["y"] + row_height * 3.0, block["w"] - name_width,
             "图样代号 / DWG NO", meta.get("drawingNo"), 4.0)

        def row_cells(row_index, cells):
            y = block["y"] + row_height * row_index
            cursor = block["x"]
            for item in cells:
                width = block["w"] * item["fraction"]
                self.line("TITLE", cursor, y, cursor, y + row_height)
                cell(cursor, y, width, item["label"], item.get("value"), item.get("size", 2.9))
                cursor += width

        row_cells(2, [
            {"fraction": 0.14, "label": "设计 / DESIGN", "value": meta.get("designer")},
            {"fraction": 0.14, "label": "审核 / CHECK", "value": meta.get("checker")},
            {"fraction": 0.14, "label": "工艺 / PROCESS", "value": meta.get("process")},
            {"fraction": 0.14, "label": "标准化 / STD", "value": meta.get("standardizer")},
            {"fraction": 0.14, "label": "批准 / APPROVE", "value": meta.get("approver")},
            {"fraction": 0.30, "label": "日期 / DATE", "value": meta.get("date")},
        ])
        row_cells(1, [
            {"fraction": 0.34, "label": "材料 / MATERIAL", "value": meta.get("material"), "size": 3.0},
            {"fraction": 0.14, "label": "重量 / WEIGHT", "value": meta.get("weight"), "size": 3.0},
            {"fraction": 0.18, "label": "比例 / SCALE", "value": meta.get("scale"), "size": 3.4},
            {"fraction": 0.17, "label": "共 张 / TOTAL", "value": str(meta.get("sheetTotal")), "size": 3.0},
            {"fraction": 0.17, "label": "第 张 / SHEET", "value": str(meta.get("sheetIndex")), "size": 3.0},
        ])
        row_cells(0, [
            {"fraction": 0.56, "label": "单位名称 / COMPANY", "value": meta.get("company"), "size": 3.2},
            {"fraction": 0.24, "label": "阶段标记 / STAGE", "value": meta.get("stage"), "size": 3.0},
            {"fraction": 0.20, "label": "版本 / REV", "value": meta.get("revision"), "size": 3.0},
        ])

    def draw_notes_box(self, x, y_top, width, height, heading, notes, base_size=2.6):
        self.rect("TITLE", x, y_top - height, width, height)
        self.text("TEXT", x + 2.0, y_top - 5.0, heading, 3.1, bold=True)
        size = finite(base_size, 2.6)
        cursor = y_top - 11.0
        max_width = width - 4.0
        lines = []
        for note in notes or []:
            lines.extend(wrap_text(note, max_width, size))
        for item in lines:
            if cursor < y_top - height + 2.4:
                break
            self.text("TEXT", x + 2.0, cursor, item, size)
            cursor -= size * 1.85

    def draw_table(self, x, y_top, columns, rows, row_height=5.0, header_height=6.0,
                   heading="", layer="BOM", font_size=2.3):
        total_width = sum(finite(column.get("width", 20.0)) for column in columns)
        cursor = y_top
        if heading:
            self.rect(layer, x, cursor - header_height, total_width, header_height)
            self.text(layer, x + 2.0, cursor - header_height + 1.6, heading, font_size + 0.5, bold=True)
            cursor -= header_height
        body_height = header_height + len(rows) * row_height
        self.rect(layer, x, cursor - body_height, total_width, body_height)
        cell_x = x
        for index, column in enumerate(columns):
            width = finite(column.get("width", 20.0))
            if index > 0:
                self.line(layer, cell_x, cursor, cell_x, cursor - body_height)
            title = clip_text(column.get("title", ""), width - 1.4, font_size)
            self.text(layer, cell_x + width / 2.0, cursor - header_height + 1.7, title, font_size,
                      anchor="middle", bold=True)
            cell_x += width
        self.line(layer, x, cursor - header_height, x + total_width, cursor - header_height)
        for row_index, row in enumerate(rows):
            row_top = cursor - header_height - row_index * row_height
            self.line(layer, x, row_top - row_height, x + total_width, row_top - row_height)
            cell_x = x
            for column_index, column in enumerate(columns):
                width = finite(column.get("width", 20.0))
                value = row[column_index] if column_index < len(row) else ""
                if value not in (None, ""):
                    align = column.get("align", "start")
                    anchor = "middle" if align == "middle" else ("end" if align == "end" else "start")
                    if anchor == "middle":
                        text_x = cell_x + width / 2.0
                    elif anchor == "end":
                        text_x = cell_x + width - 1.2
                    else:
                        text_x = cell_x + 1.2
                    fitted = fit_text_size(str(value), width - 2.0, font_size)
                    self.text(layer, text_x, row_top - row_height + 1.7,
                              clip_text(value, width - 2.0, fitted), fitted, anchor=anchor)
                cell_x += width
        return body_height

    def view_label(self, x, y, label, sub_label="", size=3.4):
        self.text("TEXT", x, y, label, size, anchor="middle", bold=True)
        if sub_label:
            self.text("TEXT", x, y - 4.4, sub_label, 2.4, anchor="middle")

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
        "<desc>" + xml_escape("Fabbox 模具加工图，图纸毫米坐标，图层：" + "/".join(LAYER_ORDER))
        + "，OCC HLR 真实投影</desc>"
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
    for entity in sheet.entities:
        if entity.get("glyph"):
            continue
        entity_type = entity["type"]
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
                dimstyle="MOLD",
                text=dimension.get("text", "<>"),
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



SCALE_CHOICES = [
    (1.0, "1:1"),
    (1.0 / 1.5, "1:1.5"),
    (0.5, "1:2"),
    (1.0 / 2.5, "1:2.5"),
    (0.4, "1:2.5"),
    (0.25, "1:4"),
    (0.2, "1:5"),
    (0.1, "1:10"),
]


def fit_scale(model_width, model_height, box_width, box_height):
    """
    从标准比例里挑一个能放进视图框的最大比例
    """
    width = max(1.0, finite(model_width, 1.0))
    height = max(1.0, finite(model_height, 1.0))
    for scale, label in SCALE_CHOICES:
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
        self.deadline = time.time() + clamp(
            finite(self.request.get("timeoutMs"), DEFAULT_TIMEOUT_MS), 20000.0, DEFAULT_TIMEOUT_MS
        ) / 1000.0
        self.name = str(self.request.get("name") or "mold")
        self.out_dir = os.path.abspath(str(self.request.get("outDir") or ""))
        if not self.out_dir:
            raise DrawingsError("缺少输出目录 outDir")
        ensure_directory(self.out_dir)
        self.design = self.request.get("design") if isinstance(self.request.get("design"), dict) else {}
        if not self.design:
            raise DrawingsError("缺少模具设计方案 design，无法生成加工图")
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
                self.warnings.append("加工计划读取失败：" + str(exc)[:160])
        if not self.plan:
            self.plan = self.fallback_plan()
            self.warnings.append("没有可用的加工计划（machining-plan.json），图纸几何按设计参数推导")
        self.manifest = self.load_manifest()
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
        self.tolerance = TOLERANCE_BANDS[self.precision]
        self.material = self.material_label()
        self.drawing_prefix = slugify(self.design.get("product", {}).get("name") or self.name)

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
            self.warnings.append("逐件 STEP 清单读取失败：" + str(exc)[:160])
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
        weight = finite(self.design.get("moldBase", {}).get("weightKg"), 0.0)
        return "%s kg" % format_int(weight) if weight > 0 else "—"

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
                    "zBottomMm": finite(plate.get("zBottomMm"), 0.0),
                    "zTopMm": finite(plate.get("zTopMm"), finite(plate.get("thicknessMm"), 25.0)),
                    "thicknessMm": finite(plate.get("thicknessMm"),
                                          finite(plate.get("zTopMm"), 0.0) - finite(plate.get("zBottomMm"), 0.0)),
                    "widthMm": finite(plate.get("widthMm"), self.mold_size()[0]),
                    "lengthMm": finite(plate.get("lengthMm"), self.mold_size()[1]),
                    "material": str(plate.get("material") or self.material),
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
                    "outerDiaMm": finite(item.get("outerDiaMm"), 30.0),
                    "lengthMm": finite(item.get("lengthMm"), 40.0),
                    "headDiaMm": finite(item.get("headDiaMm"), 40.0),
                    "headThicknessMm": finite(item.get("headThicknessMm"), 10.0),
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
        if isinstance(segments, list) and segments:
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
            "widthMm": finite(gate.get("widthMm"), 6.0),
            "depthMm": finite(gate.get("depthMm"), 2.5),
            "landMm": finite(gate.get("landMm"), 1.5),
        }]

    def default_gate_point(self):
        footprint = self.product_footprint()
        return (footprint[0] / 2.0, 0.0)

    def product_footprint(self):
        product = self.design.get("product", {})
        length = finite(product.get("lengthMm"), 100.0)
        width = finite(product.get("widthMm"), 80.0)
        instances = self.design.get("cavity", {}).get("instances") or []
        if instances:
            max_x = 0.0
            max_y = 0.0
            for item in instances:
                max_x = max(max_x, abs(finite(item.get("cxMm"))))
                max_y = max(max_y, abs(finite(item.get("cyMm"))))
            length = max(length, 2.0 * max_x + length * 0.5)
            width = max(width, 2.0 * max_y + width * 0.5)
        return (length, width)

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
        item = self.plan.get("sprueBushing") if isinstance(self.plan.get("sprueBushing"), dict) else {}
        top_plate = self.plate_by_role("clamp") or (self.plate_stack()[-1] if self.plate_stack() else None)
        top_z = top_plate["zTopMm"] if top_plate else 65.0
        length = finite(item.get("lengthMm"), 50.0)
        return {
            "outerDiaMm": finite(item.get("outerDiaMm"), 24.0),
            "boreMm": finite(item.get("boreMm"), 16.0),
            "flangeDiaMm": finite(item.get("flangeDiaMm"), 40.0),
            "flangeThicknessMm": finite(item.get("flangeThicknessMm"), 10.0),
            "lengthMm": length,
            "topZmm": top_z,
            "bottomZmm": top_z - length,
        }

    def locating_ring(self):
        item = self.plan.get("locatingRing") if isinstance(self.plan.get("locatingRing"), dict) else {}
        plates = self.plate_stack()
        bottom_z = plates[0]["zBottomMm"] if plates else -220.0
        top_z = plates[-1]["zTopMm"] if plates else 65.0
        thickness = finite(item.get("thicknessMm"), 12.0)
        center = item.get("center") if isinstance(item.get("center"), dict) else {}
        center_z = finite(center.get("zMm"), None)
        if center_z is None or abs(center_z - bottom_z) <= 1.0:
            bottom = bottom_z - thickness
        elif abs(center_z - top_z) <= 1.0:
            # 定位圈装在定模顶面，圈体嵌进面板厚度内
            bottom = top_z - thickness
        else:
            bottom = center_z - thickness / 2.0
        bottom = clamp(bottom, bottom_z - thickness, top_z - thickness)
        return {
            "outerDiaMm": finite(item.get("outerDiaMm"), 100.0),
            "innerDiaMm": finite(item.get("innerDiaMm"), 40.0),
            "thicknessMm": thickness,
            "bottomZmm": bottom,
        }

    def standard_parts(self):
        items = self.design.get("standardParts") or []
        return [item for item in items if isinstance(item, dict)]

    def fallback_plan(self):
        width, length, _height = (finite(self.design.get("moldBase", {}).get("wMm"), 200.0),
                                  finite(self.design.get("moldBase", {}).get("lMm"), 250.0),
                                  finite(self.design.get("moldBase", {}).get("heightMm"), 285.0))
        return {
            "schema": "fabbox-mold/machining/v1",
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
        """
        for candidate in candidates:
            if not candidate:
                continue
            key = str(candidate)
            if key in self.manifest:
                return self.manifest[key]
        return None

    def load_solid(self, path):
        if not path:
            return None
        if path in self.solid_cache:
            return self.solid_cache[path]
        shape = None
        try:
            shape = load_step_shape(path)
        except Exception as exc:
            self.warnings.append("零件 STEP 读取失败（" + os.path.basename(path) + "）：" + str(exc)[:120])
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
        candidates = [plate["id"], plate["id"].replace("-", "_"), plate["role"] + "-plate"]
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
        candidates = [insert["id"], insert["kind"], insert["kind"] + "-insert"]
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
            entry = self.find_part(["product"])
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
            self.warnings.append("HLR 投影失败（" + str(key) + " / " + view + "）：" + str(exc)[:160])
            result = {"visible": {"lines": [], "circles": [], "polylines": [], "edges": 0},
                      "hidden": {"lines": [], "circles": [], "polylines": [], "edges": 0}, "ms": 0.0}
        self.hlr_cache[cache_key] = result
        return result


def draw_hlr(sheet, result, mapper, visible_layer="OUTLINE", hidden_layer="HIDDEN",
             include_hidden=True, include_visible=True):
    """
    把 HLR 结果画到图纸上，返回可见/隐藏线数量
    """
    counts = {"visible": 0, "hidden": 0}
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
        for points in group.get("polylines") or []:
            sheet.polyline(layer, [map_point(mapper, x, y) for x, y in points])
            counts[kind] += 1
    return counts



def sheet_meta(ctx, sheet, title, material=None):
    return {
        "title": title,
        "drawingNo": sheet.drawing_no,
        "designer": "Fabbox AI",
        "checker": "待复核",
        "process": "待复核",
        "standardizer": "—",
        "approver": "—",
        "date": "—",
        "material": material or ctx.material,
        "weight": ctx.weight_label(),
        "scale": sheet.scale_label,
        "sheetTotal": sheet.sheet_total,
        "sheetIndex": sheet.sheet_index,
        "company": "Fabbox 注塑模具工程",
        "stage": "加工图 A",
        "revision": "A",
    }


def draw_furniture(ctx, sheet, title, material=None):
    sheet.draw_frame()
    sheet.draw_title_block(sheet_meta(ctx, sheet, title, material))
    sheet.text("TEXT", sheet.frame["left"], sheet.frame["bottom"] - 6.0,
               "Fabbox 注塑模具工程 · L3-A 加工级图纸 · OCC HLR 真实投影 · 未做模流 / CAE 仿真",
               2.2)
    sheet.text("TEXT", sheet.frame["right"], sheet.frame["bottom"] - 6.0,
               "图纸单位 mm · 未注公差按 " + ctx.tolerance["label"], 2.2, anchor="end")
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

    def add_cylinder(shape, plane_y, label):
        if shape is None:
            return
        cut = cut_half(shape, plane_y, "above")
        if cut is None:
            return
        shapes.append(cut)
        features.append({"kind": label, "id": label, "synthetic": False})

    top_limit = plate_list[-1]["zTopMm"] if plate_list else core_bottom + 120.0
    for pin in ctx.guide_pins():
        shaft_top = min(core_bottom + pin["shaftLengthMm"], top_limit)
        add_cylinder(make_cylinder_solid(pin["diaMm"], core_bottom, shaft_top,
                                         pin["xMm"], pin["yMm"]), pin["yMm"], "guide-pin")
        add_cylinder(make_cylinder_solid(pin["headDiaMm"], core_bottom - pin["headThicknessMm"],
                                         core_bottom, pin["xMm"], pin["yMm"]),
                     pin["yMm"], "guide-pin-head")
    for bushing in ctx.guide_bushings():
        bushing_top = cavity_bottom + bushing["lengthMm"]
        add_cylinder(make_cylinder_solid(bushing["outerDiaMm"], cavity_bottom, bushing_top,
                                         bushing["xMm"], bushing["yMm"]), bushing["yMm"], "guide-bushing")
        add_cylinder(make_cylinder_solid(bushing["headDiaMm"], bushing_top,
                                         bushing_top + bushing["headThicknessMm"],
                                         bushing["xMm"], bushing["yMm"]), bushing["yMm"], "guide-bushing-head")
    for pin in ctx.return_pins():
        add_cylinder(make_cylinder_solid(pin["diaMm"], ejector_bottom, core_top,
                                         pin["xMm"], pin["yMm"]), pin["yMm"], "return-pin")
    for pin in ctx.ejector_pins():
        top = max(ejector_bottom + 10.0, min(core_top - 1.0, ejector_bottom + pin["lengthMm"]))
        bottom = max(ejector_bottom, top - pin["lengthMm"])
        add_cylinder(make_cylinder_solid(pin["diaMm"], bottom, top, pin["xMm"], pin["yMm"]),
                     pin["yMm"], "ejector-pin")
    sprue_bushing = ctx.sprue_bushing()
    add_cylinder(make_cylinder_solid(sprue_bushing["outerDiaMm"], sprue_bushing["bottomZmm"],
                                     sprue_bushing["topZmm"], 0.0, 0.0), 0.0, "sprue-bushing")
    locating = ctx.locating_ring()
    ring = make_cylinder_solid(locating["outerDiaMm"], locating["bottomZmm"],
                               locating["bottomZmm"] + locating["thicknessMm"], 0.0, 0.0)
    if ring is not None:
        inner = make_cylinder_solid(locating["innerDiaMm"], locating["bottomZmm"] - 1.0,
                                    locating["bottomZmm"] + locating["thicknessMm"] + 1.0, 0.0, 0.0)
        if inner is not None:
            try:
                operation = BRepAlgoAPI_Cut(ring, inner)
                operation.Build()
                if operation.IsDone():
                    ring = operation.Shape()
            except Exception:
                pass
    add_cylinder(ring, 0.0, "locating-ring")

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
        sheet.circle("GATE", point[0], point[1], max(1.0, sprue["bigRadiusMm"] * mapper["s"]))
        sheet.center_cross(point[0], point[1], 10.0, "CENTER")


def build_sheet_assembly(ctx, sheet_index):
    width, length, height = ctx.mold_size()
    plates = ctx.plate_stack()
    z_min = plates[0]["zBottomMm"] if plates else -height / 2.0
    z_max = plates[-1]["zTopMm"] if plates else height / 2.0
    scale, scale_label = fit_scale(width, z_max - z_min, 150.0, 200.0)
    sheet = Sheet("01-mold-assembly", "模具总装图", "A1",
                  "MD-%s-01" % ctx.drawing_prefix, sheet_index, 5, scale_label)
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
        sheet.text("TEXT", point[0], point[1] - 1.0, "A", 3.0, anchor="middle", bold=True)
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
    if guide_pin:
        anchor = map_point(section_mapper, abs(guide_pin["xMm"]), 20.0)
        sheet.leader(anchor, (section_right + 16.0, anchor[1] + 6.0),
                     (section_right + 22.0, anchor[1] + 8.0),
                     "导柱 Φ%s" % format_mm(guide_pin["diaMm"]), size=2.0)
    if ejector_pin:
        anchor = map_point(section_mapper, abs(ejector_pin["xMm"]), -60.0)
        sheet.leader(anchor, (section_right + 16.0, anchor[1] - 6.0),
                     (section_right + 22.0, anchor[1] - 8.0),
                     "顶针 Φ%s" % format_mm(ejector_pin["diaMm"]), size=2.0)
    sheet.leader(map_point(section_mapper, 0.0, sprue_bushing["topZmm"] - 6.0),
                 (section_right + 16.0, section_top + 6.0),
                 (section_right + 22.0, section_top + 8.0),
                 "浇口套 %s" % str(ctx.design.get("gating", {}).get("sprue", {}).get("spec") or "A 型 Φ16"),
                 size=2.0)
    sheet.leader(map_point(section_mapper, 0.0, locating["bottomZmm"] + 4.0),
                 (section_right + 8.0, section_bottom + 14.0),
                 (section_right + 14.0, section_bottom + 16.0),
                 "定位圈 Φ%s" % format_mm(locating["outerDiaMm"]), size=2.0)

    footprint = ctx.product_footprint()
    for index, kind in enumerate(("cavity", "core")):
        insert = ctx.insert_of(kind)
        if not insert:
            continue
        size = insert["size"]
        detail_scale, detail_scale_label = fit_scale(size["xMm"], size["yMm"], 116.0, 142.0)
        view_top = 486.0 - index * 180.0
        detail_x = 258.0 + (116.0 - size["xMm"] * detail_scale) / 2.0
        mapper = make_mapper((-size["xMm"] / 2.0, -size["yMm"] / 2.0),
                             (size["xMm"] / 2.0, size["yMm"] / 2.0),
                             detail_x, view_top - size["yMm"] * detail_scale, detail_scale)
        solid = ctx.insert_solid(insert)
        if solid is not None:
            detail_hlr = ctx.hlr("insert-" + kind + "-detail", [solid], "top")
            counts = draw_hlr(sheet, detail_hlr, mapper, include_hidden=True)
            sheet.stats["visibleEdges"] += counts["visible"]
            sheet.stats["hiddenEdges"] += counts["hidden"]
            sheet.stats["hlrMs"] += detail_hlr.get("ms", 0.0)
        for instance in ctx.cavity_instances():
            mapped = map_point(mapper, instance["cxMm"] - footprint[0] / 2.0,
                               instance["cyMm"] - footprint[1] / 2.0)
            sheet.rect("CENTER", mapped[0], mapped[1], footprint[0] * detail_scale,
                       footprint[1] * detail_scale)
        sheet.stats["views"] += 1
        sheet.active_scale = detail_scale
        sheet.dim_h(mapper["x"], mapper["x"] + mapper["widthMm"],
                    mapper["y"] - 12.0, mapper["y"], size["xMm"], size=2.8)
        sheet.dim_v(mapper["y"], mapper["y"] + mapper["heightMm"],
                    mapper["x"] + mapper["widthMm"] + 10.0, mapper["x"] + mapper["widthMm"],
                    size["yMm"], size=2.8)
        sheet.active_scale = 1.0
        sheet.view_label(mapper["x"] + mapper["widthMm"] / 2.0, mapper["y"] - 22.0,
                         "型腔镶件详图" if kind == "cavity" else "型芯镶件详图",
                         "比例 %s" % detail_scale_label)
        sheet.leader(map_point(mapper, size["xMm"] / 2.0 - 6.0, size["yMm"] / 2.0 - 8.0),
                     (mapper["x"] + mapper["widthMm"] + 4.0, mapper["y"] + mapper["heightMm"] + 6.0),
                     (mapper["x"] + mapper["widthMm"] + 8.0, mapper["y"] + mapper["heightMm"] + 8.0),
                     "%s %s" % (ctx.insert_material_label(kind), ctx.insert_hardness_label(kind)), size=2.0)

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
        {"title": "备注", "width": 42.0},
    ]
    bom_rows = []
    for plate in plates:
        bom_rows.append([str(len(bom_rows) + 1), plate_short_name(plate),
                         "%sx%sx%s" % (format_mm(plate["widthMm"]), format_mm(plate["lengthMm"]),
                                       format_mm(plate["thicknessMm"])),
                         plate["material"], "1", "自制"])
    for insert in ctx.inserts():
        size = insert["size"]
        bom_rows.append([str(len(bom_rows) + 1),
                         "型腔镶件" if insert["kind"] == "cavity" else "型芯镶件",
                         "%sx%sx%s" % (format_mm(size["xMm"]), format_mm(size["yMm"]),
                                       format_mm(size["zMm"])),
                         ctx.insert_material_label(insert["kind"]), "1", "自制"])
    for part in ctx.standard_parts()[:9]:
        bom_rows.append([
            str(len(bom_rows) + 1), str(part.get("name") or "标准件"),
            str(part.get("spec") or ""), str(part.get("material") or ""),
            str(int(finite(part.get("qty"), 1))), str(part.get("standard") or "外购"),
        ])
    sheet.draw_table(455.0, 570.0, bom_columns, bom_rows, row_height=4.6, header_height=6.0,
                     heading="明细表 BOM（模板 + 镶件 + 标准件）", font_size=2.0)

    cavity_plate = ctx.plate_by_role("cavity")
    core_plate = ctx.plate_by_role("core")
    notes = [
        "模架 %s×%s×%s mm，A/B 板厚 %s/%s mm，分型面在 Z=0。" % (
            format_mm(width), format_mm(length), format_mm(height),
            format_mm(cavity_plate["thicknessMm"]) if cavity_plate else "—",
            format_mm(core_plate["thicknessMm"]) if core_plate else "—"),
        "型腔 / 型芯镶件按 H7/h6 装入沉台，单边配合间隙 0.01 mm，背衬板厚按加工计划。",
        "冷却水路 Φ%s mm，距型面约 1.8D，装配后按 1.0 MPa 保压 30 min 试压。" % (
            format_mm(ctx.cooling_circuits()[0]["diaMm"]) if ctx.cooling_circuits() else "8"),
        "浇口套 %s，定位圈 Φ%s，与注塑机 %s 匹配。" % (
            str(ctx.design.get("gating", {}).get("sprue", {}).get("spec") or "A 型 Φ16"),
            format_mm(locating["outerDiaMm"]),
            str(ctx.design.get("machine", {}).get("modelHint") or "—")),
        "顶针 %s 共 %d 支，顶出行程与顶针板复位弹簧需按试模结果核对。" % (
            format_mm(ctx.ejector_pins()[0]["diaMm"]) if ctx.ejector_pins() else "4",
            len(ctx.ejector_pins())),
        "未做模流 / CAE 分析，加工前须复核流道、水路与顶出布置。",
        "所有配合面加工后研配，导柱导套配合按 H7/g6，未注公差按 %s。" % ctx.tolerance["label"],
        "本图为 L3-A 加工级几何结果，不替代正式模具设计签图。",
    ]
    sheet.draw_notes_box(455.0, 450.0, 370.0, 108.0, "技术要求", notes, base_size=2.2)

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
        ["浇注", "%s，流道 Φ%s，浇口 %s×%s mm" % (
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
        ["图纸来源", "design + machining-plan + 逐件 STEP（OCC HLR）"],
    ]
    sheet.draw_table(455.0, 334.0, param_columns, param_rows, row_height=5.0, header_height=6.0,
                     heading="方案参数摘要", font_size=2.1)
    sheet.draw_notes_box(455.0, 276.0, 370.0, 120.0, "L3-A 能力边界（必读）", BOUNDARIES, base_size=2.1)
    draw_layer_legend(sheet, 32.0, 112.0, 180.0)
    return sheet


def build_sheet_insert(ctx, kind, sheet_index):
    insert = ctx.insert_of(kind)
    if not insert:
        raise DrawingsError("设计里没有" + ("型腔" if kind == "cavity" else "型芯") + "镶件，无法生成镶件加工图")
    size = insert["size"]
    center = insert["center"]
    is_cavity = kind == "cavity"
    title = "型腔镶件加工图" if is_cavity else "型芯镶件加工图"
    sheet_id = "02-cavity-insert" if is_cavity else "03-core-insert"
    sheet_suffix = "02" if is_cavity else "03"
    sheet = Sheet(sheet_id, title, "A2", "MD-%s-%s" % (ctx.drawing_prefix, sheet_suffix), sheet_index, 5, "1:1")
    draw_furniture(ctx, sheet, title, material=ctx.insert_material_label(kind))
    solid = ctx.insert_solid(insert)
    z_bottom = center["zMm"] - size["zMm"] / 2.0
    z_top = center["zMm"] + size["zMm"] / 2.0

    view_box_width = 162.0
    view_scale, view_scale_label = fit_scale(max(size["xMm"], size["yMm"]), size["yMm"],
                                             view_box_width, 165.0)
    front_x = 30.0 + (view_box_width - size["xMm"] * view_scale) / 2.0
    top_x = 30.0 + (view_box_width - size["xMm"] * view_scale) / 2.0
    front_mapper = make_mapper((-size["xMm"] / 2.0, z_bottom), (size["xMm"] / 2.0, z_top),
                               front_x, 320.0, view_scale)
    top_mapper = make_mapper((-size["xMm"] / 2.0, -size["yMm"] / 2.0),
                             (size["xMm"] / 2.0, size["yMm"] / 2.0),
                             top_x, 122.0, view_scale)
    side_x = 194.0 + (view_box_width + 2.0 - size["yMm"] * view_scale) / 2.0
    side_mapper = make_mapper((-size["yMm"] / 2.0, z_bottom), (size["yMm"] / 2.0, z_top),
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
        ctx.warnings.append(title + "缺少 STEP 实体，三视图退化为外形框")
        sheet.rect("OUTLINE", front_mapper["x"], front_mapper["y"], front_mapper["widthMm"],
                   front_mapper["heightMm"])
        sheet.rect("OUTLINE", top_mapper["x"], top_mapper["y"], top_mapper["widthMm"],
                   top_mapper["heightMm"])
        sheet.rect("OUTLINE", side_mapper["x"], side_mapper["y"], side_mapper["widthMm"],
                   side_mapper["heightMm"])
        sheet.stats["views"] += 3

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
            points.append(map_point(top_mapper, cx + rx, cy + ry))
        sheet.polyline("CENTER", points, True)
        sheet.text("TEXT", *map_point(top_mapper, cx + footprint[0] / 2.0 + 2.0, cy), instance["label"], 2.6)

    gate = ctx.gates()[0] if ctx.gates() else None
    if gate and abs(finite(gate["xMm"])) <= size["xMm"] / 2.0 + 6.0 \
            and abs(finite(gate["yMm"])) <= size["yMm"] / 2.0 + 6.0:
        point = map_point(top_mapper, gate["xMm"], gate["yMm"])
        sheet.circle("GATE", point[0], point[1], 1.6)
        sheet.leader(point, (point[0] + 8.0, point[1] + 10.0), (point[0] + 24.0, point[1] + 12.0),
                     "浇口 %s×%s" % (format_mm(gate["widthMm"]), format_mm(gate["depthMm"])), size=2.2)
    contour_anchor = map_point(top_mapper, footprint[0] / 2.0, footprint[1] / 2.0)
    sheet.leader(contour_anchor, (contour_anchor[0] + 6.0, contour_anchor[1] + 8.0),
                 (contour_anchor[0] + 10.0, contour_anchor[1] + 10.0),
                 "型腔轮廓 %s×%s（含收缩）" % (format_mm(footprint[0]), format_mm(footprint[1])), size=2.2)

    sheet.view_label(front_mapper["x"] + front_mapper["widthMm"] / 2.0, 356.0,
                     "主视（沿 -Y）", "比例 %s" % view_scale_label)
    sheet.view_label(side_mapper["x"] + side_mapper["widthMm"] / 2.0, 356.0,
                     "侧视（沿 +X）", "比例 %s" % view_scale_label)
    sheet.view_label(top_mapper["x"] + top_mapper["widthMm"] / 2.0, 300.0,
                     "俯视（型腔侧）", "比例 %s" % view_scale_label)
    sheet.line("CENTER", *map_point(top_mapper, 0.0, -size["yMm"] / 2.0 - 8.0),
               *map_point(top_mapper, 0.0, size["yMm"] / 2.0 + 8.0))
    sheet.line("CENTER", *map_point(top_mapper, -size["xMm"] / 2.0 - 8.0, 0.0),
               *map_point(top_mapper, size["xMm"] / 2.0 + 8.0, 0.0))
    sheet.line("CENTER", *map_point(front_mapper, 0.0, z_bottom - 6.0),
               *map_point(front_mapper, 0.0, z_top + 6.0))

    sheet.active_scale = view_scale
    sheet.dim_h(front_mapper["x"], front_mapper["x"] + front_mapper["widthMm"],
                front_mapper["y"] - 12.0, front_mapper["y"], size["xMm"], size=3.0)
    sheet.dim_v(front_mapper["y"], front_mapper["y"] + front_mapper["heightMm"],
                front_mapper["x"] + front_mapper["widthMm"] + 10.0,
                front_mapper["x"] + front_mapper["widthMm"], size["zMm"], size=2.8)
    sheet.dim_h(top_mapper["x"], top_mapper["x"] + top_mapper["widthMm"],
                top_mapper["y"] - 12.0, top_mapper["y"], size["xMm"], size=3.0)
    sheet.dim_v(top_mapper["y"], top_mapper["y"] + top_mapper["heightMm"],
                top_mapper["x"] + top_mapper["widthMm"] + 10.0,
                top_mapper["x"] + top_mapper["widthMm"], size["yMm"], size=3.0)
    sheet.dim_h(side_mapper["x"], side_mapper["x"] + side_mapper["widthMm"],
                side_mapper["y"] - 12.0, side_mapper["y"], size["yMm"], size=3.0)
    pocket_depth = finite(ctx.design.get("product", {}).get("cavityDepthMm"), 9.2)
    pocket_bottom = z_top - pocket_depth
    sheet.dim_v(map_point(front_mapper, 0.0, pocket_bottom)[1], map_point(front_mapper, 0.0, z_top)[1],
                base_x=37.0, ref_x=front_mapper["x"], value=pocket_depth,
                text="深%s" % format_mm(pocket_depth), size=2.2)
    sheet.active_scale = 1.0

    columns = [
        {"title": "项目", "width": 62.0},
        {"title": "数值", "width": 148.0},
    ]
    heat = ctx.insert_design(kind).get("heatTreatment")
    heat_text = str(heat.get("type")) if isinstance(heat, dict) else "按材料供货态"
    rows = [
        ["材料", ctx.insert_material_label(kind)],
        ["硬度", "%s HRC" % ctx.insert_hardness_label(kind)],
        ["毛坯尺寸", "%s×%s×%s mm" % (format_mm(size["xMm"]), format_mm(size["yMm"]),
                                     format_mm(size["zMm"]))],
        ["型腔数", "%d（%s）" % (int(finite(ctx.design.get("cavity", {}).get("count"), 1)),
                                str(ctx.design.get("cavity", {}).get("layout") or "1x1"))],
        ["型腔深度", "%s mm" % format_mm(pocket_depth)],
        ["浇口", "%s / %s×%s mm" % (
            str(ctx.design.get("gating", {}).get("gate", {}).get("kind") or "侧浇口"),
            format_mm(gate["widthMm"]) if gate else "—",
            format_mm(gate["depthMm"]) if gate else "—")],
        ["热处理", heat_text],
        ["精度等级", ctx.tolerance["label"]],
    ]
    if not is_cavity:
        rows[4] = ["型芯高度", "%s mm" % format_mm(finite(ctx.design.get("product", {}).get("coreHeightMm"), 12.9))]
        rows[5] = ["顶针", "%d 支 Φ%s" % (len(ctx.ejector_pins()),
                                        format_mm(ctx.ejector_pins()[0]["diaMm"]) if ctx.ejector_pins() else "4")]
    sheet.draw_table(364.0, 400.0, columns, rows, row_height=6.0, header_height=6.5,
                     heading="镶件加工参数", font_size=2.3)

    tolerance_columns = [
        {"title": "部位", "width": 82.0},
        {"title": "参考公差 / 要求", "width": 108.0},
    ]
    tolerance_rows = [
        ["镶件外形配合", "%s（沉台单边 0.01）" % ctx.tolerance["fit"]],
        ["型腔 / 型芯轮廓", ctx.tolerance["pocket"]],
        ["孔位（顶针、螺钉）", ctx.tolerance["hole"]],
        ["平面度 / 平行度", "%s / %s" % (ctx.tolerance["flatness"], ctx.tolerance["parallelism"])],
        ["型面粗糙度", ctx.tolerance["cavityRoughness"]],
        ["基准面粗糙度", ctx.tolerance["roughness"]],
    ]
    sheet.draw_table(364.0, 312.0, tolerance_columns, tolerance_rows, row_height=5.2, header_height=6.0,
                     heading="尺寸公差注释（加工参考）", font_size=2.1)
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
    elif draft_record.get("enabled") is False:
        draft_note = "未启用拔模补偿（design.compensation.draft.enabled=false）"
    else:
        draft_note = "拔模补偿未应用（%s），加工前须按 DFM 补拔模斜度" % str(
            draft_record.get("reason") or "实体拔模失败")
    notes = [
        "型腔 / 型芯轮廓按产品 %s×%s mm 并计入 %s%% 收缩（uniform，×%s）加工；%s。试模后按样件修配。" % (
            format_mm(footprint[0]), format_mm(footprint[1]),
            format_mm(shrink_pct, 2), round(scale_factor, 4), draft_note),
        "镶件装入 A/B 板沉台后一起精加工型面，避免二次装夹误差。",
        "浇口位置与尺寸按加工计划，试模后按熔接痕与填充情况修正。",
        "加工前须按 DFM 复核拔模角（当前最小 %s°），型面抛光方向沿脱模方向。" % (
            format_mm(ctx.design.get("product", {}).get("draftMinDeg"), 1)),
        "未做模流 / CAE 分析，冷却与变形风险需在正式设计阶段校核。",
        "未注公差按 %s，未注圆角 R0.5，锐边倒钝。" % ctx.tolerance["label"],
        "材料与硬度为设计选型值，热处理后需复检硬度并做探伤。",
    ]
    sheet.draw_notes_box(45.0, 106.0, 335.0, 70.0, "技术要求", notes, base_size=2.1)
    draw_layer_legend(sheet, 364.0, 268.0, 216.0)
    return sheet


def build_sheet_ejector(ctx, sheet_index):
    width, length, _height = ctx.mold_size()
    scale, scale_label = fit_scale(width, length, 108.0, 128.0)
    sheet = Sheet("04-ejector-layout", "顶针布置图", "A3",
                  "MD-%s-04" % ctx.drawing_prefix, sheet_index, 5, scale_label)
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
    sheet.view_label(mapper["x"] + mapper["widthMm"] / 2.0, 88.0,
                     "俯视（动模板顶面，顶针布置）", "比例 %s" % scale_label)
    pins = ctx.ejector_pins()
    if pins:
        first = pins[0]
        anchor = map_point(mapper, first["xMm"], first["yMm"])
        sheet.leader(anchor, (anchor[0] - 10.0, anchor[1] - 10.0), (anchor[0] - 22.0, anchor[1] - 12.0),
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
                    base_x=map_point(mapper, 0.0, 0.0)[0] - 10.0,
                    ref_x=map_point(mapper, 0.0, 0.0)[0], value=max(ys), size=2.2)
    sheet.active_scale = 1.0

    columns = [
        {"title": "序号", "width": 12.0, "align": "middle"},
        {"title": "编号", "width": 30.0},
        {"title": "直径", "width": 18.0, "align": "end"},
        {"title": "长度", "width": 18.0, "align": "end"},
        {"title": "X 坐标", "width": 24.0, "align": "end"},
        {"title": "Y 坐标", "width": 24.0, "align": "end"},
        {"title": "规格", "width": 40.0},
    ]
    rows = []
    for index, pin in enumerate(pins):
        rows.append([
            str(index + 1), pin["id"], "Φ%s" % format_mm(pin["diaMm"]), format_mm(pin["lengthMm"]),
            format_mm(pin["xMm"]), format_mm(pin["yMm"]),
            "Φ%s×%s" % (format_mm(pin["diaMm"]), format_mm(pin["lengthMm"])),
        ])
    sheet.draw_table(165.0, 285.0, columns, rows, row_height=5.2, header_height=6.0,
                     heading="顶针表 / EJECTOR PIN LIST（%d 支）" % len(pins), font_size=2.0)
    summary_rows = [
        ["顶针总数", "%d 支" % len(pins)],
        ["顶针直径", "Φ%s mm" % format_mm(pins[0]["diaMm"]) if pins else "—"],
        ["KO 孔", "%d 个 Φ%s" % (len(ctx.ko_holes()),
                                 format_mm(ctx.ko_holes()[0]["diaMm"]) if ctx.ko_holes() else "—")],
        ["复位弹簧", "%d 支" % int(finite(((ctx.design.get("ejection", {}).get("springs") or [{}])[0])
                                       .get("count"), 4))],
        ["顶出行程", "按产品高度 %s mm + 10 mm 校核" % format_mm(
            ctx.design.get("product", {}).get("heightMm"), 1)],
    ]
    sheet.draw_table(165.0, 236.0, [
        {"title": "项目", "width": 52.0},
        {"title": "数值", "width": 114.0},
    ], summary_rows, row_height=5.6, header_height=6.0, heading="顶出系统摘要", font_size=2.1)
    notes = [
        "顶针布置按产品投影面积与脱模力经验布点，图中坐标自模具中心 (0,0) 起算。",
        "顶针避开产品孔位、滑块与镶件拼缝；试模顶出白印时允许 ±1 mm 微调。",
        "顶针长度按方铁 + 支承板 + B 板厚度圆整到标准长度，头部沉台按加工计划。",
        "KO 孔位置须与注塑机顶棍间距核对。",
        "未做模流 / 脱模力仿真，顶针数量与直径加工前须复核。",
    ]
    sheet.draw_notes_box(165.0, 194.0, 240.0, 48.0, "技术要求", notes, base_size=2.0)
    draw_layer_legend(sheet, 165.0, 140.0, 190.0)
    return sheet


def build_sheet_cooling(ctx, sheet_index):
    width, length, _height = ctx.mold_size()
    scale, scale_label = fit_scale(width, length, 108.0, 128.0)
    sheet = Sheet("05-cooling", "冷却水路图", "A3",
                  "MD-%s-05" % ctx.drawing_prefix, sheet_index, 5, scale_label)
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
            sheet.circle("COOLING", point[0], point[1], 1.8)
            text_x = point[0] + (10.0 if role == "inlet" else -10.0)
            sheet.leader(point, (point[0] + (6.0 if role == "inlet" else -6.0), point[1] + 8.0),
                         (text_x, point[1] + 11.0),
                         "%s %s" % (label, str(point_data.get("face") or "")), size=1.9)
        sheet.view_label(top_mapper["x"] + top_mapper["widthMm"] / 2.0, 92.0,
                         "俯视（%s板）" % ("定模" if circuit["side"] == "cavity" else "动模"),
                         "比例 %s · Φ%s 水路" % (scale_label, format_mm(dia)))
        sheet.line("CENTER", *map_point(top_mapper, -width / 2.0 - 8.0, 0.0),
                   *map_point(top_mapper, width / 2.0 + 8.0, 0.0))

    sheet.active_scale = scale
    for circuit, mapper in positions:
        sheet.dim_h(mapper["x"], mapper["x"] + mapper["widthMm"],
                    mapper["y"] - 13.0, mapper["y"], width)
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

    columns = [
        {"title": "回路", "width": 18.0},
        {"title": "侧", "width": 14.0},
        {"title": "孔径", "width": 14.0, "align": "end"},
        {"title": "孔数", "width": 12.0, "align": "end"},
        {"title": "模板", "width": 34.0},
        {"title": "进 / 出", "width": 28.0},
    ]
    rows = []
    for circuit in circuits:
        plate_names = ", ".join(plate_short_name(plate) for plate in ctx.plate_stack()
                                if plate["id"] in (circuit.get("plateIds") or []))
        inlet = circuit.get("inlet") or {}
        outlet = circuit.get("outlet") or {}
        rows.append([
            circuit["id"], "定模" if circuit["side"] == "cavity" else "动模",
            "Φ%s" % format_mm(circuit["diaMm"]), str(len(circuit["bores"])),
            plate_names or "—",
            "%s/%s" % (str(inlet.get("face") or "—"), str(outlet.get("face") or "—")),
        ])
    sheet.draw_table(290.0, 285.0, columns, rows, row_height=5.4, header_height=6.0,
                     heading="冷却回路表", font_size=2.0)
    fitting_rows = []
    for fitting in ctx.water_fittings()[:4]:
        fitting_rows.append([fitting["id"], fitting["spec"],
                             "X%s / Y%s" % (format_mm(fitting["xMm"]), format_mm(fitting["yMm"]))])
    if fitting_rows:
        sheet.draw_table(290.0, 258.0, [
            {"title": "水嘴编号", "width": 44.0},
            {"title": "规格", "width": 22.0},
            {"title": "位置（mm）", "width": 54.0},
        ], fitting_rows, row_height=5.2, header_height=6.0, heading="水路件位置", font_size=2.0)
    notes = [
        "水路孔径 Φ%s mm，距型面约 %s mm，孔距 %s mm，按加工计划钻孔后堵头封堵非入水端。" % (
            format_mm(circuits[0]["diaMm"]) if circuits else "8",
            format_mm(finite(ctx.design.get("cooling", {}).get("distanceToSurfaceMm"), 14.4)),
            format_mm(finite(ctx.design.get("cooling", {}).get("pitchMm"), 24))),
        "装配后按 1.0 MPa 保压 30 min 试压，无渗漏；水嘴与水路一一对应。",
        "水路中心线与型面距离需按模流结果复核，本图未做冷却仿真。",
        "钻孔后去毛刺，水路内壁不得有铁屑残留；O 圈槽按标准件尺寸加工。",
        "未做模流 / CAE 分析，冷却效率与变形风险需在正式设计阶段校核。",
    ]
    sheet.draw_notes_box(290.0, 226.0, 120.0, 46.0, "技术要求", notes, base_size=1.9)
    summary_rows = [
        ["水路孔径", "Φ%s mm" % (format_mm(circuits[0]["diaMm"]) if circuits else "8")],
        ["距型面", "%s mm（约 1.8D）" % format_mm(
            finite(ctx.design.get("cooling", {}).get("distanceToSurfaceMm"), 14.4))],
        ["孔距", "%s mm（约 3D）" % format_mm(finite(ctx.design.get("cooling", {}).get("pitchMm"), 24))],
        ["回路数", "%d 路（%d 侧）" % (len(circuits), len({circuit["side"] for circuit in circuits}))],
        ["标准件", "水嘴 %d / 堵头 %d" % (
            len([item for item in ctx.design.get("cooling", {}).get("fittings") or []
                 if str(item.get("category")) == "water-fitting"]),
            len([item for item in ctx.design.get("cooling", {}).get("fittings") or []
                 if str(item.get("category")) == "water-plug"]))],
    ]
    sheet.draw_table(290.0, 158.0, [
        {"title": "项目", "width": 48.0},
        {"title": "数值", "width": 72.0},
    ], summary_rows, row_height=5.4, header_height=6.0, heading="冷却参数摘要", font_size=1.9)
    draw_layer_legend(sheet, 30.0, 84.0, 200.0)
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
        ctx.warnings.append("图纸 " + sheet.id + " 有 %d 个标注实体渲染失败，已保留引线文本" % failed_dims)
    try:
        document.saveas(dxf_path)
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
                ctx.warnings.append("图纸 " + sheet.id + " 的 PDF 页幅与 %s 不符" % sheet.sheet_size)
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
        ctx.warnings.append("图纸 " + sheet.id + " 的真实 DIMENSION 实体只有 %d 个（要求 ≥ 4）" % dim_count)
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
            "svgNoScriptNote": "SVG 为自绘矢量，无 script、无外链、无 foreignObject",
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
        "warnings": list(ctx.warnings),
        "boundaries": list(BOUNDARIES),
    }


def run_drawings(request):
    """
    生成 5 张加工图，返回契约结构
    """
    started_at = time.time()
    ensure_ocp()
    ctx = DrawingsContext(request)
    load_ms = (time.time() - started_at) * 1000.0
    formats = request.get("formats") if isinstance(request.get("formats"), list) else []
    formats = [str(item).lower() for item in formats] or ["dxf", "svg", "pdf", "png"]
    builders = [
        ("01-mold-assembly", lambda: build_sheet_assembly(ctx, 1)),
        ("02-cavity-insert", lambda: build_sheet_insert(ctx, "cavity", 2)),
        ("03-core-insert", lambda: build_sheet_insert(ctx, "core", 3)),
        ("04-ejector-layout", lambda: build_sheet_ejector(ctx, 4)),
        ("05-cooling", lambda: build_sheet_cooling(ctx, 5)),
    ]
    build_started = time.time()
    sheets = []
    for sheet_id, builder in builders:
        if ctx.budget_left() < 8.0:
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
        raise DrawingsError("5 张加工图全部生成失败：" + "；".join(ctx.warnings[-3:]))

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
            ctx.warnings.append("图纸 " + sheet.id + " 落盘失败：" + str(exc)[:220])
            continue
        entries.append(entry)
        details.append(detail)
    timings["writeMs"] = (time.time() - write_started) * 1000.0
    if not entries:
        raise DrawingsError("5 张加工图全部落盘失败：" + "；".join(ctx.warnings[-3:]))

    if ctx.synthetic_plates:
        ctx.warnings.append("有 %d 块模板没有匹配到逐件 STEP，轮廓按设计尺寸合成（孔与镶件框不可见）"
                            % ctx.synthetic_plates)
    if ctx.synthetic_inserts:
        ctx.warnings.append("有 %d 件镶件没有匹配到逐件 STEP，剖面按毛坯长方体合成" % ctx.synthetic_inserts)
    report = build_report(ctx, entries, details, timings, started_at)
    if len(entries) < len(builders):
        report["warnings"].append("只生成了 %d / %d 张图纸" % (len(entries), len(builders)))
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
