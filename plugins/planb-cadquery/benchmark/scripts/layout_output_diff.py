"""
出图结果 DIFF：比对同一张图的 SVG / DXF / PDF 文本 bbox

SVG 文本按 layout_audit.collect_svg 的基线盒解析；DXF 读 TEXT/MTEXT 实体（DIMENSION
的文字由 DIMSTYLE 定位，单独计数不参与 bbox 比对）；PDF 用 PyMuPDF 取词框，按页面
尺寸换算回 mm。输出 JSON 供 CI 与 verify 脚本断言。
"""

import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
PLUGIN_ROOT = os.path.dirname(os.path.dirname(HERE))
DRAWING_DIR = os.path.join(PLUGIN_ROOT, "host", "drawing")
if DRAWING_DIR not in sys.path:
    sys.path.insert(0, DRAWING_DIR)

import layout_audit
from layout.textbox import TextBox
from layout.metrics import default_metrics

METRICS = default_metrics()
POSITION_TOLERANCE_MM = 2.2
SIZE_TOLERANCE_MM = 0.9
DIM_LAYERS = {"DIM"}
NUMERIC_DIM = None


import re

NUMERIC_DIM = re.compile(r"^[±+]?[0-9]+(?:\.[0-9]+)?(?:[±+\-][0-9.]+)?$")


def is_dimension_value(text):
    """
    纯数值尺寸文字：DXF 由真实 DIMENSION 生成，不在 TEXT 里，跳过 bbox 比对
    """
    return bool(NUMERIC_DIM.match(str(text or "").strip()))


def normalize(text):
    value = str(text or "")
    for token in ("\\P", "\\p", "\\~"):
        value = value.replace(token, " ")
    value = value.replace("{", "").replace("}", "")
    return " ".join(value.split())


def svg_texts(svg_path):
    info = layout_audit.collect_svg(svg_path)
    rows = []
    for item in info.get("texts") or []:
        rows.append({
            "text": normalize(item.get("text")),
            "size": float(item.get("size") or 0.0),
            "box": tuple(item.get("box") or (0.0, 0.0, 0.0, 0.0)),
            "layer": str(item.get("layer") or ""),
        })
    return info, rows


def dxf_texts(dxf_path):
    import ezdxf
    doc = ezdxf.readfile(dxf_path)
    modelspace = doc.modelspace()
    rows = []
    dim_count = 0
    # 原生尺寸的匿名块使用图纸坐标，必须与模型空间中的文字一起比对。
    entities = list(modelspace)
    for entity in entities:
        kind = entity.dxftype()
        if kind == "DIMENSION":
            dim_count += 1
            if entity.dxf.layer in ("DIMENSIONS", "DIM"):
                block = entity.get_geometry_block()
                if block is not None:
                    entities.extend(block.query("TEXT MTEXT"))
            continue
        if kind == "TEXT":
            content = entity.plain_text()
            insert = entity.dxf.insert
            height = float(entity.dxf.height)
            rotation = float(entity.dxf.rotation)
            halign = int(getattr(entity.dxf, "halign", 0) or 0)
            anchor = {1: "middle", 2: "end"}.get(halign, "start")
            box = TextBox(content, insert.x, insert.y, height, anchor, False, rotation,
                          metrics=METRICS).bbox()
            rows.append({"text": normalize(content), "size": height, "box": box})
        elif kind == "MTEXT":
            content = entity.plain_text()
            insert = entity.dxf.insert
            height = float(entity.dxf.char_height)
            rotation = float(entity.dxf.rotation)
            attachment = int(getattr(entity.dxf, "attachment_point", 1) or 1)
            anchor = {1: "start", 2: "middle", 3: "end",
                      4: "start", 5: "middle", 6: "end",
                      7: "start", 8: "middle", 9: "end"}.get(attachment, "start")
            # 我们的 MTEXT 写入约定：insert 为竖直居中点，基线下移 0.35 字高
            baseline = insert.y - (height * 0.35 if attachment in (4, 5, 6) else 0.0)
            box = TextBox(content, insert.x, baseline, height, anchor, False, rotation,
                          metrics=METRICS).bbox()
            rows.append({"text": normalize(content), "size": height, "box": box})
    return rows, dim_count


def pdf_page(pdf_path):
    try:
        import fitz
    except Exception:
        return None
    doc = fitz.open(pdf_path)
    page = doc[0]
    words = []
    for word in page.get_text("words"):
        x0, y0, x1, y1 = word[:4]
        words.append({"text": normalize(word[4]), "box": (x0, y0, x1, y1),
                      "center": ((x0 + x1) / 2.0, (y0 + y1) / 2.0)})
    return page.rect.width, page.rect.height, words


def pdf_raster_check(pdf_path, svg_rows, svg_width, svg_height):
    """
    PDF 文字被转成矢量路径时无法提取 words，改为按 SVG 文本盒在 PDF 位图上检查墨迹
    """
    try:
        import fitz
    except Exception:
        return None
    if svg_width <= 0 or svg_height <= 0:
        return None
    doc = fitz.open(pdf_path)
    page = doc[0]
    zoom = 150.0 / 72.0
    pix = page.get_pixmap(matrix=fitz.Matrix(zoom, zoom), alpha=False)
    width, height = pix.width, pix.height
    if width <= 0 or height <= 0:
        return None
    per_mm_x = width / svg_width
    per_mm_y = height / svg_height
    samples = pix.samples
    stride = pix.stride
    channels = pix.n

    def has_ink(x0, y0, x1, y1):
        left = max(0, int(x0 * per_mm_x) - 1)
        right = min(width, int(x1 * per_mm_x) + 2)
        top = max(0, int(y0 * per_mm_y) - 1)
        bottom = min(height, int(y1 * per_mm_y) + 2)
        for py in range(top, bottom):
            row = py * stride
            for px in range(left, right):
                offset = row + px * channels
                if samples[offset] < 200 and samples[offset + 1] < 200 and samples[offset + 2] < 200:
                    return True
        return False

    missing = 0
    dark = 0
    total = 0
    step = 3
    for py in range(0, height, step):
        row = py * stride
        for px in range(0, width, step):
            offset = row + px * channels
            total += 1
            if samples[offset] < 200 and samples[offset + 1] < 200 and samples[offset + 2] < 200:
                dark += 1
    missing_texts = []
    checked = 0
    for item in svg_rows:
        if not str(item.get("text") or "").strip():
            continue
        checked += 1
        x0, y0_up, x1, y1_up = item["box"]
        # SVG 文本盒在 y-up 坐标；位图 y 向下，翻回去
        top = svg_height - y1_up
        bottom = svg_height - y0_up
        if not has_ink(x0, top, x1, bottom):
            missing += 1
            missing_texts.append(str(item.get("text"))[:24])
    return {"words": 0, "mode": "raster", "texts": checked,
            "missing": missing, "missingTexts": missing_texts[:8],
            "bboxMismatches": 0, "inkRatio": round(dark / max(1, total), 5)}


def box_center(box):
    return ((box[0] + box[2]) / 2.0, (box[1] + box[3]) / 2.0)


def nearest_candidate(item, right, used, size_tolerance=SIZE_TOLERANCE_MM, require_text=True,
                     origin=False):
    center = box_center(item["box"])
    best = None
    best_distance = None
    for index, candidate in enumerate(right):
        if index in used:
            continue
        if require_text and candidate["text"] != item["text"]:
            continue
        if abs(candidate["size"] - item["size"]) > size_tolerance:
            continue
        if origin:
            # 内容被 ASCII 回退截短时锚点不变，用左下角比对而不是中心
            distance = (abs(candidate["box"][0] - item["box"][0])
                        + abs(candidate["box"][1] - item["box"][1]))
        else:
            distance = ((box_center(candidate["box"])[0] - center[0]) ** 2
                        + (box_center(candidate["box"])[1] - center[1]) ** 2) ** 0.5
        if best_distance is None or distance < best_distance:
            best = index
            best_distance = distance
    return best, best_distance


def match_texts(left, right, tolerance=POSITION_TOLERANCE_MM, size_tolerance=SIZE_TOLERANCE_MM):
    matched = []
    content_mismatches = []
    unmatched = []
    used = set()
    pending = []
    for item in left:
        best, best_distance = nearest_candidate(item, right, used, size_tolerance, require_text=True)
        if best is not None and best_distance <= tolerance:
            used.add(best)
            matched.append({"text": item["text"], "distance": round(best_distance, 3)})
        else:
            pending.append(item)
    for item in pending:
        best, best_distance = nearest_candidate(item, right, used, size_tolerance,
                                                require_text=False, origin=True)
        if best is not None and best_distance <= tolerance:
            used.add(best)
            content_mismatches.append({"svg": item["text"], "dxf": right[best]["text"],
                                       "distance": round(best_distance, 3)})
        else:
            unmatched.append({"text": item["text"], "layer": item.get("layer", ""),
                              "box": [round(value, 2) for value in item["box"]]})
    return matched, content_mismatches, unmatched, [index for index in range(len(right)) if index not in used]


def diff_one(svg_path, dxf_path, pdf_path):
    svg_info, svg_rows = svg_texts(svg_path)
    # SVG 坐标 y 向下、DXF y 向上：先把 SVG 文本盒翻到 y-up
    svg_height = float(svg_info.get("height") or 0.0)
    for item in svg_rows:
        x0, y0, x1, y1 = item["box"]
        item["box"] = (x0, svg_height - y1, x1, svg_height - y0)
    dxf_rows, dim_count = dxf_texts(dxf_path)
    # DXF 保留 glyph 文字后，尺寸文字也进入 TEXT，SVG/DXF 应逐条可比
    svg_pairs = list(svg_rows)
    matched, content_mismatches, unmatched, dxf_extra = match_texts(svg_pairs, dxf_rows)
    result = {
        "svg": os.path.basename(svg_path),
        "svgTexts": len(svg_rows),
        "svgNonDimTexts": len(svg_pairs),
        "svgNumericDimTexts": sum(1 for item in svg_rows if is_dimension_value(item["text"])),
        "svgDimTexts": len(svg_rows) - len(svg_pairs),
        "dxfTexts": len(dxf_rows),
        "dxfDimensions": dim_count,
        "matched": len(matched),
        "mismatched": len(unmatched),
        "contentMismatches": content_mismatches[:20],
        "contentMismatchCount": len(content_mismatches),
        "unmatched": unmatched[:20],
        "dxfExtra": dxf_extra[:20],
        "pdf": None,
    }
    if pdf_path and os.path.exists(pdf_path):
        page = pdf_page(pdf_path)
        if page is not None:
            width, height, words = page
            svg_width, svg_height = svg_info.get("width") or 0.0, svg_info.get("height") or 0.0
            if words and svg_width > 0 and svg_height > 0 and width > 0 and height > 0:
                # PDF 保留真实文字时，按“词中心落在 SVG 文本盒内”判断 bbox 一致
                scale = svg_width / width
                word_rows = []
                for word in words:
                    x0, y0, x1, y1 = word["box"]
                    box = (x0 * scale, (height - y1) * scale, x1 * scale, (height - y0) * scale)
                    word_rows.append({"text": word["text"], "size": 0.0, "box": box})
                token_matches = 0
                missing = 0
                bbox_mismatches = 0
                for item in svg_rows:
                    token = item["text"]
                    if not token:
                        continue
                    x0, y0, x1, y1 = item["box"]
                    candidates = [word for word in word_rows
                                  if word["text"] and word["text"] in token]
                    if not candidates:
                        missing += 1
                        continue
                    inside = False
                    for word in candidates:
                        wx, wy = box_center(word["box"])
                        if x0 - 2.0 <= wx <= x1 + 2.0 and y0 - 2.0 <= wy <= y1 + 2.0:
                            inside = True
                            break
                    if inside:
                        token_matches += 1
                    else:
                        bbox_mismatches += 1
                result["pdf"] = {"words": len(words), "mode": "text",
                                 "svgTokensMatched": token_matches, "missing": missing,
                                 "bboxMismatches": bbox_mismatches}
            else:
                result["pdf"] = pdf_raster_check(pdf_path, svg_rows, svg_width, svg_height)
    return result


def find_pairs(folder):
    pairs = []
    for name in sorted(os.listdir(folder)):
        if not name.lower().endswith(".svg"):
            continue
        base = os.path.splitext(name)[0]
        dxf = os.path.join(folder, base + ".dxf")
        pdf = os.path.join(folder, base + ".pdf")
        pairs.append((os.path.join(folder, name), dxf if os.path.exists(dxf) else None,
                      pdf if os.path.exists(pdf) else None))
    return pairs


def main(argv):
    folder = argv[0] if argv else ""
    if not folder or not os.path.isdir(folder):
        print("用法：layout_output_diff.py <dir> [--json]")
        return 2
    pairs = find_pairs(folder)
    results = []
    for svg_path, dxf_path, pdf_path in pairs:
        if not dxf_path:
            continue
        try:
            results.append(diff_one(svg_path, dxf_path, pdf_path))
        except Exception as exc:
            results.append({"svg": os.path.basename(svg_path), "error": str(exc)[:400]})
    payload = {"folder": folder, "files": results,
               "totals": {
                   "files": len(results),
                   "mismatched": sum(int(item.get("mismatched") or 0) for item in results),
                   "contentMismatches": sum(int(item.get("contentMismatchCount") or 0) for item in results),
                   "matched": sum(int(item.get("matched") or 0) for item in results),
                   "dxfDimensions": sum(int(item.get("dxfDimensions") or 0) for item in results),
                   "pdfMissing": sum(int((item.get("pdf") or {}).get("missing") or 0) for item in results),
                   "pdfBboxMismatches": sum(int((item.get("pdf") or {}).get("bboxMismatches") or 0) for item in results),
               }}
    if "--json" in argv:
        print(json.dumps(payload, ensure_ascii=False))
    else:
        print("SVG/DXF/PDF 文本 DIFF：%d 张" % payload["totals"]["files"])
        for item in results:
            if item.get("error"):
                print("  %s  错误：%s" % (item["svg"], item["error"]))
            else:
                print("  %s  匹配 %d / bbox 不一致 %d / 内容回退 %d / DXF DIMENSION %d" % (
                    item["svg"], item["matched"], item["mismatched"],
                    item.get("contentMismatchCount", 0), item["dxfDimensions"]))
    return 0 if payload["totals"]["mismatched"] == 0 else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
