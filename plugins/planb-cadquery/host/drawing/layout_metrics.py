"""
图纸文本度量：优先读取真实字体，缺失时退回保守估算

所有出图器共用同一套文本框计算，避免各自用字符数猜测宽度
"""

import os
import unicodedata


FONT_CANDIDATES = (
    "/System/Library/Fonts/Supplemental/Arial Unicode.ttf",
    "/System/Library/Fonts/Hiragino Sans GB.ttc",
    "/System/Library/Fonts/PingFang.ttc",
    "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc",
    "/usr/share/fonts/truetype/noto/NotoSansCJK-Regular.ttc",
    "/usr/share/fonts/truetype/wqy/wqy-microhei.ttc",
    "C:/Windows/Fonts/msyh.ttc",
    "C:/Windows/Fonts/simsun.ttc",
)

FALLBACK_ASCII = 0.56
FALLBACK_CJK = 1.0
BOLD_FACTOR = 1.04
DEFAULT_ASCENT = 0.86
DEFAULT_DESCENT = 0.18


def is_wide_char(char):
    """
    CJK / 全角字符按 1em 估算，其余按拉丁字符处理
    """
    return unicodedata.east_asian_width(char) in ("W", "F", "A")


def fallback_advance(char):
    if char == " ":
        return 0.32
    if is_wide_char(char):
        return FALLBACK_CJK
    if char in "il.,:;!|`'":
        return 0.30
    if char in "fjrt()[]{}":
        return 0.42
    if char.isdigit():
        return 0.60
    if char.isupper():
        return 0.68
    return FALLBACK_ASCII


class FontMetrics:
    """
    单字体度量器：宽度按字形前进宽度累加，ascent/descent 取字体 OS/2 或 hhea

    没有 fontTools 或没有字体文件时使用保守估算；所有值以字号为 1 的倍数返回
    """

    def __init__(self, font_path=None):
        self.font_path = font_path or find_font()
        self.units_per_em = 1000.0
        self.ascent = DEFAULT_ASCENT
        self.descent = DEFAULT_DESCENT
        self.cmap = {}
        self.advances = {}
        self.loaded = False
        if self.font_path:
            self.load_font(self.font_path)

    def load_font(self, font_path):
        try:
            from fontTools.ttLib import TTFont
        except ImportError:
            return
        try:
            font = TTFont(font_path, fontNumber=0, lazy=True)
            self.units_per_em = float(font["head"].unitsPerEm or 1000)
            self.cmap = font.getBestCmap() or {}
            self.advances = font["hmtx"].metrics
            os2 = font.get("OS/2")
            hhea = font.get("hhea")
            ascent = None
            descent = None
            if os2 is not None:
                ascent = float(getattr(os2, "sTypoAscender", 0) or 0)
                descent = abs(float(getattr(os2, "sTypoDescender", 0) or 0))
            if not ascent or not descent:
                if hhea is not None:
                    ascent = float(hhea.ascent or 0)
                    descent = abs(float(hhea.descent or 0))
            if ascent:
                self.ascent = max(ascent / self.units_per_em, DEFAULT_ASCENT)
            if descent:
                self.descent = max(descent / self.units_per_em, DEFAULT_DESCENT)
            self.loaded = True
            font.close()
        except Exception:
            self.loaded = False

    def advance(self, char):
        if not self.loaded:
            return fallback_advance(char)
        glyph = self.cmap.get(ord(char))
        if glyph is None:
            return fallback_advance(char)
        metric = self.advances.get(glyph)
        if metric is None:
            return fallback_advance(char)
        return float(metric[0]) / self.units_per_em

    def measure(self, text, size, bold=False):
        """
        返回 width / ascent / descent / lineHeight
        """
        value = str(text or "")
        unit_width = sum(self.advance(char) for char in value)
        width = unit_width * float(size)
        if bold:
            width *= BOLD_FACTOR
        return {
            "width": width,
            "ascent": self.ascent * float(size),
            "descent": self.descent * float(size),
            "lineHeight": (self.ascent + self.descent) * float(size),
            "unitsPerEm": self.units_per_em,
            "font": self.font_path or "fallback",
            "estimated": not self.loaded,
        }


METRICS_CACHE = {}


def find_font():
    for path in FONT_CANDIDATES:
        if os.path.isfile(path):
            return path
    return ""


def metrics_for(font_path=None):
    key = font_path or ""
    if key not in METRICS_CACHE:
        METRICS_CACHE[key] = FontMetrics(font_path or None)
    return METRICS_CACHE[key]


def text_box(text, x, baseline, size, anchor="start", bold=False, rotate=0.0, font_path=None):
    """
    以基线为基准计算文本框，y 向下，返回 (x0, y0, x1, y1)
    """
    import math

    metric = metrics_for(font_path).measure(text, size, bold)
    width = metric["width"]
    if anchor == "middle":
        x0 = float(x) - width / 2.0
    elif anchor == "end":
        x0 = float(x) - width
    else:
        x0 = float(x)
    y0 = float(baseline) - metric["ascent"]
    y1 = float(baseline) + metric["descent"]
    box = [x0, y0, x0 + width, y1]
    angle = float(rotate or 0.0)
    if abs(angle) > 0.001:
        radians = math.radians(angle)
        cx = float(x)
        cy = float(baseline)
        points = [(box[0], box[1]), (box[0], box[3]), (box[2], box[1]), (box[2], box[3])]
        rotated = []
        for px, py in points:
            dx = px - cx
            dy = py - cy
            rotated.append((cx + dx * math.cos(radians) - dy * math.sin(radians),
                            cy + dx * math.sin(radians) + dy * math.cos(radians)))
        xs = [point[0] for point in rotated]
        ys = [point[1] for point in rotated]
        box = [min(xs), min(ys), max(xs), max(ys)]
    return tuple(box)
