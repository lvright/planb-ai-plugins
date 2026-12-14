"""
尺寸求解：分层与短尺寸降级

分层：同一方向的多条尺寸按“由内到外、短尺寸在内”的顺序分配层号，层距 = 字高 + 2 × gap；
短尺寸降级：尺寸线长度放不下箭头、文字时，箭头外置、文字引到尺寸线外侧，而不是强行挤在线上。

本模块只做几何与降级判定，SVG/DXF 各自按结果绘制；DXF 端仍由 DIMSTYLE 完成最终排版
"""

import math

from .metrics import default_metrics, finite

ARROW_LENGTH_MM = 1.8
TEXT_GAP_MM = 0.9
LEVEL_GAP_MM = 1.6


def short_dimension_layout(span, text_width, size, arrow=ARROW_LENGTH_MM, gap=TEXT_GAP_MM):
    """
    返回短尺寸降级方案

    mode：normal（文字在线上方、线在文字处断开）
          text_outside（文字移到尺寸线外侧，线上不断口）
          arrows_outside（尺寸过短，箭头外置、文字用引出线）
    """
    span = abs(finite(span))
    text_width = max(0.0, finite(text_width))
    size = max(1.0, finite(size, 2.5))
    inside_need = 2.0 * arrow + 2.0 * gap + text_width
    if span >= inside_need:
        return {"mode": "normal", "text_offset": 0.0, "break_width": text_width + 2.0 * gap,
                "arrow_inside": True}
    if span >= 2.0 * arrow + 2.0 * gap + size * 1.2:
        return {"mode": "text_outside", "text_offset": size * 1.4 + 1.2,
                "break_width": 0.0, "arrow_inside": True}
    return {"mode": "arrows_outside", "text_offset": size * 1.4 + 2.0,
            "break_width": 0.0, "arrow_inside": False}


def assign_levels(items, spacing=None):
    """
    给同一方向的尺寸分配层号：items 为 [{p1, p2, side, span}]，返回各自 level（0 起）

    规则：短尺寸在内、长尺寸在外；同侧相邻尺寸线间距不小于字高 + 2 × gap
    """
    spacing = max(1.0, finite(spacing, LEVEL_GAP_MM))
    ordered = sorted(range(len(items)), key=lambda index: (
        finite(items[index].get("span"), 0.0),
        finite(items[index].get("p1"), 0.0),
        finite(items[index].get("p2"), 0.0),
    ))
    levels = [0] * len(items)
    used = {}
    for index in ordered:
        item = items[index]
        side = str(item.get("side") or "+")
        key = side
        span_start = min(finite(item.get("p1"), 0.0), finite(item.get("p2"), 0.0))
        span_end = max(finite(item.get("p1"), 0.0), finite(item.get("p2"), 0.0))
        level = 0
        while True:
            conflicts = False
            for start, end, existing_level in used.get(key, []):
                if existing_level == level and span_start < end and span_end > start:
                    conflicts = True
                    break
            if not conflicts:
                break
            level += 1
        used.setdefault(key, []).append((span_start, span_end, level))
        levels[index] = level
    return [level * spacing for level in levels]


def level_offset(level, size, gap=LEVEL_GAP_MM):
    """
    层号换算到尺寸线偏移：第 0 层离视图 2×字高，以后每层加 字高 + 2×gap
    """
    size = max(1.0, finite(size, 2.5))
    level = max(0, int(finite(level, 0)))
    return 2.0 * size + level * (size + 2.0 * gap)
