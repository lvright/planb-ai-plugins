"""
文本度量与文本框：真实字体优先，缺失时退回保守估算

所有出图器共用这一份度量，禁止再各自用字符数猜测宽度
"""

import os
import sys

DRAWING_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if DRAWING_DIR not in sys.path:
    sys.path.insert(0, DRAWING_DIR)

from layout_metrics import metrics_for, text_box  # noqa: F401  text_box 供审计复用


MIN_BODY_MM = 2.0
MIN_LABEL_MM = 1.8
LINE_SPACING = 1.6
MAX_FONT_MM = 12.0


class TextMetrics:
    """
    图纸文本度量：宽度、ascent、descent、行高，全部以字号为倍数换算

    line_height 取字体行高乘以 LINE_SPACING，用于多行文本排版；
    bbox 只在 textbox 模块里按 y 向上坐标计算
    """

    def __init__(self, font_path=None):
        self.font_path = font_path
        self.engine = metrics_for(font_path)
        self.ascent = self.engine.ascent
        self.descent = self.engine.descent
        self.estimated = not self.engine.loaded

    def measure(self, text, size, bold=False):
        size = clamp_size(size)
        metric = self.engine.measure(text, size, bold)
        metric["lineHeight"] = (self.ascent + self.descent) * size * LINE_SPACING
        metric["estimated"] = self.estimated
        return metric

    def width(self, text, size, bold=False):
        return self.measure(text, size, bold)["width"]

    def line_height(self, size):
        return (self.ascent + self.descent) * clamp_size(size) * LINE_SPACING

    def wrap(self, text, max_width, size, bold=False, max_lines=None):
        """
        按文本框宽度逐字换行；CJK 逐字断行，ASCII 词内不强制空格
        """
        source = str(text if text is not None else "")
        if max_width <= 0 or not source:
            return [""] if source == "" else [source]
        lines = []
        current = ""
        current_width = 0.0
        for char in source:
            if char == "\n":
                lines.append(current)
                current = ""
                current_width = 0.0
                continue
            char_width = self.measure(char, size, bold)["width"]
            if current and current_width + char_width > max_width:
                lines.append(current)
                current = ""
                current_width = 0.0
            current += char
            current_width += char_width
        if current or not lines:
            lines.append(current)
        if max_lines is not None and max_lines > 0 and len(lines) > max_lines:
            lines = lines[:max_lines]
        return lines

    def fit_size(self, text, max_width, base_size, min_size=MIN_LABEL_MM):
        """
        宽度不够时逐级缩小字号，但不低于下限；返回字号，是否裁切由 clip 判断
        """
        size = clamp_size(base_size)
        if max_width <= 0:
            return max(min_size, min(size, MAX_FONT_MM))
        width = self.width(text, size)
        if width <= max_width:
            return size
        fitted = size * max_width / width
        return clamp_size(max(fitted, min_size))

    def clip(self, text, max_width, size, bold=False):
        """
        单行裁切：超宽时按字符截断并加省略号，返回 (文本, 是否截断)
        """
        source = str(text if text is not None else "")
        if max_width <= 0:
            return "", bool(source)
        if self.width(source, size, bold) <= max_width:
            return source, False
        ellipsis = "…"
        if self.width(ellipsis, size, bold) > max_width:
            return "", bool(source)
        result = ""
        for char in source:
            trial = result + char
            if self.width(trial + ellipsis, size, bold) > max_width:
                break
            result = trial
        return (result + ellipsis if result else ""), True


METRICS_CACHE = {}


def default_metrics(font_path=None):
    key = font_path or ""
    if key not in METRICS_CACHE:
        METRICS_CACHE[key] = TextMetrics(font_path)
    return METRICS_CACHE[key]


def clamp_size(value):
    try:
        size = float(value)
    except (TypeError, ValueError):
        size = MIN_BODY_MM
    if not (size == size) or size <= 0:
        size = MIN_BODY_MM
    return max(1.0, min(MAX_FONT_MM, size))


def finite(value, fallback=0.0):
    try:
        number = float(value)
    except (TypeError, ValueError):
        return fallback
    return number if number == number and abs(number) != float("inf") else fallback
