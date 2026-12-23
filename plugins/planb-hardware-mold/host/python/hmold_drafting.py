"""
五金成形模通用二维制图内核

提供 GB 图幅与图框、标题栏/改版栏块属性、图层与线型常量、尺寸样式与标注、
表格/BOM/孔表、件号气泡、剖视与局部放大、表面粗糙度与形位公差、HLR 视图适配，
以及 DXF R2010（$INSUNITS=4）、无脚本 SVG、PDF/PNG 输出与回读检查
供 hmold_forming_drawings.py 等成形模图纸复用；不修改既有 hmold_drawings.py

依赖：ezdxf（必需）、matplotlib（可选，PDF/PNG）、OCP/cadquery（可选，HLR 投影）
"""
import json
import math
import os
import time

SCHEMA_FORMING_DRAWINGS = "planb-hardware-mold/forming-drawings/v1"

PAGE_SIZES = {
    "A0": (1189.0, 841.0),
    "A1": (841.0, 594.0),
    "A2": (594.0, 420.0),
    "A3": (420.0, 297.0),
    "A4": (297.0, 210.0),
}
# GB/T 14689：装订边 a=25 mm；非装订边 c 按图幅取 10 mm（A4 取 5 mm）
FRAME_MARGINS = {
    "A0": {"left": 25.0, "others": 10.0},
    "A1": {"left": 25.0, "others": 10.0},
    "A2": {"left": 25.0, "others": 10.0},
    "A3": {"left": 25.0, "others": 10.0},
    "A4": {"left": 25.0, "others": 5.0},
}
TITLE_BLOCK_SIZE = (180.0, 56.0)
REVISION_BLOCK_SIZE = (180.0, 20.0)
TITLE_BLOCK_NAME = "HMOLD_GB_TITLE"
REVISION_BLOCK_NAME = "HMOLD_GB_REVISION"
TEXT_STYLE_NAME = "GB_CN"
DIM_STYLE_BASE = "HMOLD_GB"

LAYER_ORDER = [
    "FRAME", "TITLE", "OUTLINE", "HIDDEN", "CENTER", "DIM", "TEXT", "HATCH",
    "BOM", "BALLOON", "TABLE", "SECTION", "DETAIL", "PROFILE",
]
LAYERS = {
    "FRAME": {"aci": 7, "svg": "#111827", "width": 0.5, "linetype": "CONTINUOUS"},
    "TITLE": {"aci": 7, "svg": "#111827", "width": 0.35, "linetype": "CONTINUOUS"},
    "OUTLINE": {"aci": 7, "svg": "#111827", "width": 0.5, "linetype": "CONTINUOUS"},
    "HIDDEN": {"aci": 8, "svg": "#6b7280", "width": 0.25, "linetype": "DASHED"},
    "CENTER": {"aci": 1, "svg": "#9a3412", "width": 0.18, "linetype": "CENTER"},
    "DIM": {"aci": 3, "svg": "#1d4ed8", "width": 0.2, "linetype": "CONTINUOUS"},
    "TEXT": {"aci": 7, "svg": "#111827", "width": 0.2, "linetype": "CONTINUOUS"},
    "HATCH": {"aci": 9, "svg": "#9ca3af", "width": 0.13, "linetype": "CONTINUOUS"},
    "BOM": {"aci": 7, "svg": "#111827", "width": 0.25, "linetype": "CONTINUOUS"},
    "BALLOON": {"aci": 7, "svg": "#111827", "width": 0.25, "linetype": "CONTINUOUS"},
    "TABLE": {"aci": 7, "svg": "#111827", "width": 0.25, "linetype": "CONTINUOUS"},
    "SECTION": {"aci": 7, "svg": "#111827", "width": 0.5, "linetype": "CENTER"},
    "DETAIL": {"aci": 7, "svg": "#111827", "width": 0.25, "linetype": "PHANTOM"},
    "PROFILE": {"aci": 5, "svg": "#0f6fc5", "width": 0.35, "linetype": "CONTINUOUS"},
}
LINETYPES = {
    "CONTINUOUS": {"description": "Solid line", "pattern": []},
    "DASHED": {"description": "Dashed __ __ __", "pattern": [6.0, 3.0, -1.5]},
    "CENTER": {"description": "Center ____ _ ____", "pattern": [12.0, 7.0, -1.5, 1.0, -1.5]},
    "PHANTOM": {"description": "Phantom ____ _ _ ____", "pattern": [14.0, 6.0, -1.5, 1.0, -1.5, 1.0, -1.5]},
}
TOLERANCE_BANDS = {
    "standard": {
        "label": "标准级（GB/T 1804-m）", "linear": "±0.10", "fit": "H7/h6",
        "geometric": "0.05", "roughness": "Ra3.2", "working": "Ra1.6",
    },
    "precision": {
        "label": "精密级（GB/T 1804-f）", "linear": "±0.05", "fit": "H6/h5",
        "geometric": "0.03", "roughness": "Ra1.6", "working": "Ra0.8",
    },
    "high": {
        "label": "高精密级", "linear": "±0.02", "fit": "H5/h4",
        "geometric": "0.02", "roughness": "Ra0.8", "working": "Ra0.4",
    },
}
GD_T_SYMBOLS = {
    "position": "⌖",
    "flatness": "⏥",
    "parallelism": "∥",
    "perpendicularity": "⊥",
    "straightness": "—",
    "circularity": "○",
    "profile": "⌓",
    "concentricity": "◎",
    "symmetry": "⌯",
}
GD_T_LABELS = {
    "position": "位置度",
    "flatness": "平面度",
    "parallelism": "平行度",
    "perpendicularity": "垂直度",
    "straightness": "直线度",
    "circularity": "圆度",
    "profile": "线轮廓度",
    "concentricity": "同轴度",
    "symmetry": "对称度",
}
SCALE_SERIES = [
    (5.0, "5:1"), (2.0, "2:1"), (1.0, "1:1"), (0.5, "1:2"), (0.4, "1:2.5"),
    (0.25, "1:4"), (0.2, "1:5"), (0.1, "1:10"), (0.05, "1:20"), (0.02, "1:50"),
]
FONT_CANDIDATES = [
    "Arial Unicode MS", "PingFang SC", "Heiti TC", "Noto Sans CJK SC", "Noto Sans SC",
    "Microsoft YaHei", "SimSun", "DejaVu Sans",
]
DEFAULT_TIMEOUT_MS = 300000
MM_PER_PT = 25.4 / 72.0


class DraftingError(RuntimeError):
    """
    可读的制图错误
    """


class DependencyError(RuntimeError):
    """
    ezdxf/OCP/matplotlib 缺失
    """


def finite(value, fallback=0.0):
    try:
        number = float(value)
    except (TypeError, ValueError):
        return fallback
    return number if math.isfinite(number) else fallback


def clamp(value, low, high):
    return max(low, min(high, finite(value, low)))


def round_number(value, digits=3):
    return round(finite(value) * 10 ** digits) / 10 ** digits


def format_mm(value, digits=1):
    number = round_number(value, digits)
    if abs(number - round(number)) < 1e-9:
        return str(int(round(number)))
    return ("%.*f" % (digits, number)).rstrip("0").rstrip(".")


def format_int(value):
    return str(int(round(finite(value))))


def text_width(value, size):
    width = 0.0
    for char in str(value or ""):
        width += size * (0.95 if ord(char) > 127 else 0.58)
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
    return max(1.3, size * max_width / width)


def wrap_text(value, max_width, size):
    lines = []
    cursor = ""
    for char in str(value or ""):
        if char == "\n":
            lines.append(cursor)
            cursor = ""
            continue
        if text_width(cursor + char, size) > max_width:
            lines.append(cursor)
            cursor = char
        else:
            cursor += char
    if cursor:
        lines.append(cursor)
    return lines


def escape_xml(value):
    return (str(value or "").replace("&", "&amp;").replace("<", "&lt;")
            .replace(">", "&gt;").replace('"', "&quot;"))


def svg_number(value):
    return ("%.2f" % finite(value)).rstrip("0").rstrip(".")


def slugify(value, fallback="DRAWING"):
    cleaned = []
    for char in str(value or ""):
        if char.isascii() and char.isalnum():
            cleaned.append(char.upper())
        elif ord(char) > 127:
            cleaned.append(char)
    text = "".join(cleaned)
    return text[:24] if text else fallback


def page_size_of(sheet_size):
    size = PAGE_SIZES.get(str(sheet_size or "").upper())
    if size is None:
        raise DraftingError("不支持的图幅：" + str(sheet_size) + "（支持 A0–A4）")
    return size


def frame_margins_of(sheet_size):
    return FRAME_MARGINS.get(str(sheet_size or "").upper(), {"left": 25.0, "others": 10.0})


def fit_scale(model_width, model_height, box_width, box_height):
    width = max(1.0, finite(model_width, 1.0))
    height = max(1.0, finite(model_height, 1.0))
    for scale, label in SCALE_SERIES:
        if width * scale <= box_width and height * scale <= box_height:
            return scale, label
    return SCALE_SERIES[-1]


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


def rotate_point(point, degrees):
    angle = math.radians(finite(degrees))
    cos_value = math.cos(angle)
    sin_value = math.sin(angle)
    return (point[0] * cos_value - point[1] * sin_value,
            point[0] * sin_value + point[1] * cos_value)


def hatch_segments(loops, spacing=3.0, angle_deg=45.0):
    if not loops:
        return []
    rotated = []
    for loop in loops:
        points = [(finite(point[0]), finite(point[1])) for point in loop or []
                  if isinstance(point, (list, tuple)) and len(point) >= 2]
        if len(points) >= 3:
            rotated.append([rotate_point(point, -angle_deg) for point in points])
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


def polygon_bounds(points):
    xs = [finite(point[0]) for point in points or []]
    ys = [finite(point[1]) for point in points or []]
    if not xs or not ys:
        return (0.0, 0.0, 0.0, 0.0)
    return (min(xs), min(ys), max(xs), max(ys))


def polygon_area(points):
    area = 0.0
    count = len(points or [])
    for index in range(count):
        current = points[index]
        following = points[(index + 1) % count]
        area += finite(current[0]) * finite(following[1]) - finite(following[0]) * finite(current[1])
    return abs(area / 2.0)


def wrapped_shape(shape):
    if shape is None:
        return None
    if hasattr(shape, "wrapped"):
        return shape.wrapped
    return shape


def load_step_shape(path):
    """
    STEP 读取：优先 CADQuery，退回 OCP STEPControl_Reader，返回 cq.Shape 或 TopoDS 形状
    """
    if not path or not os.path.isfile(path):
        raise DraftingError("找不到 STEP 文件：" + str(path))
    try:
        import cadquery as cq

        return cq.importers.importStep(path).val()
    except ImportError:
        pass
    except Exception as exc:
        raise DraftingError("STEP 读取失败：" + str(exc)[:200])
    try:
        from OCP.STEPControl import STEPControl_Reader
    except ImportError as exc:
        raise DependencyError("需要 cadquery 或 OCP 才能读取 STEP：" + str(exc))
    reader = STEPControl_Reader()
    status = reader.ReadFile(path)
    if status != 1:
        raise DraftingError("STEP 读取失败（状态 " + str(status) + "）")
    reader.TransferRoots()
    return reader.OneShape()


def shape_bbox(shape):
    target = wrapped_shape(shape)
    if target is None:
        return {"xMin": 0.0, "yMin": 0.0, "zMin": 0.0, "xMax": 0.0, "yMax": 0.0, "zMax": 0.0,
                "xMm": 0.0, "yMm": 0.0, "zMm": 0.0}
    try:
        from OCP.BRepBndLib import BRepBndLib
        from OCP.Bnd import Bnd_Box

        box = Bnd_Box()
        BRepBndLib.Add_s(target, box)
        bounds = box.Get()
        return {"xMin": bounds[0], "yMin": bounds[1], "zMin": bounds[2],
                "xMax": bounds[3], "yMax": bounds[4], "zMax": bounds[5],
                "xMm": bounds[3] - bounds[0], "yMm": bounds[4] - bounds[1],
                "zMm": bounds[5] - bounds[2]}
    except Exception:
        try:
            box = shape.BoundingBox()
            return {"xMin": box.xmin, "yMin": box.ymin, "zMin": box.zmin,
                    "xMax": box.xmax, "yMax": box.ymax, "zMax": box.zmax,
                    "xMm": box.xlen, "yMm": box.ylen, "zMm": box.zlen}
        except Exception:
            return {"xMin": 0.0, "yMin": 0.0, "zMin": 0.0, "xMax": 0.0, "yMax": 0.0, "zMax": 0.0,
                    "xMm": 0.0, "yMm": 0.0, "zMm": 0.0}


def make_projection_axis(view):
    try:
        from OCP.gp import gp_Ax2, gp_Dir, gp_Pnt
    except ImportError as exc:
        raise DependencyError("需要 OCP 才能做 HLR 投影：" + str(exc))
    view = str(view or "top").lower()
    if view == "front":
        return gp_Ax2(gp_Pnt(0.0, 0.0, 0.0), gp_Dir(0.0, -1.0, 0.0), gp_Dir(1.0, 0.0, 0.0))
    if view == "top":
        return gp_Ax2(gp_Pnt(0.0, 0.0, 0.0), gp_Dir(0.0, 0.0, 1.0), gp_Dir(1.0, 0.0, 0.0))
    if view == "side":
        return gp_Ax2(gp_Pnt(0.0, 0.0, 0.0), gp_Dir(1.0, 0.0, 0.0), gp_Dir(0.0, 1.0, 0.0))
    if view == "iso":
        return gp_Ax2(gp_Pnt(0.0, 0.0, 0.0), gp_Dir(1.0, -1.0, 1.0))
    raise DraftingError("未知投影视图：" + str(view))


def hlr_curve_of(edge, deflection):
    try:
        from OCP.BRepAdaptor import BRepAdaptor_Curve
        from OCP.GCPnts import GCPnts_QuasiUniformDeflection
        from OCP.GeomAbs import GeomAbs_Circle, GeomAbs_Line
    except ImportError as exc:
        raise DependencyError("需要 OCP 才能做 HLR 投影：" + str(exc))
    adaptor = BRepAdaptor_Curve(edge)
    kind = adaptor.GetType()
    if kind == GeomAbs_Line:
        first = adaptor.Value(adaptor.FirstParameter())
        last = adaptor.Value(adaptor.LastParameter())
        return {"type": "line", "points": [(first.X(), first.Y()), (last.X(), last.Y())]}
    if kind == GeomAbs_Circle:
        circle = adaptor.Circle()
        start = adaptor.FirstParameter()
        end = adaptor.LastParameter()
        if abs((end - start) - 2.0 * math.pi) < 1e-3:
            center = circle.Location()
            return {"type": "circle", "center": (center.X(), center.Y()), "radius": circle.Radius()}
    discretizer = GCPnts_QuasiUniformDeflection(adaptor, deflection)
    points = []
    if discretizer.IsDone():
        for index in range(1, discretizer.NbPoints() + 1):
            point = discretizer.Value(index)
            points.append((point.X(), point.Y()))
    else:
        first = adaptor.Value(adaptor.FirstParameter())
        last = adaptor.Value(adaptor.LastParameter())
        points = [(first.X(), first.Y()), (last.X(), last.Y())]
    if len(points) < 2:
        return None
    return {"type": "polyline", "points": points}


def collect_hlr_curves(compound, deflection):
    try:
        from OCP.TopAbs import TopAbs_EDGE
        from OCP.TopExp import TopExp_Explorer
        from OCP.TopoDS import TopoDS
    except ImportError as exc:
        raise DependencyError("需要 OCP 才能做 HLR 投影：" + str(exc))
    result = {"lines": [], "circles": [], "polylines": [], "edges": 0}
    if compound is None:
        return result
    explorer = TopExp_Explorer(compound, TopAbs_EDGE)
    while explorer.More():
        edge = TopoDS.Edge_s(explorer.Current())
        explorer.Next()
        result["edges"] += 1
        try:
            curve = hlr_curve_of(edge, deflection)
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


def hlr_project(shapes, view, deflection=0.08, with_hidden=True):
    """
    对一组实体做 HLR 投影，返回可见/隐藏线的二维结果（毫米）
    """
    try:
        from OCP.HLRAlgo import HLRAlgo_Projector
        from OCP.HLRBRep import HLRBRep_Algo, HLRBRep_HLRToShape
    except ImportError as exc:
        raise DependencyError("需要 OCP 才能做 HLR 投影：" + str(exc))
    targets = [wrapped_shape(shape) for shape in shapes or [] if shape is not None]
    if not targets:
        empty = {"lines": [], "circles": [], "polylines": [], "edges": 0}
        return {"visible": empty, "hidden": dict(empty), "ms": 0.0}
    started = time.time()
    algorithm = HLRBRep_Algo()
    for target in targets:
        algorithm.Add(target)
    algorithm.Projector(HLRAlgo_Projector(make_projection_axis(view)))
    algorithm.Update()
    algorithm.Hide()
    hlr_shapes = HLRBRep_HLRToShape(algorithm)
    visible = collect_hlr_curves(hlr_shapes.VCompound(), deflection)
    outline = collect_hlr_curves(hlr_shapes.OutLineVCompound(), deflection)
    for key in ("lines", "circles", "polylines"):
        visible[key].extend(outline[key])
    visible["edges"] += outline["edges"]
    hidden = {"lines": [], "circles": [], "polylines": [], "edges": 0}
    if with_hidden:
        hidden = collect_hlr_curves(hlr_shapes.HCompound(), deflection)
        hidden_outline = collect_hlr_curves(hlr_shapes.OutLineHCompound(), deflection)
        for key in ("lines", "circles", "polylines"):
            hidden[key].extend(hidden_outline[key])
        hidden["edges"] += hidden_outline["edges"]
    return {"visible": visible, "hidden": hidden, "ms": (time.time() - started) * 1000.0}


def hlr_bounds(result):
    points = []
    for curve in (result.get("visible") or {}, result.get("hidden") or {}):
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


def title_block_definition():
    """
    GB 标题栏块定义：静态线框/栏目标题 + 需填写的 ATTDEF 位置（块内坐标，原点在右下角）
    """
    width, height = TITLE_BLOCK_SIZE
    row = height / 4.0
    lines = []
    entities = []
    lines.append(((0.0, 0.0), (width, 0.0)))
    lines.append(((0.0, height), (width, height)))
    lines.append(((0.0, 0.0), (0.0, height)))
    lines.append(((width, 0.0), (width, height)))
    for index in range(1, 4):
        y = row * index
        lines.append(((0.0, y), (width, y)))
    row_widths = [
        [width * 0.56, width * 0.44],
        [width * 0.34, width * 0.14, width * 0.18, width * 0.17, width * 0.17],
        [width * 0.14, width * 0.14, width * 0.14, width * 0.14, width * 0.14, width * 0.30],
        [width * 0.56, width * 0.24, width * 0.20],
    ]
    for row_index, widths in enumerate(row_widths):
        y = row * (3 - row_index)
        cursor = 0.0
        for cell_width in widths[:-1]:
            cursor += cell_width
            lines.append(((cursor, y), (cursor, y + row)))
    labels = [
        ("名称 / TITLE", 1.6, row * 3 + row - 1.4, 2.1),
        ("图样代号 / DWG NO", width * 0.56 + 1.6, row * 3 + row - 1.4, 2.1),
        ("材料 / MATERIAL", 1.6, row * 2 + row - 1.4, 2.0),
        ("重量", width * 0.34 + 1.6, row * 2 + row - 1.4, 2.0),
        ("比例", width * 0.48 + 1.6, row * 2 + row - 1.4, 2.0),
        ("共 张", width * 0.66 + 1.6, row * 2 + row - 1.4, 2.0),
        ("第 张", width * 0.83 + 1.6, row * 2 + row - 1.4, 2.0),
        ("设计", 1.6, row + row - 1.4, 2.0),
        ("审核", width * 0.14 + 1.6, row + row - 1.4, 2.0),
        ("工艺", width * 0.28 + 1.6, row + row - 1.4, 2.0),
        ("标准化", width * 0.42 + 1.6, row + row - 1.4, 2.0),
        ("批准", width * 0.56 + 1.6, row + row - 1.4, 2.0),
        ("日期", width * 0.70 + 1.6, row + row - 1.4, 2.0),
        ("单位名称 / COMPANY", 1.6, row - 1.4, 2.0),
        ("阶段标记", width * 0.56 + 1.6, row - 1.4, 2.0),
        ("版本", width * 0.80 + 1.6, row - 1.4, 2.0),
    ]
    # 标签基线按字体的 ascent 下移，否则 2.1 mm 文字的上缘会压到单元格上边框
    labels = [(text, x, y - size * 0.86 - 0.2, size) for (text, x, y, size) in labels]
    attdefs = [
        ("TITLE_NAME", 1.6, row * 3 + 1.2, 4.2),
        ("DWG_NO", width * 0.56 + 1.6, row * 3 + 1.2, 3.6),
        ("MATERIAL", 1.6, row * 2 + 1.2, 2.9),
        ("WEIGHT", width * 0.34 + 1.6, row * 2 + 1.2, 2.8),
        ("SCALE", width * 0.48 + 1.6, row * 2 + 1.2, 3.0),
        ("SHEET_TOTAL", width * 0.66 + 1.6, row * 2 + 1.2, 2.8),
        ("SHEET_INDEX", width * 0.83 + 1.6, row * 2 + 1.2, 2.8),
        ("DESIGNER", 1.6, row + 1.2, 2.8),
        ("CHECKER", width * 0.14 + 1.6, row + 1.2, 2.8),
        ("PROCESS", width * 0.28 + 1.6, row + 1.2, 2.8),
        ("STANDARDIZER", width * 0.42 + 1.6, row + 1.2, 2.8),
        ("APPROVER", width * 0.56 + 1.6, row + 1.2, 2.8),
        ("DATE", width * 0.70 + 1.6, row + 1.2, 2.8),
        ("COMPANY", 1.6, 1.2, 2.9),
        ("STAGE", width * 0.56 + 1.6, 1.2, 2.8),
        ("REVISION", width * 0.80 + 1.6, 1.2, 2.8),
    ]
    return {
        "name": TITLE_BLOCK_NAME,
        "width": width,
        "height": height,
        "lines": lines,
        "labels": labels,
        "attdefs": attdefs,
    }


def revision_block_definition():
    width, height = REVISION_BLOCK_SIZE
    header_height = height / 2.0
    lines = [((0.0, 0.0), (width, 0.0)), ((0.0, height), (width, height)),
             ((0.0, 0.0), (0.0, height)), ((width, 0.0), (width, height)),
             ((0.0, header_height), (width, header_height))]
    column_widths = [width * 0.12, width * 0.11, width * 0.11, width * 0.26, width * 0.20, width * 0.20]
    cursor = 0.0
    for cell_width in column_widths[:-1]:
        cursor += cell_width
        lines.append(((cursor, 0.0), (cursor, height)))
    labels = [
        ("标记", 1.2, header_height + 1.0, 2.0),
        ("处数", width * 0.12 + 1.2, header_height + 1.0, 2.0),
        ("分区", width * 0.23 + 1.2, header_height + 1.0, 2.0),
        ("改版日期", width * 0.34 + 1.2, header_height + 1.0, 2.0),
        ("签名", width * 0.60 + 1.2, header_height + 1.0, 2.0),
        ("备注", width * 0.80 + 1.2, header_height + 1.0, 2.0),
    ]
    labels = [(text, x, y - size * 0.86 - 0.2, size) for (text, x, y, size) in labels]
    attdefs = []
    for index in range(2):
        y = 1.0 + index * (header_height / 2.0)
        attdefs.append(("REV" + str(index + 1) + "_MARK", 1.2, y, 2.4))
        attdefs.append(("REV" + str(index + 1) + "_COUNT", width * 0.12 + 1.2, y, 2.4))
        attdefs.append(("REV" + str(index + 1) + "_ZONE", width * 0.23 + 1.2, y, 2.4))
        attdefs.append(("REV" + str(index + 1) + "_DATE", width * 0.34 + 1.2, y, 2.4))
        attdefs.append(("REV" + str(index + 1) + "_SIGN", width * 0.60 + 1.2, y, 2.4))
        attdefs.append(("REV" + str(index + 1) + "_NOTE", width * 0.80 + 1.2, y, 2.4))
    return {
        "name": REVISION_BLOCK_NAME,
        "width": width,
        "height": height,
        "lines": lines,
        "labels": labels,
        "attdefs": attdefs,
    }


class Sheet:
    """
    单张图纸：图纸毫米、y 向上的工程坐标；实体统一序列化为 DXF/SVG/PDF/PNG
    """

    def __init__(self, sheet_id, title, sheet_size, drawing_no, sheet_index=1, sheet_total=1,
                 scale_label="见视图"):
        width, height = page_size_of(sheet_size)
        self.id = str(sheet_id)
        self.title = str(title)
        self.sheet_size = str(sheet_size).upper()
        self.width_mm = width
        self.height_mm = height
        self.drawing_no = str(drawing_no)
        self.sheet_index = int(sheet_index)
        self.sheet_total = int(sheet_total)
        self.scale_label = str(scale_label)
        margins = frame_margins_of(self.sheet_size)
        self.inner = {"left": margins["left"], "bottom": margins["others"],
                      "right": self.width_mm - margins["others"],
                      "top": self.height_mm - margins["others"]}
        self.entities = []
        self.dimensions = []
        self.block_inserts = []
        self.blocks = {}
        self.active_scale = 1.0
        self.stats = {
            "lines": 0, "circles": 0, "arcs": 0, "texts": 0, "dims": 0,
            "hatchSegments": 0, "views": 0, "visibleEdges": 0, "hiddenEdges": 0, "hlrMs": 0.0,
            "balloons": 0, "tables": 0, "blockAttribs": 0,
        }
        self.warnings = []
        self.title_rect = None
        self.revision_rect = None
        self.content = None

    def emit(self, entity, dxf_skip=False):
        entity["dxfSkip"] = bool(dxf_skip)
        self.entities.append(entity)

    def line(self, layer, x1, y1, x2, y2, dxf_skip=False):
        if not all(math.isfinite(value) for value in (x1, y1, x2, y2)):
            return
        self.stats["lines"] += 1
        self.emit({"type": "line", "layer": layer, "x1": x1, "y1": y1, "x2": x2, "y2": y2}, dxf_skip)

    def polyline(self, layer, points, closed=False, dxf_skip=False):
        cleaned = []
        for point in points or []:
            if not isinstance(point, (list, tuple)) or len(point) < 2:
                continue
            x = finite(point[0])
            y = finite(point[1])
            if cleaned and abs(cleaned[-1][0] - x) < 1e-6 and abs(cleaned[-1][1] - y) < 1e-6:
                continue
            cleaned.append((x, y))
        if len(cleaned) < 2:
            return
        self.stats["lines"] += 1
        self.emit({"type": "polyline", "layer": layer, "points": cleaned,
                   "closed": bool(closed)}, dxf_skip)

    def rect(self, layer, x, y, width, height, dxf_skip=False):
        self.polyline(layer, [(x, y), (x + width, y), (x + width, y + height), (x, y + height)],
                      True, dxf_skip)

    def circle(self, layer, cx, cy, radius, dxf_skip=False):
        if not all(math.isfinite(value) for value in (cx, cy, radius)) or radius <= 0:
            return
        self.stats["circles"] += 1
        self.emit({"type": "circle", "layer": layer, "cx": cx, "cy": cy, "r": radius}, dxf_skip)

    def arc(self, layer, cx, cy, radius, start_deg, end_deg, dxf_skip=False):
        if not all(math.isfinite(value) for value in (cx, cy, radius)) or radius <= 0:
            return
        start = start_deg % 360.0
        end = end_deg % 360.0
        if end <= start + 1e-6:
            end += 360.0
        self.stats["arcs"] += 1
        self.emit({"type": "arc", "layer": layer, "cx": cx, "cy": cy, "r": radius,
                   "startDeg": start, "endDeg": end}, dxf_skip)

    def text(self, layer, x, y, value, size=3.5, anchor="start", bold=False, rotate=0.0,
             dxf_skip=False, color=None):
        content = str(value if value is not None else "")
        if not content or not all(math.isfinite(number) for number in (x, y)):
            return
        self.stats["texts"] += 1
        self.emit({"type": "text", "layer": layer, "x": x, "y": y, "text": content,
                   "size": clamp(size, 1.2, 60.0), "anchor": anchor, "bold": bool(bold),
                   "rotate": finite(rotate), "color": color}, dxf_skip)

    def arrow_head(self, x, y, dx, dy, size=2.2, layer="DIM"):
        norm = math.hypot(dx, dy)
        if norm < 1e-6:
            return
        ux = dx / norm
        uy = dy / norm
        px = -uy
        py = ux
        length = finite(size, 2.2)
        width = length * 0.32
        self.line(layer, x, y, x - ux * length + px * width, y - uy * length + py * width)
        self.line(layer, x, y, x - ux * length - px * width, y - uy * length - py * width)

    def hatch(self, loops, spacing=3.0, angle=45.0, layer="HATCH"):
        segments = hatch_segments(loops, spacing, angle)
        for x1, y1, x2, y2 in segments:
            self.line(layer, x1, y1, x2, y2)
        self.stats["hatchSegments"] += len(segments)
        return len(segments)

    def draw_frame(self):
        margins = frame_margins_of(self.sheet_size)
        self.rect("FRAME", 0.0, 0.0, self.width_mm, self.height_mm)
        self.rect("FRAME", self.inner["left"], self.inner["bottom"],
                  self.inner["right"] - self.inner["left"], self.inner["top"] - self.inner["bottom"])
        title_width, title_height = TITLE_BLOCK_SIZE
        revision_width, revision_height = REVISION_BLOCK_SIZE
        self.title_rect = {"x": self.inner["right"] - title_width, "y": self.inner["bottom"],
                           "w": title_width, "h": title_height}
        self.revision_rect = {"x": self.inner["right"] - revision_width,
                              "y": self.inner["bottom"] + title_height,
                              "w": revision_width, "h": revision_height}
        span_x = self.inner["right"] - self.inner["left"]
        span_y = self.inner["top"] - self.inner["bottom"]
        columns = int(clamp(round(span_x / 50.0), 2, 10))
        rows = int(clamp(round(span_y / 50.0), 2, 10))
        letters = "ABCDEFGHJKLMNPQRSTUVWXYZ"
        # 标题栏/修订栏所在的分区不画底部分区号与刻线，避免压住栏内文字
        title_left = self.title_rect["x"] - 2.0
        title_right = self.title_rect["x"] + self.title_rect["w"] + 2.0

        def in_title_band(x):
            return title_left <= x <= title_right

        for index in range(1, columns):
            x = self.inner["left"] + span_x * index / columns
            self.line("FRAME", x, self.inner["top"], x, self.inner["top"] - 5.0)
            if not in_title_band(x):
                self.line("FRAME", x, self.inner["bottom"], x, self.inner["bottom"] + 5.0)
        for index in range(columns):
            x = self.inner["left"] + span_x * (index + 0.5) / columns
            self.text("FRAME", x, self.inner["top"] - 4.2, str(index + 1), 2.6, anchor="middle")
            if not in_title_band(x):
                self.text("FRAME", x, self.inner["bottom"] + 1.6, str(index + 1), 2.6, anchor="middle")
        for index in range(1, rows):
            y = self.inner["bottom"] + span_y * index / rows
            self.line("FRAME", self.inner["left"], y, self.inner["left"] - 5.0, y)
            self.line("FRAME", self.inner["right"], y, self.inner["right"] + 5.0, y)
        for index in range(rows):
            y = self.inner["bottom"] + span_y * (index + 0.5) / rows
            label = letters[index] if index < len(letters) else str(index + 1)
            # 分区号放在刻线外侧，避免与中心标记的短刻线相交
            self.text("FRAME", self.inner["left"] - 6.0, y - 1.2, label, 2.6, anchor="middle")
            self.text("FRAME", self.inner["right"] + 6.0, y - 1.2, label, 2.6, anchor="middle")
        center_x = (self.inner["left"] + self.inner["right"]) / 2.0
        center_y = (self.inner["bottom"] + self.inner["top"]) / 2.0
        self.line("FRAME", center_x, self.inner["top"], center_x, self.inner["top"] + 4.0)
        self.line("FRAME", center_x, self.inner["bottom"], center_x, self.inner["bottom"] - 4.0)
        self.line("FRAME", self.inner["left"], center_y, self.inner["left"] - 3.0, center_y)
        self.line("FRAME", self.inner["right"], center_y, self.inner["right"] + 3.0, center_y)
        self.content = {"left": self.inner["left"] + 6.0, "right": self.inner["right"] - 6.0,
                        "bottom": self.inner["bottom"] + 6.0, "top": self.inner["top"] - 6.0}

    def register_block(self, definition):
        self.blocks[definition["name"]] = definition

    def insert_block(self, name, x, y, attribs):
        definition = self.blocks.get(name)
        if definition is None:
            raise DraftingError("未注册的图块：" + str(name))
        self.block_inserts.append({"name": name, "x": finite(x), "y": finite(y),
                                   "attribs": dict(attribs or {})})
        self.stats["blockAttribs"] += len(attribs or {})

    def draw_title_block(self, meta):
        meta = dict(meta or {})
        self.register_block(title_block_definition())
        title_width, title_height = TITLE_BLOCK_SIZE
        origin_x = self.inner["right"] - title_width
        origin_y = self.inner["bottom"]
        attribs = {
            "TITLE_NAME": clip_text(str(meta.get("title") or self.title),
                                    TITLE_BLOCK_SIZE[0] * 0.56 - 4.0, 3.8),
            "DWG_NO": clip_text(str(meta.get("drawingNo") or self.drawing_no),
                                TITLE_BLOCK_SIZE[0] * 0.44 - 4.0, 3.4),
            "MATERIAL": str(meta.get("material") or ""),
            "WEIGHT": str(meta.get("weight") or ""),
            "SCALE": str(meta.get("scale") or self.scale_label),
            "SHEET_TOTAL": format_int(meta.get("sheetTotal") if meta.get("sheetTotal") is not None
                                      else self.sheet_total),
            "SHEET_INDEX": format_int(meta.get("sheetIndex") if meta.get("sheetIndex") is not None
                                      else self.sheet_index),
            "DESIGNER": str(meta.get("designer") or "iuniva"),
            "CHECKER": str(meta.get("checker") or "待审"),
            "PROCESS": str(meta.get("process") or "待审"),
            "STANDARDIZER": str(meta.get("standardizer") or "—"),
            "APPROVER": str(meta.get("approver") or "待批"),
            "DATE": str(meta.get("date") or time.strftime("%Y-%m-%d")),
            "COMPANY": str(meta.get("company") or "iuniva 五金模具工程"),
            "STAGE": str(meta.get("stage") or "设计"),
            "REVISION": str(meta.get("revision") or "A"),
        }
        self.insert_block(TITLE_BLOCK_NAME, origin_x, origin_y, attribs)
        self.title_rect = {"x": origin_x, "y": origin_y, "w": title_width, "h": title_height}

    def draw_revision_block(self, entries=None):
        self.register_block(revision_block_definition())
        revision_width, _revision_height = REVISION_BLOCK_SIZE
        origin_x = self.inner["right"] - revision_width
        origin_y = self.inner["bottom"] + TITLE_BLOCK_SIZE[1]
        attribs = {}
        for index in range(2):
            entry = entries[index] if entries and index < len(entries) else {}
            prefix = "REV" + str(index + 1)
            attribs[prefix + "_MARK"] = str(entry.get("mark") or ("A" if index == 0 else ""))
            attribs[prefix + "_COUNT"] = str(entry.get("count") or ("1" if index == 0 else ""))
            attribs[prefix + "_ZONE"] = str(entry.get("zone") or "")
            attribs[prefix + "_DATE"] = str(entry.get("date") or (time.strftime("%Y-%m-%d") if index == 0 else ""))
            attribs[prefix + "_SIGN"] = str(entry.get("sign") or "")
            attribs[prefix + "_NOTE"] = str(entry.get("note") or "")
        self.insert_block(REVISION_BLOCK_NAME, origin_x, origin_y, attribs)
        self.revision_rect = {"x": origin_x, "y": origin_y, "w": revision_width,
                              "h": REVISION_BLOCK_SIZE[1]}

    def view_label(self, x, y, label, sub_label="", size=3.4):
        self.text("TEXT", x, y, label, size, anchor="middle", bold=True)
        if sub_label:
            self.text("TEXT", x, y - 4.4, sub_label, 2.4, anchor="middle")

    def center_cross(self, cx, cy, size=6.0, layer="CENTER"):
        self.line(layer, cx - size / 2.0, cy, cx + size / 2.0, cy)
        self.line(layer, cx, cy - size / 2.0, cx, cy + size / 2.0)

    def center_line(self, x1, y1, x2, y2, extension=2.0, layer="CENTER"):
        norm = math.hypot(x2 - x1, y2 - y1)
        if norm < 1e-6:
            return
        ux = (x2 - x1) / norm
        uy = (y2 - y1) / norm
        self.line(layer, x1 - ux * extension, y1 - uy * extension,
                  x2 + ux * extension, y2 + uy * extension)

    def leader(self, from_point, elbow, to_point, label, size=2.5, layer="DIM", arrow=True):
        self.line(layer, from_point[0], from_point[1], elbow[0], elbow[1])
        self.line(layer, elbow[0], elbow[1], to_point[0], to_point[1])
        if arrow:
            self.arrow_head(from_point[0], from_point[1], elbow[0] - from_point[0],
                            elbow[1] - from_point[1], size=2.0, layer=layer)
        anchor = "start" if to_point[0] >= elbow[0] else "end"
        self.text(layer, to_point[0] + (1.0 if anchor == "start" else -1.0),
                  to_point[1] - 1.2, label, size, anchor=anchor)

    def balloon(self, number, target_point, position, radius=4.2, layer="BALLOON", elbow=None):
        self.circle(layer, position[0], position[1], radius)
        self.text(layer, position[0], position[1], str(number), max(2.4, radius * 0.9),
                  anchor="middle", bold=True)
        if elbow is None:
            direction = math.atan2(position[1] - target_point[1], position[0] - target_point[0])
            edge = (position[0] - math.cos(direction) * radius,
                    position[1] - math.sin(direction) * radius)
            self.line(layer, target_point[0], target_point[1], edge[0], edge[1])
            self.arrow_head(target_point[0], target_point[1], edge[0] - target_point[0],
                            edge[1] - target_point[1], size=2.0, layer=layer)
        else:
            self.line(layer, target_point[0], target_point[1], elbow[0], elbow[1])
            direction = math.atan2(position[1] - elbow[1], position[0] - elbow[0])
            edge = (position[0] - math.cos(direction) * radius,
                    position[1] - math.sin(direction) * radius)
            self.line(layer, elbow[0], elbow[1], edge[0], edge[1])
            self.arrow_head(target_point[0], target_point[1], elbow[0] - target_point[0],
                            elbow[1] - target_point[1], size=2.0, layer=layer)
        self.stats["balloons"] += 1

    def section_line(self, start, end, label="A", direction=(0.0, 1.0), extension=4.0):
        self.line("SECTION", start[0], start[1], end[0], end[1])
        norm = math.hypot(end[0] - start[0], end[1] - start[1])
        if norm < 1e-6:
            return
        ux = (end[0] - start[0]) / norm
        uy = (end[1] - start[1]) / norm
        for point, sign in ((start, -1.0), (end, 1.0)):
            for side in (-1.0, 1.0):
                arrow_tip = (point[0] + direction[0] * extension * side,
                             point[1] + direction[1] * extension * side)
                self.line("SECTION", point[0], point[1], arrow_tip[0], arrow_tip[1])
                self.arrow_head(point[0] + ux * sign * 0.01, point[1] + uy * sign * 0.01,
                                direction[0] * side, direction[1] * side, size=2.4, layer="SECTION")
            self.text("SECTION", point[0] + direction[0] * (extension + 3.0),
                      point[1] + direction[1] * (extension + 3.0), label, 4.0, anchor="middle", bold=True)

    def detail_callout(self, center, radius, label="I", scale_label="2:1", layer="DETAIL"):
        self.circle(layer, center[0], center[1], radius)
        direction = math.radians(45.0)
        anchor = (center[0] + math.cos(direction) * radius,
                  center[1] + math.sin(direction) * radius)
        end = (anchor[0] + 16.0, anchor[1] + 12.0)
        self.line(layer, anchor[0], anchor[1], end[0], end[1])
        self.arrow_head(anchor[0], anchor[1], end[0] - anchor[0], end[1] - anchor[1],
                        size=2.0, layer=layer)
        self.text(layer, end[0] + 1.0, end[1] + 4.0, label, 4.0, anchor="start", bold=True)
        self.text(layer, end[0] + 1.0, end[1], scale_label, 2.6, anchor="start")

    def surface_finish(self, x, y, value, size=2.8, direction="up", layer="TEXT"):
        sign = 1.0 if str(direction) == "up" else -1.0
        height = size * 1.6
        self.line(layer, x, y, x, y + sign * height)
        self.line(layer, x, y + sign * height, x + size * 0.9, y + sign * height * 1.45)
        self.line(layer, x + size * 0.9, y + sign * height * 1.45, x + size * 2.1, y + sign * height)
        self.line(layer, x + size * 2.1, y + sign * height, x + size * 3.4, y + sign * height)
        self.text(layer, x + size * 0.4, y + sign * (height + 2.2), str(value), size)

    def gdt_frame(self, x, y, symbol, tolerance, datums="", cell_height=6.0, size=2.6):
        symbol_text = GD_T_SYMBOLS.get(str(symbol), str(symbol))
        cells = [symbol_text, str(tolerance)]
        if datums:
            cells.append(str(datums))
        widths = [max(cell_height, text_width(cell, size) + 3.0) for cell in cells]
        total_width = sum(widths)
        self.rect("TEXT", x, y, total_width, cell_height)
        cursor = x
        for index, (cell, width) in enumerate(zip(cells, widths)):
            if index > 0:
                self.line("TEXT", cursor, y, cursor, y + cell_height)
            fitted = fit_text_size(cell, width - 1.2, size)
            self.text("TEXT", cursor + width / 2.0, y + cell_height / 2.0 - fitted / 2.0,
                      clip_text(cell, width - 1.2, fitted), fitted, anchor="middle")
            cursor += width
        return total_width

    def datum_symbol(self, x, y, label, size=4.0, direction="down"):
        sign = -1.0 if str(direction) == "down" else 1.0
        half = size * 0.6
        points = [(x - half, y), (x + half, y), (x, y + sign * size)]
        self.polyline("TEXT", points, True)
        self.text("TEXT", x, y + sign * size * 1.5, label, size * 0.9, anchor="middle", bold=True)

    def dim_h(self, x1, x2, base_y, ref_y, value, text=None, size=3.5, layer="DIM"):
        """
        水平尺寸标注的便捷别名，x1/x2 为被测量点 x，base_y 为尺寸线 y
        """
        return self.dim_horizontal(x1, x2, base_y, ref_y, value, text=text, size=size, layer=layer)

    def dim_v(self, y1, y2, base_x, ref_x, value, text=None, size=3.5, layer="DIM"):
        """
        垂直尺寸标注的便捷别名，y1/y2 为被测量点 y，base_x 为尺寸线 x
        """
        return self.dim_vertical(y1, y2, base_x, ref_x, value, text=text, size=size, layer=layer)

    def dim_horizontal(self, x1, x2, base_y, ref_y, value, text=None, size=3.5, layer="DIM"):
        left = min(x1, x2)
        right = max(x1, x2)
        direction = 1.0 if base_y >= ref_y else -1.0
        self.line(layer, left, ref_y + direction * 1.5, left, base_y + direction * 2.5)
        self.line(layer, right, ref_y + direction * 1.5, right, base_y + direction * 2.5)
        label = text if text is not None else format_mm(value)
        # 尺寸线在文字处断开，避免线从数字下方穿过
        center = (left + right) / 2.0
        half_gap = text_width(label, size) / 2.0 + 0.9
        if right - left > half_gap * 2.0 + 2.0:
            self.line(layer, left, base_y, center - half_gap, base_y)
            self.line(layer, center + half_gap, base_y, right, base_y)
        else:
            self.line(layer, left, base_y, right, base_y)
        self.arrow_head(left, base_y, -1.0, 0.0)
        self.arrow_head(right, base_y, 1.0, 0.0)
        self.text(layer, center, base_y + direction * 1.8, label, size, anchor="middle")
        self.entities[-1]["dxfSkip"] = True
        self.stats["dims"] += 1
        self.dimensions.append({"kind": "linear", "p1": (left, ref_y), "p2": (right, ref_y),
                                "base": ((left + right) / 2.0, base_y), "angle": 0.0,
                                "text": label, "layer": layer, "scale": self.active_scale})

    def dim_vertical(self, y1, y2, base_x, ref_x, value, text=None, size=3.5, layer="DIM"):
        bottom = min(y1, y2)
        top = max(y1, y2)
        direction = 1.0 if base_x >= ref_x else -1.0
        self.line(layer, ref_x + direction * 1.5, bottom, base_x + direction * 2.5, bottom)
        self.line(layer, ref_x + direction * 1.5, top, base_x + direction * 2.5, top)
        label = text if text is not None else format_mm(value)
        # 竖向尺寸线沿文字高度断开，文字偏移到线外
        center = (bottom + top) / 2.0
        half_gap = text_width(label, size) / 2.0 + 0.9
        if top - bottom > half_gap * 2.0 + 2.0:
            self.line(layer, base_x, bottom, base_x, center - half_gap)
            self.line(layer, base_x, center + half_gap, base_x, top)
        else:
            self.line(layer, base_x, bottom, base_x, top)
        self.arrow_head(base_x, bottom, 0.0, -1.0)
        self.arrow_head(base_x, top, 0.0, 1.0)
        self.text(layer, base_x + direction * 2.4, center, label, size,
                  anchor="middle", rotate=90.0)
        self.entities[-1]["dxfSkip"] = True
        self.stats["dims"] += 1
        self.dimensions.append({"kind": "linear", "p1": (ref_x, bottom), "p2": (ref_x, top),
                                "base": (base_x, (bottom + top) / 2.0), "angle": 90.0,
                                "text": label, "layer": layer, "scale": self.active_scale})

    def dim_aligned(self, p1, p2, distance, text=None, size=3.5, layer="DIM"):
        dx = p2[0] - p1[0]
        dy = p2[1] - p1[1]
        length = math.hypot(dx, dy)
        if length < 1e-6:
            return
        nx = -dy / length
        ny = dx / length
        offset = finite(distance)
        base1 = (p1[0] + nx * offset, p1[1] + ny * offset)
        base2 = (p2[0] + nx * offset, p2[1] + ny * offset)
        direction = 1.0 if offset >= 0 else -1.0
        self.line(layer, p1[0] + nx * direction * 1.5, p1[1] + ny * direction * 1.5, base1[0], base1[1])
        self.line(layer, p2[0] + nx * direction * 1.5, p2[1] + ny * direction * 1.5, base2[0], base2[1])
        self.line(layer, base1[0], base1[1], base2[0], base2[1])
        self.arrow_head(base1[0], base1[1], -nx * direction, -ny * direction)
        self.arrow_head(base2[0], base2[1], nx * direction, ny * direction)
        label = text if text is not None else format_mm(length)
        anchor_x = (base1[0] + base2[0]) / 2.0 + nx * direction * 1.6
        anchor_y = (base1[1] + base2[1]) / 2.0 + ny * direction * 1.6
        rotation = math.degrees(math.atan2(dy, dx))
        if rotation > 90.0 or rotation < -90.0:
            rotation += 180.0
        self.text(layer, anchor_x, anchor_y, label, size, anchor="middle", rotate=rotation)
        self.entities[-1]["dxfSkip"] = True
        self.stats["dims"] += 1
        self.dimensions.append({"kind": "aligned", "p1": p1, "p2": p2, "distance": offset,
                                "text": label, "layer": layer, "scale": self.active_scale})

    def dim_radius(self, center, radius, angle_deg, location, text=None, size=3.5, layer="DIM"):
        angle = math.radians(finite(angle_deg))
        arc_point = (center[0] + math.cos(angle) * radius, center[1] + math.sin(angle) * radius)
        self.line(layer, center[0], center[1], location[0], location[1])
        self.line(layer, arc_point[0], arc_point[1], location[0], location[1])
        self.arrow_head(arc_point[0], arc_point[1],
                        location[0] - arc_point[0], location[1] - arc_point[1])
        label = text if text is not None else "R" + format_mm(radius)
        self.text(layer, location[0] + 1.0, location[1] + 1.2, label, size)
        self.entities[-1]["dxfSkip"] = True
        self.stats["dims"] += 1
        self.dimensions.append({"kind": "radius", "center": center, "radius": radius,
                                "angle": finite(angle_deg), "location": location,
                                "text": label, "layer": layer, "scale": self.active_scale})

    def dim_diameter(self, center, radius, angle_deg, location, text=None, size=3.5, layer="DIM"):
        angle = math.radians(finite(angle_deg))
        first = (center[0] + math.cos(angle) * radius, center[1] + math.sin(angle) * radius)
        second = (center[0] - math.cos(angle) * radius, center[1] - math.sin(angle) * radius)
        self.line(layer, first[0], first[1], second[0], second[1])
        self.arrow_head(first[0], first[1], -math.cos(angle), -math.sin(angle))
        self.arrow_head(second[0], second[1], math.cos(angle), math.sin(angle))
        label = text if text is not None else "Φ" + format_mm(radius * 2.0)
        self.text(layer, location[0], location[1], label, size)
        self.entities[-1]["dxfSkip"] = True
        self.stats["dims"] += 1
        self.dimensions.append({"kind": "diameter", "center": center, "radius": radius,
                                "angle": finite(angle_deg), "location": location,
                                "text": label, "layer": layer, "scale": self.active_scale})

    def dim_angular(self, center, p1, p2, base, text=None, size=3.5, layer="DIM"):
        angle1 = math.atan2(p1[1] - center[1], p1[0] - center[0])
        angle2 = math.atan2(p2[1] - center[1], p2[0] - center[0])
        radius = math.hypot(base[0] - center[0], base[1] - center[1])
        start = math.degrees(min(angle1, angle2))
        end = math.degrees(max(angle1, angle2))
        self.arc(layer, center[0], center[1], radius, start, end)
        first = (center[0] + math.cos(angle1) * radius, center[1] + math.sin(angle1) * radius)
        second = (center[0] + math.cos(angle2) * radius, center[1] + math.sin(angle2) * radius)
        self.arrow_head(first[0], first[1], -math.sin(angle1), math.cos(angle1))
        self.arrow_head(second[0], second[1], math.sin(angle2), -math.cos(angle2))
        value = math.degrees(abs(angle2 - angle1))
        label = text if text is not None else format_mm(value, 1) + "°"
        mid = (angle1 + angle2) / 2.0
        self.text(layer, center[0] + math.cos(mid) * (radius + 2.0),
                  center[1] + math.sin(mid) * (radius + 2.0), label, size, anchor="middle")
        self.entities[-1]["dxfSkip"] = True
        self.stats["dims"] += 1
        self.dimensions.append({"kind": "angular", "center": center, "p1": p1, "p2": p2,
                                "base": base, "text": label, "layer": layer,
                                "scale": self.active_scale})

    def draw_table(self, x, y_top, columns, rows, row_height=6.0, header_height=7.0,
                   heading="", layer="TABLE", font_size=2.6):
        total_width = sum(finite(column.get("width", 20.0)) for column in columns)
        cursor = y_top
        if heading:
            self.rect(layer, x, cursor - header_height, total_width, header_height)
            self.text(layer, x + 2.0, cursor - header_height + 1.8,
                      clip_text(heading, total_width - 4.0, font_size + 0.5), font_size + 0.5, bold=True)
            cursor -= header_height
        body_height = header_height + len(rows) * row_height
        self.rect(layer, x, cursor - body_height, total_width, body_height)
        cell_x = x
        for index, column in enumerate(columns):
            width = finite(column.get("width", 20.0))
            if index > 0:
                self.line(layer, cell_x, cursor, cell_x, cursor - body_height)
            title = clip_text(column.get("title", ""), width - 1.6, font_size)
            self.text(layer, cell_x + width / 2.0, cursor - header_height + 2.0, title,
                      font_size, anchor="middle", bold=True)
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
                        text_x = cell_x + width - 1.4
                    else:
                        text_x = cell_x + 1.4
                    fitted = fit_text_size(value, width - 2.4, font_size)
                    self.text(layer, text_x, row_top - row_height + 2.0,
                              clip_text(value, width - 2.4, fitted), fitted, anchor=anchor)
                cell_x += width
        self.stats["tables"] += 1
        return body_height

    def bom_table(self, x, y_top, rows, heading="明细表 / BOM", row_height=5.2, font_size=2.4):
        columns = [
            {"title": "序号", "width": 10.0, "align": "middle"},
            {"title": "代号", "width": 26.0},
            {"title": "名称", "width": 42.0},
            {"title": "规格", "width": 34.0},
            {"title": "材料", "width": 26.0},
            {"title": "数量", "width": 12.0, "align": "middle"},
            {"title": "热处理", "width": 24.0},
            {"title": "备注", "width": 26.0},
        ]
        return self.draw_table(x, y_top, columns, rows, row_height=row_height,
                               header_height=7.0, heading=heading, font_size=font_size,
                               layer="BOM")

    def hole_table(self, x, y_top, rows, heading="孔表 / HOLE TABLE", row_height=5.2, font_size=2.4):
        columns = [
            {"title": "孔号", "width": 14.0, "align": "middle"},
            {"title": "X", "width": 22.0, "align": "end"},
            {"title": "Y", "width": 22.0, "align": "end"},
            {"title": "直径", "width": 20.0, "align": "middle"},
            {"title": "公差", "width": 26.0, "align": "middle"},
            {"title": "深度", "width": 18.0, "align": "middle"},
            {"title": "用途", "width": 30.0},
        ]
        return self.draw_table(x, y_top, columns, rows, row_height=row_height,
                               header_height=7.0, heading=heading, font_size=font_size)

    def notes_box(self, x, y_top, width, height, heading, notes, base_size=2.6, layer="TEXT"):
        self.rect(layer, x, y_top - height, width, height)
        self.text(layer, x + 2.0, y_top - 5.0, heading, 3.1, bold=True)
        cursor = y_top - 11.0
        size = finite(base_size, 2.6)
        for note in notes or []:
            for line in wrap_text(note, width - 4.0, size):
                if cursor < y_top - height + 2.6:
                    return
                self.text(layer, x + 2.0, cursor, line, size)
                cursor -= size * 1.9

    def draw_hlr_view(self, shapes, view, box, label="", sub_label="", with_hidden=True,
                      visible_layer="OUTLINE", hidden_layer="HIDDEN", margin=18.0):
        result = hlr_project(shapes, view, deflection=0.08, with_hidden=with_hidden)
        bounds = hlr_bounds(result)
        if bounds is None:
            return None
        model_width = max(1.0, bounds[2] - bounds[0])
        model_height = max(1.0, bounds[3] - bounds[1])
        scale, scale_label = fit_scale(model_width, model_height,
                                       max(10.0, box["w"] - margin * 2.0),
                                       max(10.0, box["h"] - margin * 2.0))
        offset_x = box["x"] + (box["w"] - model_width * scale) / 2.0
        offset_y = box["y"] + (box["h"] - model_height * scale) / 2.0 + 4.0
        mapper = make_mapper((bounds[0], bounds[1]), (bounds[2], bounds[3]),
                             offset_x, offset_y, scale)
        previous_scale = self.active_scale
        self.active_scale = scale
        for curve_name, layer in (("visible", visible_layer), ("hidden", hidden_layer)):
            curve = result.get(curve_name) or {}
            for line in curve.get("lines") or []:
                start = map_point(mapper, line[0][0], line[0][1])
                end = map_point(mapper, line[1][0], line[1][1])
                self.line(layer, start[0], start[1], end[0], end[1])
            for circle in curve.get("circles") or []:
                center = map_point(mapper, circle[0], circle[1])
                self.circle(layer, center[0], center[1], circle[2] * scale)
            for polyline in curve.get("polylines") or []:
                self.polyline(layer, [map_point(mapper, point[0], point[1]) for point in polyline])
        self.active_scale = previous_scale
        self.stats["views"] += 1
        self.stats["visibleEdges"] += int((result.get("visible") or {}).get("edges") or 0)
        self.stats["hiddenEdges"] += int((result.get("hidden") or {}).get("edges") or 0)
        self.stats["hlrMs"] += finite(result.get("ms"), 0.0)
        if label:
            self.view_label(box["x"] + box["w"] / 2.0, box["y"] - 2.0, label, sub_label)
        return {"mapper": mapper, "scale": scale, "scaleLabel": scale_label, "bounds": bounds}

    def dimensions_with_style(self):
        records = []
        for dimension in self.dimensions:
            record = dict(dimension)
            scale = finite(record.get("scale"), 1.0) or 1.0
            record["lfac"] = 1.0 / scale
            records.append(record)
        return records

    def svg_elements(self):
        elements = [dict(entity) for entity in self.entities]
        for insert in self.block_inserts:
            definition = self.blocks.get(insert["name"])
            if definition is None:
                continue
            origin_x = finite(insert["x"])
            origin_y = finite(insert["y"])
            for (start, end) in definition.get("lines") or []:
                elements.append({"type": "line", "layer": "TITLE",
                                 "x1": origin_x + start[0], "y1": origin_y + start[1],
                                 "x2": origin_x + end[0], "y2": origin_y + end[1]})
            for (label, x, y, size) in definition.get("labels") or []:
                elements.append({"type": "text", "layer": "TITLE", "x": origin_x + x,
                                 "y": origin_y + y, "text": label, "size": size,
                                 "anchor": "start", "bold": False, "rotate": 0.0})
            for (tag, x, y, size) in definition.get("attdefs") or []:
                value = str((insert.get("attribs") or {}).get(tag, "") or "")
                if value.strip() == "":
                    continue
                elements.append({"type": "text", "layer": "TITLE", "x": origin_x + x,
                                 "y": origin_y + y, "text": value, "size": size,
                                 "anchor": "start", "bold": False, "rotate": 0.0})
        return elements

    def render_svg(self):
        width = self.width_mm
        height = self.height_mm
        elements = self.svg_elements()
        parts = ['<?xml version="1.0" encoding="UTF-8"?>']
        parts.append('<svg xmlns="http://www.w3.org/2000/svg" width="' + svg_number(width)
                     + 'mm" height="' + svg_number(height) + 'mm" viewBox="0 0 '
                     + svg_number(width) + " " + svg_number(height)
                     + '" font-family="Noto Sans SC, PingFang SC, Microsoft YaHei, sans-serif">')
        parts.append("<title>" + escape_xml(self.title + " " + self.drawing_no + " 第"
                                            + str(self.sheet_index) + "张") + "</title>")
        parts.append("<desc>" + escape_xml("GB 图框制图，图层：" + "/".join(LAYER_ORDER)
                                           + "，尺寸为参考尺寸") + "</desc>")
        parts.append('<rect x="0" y="0" width="' + svg_number(width) + '" height="'
                     + svg_number(height) + '" fill="#ffffff"/>')
        for layer_name in LAYER_ORDER:
            layer_spec = LAYERS.get(layer_name, LAYERS["TEXT"])
            line_paths = []
            circles = []
            for element in elements:
                if element.get("layer") != layer_name:
                    continue
                entity_type = element.get("type")
                if entity_type == "line":
                    line_paths.append("M " + svg_number(element["x1"]) + " "
                                      + svg_number(height - element["y1"]) + " L "
                                      + svg_number(element["x2"]) + " "
                                      + svg_number(height - element["y2"]))
                elif entity_type == "polyline":
                    points = element.get("points") or []
                    if len(points) < 2:
                        continue
                    line_paths.append("M " + svg_number(points[0][0]) + " "
                                      + svg_number(height - points[0][1]))
                    for point in points[1:]:
                        line_paths.append("L " + svg_number(point[0]) + " "
                                          + svg_number(height - point[1]))
                    if element.get("closed"):
                        line_paths.append("Z")
                elif entity_type == "circle":
                    circles.append(element)
                elif entity_type == "arc":
                    radius = finite(element.get("r"))
                    start = math.radians(finite(element.get("startDeg")))
                    end = math.radians(finite(element.get("endDeg")))
                    steps = max(4, int(abs(math.degrees(end - start)) / 6.0))
                    points = []
                    for index in range(steps + 1):
                        angle = start + (end - start) * index / float(steps)
                        points.append((element["cx"] + radius * math.cos(angle),
                                       element["cy"] + radius * math.sin(angle)))
                    line_paths.append("M " + svg_number(points[0][0]) + " "
                                      + svg_number(height - points[0][1]))
                    for point in points[1:]:
                        line_paths.append("L " + svg_number(point[0]) + " "
                                          + svg_number(height - point[1]))
            if not line_paths and not circles:
                continue
            dash = ""
            if layer_name == "HIDDEN":
                dash = ' stroke-dasharray="4 2"'
            elif layer_name in ("CENTER", "SECTION"):
                dash = ' stroke-dasharray="10 2 2 2"'
            elif layer_name == "DETAIL":
                dash = ' stroke-dasharray="14 2 2 2 2 2"'
            stroke_width = finite(layer_spec.get("width"), 0.25)
            if layer_name == "OUTLINE":
                stroke_width = 0.5
            parts.append('<g data-layer="' + layer_name + '" fill="none" stroke="'
                         + layer_spec.get("svg", "#111827") + '" stroke-width="'
                         + svg_number(stroke_width) + '" stroke-linecap="round" stroke-linejoin="round"'
                         + dash + ">")
            if line_paths:
                parts.append('<path d="' + " ".join(line_paths) + '"/>')
            for circle in circles:
                parts.append('<circle cx="' + svg_number(circle["cx"]) + '" cy="'
                             + svg_number(height - circle["cy"]) + '" r="'
                             + svg_number(circle["r"]) + '"/>')
            parts.append("</g>")
        text_elements = [element for element in elements if element.get("type") == "text"]
        if text_elements:
            parts.append('<g data-layer="TEXT" stroke="none">')
            for element in text_elements:
                layer_spec = LAYERS.get(element.get("layer"), LAYERS["TEXT"])
                color = element.get("color") or layer_spec.get("svg") or "#111827"
                weight = ' font-weight="600"' if element.get("bold") else ""
                rotate = ""
                if abs(finite(element.get("rotate"), 0.0)) > 1e-3:
                    rotate = (' transform="rotate(' + svg_number(-finite(element["rotate"])) + " "
                              + svg_number(element["x"]) + " "
                              + svg_number(height - element["y"]) + ')"')
                parts.append('<text x="' + svg_number(element["x"]) + '" y="'
                             + svg_number(height - element["y"]) + '" font-size="'
                             + svg_number(element["size"]) + '" fill="' + color
                             + '" text-anchor="' + str(element.get("anchor") or "start") + '"'
                             + weight + rotate + ">" + escape_xml(element.get("text", "")) + "</text>")
            parts.append("</g>")
        parts.append("</svg>")
        return "\n".join(parts) + "\n"

    def build_dxf(self):
        """
        构造 R2010 DXF：GB 图层/线型/文字样式/尺寸样式、标题栏与改版栏块属性、真实 DIMENSION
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
        doc.header["$EXTMAX"] = (self.width_mm, self.height_mm, 0.0)
        for name, spec in LINETYPES.items():
            if name in doc.linetypes:
                continue
            pattern = list(spec.get("pattern") or [])
            if pattern:
                pattern[0] = sum(abs(value) for value in pattern[1:])
            try:
                doc.linetypes.add(name, pattern=pattern, description=str(spec.get("description") or ""))
            except Exception:
                continue
        for name in LAYER_ORDER:
            layer_spec = LAYERS.get(name, LAYERS["TEXT"])
            try:
                if name in doc.layers:
                    layer = doc.layers.get(name)
                    layer.color = layer_spec["aci"]
                    layer.dxf.linetype = layer_spec["linetype"]
                    layer.dxf.lineweight = 30
                else:
                    doc.layers.add(name, color=layer_spec["aci"],
                                   linetype=layer_spec["linetype"], lineweight=30)
            except Exception:
                try:
                    doc.layers.add(name, color=layer_spec["aci"])
                except Exception:
                    continue
        try:
            if TEXT_STYLE_NAME not in doc.styles:
                doc.styles.add(TEXT_STYLE_NAME, font="simsun.ttc")
        except Exception:
            pass
        dimstyle = doc.dimstyles.add(DIM_STYLE_BASE)
        dimstyle.dxf.dimtxt = 3.5
        dimstyle.dxf.dimasz = 2.2
        dimstyle.dxf.dimexe = 1.8
        dimstyle.dxf.dimexo = 1.6
        dimstyle.dxf.dimgap = 0.8
        dimstyle.dxf.dimdec = 1
        dimstyle.dxf.dimtad = 1
        dimstyle.dxf.dimlunit = 2
        dimstyle.dxf.dimzin = 8
        dimstyle.dxf.dimscale = 1.0
        dimstyle.dxf.dimtxsty = TEXT_STYLE_NAME if TEXT_STYLE_NAME in doc.styles else "Standard"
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
        added_entities = 0
        for entity in self.entities:
            if entity.get("dxfSkip"):
                continue
            entity_type = entity.get("type")
            layer = entity.get("layer") or "TEXT"
            try:
                if entity_type == "line":
                    modelspace.add_line((entity["x1"], entity["y1"]),
                                        (entity["x2"], entity["y2"]),
                                        dxfattribs={"layer": layer})
                    added_entities += 1
                elif entity_type == "polyline":
                    modelspace.add_lwpolyline(entity.get("points") or [],
                                              close=bool(entity.get("closed")),
                                              dxfattribs={"layer": layer})
                    added_entities += 1
                elif entity_type == "circle":
                    modelspace.add_circle((entity["cx"], entity["cy"]), entity["r"],
                                          dxfattribs={"layer": layer})
                    added_entities += 1
                elif entity_type == "arc":
                    modelspace.add_arc((entity["cx"], entity["cy"]), entity["r"],
                                       entity["startDeg"], entity["endDeg"],
                                       dxfattribs={"layer": layer})
                    added_entities += 1
                elif entity_type == "text":
                    text_entity = modelspace.add_text(
                        entity["text"], height=entity["size"],
                        dxfattribs={"layer": layer,
                                    "style": (TEXT_STYLE_NAME if TEXT_STYLE_NAME in doc.styles
                                              else "Standard"),
                                    "rotation": finite(entity.get("rotate"), 0.0)})
                    text_entity.set_placement(
                        (entity["x"], entity["y"]),
                        align=anchor_map.get(entity.get("anchor") or "start", TextEntityAlignment.LEFT))
                    added_entities += 1
            except Exception:
                continue
        added_dims = 0
        failed_dims = 0
        for dimension in self.dimensions_with_style():
            kind = dimension.get("kind")
            layer = dimension.get("layer") or "DIM"
            override = {"dimlfac": finite(dimension.get("lfac"), 1.0)}
            try:
                if kind == "linear":
                    if abs(finite(dimension.get("angle")) - 90.0) < 1e-6:
                        angle = 90.0
                    else:
                        angle = 0.0
                    dim = modelspace.add_linear_dim(
                        base=dimension["base"], p1=dimension["p1"], p2=dimension["p2"],
                        angle=angle, dimstyle=DIM_STYLE_BASE, text=dimension.get("text", "<>"),
                        override=override, dxfattribs={"layer": layer})
                elif kind == "aligned":
                    dim = modelspace.add_aligned_dim(
                        p1=dimension["p1"], p2=dimension["p2"],
                        distance=finite(dimension.get("distance")),
                        dimstyle=DIM_STYLE_BASE, text=dimension.get("text", "<>"),
                        override=override, dxfattribs={"layer": layer})
                elif kind == "radius":
                    dim = modelspace.add_radius_dim(
                        center=dimension["center"], radius=finite(dimension.get("radius")),
                        angle=finite(dimension.get("angle")), location=dimension.get("location"),
                        dimstyle=DIM_STYLE_BASE, text=dimension.get("text", "<>"),
                        override=override, dxfattribs={"layer": layer})
                elif kind == "diameter":
                    dim = modelspace.add_diameter_dim(
                        center=dimension["center"], radius=finite(dimension.get("radius")),
                        angle=finite(dimension.get("angle")), location=dimension.get("location"),
                        dimstyle=DIM_STYLE_BASE, text=dimension.get("text", "<>"),
                        override=override, dxfattribs={"layer": layer})
                elif kind == "angular":
                    dim = modelspace.add_angular_dim_3p(
                        base=dimension["base"], center=dimension["center"],
                        p1=dimension["p1"], p2=dimension["p2"],
                        dimstyle=DIM_STYLE_BASE, text=dimension.get("text", "<>"),
                        override=override, dxfattribs={"layer": layer})
                else:
                    continue
                dim.render()
                added_dims += 1
            except Exception:
                failed_dims += 1
                continue
        block_count = 0
        attrib_count = 0
        for name, definition in self.blocks.items():
            try:
                block = doc.blocks.new(name=name)
            except Exception:
                continue
            block_count += 1
            for (start, end) in definition.get("lines") or []:
                try:
                    block.add_line(start, end, dxfattribs={"layer": "TITLE"})
                except Exception:
                    continue
            for (label, x, y, size) in definition.get("labels") or []:
                try:
                    label_entity = block.add_text(label, height=size,
                                                  dxfattribs={"layer": "TITLE",
                                                              "style": TEXT_STYLE_NAME})
                    label_entity.set_placement((x, y), align=TextEntityAlignment.LEFT)
                except Exception:
                    continue
            for (tag, x, y, size) in definition.get("attdefs") or []:
                try:
                    block.add_attdef(tag, insert=(x, y), height=size,
                                     dxfattribs={"layer": "TITLE", "style": TEXT_STYLE_NAME})
                except Exception:
                    continue
        for insert in self.block_inserts:
            definition = self.blocks.get(insert["name"])
            if definition is None:
                continue
            origin_x = finite(insert["x"])
            origin_y = finite(insert["y"])
            try:
                block_reference = modelspace.add_blockref(
                    insert["name"], (origin_x, origin_y), dxfattribs={"layer": "TITLE"})
            except Exception:
                continue
            attdef_positions = {tag: (x, y, size)
                                for (tag, x, y, size) in definition.get("attdefs") or []}
            for tag, value in (insert.get("attribs") or {}).items():
                if tag not in attdef_positions:
                    continue
                x, y, size = attdef_positions[tag]
                try:
                    block_reference.add_attrib(
                        tag, str(value), insert=(origin_x + x, origin_y + y),
                        dxfattribs={"layer": "TITLE", "height": size, "style": TEXT_STYLE_NAME})
                    attrib_count += 1
                except Exception:
                    continue
        stats = {
            "entityCount": added_entities,
            "dimensionCount": added_dims,
            "failedDimensions": failed_dims,
            "blockCount": block_count,
            "attribCount": attrib_count,
            "layerNames": [name for name in LAYER_ORDER],
        }
        return doc, stats

    def write_svg(self, path):
        payload = self.render_svg()
        ensure_directory(os.path.dirname(os.path.abspath(path)))
        with open(path, "w", encoding="utf-8") as handle:
            handle.write(payload)
        return len(payload.encode("utf-8"))

    def write_dxf(self, path):
        doc, stats = self.build_dxf()
        ensure_directory(os.path.dirname(os.path.abspath(path)))
        doc.saveas(path)
        stats["dxfBytes"] = os.path.getsize(path) if os.path.isfile(path) else 0
        return stats


def ensure_directory(path):
    if path:
        os.makedirs(path, exist_ok=True)
    return path


def read_json(path):
    with open(path, "r", encoding="utf-8") as handle:
        return json.load(handle)


def write_json(path, payload):
    ensure_directory(os.path.dirname(os.path.abspath(path)))
    with open(path, "w", encoding="utf-8") as handle:
        json.dump(payload, handle, ensure_ascii=False)


def default_meta(name, sheet, material="", weight="", drawing_no=None):
    return {
        "title": sheet.title,
        "drawingNo": drawing_no or sheet.drawing_no,
        "material": material,
        "weight": weight,
        "scale": sheet.scale_label,
        "sheetTotal": sheet.sheet_total,
        "sheetIndex": sheet.sheet_index,
        "designer": "iuniva",
        "checker": "待审",
        "process": "待审",
        "standardizer": "—",
        "approver": "待批",
        "date": time.strftime("%Y-%m-%d"),
        "company": "iuniva 五金模具工程",
        "stage": "设计",
        "revision": "A",
        "name": str(name or ""),
    }


MATPLOTLIB_STATE = {"configured": False, "warning": ""}


def configure_matplotlib():
    if MATPLOTLIB_STATE["configured"]:
        return MATPLOTLIB_STATE
    try:
        import matplotlib
        matplotlib.use("Agg")
        from matplotlib import font_manager
    except ImportError as exc:
        raise DependencyError("需要 matplotlib 才能输出 PDF/PNG：" + str(exc))
    names = set()
    for font in font_manager.fontManager.ttflist:
        try:
            names.add(font.name)
        except Exception:
            continue
    chosen = ""
    warning = ""
    for candidate in FONT_CANDIDATES:
        if candidate in names:
            chosen = candidate
            break
    if not chosen:
        chosen = "DejaVu Sans"
        warning = "系统中没有找到中文字体（Arial Unicode MS/PingFang SC/Heiti TC），PDF/PNG 中文可能显示为方框"
    matplotlib.rcParams["font.family"] = "sans-serif"
    matplotlib.rcParams["font.sans-serif"] = [chosen, "DejaVu Sans", "sans-serif"]
    matplotlib.rcParams["axes.unicode_minus"] = False
    matplotlib.rcParams["pdf.fonttype"] = 42
    MATPLOTLIB_STATE.update({"configured": True, "warning": warning, "font": chosen})
    return MATPLOTLIB_STATE


def render_pdf_png(sheet, pdf_path, png_path, dpi=110):
    state = configure_matplotlib()
    import matplotlib.pyplot as plt
    from ezdxf.addons.drawing import Frontend, RenderContext
    from ezdxf.addons.drawing.config import BackgroundPolicy, ColorPolicy, Configuration
    from ezdxf.addons.drawing.matplotlib import MatplotlibBackend

    doc, _stats = sheet.build_dxf()
    figure = plt.figure(figsize=(sheet.width_mm / 25.4, sheet.height_mm / 25.4))
    axis = figure.add_axes([0.0, 0.0, 1.0, 1.0])
    backend = MatplotlibBackend(axis, adjust_figure=False)
    configuration = Configuration(background_policy=BackgroundPolicy.WHITE,
                                  color_policy=ColorPolicy.BLACK)
    Frontend(RenderContext(doc), backend, config=configuration).draw_layout(
        doc.modelspace(), finalize=True)
    axis.set_xlim(0.0, sheet.width_mm)
    axis.set_ylim(0.0, sheet.height_mm)
    axis.set_aspect("equal")
    axis.set_axis_off()
    figure.patch.set_facecolor("white")
    axis.set_facecolor("white")
    ensure_directory(os.path.dirname(os.path.abspath(pdf_path)))
    figure.savefig(pdf_path, format="pdf", dpi=dpi, facecolor="white")
    figure.savefig(png_path, format="png", dpi=dpi, facecolor="white")
    plt.close(figure)
    return state.get("warning") or ""


def inspect_dxf(path):
    try:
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
            audit_errors = len(doc.audit().errors)
        except Exception:
            audit_errors = -1
        attrib_count = 0
        for block in doc.blocks:
            for entity in block:
                if entity.dxftype() in ("ATTDEF", "ATTRIB"):
                    attrib_count += 1
        for insert in modelspace.query("INSERT"):
            attrib_count += len(list(insert.attribs))
        return {
            "ok": True,
            "dxfversion": doc.dxfversion,
            "insUnits": int(doc.header.get("$INSUNITS", 0)),
            "layerNames": sorted(layers),
            "entityCount": sum(counts.values()),
            "dimCount": counts.get("DIMENSION", 0),
            "counts": counts,
            "attribCount": attrib_count,
            "auditErrors": audit_errors,
        }
    except Exception as exc:
        return {"ok": False, "error": str(exc)[:300]}


def inspect_svg(path):
    try:
        with open(path, "r", encoding="utf-8") as handle:
            text = handle.read()
    except Exception as exc:
        return {"ok": False, "error": str(exc)[:200], "bytes": 0}
    lowered = text.lower()
    return {
        "ok": "<svg" in lowered and "</svg>" in lowered,
        "hasScript": "<script" in lowered or "javascript:" in lowered or "onload=" in lowered,
        "hasExternal": "xlink:href" in lowered or "<?xml-stylesheet" in lowered,
        "bytes": len(text.encode("utf-8")),
    }


def inspect_pdf(path, width_mm=0.0, height_mm=0.0):
    try:
        with open(path, "rb") as handle:
            header = handle.read(5).decode("ascii", errors="ignore")
    except Exception as exc:
        return {"ok": False, "checked": False, "error": str(exc)[:200]}
    result = {"ok": header == "%PDF-", "checked": False, "bytes": os.path.getsize(path)}
    try:
        import fitz

        document = fitz.open(path)
        page = document[0]
        page_width = float(page.rect.width) * MM_PER_PT
        page_height = float(page.rect.height) * MM_PER_PT
        document.close()
        result.update({"checked": True, "pageCount": 1,
                       "widthMm": round_number(page_width, 1),
                       "heightMm": round_number(page_height, 1),
                       "pageSizeOk": abs(page_width - width_mm) <= 3.0
                                     and abs(page_height - height_mm) <= 3.0})
        if width_mm > 0 and height_mm > 0 and not result["pageSizeOk"]:
            result["ok"] = False
    except ImportError:
        result["note"] = "缺少 PyMuPDF，跳过 PDF 页幅检查"
    except Exception as exc:
        result["note"] = str(exc)[:160]
    return result


def inspect_png(path, min_bytes=20000):
    try:
        size = os.path.getsize(path)
    except Exception:
        return {"ok": False, "bytes": 0}
    return {"ok": size >= min_bytes, "bytes": size}


def export_sheet(sheet, out_dir, formats=None, dpi=110, base_name=None):
    formats = [str(item).lower() for item in (formats or ["dxf", "svg", "pdf", "png"])]
    ensure_directory(out_dir)
    base = str(base_name or getattr(sheet, "file_base", "") or sheet.id)
    entry = {
        "id": sheet.id,
        "fileBase": base,
        "title": sheet.title,
        "sheetSize": sheet.sheet_size,
        "widthMm": round_number(sheet.width_mm, 1),
        "heightMm": round_number(sheet.height_mm, 1),
        "dxf": None,
        "svg": None,
        "pdf": None,
        "png": None,
        "dimCount": 0,
        "entityCount": 0,
        "layerNames": [],
        "attribCount": 0,
        "blocks": 0,
        "checks": {},
        "timings": {},
    }
    warnings = list(sheet.warnings)
    started = time.time()
    if "dxf" in formats:
        dxf_path = os.path.join(out_dir, base + ".dxf")
        stats = sheet.write_dxf(dxf_path)
        entry["dxf"] = os.path.abspath(dxf_path)
        entry["timings"]["dxfMs"] = round_number((time.time() - started) * 1000.0, 1)
        entry["dimCount"] = int(stats.get("dimensionCount", 0))
        entry["blocks"] = int(stats.get("blockCount", 0))
        entry["attribCount"] = int(stats.get("attribCount", 0))
        inspection = inspect_dxf(dxf_path)
        entry["checks"]["dxf"] = inspection
        if not inspection.get("ok"):
            warnings.append("图纸 " + sheet.id + " 的 DXF 回读失败：" + str(inspection.get("error"))[:160])
        else:
            entry["layerNames"] = inspection.get("layerNames") or []
            entry["entityCount"] = int(inspection.get("entityCount") or 0)
            if inspection.get("dxfversion") != "AC1024":
                warnings.append("图纸 " + sheet.id + " 不是 R2010 DXF")
            if int(inspection.get("insUnits") or 0) != 4:
                warnings.append("图纸 " + sheet.id + " 的 $INSUNITS 不是 4（毫米）")
            if entry["dimCount"] < 4:
                warnings.append("图纸 " + sheet.id + " 的 DIMENSION 实体只有 "
                                + str(entry["dimCount"]) + " 个（要求 ≥4）")
            if int(stats.get("failedDimensions") or 0) > 0:
                warnings.append("图纸 " + sheet.id + " 有 " + str(stats.get("failedDimensions"))
                                + " 个标注渲染失败")
    if "svg" in formats:
        svg_path = os.path.join(out_dir, base + ".svg")
        started_svg = time.time()
        try:
            bytes_written = sheet.write_svg(svg_path)
            entry["svg"] = os.path.abspath(svg_path)
            entry["timings"]["svgMs"] = round_number((time.time() - started_svg) * 1000.0, 1)
            checks = inspect_svg(svg_path)
            entry["checks"]["svg"] = checks
            if not checks.get("ok"):
                warnings.append("图纸 " + sheet.id + " 的 SVG 结构异常")
            if checks.get("hasScript"):
                warnings.append("图纸 " + sheet.id + " 的 SVG 含脚本")
            if checks.get("hasExternal"):
                warnings.append("图纸 " + sheet.id + " 的 SVG 含外链")
            entry["checks"]["svgBytes"] = bytes_written
        except Exception as exc:
            warnings.append("图纸 " + sheet.id + " 的 SVG 生成失败：" + str(exc)[:160])
    need_raster = "pdf" in formats or "png" in formats
    if need_raster:
        pdf_path = os.path.join(out_dir, base + ".pdf")
        png_path = os.path.join(out_dir, base + ".png")
        started_render = time.time()
        try:
            font_warning = render_pdf_png(sheet, pdf_path, png_path, dpi=dpi)
            if font_warning:
                warnings.append(font_warning)
            entry["timings"]["renderMs"] = round_number((time.time() - started_render) * 1000.0, 1)
            if os.path.isfile(pdf_path):
                entry["pdf"] = os.path.abspath(pdf_path)
                entry["checks"]["pdf"] = inspect_pdf(pdf_path, sheet.width_mm, sheet.height_mm)
                if not entry["checks"]["pdf"].get("ok"):
                    warnings.append("图纸 " + sheet.id + " 的 PDF 生成异常")
            if os.path.isfile(png_path):
                entry["png"] = os.path.abspath(png_path)
                entry["checks"]["png"] = inspect_png(png_path)
                if not entry["checks"]["png"].get("ok"):
                    warnings.append("图纸 " + sheet.id + " 的 PNG 体积过小")
        except DependencyError:
            raise
        except Exception as exc:
            warnings.append("图纸 " + sheet.id + " 的 PDF/PNG 渲染失败：" + str(exc)[:200])
    entry["warnings"] = warnings
    entry["timings"]["totalMs"] = round_number((time.time() - started) * 1000.0, 1)
    return entry


def export_sheets(sheets, out_dir, formats=None, dpi_map=None, name=""):
    entries = []
    warnings = []
    timings = {"sheets": []}
    for index, sheet in enumerate(sheets):
        dpi = (dpi_map or {}).get(sheet.sheet_size, 110)
        entry = export_sheet(sheet, out_dir, formats=formats, dpi=dpi,
                            base_name=getattr(sheet, "file_base", "") or None)
        entries.append(entry)
        warnings.extend(entry.get("warnings") or [])
        timings["sheets"].append(entry.get("timings") or {})
    if not entries:
        warnings.append("没有生成任何图纸")
    return {"ok": bool(entries), "entries": entries, "warnings": warnings, "timings": timings, "name": name}


def artifact_checks(entries):
    dim_total = sum(int(entry.get("dimCount") or 0) for entry in entries)
    layer_ok = all("FRAME" in (entry.get("layerNames") or [])
                   and "TITLE" in (entry.get("layerNames") or [])
                   and "DIM" in (entry.get("layerNames") or []) for entry in entries)
    svg_ok = all((entry.get("checks", {}).get("svg") or {}).get("ok")
                 and not (entry.get("checks", {}).get("svg") or {}).get("hasScript")
                 for entry in entries)
    pdf_ok = all((entry.get("checks", {}).get("pdf") or {}).get("ok")
                 for entry in entries if entry.get("pdf"))
    dxf_ok = all((entry.get("checks", {}).get("dxf") or {}).get("ok")
                 and (entry.get("checks", {}).get("dxf") or {}).get("insUnits") == 4
                 for entry in entries)
    per_sheet_ok = all(int(entry.get("dimCount") or 0) >= 4 for entry in entries)
    return {
        "sheetCount": len(entries),
        "dimensionEntities": dim_total,
        "dimPerSheetMin": 4,
        "dimTotalMin": 20,
        "dimPerSheetOk": per_sheet_ok,
        "dimTotalOk": dim_total >= 20,
        "layersOk": layer_ok,
        "dxfOk": dxf_ok,
        "svgNoScript": svg_ok,
        "pdfPageSizeOk": pdf_ok,
    }


def inspection_summary(entries):
    return {
        "sheets": [{
            "id": entry.get("id"),
            "sheetSize": entry.get("sheetSize"),
            "widthMm": entry.get("widthMm"),
            "heightMm": entry.get("heightMm"),
            "dimCount": entry.get("dimCount"),
            "entityCount": entry.get("entityCount"),
            "attribCount": entry.get("attribCount"),
            "blocks": entry.get("blocks"),
            "layerNames": entry.get("layerNames"),
            "hasSvg": bool(entry.get("svg")),
            "hasPdf": bool(entry.get("pdf")),
            "hasPng": bool(entry.get("png")),
        } for entry in entries],
        "totals": {
            "sheets": len(entries),
            "dimensionEntities": sum(int(entry.get("dimCount") or 0) for entry in entries),
            "entities": sum(int(entry.get("entityCount") or 0) for entry in entries),
            "attribs": sum(int(entry.get("attribCount") or 0) for entry in entries),
        },
    }

