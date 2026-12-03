"""
从 PDF / DWG / DXF 图纸里提取一个适合三轴 2.5D 加工的零件视图，输出干净 DXF。

PDF：按页拆分成单页，复用 fabbox-cadquery 的 drawing_views 视图切分 + 比例标定，
     再把视图线段/曲线写回临时 DXF，由 drawing_dxf 组装闭合外轮廓与孔。
DWG：复用 drawing_dxf（内部 ODA / LibreDWG 转 DXF），直接取视图 profilePointsMm。
DXF：同样走 drawing_dxf 视图切分，支持把整张图纸里的主视图提取出来。

约定：只取一个主视图的外轮廓 + 通孔；凸台、台阶、倒角、盲孔深度不进入 2.5D 程序，
厚度由调用方显式传入（图纸 2D 视图本身不含厚度）。
"""
import json
import math
import os
import re
import sys
import tempfile
import traceback

MARKER = "FABBOX_CNC_SHEET_RESULT "
HERE = os.path.dirname(os.path.abspath(__file__))
PLUGINS_ROOT = os.path.dirname(os.path.dirname(HERE))
CAD_DRAWING = os.path.join(PLUGINS_ROOT, "fabbox-cadquery", "host", "drawing")
if CAD_DRAWING not in sys.path:
    sys.path.insert(0, CAD_DRAWING)


def clean_name(text):
    return re.sub(r"[^\w\u4e00-\u9fa5.-]+", "_", str(text or "sheet"))


def import_cad_modules():
    if not os.path.isdir(CAD_DRAWING):
        raise RuntimeError("缺少 CAD 图纸解析依赖 fabbox-cadquery（host/drawing）；请启用 CADQuery 插件或先把 PDF/DWG 转成 DXF。")
    import drawing_dxf
    import drawing_views
    return drawing_dxf, drawing_views


def ratio_score(width, height, points):
    if width <= 0 or height <= 0:
        return 0
    aspect = min(width, height) / max(width, height)
    return aspect * aspect * max(1.0, points) * math.sqrt(min(width, height))



EXCLUDED_LAYERS = {"标注", "尺寸", "中心线", "3中心线层", "4虚线层", "剖面线", "填充", "文字"}


def flatten_curve(entity, tolerance=0.01):
    """把 LINE/ARC/SPLINE/LWPOLYLINE 采样成折线，保留真实曲线形状。"""
    import math as _math
    kind = entity.dxftype()
    if kind == "LINE":
        return [(entity.dxf.start.x, entity.dxf.start.y), (entity.dxf.end.x, entity.dxf.end.y)]
    if kind == "ARC":
        center = entity.dxf.center
        radius = float(entity.dxf.radius)
        start = _math.radians(entity.dxf.start_angle)
        end = _math.radians(entity.dxf.end_angle)
        if end <= start:
            end += 2 * _math.pi
        if radius <= 1e-9:
            return []
        step = max(_math.pi / 180, 2 * _math.acos(max(-1.0, min(1.0, 1 - tolerance / radius))))
        count = max(8, int(_math.ceil((end - start) / step)))
        return [(center.x + radius * _math.cos(start + (end - start) * i / count),
                 center.y + radius * _math.sin(start + (end - start) * i / count)) for i in range(count + 1)]
    if kind in ("SPLINE", "ELLIPSE"):
        try:
            return [(point.x, point.y) for point in entity.flattening(tolerance)]
        except Exception:
            return []
    if kind == "LWPOLYLINE":
        points = [(float(point[0]), float(point[1]), float(point[4]) if len(point) > 4 else 0.0) for point in entity.get_points()]
        result = []
        for index in range(len(points)):
            current = points[index]
            following = points[(index + 1) % len(points)] if entity.closed or index + 1 < len(points) else None
            if following is None:
                result.append((current[0], current[1]))
                continue
            result.append((current[0], current[1]))
            bulge = current[2]
            if abs(bulge) > 1e-9:
                from ezdxf.math import bulge_to_arc
                try:
                    center, start_angle, end_angle, radius = bulge_to_arc((current[0], current[1]), (following[0], following[1]), bulge)
                    sweep = end_angle - start_angle
                    while sweep <= 0:
                        sweep += 2 * _math.pi
                    count = max(4, int(_math.ceil(abs(sweep) / (_math.pi / 18))))
                    for step in range(1, count):
                        angle = start_angle + sweep * step / count
                        result.append((center.x + radius * _math.cos(angle), center.y + radius * _math.sin(angle)))
                except Exception:
                    pass
        return result
    if kind == "POLYLINE":
        points = [(vertex.dxf.location.x, vertex.dxf.location.y, float(getattr(vertex.dxf, "bulge", 0) or 0)) for vertex in entity.vertices]
        result = []
        for index, current in enumerate(points):
            result.append((current[0], current[1]))
            if index + 1 < len(points):
                following = points[index + 1]
                bulge = current[2]
                if abs(bulge) > 1e-9:
                    from ezdxf.math import bulge_to_arc
                    try:
                        center, start_angle, end_angle, radius = bulge_to_arc((current[0], current[1]), (following[0], following[1]), bulge)
                        sweep = end_angle - start_angle
                        while sweep <= 0:
                            sweep += 2 * _math.pi
                        count = max(4, int(_math.ceil(abs(sweep) / (_math.pi / 18))))
                        for step in range(1, count):
                            angle = start_angle + sweep * step / count
                            result.append((center.x + radius * _math.cos(angle), center.y + radius * _math.sin(angle)))
                    except Exception:
                        pass
        return result
    return []


def simplify_closed(points, epsilon):
    """闭合折线的 RDP 简化，保留曲线形状并把点数压到解析器上限以内。"""
    if len(points) < 3:
        return points
    closed = list(points) + [points[0]]
    keep = [False] * len(closed)
    keep[0] = keep[-1] = True
    stack = [(0, len(closed) - 1)]
    while stack:
        start, end = stack.pop()
        if end <= start + 1:
            continue
        ax, ay = closed[start]
        bx, by = closed[end]
        dx = bx - ax
        dy = by - ay
        denominator = math.hypot(dx, dy)
        farthest = -1.0
        farthest_index = -1
        for index in range(start + 1, end):
            px, py = closed[index]
            if denominator < 1e-12:
                distance = math.hypot(px - ax, py - ay)
            else:
                distance = abs(dy * px - dx * py + bx * ay - by * ax) / denominator
            if distance > farthest:
                farthest = distance
                farthest_index = index
        if farthest > epsilon:
            keep[farthest_index] = True
            stack.append((start, farthest_index))
            stack.append((farthest_index, end))
    result = [point for point, kept in zip(closed, keep) if kept][:-1]
    return result


def chain_loop(polylines, tolerance):
    def distance(a, b):
        return math.hypot(a[0] - b[0], a[1] - b[1])

    def attempt(start_index):
        used = [False] * len(polylines)
        used[start_index] = True
        points = list(polylines[start_index])
        current = points[-1]
        for _step in range(len(polylines) + 2):
            if len(points) > 10 and distance(current, points[0]) <= tolerance:
                return points
            best = None
            for index, polyline in enumerate(polylines):
                if used[index] or len(polyline) < 2:
                    continue
                head = distance(current, polyline[0])
                tail = distance(current, polyline[-1])
                if head <= tolerance and (best is None or head < best[0]):
                    best = (head, index, False)
                if tail <= tolerance and (best is None or tail < best[0]):
                    best = (tail, index, True)
            if best is None:
                return None
            used[best[1]] = True
            polyline = list(reversed(polylines[best[1]])) if best[2] else list(polylines[best[1]])
            if distance(current, polyline[0]) <= tolerance:
                # 接头必须完全重合，否则 DXF 闭环会被解析器拆成多段
                polyline = [current] + polyline[1:]
            points.extend(polyline)
            current = points[-1]
        return None

    def area(points):
        total = 0.0
        for index in range(len(points)):
            a = points[index]
            b = points[(index + 1) % len(points)]
            total += a[0] * b[1] - b[0] * a[1]
        return abs(total) / 2

    best = None
    for index in range(len(polylines)):
        loop = attempt(index)
        if not loop:
            continue
        # 闭合点对齐到起点，并去掉连续重复点
        loop[-1] = loop[0]
        cleaned = [loop[0]]
        for point in loop[1:]:
            if distance(point, cleaned[-1]) > 1e-9:
                cleaned.append(point)
        if len(cleaned) < 20:
            continue
        epsilon = 0.0005
        simplified = simplify_closed(cleaned, epsilon)
        while len(simplified) > 3800 and epsilon < 0.02:
            epsilon *= 2
            simplified = simplify_closed(cleaned, epsilon)
        if len(simplified) >= 20:
            cleaned = simplified
        value = area(cleaned)
        if best is None or value > best[0]:
            best = (value, cleaned)
    return best[1] if best else None


def rebuild_view_outline(dxf_path, view):
    """从视图原始实体重建外轮廓，避免把 SPLINE/ARC 简化成直线而得到星形轮廓。"""
    import ezdxf
    from ezdxf import bbox
    try:
        document = ezdxf.readfile(dxf_path)
    except Exception:
        return None
    modelspace = document.modelspace()
    box = view.get("bboxPt")
    if not box or len(box) < 4:
        return None
    x0, y0, x1, y1 = [float(value) for value in box[:4]]
    width = max(1e-6, x1 - x0)
    height = max(1e-6, y1 - y0)
    margin = 0.03 * max(width, height)
    tolerance = max(0.05, 0.005 * min(width, height))
    polylines = []
    for entity in modelspace:
        kind = entity.dxftype()
        if kind not in ("LINE", "ARC", "SPLINE", "ELLIPSE", "LWPOLYLINE", "POLYLINE"):
            continue
        try:
            if entity.dxf.layer in EXCLUDED_LAYERS:
                continue
        except Exception:
            pass
        try:
            bounds = bbox.extents([entity])
            if not bounds.has_data:
                continue
            if bounds.extmax.x < x0 - margin or bounds.extmin.x > x1 + margin:
                continue
            if bounds.extmax.y < y0 - margin or bounds.extmin.y > y1 + margin:
                continue
        except Exception:
            continue
        points = flatten_curve(entity, 0.01)
        if len(points) >= 2:
            polylines.append(points)
    if len(polylines) < 3:
        return None
    loop = chain_loop(polylines, tolerance)
    if not loop or len(loop) < 20:
        return None
    scale_x = float(view.get("widthMm") or width) / width
    scale_y = float(view.get("heightMm") or height) / height
    local = [((point[0] - x0) * scale_x, (point[1] - y0) * scale_y) for point in loop]
    return local


def choose_view(views):
    candidates = []
    for view in views:
        points = view.get("profilePointsMm") or []
        segments = view.get("segments") or []
        quality = view.get("profileSource") or ""
        feature_count = len(points) if points else len(segments)
        if feature_count < 6:
            continue
        width = float(view.get("widthMm") or 0)
        height = float(view.get("heightMm") or 0)
        score = ratio_score(width, height, feature_count)
        if quality == "closed-loop":
            score *= 1.8
        if quality and "degraded" in quality:
            score *= 0.45
        holes = view.get("holes") or []
        if holes:
            score *= 1.2
        # 侧视图通常又窄又长；主视图接近方形，轮廓采样点也多。
        if min(width, height) / max(width, height) < 0.45:
            score *= 0.4
        candidates.append((score, view))
    if not candidates:
        return None
    candidates.sort(key=lambda item: item[0], reverse=True)
    return candidates[0][1]


def select_holes(view, outer_points):
    xs = [p[0] for p in outer_points]
    ys = [p[1] for p in outer_points]
    width = max(xs) - min(xs)
    height = max(ys) - min(ys)
    short = max(1e-6, min(width, height))
    holes = []
    for hole in view.get("holes") or []:
        diameter = float(hole.get("diameter") or 0)
        if diameter <= 0.05:
            continue
        # 小于外轮廓 45% 的圆才当作孔；再大的同心圆通常是凸台/台阶圆/分度圆。
        if diameter > short * 0.45:
            continue
        holes.append({
            "x": float(hole.get("x") or 0),
            "y": float(hole.get("y") or 0),
            "diameter": diameter,
        })
    # 同心圆只保留最小直径：最小的通常是通孔，外圈是沉孔/凸台/台阶。
    groups = []
    for hole in holes:
        placed = False
        for group in groups:
            if math.hypot(hole["x"] - group[0]["x"], hole["y"] - group[0]["y"]) <= max(0.3, short * 0.02):
                group.append(hole)
                placed = True
                break
        if not placed:
            groups.append([hole])
    selected = []
    for group in groups:
        group.sort(key=lambda item: item["diameter"])
        selected.append(group[0])
    selected.sort(key=lambda item: item["diameter"], reverse=True)
    return selected


def write_clean_dxf(path, view, holes):
    import ezdxf
    points = view.get("profilePointsMm") or []
    xs = [float(p[0]) for p in points]
    ys = [float(p[1]) for p in points]
    cx = (min(xs) + max(xs)) / 2.0
    cy = (min(ys) + max(ys)) / 2.0
    doc = ezdxf.new("R2010")
    doc.header["$INSUNITS"] = 4
    msp = doc.modelspace()
    msp.add_lwpolyline([(float(p[0]) - cx, float(p[1]) - cy) for p in points], close=True)
    for hole in holes:
        msp.add_circle((hole["x"] - cx, hole["y"] - cy), hole["diameter"] / 2.0)
    doc.saveas(path)
    return {
        "centerUnit": [round(cx, 4), round(cy, 4)],
        "outerPoints": len(points),
        "holes": [{"x": round(h["x"] - cx, 4), "y": round(h["y"] - cy, 4), "diameter": round(h["diameter"], 4)} for h in holes],
        "widthMm": round(max(xs) - min(xs), 4),
        "heightMm": round(max(ys) - min(ys), 4),
    }


def segments_to_dxf(path, view):
    """PDF 视图线段/曲线 -> 临时 DXF，再交给 drawing_dxf 组装闭合轮廓。"""
    import ezdxf
    doc = ezdxf.new("R2010")
    doc.header["$INSUNITS"] = 4
    msp = doc.modelspace()
    segments = view.get("segments") or []
    widths = [float(item.get("w") or 0) for item in segments]
    max_width = max(widths) if widths else 0
    threshold = max(0.2, max_width * 0.6)
    for item in segments:
        if float(item.get("w") or 0) < threshold:
            continue
        if item.get("a") and item.get("b"):
            msp.add_line(tuple(item["a"]), tuple(item["b"]))
        elif item.get("bezier"):
            pts = item["bezier"]
            if len(pts) == 4:
                p0, p1, p2, p3 = [tuple(p) for p in pts]
                previous = p0
                for step in range(1, 13):
                    t = step / 12.0
                    u = 1 - t
                    x = u*u*u*p0[0] + 3*u*u*t*p1[0] + 3*u*t*t*p2[0] + t*t*t*p3[0]
                    y = u*u*u*p0[1] + 3*u*u*t*p1[1] + 3*u*t*t*p2[1] + t*t*t*p3[1]
                    msp.add_line(previous, (x, y))
                    previous = (x, y)
        elif item.get("rect"):
            (x0, y0), (x1, y1) = item["rect"]
            msp.add_lwpolyline([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], close=True)
    for circle in view.get("circleCandidates") or []:
        center = circle.get("center") or [0, 0]
        diameter = float(circle.get("diameterMm") or 0)
        if diameter > 0.2:
            msp.add_circle((float(center[0]), float(center[1])), diameter / 2.0)
    doc.saveas(path)


def extract_pdf(source, output_dir, drawing_dxf, drawing_views):
    import fitz
    doc = fitz.open(source)
    views = []
    temp_files = []
    try:
        for page_index in range(min(len(doc), 8)):
            page = doc[page_index]
            if not page.get_drawings():
                continue
            single = fitz.open()
            single.insert_pdf(doc, from_page=page_index, to_page=page_index)
            single_path = os.path.join(output_dir, "page-%02d.pdf" % (page_index + 1))
            single.save(single_path)
            single.close()
            temp_files.append(single_path)
            page_dir = os.path.join(output_dir, "page-%02d" % (page_index + 1))
            os.makedirs(page_dir, exist_ok=True)
            try:
                payload = drawing_views.extract_file(single_path, page_dir, max_views=8)
            except Exception as exc:
                print("pdf page extract failed: %s" % exc, file=sys.stderr)
                continue
            for view in payload.get("views") or []:
                view["page"] = page_index + 1
                views.append(view)
    finally:
        doc.close()
    best = choose_view(views) if views else None
    if best is None:
        raise RuntimeError("PDF 中没有找到可用的 2D 零件视图；请提供 DWG/DXF，或确认 PDF 是矢量图纸。")
    intermediate = os.path.join(output_dir, "pdf-view.dxf")
    segments_to_dxf(intermediate, best)
    refined_dir = os.path.join(output_dir, "pdf-refined")
    os.makedirs(refined_dir, exist_ok=True)
    refined_payload = drawing_dxf.extract(intermediate, refined_dir, render_preview=False, tolerance_mm=0.3)
    refined_view = choose_view(refined_payload.get("views") or [])
    if refined_view is None:
        raise RuntimeError("PDF 视图线段无法组装成闭合外轮廓；请改用 DWG/DXF 图纸。")
    pdf_rebuilt = rebuild_view_outline(intermediate, refined_view)
    warnings = ["PDF 图纸按第 %s 页自动提取视图；尺寸来自标题栏比例/尺寸线校准，程序下发前请人工核对。" % str(best.get("page") or "?")]
    if pdf_rebuilt:
        refined_view = dict(refined_view)
        # 原始视图（含尺寸校准的名义宽高）与重建轮廓的纵横比一致性校验：
        # 非均匀缩放的扫描/打印 PDF 会出现轮廓在某个方向被压扁，bbox 名义尺寸
        # 与线段实际范围不一致，此时按名义宽高把轮廓等比拉伸回来，避免零件变形。
        nominal_w = float(best.get("widthMm") or 0)
        nominal_h = float(best.get("heightMm") or 0)
        xs = [point[0] for point in pdf_rebuilt]
        ys = [point[1] for point in pdf_rebuilt]
        span_x = max(xs) - min(xs)
        span_y = max(ys) - min(ys)
        ratio_nominal = nominal_w / nominal_h if nominal_h > 1e-6 else 0
        ratio_actual = span_x / span_y if span_y > 1e-6 else 0
        if (ratio_nominal > 1e-6 and ratio_actual > 1e-6
                and (abs(ratio_nominal - ratio_actual) / max(ratio_nominal, ratio_actual) > 0.3)
                and span_x > 0 and span_y > 0):
            stretch_x = nominal_w / span_x
            stretch_y = nominal_h / span_y
            pdf_rebuilt = [((point[0] - min(xs)) * stretch_x, (point[1] - min(ys)) * stretch_y) for point in pdf_rebuilt]
            xs = [point[0] for point in pdf_rebuilt]
            ys = [point[1] for point in pdf_rebuilt]
            warnings.append("检测到 PDF 视图纵横比与名义尺寸不符（轮廓 %g×%g mm vs 名义 %g×%g mm），已按名义尺寸校正；该 PDF 可能经过非均匀缩放，建议用 CAD 原图复核。" % (
                round(span_x, 1), round(span_y, 1), round(nominal_w, 1), round(nominal_h, 1)))
        refined_view["profilePointsMm"] = pdf_rebuilt
        refined_view["widthMm"] = max(xs) - min(xs)
        refined_view["heightMm"] = max(ys) - min(ys)
        refined_view["profileSource"] = "rebuilt-pdf-curves"
    merged = dict(refined_view)
    merged["page"] = best.get("page")
    merged["pdfScale"] = best.get("scale")
    merged["png"] = best.get("png")
    return merged, warnings


def extract_vector(source, output_dir, drawing_dxf):
    ext = os.path.splitext(source)[1].lower()
    warnings = []
    payload = drawing_dxf.extract(source, output_dir, render_preview=False, clean=False)
    views = payload.get("views") or []
    warnings.extend(payload.get("warnings") or [])
    best = choose_view(views)
    if best is None:
        raise RuntimeError("图纸中没有找到可加工的闭合外轮廓视图；请检查图纸或手工提供零件 DXF。")
    max_points = max([len(view.get("profilePointsMm") or []) for view in views] or [0])
    if ext == ".dwg" and max_points <= 8 and any("INSERT" in str(item) for item in warnings):
        raise RuntimeError("DWG 转换后视图只剩简单矩形，块/视图在 LibreDWG 转换中丢失（块引用未能展开）。请安装 ODA File Converter，或从 CAD 导出 DXF 后重试；回转体轴类零件也不适合三轴 2.5D 铣削，建议车削。")
    if ext == ".dwg":
        warnings.append("DWG 经 LibreDWG/ODA 转换后提取视图；块属性与标题栏可能不完整，尺寸已按 1:1 校准，请人工复核。")
    if best.get("profileSource") and "degraded" in str(best.get("profileSource")):
        warnings.append("轮廓由开放线段降级补齐（最大缺口 %s mm），外缘可能在缺口处近似。" % str(best.get("maxGapMm") or "?"))
    # 优先用原始曲线实体重建外轮廓：drawing_dxf 的闭环把 ARC/SPLINE 简化成端点，
    # 会把圆滑轮廓变成星形/折线；重建后再写入 CAM。
    dxf_source = source
    if ext == ".dwg":
        try:
            converted = drawing_dxf.convert_dwg(source, output_dir)
            dxf_source = converted[0] if isinstance(converted, (tuple, list)) else converted
        except Exception:
            dxf_source = None
    if dxf_source:
        rebuilt = rebuild_view_outline(dxf_source, best)
        if rebuilt:
            best = dict(best)
            best["profilePointsMm"] = rebuilt
            xs = [point[0] for point in rebuilt]
            ys = [point[1] for point in rebuilt]
            best["widthMm"] = max(xs) - min(xs)
            best["heightMm"] = max(ys) - min(ys)
            best["profileSource"] = "rebuilt-curves"
            warnings.append("已按图纸原始 ARC/SPLINE 曲线重建外轮廓，避免把圆弧轮廓简化成直线星形。")
    return best, warnings


def main():
    config = json.loads(sys.argv[1])
    source = os.path.abspath(config["path"])
    output_dir = os.path.abspath(config["outputDir"])
    os.makedirs(output_dir, exist_ok=True)
    if not os.path.isfile(source):
        raise RuntimeError("图纸不存在：" + source)
    drawing_dxf, drawing_views = import_cad_modules()
    ext = os.path.splitext(source)[1].lower()
    if ext == ".pdf":
        view, warnings = extract_pdf(source, output_dir, drawing_dxf, drawing_views)
    elif ext in (".dwg", ".dxf"):
        view, warnings = extract_vector(source, output_dir, drawing_dxf)
    else:
        raise RuntimeError("不支持的图纸格式：" + ext)
    outer_points = view.get("profilePointsMm") or []
    holes = select_holes(view, [(float(p[0]), float(p[1])) for p in outer_points])
    ignored_circles = max(0, len(view.get("holes") or []) - len(holes))
    if ignored_circles:
        warnings.append("主视图另有 %d 个同心圆未进入程序：2.5D 单层模型只把每组同心圆的最小直径当作通孔；若这些圆是台阶/凸台/沉孔，需要剖视高度或 3D 模型，本程序不覆盖。" % ignored_circles)
    clean_path = os.path.join(output_dir, "part-view.dxf")
    clean = write_clean_dxf(clean_path, view, holes)
    warnings = list(warnings) + list(view.get("warnings") or [])
    payload = {
        "ok": True,
        "format": ext.lstrip("."),
        "source": os.path.basename(source),
        "page": view.get("page"),
        "viewIndex": view.get("index"),
        "scale": view.get("scale"),
        "widthMm": clean["widthMm"],
        "heightMm": clean["heightMm"],
        "outerPoints": clean["outerPoints"],
        "holes": clean["holes"],
        "dxfPath": clean_path,
        "viewPng": view.get("png"),
        "warnings": warnings,
    }
    print(MARKER + json.dumps(payload, ensure_ascii=False))


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print(MARKER + json.dumps({"ok": False, "error": str(exc), "trace": traceback.format_exc(limit=3)}, ensure_ascii=False))
        sys.exit(1)
