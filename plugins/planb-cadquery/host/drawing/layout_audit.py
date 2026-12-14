"""
SVG 排版审计：用文本度量检查互压、越界、压线与字号

支持两种出图风格：data-layer 图层分组（模具插件）与 CSS class 分色（包装印刷），
图框按 FRAME 层识别，没有图框的工艺图退化为按页面边界检查

用法：
    python3 layout_audit.py <file-or-dir> [...] [--json] [--warn-only]

退出码：0 通过或仅警告；1 存在 error（加 --warn-only 时返回 0）；2 参数/解析错误
"""

import argparse
import json
import math
import os
import re
import sys
import xml.etree.ElementTree as ET

from layout.metrics import text_box


SVG_NS = "{http://www.w3.org/2000/svg}"
MIN_FONT_MM = 1.8
TEXT_OVERLAP_TOLERANCE = 0.02
LINE_INSET_MM = 0.12
FRAME_MARGIN_TOLERANCE = 8.0
PAGE_EDGE_TOLERANCE = 0.6

# CSS class 到图层的映射，用于没有 data-layer 的工艺图/包装图
CLASS_LAYER_ALIASES = {
    "cut": "OUTLINE",
    "crease": "CENTER",
    "dim": "DIM",
    "dimtext": "DIM",
    "frame": "FRAME",
    "title": "TITLE",
    "label": "TEXT",
    "sub": "TEXT",
    "perf": "OTHER",
    "bleed": "OTHER",
    "glue": "OTHER",
    "hair": "OTHER",
    "mark": "MARK",
}

LAYER_LABELS = {
    "FRAME": "图框",
    "TITLE": "标题栏",
    "OUTLINE": "轮廓",
    "HIDDEN": "虚线",
    "CENTER": "中心线",
    "DIM": "尺寸",
    "TEXT": "文字",
    "HATCH": "剖面线",
    "COOLING": "水路",
    "EJECTOR": "顶针",
    "GATE": "浇口",
    "BOM": "明细表",
    "ZONE": "分区",
}


def local_name(tag):
    return str(tag or "").replace(SVG_NS, "")


def as_float(value, fallback=0.0):
    try:
        text = str(value or "").strip().replace("mm", "").replace("px", "").replace("pt", "")
        number = float(text)
        return number if math.isfinite(number) else fallback
    except (TypeError, ValueError):
        return fallback


def length_mm(value, fallback=0.0):
    """
    CSS 长度转图纸毫米：viewBox 单位即毫米，px/pt 按名义值折算
    """
    text = str(value or "").strip().lower()
    if text.endswith("pt"):
        return as_float(text[:-2], fallback) * 0.3528
    if text.endswith("px"):
        return as_float(text[:-2], fallback)
    if text.endswith("mm"):
        return as_float(text[:-2], fallback)
    return as_float(text, fallback)


def parse_css_classes(style_text):
    """
    解析 <style> 里的 .class 规则，只取度量需要的属性
    """
    classes = {}
    for match in re.finditer(r"\.([A-Za-z0-9_-]+)\s*\{([^}]*)\}", str(style_text or "")):
        props = {}
        for declaration in match.group(2).split(";"):
            if ":" not in declaration:
                continue
            key, value = declaration.split(":", 1)
            props[key.strip().lower()] = value.strip()
        if props:
            classes[match.group(1)] = props
    return classes


def style_value(element, classes, prop):
    for declaration in str(element.get("style") or "").split(";"):
        if ":" not in declaration:
            continue
        key, value = declaration.split(":", 1)
        if key.strip().lower() == prop:
            return value.strip()
    for name in str(element.get("class") or "").split():
        props = classes.get(name) or {}
        if prop in props:
            return props[prop]
    return None


def resolve_layer(element, inherited, classes):
    value = str(element.get("data-layer") or "").strip()
    if value:
        return value.upper()
    for name in str(element.get("class") or "").split():
        alias = CLASS_LAYER_ALIASES.get(name.lower())
        if alias:
            return alias
    return inherited


def is_wide_value(value):
    text = str(value or "").strip()
    if not text:
        return False
    if text in ("600", "700", "bold", "bolder"):
        return True
    try:
        return float(text) >= 600
    except ValueError:
        return False


def text_content(element):
    parts = []
    for item in element.iter():
        if item.text:
            parts.append(item.text)
        if item.tail:
            parts.append(item.tail)
    return "".join(parts).strip()


def parse_path_segments(data):
    """
    只解析工程图实际使用的 M/L/H/V/Z 绝对与相对命令
    """
    tokens = []
    for token in str(data or "").replace(",", " ").split():
        tokens.append(token)
    segments = []
    index = 0
    current = None
    start = None
    command = ""
    while index < len(tokens):
        token = tokens[index]
        if token and token[0].isalpha():
            command = token
            index += 1
            if command.upper() == "Z":
                if current and start and (abs(current[0] - start[0]) > 1e-6 or abs(current[1] - start[1]) > 1e-6):
                    segments.append((current[0], current[1], start[0], start[1]))
                current = start
                continue
            continue
        try:
            if command.upper() == "M":
                x = float(tokens[index])
                y = float(tokens[index + 1])
                index += 2
                if command.islower() and current:
                    x += current[0]
                    y += current[1]
                current = (x, y)
                start = current
                command = "L" if command == "M" else "l"
            elif command.upper() == "L":
                x = float(tokens[index])
                y = float(tokens[index + 1])
                index += 2
                if command.islower() and current:
                    x += current[0]
                    y += current[1]
                if current:
                    segments.append((current[0], current[1], x, y))
                current = (x, y)
            elif command.upper() == "H":
                x = float(tokens[index])
                index += 1
                if command.islower() and current:
                    x += current[0]
                if current:
                    segments.append((current[0], current[1], x, current[1]))
                current = (x, current[1] if current else 0.0)
            elif command.upper() == "V":
                y = float(tokens[index])
                index += 1
                if command.islower() and current:
                    y += current[1]
                if current:
                    segments.append((current[0], current[1], current[0], y))
                current = (current[0] if current else 0.0, y)
            else:
                index += 1
        except (IndexError, ValueError):
            break
    return segments


def circle_segments(cx, cy, radius, steps=32):
    points = []
    for step in range(steps):
        angle = math.pi * 2.0 * step / steps
        points.append((cx + radius * math.cos(angle), cy + radius * math.sin(angle)))
    segments = []
    for step in range(steps):
        first = points[step]
        second = points[(step + 1) % steps]
        segments.append((first[0], first[1], second[0], second[1]))
    return segments


def rect_segments(x, y, width, height):
    return [
        (x, y, x + width, y),
        (x + width, y, x + width, y + height),
        (x + width, y + height, x, y + height),
        (x, y + height, x, y),
    ]


def polyline_segments(points, closed=False):
    clean = []
    for point in points:
        if len(point) < 2:
            continue
        clean.append((point[0], point[1]))
    segments = []
    for index in range(len(clean) - 1):
        segments.append((clean[index][0], clean[index][1], clean[index + 1][0], clean[index + 1][1]))
    if closed and len(clean) > 2:
        segments.append((clean[-1][0], clean[-1][1], clean[0][0], clean[0][1]))
    return segments


def parse_points(value):
    numbers = []
    for token in str(value or "").replace(",", " ").split():
        try:
            numbers.append(float(token))
        except ValueError:
            continue
    points = []
    for index in range(0, len(numbers) - 1, 2):
        points.append((numbers[index], numbers[index + 1]))
    return points


def parse_transform(element):
    rotate = 0.0
    cx = None
    cy = None
    value = str(element.get("transform") or "")
    if "rotate(" not in value:
        return rotate, cx, cy
    body = value.split("rotate(", 1)[1].split(")", 1)[0].replace(",", " ")
    parts = []
    for token in body.split():
        try:
            parts.append(float(token))
        except ValueError:
            continue
    if parts:
        rotate = parts[0]
    if len(parts) >= 3:
        cx = parts[1]
        cy = parts[2]
    return rotate, cx, cy


def box_overlap_area(first, second):
    x0 = max(first[0], second[0])
    y0 = max(first[1], second[1])
    x1 = min(first[2], second[2])
    y1 = min(first[3], second[3])
    return max(0.0, x1 - x0) * max(0.0, y1 - y0)


def segment_intersects_box(segment, box, inset=LINE_INSET_MM):
    x1, y1, x2, y2 = segment
    xmin = box[0] + inset
    ymin = box[1] + inset
    xmax = box[2] - inset
    ymax = box[3] - inset
    if xmax <= xmin or ymax <= ymin:
        return False
    dx = x2 - x1
    dy = y2 - y1
    t0 = 0.0
    t1 = 1.0
    for p, q in ((-dx, x1 - xmin), (dx, xmax - x1), (-dy, y1 - ymin), (dy, ymax - y1)):
        if abs(p) < 1e-12:
            if q < 0:
                return False
            continue
        ratio = q / p
        if p < 0:
            if ratio > t1:
                return False
            if ratio > t0:
                t0 = ratio
        else:
            if ratio < t0:
                return False
            if ratio < t1:
                t1 = ratio
    return t0 <= t1 and (t1 - t0) > 0.01


def find_frame(segments, width, height):
    vertical = []
    horizontal = []
    for x1, y1, x2, y2 in segments:
        if abs(x1 - x2) < 0.05 and abs(y1 - y2) > height * 0.5:
            vertical.append(x1)
        if abs(y1 - y2) < 0.05 and abs(x1 - x2) > width * 0.5:
            horizontal.append(y1)
    left_candidates = [value for value in vertical if 2.0 < value < width * 0.5]
    right_candidates = [value for value in vertical if width * 0.5 < value < width - 2.0]
    top_candidates = [value for value in horizontal if 2.0 < value < height * 0.5]
    bottom_candidates = [value for value in horizontal if height * 0.5 < value < height - 2.0]
    if left_candidates and right_candidates and top_candidates and bottom_candidates:
        return (min(left_candidates), min(top_candidates), max(right_candidates), max(bottom_candidates))
    return None


def collect_svg(path):
    tree = ET.parse(path)
    root = tree.getroot()
    width = as_float(root.get("width"), 0.0)
    height = as_float(root.get("height"), 0.0)
    units = "mm" if str(root.get("width") or "").strip().lower().endswith("mm") else "px"
    if width <= 0 or height <= 0:
        view_box = str(root.get("viewBox") or "").replace(",", " ").split()
        if len(view_box) >= 4:
            width = as_float(view_box[2], width)
            height = as_float(view_box[3], height)
        units = "px"
    classes = {}
    for element in root.iter():
        if local_name(element.tag) == "style" and element.text:
            classes.update(parse_css_classes(element.text))
    texts = []
    segments = {}
    frame_segments = []

    def visit(element, layer=""):
        tag = local_name(element.tag)
        current_layer = resolve_layer(element, layer, classes)
        if tag == "text":
            content = text_content(element)
            if content:
                size_text = style_value(element, classes, "font-size") or element.get("font-size")
                size = length_mm(size_text, 2.5)
                x = as_float(element.get("x"), 0.0)
                y = as_float(element.get("y"), 0.0)
                anchor = style_value(element, classes, "text-anchor") or element.get("text-anchor") or "start"
                weight = style_value(element, classes, "font-weight") or element.get("font-weight")
                rotate, _, _ = parse_transform(element)
                box = text_box(content, x, y, size, anchor, is_wide_value(weight), rotate)
                texts.append({
                    "text": content,
                    "size": size,
                    "layer": current_layer if current_layer in ("TITLE", "DIM", "FRAME", "BOM", "TEXT") else "TEXT",
                    "box": box,
                    "x": x,
                    "y": y,
                })
        elif tag == "path":
            data = str(element.get("d") or "")
            segments.setdefault(current_layer or "OTHER", []).extend(parse_path_segments(data))
        elif tag == "line":
            segment = (as_float(element.get("x1")), as_float(element.get("y1")),
                       as_float(element.get("x2")), as_float(element.get("y2")))
            segments.setdefault(current_layer or "OTHER", []).append(segment)
        elif tag == "rect":
            x = as_float(element.get("x"))
            y = as_float(element.get("y"))
            width_value = as_float(element.get("width"))
            height_value = as_float(element.get("height"))
            if width_value > 0 and height_value > 0:
                segments.setdefault(current_layer or "OTHER", []).extend(rect_segments(x, y, width_value, height_value))
        elif tag == "circle":
            cx = as_float(element.get("cx"))
            cy = as_float(element.get("cy"))
            radius = as_float(element.get("r"))
            if radius > 0:
                segments.setdefault(current_layer or "OTHER", []).extend(circle_segments(cx, cy, radius))
        elif tag in ("polyline", "polygon"):
            points = parse_points(element.get("points"))
            if len(points) >= 2:
                segments.setdefault(current_layer or "OTHER", []).extend(
                    polyline_segments(points, tag == "polygon"))
        for child in list(element):
            visit(child, current_layer)

    visit(root)
    for layer, items in segments.items():
        if layer == "FRAME":
            frame_segments.extend(items)
    frame = find_frame(frame_segments, width, height) if frame_segments else None
    return {
        "path": path,
        "width": width,
        "height": height,
        "units": units,
        "frame": frame,
        "texts": texts,
        "segments": segments,
    }


def audit_svg(path):
    sheet = collect_svg(path)
    texts = sheet["texts"]
    segments = sheet["segments"]
    frame = sheet["frame"]
    units = sheet["units"]
    issues = []

    for index in range(len(texts)):
        first = texts[index]
        for second_index in range(index + 1, len(texts)):
            second = texts[second_index]
            area = box_overlap_area(first["box"], second["box"])
            if area > TEXT_OVERLAP_TOLERANCE:
                issues.append({
                    "kind": "text-overlap",
                    "severity": "error",
                    "a": first["text"][:60],
                    "b": second["text"][:60],
                    "areaMm2": round(area, 3),
                })

    # 工程图按图框检查；没有图框的工艺图/图表按页面边界检查，避免把页边留白当成越界
    if units == "mm" and sheet["width"] > 0 and sheet["height"] > 0:
        boundary = frame if frame else (0.0, 0.0, sheet["width"], sheet["height"])
        tolerance = FRAME_MARGIN_TOLERANCE if frame else PAGE_EDGE_TOLERANCE
        for item in texts:
            box = item["box"]
            left_over = boundary[0] - box[0]
            right_over = box[2] - boundary[2]
            top_over = boundary[1] - box[1]
            bottom_over = box[3] - boundary[3]
            worst = max(left_over, right_over, top_over, bottom_over)
            if worst > tolerance:
                issues.append({
                    "kind": "outside-frame",
                    "severity": "error",
                    "text": item["text"][:60],
                    "distanceMm": round(worst, 2),
                })

    for layer, layer_segments in segments.items():
        if layer == "TEXT":
            continue
        for item in texts:
            hits = 0
            first_hit = None
            for segment in layer_segments:
                if segment_intersects_box(segment, item["box"]):
                    hits += 1
                    if first_hit is None:
                        first_hit = segment
            if hits:
                severity = "error" if layer in ("TITLE", "DIM", "FRAME", "BOM", "ZONE") else "warning"
                issues.append({
                    "kind": "text-line",
                    "severity": severity,
                    "layer": layer,
                    "text": item["text"][:60],
                    "hits": hits,
                    "segment": [round(value, 2) for value in first_hit] if first_hit else None,
                })
                break

    # 像素坐标的图表没有毫米语义，只做重叠检测，不判断字号下限
    if units == "mm":
        for item in texts:
            if item["size"] < MIN_FONT_MM - 0.001:
                issues.append({
                    "kind": "small-font",
                    "severity": "warning",
                    "text": item["text"][:60],
                    "sizeMm": round(item["size"], 2),
                })

    counts = {}
    for issue in issues:
        counts[issue["kind"]] = counts.get(issue["kind"], 0) + 1
    return {
        "path": path,
        "texts": len(texts),
        "issues": issues,
        "counts": counts,
        "errors": sum(1 for issue in issues if issue["severity"] == "error"),
        "warnings": sum(1 for issue in issues if issue["severity"] == "warning"),
        "frame": [round(value, 2) for value in frame] if frame else None,
        "units": units,
        "width": sheet["width"],
        "height": sheet["height"],
    }


def expand_paths(paths):
    files = []
    for path in paths:
        if os.path.isdir(path):
            for root, _, names in os.walk(path):
                for name in sorted(names):
                    if name.lower().endswith(".svg"):
                        files.append(os.path.join(root, name))
        elif os.path.isfile(path) and path.lower().endswith(".svg"):
            files.append(path)
    return sorted(dict.fromkeys(files))


def format_report(result):
    counts = result["counts"]
    summary = "texts=%d errors=%d warnings=%d" % (result["texts"], result["errors"], result["warnings"])
    parts = [os.path.basename(result["path"]) + "  " + summary]
    for kind in ("text-overlap", "text-line", "outside-frame", "small-font"):
        if counts.get(kind):
            parts.append(kind + "=" + str(counts[kind]))
    for issue in result["issues"][:12]:
        if issue["kind"] == "text-overlap":
            parts.append("  [%s] %s <-> %s (%s mm2)" % (issue["severity"], issue["a"], issue["b"], issue["areaMm2"]))
        elif issue["kind"] == "text-line":
            layer = LAYER_LABELS.get(issue["layer"], issue["layer"])
            parts.append("  [%s] %s 压 %s 线（%d 段）" % (issue["severity"], issue["text"], layer, issue["hits"]))
        elif issue["kind"] == "outside-frame":
            parts.append("  [%s] %s 越界 %.2f mm" % (issue["severity"], issue["text"], issue["distanceMm"]))
        elif issue["kind"] == "small-font":
            parts.append("  [warn] %s 字号 %.2f mm" % (issue["text"], issue["sizeMm"]))
    if len(result["issues"]) > 12:
        parts.append("  ... 另有 " + str(len(result["issues"]) - 12) + " 条")
    return "\n".join(parts)


def main(argv=None):
    parser = argparse.ArgumentParser(description="审计 SVG 工程图的文本排版")
    parser.add_argument("paths", nargs="+", help="SVG 文件或目录")
    parser.add_argument("--json", action="store_true", help="输出 JSON")
    parser.add_argument("--warn-only", action="store_true", help="有 error 也返回 0")
    args = parser.parse_args(argv)
    files = expand_paths(args.paths)
    if not files:
        print("没有找到 SVG 文件", file=sys.stderr)
        return 2
    results = []
    total_errors = 0
    total_warnings = 0
    for path in files:
        try:
            result = audit_svg(path)
        except Exception as exc:
            print("解析失败：" + path + "：" + str(exc), file=sys.stderr)
            return 2
        results.append(result)
        total_errors += result["errors"]
        total_warnings += result["warnings"]
        if not args.json:
            print(format_report(result))
    if args.json:
        print(json.dumps({"files": results, "errors": total_errors, "warnings": total_warnings},
                         ensure_ascii=False, indent=2))
    else:
        print("合计：%d 张，error %d，warning %d" % (len(results), total_errors, total_warnings))
    if total_errors and not args.warn_only:
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
