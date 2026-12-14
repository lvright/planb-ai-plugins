"""
五金模具输入分析

解析板件图纸（DXF/DWG/PDF）与三维薄板件（STEP/STP/IGES/STL），输出板厚、展开轮廓、
圆孔、折弯、面积/周长、重量与 DFM 风险；2D 图纸按主视图外轮廓拉伸成产品实体，
3D 输入按薄板最小尺寸取板厚并写展开近似警告，STL 只做网格降级
DXF/DWG/PDF 复用同级 planb-cadquery 插件的图纸解析模块，STEP/IGES 复用其 STEP 模块

协议
    python3 hmold_analyze.py --input request.json --output result.json
    request:  { path, ext, workDir, options }
    result:   { ok, analysis, files, warnings, error }
    退出码 0 成功 / 1 可读错误 / 2 依赖缺失
"""
import json
import math
import os
import re
import shutil
import struct
import sys
import tempfile
import traceback

try:
    import hmold_sheetmetal
except ImportError:
    hmold_sheetmetal = None
try:
    import hmold_forming
except ImportError:
    hmold_forming = None

SCHEMA_ANALYSIS = "planb-hardware-mold/analysis/v1"
SCHEMA_MESH = "planb-hardware-mold/mesh/v1"
PLUGINS_ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
CADQUERY_PLUGIN = os.path.join(PLUGINS_ROOT, "planb-cadquery")
CAD_STEP_DIR = os.path.join(CADQUERY_PLUGIN, "host", "step")
CAD_DRAWING_DIR = os.path.join(CADQUERY_PLUGIN, "host", "drawing")
DEFAULT_THICKNESS_MM = 1.5
MAX_PRODUCT_TRIANGLES = 40000
MM_PER_PT = 25.4 / 72.0
DRAWING_FORMATS = ("dxf", "dwg", "pdf")
SOLID_FORMATS = ("step", "stp", "iges", "igs")
EXIT_OK = 0
EXIT_ERROR = 1
EXIT_DEPENDENCY = 2

DENSITY_FALLBACK = {
    "SPCC": 7.85,
    "SECC": 7.85,
    "SGCC": 7.85,
    "SUS304": 7.93,
    "SUS430": 7.70,
    "AL5052": 2.68,
    "AL6061": 2.70,
    "C2680": 8.50,
    "C1100": 8.90,
    "Q235": 7.85,
    "65Mn": 7.85,
}
THICKNESS_DEFAULT = {
    "SPCC": 1.5,
    "SECC": 1.5,
    "SGCC": 1.5,
    "SUS304": 1.5,
    "SUS430": 1.2,
    "AL5052": 1.5,
    "AL6061": 2.0,
    "C2680": 1.0,
    "C1100": 1.0,
    "Q235": 2.0,
    "65Mn": 1.5,
}
MATERIAL_ALIASES = {
    "SPCC": "SPCC", "冷轧板": "SPCC", "冷轧钢板": "SPCC",
    "SECC": "SECC", "电镀锌": "SECC", "电镀锌钢板": "SECC",
    "SGCC": "SGCC", "热镀锌": "SGCC", "热镀锌钢板": "SGCC",
    "SUS304": "SUS304", "304": "SUS304", "不锈钢": "SUS304",
    "SUS430": "SUS430", "430": "SUS430",
    "AL5052": "AL5052", "5052": "AL5052", "铝": "AL5052", "铝板": "AL5052",
    "AL6061": "AL6061", "6061": "AL6061",
    "C2680": "C2680", "黄铜": "C2680", "H62": "C2680",
    "C1100": "C1100", "紫铜": "C1100",
    "Q235": "Q235", "A3": "Q235", "碳钢": "Q235",
    "65MN": "65Mn", "65Mn": "65Mn", "弹簧钢": "65Mn",
}


class DependencyError(RuntimeError):
    """
    CADQuery/OCP/ezdxf/numpy/fitz 缺失
    """


class AnalysisError(RuntimeError):
    """
    可读的输入分析错误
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


def round_number(value, digits=3):
    try:
        number = float(value)
    except (TypeError, ValueError):
        return 0.0
    if not math.isfinite(number):
        return 0.0
    factor = 10 ** digits
    return round(number * factor) / factor


def clamp_number(value, low, high, fallback=0.0):
    try:
        number = float(value)
    except (TypeError, ValueError):
        return fallback
    if not math.isfinite(number):
        return fallback
    return max(low, min(high, number))


def clean_text(value):
    return re.sub(r"\s+", " ", str(value or "")).strip()


def file_label(path):
    return os.path.basename(str(path or ""))


def prepare_cad_paths():
    """
    同级 cadquery 插件目录：<plugins>/planb/planb-cadquery，运行时 home 下布局相同
    """
    if not os.path.isdir(CADQUERY_PLUGIN):
        raise DependencyError(
            "需要启用 planb-cadquery 插件（提供图纸解析与 STEP 几何 Python 模块）；"
            "请先安装或启用 CADQuery 插件后重试")
    for directory in (CAD_STEP_DIR, CAD_DRAWING_DIR):
        if not os.path.isdir(directory):
            raise DependencyError(
                "planb-cadquery 插件缺少 Python 模块目录 " + os.path.basename(directory) +
                "；请更新 CADQuery 插件到包含图纸/STEP 模块的版本")
        if directory not in sys.path:
            sys.path.insert(0, directory)


def import_cadquery():
    try:
        import cadquery as cq
    except ImportError as exc:
        raise DependencyError(
            "需要安装 cadquery/OCP 才能做板件几何分析：python3 -m pip install cadquery（" + str(exc) + "）")
    return cq


def import_step_modules():
    prepare_cad_paths()
    try:
        import step_heal
        import step_inspect
    except ImportError as exc:
        raise DependencyError("无法导入 planb-cadquery 的 STEP 模块：" + str(exc))
    return step_heal, step_inspect


def import_drawing_modules():
    prepare_cad_paths()
    try:
        import drawing_dxf
        import drawing_views
    except ImportError as exc:
        raise DependencyError("无法导入 planb-cadquery 的图纸解析模块：" + str(exc))
    return drawing_dxf, drawing_views


def import_fitz():
    try:
        import fitz
    except ImportError as exc:
        raise DependencyError(
            "PDF 输入需要 PyMuPDF：python3 -m pip install pymupdf（" + str(exc) + "）")
    return fitz


def import_numpy():
    try:
        import numpy
    except ImportError as exc:
        raise DependencyError("需要 numpy 才能解析 STL 网格：" + str(exc))
    return numpy


def normalize_material(value):
    text = clean_text(value)
    if not text:
        return ""
    key = text.upper().replace(" ", "")
    if key in DENSITY_FALLBACK:
        return key
    if key in MATERIAL_ALIASES:
        return MATERIAL_ALIASES[key]
    for alias, material in MATERIAL_ALIASES.items():
        if alias in text or alias.upper() in key:
            return material
    return ""


def parse_material_texts(texts):
    for value in texts or []:
        material = normalize_material(value)
        if material:
            return material
    return ""


def parse_thickness_texts(texts):
    """
    从标题栏/技术要求里读板厚：优先“板厚/料厚 t=1.5”，再退到 “1.5 mm” 样式
    """
    for value in texts or []:
        text = clean_text(value)
        if not text:
            continue
        match = re.search(r"(?:板厚|料厚|厚度|THICKNESS|T)\s*[=:：]?\s*(\d+(?:\.\d+)?)", text, re.IGNORECASE)
        if match:
            thickness = float(match.group(1))
            if 0.05 <= thickness <= 20.0:
                return round_number(thickness, 3)
    for value in texts or []:
        text = clean_text(value)
        match = re.search(r"(\d+(?:\.\d+)?)\s*(?:mm|毫米)", text, re.IGNORECASE)
        if match:
            thickness = float(match.group(1))
            if 0.1 <= thickness <= 12.0:
                return round_number(thickness, 3)
    return 0.0


def parse_scale_texts(texts):
    for value in texts or []:
        text = clean_text(value)
        for pattern in (r"(?<!\d)(\d+)\s*:\s*(\d+(?:\.\d+)?)", r"(?<!\d)(\d+(?:\.\d+)?)\s*:\s*(\d+)(?!\d)"):
            match = re.search(pattern, text)
            if not match:
                continue
            first = float(match.group(1))
            second = float(match.group(2))
            if first > 0 and second > 0:
                ratio = second / first
                if 0.02 <= ratio <= 50.0:
                    return round_number(ratio, 3)
    return 0.0


def scan_dxf_texts(dxf_path):
    """
    全局扫描 DXF 文本：板厚/材料/折弯注记常在视图包围盒之外的技术要求里
    """
    import ezdxf

    values = []
    try:
        document = ezdxf.readfile(dxf_path)
    except Exception:
        return values
    for entity in document.modelspace():
        kind = entity.dxftype()
        try:
            if kind == "TEXT":
                values.append(entity.dxf.text)
            elif kind == "MTEXT":
                values.append(entity.plain_text() if hasattr(entity, "plain_text") else entity.text)
            elif kind == "INSERT":
                for attrib in getattr(entity, "attribs", []):
                    values.append(attrib.dxf.text)
        except Exception:
            continue
        if len(values) >= 4000:
            break
    return [clean_text(value) for value in values if clean_text(value)]


def choose_drawing_view(views):
    """
    选主视图：面积优先，闭合轮廓加分，剖视图降权
    """
    best = None
    best_score = 0.0
    for view in views or []:
        points = view.get("profilePointsMm") or []
        if len(points) < 3:
            continue
        width = float(view.get("widthMm") or 0)
        height = float(view.get("heightMm") or 0)
        if width <= 0.5 or height <= 0.5:
            continue
        score = width * height
        if view.get("profileClosed"):
            score *= 1.25
        if view.get("viewKind") != "section":
            score *= 1.2
        if view.get("holes"):
            score *= 1.05
        if score > best_score:
            best_score = score
            best = view
    return best


def select_drawing_holes(view):
    """
    主视图圆孔：优先取闭环包含性判定的孔，退化时按圆直径占比筛选，同心圆只留最小直径
    """
    points = view.get("profilePointsMm") or []
    if points:
        xs = [float(point[0]) for point in points]
        ys = [float(point[1]) for point in points]
        span = min(max(xs) - min(xs), max(ys) - min(ys))
    else:
        span = 0.0
    circles = []
    for circle in view.get("holes") or []:
        diameter = float(circle.get("diameter") or 0)
        if diameter <= 0.2 or (span > 0 and diameter >= span * 0.98):
            continue
        circles.append({"xMm": float(circle.get("x") or 0), "yMm": float(circle.get("y") or 0),
                        "diameterMm": diameter})
    if not circles:
        for circle in view.get("holeCandidates") or []:
            diameter = float(circle.get("diameter") or 0)
            if diameter <= 0.2 or (span > 0 and diameter >= span * 0.45):
                continue
            circles.append({"xMm": float(circle.get("x") or 0), "yMm": float(circle.get("y") or 0),
                            "diameterMm": diameter})
    groups = []
    for circle in circles:
        for group in groups:
            distance = math.hypot(circle["xMm"] - group[0]["xMm"], circle["yMm"] - group[0]["yMm"])
            if distance <= max(0.3, span * 0.02):
                group.append(circle)
                break
        else:
            groups.append([circle])
    selected = []
    for group in groups:
        smallest = min(group, key=lambda item: item["diameterMm"])
        selected.append({
            "xMm": round_number(smallest["xMm"], 3),
            "yMm": round_number(smallest["yMm"], 3),
            "diameterMm": round_number(smallest["diameterMm"], 3),
        })
    selected.sort(key=lambda item: (item["diameterMm"], item["xMm"], item["yMm"]))
    return selected[:80]


def opening_shape_of(points):
    """
    内轮廓形状分类：圆孔/矩形/长槽/圆角矩形/异形，用于冲头分组与图纸表述
    """
    xs = [float(point[0]) for point in points]
    ys = [float(point[1]) for point in points]
    width = max(xs) - min(xs)
    height = max(ys) - min(ys)
    area = abs(polygon_area(points))
    box_area = max(1e-9, width * height)
    if len(points) == 4 and area >= box_area * 0.94:
        return "rect", width, height, area
    if min(width, height) > 0 and max(width, height) / min(width, height) >= 1.8 and area >= box_area * 0.70:
        return "slot", width, height, area
    if area >= box_area * 0.82:
        return "rounded-rect", width, height, area
    return "polygon", width, height, area


def point_in_polygon(point, polygon):
    """
    射线法判断点是否在多边形内，用于原始 DXF 内环与主视图轮廓的归属判断
    """
    x, y = float(point[0]), float(point[1])
    inside = False
    count = len(polygon or [])
    for index in range(count):
        x1, y1 = float(polygon[index][0]), float(polygon[index][1])
        x2, y2 = float(polygon[(index + 1) % count][0]), float(polygon[(index + 1) % count][1])
        if (y1 > y) != (y2 > y):
            cross = x1 + (y - y1) * (x2 - x1) / (y2 - y1)
            if x < cross:
                inside = not inside
    return inside


def collect_raw_closed_loops(dxf_path, view, outline, thickness):
    """
    直接读取 DXF 中闭合的 LWPOLYLINE/POLYLINE 内环，补充图纸解析器漏掉的内轮廓

    端子板一类图纸常用 CUTOUT 图层画异形开口；解析器的栅格/闭环装配在缺口、
    圆弧 bulge 或内环嵌套时会漏掉个别环，这里按实体本身的闭合性兜底。
    """
    if not dxf_path or not os.path.isfile(dxf_path):
        return []
    try:
        import ezdxf
        from ezdxf import path as ezpath
    except Exception:
        return []
    try:
        document = ezdxf.readfile(dxf_path)
    except Exception:
        return []
    bbox = view.get("bboxPt") or []
    if len(bbox) < 4:
        return []
    x0, y0, x1, y1 = (float(bbox[0]), float(bbox[1]), float(bbox[2]), float(bbox[3]))
    width_mm = float(view.get("widthMm") or 0.0)
    height_mm = float(view.get("heightMm") or 0.0)
    if x1 - x0 <= 1e-9 or y1 - y0 <= 1e-9 or width_mm <= 0 or height_mm <= 0:
        return []
    sx = width_mm / (x1 - x0)
    sy = height_mm / (y1 - y0)
    outline_box = None
    outline_area = 0.0
    if len(outline or []) >= 3:
        xs = [float(point[0]) for point in outline]
        ys = [float(point[1]) for point in outline]
        outline_box = (min(xs), min(ys), max(xs), max(ys))
        outline_area = abs(polygon_area(outline))
    found = []
    for entity in document.modelspace():
        try:
            kind = entity.dxftype()
            is_closed = False
            points_raw = []
            if kind == "LWPOLYLINE" and getattr(entity, "closed", False):
                is_closed = True
                try:
                    points_raw = [(float(vertex[0]), float(vertex[1])) for vertex in ezpath.make_path(entity).flattening(0.35)]
                except Exception:
                    points_raw = [(float(vertex[0]), float(vertex[1])) for vertex in entity.get_points("xy")]
            elif kind == "POLYLINE" and getattr(entity, "is_closed", False):
                is_closed = True
                try:
                    points_raw = [(float(vertex[0]), float(vertex[1])) for vertex in ezpath.make_path(entity).flattening(0.35)]
                except Exception:
                    points_raw = [(float(vertex[0]), float(vertex[1])) for vertex in entity.points()]
            if not is_closed or len(points_raw) < 3:
                continue
            local = [[round_number((point[0] - x0) * sx, 3), round_number((y1 - point[1]) * sy, 3)] for point in points_raw]
            area = abs(polygon_area(local))
            if area < 0.5:
                continue
            xs = [point[0] for point in local]
            ys = [point[1] for point in local]
            if outline_box is not None:
                margin = 0.8
                touches = (min(xs) <= outline_box[0] + margin or max(xs) >= outline_box[2] - margin
                           or min(ys) <= outline_box[1] + margin or max(ys) >= outline_box[3] - margin)
                width_ratio = (max(xs) - min(xs)) / max(1e-6, outline_box[2] - outline_box[0])
                height_ratio = (max(ys) - min(ys)) / max(1e-6, outline_box[3] - outline_box[1])
                if touches or width_ratio > 0.9 or height_ratio > 0.9 or (outline_area > 0 and area > outline_area * 0.45):
                    continue
                center = [(min(xs) + max(xs)) / 2.0, (min(ys) + max(ys)) / 2.0]
                if not point_in_polygon(center, outline):
                    continue
            shape, width, height, _area = opening_shape_of(local)
            found.append({
                "shape": shape,
                "name": "异形开口" if shape == "polygon" else ("长槽开口" if shape == "slot" else ("矩形开口" if shape == "rect" else "圆角矩形开口")),
                "stage": "web",
                "through": True,
                "diameterMm": 0.0,
                "widthMm": round_number(width, 3),
                "heightMm": round_number(height, 3),
                "areaMm2": round_number(area, 3),
                "perimeterMm": round_number(polygon_perimeter(local), 3),
                "xMm": round_number((min(xs) + max(xs)) / 2.0, 3),
                "yMm": round_number((min(ys) + max(ys)) / 2.0, 3),
                "pointsMm": local,
                "source": "raw-dxf-closed-loop",
            })
        except Exception:
            continue
    return found


def select_drawing_openings(view, holes, outline=None, dxf_path="", thickness_mm=1.0):
    """
    主视图全部开口：圆孔 + 闭合内轮廓（矩形/长槽/异形）

    只接受完全位于外轮廓内部、面积与包围盒明显小于外轮廓的内环；
    视图切分产生的“半个外形”“外形包围框”等伪内环必须排除。
    """
    outline_points = [(float(point[0]), float(point[1])) for point in (outline or [])
                      if isinstance(point, (list, tuple)) and len(point) >= 2]
    outline_box = None
    outline_area = 0.0
    if len(outline_points) >= 3:
        xs = [point[0] for point in outline_points]
        ys = [point[1] for point in outline_points]
        outline_box = (min(xs), min(ys), max(xs), max(ys))
        outline_area = abs(polygon_area(outline_points))
    openings = []
    for index, hole in enumerate(holes):
        diameter = float(hole.get("diameterMm") or 0.0)
        if diameter <= 0.2:
            continue
        openings.append({
            "id": "O" + str(len(openings) + 1),
            "shape": "circle",
            "name": "圆孔",
            "stage": "web",
            "through": True,
            "diameterMm": round_number(diameter, 3),
            "widthMm": round_number(diameter, 3),
            "heightMm": round_number(diameter, 3),
            "areaMm2": round_number(math.pi * diameter * diameter / 4.0, 3),
            "perimeterMm": round_number(math.pi * diameter, 3),
            "xMm": round_number(hole.get("xMm"), 3),
            "yMm": round_number(hole.get("yMm"), 3),
            "pointsMm": [],
            "source": "generic-drawing-circle",
        })
    seen_circles = [(float(item["xMm"]), float(item["yMm"]), float(item["diameterMm"])) for item in openings]
    existing_centers = [(float(item["xMm"]), float(item["yMm"]), float(item.get("areaMm2") or 0.0)) for item in openings]
    for pocket in view.get("pockets") or []:
        if not isinstance(pocket, dict):
            continue
        points = [[round_number(point[0], 3), round_number(point[1], 3)]
                  for point in (pocket.get("pointsMm") or []) if isinstance(point, (list, tuple)) and len(point) >= 2]
        if len(points) < 3:
            continue
        xs = [point[0] for point in points]
        ys = [point[1] for point in points]
        area = abs(polygon_area(points))
        if area < 0.5:
            continue
        if outline_box is not None:
            margin = 0.8
            touches = (min(xs) <= outline_box[0] + margin or max(xs) >= outline_box[2] - margin
                       or min(ys) <= outline_box[1] + margin or max(ys) >= outline_box[3] - margin)
            width_ratio = (max(xs) - min(xs)) / max(1e-6, outline_box[2] - outline_box[0])
            height_ratio = (max(ys) - min(ys)) / max(1e-6, outline_box[3] - outline_box[1])
            if touches or width_ratio > 0.85 or height_ratio > 0.85 or (outline_area > 0 and area > outline_area * 0.35):
                continue
        center_x = (min(xs) + max(xs)) / 2.0
        center_y = (min(ys) + max(ys)) / 2.0
        # 同心圆轮廓已在圆孔清单中出现，避免重复
        duplicate = False
        for circle_x, circle_y, diameter in seen_circles:
            if abs(center_x - circle_x) <= max(1.0, diameter * 0.3) and abs(center_y - circle_y) <= max(1.0, diameter * 0.3):
                duplicate = True
                break
        if duplicate:
            continue
        shape, width, height, _area = opening_shape_of(points)
        openings.append({
            "id": "O" + str(len(openings) + 1),
            "shape": shape,
            "name": "异形开口" if shape == "polygon" else ("长槽开口" if shape == "slot" else ("矩形开口" if shape == "rect" else "圆角矩形开口")),
            "stage": "web",
            "through": True,
            "diameterMm": 0.0,
            "widthMm": round_number(width, 3),
            "heightMm": round_number(height, 3),
            "areaMm2": round_number(area, 3),
            "perimeterMm": round_number(polygon_perimeter(points), 3),
            "xMm": round_number(center_x, 3),
            "yMm": round_number(center_y, 3),
            "pointsMm": points,
            "source": "generic-drawing-inner-loop",
        })
        existing_centers.append((round_number(center_x, 3), round_number(center_y, 3), round_number(area, 3)))
    for item in collect_raw_closed_loops(dxf_path, view, outline, thickness_mm):
        center = (float(item.get("xMm") or 0.0), float(item.get("yMm") or 0.0))
        duplicate = False
        for existing_x, existing_y, existing_area in existing_centers:
            if abs(center[0] - existing_x) <= 1.5 and abs(center[1] - existing_y) <= 1.5:
                duplicate = True
                break
        if duplicate:
            continue
        existing_centers.append((center[0], center[1], float(item.get("areaMm2") or 0.0)))
        item["id"] = "O" + str(len(openings) + 1)
        openings.append(item)
    return openings


def collect_drawing_texts(dxf_path, view, payload, extra_texts=None):
    values = []
    for item in view.get("texts") or []:
        values.append(item.get("text"))
    for item in extra_texts or []:
        values.append(item)
    if payload:
        title = payload.get("title") or {}
        for key in ("name", "number", "material", "scale"):
            values.append(title.get(key))
        calibration = payload.get("calibration") or {}
        values.append(calibration.get("drawingScale"))
    if dxf_path and os.path.isfile(dxf_path):
        try:
            values.extend(scan_dxf_texts(dxf_path))
        except Exception:
            pass
    texts = []
    for value in values:
        text = clean_text(value)
        if text and text not in texts:
            texts.append(text)
    return texts[:200]


def polygon_area(points):
    area = 0.0
    count = len(points or [])
    for index in range(count):
        current = points[index]
        following = points[(index + 1) % count]
        area += float(current[0]) * float(following[1]) - float(following[0]) * float(current[1])
    return area / 2.0


def polygon_perimeter(points, closed=True):
    total = 0.0
    count = len(points or [])
    for index in range(count - (0 if closed else 1)):
        current = points[index]
        following = points[(index + 1) % count]
        total += math.hypot(float(following[0]) - float(current[0]), float(following[1]) - float(current[1]))
    return total


def count_reflex_vertices(points):
    """
    凹顶点数量近似缺口数；L 形支架有 1 个凹角
    """
    count = len(points or [])
    if count < 4:
        return 0
    reflex = 0
    for index in range(count):
        previous = points[(index - 1) % count]
        current = points[index]
        following = points[(index + 1) % count]
        cross = ((float(current[0]) - float(previous[0])) * (float(following[1]) - float(current[1]))
                 - (float(current[1]) - float(previous[1])) * (float(following[0]) - float(current[0])))
        if cross < -1e-6:
            reflex += 1
    return reflex


def center_outline(points):
    xs = [float(point[0]) for point in points]
    ys = [float(point[1]) for point in points]
    center_x = (min(xs) + max(xs)) / 2.0
    center_y = (min(ys) + max(ys)) / 2.0
    return [(round_number(float(point[0]) - center_x, 3), round_number(float(point[1]) - center_y, 3))
            for point in points], center_x, center_y


def parse_bends(texts, blank_width_mm):
    """
    折弯注记：读“折弯 90° R1.5 上”这类文本，读不到就不臆造折弯
    """
    bends = []
    for value in texts or []:
        text = clean_text(value)
        if "折弯" not in text:
            continue
        angle_match = re.search(r"(\d+(?:\.\d+)?)\s*(?:°|度)", text)
        radius_match = re.search(r"R\s*(\d+(?:\.\d+)?)", text, re.IGNORECASE)
        angle = float(angle_match.group(1)) if angle_match else 90.0
        radius = float(radius_match.group(1)) if radius_match else 0.0
        direction = "down" if ("下" in text or "DOWN" in text.upper()) else "up"
        bends.append({
            "id": "B" + str(len(bends) + 1),
            "angleDeg": round_number(angle, 1),
            "radiusMm": round_number(radius, 3),
            "lengthMm": round_number(float(blank_width_mm or 0), 3),
            "direction": direction,
        })
        if len(bends) >= 6:
            break
    return bends


def tessellate_shape(shape, tolerance=0.3, angular_tolerance=0.4):
    vertices, triangles = shape.tessellate(tolerance, angular_tolerance)
    points = [[round_number(vertex.x, 3), round_number(vertex.y, 3), round_number(vertex.z, 3)]
              for vertex in vertices]
    indices = []
    for triangle in triangles:
        indices.extend([int(triangle[0]), int(triangle[1]), int(triangle[2])])
    return points, indices


def decimate_mesh(points, indices, max_triangles):
    """
    三角预算裁剪：按面片比例抽样，重建顶点表，保证预览文件可控
    """
    triangle_count = len(indices) // 3
    if triangle_count <= max_triangles:
        return points, indices
    step = max(1, int(math.ceil(triangle_count / float(max_triangles))))
    result_points = []
    result_indices = []
    for triangle in range(0, triangle_count, step):
        for corner in range(3):
            source = indices[triangle * 3 + corner]
            if source < 0 or source >= len(points):
                continue
            result_indices.append(len(result_points))
            result_points.append(points[source])
    return result_points, result_indices


def write_product_mesh(workdir, points, indices, source, warnings):
    if len(indices) < 3:
        warnings.append("产品三角网格为空，预览将按包围盒盒体显示")
        return None
    flat = []
    for point in points:
        flat.extend([round_number(point[0], 3), round_number(point[1], 3), round_number(point[2], 3)])
    path = os.path.join(workdir, "product-mesh.json")
    write_json(path, {
        "schema": SCHEMA_MESH,
        "source": source,
        "vertices": flat,
        "indices": [int(index) for index in indices],
    })
    return "product-mesh.json"


def section_area_from_volume(volume_mm3, thickness_mm):
    if thickness_mm <= 0:
        return 0.0
    return float(volume_mm3) / float(thickness_mm)


def surface_area_of(shape):
    try:
        return float(shape.Area())
    except Exception:
        return 0.0


def bbox_of(shape):
    try:
        box = shape.BoundingBox()
        return [float(box.xlen), float(box.ylen), float(box.zlen)]
    except Exception:
        return [0.0, 0.0, 0.0]


def opening_cutter(cq, opening, thickness):
    """
    圆孔/异形开口 -> 切除体；坐标按产品中心原点
    """
    diameter = float(opening.get("diameterMm") or 0.0)
    if diameter > 0.2:
        return (cq.Workplane("XY").center(float(opening.get("xMm") or 0.0), float(opening.get("yMm") or 0.0))
                .circle(diameter / 2.0).extrude(thickness + 2.0).translate((0, 0, -1.0)))
    points = opening.get("pointsMm") or []
    if len(points) < 3:
        return None
    return (cq.Workplane("XY").polyline([(float(point[0]), float(point[1])) for point in points]).close()
            .extrude(thickness + 2.0).translate((0, 0, -1.0)))


def build_extruded_product(cq, workdir, outline, holes, thickness, warnings, openings=None):
    """
    2D 展开轮廓 + 全部开口（圆孔/异形）拉伸成产品实体，输出 input/product.step
    """
    points, center_x, center_y = center_outline(outline)
    solid = None
    use_openings = openings if isinstance(openings, list) and openings else None
    try:
        workplane = cq.Workplane("XY").polyline(points).close().extrude(thickness)
        if use_openings:
            failed = []
            for opening in use_openings:
                try:
                    cutter = opening_cutter(cq, opening, thickness)
                    if cutter is None:
                        continue
                    workplane = workplane.cut(cutter)
                except Exception as exc:
                    failed.append(str(opening.get("id") or "opening") + ":" + str(exc)[:80])
            if failed:
                warnings.append("部分异形开口布尔切除失败：" + "；".join(failed[:4]))
        elif holes:
            try:
                for hole in holes:
                    workplane = (workplane.faces(">Z").workplane()
                                 .center(hole["xMm"] - center_x, hole["yMm"] - center_y)
                                 .circle(float(hole["diameterMm"]) / 2.0).cutThruAll())
            except Exception as exc:
                warnings.append("通孔布尔切除失败，改用圆柱逐孔切除：" + str(exc)[:120])
                for hole in holes:
                    cutter = (cq.Workplane("XY")
                              .center(hole["xMm"] - center_x, hole["yMm"] - center_y)
                              .circle(float(hole["diameterMm"]) / 2.0)
                              .extrude(thickness + 2.0).translate((0, 0, -1.0)))
                    workplane = workplane.cut(cutter)
        solid = workplane.val()
    except Exception as exc:
        width = max(0.5, max(point[0] for point in points) - min(point[0] for point in points))
        height = max(0.5, max(point[1] for point in points) - min(point[1] for point in points))
        warnings.append("主视图外轮廓无法拉伸，按包围盒盒体近似：" + str(exc)[:160])
        solid = cq.Workplane("XY").box(width, height, thickness, centered=(True, True, True)).val()
    solid = solid.translate(cq.Vector(0, 0, -thickness / 2.0))
    step_path = os.path.join(workdir, "product.step")
    cq.exporters.export(cq.Workplane(obj=solid), step_path)
    if not os.path.isfile(step_path) or os.path.getsize(step_path) < 200:
        raise AnalysisError("拉伸实体导出 STEP 失败：文件为空")
    return solid, "product.step"


def normalize_dxf_units(dxf_path, scratch, warnings):
    """
    把 DXF 单位统一成毫米：未声明或非毫米单位时，几何按毫米处理并写警告
    单位码不一致会把尺寸缩放成过大/过小，图纸解析的像素循环会退化到不可用耗时
    """
    import ezdxf

    try:
        document = ezdxf.readfile(dxf_path)
    except Exception:
        return dxf_path
    try:
        units = int(document.header.get("$INSUNITS", 0) or 0)
    except (TypeError, ValueError):
        units = 0
    if units == 4:
        return dxf_path
    try:
        document.header["$INSUNITS"] = 4
        patched = os.path.join(scratch, "units-mm.dxf")
        document.saveas(patched)
    except Exception:
        return dxf_path
    if units == 0:
        warnings.append("DXF 未声明单位（$INSUNITS=0），已按毫米读取；如原图是英寸请确认单位后重导")
    else:
        warnings.append("DXF 单位码为 " + str(units) + "（非毫米），已按图纸坐标数值当毫米读取；"
                        "尺寸须人工核对，建议在 CAD 中按毫米重新导出")
    return patched


def build_flat_pattern_result(cq, workdir, source_path, ext, flat, options, warnings):
    """
    钣金识别结果 -> 五金模具分析 schema：展开轮廓、全部开口、折弯与产品 STEP
    """
    outline = [[round_number(point[0], 3), round_number(point[1], 3)] for point in (flat.get("outline") or [])]
    if len(outline) < 3:
        return None
    openings = []
    for index, item in enumerate(flat.get("openings") or []):
        if not isinstance(item, dict):
            continue
        opening = dict(item)
        opening["id"] = str(opening.get("id") or ("O" + str(index + 1)))
        points = [[round_number(point[0], 3), round_number(point[1], 3)]
                  for point in (opening.get("pointsMm") or []) if isinstance(point, (list, tuple)) and len(point) >= 2]
        opening["pointsMm"] = points if len(points) >= 3 else None
        openings.append(opening)
    thickness = round_number(float(flat.get("thicknessMm") or 0.0), 3)
    if thickness <= 0.05:
        raise AnalysisError("钣金展开识别没有可靠板厚，无法建产品实体")
    measured_thickness = round_number(float(flat.get("measuredThicknessMm") or thickness), 3)
    solid, step_name = build_extruded_product(cq, workdir, outline, [], thickness, warnings, openings=openings)
    bbox = bbox_of(solid)
    volume = float(solid.Volume())
    surface_area = surface_area_of(solid)
    face_count = len(solid.Faces())
    texts = [clean_text(value) for value in (flat.get("texts") or []) if clean_text(value)]
    material = normalize_material(options.get("material")) or parse_material_texts(texts)
    if not material:
        material = "SPCC"
        warnings.append("图纸未识别到材料，按 SPCC 冷轧碳素钢估算；必须由用户确认牌号与镀层")
    density = DENSITY_FALLBACK.get(material, 7.85)
    flat_area = float(flat.get("flatAreaMm2") or 0.0)
    if flat_area <= 0.0:
        flat_area = abs(polygon_area(outline)) - sum(float(item.get("areaMm2") or 0.0) for item in openings)
    flat_perimeter = float(flat.get("flatPerimeterMm") or 0.0)
    if flat_perimeter <= 0.0:
        flat_perimeter = polygon_perimeter(outline)
    opening_perimeter = round_number(sum(float(item.get("perimeterMm") or 0.0) for item in openings), 2)
    weight = flat_area * thickness * density / 1000.0
    product_holes = []
    for index, item in enumerate(openings):
        if item.get("shape") != "circle":
            continue
        product_holes.append({
            "id": "H" + str(index + 1),
            "diameterMm": round_number(float(item.get("diameterMm") or 0.0), 3),
            "xMm": round_number(float(item.get("xMm") or 0.0), 3),
            "yMm": round_number(float(item.get("yMm") or 0.0), 3),
            "depthMm": round_number(thickness, 3),
            "through": True,
            "mode": "z",
            "kind": "round",
        })
    shape_counts = {}
    for item in openings:
        shape_counts[str(item.get("shape") or "polygon")] = shape_counts.get(str(item.get("shape") or "polygon"), 0) + 1
    features = {
        "hole": shape_counts.get("circle", 0),
        "slot": shape_counts.get("slot", 0) + shape_counts.get("rounded-rect", 0),
        "notch": 0,
        "pocket": shape_counts.get("rect", 0) + shape_counts.get("polygon", 0),
        "opening": len(openings),
    }
    bends = [dict(item) for item in (flat.get("bends") or []) if isinstance(item, dict)]
    title = clean_text(flat.get("title")) or os.path.splitext(file_label(source_path))[0]
    thickness_source = "input" if float(options.get("thicknessMm") or 0.0) > 0 else (
        "drawing" if measured_thickness > 0 else "material-default")
    notes = [
        flat.get("note") or "按钣金图纸识别结果生成展开平板毛坯",
        "2D 图纸为成形件视图；展开毛坯按规则化中面展开，折弯补偿与翼缘孔位置需工艺工程师复核",
        "全部内轮廓（圆孔/矩形/长槽/异形开口）已纳入冲裁模型；开口数量 " + str(len(openings)) + " 个",
    ]
    if bends:
        notes.append("识别折弯 " + str(len(bends)) + " 处，模具方案按落料冲孔 + 折弯工序分别估算")
    analysis = {
        "schema": SCHEMA_ANALYSIS,
        "source": {
            "file": file_label(source_path),
            "format": ext,
            "name": title,
            "base": "2d",
            "pythonUsed": True,
            "analyzer": flat.get("analyzer") or "sheetmetal-core",
            "warnings": list(warnings),
        },
        "product": {
            "name": title,
            "bboxMm": {"x": round_number(bbox[0], 2), "y": round_number(bbox[1], 2), "z": round_number(thickness, 3)},
            "volumeMm3": round_number(volume, 1),
            "surfaceAreaMm2": round_number(surface_area, 1),
            "weightG": round_number(weight, 1),
            "thicknessMm": round_number(thickness, 3),
            "thicknessSource": thickness_source,
            "flatAreaMm2": round_number(max(0.0, flat_area), 1),
            "flatPerimeterMm": round_number(flat_perimeter, 2),
            "openingPerimeterMm": opening_perimeter,
            "blankLengthMm": round_number(float(flat.get("lengthMm") or bbox[0]), 2),
            "blankWidthMm": round_number(float(flat.get("widthMm") or bbox[1]), 2),
            "outline": [[round_number(point[0], 3), round_number(point[1], 3)] for point in outline],
            "holes": product_holes,
            "openings": openings,
            "bends": bends,
            "flatPattern": {
                "source": flat.get("analyzer") or "sheetmetal-core",
                "mode": flat.get("mode") or "flat-view",
                "developed": (flat.get("mode") == "bent-flat-pattern"),
                "lengthMm": round_number(float(flat.get("lengthMm") or 0.0), 2),
                "widthMm": round_number(float(flat.get("widthMm") or 0.0), 2),
                "thicknessMm": round_number(thickness, 3),
                "measuredThicknessMm": measured_thickness,
                "webWidthMm": round_number(float(flat.get("webWidthMm") or 0.0), 2),
                "flangeBottomMm": round_number(float(flat.get("flangeBottomMm") or 0.0), 2),
                "flangeTopMm": round_number(float(flat.get("flangeTopMm") or 0.0), 2),
                "bendCount": len(bends),
                "note": flat.get("note") or "",
            },
            "features": features,
            "solidCount": 1,
            "faceCount": face_count,
            "materialHint": material,
        },
        "drawing": {
            "sheet": {
                "widthMm": round_number(float(flat.get("lengthMm") or bbox[0]), 2),
                "heightMm": round_number(float(flat.get("widthMm") or bbox[1]), 2),
                "scale": 1.0,
            },
            "outline": [[round_number(point[0], 3), round_number(point[1], 3)] for point in outline],
            "holes": [{"xMm": round_number(hole["xMm"], 3), "yMm": round_number(hole["yMm"], 3),
                       "diameterMm": round_number(hole["diameterMm"], 3)} for hole in product_holes],
            "thicknessMm": round_number(thickness, 3),
            "texts": texts[:80],
            "title": title,
            "views": flat.get("views") or [],
            "flatPattern": True,
        },
        "risks": [],
        "notes": notes,
        "productMeshPath": "",
        "productStepPath": step_name,
    }
    try:
        mesh_points, mesh_indices = tessellate_shape(solid, 0.3, 0.4)
        mesh_points, mesh_indices = decimate_mesh(mesh_points, mesh_indices, MAX_PRODUCT_TRIANGLES)
        analysis["productMeshPath"] = write_product_mesh(workdir, mesh_points, mesh_indices, "sheetmetal-flat", warnings)
    except Exception as exc:
        warnings.append("展开毛坯网格生成失败：" + str(exc)[:160])
    analysis["risks"] = build_drawing_risks(analysis)
    if flat.get("mode") == "bent-flat-pattern":
        analysis["risks"].append({
            "id": "R" + str(len(analysis["risks"]) + 1),
            "code": "flat-pattern-derived",
            "severity": "medium",
            "title": "折弯件展开毛坯为规则化推导",
            "detail": "图纸为 " + str(flat.get("shape") or "折弯") + " 形折弯件，已按中面展开为 "
                      + str(round_number(flat.get("lengthMm") or 0.0, 2)) + " × "
                      + str(round_number(flat.get("widthMm") or 0.0, 2)) + " mm 平板毛坯；展开长度与折弯补偿为估算",
            "suggestion": "按材料批次与实际折弯机做展开补偿验证；翼缘孔位置需试模确认",
        })
    flange_count = sum(1 for item in openings if str(item.get("stage") or "").startswith("flange"))
    if flange_count > 0:
        analysis["risks"].append({
            "id": "R" + str(len(analysis["risks"]) + 1),
            "code": "flange-holes-mapped",
            "severity": "low",
            "title": "翼缘孔按法兰带中心映射",
            "detail": str(flange_count) + " 个翼缘孔已映射到展开毛坯的上下法兰带中心，未逐孔读取法兰深度方向坐标",
            "suggestion": "如需精确孔位，请提供展开图或在 CAD 中标注法兰孔到边距离",
        })
    if len(openings) > 10:
        analysis["risks"].append({
            "id": "R" + str(len(analysis["risks"]) + 1),
            "code": "many-openings",
            "severity": "low",
            "title": "开口数量较多",
            "detail": "共识别 " + str(len(openings)) + " 个开口（圆孔/矩形/长槽/异形），冲孔工位与冲头数量需按模具类型拆分",
            "suggestion": "连续模需做排样与工位划分；复合模一次冲裁需校核压力机公称力",
        })
    return {
        "ok": True,
        "analysis": analysis,
        "files": [
            {"path": analysis.get("productMeshPath") or "", "label": "产品预览网格"},
            {"path": step_name, "label": "产品实体 STEP"},
        ],
        "warnings": warnings,
    }


def analyze_drawing(source_path, ext, workdir, options):
    """
    DXF/DWG/PDF：提取主视图外轮廓与圆孔，读取板厚/材料/折弯，拉伸成产品实体
    """
    cq = import_cadquery()
    warnings = []
    if ext in ("dxf", "dwg") and hmold_sheetmetal is not None:
        try:
            flat_pattern = hmold_sheetmetal.extract_flat_pattern(source_path, options, warnings)
        except Exception as exc:
            flat_pattern = None
            warnings.append("钣金展开识别异常，回退通用图纸解析：" + str(exc)[:240])
        if flat_pattern:
            try:
                return build_flat_pattern_result(cq, workdir, source_path, ext, flat_pattern, options, warnings)
            except Exception as exc:
                warnings.append("钣金展开毛坯生成失败，回退通用图纸解析：" + str(exc)[:240])
    drawing_dxf, drawing_views = import_drawing_modules()
    payload = None
    dxf_path = source_path
    texts = []
    scratch = tempfile.mkdtemp(prefix="planb-hardware-mold-drawing-")
    try:
        if ext == "pdf":
            view, texts, pdf_warnings = extract_pdf_drawing(source_path, scratch, drawing_views, drawing_dxf)
            warnings.extend(pdf_warnings)
            title_value = os.path.splitext(file_label(source_path))[0]
            scale_value = parse_scale_texts(texts)
        else:
            if ext == "dwg":
                try:
                    dxf_path, convert_warnings, converted = drawing_dxf.convert_dwg(source_path, scratch)
                except Exception as exc:
                    raise AnalysisError(
                        str(exc)[:600] if str(exc).strip()
                        else "DWG 转换失败；请安装 ODA File Converter，或从 CAD 导出 DXF 后重试")
                warnings.extend(convert_warnings or [])
                if not dxf_path:
                    raise AnalysisError("DWG 没有转换出 DXF；请安装 ODA File Converter，或从 CAD 导出 DXF 后重试")
            dxf_path = normalize_dxf_units(dxf_path, scratch, warnings)
            try:
                payload = drawing_dxf.extract(dxf_path, scratch, render_preview=False)
            except Exception as exc:
                raise AnalysisError("图纸解析失败：" + str(exc)[:300])
            warnings.extend(payload.get("warnings") or [])
            view = choose_drawing_view(payload.get("views") or [])
            if view is None:
                raise AnalysisError("图纸中没有找到闭合的产品主视图；请确认图纸包含零件外形轮廓，或提供 DXF")
            view_width = float(view.get("widthMm") or 0.0)
            view_height = float(view.get("heightMm") or 0.0)
            if view_width <= 0.5 or view_height <= 0.5 or view_width > 200000.0 or view_height > 200000.0:
                raise AnalysisError("主视图尺寸异常（" + str(round_number(view_width, 2)) + " × "
                                    + str(round_number(view_height, 2)) + " mm），请检查图纸单位与比例后重试")
            texts = collect_drawing_texts(dxf_path, view, payload)
            title_raw = payload.get("title") or {}
            title_value = (clean_text(title_raw.get("name")) or clean_text(title_raw.get("number"))
                           or os.path.splitext(file_label(source_path))[0])
            scale_value = parse_scale_texts([title_raw.get("scale")])
            if scale_value == 0.0:
                calibration = payload.get("calibration") or {}
                scale_value = round_number(calibration.get("scaleRatio") or 1.0, 3)
    finally:
        shutil.rmtree(scratch, ignore_errors=True)
    outline = [(round_number(point[0], 3), round_number(point[1], 3))
               for point in (view.get("profilePointsMm") or [])]
    if len(outline) < 3:
        raise AnalysisError("主视图外轮廓点数不足，无法拉伸成产品实体；请提供带闭合轮廓的 DXF/DWG/PDF")
    holes = select_drawing_holes(view)
    requested_thickness = clamp_number(options.get("thicknessMm"), 0.0, 60.0, 0.0)
    parsed_thickness = parse_thickness_texts(texts)
    material = normalize_material(options.get("material")) or parse_material_texts(texts)
    default_thickness = THICKNESS_DEFAULT.get(material, DEFAULT_THICKNESS_MM)
    thickness_source = "input"
    if requested_thickness > 0:
        thickness = round_number(requested_thickness, 3)
        thickness_source = "input"
    elif parsed_thickness > 0:
        thickness = parsed_thickness
        thickness_source = "drawing"
    else:
        thickness = default_thickness
        thickness_source = "material-default"
        warnings.append("图纸未标注板厚，按材料默认板厚 " + str(default_thickness)
                        + " mm 假设；可在参数 thicknessMm 里指定")
    raw_openings = select_drawing_openings(view, holes, outline, dxf_path, thickness)
    outline_points, center_x, center_y = center_outline(outline)
    openings = []
    for item in raw_openings:
        opening = dict(item)
        opening["xMm"] = round_number(float(item.get("xMm") or 0.0) - center_x, 3)
        opening["yMm"] = round_number(float(item.get("yMm") or 0.0) - center_y, 3)
        opening["pointsMm"] = [
            [round_number(float(point[0]) - center_x, 3), round_number(float(point[1]) - center_y, 3)]
            for point in (item.get("pointsMm") or [])
        ]
        openings.append(opening)
    solid, step_name = build_extruded_product(cq, workdir, outline, [], thickness, warnings, openings=openings)
    bbox = bbox_of(solid)
    volume = float(solid.Volume())
    surface_area = surface_area_of(solid)
    face_count = len(solid.Faces())
    flat_area = abs(polygon_area(outline_points))
    opening_area = sum(float(item.get("areaMm2") or 0.0) for item in openings)
    blank_area = max(0.0, flat_area - opening_area)
    perimeter = polygon_perimeter(outline_points)
    opening_perimeter = sum(float(item.get("perimeterMm") or 0.0) for item in openings)
    density = DENSITY_FALLBACK.get(material, 7.85)
    weight = blank_area * thickness * density / 1000.0
    try:
        mesh_points, mesh_indices = tessellate_shape(solid, 0.3, 0.4)
        mesh_points, mesh_indices = decimate_mesh(mesh_points, mesh_indices, MAX_PRODUCT_TRIANGLES)
    except Exception as exc:
        raise AnalysisError("拉伸实体三角化失败：" + str(exc)[:240])
    mesh_path = write_product_mesh(workdir, mesh_points, mesh_indices, "extruded-drawing", warnings)
    drawing_width = max(float(point[0]) for point in outline) - min(float(point[0]) for point in outline)
    drawing_height = max(float(point[1]) for point in outline) - min(float(point[1]) for point in outline)
    bends = parse_bends(texts, drawing_width)
    if bends:
        for bend in bends:
            if bend["radiusMm"] <= 0:
                bend["radiusMm"] = round_number(thickness * 1.0, 3)
            if bend["radiusMm"] < thickness:
                warnings.append("折弯内半径 R" + str(bend["radiusMm"]) + " 小于板厚 " + str(thickness)
                                + " mm，回弹与开裂风险需工艺评审")
    product_holes = []
    for index, hole in enumerate(holes):
        product_holes.append({
            "id": "H" + str(index + 1),
            "diameterMm": round_number(hole["diameterMm"], 3),
            "xMm": round_number(hole["xMm"] - center_x, 2),
            "yMm": round_number(hole["yMm"] - center_y, 2),
            "depthMm": thickness,
            "through": True,
            "mode": "z",
            "kind": "round",
        })
    shape_counts = {}
    for opening in openings:
        shape = str(opening.get("shape") or "polygon")
        shape_counts[shape] = shape_counts.get(shape, 0) + 1
    features = {
        "hole": shape_counts.get("circle", 0),
        "slot": shape_counts.get("slot", 0) + shape_counts.get("rounded-rect", 0),
        "notch": count_reflex_vertices(outline_points) // 2 if len(outline_points) > 4 else 0,
        "pocket": shape_counts.get("rect", 0) + shape_counts.get("polygon", 0),
        "opening": len(openings),
    }
    notes = [
        "2D 图纸按主视图外轮廓 + 全部闭合内轮廓拉伸成实体，厚度来源：" + thickness_source,
        "台阶、凸台与侧面特征不在 2D 主视图内，拉伸模型为板件近似",
        "展开面积按外轮廓多边形面积减全部开口面积计算，未计入折弯展开补偿",
        "圆孔、矩形、长槽与异形开口均来自主视图闭合内环；同心圆只保留最小直径（通常是通孔）",
    ]
    analysis = {
        "schema": SCHEMA_ANALYSIS,
        "source": {
            "file": file_label(source_path),
            "format": ext,
            "name": os.path.splitext(file_label(source_path))[0],
            "base": "2d",
            "pythonUsed": True,
            "warnings": list(warnings),
        },
        "product": {
            "name": title_value or os.path.splitext(file_label(source_path))[0],
            "bboxMm": {"x": round_number(bbox[0], 2), "y": round_number(bbox[1], 2), "z": round_number(thickness, 3)},
            "volumeMm3": round_number(volume, 1),
            "surfaceAreaMm2": round_number(surface_area, 1),
            "weightG": round_number(weight, 1),
            "thicknessMm": round_number(thickness, 3),
            "thicknessSource": thickness_source,
            "flatAreaMm2": round_number(blank_area, 1),
            "flatPerimeterMm": round_number(perimeter, 2),
            "openingPerimeterMm": round_number(opening_perimeter, 2),
            "blankLengthMm": round_number(drawing_width, 2),
            "blankWidthMm": round_number(drawing_height, 2),
            "outline": [[point[0], point[1]] for point in outline_points],
            "holes": product_holes,
            "openings": openings,
            "bends": bends,
            "flatPattern": {
                "source": "generic-drawing",
                "mode": "flat-view",
                "developed": False,
                "lengthMm": round_number(drawing_width, 2),
                "widthMm": round_number(drawing_height, 2),
                "thicknessMm": round_number(thickness, 3),
                "measuredThicknessMm": round_number(thickness, 3),
                "webWidthMm": round_number(drawing_height, 2),
                "flangeBottomMm": 0.0,
                "flangeTopMm": 0.0,
                "bendCount": len(bends),
                "note": "按图纸主视图外轮廓与全部闭合内环直接作为平板毛坯",
            },
            "features": features,
            "solidCount": 1,
            "faceCount": face_count,
            "materialHint": material,
        },
        "drawing": {
            "sheet": {
                "widthMm": round_number(drawing_width, 2),
                "heightMm": round_number(drawing_height, 2),
                "scale": round_number(scale_value if scale_value else 1.0, 3),
            },
            "outline": [[point[0], point[1]] for point in outline_points],
            "holes": [{"xMm": round_number(hole["xMm"] - center_x, 2),
                       "yMm": round_number(hole["yMm"] - center_y, 2),
                       "diameterMm": round_number(hole["diameterMm"], 3)} for hole in holes],
            "thicknessMm": round_number(thickness, 3),
            "texts": texts[:60],
            "title": title_value,
        },
        "risks": [],
        "notes": notes,
        "productMeshPath": mesh_path,
        "productStepPath": step_name,
    }
    analysis["risks"] = build_drawing_risks(analysis)
    return {
        "ok": True,
        "analysis": analysis,
        "files": [
            {"path": mesh_path, "label": "产品预览网格"},
            {"path": step_name, "label": "产品实体 STEP"},
        ],
        "warnings": warnings,
    }


def build_drawing_risks(analysis):
    """
    2D 图纸的几何 DFM 风险：孔径/孔边距/折弯半径/板厚边界，不替代工艺评审
    """
    risks = []
    product = analysis.get("product") or {}
    outline = product.get("outline") or []
    thickness = float(product.get("thicknessMm") or 0.0)
    holes = product.get("holes") or []
    material = str(product.get("materialHint") or "")

    def add(code, severity, title, detail, suggestion):
        risks.append({
            "id": "R" + str(len(risks) + 1),
            "code": code,
            "severity": severity,
            "title": title,
            "detail": detail,
            "suggestion": suggestion,
        })

    if thickness > 0 and thickness < 0.2:
        add("thickness-too-thin", "high", "板厚低于冷冲压下限",
            "板厚 " + str(thickness) + " mm 小于 0.2 mm，冲裁间隙与送料稳定性难以控制",
            "改用 0.3 mm 以上板材，或与专业厂确认微薄料冲压工艺")
    if thickness > 4.0:
        add("thickness-above-sweet-spot", "medium", "板厚偏大",
            "板厚 " + str(thickness) + " mm 超出常规冷冲压经济区间（0.2–4 mm）",
            "确认压力机吨位与模具强度，必要时改用热冲压或机加工方案")
    for hole in holes:
        diameter = float(hole.get("diameterMm") or 0.0)
        if diameter <= 0:
            continue
        if thickness > 0 and diameter < thickness:
            add("hole-smaller-than-thickness", "high", "孔径小于板厚",
                "孔 " + str(hole.get("id")) + " 的 Φ" + str(diameter) + " 小于板厚 " + str(thickness)
                + " mm，冲孔凸模细长易折断",
                "孔径放大到 ≥ 板厚，或采用先冲小孔再扩孔的工艺")
        edge_distance = hole_edge_distance(hole, outline)
        if edge_distance is not None and thickness > 0 and edge_distance < 1.2 * thickness:
            add("hole-to-edge-too-small", "medium", "孔边距偏小",
                "孔 " + str(hole.get("id")) + " 到外轮廓最小距离 " + str(round_number(edge_distance, 2))
                + " mm，小于 1.2 × 板厚",
                "孔位内移或减小孔径；孔边距对模具寿命与毛刺影响大")
    for bend in product.get("bends") or []:
        radius = float(bend.get("radiusMm") or 0.0)
        if thickness > 0 and radius > 0 and radius < thickness:
            add("bend-radius-below-thickness", "medium", "折弯半径小于板厚",
                "折弯 " + str(bend.get("id")) + " 的 R" + str(radius) + " 小于板厚 " + str(thickness)
                + " mm，外侧易开裂",
                "折弯内半径取 ≥ 1.0–1.5 倍板厚，并按材料回弹补偿")
    if material in ("SUS304", "SUS430", "65Mn"):
        add("hard-material-springback", "medium", "高强/不锈钢材料回弹",
            "材料 " + material + " 的回弹与加工硬化明显，折弯角度需预补偿",
            "首件试模测量回弹角，必要时在模具上做角度补偿")
    if len(outline) > 60:
        add("outline-complex", "low", "外轮廓顶点较多",
            "主视图外轮廓 " + str(len(outline)) + " 个顶点，落料凹模加工与研配成本上升",
            "核对轮廓精度要求，必要时拆分工序")
    return risks


def hole_edge_distance(hole, outline):
    """
    点到外轮廓所有边的最近距离
    """
    if not outline or len(outline) < 3:
        return None
    x = float(hole.get("xMm") or 0.0)
    y = float(hole.get("yMm") or 0.0)
    best = None
    count = len(outline)
    for index in range(count):
        ax, ay = float(outline[index][0]), float(outline[index][1])
        bx, by = float(outline[(index + 1) % count][0]), float(outline[(index + 1) % count][1])
        dx = bx - ax
        dy = by - ay
        length_squared = dx * dx + dy * dy
        if length_squared <= 1e-12:
            distance = math.hypot(x - ax, y - ay)
        else:
            ratio = max(0.0, min(1.0, ((x - ax) * dx + (y - ay) * dy) / length_squared))
            distance = math.hypot(x - (ax + ratio * dx), y - (ay + ratio * dy))
        if best is None or distance < best:
            best = distance
    return best


def detect_solid_holes(shape, thickness_axis, thickness_mm):
    """
    从圆柱面识别通孔：半径取圆柱面半径，轴线位置投影成孔中心
    """
    from OCP.BRepAdaptor import BRepAdaptor_Surface
    from OCP.GeomAbs import GeomAbs_Cylinder
    from OCP.TopAbs import TopAbs_FACE
    from OCP.TopExp import TopExp_Explorer
    from OCP.TopoDS import TopoDS

    holes = []
    seen = set()
    try:
        explorer = TopExp_Explorer(shape.wrapped, TopAbs_FACE)
        while explorer.More():
            face = TopoDS.Face_s(explorer.Current())
            explorer.Next()
            try:
                surface = BRepAdaptor_Surface(face)
                if surface.GetType() != GeomAbs_Cylinder:
                    continue
                cylinder = surface.Cylinder()
                radius = float(cylinder.Radius())
                axis = cylinder.Axis()
                direction = axis.Direction()
                location = axis.Location()
                components = [abs(float(direction.X())), abs(float(direction.Y())), abs(float(direction.Z()))]
                if components[thickness_axis] < 0.95:
                    continue
                coordinates = [float(location.X()), float(location.Y()), float(location.Z())]
                plane_axes = [index for index in range(3) if index != thickness_axis]
                area = 0.0
                try:
                    from OCP.BRepGProp import BRepGProp
                    from OCP.GProp import GProp_GProps

                    props = GProp_GProps()
                    BRepGProp.SurfaceProperties_s(face, props)
                    area = float(props.Mass())
                except Exception:
                    area = 0.0
                height = area / (2.0 * math.pi * radius) if radius > 0 and area > 0 else 0.0
                key = (round(coordinates[plane_axes[0]], 2), round(coordinates[plane_axes[1]], 2),
                       round(radius * 2.0, 2))
                if key in seen:
                    continue
                seen.add(key)
                holes.append({
                    "xMm": coordinates[plane_axes[0]],
                    "yMm": coordinates[plane_axes[1]],
                    "diameterMm": radius * 2.0,
                    "depthMm": height if height > 0 else float(thickness_mm),
                    "through": height <= 0 or height >= float(thickness_mm) * 0.85,
                })
            except Exception:
                continue
    except Exception:
        return holes
    holes.sort(key=lambda item: (item["diameterMm"], item["xMm"], item["yMm"]))
    return holes[:120]


def analyze_solid(source_path, ext, workdir, options):
    """
    STEP/IGES 薄板件：包围盒/体积/表面积/孔/板厚，展开按薄板近似
    """
    cq = import_cadquery()
    step_heal, step_inspect = import_step_modules()
    warnings = []
    inspected = step_inspect.inspect_step(source_path, heal=True)
    if not inspected or inspected.get("ok") is not True:
        raise AnalysisError("STEP/IGES 读取失败：" + str((inspected or {}).get("error") or "未知原因")[:300])
    warnings.extend(inspected.get("warnings") or [])
    shape = cq.Shape.cast(step_inspect.read_shape(source_path))
    bbox = [float(value) for value in (inspected.get("bboxMm") or [0.0, 0.0, 0.0])]
    volume = float(inspected.get("volumeMm3") or 0.0)
    if volume <= 0:
        raise AnalysisError("实体体积为 0，无法做薄板展开分析；请确认模型是闭合实体")
    thickness_axis = 2
    smallest = bbox[2]
    for axis in range(3):
        if bbox[axis] < smallest - 1e-9:
            smallest = bbox[axis]
            thickness_axis = axis
    requested_thickness = clamp_number(options.get("thicknessMm"), 0.0, 60.0, 0.0)
    thickness_source = "3d"
    if requested_thickness > 0:
        thickness = round_number(requested_thickness, 3)
        thickness_source = "input"
    else:
        thickness = round_number(smallest, 3)
    if thickness <= 0:
        thickness = DEFAULT_THICKNESS_MM
        thickness_source = "material-default"
        warnings.append("无法从实体判断板厚，按默认 " + str(DEFAULT_THICKNESS_MM) + " mm 假设")
    if thickness > 8.0:
        warnings.append("实体最小尺寸 " + str(round_number(thickness, 2))
                        + " mm 大于 8 mm，看起来不是薄板件；冲压工艺可行性会降级，需人工确认")
    surface_area = surface_area_of(shape)
    flat_area = section_area_from_volume(volume, thickness)
    if thickness_axis != 2:
        warnings.append("板件法向不是 +Z（最小尺寸在 " + "XYZ"[thickness_axis]
                        + " 轴），3D 装配按原始姿态读取产品实体，冲孔位置不做自动布置")
    holes = []
    if thickness_axis == 2:
        raw_holes = detect_solid_holes(shape, thickness_axis, thickness)
        center_x = (float(inspected.get("bboxMinMm")[0]) + float(inspected.get("bboxMaxMm")[0])) / 2.0
        center_y = (float(inspected.get("bboxMinMm")[1]) + float(inspected.get("bboxMaxMm")[1])) / 2.0
        for index, hole in enumerate(raw_holes):
            if hole["diameterMm"] <= 0.2:
                continue
            holes.append({
                "id": "H" + str(index + 1),
                "diameterMm": round_number(hole["diameterMm"], 2),
                "xMm": round_number(hole["xMm"] - center_x, 2),
                "yMm": round_number(hole["yMm"] - center_y, 2),
                "depthMm": round_number(hole["depthMm"], 2),
                "through": bool(hole["through"]),
                "mode": "z",
                "kind": "round",
            })
        if not holes:
            warnings.append("实体上未识别到轴向圆柱通孔，冲头布置按无孔板件处理")
    else:
        warnings.append("实体姿态不是 +Z 板面，孔清单为空；需要冲孔时请把板件放平后重新导入")
    width = bbox[0]
    height = bbox[1]
    if thickness_axis == 2:
        width = bbox[0]
        height = bbox[1]
    else:
        axes = [index for index in range(3) if index != thickness_axis]
        width = bbox[axes[0]]
        height = bbox[axes[1]]
    outline = [
        [round_number(-width / 2.0, 2), round_number(-height / 2.0, 2)],
        [round_number(width / 2.0, 2), round_number(-height / 2.0, 2)],
        [round_number(width / 2.0, 2), round_number(height / 2.0, 2)],
        [round_number(-width / 2.0, 2), round_number(height / 2.0, 2)],
    ]
    if thickness_axis == 2:
        warning_text = "三维输入按包围盒矩形近似展开轮廓，展开面积取 体积 / 板厚"
        if warning_text not in warnings:
            warnings.append(warning_text)
    material = normalize_material(options.get("material"))
    density = DENSITY_FALLBACK.get(material, 7.85)
    weight = volume / 1000.0 * density
    try:
        mesh_points, mesh_indices = tessellate_shape(shape, 0.35, 0.5)
        mesh_points, mesh_indices = decimate_mesh(mesh_points, mesh_indices, MAX_PRODUCT_TRIANGLES)
    except Exception as exc:
        raise AnalysisError("实体三角化失败：" + str(exc)[:240])
    mesh_path = write_product_mesh(workdir, mesh_points, mesh_indices, "solid", warnings)
    step_name = "product.step"
    step_path = os.path.join(workdir, step_name)
    try:
        if ext in ("step", "stp"):
            shutil.copyfile(source_path, step_path)
        else:
            cq.exporters.export(cq.Workplane(obj=shape), step_path)
    except Exception as exc:
        warnings.append("产品实体转存 STEP 失败：" + str(exc)[:160])
        step_name = None
    if step_name and (not os.path.isfile(step_path) or os.path.getsize(step_path) < 200):
        warnings.append("产品实体 STEP 文件为空，3D 装配将退回网格占位")
        step_name = None
    blank_area = flat_area
    features_raw = inspected.get("featureCounts") or {}
    features = {
        "hole": int(features_raw.get("hole") or len(holes)),
        "slot": int(features_raw.get("passage") or 0),
        "notch": int(features_raw.get("step") or 0),
        "pocket": int(features_raw.get("pocket") or 0),
    }
    analysis = {
        "schema": SCHEMA_ANALYSIS,
        "source": {
            "file": file_label(source_path),
            "format": ext,
            "name": os.path.splitext(file_label(source_path))[0],
            "base": "3d",
            "pythonUsed": True,
            "warnings": list(warnings),
        },
        "product": {
            "name": os.path.splitext(file_label(source_path))[0],
            "bboxMm": {"x": round_number(bbox[0], 2), "y": round_number(bbox[1], 2),
                       "z": round_number(bbox[2], 2)},
            "volumeMm3": round_number(volume, 1),
            "surfaceAreaMm2": round_number(surface_area, 1),
            "weightG": round_number(weight, 1),
            "thicknessMm": round_number(thickness, 3),
            "thicknessSource": thickness_source,
            "flatAreaMm2": round_number(blank_area, 1),
            "flatPerimeterMm": round_number(2.0 * (width + height), 2),
            "blankLengthMm": round_number(width, 2),
            "blankWidthMm": round_number(height, 2),
            "outline": outline,
            "holes": holes,
            "bends": [],
            "features": features,
            "solidCount": int(inspected.get("solidCount") or 1),
            "faceCount": int(inspected.get("faceCount") or 0),
            "materialHint": material,
        },
        "drawing": None,
        "risks": [],
        "notes": [
            "三维输入取实体最小包围尺寸作为板厚，展开轮廓按包围盒近似",
            "薄板展开面积按 体积 / 板厚 计算，未做折弯展开与回弹补偿",
            "孔由圆柱面识别，异形孔与沉孔按最小圆柱近似",
        ],
        "productMeshPath": mesh_path,
        "productStepPath": step_name,
    }
    analysis["risks"] = build_solid_risks(analysis)
    return {
        "ok": True,
        "analysis": analysis,
        "files": [
            {"path": mesh_path, "label": "产品预览网格"},
        ] + ([{"path": step_name, "label": "产品实体 STEP"}] if step_name else []),
        "warnings": warnings,
    }


def build_solid_risks(analysis):
    risks = []
    product = analysis.get("product") or {}
    thickness = float(product.get("thicknessMm") or 0.0)
    bbox = product.get("bboxMm") or {}

    def add(code, severity, title, detail, suggestion):
        risks.append({
            "id": "R" + str(len(risks) + 1),
            "code": code,
            "severity": severity,
            "title": title,
            "detail": detail,
            "suggestion": suggestion,
        })

    if thickness > 8.0:
        add("not-sheet-metal", "high", "模型不像薄板件",
            "最小尺寸 " + str(thickness) + " mm，冲压模不适合该产品",
            "改用车削/铣削/压铸等工艺，或提供真实板厚模型")
    if thickness > 4.0:
        add("thickness-above-sweet-spot", "medium", "板厚偏大",
            "板厚 " + str(thickness) + " mm 超出常规冷冲压经济区间",
            "确认压力机吨位与模具强度")
    if int(product.get("solidCount") or 1) > 1:
        add("multi-solid", "high", "多实体文件",
            "文件包含 " + str(product.get("solidCount")) + " 个实体，可能是装配体",
            "拆分为单件板件后重新分析，冲压模一次只做一件")
    longest = max(float(bbox.get("x") or 0), float(bbox.get("y") or 0))
    if longest > 1000:
        add("oversize", "medium", "展开尺寸偏大",
            "最大边 " + str(longest) + " mm，超过常规冲压模架经济范围",
            "确认压力机与模具加工能力")
    return risks


def read_stl_triangles(source_path, numpy_module):
    """
    STL 三角面片读取：二进制优先，失败再按 ASCII 解析
    """
    with open(source_path, "rb") as handle:
        data = handle.read()
    triangles = []
    if len(data) >= 84:
        count = struct.unpack("<I", data[80:84])[0]
        if 84 + count * 50 <= len(data) + 4:
            offset = 84
            for _index in range(count):
                if offset + 50 > len(data):
                    break
                values = struct.unpack("<12fH", data[offset:offset + 50])
                triangles.append([values[3], values[4], values[5], values[6], values[7], values[8],
                                  values[9], values[10], values[11]])
                offset += 50
    if triangles:
        return triangles
    try:
        text = data.decode("utf-8", errors="ignore")
    except Exception:
        return []
    points = []
    for match in re.finditer(r"vertex\s+([-\d.eE+]+)\s+([-\d.eE+]+)\s+([-\d.eE+]+)", text):
        points.append([float(match.group(1)), float(match.group(2)), float(match.group(3))])
    for index in range(0, len(points) - 2, 3):
        triangles.append(points[index] + points[index + 1] + points[index + 2])
    return triangles


def analyze_stl(source_path, ext, workdir, options):
    """
    STL 网格降级：包围盒/体积/面积可用，孔与板厚不可靠，必须写警告
    """
    numpy_module = import_numpy()
    warnings = ["STL 为三角网格，没有实体拓扑：孔、板厚与折弯不可靠，冲压工艺判定按有条件处理"]
    triangles = read_stl_triangles(source_path, numpy_module)
    if not triangles:
        raise AnalysisError("STL 三角面片解析失败：文件可能损坏或不是 STL 格式")
    points = []
    normal_accum = numpy_module.zeros(3)
    volume = 0.0
    area = 0.0
    for triangle in triangles:
        a = triangle[0:3]
        b = triangle[3:6]
        c = triangle[6:9]
        points.extend([a, b, c])
        cross = numpy_module.cross(numpy_module.subtract(b, a), numpy_module.subtract(c, a))
        area += float(numpy_module.linalg.norm(cross)) / 2.0
        volume += float(numpy_module.dot(a, numpy_module.cross(b, c))) / 6.0
        normal_accum += cross
    array = numpy_module.array(points)
    minimum = array.min(axis=0)
    maximum = array.max(axis=0)
    box = (maximum - minimum).tolist()
    volume = abs(volume)
    array_center = (minimum + maximum) / 2.0
    centered = (array - array_center).tolist()
    indices = list(range(len(centered)))
    centered, indices = decimate_mesh(centered, indices, MAX_PRODUCT_TRIANGLES)
    mesh_path = write_product_mesh(workdir, centered, indices, "stl", warnings)
    thickness = round_number(min(box), 3)
    material = normalize_material(options.get("material"))
    density = DENSITY_FALLBACK.get(material, 7.85)
    product = {
        "name": os.path.splitext(file_label(source_path))[0],
        "bboxMm": {"x": round_number(box[0], 2), "y": round_number(box[1], 2), "z": round_number(box[2], 2)},
        "volumeMm3": round_number(volume, 1),
        "surfaceAreaMm2": round_number(area, 1),
        "weightG": round_number(volume / 1000.0 * density, 1),
        "thicknessMm": round_number(thickness, 3),
        "thicknessSource": "3d",
        "flatAreaMm2": round_number(section_area_from_volume(volume, max(thickness, 0.01)), 1),
        "flatPerimeterMm": round_number(2.0 * (float(box[0]) + float(box[1])), 2),
        "blankLengthMm": round_number(box[0], 2),
        "blankWidthMm": round_number(box[1], 2),
        "outline": [
            [round_number(-box[0] / 2.0, 2), round_number(-box[1] / 2.0, 2)],
            [round_number(box[0] / 2.0, 2), round_number(-box[1] / 2.0, 2)],
            [round_number(box[0] / 2.0, 2), round_number(box[1] / 2.0, 2)],
            [round_number(-box[0] / 2.0, 2), round_number(box[1] / 2.0, 2)],
        ],
        "holes": [],
        "bends": [],
        "features": {"hole": 0, "slot": 0, "notch": 0, "pocket": 0},
        "solidCount": 1,
        "faceCount": len(triangles),
        "materialHint": material,
    }
    analysis = {
        "schema": SCHEMA_ANALYSIS,
        "source": {
            "file": file_label(source_path),
            "format": ext,
            "name": os.path.splitext(file_label(source_path))[0],
            "base": "mesh",
            "pythonUsed": True,
            "warnings": list(warnings),
        },
        "product": product,
        "drawing": None,
        "risks": [],
        "notes": [
            "STL 只用于网格预览与包围盒估算，不能识别孔、板厚与折弯",
            "冲压工艺判定按 STL 网格输入降级为有条件，需提供 STEP 或 DXF 图纸复核",
        ],
        "productMeshPath": mesh_path,
        "productStepPath": None,
    }
    analysis["risks"] = [{
        "id": "R1",
        "code": "stl-mesh-input",
        "severity": "medium",
        "title": "STL 网格输入",
        "detail": "STL 无实体拓扑，孔径、板厚与折弯无法自动识别",
        "suggestion": "提供 STEP/IGES 或 DXF 图纸后重新分析",
    }]
    return {
        "ok": True,
        "analysis": analysis,
        "files": [{"path": mesh_path, "label": "产品预览网格"}],
        "warnings": warnings,
    }


def choose_pdf_view(views):
    """
    PDF 候选视图：面积大的通常是主视图，线段数过少的跳过
    """
    best = None
    best_score = 0.0
    for view in views or []:
        segments = view.get("segments") or []
        if len(segments) < 4:
            continue
        width = float(view.get("widthMm") or 0)
        height = float(view.get("heightMm") or 0)
        if width <= 0.5 or height <= 0.5:
            continue
        score = width * height * (1.0 + min(1.0, len(segments) / 400.0))
        if score > best_score:
            best_score = score
            best = view
    return best


def write_pdf_segments_dxf(path, segments, circles, mirror_height=None):
    """
    把 PDF 视图线段/曲线写回临时 DXF，交给 drawing_dxf 组装闭合外轮廓
    """
    import ezdxf

    ensure_directory(os.path.dirname(os.path.abspath(path)))
    document = ezdxf.new("R2010")
    document.header["$INSUNITS"] = 4
    modelspace = document.modelspace()
    widths = [float(item.get("w") or 0) for item in segments]
    max_width = max(widths) if widths else 0.0
    threshold = max(0.12, max_width * 0.5)
    for item in segments:
        if float(item.get("w") or 0) < threshold:
            continue
        if item.get("a") and item.get("b"):
            modelspace.add_line(tuple(item["a"]), tuple(item["b"]))
        elif item.get("bezier"):
            curve = [tuple(point) for point in item["bezier"]]
            if len(curve) == 4:
                previous = curve[0]
                for step in range(1, 13):
                    ratio = step / 12.0
                    remain = 1.0 - ratio
                    point = (
                        remain ** 3 * curve[0][0] + 3 * remain * remain * ratio * curve[1][0]
                        + 3 * remain * ratio * ratio * curve[2][0] + ratio ** 3 * curve[3][0],
                        remain ** 3 * curve[0][1] + 3 * remain * remain * ratio * curve[1][1]
                        + 3 * remain * ratio * ratio * curve[2][1] + ratio ** 3 * curve[3][1],
                    )
                    modelspace.add_line(previous, point)
                    previous = point
            elif len(curve) >= 2:
                for index in range(1, len(curve)):
                    modelspace.add_line(curve[index - 1], curve[index])
        elif item.get("rect"):
            (x0, y0), (x1, y1) = item["rect"]
            if mirror_height is not None:
                y0, y1 = float(mirror_height) - float(y1), float(mirror_height) - float(y0)
            modelspace.add_lwpolyline([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], close=True)
    for circle in circles or []:
        center = circle.get("center") or [0, 0]
        diameter = float(circle.get("diameterMm") or 0)
        if diameter > 0.2:
            modelspace.add_circle((float(center[0]), float(center[1])), diameter / 2.0)
    document.saveas(path)
    return path


def scan_pdf_page_segments(source_path, view):
    """
    兜底：PDF 绘图项被拆成独立线段时，直接扫描页面生成线段
    """
    fitz = import_fitz()
    document = fitz.open(source_path)
    try:
        page_index = max(0, min(len(document) - 1, int(view.get("page") or 1) - 1))
        page = document[page_index]
        box = view.get("bboxPt") or [0.0, 0.0, page.rect.width, page.rect.height]
        width_mm = float(view.get("widthMm") or 0)
        height_mm = float(view.get("heightMm") or 0)
        scale = float(view.get("scaleRealPerPaper") or 1.0) * MM_PER_PT
        span_x = max(1e-6, float(box[2]) - float(box[0]))
        span_y = max(1e-6, float(box[3]) - float(box[1]))
        scale_x = width_mm / span_x if width_mm > 0 else scale
        scale_y = height_mm / span_y if height_mm > 0 else scale
        clip = fitz.Rect(box) + (-4, -4, 4, 4)

        def project(point):
            return [round((float(point.x) - float(box[0])) * scale_x, 3),
                    round((float(box[3]) - float(point.y)) * scale_y, 3)]

        segments = []
        for drawing in page.get_drawings():
            try:
                rect = drawing.get("rect")
                if rect is not None and not fitz.Rect(rect).intersects(clip):
                    continue
            except Exception:
                pass
            weight = round(float(drawing.get("width") or 0), 2)
            for item in drawing.get("items") or []:
                kind = item[0]
                if kind == "l":
                    segments.append({"w": weight, "a": project(item[1]), "b": project(item[2])})
                elif kind == "c":
                    segments.append({"w": weight, "bezier": [project(item[index]) for index in (1, 2, 3, 4)]})
                elif kind == "qu":
                    quad = item[1]
                    rect = getattr(quad, "rect", quad)
                    corners = [
                        fitz.Point(rect.x0, rect.y0), fitz.Point(rect.x1, rect.y0),
                        fitz.Point(rect.x1, rect.y1), fitz.Point(rect.x0, rect.y1),
                    ]
                    for index in range(4):
                        segments.append({"w": weight, "a": project(corners[index]),
                                         "b": project(corners[(index + 1) % 4])})
                elif kind == "re":
                    rect = item[1]
                    corners = [
                        fitz.Point(rect.x0, rect.y0), fitz.Point(rect.x1, rect.y0),
                        fitz.Point(rect.x1, rect.y1), fitz.Point(rect.x0, rect.y1),
                    ]
                    for index in range(4):
                        segments.append({"w": weight, "a": project(corners[index]),
                                         "b": project(corners[(index + 1) % 4])})
        return segments
    finally:
        document.close()


def extract_pdf_drawing(source_path, workdir, drawing_views, drawing_dxf):
    """
    PDF：按页拆视图 → 线段写回临时 DXF → 复用 DXF 解析组装外轮廓与圆孔
    """
    fitz = import_fitz()
    try:
        document = fitz.open(source_path)
    except Exception as exc:
        raise AnalysisError("PDF 打开失败：" + str(exc)[:240]
                            + "；请确认文件是有效的 PDF 图纸，或改用 DXF/DWG 输入")
    views = []
    warnings = []
    try:
        page_count = min(len(document), 6)
        for page_index in range(page_count):
            page = document[page_index]
            try:
                if not page.get_drawings():
                    continue
            except Exception:
                continue
            single_path = os.path.join(workdir, "pdf-page-" + str(page_index + 1).zfill(2) + ".pdf")
            single = fitz.open()
            single.insert_pdf(document, from_page=page_index, to_page=page_index)
            single.save(single_path)
            single.close()
            page_dir = os.path.join(workdir, "pdf-page-" + str(page_index + 1).zfill(2))
            ensure_directory(page_dir)
            try:
                payload = drawing_views.extract_file(single_path, page_dir, max_views=8)
            except Exception as exc:
                notify("PDF 第 " + str(page_index + 1) + " 页视图切分失败：" + str(exc)[:160])
                continue
            try:
                words = [word[4] for word in page.get_text("words")]
            except Exception:
                words = []
            for view in payload.get("views") or []:
                view["page"] = page_index + 1
                view["pageTexts"] = words[:2000]
                views.append(view)
            warnings.extend(payload.get("warnings") or [])
    finally:
        document.close()
    best = choose_pdf_view(views)
    if best is None:
        raise AnalysisError("PDF 中没有找到可用的矢量零件视图；请提供配套 DWG/DXF，或确认 PDF 是矢量图纸")
    refined_dir = os.path.join(workdir, "pdf-refined")
    ensure_directory(refined_dir)
    candidate_dxf = os.path.join(workdir, "pdf-view.dxf")
    write_pdf_segments_dxf(candidate_dxf, best.get("segments") or [], best.get("circleCandidates") or [],
                           float(best.get("heightMm") or 0) or None)
    view = None
    try:
        refined = drawing_dxf.extract(candidate_dxf, refined_dir, render_preview=False, tolerance_mm=0.5)
        warnings.extend(refined.get("warnings") or [])
        view = choose_drawing_view(refined.get("views") or [])
    except Exception as exc:
        notify("PDF 线段组装失败，尝试整页扫描：" + str(exc)[:160])
    if view is None:
        segments = scan_pdf_page_segments(source_path, best)
        if not segments:
            raise AnalysisError("PDF 视图线段无法组装成闭合外轮廓；请提供 DWG/DXF 图纸")
        scan_dir = os.path.join(workdir, "pdf-scan")
        ensure_directory(scan_dir)
        scan_dxf = os.path.join(workdir, "pdf-scan.dxf")
        write_pdf_segments_dxf(scan_dxf, segments, best.get("circleCandidates") or [])
        try:
            scanned = drawing_dxf.extract(scan_dxf, scan_dir, render_preview=False, tolerance_mm=0.5)
            warnings.extend(scanned.get("warnings") or [])
            view = choose_drawing_view(scanned.get("views") or [])
        except Exception as exc:
            raise AnalysisError("PDF 视图无法组装成闭合外轮廓：" + str(exc)[:200] + "；请提供 DWG/DXF 图纸")
    if view is None:
        raise AnalysisError("PDF 中没有找到闭合的产品主视图；请提供配套 DWG/DXF 图纸，或确认 PDF 是矢量图纸")
    texts = list(best.get("pageTexts") or [])
    for item in view.get("texts") or []:
        texts.append(item.get("text"))
    warnings.append("PDF 视图按导出线段自动提取，尺寸来自标题栏比例/尺寸线校准，正式开模前必须人工复核")
    return view, texts, warnings


def run_analysis(request):
    source_path = str(request.get("path") or "").strip()
    if source_path == "":
        raise AnalysisError("缺少板件图纸路径（path）")
    if not os.path.isfile(source_path):
        raise AnalysisError("板件图纸不存在：" + file_label(source_path))
    ext = str(request.get("ext") or os.path.splitext(source_path)[1].replace(".", "")).strip().lower()
    if ext not in DRAWING_FORMATS + SOLID_FORMATS + ("stl",):
        raise AnalysisError("不支持的输入格式 ." + (ext or "未知") + "；支持 DXF/DWG/PDF/STEP/STP/IGES/IGS/STL")
    workdir = str(request.get("workDir") or os.path.join(tempfile.gettempdir(), "planb-hardware-mold-input"))
    ensure_directory(workdir)
    options = request.get("options") if isinstance(request.get("options"), dict) else {}
    if ext in DRAWING_FORMATS:
        result = analyze_drawing(source_path, ext, workdir, options)
    elif ext in SOLID_FORMATS:
        result = None
        forming_error = ""
        if hmold_forming is not None:
            try:
                result = hmold_forming.analyze_formed_step(source_path, ext, workdir, options)
            except Exception as exc:
                forming_error = "成形件解析失败，回退薄板 STEP 路径：" + str(exc)[:180]
                result = None
        if result is None:
            result = analyze_solid(source_path, ext, workdir, options)
            if forming_error:
                result.setdefault("warnings", []).append(forming_error)
    else:
        result = analyze_stl(source_path, ext, workdir, options)
    warnings = list(result.get("warnings") or [])
    analysis = result["analysis"]
    for warning in warnings:
        text = str(warning or "").strip()
        if text and text not in analysis["source"]["warnings"]:
            analysis["source"]["warnings"].append(text)
    return {
        "ok": True,
        "analysis": analysis,
        "files": result.get("files") or [],
        "warnings": warnings,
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
        print("用法：hmold_analyze.py --input request.json --output result.json", file=sys.stderr)
        return EXIT_ERROR
    try:
        request = read_json(input_path)
    except Exception as exc:
        notify("请求文件读取失败：" + str(exc))
        return EXIT_ERROR
    code = EXIT_ERROR
    try:
        result = run_analysis(request)
        code = EXIT_OK
    except DependencyError as exc:
        result = {"ok": False, "error": str(exc), "warnings": []}
        code = EXIT_DEPENDENCY
    except AnalysisError as exc:
        result = {"ok": False, "error": str(exc), "warnings": []}
        code = EXIT_ERROR
    except Exception as exc:
        result = {
            "ok": False,
            "error": "板件分析失败：" + str(exc)[:400],
            "warnings": [],
            "trace": traceback.format_exc(limit=4),
        }
        code = EXIT_ERROR
    try:
        write_json(output_path, result)
    except Exception as exc:
        notify("结果文件写入失败：" + str(exc))
        return EXIT_ERROR
    notify("板件分析：" + ("成功" if result.get("ok") else str(result.get("error"))))
    return code


if __name__ == "__main__":
    sys.exit(main())
