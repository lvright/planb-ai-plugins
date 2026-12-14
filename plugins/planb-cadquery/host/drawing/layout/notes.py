"""
注释框容器：标题 + 按宽度换行的正文，超出框高时裁切并写告警

正文按字宽换行、按行高排布；字号低于下限时抬到下限，绝不缩到 1.5 mm 之类不可读尺寸
"""

from .containers import Rect
from .metrics import MIN_LABEL_MM, clamp_size, default_metrics, finite


def notes_box_layout(x, y_top, width, height, heading, notes, metrics=None, base_size=2.4,
                     min_font_size=MIN_LABEL_MM, heading_size=3.1, padding=2.0,
                     gap=1.2):
    """
    计算注释框布局：矩形 + 标题 + 换行正文
    """
    metrics = metrics or default_metrics()
    width = max(4.0, finite(width, 40.0))
    height = max(3.0, finite(height, 20.0))
    padding = max(0.6, finite(padding, 2.0))
    body_size = clamp_size(finite(base_size, 2.4))
    font_adjusted = body_size < min_font_size - 1e-6
    if font_adjusted:
        body_size = clamp_size(min_font_size)
    heading = str(heading or "")
    lines = [
        (x, y_top - height, x + width, y_top - height),
        (x + width, y_top - height, x + width, y_top),
        (x + width, y_top, x, y_top),
        (x, y_top, x, y_top - height),
    ]
    texts = []
    warnings = []
    clipped = 0
    inner = Rect(x, y_top - height, x + width, y_top).inset(padding, padding)
    cursor_top = inner.top
    if heading:
        heading_size = clamp_size(finite(heading_size, 3.1))
        heading_metric = metrics.measure(heading, heading_size, True)
        heading_text, heading_clipped = metrics.clip(heading, inner.width, heading_size, True)
        if heading_clipped:
            clipped += 1
            warnings.append("注释框标题「%s」过长，已裁切" % heading)
        heading_baseline = cursor_top - heading_metric["ascent"]
        texts.append({"x": round(inner.left, 3), "y": round(heading_baseline, 3),
                      "text": heading_text, "size": round(heading_size, 2),
                      "anchor": "start", "bold": True, "role": "heading"})
        cursor_top = heading_baseline - heading_metric["descent"] - gap
    body_metric = metrics.measure("样本", body_size, False)
    line_height = body_metric["lineHeight"]
    ascent = body_metric["ascent"]
    descent = body_metric["descent"]
    body_width = max(2.0, inner.width)
    entries = []
    for note in notes or []:
        for line in metrics.wrap(note, body_width, body_size, False):
            entries.append(line)
    baseline = cursor_top - ascent
    drawn = 0
    for line in entries:
        if baseline - descent < inner.bottom - 1e-6:
            break
        texts.append({"x": round(inner.left, 3), "y": round(baseline, 3), "text": line,
                      "size": round(body_size, 2), "anchor": "start", "bold": False,
                      "role": "body"})
        baseline -= line_height
        drawn += 1
    if drawn < len(entries):
        clipped += len(entries) - drawn
        warnings.append("注释框「%s」内容超出框高：已绘制 %d / %d 行，其余 %d 行未绘制（需缩短或加大框高）"
                        % (heading or "注释", drawn, len(entries), len(entries) - drawn))
    return {
        "x": x,
        "y_top": y_top,
        "width": width,
        "height": height,
        "rect": Rect(x, y_top - height, x + width, y_top),
        "lines": [tuple(round(value, 3) for value in line) for line in lines],
        "texts": texts,
        "warnings": warnings,
        "clipped": clipped,
        "bodySize": round(body_size, 2),
        "fontAdjusted": font_adjusted,
        "linesDrawn": drawn,
        "linesTotal": len(entries),
    }
