"""
基孔制圆柱配合的极限尺寸，按基本尺寸分段查表
"""

import math


# GB/T 1800.2、ISO 286-2。区间左开右闭，偏差单位 µm，r6 在 50 mm 以上有子段。
# 表列依次为尺寸上限、H7 上偏差、IT6、g6 上偏差、m6 下偏差、r6 下偏差。
LIMITS = (
    (6, 12, 8, -4, 4, 15),
    (10, 15, 9, -5, 6, 19),
    (18, 18, 11, -6, 7, 23),
    (30, 21, 13, -7, 8, 28),
    (50, 25, 16, -9, 9, 34),
    (65, 30, 19, -10, 11, 41),
    (80, 30, 19, -10, 11, 43),
    (100, 35, 22, -12, 13, 51),
    (120, 35, 22, -12, 13, 54),
)


def limits(nominal, fit):
    try:
        size = float(nominal)
    except (ValueError, TypeError):
        return None
    if not math.isfinite(size) or not 3 < size <= 120:
        return None
    _, hole, it6, g_upper, m_lower, r_lower = next(row for row in LIMITS if size <= row[0])
    lower = {"H7/g6": g_upper - it6, "H7/h6": -it6, "H7/m6": m_lower, "H7/r6": r_lower}.get(fit)
    if lower is None:
        return None
    upper = lower + it6
    return {
        "fit": fit, "basicMm": size, "reference": "GB/T 1800.2 / ISO 286-2",
        "holeMm": [size, round(size + hole / 1000, 6)],
        "shaftMm": [round(size + lower / 1000, 6), round(size + upper / 1000, 6)],
        "diametralClearanceUm": [-upper, hole - lower],
        "radialClearanceUm": [-upper / 2, (hole - lower) / 2],
        "type": "clearance" if upper <= 0 else "interference" if lower >= hole else "transition",
    }


def guide_fit(pin, bushing, basic, outer, fit="H7/g6", press_fit="H7/r6", pin_fit="H7/r6"):
    running = limits(basic, fit)
    seat = limits(outer, press_fit)
    pin_seat = limits(basic, pin_fit)
    result = {"running": running, "seat": seat, "pinSeat": pin_seat, "basis": "design-limits"}
    if running:
        # 以带中值构造滑动副；压入副保留基本尺寸，避免用名义装配布尔干涉模拟材料变形。
        pin["modelShaftDiaMm"] = round(sum(running["shaftMm"]) / 2, 6)
        bushing["modelBoreDiaMm"] = round(sum(running["holeMm"]) / 2, 6)
        result["modelDiametralClearanceMm"] = round(bushing["modelBoreDiaMm"] - pin["modelShaftDiaMm"], 6)
    result["needsReview"] = not (running and seat and pin_seat)
    return result


def plate_limits(plates):
    for plate in plates:
        for feature in plate.get("features", []):
            fit = limits(feature.get("diameterMm"), feature.get("fit"))
            if fit:
                feature["limits"] = fit


# 普通线性尺寸，不含倒角、外圆角、角度及单独标注公差的特征。
LINEAR_RANGES = (
    (3, 0.05, 0.1), (6, 0.05, 0.1), (30, 0.1, 0.2), (120, 0.15, 0.3),
    (400, 0.2, 0.5), (1000, 0.3, 0.8), (2000, 0.5, 1.2), (4000, None, 2.0),
)


def linear_deviation(nominal, grade):
    if grade not in ("f", "m") or not math.isfinite(nominal) or nominal < 0.5:
        return None
    for upper, fine, medium in LINEAR_RANGES:
        if nominal <= upper:
            return fine if grade == "f" else medium
    return None


def drawing_tolerances(precision, config):
    grade = {"standard": "m", "precision": "f"}.get(precision)
    if not grade:
        return {**config, "label": "自定义要求（需逐项确认）", "generalLinear": None}
    return {
        **config, "linear": "按基本尺寸查表",
        "generalLinear": {
            "reference": "GB/T 1804 / ISO 2768-1", "grade": grade, "minMm": 0.5,
            "ranges": [{"upperInclusiveMm": upper, "plusMinusMm": linear_deviation(upper, grade)}
                       for upper, _, _ in LINEAR_RANGES],
        },
    }


def draw_linear_table(sheet, tolerance, x, y):
    data = tolerance.get("generalLinear")
    if not data:
        return
    rows = []
    lower = data["minMm"]
    for row in data["ranges"]:
        upper = row["upperInclusiveMm"]
        deviation = row["plusMinusMm"]
        rows.append([("" if not rows else ">") + f"{lower:g} ~ {upper:g}",
                     "待标注" if deviation is None else f"±{deviation:g}"])
        lower = upper
    sheet.draw_table(x, y, [{"title": "基本尺寸 mm", "width": 57}, {"title": "允许偏差 mm", "width": 48}],
                     rows, row_height=6, header_height=7, font_size=2.5,
                     heading=f"未注线性公差  GB/T 1804-{data['grade']}  /  ISO 2768-1")
