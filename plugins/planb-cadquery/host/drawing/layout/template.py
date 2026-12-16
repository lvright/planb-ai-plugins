"""
共享图纸模板：GB/T 14689 图框与分区、GB/T 10609.1 标题栏、技术要求区与内容区

坐标与排版内核一致：图纸毫米、y 向上、原点在左下角；模板只产出区域与绘制指令，
渲染与图层由各插件负责。标题栏、技术要求区、表格与视图区域互不重叠，
空间不足时优先扩展说明栏或换大图幅，不把字号压到可读下限以下
"""

import math

from .containers import Rect
from .metrics import MIN_BODY_MM, MIN_LABEL_MM, clamp_size, default_metrics, finite
from .notes import notes_box_layout, notes_required_height
from .titleblock import title_block_layout

PAPER_SIZES = {
    "A4": (297.0, 210.0),
    "A3": (420.0, 297.0),
    "A2": (594.0, 420.0),
    "A1": (841.0, 594.0),
    "A0": (1189.0, 841.0),
}
STANDARD_RATIOS = [5.0, 4.0, 2.5, 2.0, 1.5, 1.0, 2.0 / 3.0, 0.5, 0.4, 1.0 / 3.0, 0.25, 0.2, 0.125, 0.1, 0.05]
OUTER_MARGIN = 5.0
FRAME_MARGINS = {"left": 25.0, "right": 10.0, "top": 10.0, "bottom": 10.0}
COMPACT_MARGINS = {"left": 10.0, "right": 10.0, "top": 10.0, "bottom": 10.0}
TITLE_WIDTH = 180.0
TITLE_HEIGHT = 56.0
NOTES_HEADING = "技术要求 / NOTES"
NOTES_GAP = 4.0
ZONE_TARGET = 50.0
SUPPORTED_TEMPLATES = ("part", "assembly")


def paper_size(paper="A3", orientation="landscape"):
    """
    图幅外廓尺寸（宽 × 高，mm）
    """
    key = str(paper or "A3").strip().upper()
    if key not in PAPER_SIZES:
        raise ValueError("未知图幅：" + str(paper))
    width, height = PAPER_SIZES[key]
    if str(orientation or "landscape").strip().lower() == "portrait":
        return height, width
    return width, height


def zone_count(span):
    """
    分区数量：按约 50 mm 一格取偶数，至少 2 格
    """
    count = max(2, int(round(finite(span, 200.0) / ZONE_TARGET)))
    return count if count % 2 == 0 else count + 1


def frame_margins_for(width):
    """
    图框边距：优先装订边 25 mm，窄图幅（A4 竖放）退回 10 mm 保证标题栏不被挤扁
    """
    margins = dict(FRAME_MARGINS)
    if finite(width, 0.0) - margins["left"] - margins["right"] < TITLE_WIDTH + 4.0:
        margins = dict(COMPACT_MARGINS)
    return margins


def sheet_layout(paper="A3", orientation="landscape", template="part", notes_lines=None,
                 heading=NOTES_HEADING, notes_base_size=2.4, title_height=TITLE_HEIGHT,
                 metrics=None, min_notes_height=None):
    """
    计算图纸区域：图框、标题栏、技术要求区与内容区

    说明栏默认放在标题栏左侧；左侧宽度不足或说明过长时改放到标题栏上方通栏，
    并相应缩小内容区。返回的 warnings 只记录仍放不下的情况，供出图器透出
    """
    metrics = metrics or default_metrics()
    width, height = paper_size(paper, orientation)
    template = str(template or "part").strip().lower()
    if template not in SUPPORTED_TEMPLATES:
        template = "part"
    margins = frame_margins_for(width)
    frame = Rect(margins["left"], margins["bottom"], width - margins["right"], height - margins["top"])
    outer = Rect(OUTER_MARGIN, OUTER_MARGIN, width - OUTER_MARGIN, height - OUTER_MARGIN)
    title_width = min(TITLE_WIDTH, frame.width)
    title_height = max(24.0, finite(title_height, TITLE_HEIGHT))
    if title_width < TITLE_WIDTH:
        title_height = max(24.0, title_height * title_width / TITLE_WIDTH)
    title = Rect(frame.right - title_width, frame.bottom, frame.right, frame.bottom + title_height)
    side_width = max(0.0, title.left - NOTES_GAP - frame.left)
    full_width = frame.width
    lines = list(notes_lines or [])
    required_side = 0.0
    required_full = 0.0
    if lines:
        required_full = notes_required_height(full_width, lines, heading, metrics, notes_base_size)
        if side_width >= 60.0:
            required_side = notes_required_height(side_width, lines, heading, metrics, notes_base_size)
    else:
        required_full = finite(min_notes_height, 0.0) or 0.0
        required_side = finite(min_notes_height, 0.0) or 0.0
    warnings = []
    max_band = max(title_height, frame.height * 0.5)
    use_side = side_width >= 60.0
    side_band = max(title_height, required_side)
    above_height = max(26.0, required_full) if lines else max(26.0, finite(min_notes_height, 26.0))
    above_band = title_height + NOTES_GAP + above_height
    if use_side and side_band > above_band:
        use_side = False
    if not use_side:
        above_height = min(above_height, max(26.0, max_band - title_height - NOTES_GAP))
        above_band = title_height + NOTES_GAP + above_height
    band_height = min(max_band, side_band if use_side else above_band)
    notes = None
    if use_side:
        notes_height = max(title_height, band_height)
        notes = Rect(frame.left, frame.bottom, title.left - NOTES_GAP, frame.bottom + notes_height)
        if lines:
            needed = notes_required_height(notes.width, lines, heading, metrics, notes_base_size)
            if needed > notes.height + 0.05:
                warnings.append("说明栏高度 %.1f mm 小于所需 %.1f mm，末尾内容被裁切" % (notes.height, needed))
    else:
        notes_height = max(26.0, band_height - title_height - NOTES_GAP)
        notes = Rect(frame.left, title.top + NOTES_GAP, frame.right, title.top + NOTES_GAP + notes_height)
        if lines:
            needed = notes_required_height(notes.width, lines, heading, metrics, notes_base_size)
            if needed > notes.height + 0.05:
                warnings.append("说明栏高度 %.1f mm 小于所需 %.1f mm，末尾内容被裁切" % (notes.height, needed))
    content = Rect(frame.left + 4.0, frame.bottom + band_height + 4.0,
                   frame.right - 4.0, frame.top - 4.0)
    if content.height < 20.0:
        warnings.append("内容区高度不足 %.1f mm：说明栏或标题栏占比过大" % content.height)
    return {
        "paper": str(paper).upper(),
        "orientation": "portrait" if str(orientation).lower() == "portrait" else "landscape",
        "template": template,
        "width": width,
        "height": height,
        "margins": margins,
        "binding": abs(margins["left"] - 25.0) < 1e-6,
        "outer": outer,
        "frame": frame,
        "title": title,
        "notes": notes,
        "content": content,
        "bandHeight": band_height,
        "notesAbove": not use_side,
        "zoneColumns": zone_count(frame.width),
        "zoneRows": zone_count(frame.height),
        "warnings": warnings,
    }


def zone_layout(sheet, metrics=None, zone_size=2.4):
    """
    图框分区刻线与分区号（上下数字、左右字母），全部落在图框与图纸边框之间

    返回 lines（x1,y1,x2,y2）与 texts；分区号不进入内容区，不与视图/标题栏相交
    """
    metrics = metrics or default_metrics()
    frame = sheet["frame"]
    outer = sheet.get("outer") or Rect(OUTER_MARGIN, OUTER_MARGIN,
                                      sheet["width"] - OUTER_MARGIN, sheet["height"] - OUTER_MARGIN)
    columns = int(sheet.get("zoneColumns") or zone_count(frame.width))
    rows = int(sheet.get("zoneRows") or zone_count(frame.height))
    columns = max(2, columns)
    rows = max(2, rows)
    lines = []
    texts = []
    size = max(MIN_LABEL_MM, clamp_size(finite(zone_size, 2.4)))
    metric = metrics.measure("8", size, False)
    letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
    top_band = max(1.0, outer.top - frame.top)
    bottom_band = max(1.0, frame.bottom - outer.bottom)
    left_band = max(1.0, frame.left - outer.left)
    right_band = max(1.0, outer.right - frame.right)
    tick_top = max(1.0, min(4.0, top_band - 0.5))
    tick_bottom = max(1.0, min(4.0, bottom_band - 0.5))
    tick_left = max(1.0, min(4.0, left_band - 0.5))
    tick_right = max(1.0, min(4.0, right_band - 0.5))
    for index in range(1, columns):
        x = frame.left + frame.width * index / float(columns)
        lines.append((x, frame.top, x, frame.top + tick_top))
        lines.append((x, frame.bottom - tick_bottom, x, frame.bottom))
    for index in range(1, rows):
        y = frame.bottom + frame.height * index / float(rows)
        lines.append((frame.left - tick_left, y, frame.left, y))
        lines.append((frame.right, y, frame.right + tick_right, y))
    for index in range(columns):
        cx = frame.left + frame.width * (index + 0.5) / float(columns)
        label = str(index + 1)
        baseline_top = (frame.top + outer.top) / 2.0 - (metric["ascent"] - metric["descent"]) / 2.0
        baseline_bottom = (frame.bottom + outer.bottom) / 2.0 - (metric["ascent"] - metric["descent"]) / 2.0
        texts.append({"x": round(cx, 3), "y": round(baseline_top, 3), "text": label,
                      "size": size, "anchor": "middle", "prefer_ascii": True})
        texts.append({"x": round(cx, 3), "y": round(baseline_bottom, 3), "text": label,
                      "size": size, "anchor": "middle", "prefer_ascii": True})
    for index in range(rows):
        cy = frame.top - frame.height * (index + 0.5) / float(rows)
        label = letters[index] if index < len(letters) else str(index + 1)
        baseline = cy - (metric["ascent"] - metric["descent"]) / 2.0
        texts.append({"x": round((frame.left + outer.left) / 2.0, 3), "y": round(baseline, 3),
                      "text": label, "size": size, "anchor": "middle", "prefer_ascii": True})
        texts.append({"x": round((frame.right + outer.right) / 2.0, 3), "y": round(baseline, 3),
                      "text": label, "size": size, "anchor": "middle", "prefer_ascii": True})
    mid_x = (frame.left + frame.right) / 2.0
    mid_y = (frame.bottom + frame.top) / 2.0
    mark = 3.0
    lines.extend([
        (mid_x, frame.top, mid_x, frame.top + min(mark, top_band)),
        (mid_x, frame.bottom - min(mark, bottom_band), mid_x, frame.bottom),
        (frame.left - min(mark, left_band), mid_y, frame.left, mid_y),
        (frame.right, mid_y, frame.right + min(mark, right_band), mid_y),
    ])
    return {
        "lines": [tuple(round(value, 3) for value in line) for line in lines],
        "texts": texts,
        "columns": columns,
        "rows": rows,
    }


def title_layout_for(sheet, meta, metrics=None, **options):
    """
    按模板标题栏区域计算标题栏布局
    """
    block = sheet["title"]
    return title_block_layout(block.left, block.bottom, block.width, block.height, meta,
                              metrics=metrics, **options)


def notes_layout_for(sheet, notes_lines, metrics=None, heading=NOTES_HEADING,
                     base_size=2.4, **options):
    """
    按模板说明栏区域计算注释框布局
    """
    box = sheet["notes"]
    return notes_box_layout(box.left, box.top, box.width, box.height, heading, notes_lines,
                            metrics=metrics, base_size=base_size, **options)


def stack_blocks(area, heights, gap=4.0, align="top"):
    """
    在区域内竖向堆叠若干块（表格/说明框），返回每块的 top 坐标与溢出量

    heights 为单位 mm；总高超出区域时只保证已放块不重叠，并返回 overflow
    """
    gap = max(0.0, finite(gap, 4.0))
    cursor = area.top if align == "top" else area.bottom
    placements = []
    overflow = 0.0
    for height in heights:
        value = max(0.0, finite(height, 0.0))
        if align == "top":
            top = cursor
            bottom = top - value
            if bottom < area.bottom - 1e-6:
                overflow += area.bottom - bottom
                bottom = area.bottom
            placements.append({"top": top, "bottom": bottom, "height": value, "clipped": bottom - top + value > 1e-6})
            cursor = top - value - gap
        else:
            bottom = cursor
            top = bottom + value
            if top > area.top + 1e-6:
                overflow += top - area.top
                top = area.top
            placements.append({"top": top, "bottom": bottom, "height": value, "clipped": top - bottom - value > 1e-6})
            cursor = bottom + value + gap
    return {"placements": placements, "overflow": overflow}


def layout_view_grid(views, area, ratio, gap_x=8.0, gap_y=8.0, label_height=0.0, metrics=None):
    """
    给定比例，把带 (col,row) 的视图排进网格并返回绝对坐标（y 向上）

    每个视图 w/h 为模型尺寸，乘统一比例；单元额外留边距与标签带，
    视图按行列对齐、不拉伸不变形；放不下时返回 fits=False 与所需尺寸
    """
    ratio = max(1e-6, finite(ratio, 1.0))
    cells = {}
    col_widths = {}
    row_heights = {}
    for view in views or []:
        col = int(view.get("col", 0))
        row = int(view.get("row", 0))
        width = max(0.01, finite(view.get("w"), 0.01)) * ratio
        height = max(0.01, finite(view.get("h"), 0.01)) * ratio
        margin = view.get("margin") or {}
        left = max(0.0, finite(margin.get("left"), 0.0))
        right = max(0.0, finite(margin.get("right"), 0.0))
        top = max(0.0, finite(margin.get("top"), 0.0))
        bottom = max(0.0, finite(margin.get("bottom"), 0.0))
        label = max(0.0, finite(view.get("labelHeight"), label_height))
        cell_width = width + left + right
        cell_height = height + top + bottom + label
        cells.setdefault((col, row), []).append({
            "view": view, "width": width, "height": height,
            "left": left, "right": right, "top": top, "bottom": bottom,
            "label": label, "cellWidth": cell_width, "cellHeight": cell_height,
        })
        col_widths[col] = max(col_widths.get(col, 0.0), cell_width)
        row_heights[row] = max(row_heights.get(row, 0.0), cell_height)
    if not col_widths:
        return {"fits": True, "width": 0.0, "height": 0.0, "placements": [], "ratio": ratio}
    cols = sorted(col_widths)
    rows = sorted(row_heights)
    total_width = sum(col_widths[col] for col in cols) + gap_x * max(0, len(cols) - 1)
    total_height = sum(row_heights[row] for row in rows) + gap_y * max(0, len(rows) - 1)
    col_x = {}
    cursor = area.left + max(0.0, (area.width - total_width) / 2.0)
    for col in cols:
        col_x[col] = cursor
        cursor += col_widths[col] + gap_x
    row_top = {}
    cursor = area.top - max(0.0, (area.height - total_height) / 2.0)
    for row in rows:
        row_top[row] = cursor
        cursor -= row_heights[row] + gap_y
    placements = []
    for (col, row), items in sorted(cells.items()):
        row_height = row_heights[row]
        cell_top = row_top[row]
        for item in items:
            label = item["label"]
            inner_height = row_height - label
            geometry_top = cell_top - label - item["top"] - (inner_height - item["top"] - item["bottom"] - item["height"]) / 2.0
            cell_left = col_x[col]
            cell_width = col_widths[col]
            geometry_left = cell_left + item["left"] + (cell_width - item["left"] - item["right"] - item["width"]) / 2.0
            placements.append({
                "id": item["view"].get("id"),
                "x": geometry_left,
                "y": geometry_top - item["height"],
                "w": item["width"],
                "h": item["height"],
                "cellX": cell_left,
                "cellY": cell_top - row_height,
                "cellW": cell_width,
                "cellH": row_height,
                "labelTop": cell_top,
                "labelX": cell_left + cell_width / 2.0,
                "labelHeight": label,
                "col": col,
                "row": row,
            })
    fits = total_width <= area.width + 1e-6 and total_height <= area.height + 1e-6
    return {
        "fits": fits,
        "width": total_width,
        "height": total_height,
        "placements": placements,
        "ratio": ratio,
        "areaWidth": area.width,
        "areaHeight": area.height,
    }


def fit_view_grid(views, area, preferred=None, ratios=None, max_ratio=4.0, gaps=(8.0, 8.0),
                  label_height=0.0, metrics=None):
    """
    选标准比例并排布视图：优先不超过 preferred 的较大标准比例，放不下换大图幅或降档

    不返回自动拉伸后的任意比例；极端情况下才由调用方决定缩小或分页
    """
    ratios = list(ratios or STANDARD_RATIOS)
    preferred = finite(preferred, max(ratios))
    candidates = sorted({value for value in ratios if value <= preferred + 1e-9}, reverse=True)
    chosen = None
    for ratio in candidates:
        result = layout_view_grid(views, area, ratio, gaps[0], gaps[1], label_height, metrics)
        if result["fits"]:
            chosen = result
            break
    if chosen is None:
        if not candidates:
            candidates = [min(ratios)]
        chosen = layout_view_grid(views, area, candidates[-1], gaps[0], gaps[1], label_height, metrics)
        chosen["fits"] = False
    return chosen


def sheet_commands(sheet, meta=None, notes_lines=None, heading=NOTES_HEADING, metrics=None,
                   notes_base_size=2.4, title_options=None, include_notes=True):
    """
    组合图框分区、标题栏与说明栏的完整布局结果（线 + 文本），供各插件直接发射
    """
    metrics = metrics or default_metrics()
    frame = sheet["frame"]
    outer = sheet.get("outer") or Rect(OUTER_MARGIN, OUTER_MARGIN,
                                      sheet["width"] - OUTER_MARGIN, sheet["height"] - OUTER_MARGIN)
    lines = []
    texts = []
    warnings = list(sheet.get("warnings") or [])
    lines.extend([(outer.left, outer.bottom, outer.right, outer.bottom),
                  (outer.right, outer.bottom, outer.right, outer.top),
                  (outer.right, outer.top, outer.left, outer.top),
                  (outer.left, outer.top, outer.left, outer.bottom)])
    lines.extend([(frame.left, frame.bottom, frame.right, frame.bottom),
                  (frame.right, frame.bottom, frame.right, frame.top),
                  (frame.right, frame.top, frame.left, frame.top),
                  (frame.left, frame.top, frame.left, frame.bottom)])
    zones = zone_layout(sheet, metrics)
    lines.extend(zones["lines"])
    texts.extend(zones["texts"])
    if meta is not None:
        title = title_layout_for(sheet, meta, metrics, **(title_options or {}))
        lines.extend(title["lines"])
        texts.extend(title["texts"])
        warnings.extend(title.get("warnings") or [])
    if include_notes and notes_lines is not None and sheet.get("notes") is not None:
        notes = notes_layout_for(sheet, notes_lines, metrics, heading, notes_base_size)
        lines.extend(notes["lines"])
        texts.extend(notes["texts"])
        warnings.extend(notes.get("warnings") or [])
    for text in texts:
        text.setdefault("anchor", "start")
        text.setdefault("size", 2.4)
    return {"lines": [tuple(round(value, 3) for value in line) for line in lines],
            "texts": texts, "warnings": warnings}

