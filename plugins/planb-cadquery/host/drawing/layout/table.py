"""
表格容器：列宽给定、行高给定，单元格文本按度量换行或裁切

输出与渲染无关的布局结果（线 + 文本 + 警告），由各出图器序列化为 SVG/DXF
所有单元格文本保证落在单元格内；放不下时裁切并写明确告警，不静默溢出
"""

import math

from .containers import Rect
from .metrics import MAX_FONT_MM, MIN_LABEL_MM, clamp_size, default_metrics, finite
from .textbox import TextBox


def table_layout(x, y_top, columns, rows, row_height=5.0, header_height=6.0, heading="",
                 font_size=2.3, min_font_size=MIN_LABEL_MM, max_height=None,
                 metrics=None, cell_pad_x=1.2, cell_pad_y=0.7, heading_size=None):
    """
    计算一张带表头的表格布局

    max_height 给定时，超出高度的行不绘制并写告警（分页或改用 CSV 由调用方决定）
    """
    metrics = metrics or default_metrics()
    columns = [dict(column or {}) for column in columns or []]
    widths = [max(2.0, finite(column.get("width"), 20.0)) for column in columns]
    total_width = sum(widths)
    row_values = [list(row or []) for row in rows or []]
    chart = []
    warnings = []

    row_height = max(2.0, finite(row_height, 5.0))
    header_height = max(2.0, finite(header_height, 6.0))
    heading_height = header_height if str(heading or "") else 0.0
    body_available = None if max_height is None else max(0.0, finite(max_height) - heading_height - header_height)
    rows_total = len(row_values)
    if body_available is None:
        rows_drawn = rows_total
    else:
        rows_drawn = int(min(rows_total, math.floor(body_available / row_height + 1e-6)))
        if rows_drawn < rows_total:
            warnings.append("表格「%s」超出可用高度：绘制 %d / %d 行，其余 %d 行未绘制，需续页或改用 CSV"
                            % (str(heading or "明细"), rows_drawn, rows_total, rows_total - rows_drawn))
    body_height = header_height + rows_drawn * row_height
    height = heading_height + body_height
    body_top = y_top - heading_height
    body_bottom = body_top - body_height
    lines = []
    texts = []
    cells = []
    clipped = 0

    if heading_height > 0:
        lines.extend(rect_lines(x, y_top - heading_height, total_width, heading_height))
        heading_rect = Rect.from_top(x, y_top, total_width, heading_height)
        heading_texts, heading_clipped = cell_texts(
            metrics, heading_rect, str(heading), clamp_size(finite(heading_size, font_size + 0.5)),
            True, "start", min_font_size, cell_pad_x, cell_pad_y,
            warnings, "表头「%s」" % str(heading))
        texts.extend(heading_texts)
        clipped += heading_clipped
        cells.append({"kind": "heading", "rect": heading_rect, "text": str(heading),
                      "boxes": [to_box(metrics, item) for item in heading_texts]})

    lines.extend(rect_lines(x, body_bottom, total_width, body_height))
    header_top = body_top
    header_bottom = body_top - header_height
    lines.append((x, header_bottom, x + total_width, header_bottom))
    column_edges = [x]
    cursor = x
    for width in widths:
        cursor += width
        column_edges.append(cursor)
    for edge in column_edges[1:-1]:
        lines.append((edge, body_top, edge, body_bottom))

    header_boxes = []
    for index, column in enumerate(columns):
        cell_rect = Rect(column_edges[index], header_bottom, column_edges[index + 1], header_top)
        title = str(column.get("title") or "")
        anchor = anchor_of(column)
        boxes, was_clipped = cell_texts(
            metrics, cell_rect, title, clamp_size(finite(font_size, 2.3)), True, anchor,
            min_font_size, cell_pad_x, cell_pad_y, warnings,
            "表头「%s」" % (title or ("第 %d 列" % (index + 1))))
        texts.extend(boxes)
        clipped += was_clipped
        header_boxes.extend(boxes)
        cells.append({"kind": "header", "rect": cell_rect, "text": title,
                      "boxes": [to_box(metrics, item) for item in boxes]})

    for row_index in range(rows_drawn):
        row_top = header_bottom - row_index * row_height
        if row_index > 0:
            lines.append((x, row_top, x + total_width, row_top))
        values = row_values[row_index]
        for column_index, column in enumerate(columns):
            cell_rect = Rect(column_edges[column_index], row_top - row_height,
                             column_edges[column_index + 1], row_top)
            value = values[column_index] if column_index < len(values) else ""
            if value in (None, ""):
                continue
            anchor = anchor_of(column)
            boxes, was_clipped = cell_texts(
                metrics, cell_rect, str(value), clamp_size(finite(font_size, 2.3)), False, anchor,
                min_font_size, cell_pad_x, cell_pad_y, warnings,
                "表格「%s」第 %d 行第 %d 列" % (str(heading or "明细"), row_index + 1, column_index + 1))
            texts.extend(boxes)
            clipped += was_clipped
            cells.append({"kind": "body", "row": row_index, "column": column_index,
                          "rect": cell_rect, "text": str(value),
                          "boxes": [to_box(metrics, item) for item in boxes]})

    if font_size < min_font_size - 1e-6:
        warnings.append("表格「%s」请求字号 %.2f mm 低于下限 %.2f mm，已按 %.2f mm 排版"
                        % (str(heading or "明细"), finite(font_size, 0), min_font_size, min_font_size))

    return {
        "x": x,
        "y_top": y_top,
        "width": total_width,
        "height": height,
        "rect": Rect.from_top(x, y_top, total_width, height),
        "headingHeight": heading_height,
        "headerHeight": header_height,
        "rowHeight": row_height,
        "rows": rows_drawn,
        "rowsTotal": rows_total,
        "lines": [tuple(round(value, 3) for value in line) for line in lines],
        "texts": texts,
        "cells": cells,
        "warnings": warnings,
        "clipped": clipped,
    }


def cell_texts(metrics, rect, text, size, bold, anchor, min_font_size, pad_x, pad_y,
                warnings, label):
    """
    单元格文本：换行、居中、超出时裁切并写告警，返回文本条目与裁切计数
    """
    inner = rect.inset(pad_x, pad_y)
    if inner.width <= 0.5 or inner.height <= 0.5:
        warnings.append(label + " 单元格过小，文本未绘制")
        return [], 1
    size = clamp_size(max(size, min_font_size))
    metric = metrics.measure(text, size, bold)
    line_box = metric["ascent"] + metric["descent"]
    max_size_by_height = inner.height / max(1e-6, (metric["ascent"] + metric["descent"]) / size)
    chosen = size
    if line_box > inner.height:
        chosen = clamp_size(max(min_font_size, max_size_by_height))
        metric = metrics.measure(text, chosen, bold)
        line_box = metric["ascent"] + metric["descent"]
        if line_box > inner.height + 0.05:
            warnings.append(label + " 单元格高度不足，文本未绘制（需加大行高或缩为注记）")
            return [], 1
    fitted = metrics.fit_size(text, inner.width, chosen, min_font_size)
    metric = metrics.measure(text, fitted, bold)
    lines = metrics.wrap(text, inner.width, fitted, bold)
    line_height = metric["lineHeight"]
    ascent = metric["ascent"]
    descent = metric["descent"]
    line_box = ascent + descent

    def max_lines_by_height(height):
        if height < line_box - 1e-6:
            return 1
        return 1 + int(math.floor((height - line_box) / max(1e-6, line_height) + 1e-6))

    max_lines = max_lines_by_height(inner.height)
    was_clipped = 0
    if len(lines) > max_lines:
        lines = lines[:max_lines]
        last_text, last_clipped = metrics.clip(lines[-1], inner.width, fitted, bold)
        lines[-1] = last_text if last_clipped else lines[-1] + "…"
        was_clipped = 1
        warnings.append(label + " 文本过长，已按 %d 行裁切（建议缩短内容或加大单元格）" % max_lines)
    total_height = (len(lines) - 1) * line_height + line_box
    block_top = inner.top - (inner.height - total_height) / 2.0
    entries = []
    for index, line in enumerate(lines):
        baseline = block_top - ascent - index * line_height
        if anchor == "middle":
            text_x = inner.center_x
        elif anchor == "end":
            text_x = inner.right
        else:
            text_x = inner.left
        entries.append({"x": round(text_x, 3), "y": round(baseline, 3), "text": line,
                        "size": round(fitted, 2), "anchor": anchor, "bold": bool(bold)})
    return entries, was_clipped


def to_box(metrics, item):
    return TextBox(item["text"], item["x"], item["y"], item["size"], item["anchor"], item["bold"],
                   metrics=metrics)


def anchor_of(column):
    align = str(column.get("align") or "start")
    if align == "middle":
        return "middle"
    if align == "end":
        return "end"
    return "start"


def rect_lines(x, y_bottom, width, height):
    return [
        (x, y_bottom, x + width, y_bottom),
        (x + width, y_bottom, x + width, y_bottom + height),
        (x + width, y_bottom + height, x, y_bottom + height),
        (x, y_bottom + height, x, y_bottom),
    ]
