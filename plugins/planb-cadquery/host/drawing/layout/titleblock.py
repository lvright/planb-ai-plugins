"""
GB 标题栏容器：4 行格网，上排名称/图号，下面署名、材料/比例、单位信息

标签按 ascent 贴单元格上沿内侧，值按 descent 贴下沿；值放不下时先缩字号到下限，再裁切并告警
"""

from .containers import Rect
from .metrics import MIN_BODY_MM, MIN_LABEL_MM, clamp_size, default_metrics, finite
from .textbox import TextBox

ROW_CELLS = [
    [
        {"fraction": 0.56, "label": "单位名称 / COMPANY", "value": "company", "size": 3.2},
        {"fraction": 0.24, "label": "阶段标记 / STAGE", "value": "stage", "size": 3.0},
        {"fraction": 0.20, "label": "版本 / VERSION", "value": "version", "size": 3.0},
    ],
    [
        {"fraction": 0.24, "label": "材料 / MATERIAL", "value": "material", "size": 2.9},
        {"fraction": 0.13, "label": "质量 / WEIGHT", "value": "weight", "size": 2.9},
        {"fraction": 0.22, "label": "硬度 / HARDNESS", "value": "hardness", "size": 2.6},
        {"fraction": 0.14, "label": "比例 / SCALE", "value": "scale", "size": 3.2},
        {"fraction": 0.13, "label": "修订 / REV", "value": "revision", "size": 2.9},
        {"fraction": 0.07, "label": "共张", "value": "sheetTotal", "size": 2.6},
        {"fraction": 0.07, "label": "第张", "value": "sheetIndex", "size": 2.6},
    ],
    [
        {"fraction": 0.14, "label": "设计 / DESIGN", "value": "designer"},
        {"fraction": 0.14, "label": "审核 / CHECK", "value": "checker"},
        {"fraction": 0.14, "label": "工艺 / PROCESS", "value": "process"},
        {"fraction": 0.14, "label": "标准化 / STD", "value": "standardizer"},
        {"fraction": 0.14, "label": "批准 / APPROVE", "value": "approver"},
        {"fraction": 0.30, "label": "日期 / DATE", "value": "date"},
    ],
]

TOP_CELLS = [
    {"fraction": 0.56, "label": "名称 / TITLE", "value": "title", "size": 5.0, "bold": True},
    {"fraction": 0.44, "label": "图样代号 / DWG NO", "value": "drawingNo", "size": 4.0},
]


def title_block_layout(x, y, width, height, meta, metrics=None, label_size=2.1,
                       min_value_size=MIN_BODY_MM, cell_pad_x=1.4, cell_pad_y=0.8):
    """
    计算 GB 标题栏布局：给定左下角与宽高，返回线、文本、单元格与警告
    """
    metrics = metrics or default_metrics()
    meta = dict(meta or {})
    height = max(4.0, finite(height, 56.0))
    width = max(20.0, finite(width, 180.0))
    row_height = height / 4.0
    label_size = clamp_size(max(label_size, min_value_size))
    lines = []
    texts = []
    cells = []
    warnings = []
    clipped = 0

    def cell_lines(cursor_x, top, cell_width, row_h):
        lines.append((cursor_x, top, cursor_x, top + row_h))

    def cell_at(index, top, fraction_width, item, row_h):
        nonlocal clipped
        cell_rect = Rect.from_xy(fraction_width[0], top, fraction_width[1], row_h)
        value = meta.get(item["value"])
        value = "" if value is None else str(value)
        value_size = finite(item.get("size"), 2.9)
        boxes, cell_clipped = title_cell(
            metrics, cell_rect, str(item.get("label") or ""), value, value_size,
            bool(item.get("bold")), label_size, min_value_size, cell_pad_x, cell_pad_y,
            warnings, "%s 单元格" % str(item.get("label") or ("第 %d 格" % (index + 1))))
        texts.extend([box.as_text() for box in boxes])
        clipped += cell_clipped
        cells.append({"rect": cell_rect, "label": str(item.get("label") or ""),
                      "value": value, "boxes": boxes})

    row_specs = [
        (3, TOP_CELLS),
        (2, ROW_CELLS[2]),
        (1, ROW_CELLS[1]),
        (0, ROW_CELLS[0]),
    ]
    for row_index, items in row_specs:
        top = y + row_height * row_index
        cursor_x = x
        for item in items:
            cell_width = width * finite(item.get("fraction"), 0.1)
            cell_at(row_index, top, (cursor_x, cell_width), item, row_height)
            if cursor_x > x + 0.01:
                lines.append((cursor_x, top, cursor_x, top + row_height))
            cursor_x += cell_width

    lines.extend(outer_lines(x, y, width, height))
    for index in range(1, 4):
        line_y = y + row_height * index
        lines.append((x, line_y, x + width, line_y))

    return {
        "x": x,
        "y": y,
        "width": width,
        "height": height,
        "rect": Rect.from_xy(x, y, width, height),
        "rowHeight": row_height,
        "lines": [tuple(round(value, 3) for value in line) for line in lines],
        "texts": texts,
        "cells": cells,
        "warnings": warnings,
        "clipped": clipped,
    }


def title_cell(metrics, rect, label, value, value_size, bold, label_size, min_value_size,
                pad_x, pad_y, warnings, label_text):
    """
    单个标题栏单元格：标签贴顶、值贴底，超宽时缩字号再裁切
    """
    inner = rect.inset(pad_x, pad_y)
    entries = []
    clipped = 0
    if inner.width <= 0.5 or inner.height <= 0.5:
        warnings.append(label_text + " 过小，内容未绘制")
        return entries, 1
    label_metric = metrics.measure(label, label_size, False)
    label_text_value, label_clipped = metrics.clip(label, inner.width, label_size, False)
    label_baseline = inner.top - label_metric["ascent"]
    entries.append({"x": round(inner.left, 3), "y": round(label_baseline, 3),
                    "text": label_text_value, "size": round(label_size, 2),
                    "anchor": "start", "bold": False})
    if label_clipped:
        clipped += 1
        warnings.append(label_text + " 标签过长，已裁切")
    if not value:
        return as_boxes(metrics, entries), clipped
    available_height = inner.height - (label_metric["lineHeight"] + 0.4)
    size = clamp_size(max(min_value_size, min(finite(value_size, 2.9), 7.0)))
    metric = metrics.measure(value, size, bold)
    line_box = metric["ascent"] + metric["descent"]
    if available_height > 0 and line_box > available_height:
        size = clamp_size(max(min_value_size, available_height / max(1e-6, (metric["ascent"] + metric["descent"]) / size)))
        metric = metrics.measure(value, size, bold)
        line_box = metric["ascent"] + metric["descent"]
    if available_height <= 0 or line_box > available_height + 0.05:
        warnings.append(label_text + " 值高度不足，未绘制（需加大标题栏行高）")
        return as_boxes(metrics, entries), clipped + 1
    fitted = metrics.fit_size(value, inner.width, size, min_value_size)
    text_value, was_clipped = metrics.clip(value, inner.width, fitted, bold)
    if was_clipped:
        clipped += 1
        warnings.append(label_text + " 值过长，已按 %.2f mm 字号裁切" % fitted)
    baseline = inner.bottom + metric["descent"] if fitted == size else inner.bottom + metrics.measure(
        value, fitted, bold)["descent"]
    entries.append({"x": round(inner.left, 3), "y": round(baseline, 3), "text": text_value,
                    "size": round(fitted, 2), "anchor": "start", "bold": bool(bold)})
    return as_boxes(metrics, entries), clipped


def as_boxes(metrics, entries):
    return [TextBox(item["text"], item["x"], item["y"], item["size"], item["anchor"],
                    item["bold"], metrics=metrics) for item in entries]


def outer_lines(x, y, width, height):
    return [
        (x, y, x + width, y),
        (x + width, y, x + width, y + height),
        (x + width, y + height, x, y + height),
        (x, y + height, x, y),
    ]
