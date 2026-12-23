"""
模型空间坐标到毫米的换算，保留原始单位供尺寸审计
"""

import math
import re

SURVEY_FOOT = 1200000 / 3937
INSUNITS = {
    0: ("unitless", None),
    1: ("inch", 25.4),
    2: ("foot", 304.8),
    3: ("mile", 1609344.0),
    4: ("mm", 1.0),
    5: ("cm", 10.0),
    6: ("m", 1000.0),
    7: ("km", 1000000.0),
    8: ("microinch", 25.4e-6),
    9: ("mil", 0.0254),
    10: ("yard", 914.4),
    11: ("angstrom", 1e-7),
    12: ("nm", 1e-6),
    13: ("micron", 0.001),
    14: ("dm", 100.0),
    15: ("dam", 10000.0),
    16: ("hm", 100000.0),
    17: ("Gm", 1e12),
    18: ("AU", 149597870700000.0),
    19: ("ly", 9.4607304725808e18),
    20: ("pc", 3.085677581491367e19),
    21: ("survey-foot", SURVEY_FOOT),
    22: ("survey-inch", SURVEY_FOOT / 12),
    23: ("survey-yard", SURVEY_FOOT * 3),
    24: ("survey-mile", SURVEY_FOOT * 5280),
}
UNIT_TO_MM = {code: ratio for code, (name, ratio) in INSUNITS.items() if ratio}


def unit_factor(code, warnings):
    if code not in UNIT_TO_MM:
        warnings.append("DXF 单位缺失或未知（$INSUNITS=%s），暂按 mm，请用已知尺寸复核比例。" % code)
        return 1.0
    return UNIT_TO_MM[code]


def dimension_ratio(entity, unit_to_mm):
    # 线性标注读取的是投影长度，不能再除以两条尺寸界线起点间的斜距。
    if (entity.dxf.dimtype & 7) not in (0, 1, 3, 4):
        return None
    ratio = float(entity.override().get("dimlfac", 1.0))
    # 负值只作用于图纸空间。英寸图直接标毫米等显示换算不能重复作用于坐标。
    if ratio < 0 or math.isclose(ratio, unit_to_mm, rel_tol=1e-7):
        return 1.0
    if unit_to_mm == 1 and math.isclose(ratio, 1 / 25.4, rel_tol=1e-6):
        return 1.0
    return ratio if 0.001 <= ratio <= 1000 else None


def drawing_scale(dimensions, texts, warnings):
    ratios = sorted(d["ratio"] for d in dimensions if d.get("ratio"))
    if ratios:
        if not math.isclose(ratios[0], ratios[-1], rel_tol=1e-4):
            warnings.append("DIMENSION 标注比例不一致，整图暂按模型空间单位，请分视图复核尺寸。")
            return 1.0, "mixed", ratios, None
        return ratios[len(ratios) // 2], "dimensions", ratios, None
    # 避免把时间、材料配比等文字误当成图纸比例。
    candidates = {}
    for item in texts:
        label = (item.get("text") or "").strip()
        match = re.fullmatch(r"(?:(?:比例|scale)\s*[:：]?\s*)?(\d+(?:\.\d+)?)\s*[:：∶]\s*(\d+(?:\.\d+)?)",
                             label, flags=re.IGNORECASE)
        if match:
            left, right = map(float, match.groups())
            if min(left, right) == 1 and max(left, right) <= 1000:
                candidates[right / left] = "%g:%g" % (left, right)
    if len(candidates) == 1:
        scale, title = next(iter(candidates.items()))
        # 1∶1 不改变模型单位。单位本身缺失时由各入口独立标记复核。
        if scale == 1:
            return scale, "units", ratios, title
        warnings.append("比例来自图纸文字 %s，请用已知尺寸复核。" % title)
        return scale, "title", ratios, title
    if candidates:
        warnings.append("图纸存在多个比例，整图暂按模型空间单位，请复核各视图。")
        return 1.0, "mixed", ratios, None
    return 1.0, "units", ratios, None
