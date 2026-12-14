"""
文本框：以基线为基准测量多行文本的包围盒，供容器与验收共用

坐标与出图器一致：x 向右、y 向上，baseline 是文字基线；bbox 包含 ascent 与 descent
"""

import math

from .metrics import default_metrics, finite


class TextBox:
    """
    单个文本的度量结果：位置 + 字体参数 + 包围盒

    anchor 只影响水平方向（start / middle / end），垂直方向始终以基线为基准
    """

    def __init__(self, text, x, baseline, size, anchor="start", bold=False, rotate=0.0,
                 metrics=None):
        self.text = str(text if text is not None else "")
        self.x = finite(x)
        self.baseline = finite(baseline)
        self.size = max(1.0, finite(size, 2.0))
        self.anchor = anchor if anchor in ("start", "middle", "end") else "start"
        self.bold = bool(bold)
        self.rotate = finite(rotate)
        self.metrics = metrics or default_metrics()
        metric = self.metrics.measure(self.text, self.size, self.bold)
        self.width = metric["width"]
        self.ascent = metric["ascent"]
        self.descent = metric["descent"]
        self.line_height = metric["lineHeight"]

    def offset_x(self):
        if self.anchor == "middle":
            return self.x - self.width / 2.0
        if self.anchor == "end":
            return self.x - self.width
        return self.x

    def bbox(self):
        """
        返回 (x0, y0, x1, y1)，y0 是下缘、y1 是上缘
        """
        x0 = self.offset_x()
        x1 = x0 + self.width
        y0 = self.baseline - self.descent
        y1 = self.baseline + self.ascent
        if abs(self.rotate) < 0.001:
            return (x0, y0, x1, y1)
        radians = math.radians(self.rotate)
        cos_a = math.cos(radians)
        sin_a = math.sin(radians)
        points = ((x0, y0), (x0, y1), (x1, y0), (x1, y1))
        rotated = []
        for px, py in points:
            dx = px - self.x
            dy = py - self.baseline
            rotated.append((self.x + dx * cos_a - dy * sin_a, self.baseline + dx * sin_a + dy * cos_a))
        xs = [point[0] for point in rotated]
        ys = [point[1] for point in rotated]
        return (min(xs), min(ys), max(xs), max(ys))

    def inside(self, rect, tolerance=0.2):
        box = self.bbox()
        return (box[0] >= rect.left - tolerance and box[2] <= rect.right + tolerance
                and box[1] >= rect.bottom - tolerance and box[3] <= rect.top + tolerance)

    def intersects(self, rect, inset=0.0):
        box = self.bbox()
        left = rect.left + inset
        bottom = rect.bottom + inset
        right = rect.right - inset
        top = rect.top - inset
        if right <= left or top <= bottom:
            return False
        return not (box[2] <= left or box[0] >= right or box[3] <= bottom or box[1] >= top)

    def as_dict(self):
        return {
            "text": self.text,
            "x": self.x,
            "y": self.baseline,
            "size": self.size,
            "anchor": self.anchor,
            "bold": self.bold,
            "rotate": self.rotate,
            "bbox": [round(value, 3) for value in self.bbox()],
        }

    def as_text(self):
        return {"x": round(self.x, 3), "y": round(self.baseline, 3), "text": self.text,
                "size": round(self.size, 2), "anchor": self.anchor, "bold": bool(self.bold),
                "rotate": self.rotate}

    def to_path(self, layer):
        item = self.as_text()
        item["type"] = "text"
        item["layer"] = layer
        return item
