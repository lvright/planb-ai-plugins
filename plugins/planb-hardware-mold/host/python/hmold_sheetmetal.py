"""
折弯钣金图纸的展开毛坯提取

复用 planb-cadquery 插件中已验证的钣金视图识别（sheetmetal_core）：
- dxf_views：DWG/DXF 容错转换、视图聚类、轴测图剔除、外轮廓/内轮廓（孔与异形开口）提取
- reconstruct_sheetmetal：截面识别（C/L/U/Z）、板厚/折弯半径、腹板开口与翼缘孔映射

本模块只负责把识别结果整理成五金模具需要的「展开平板毛坯」：
长度、展开宽度、轮廓、全部开口（圆孔/矩形/长槽/异形）、折弯参数与说明；
不生成 STEP，也不做模具设计。图纸不是钣金件或识别失败时返回 None，由调用方回退通用图纸路径。
"""
import json
import math
import os
import re
import shutil
import sys
import tempfile

PLUGINS_ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
CADQUERY_PLUGIN = os.path.join(PLUGINS_ROOT, "planb-cadquery")
CAD_DRAWING_DIR = os.path.join(CADQUERY_PLUGIN, "host", "drawing")
SHEETMETAL_CORE_DIR = os.path.join(CAD_DRAWING_DIR, "sheetmetal_core")
MIN_OPENING_AREA_MM2 = 3.0
FLAT_WIDTH_LIMIT_MM = 4000.0


class SheetmetalDependencyError(RuntimeError):
    """
    planb-cadquery 的钣金识别模块缺失
    """


def import_sheetmetal_core():
    if not os.path.isdir(SHEETMETAL_CORE_DIR):
        raise SheetmetalDependencyError(
            "planb-cadquery 插件缺少 sheetmetal_core 模块；请更新 CADQuery 插件后重试")
    for directory in (CAD_DRAWING_DIR, SHEETMETAL_CORE_DIR):
        if directory not in sys.path:
            sys.path.insert(0, directory)
    try:
        import dxf_views
        import reconstruct_sheetmetal
    except ImportError as exc:
        raise SheetmetalDependencyError("无法导入钣金识图模块：" + str(exc))
    return dxf_views, reconstruct_sheetmetal


def round_number(value, digits=3):
    try:
        number = float(value)
    except (TypeError, ValueError):
        return 0.0
    if not math.isfinite(number):
        return 0.0
    factor = 10 ** digits
    return round(number * factor) / factor


def clean_text(value):
    return re.sub(r"\s+", " ", str(value or "")).strip()


def read_json_if_exists(path):
    if not path or not os.path.isfile(path):
        return None
    try:
        with open(path, "r", encoding="utf-8") as handle:
            return json.load(handle)
    except Exception:
        return None


def polygon_points(raw_points):
    points = []
    for point in raw_points or []:
        if isinstance(point, (list, tuple)) and len(point) >= 2:
            x = float(point[0])
            y = float(point[1])
            if math.isfinite(x) and math.isfinite(y):
                points.append([x, y])
    return points


def clean_polygon(raw_points, decimals=3):
    points = polygon_points(raw_points)
    cleaned = []
    for point in points:
        item = [round_number(point[0], decimals), round_number(point[1], decimals)]
        if cleaned and abs(item[0] - cleaned[-1][0]) < 1e-6 and abs(item[1] - cleaned[-1][1]) < 1e-6:
            continue
        cleaned.append(item)
    if len(cleaned) >= 2 and abs(cleaned[0][0] - cleaned[-1][0]) < 1e-6 and abs(cleaned[0][1] - cleaned[-1][1]) < 1e-6:
        cleaned.pop()
    return cleaned if len(cleaned) >= 3 else []


def polygon_area(points):
    area = 0.0
    count = len(points or [])
    for index in range(count):
        current = points[index]
        following = points[(index + 1) % count]
        area += current[0] * following[1] - following[0] * current[1]
    return area / 2.0


def polygon_bbox(points):
    xs = [point[0] for point in points]
    ys = [point[1] for point in points]
    return min(xs), min(ys), max(xs), max(ys)


def polygon_perimeter(points):
    total = 0.0
    count = len(points or [])
    for index in range(count):
        current = points[index]
        following = points[(index + 1) % count]
        total += math.hypot(following[0] - current[0], following[1] - current[1])
    return total


def classify_opening(points, circle, thickness):
    if circle:
        return "circle", "圆孔"
    if not points:
        return "polygon", "异形开口"
    x0, y0, x1, y1 = polygon_bbox(points)
    width = max(0.0, x1 - x0)
    height = max(0.0, y1 - y0)
    area = abs(polygon_area(points))
    box_area = max(1e-9, width * height)
    if len(points) == 4 and area >= box_area * 0.94:
        return "rect", "矩形开口"
    if min(width, height) > 0 and max(width, height) / min(width, height) >= 1.8 and area >= box_area * 0.70:
        return "slot", "长槽开口"
    if area >= box_area * 0.82:
        return "rounded-rect", "圆角矩形开口"
    return "polygon", "异形开口"


def make_circle_opening(x_mm, y_mm, diameter_mm, stage, index, source):
    diameter = round_number(diameter_mm, 3)
    radius = diameter / 2.0
    return {
        "id": "O" + str(index),
        "kind": "circle",
        "shape": "circle",
        "name": "圆孔",
        "stage": stage,
        "through": True,
        "diameterMm": diameter,
        "widthMm": diameter,
        "heightMm": diameter,
        "areaMm2": round_number(math.pi * radius * radius, 3),
        "perimeterMm": round_number(math.pi * diameter, 3),
        "xMm": round_number(x_mm, 3),
        "yMm": round_number(y_mm, 3),
        "pointsMm": None,
        "source": source,
    }


def make_polygon_opening(points, stage, index, source, thickness):
    polygon = clean_polygon(points)
    if len(polygon) < 3:
        return None
    area = abs(polygon_area(polygon))
    if area < MIN_OPENING_AREA_MM2:
        return None
    origin_area = abs(polygon_area(clean_polygon(points) or []))
    if area < 0.2:
        return None
    shape, name = classify_opening(polygon, None, thickness)
    x0, y0, x1, y1 = polygon_bbox(polygon)
    return {
        "id": "O" + str(index),
        "kind": shape,
        "shape": shape,
        "name": name,
        "stage": stage,
        "through": True,
        "diameterMm": 0.0,
        "widthMm": round_number(x1 - x0, 3),
        "heightMm": round_number(y1 - y0, 3),
        "areaMm2": round_number(area, 3),
        "perimeterMm": round_number(polygon_perimeter(polygon), 3),
        "xMm": round_number((x0 + x1) / 2.0, 3),
        "yMm": round_number((y0 + y1) / 2.0, 3),
        "pointsMm": [[round_number(point[0], 3), round_number(point[1], 3)] for point in polygon],
        "source": source,
        "_originArea": origin_area,
    }


def center_polygon(points, cx, cy):
    return [[round_number(point[0] - cx, 3), round_number(point[1] - cy, 3)] for point in points]


def center_opening(opening, cx, cy):
    centered = json.loads(json.dumps(opening, ensure_ascii=False))
    centered["xMm"] = round_number(centered.get("xMm", 0.0) - cx, 3)
    centered["yMm"] = round_number(centered.get("yMm", 0.0) - cy, 3)
    if centered.get("pointsMm"):
        centered["pointsMm"] = center_polygon(centered["pointsMm"], cx, cy)
    centered.pop("_originArea", None)
    return centered


def collect_texts(views):
    texts = []
    annotations = views.get("annotations") if isinstance(views, dict) else None
    for item in (annotations or {}).get("texts") or []:
        value = clean_text(item.get("text") if isinstance(item, dict) else item)
        if value and value not in texts:
            texts.append(value)
    for view in (views.get("views") if isinstance(views, dict) else []) or []:
        for item in view.get("texts") or []:
            value = clean_text(item.get("text") if isinstance(item, dict) else item)
            if value and value not in texts:
                texts.append(value)
    return texts[:300]


def select_main_view(views, roles=("front", "main", "back")):
    candidates = []
    for view in views or []:
        if view.get("flags") and view["flags"].get("isIso"):
            continue
        outer = view.get("outerLoop") or []
        if not outer or not outer[0].get("points"):
            continue
        width, height = view.get("bboxMm") or [0, 0]
        if float(width) <= 1.0 or float(height) <= 1.0:
            continue
        candidates.append(view)
    if not candidates:
        return None
    for role in roles:
        for view in candidates:
            if str(view.get("role") or "") == role:
                return view
    candidates.sort(key=lambda view: (len(view.get("innerLoops") or []) * 100.0
                                      + float((view.get("bboxMm") or [0, 0])[0])
                                      * float((view.get("bboxMm") or [0, 0])[1]) / 100.0), reverse=True)
    return candidates[0]


def view_to_flat_fallback(view, thickness, warnings):
    outer = (view.get("outerLoop") or [{}])[0].get("points") or []
    outline = clean_polygon(outer)
    if len(outline) < 3:
        return None
    x0, y0, x1, y1 = polygon_bbox(outline)
    width = x1 - x0
    height = y1 - y0
    if width <= 1.0 or height <= 1.0:
        return None
    cx = (x0 + x1) / 2.0
    cy = (y0 + y1) / 2.0
    centered_outline = center_polygon(outline, cx, cy)
    openings = []
    seen = set()
    for loop in view.get("innerLoops") or []:
        circle = loop.get("circle") or {}
        points = loop.get("points") or []
        if circle and float(circle.get("r") or 0.0) > 0.1:
            key = ("circle", round_number(circle.get("cx"), 2), round_number(circle.get("cy"), 2), round_number(float(circle["r"]) * 2.0, 2))
            if key in seen:
                continue
            seen.add(key)
            opening = make_circle_opening(circle.get("cx"), circle.get("cy"),
                                          float(circle["r"]) * 2.0, "web", len(openings) + 1,
                                          "sheetmetal-core/flat-inner-circle")
        else:
            opening = make_polygon_opening(points, "web", len(openings) + 1,
                                           "sheetmetal-core/flat-inner-loop", thickness)
        if not opening:
            continue
        openings.append(center_opening(opening, cx, cy))
    for circle in view.get("circles") or []:
        diameter = float(circle.get("r") or 0.0) * 2.0
        if diameter <= 0.2:
            continue
        key = ("circle", round_number(circle.get("cx"), 2), round_number(circle.get("cy"), 2), round_number(diameter, 2))
        if key in seen:
            continue
        seen.add(key)
        openings.append(center_opening(make_circle_opening(circle.get("cx"), circle.get("cy"), diameter,
                                                           "web", len(openings) + 1,
                                                           "sheetmetal-core/flat-circle"), cx, cy))
    flat_area = abs(polygon_area(centered_outline)) - sum(float(item["areaMm2"]) for item in openings)
    flat_perimeter = polygon_perimeter(centered_outline)
    opening_perimeter = sum(float(item["perimeterMm"]) for item in openings)
    return {
        "mode": "flat-view",
        "analyzer": "sheetmetal-core/views",
        "lengthMm": round_number(width, 3),
        "widthMm": round_number(height, 3),
        "thicknessMm": round_number(thickness, 3),
        "outline": centered_outline,
        "openings": openings,
        "bends": [],
        "flatAreaMm2": round_number(max(0.0, flat_area), 2),
        "flatPerimeterMm": round_number(flat_perimeter, 2),
        "openingPerimeterMm": round_number(opening_perimeter, 2),
        "webWidthMm": round_number(height, 2),
        "flangeBottomMm": 0.0,
        "flangeTopMm": 0.0,
        "note": "按图纸主视图外轮廓 + 全部内轮廓（圆孔/异形开口）直接作为平板毛坯",
        "warnings": list(warnings),
    }


def build_bent_flat_pattern(profile, holes, views, requested_thickness, warnings):
    shape = clean_text(profile.get("shape"))
    measured_thickness = float(profile.get("thicknessMm") or 0.0)
    if measured_thickness <= 0.05:
        measured_thickness = float(requested_thickness or 0.0)
    if measured_thickness <= 0.05:
        warnings.append("钣金截面未识别到可靠板厚，按 1.0 mm 假设，必须人工确认")
        measured_thickness = 1.0
    measurements = profile.get("thicknessMeasurements") if isinstance(profile.get("thicknessMeasurements"), dict) else {}
    nominal_thickness = float(measurements.get("parallelEdgeMm") or 0.0)
    if nominal_thickness <= 0.05 or nominal_thickness > measured_thickness + 0.2:
        nominal_thickness = measured_thickness
    thickness = float(requested_thickness) if requested_thickness and requested_thickness > 0 else nominal_thickness
    if requested_thickness and abs(nominal_thickness - requested_thickness) > 0.08:
        warnings.append("输入板厚 " + str(round_number(requested_thickness, 2)) + " mm 与图纸标注 "
                        + str(round_number(nominal_thickness, 2)) + " mm 不一致；展开宽度按图纸测得厚度推导，设计按输入板厚")
    web_width = float(profile.get("webMm") or 0.0)
    profile_2d = profile.get("profile2d") if isinstance(profile.get("profile2d"), dict) else {}
    profile_area = abs(float(profile_2d.get("areaMm2") or 0.0))
    flat_width = profile_area / measured_thickness if measured_thickness > 0 else 0.0
    if not (flat_width > web_width + 0.5) or flat_width > FLAT_WIDTH_LIMIT_MM:
        warnings.append("截面展开宽度推导异常（面积 " + str(round_number(profile_area, 2)) + " mm² / 板厚 "
                        + str(round_number(measured_thickness, 3)) + " mm），退回按腹板宽度近似")
        flat_width = web_width
    length = float(holes.get("lengthMm") or 0.0) if isinstance(holes, dict) else 0.0
    if length <= 1.0:
        main = select_main_view(views.get("views") if isinstance(views, dict) else [], ("front", "main", "back"))
        length = float((main.get("bboxMm") or [0, 0])[0]) if main else 0.0
    if length <= 1.0 or flat_width <= 1.0:
        return None
    flange = profile.get("flangeMm") if isinstance(profile.get("flangeMm"), dict) else {}
    flange_bottom_outer = max(0.0, float(flange.get("bottom") or 0.0))
    flange_top_outer = max(0.0, float(flange.get("top") or 0.0))
    developed_span = max(0.0, flat_width - web_width)
    outer_sum = flange_bottom_outer + flange_top_outer
    if outer_sum > 0.1:
        bottom_developed = developed_span * flange_bottom_outer / outer_sum
        top_developed = developed_span - bottom_developed
    else:
        bottom_developed = developed_span / 2.0
        top_developed = developed_span / 2.0
    cx = length / 2.0
    cy = flat_width / 2.0
    flat_outline = [[-cx, -cy], [cx, -cy], [cx, cy], [-cx, cy]]
    openings = []
    for item in (holes.get("features", {}) if isinstance(holes, dict) else {}).get("webOpenings") or []:
        points = item.get("pointsMm") or []
        mapped = [[float(point[0]), float(point[1]) + bottom_developed] for point in points]
        opening = make_polygon_opening(mapped, "web", len(openings) + 1,
                                       "sheetmetal-core/web-opening", thickness)
        if opening:
            openings.append(center_opening(opening, cx, cy))
    for item in (holes.get("features", {}) if isinstance(holes, dict) else {}).get("webHoles") or []:
        diameter = float(item.get("diameterMm") or 0.0)
        if diameter <= 0.2:
            continue
        opening = make_circle_opening(float(item.get("xMm") or 0.0),
                                      float(item.get("yMm") or 0.0) + bottom_developed,
                                      diameter, "web", len(openings) + 1,
                                      "sheetmetal-core/web-hole")
        openings.append(center_opening(opening, cx, cy))
    for stage, key in (("flange-bottom", "bottom"), ("flange-top", "top")):
        items = ((holes.get("features", {}) if isinstance(holes, dict) else {}).get("flangeHoles") or {}).get(key) or []
        center_y = bottom_developed / 2.0 if key == "bottom" else flat_width - top_developed / 2.0
        for item in items:
            diameter = float(item.get("outerDiameterMm") or item.get("throughDiameterMm") or 0.0)
            if diameter <= 0.2:
                continue
            opening = make_circle_opening(float(item.get("xMm") or 0.0), center_y, diameter,
                                          stage, len(openings) + 1,
                                          "sheetmetal-core/flange-hole")
            opening["flange"] = key
            openings.append(center_opening(opening, cx, cy))
    if not openings:
        warnings.append("钣金识别未提取到腹板/翼缘开口，展开毛坯按无孔处理")
    bend_arcs = profile.get("bendArcs") or []
    shape_bend_count = {"C": 2, "U": 2, "Z": 2, "L": 1}.get(shape, 0)
    bend_count = max(len(bend_arcs), shape_bend_count)
    radius_outer = float(profile.get("bendRadiusOuterMm") or 0.0)
    if radius_outer <= 0.05:
        radius_outer = round_number(max(0.2, thickness), 2)
    direction = "up" if shape in ("C", "U", "L") else "up"
    bends = []
    for index in range(bend_count):
        bends.append({
            "id": "B" + str(index + 1),
            "angleDeg": 90.0,
            "radiusMm": round_number(radius_outer, 3),
            "lengthMm": round_number(length, 2),
            "direction": "down" if shape == "Z" and index == 1 else direction,
            "note": "按" + (shape or "折弯") + "形截面的规则化展开，实际折弯补偿需工艺复核",
        })
    total_opening_area = sum(float(item["areaMm2"]) for item in openings)
    total_opening_perimeter = sum(float(item["perimeterMm"]) for item in openings)
    flat_area = length * flat_width - total_opening_area
    note = ("识别的钣金截面为 " + (shape or "折弯") + " 形：腹板 " + str(round_number(web_width, 2))
            + " mm，下翼缘 " + str(round_number(flange_bottom_outer, 2)) + " mm，上翼缘 "
            + str(round_number(flange_top_outer, 2)) + " mm；按中面展开为 " + str(round_number(length, 2))
            + " × " + str(round_number(flat_width, 2)) + " mm 平板毛坯")
    if abs(bottom_developed - top_developed) > 0.5:
        warnings.append("上下翼缘展开长度不同（" + str(round_number(bottom_developed, 2)) + " / "
                        + str(round_number(top_developed, 2)) + " mm），翼缘孔按法兰带中心映射，需工艺确认")
    return {
        "mode": "bent-flat-pattern",
        "analyzer": "sheetmetal-core/reconstruct",
        "lengthMm": round_number(length, 3),
        "widthMm": round_number(flat_width, 3),
        "thicknessMm": round_number(thickness, 3),
        "measuredThicknessMm": round_number(measured_thickness, 3),
        "outline": flat_outline,
        "openings": openings,
        "bends": bends,
        "flatAreaMm2": round_number(flat_area, 2),
        "flatPerimeterMm": round_number(2.0 * (length + flat_width), 2),
        "openingPerimeterMm": round_number(total_opening_perimeter, 2),
        "webWidthMm": round_number(web_width, 2),
        "flangeBottomMm": round_number(bottom_developed, 2),
        "flangeTopMm": round_number(top_developed, 2),
        "bendCount": bend_count,
        "bendRadiusMm": round_number(radius_outer, 3),
        "shape": shape,
        "note": note,
        "warnings": list(warnings),
    }


def extract_flat_pattern(source_path, options, warnings):
    """
    2D DXF/DWG -> 展开毛坯数据；识别失败返回 None，由调用方回退通用图纸路径
    """
    ext = os.path.splitext(str(source_path))[1].lower().lstrip(".")
    if ext not in ("dxf", "dwg"):
        return None
    requested_thickness = float(options.get("thicknessMm") or 0.0)
    try:
        dxf_views, reconstruct_sheetmetal = import_sheetmetal_core()
    except SheetmetalDependencyError as exc:
        warnings.append(str(exc))
        return None
    scratch = tempfile.mkdtemp(prefix="planb-hardware-mold-sheetmetal-")
    try:
        views_payload = None
        profile = None
        holes = None
        try:
            reconstruct_sheetmetal.run(source_path, scratch,
                                       title_thickness=requested_thickness if requested_thickness > 0 else None,
                                       min_hole_area=MIN_OPENING_AREA_MM2)
        except Exception as exc:
            warnings.append("钣金件重建识别失败，尝试仅视图识别：" + str(exc)[:200])
        views_payload = read_json_if_exists(os.path.join(scratch, "views.json"))
        profile = read_json_if_exists(os.path.join(scratch, "profile.json"))
        holes = read_json_if_exists(os.path.join(scratch, "holes.json"))
        recon = read_json_if_exists(os.path.join(scratch, "recon.json"))
        if not views_payload:
            try:
                views_payload = dxf_views.extract_views(source_path, scratch, min_hole_area=MIN_OPENING_AREA_MM2,
                                                        verbose=False)
            except Exception as exc:
                warnings.append("钣金视图识别失败：" + str(exc)[:240])
                return None
        texts = collect_texts(views_payload)
        geometry = recon.get("geometry") if isinstance(recon, dict) and isinstance(recon.get("geometry"), dict) else {}
        params = recon.get("params") if isinstance(recon, dict) and isinstance(recon.get("params"), dict) else {}
        recon_ok = (isinstance(recon, dict) and recon.get("needsReview") is False
                    and geometry.get("valid") is True and int(geometry.get("solidCount") or 0) == 1
                    and str(params.get("shape") or profile.get("shape") or "") in ("C", "U", "L", "Z"))
        if recon_ok and profile and holes and profile.get("shape"):
            result = build_bent_flat_pattern(profile, holes, views_payload, requested_thickness, warnings)
            if result:
                source = views_payload.get("source") or {}
                result["calibration"] = {"source": "units", "unitToMm": source.get("unitToMm"),
                                         "insunits": source.get("insunits")}
                for message in views_payload.get("warnings") or []:
                    if "$INSUNITS" in message and message not in warnings:
                        warnings.append(message)
                result["texts"] = texts
                result["views"] = [{"id": view.get("id"), "role": view.get("role"),
                                    "bboxMm": view.get("bboxMm"),
                                    "innerLoops": len(view.get("innerLoops") or []),
                                    "isIso": bool((view.get("flags") or {}).get("isIso"))}
                                   for view in (views_payload.get("views") or [])]
                result["title"] = os.path.splitext(os.path.basename(source_path))[0]
                return result
        # 平板件不在此路径兜底：通用图纸解析对单视图平板更稳（能读标题栏/板厚/闭合内环），
        # 只有识别出折弯截面（profile+holes）时才采用钣金展开链路，避免把尺寸标注等小簇误当主视图。
        return None
    finally:
        shutil.rmtree(scratch, ignore_errors=True)
