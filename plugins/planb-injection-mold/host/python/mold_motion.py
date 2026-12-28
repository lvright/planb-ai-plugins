"""
以分型面为基准反算滑块驱动和运动包络，长度单位为毫米
"""
import math


def driven_distance(pin, opening):
    """
    合模时由孔销间隙形成空行程。开模至导入锥时，按孔口剩余圆弧而非整圆求接触位置
    """
    if opening >= pin["openingMm"]:
        return pin["driveStrokeMm"]
    a = math.radians(pin["angleDeg"])
    radius = pin["diaMm"] / 2
    u = radius - max(0, opening - pin["shoulderOpeningMm"]) / math.sin(a)
    allowance = math.sqrt((pin["sliderBoreDiaMm"] / 2) ** 2 - radius ** 2 + u ** 2) - u
    return max(0, (opening * math.sin(a) - allowance) / math.cos(a))


def angle_pin_plan(anchor, plates, axis, body, center, stroke, angle, pin, clearance, insert_limit):
    """
    导柱固定在滑块对侧，沿开模方向退出时，驱动侧必须向模外移动。
    轴向尺寸从帽底量至导入锥尖，按孔销径向间隙补偿空行程
    """
    key = "xMm" if axis[0] else "yMm"
    side = "X" if axis[0] else "Y"
    sign = axis[0] or axis[1]
    opening_sign = 1 if center["zMm"] < 0 else -1
    radius = pin["diaMm"] / 2
    head_radius = pin["headDiaMm"] / 2
    a = math.radians(angle)
    sin, cos, slope = math.sin(a), math.cos(a), math.tan(a)
    lead = min(2.0, radius / 4)
    slack = clearance / (2 * cos)
    mouth_z = center["zMm"] + opening_sign * body["zMm"] / 2
    # 斜截面只剩部分圆弧时仍会传力。令 u 为残留弧在抽芯侧的径向投影，
    # 极值满足 u / sqrt(R² - r² + u²) = cos²θ，忽略这段会在触及限位后挤伤孔口。
    excess = (radius + clearance / 2) ** 2 - radius ** 2
    u = min(radius, cos ** 2 * math.sqrt(excess / (1 - cos ** 4)))
    runout = (radius - u) * sin
    peak_slack = (math.sqrt(excess + u ** 2) - u) / cos
    available = body["zMm"] - 2 * radius * sin - lead * cos - 0.5
    driven_opening = min((stroke + peak_slack) / slope - runout, max(0.0, available))
    travel = max(0.0, (driven_opening + runout) * slope - peak_slack)
    shoulder_z = mouth_z - opening_sign * (driven_opening + radius * sin)
    tip_z = shoulder_z - opening_sign * lead * cos
    outer_z = anchor["zTopMm"] if opening_sign > 0 else anchor["zBottomMm"]
    head_z = outer_z - opening_sign * (head_radius * sin + 0.5)
    seat_z = head_z - opening_sign * pin["headThicknessMm"] * cos
    outer = abs(center[key]) + body[key] / 2
    inner = outer - body[key]
    # 导柱的最高和最低开口都要留足端部肉厚。
    bore_radius = radius + clearance / 2
    limit = bore_radius / cos + 2
    entry = outer - limit - body["zMm"] * slope
    if entry < inner + limit:
        raise ValueError("滑块斜孔穿出侧壁，请增大滑块沿抽芯方向的宽度或改用独立驱动")

    def coordinate(z):
        return sign * (entry - opening_sign * (z - mouth_z) * slope)

    if abs(coordinate(outer_z)) < insert_limit + head_radius / cos + 2:
        raise ValueError("斜导柱与镶件安装空间冲突，请增大抽芯方向的模架尺寸")
    if opening_sign * (seat_z - (anchor["zBottomMm"] if opening_sign > 0 else anchor["zTopMm"])) < 2:
        raise ValueError("斜导柱沉头过深，请增加固定板厚度")
    length = abs(seat_z - tip_z) / cos
    holes = []
    for plate in plates:
        top, bottom = plate["zTopMm"], plate["zBottomMm"]
        holes.append({
            "plateId": plate["id"], "top": [round(coordinate(top) if axis[0] else center["xMm"], 5),
                                          round(coordinate(top) if axis[1] else center["yMm"], 5), top],
            "bottom": [round(coordinate(bottom) if axis[0] else center["xMm"], 5),
                       round(coordinate(bottom) if axis[1] else center["yMm"], 5), bottom],
            "lengthMm": round((top - bottom) / cos, 4),
        })
    return {
        **pin, "angleDeg": angle, "lengthMm": round(length, 4),
        "totalLengthMm": round(length + pin["headThicknessMm"], 4),
        "plateId": anchor["id"], "side": "core" if opening_sign > 0 else "cavity",
        "holePlateIds": [p["id"] for p in plates], "holes": holes,
        "entryX": holes[0]["top"][0], "entryY": holes[0]["top"][1],
        "exitX": holes[0]["bottom"][0], "exitY": holes[0]["bottom"][1],
        "zTopMm": anchor["zTopMm"], "zBottomMm": anchor["zBottomMm"],
        "pinTipZmm": round(tip_z, 6), "pinSeatZmm": round(seat_z, 6),
        "pinBottomZmm": round(min(tip_z, head_z), 6),
        "headTopZmm": round(head_z, 6), "leadMm": round(lead, 4),
        "sliderBoreDiaMm": round(2 * radius + clearance, 3),
        "templateHoleDiaMm": round(2 * radius + 0.5, 3),
        "entryInPlate": True, "openingSign": opening_sign, "driveAxis": side,
        "shoulderOpeningMm": round(driven_opening, 5),
        "openingMm": round(driven_opening + runout, 5), "deadTravelMm": round(slack / slope, 5),
        "releaseMm": round(driven_opening + 2 * radius * sin + lead * cos, 5),
        "driveStrokeMm": round(travel, 5), "driveInsufficient": travel + 1e-5 < stroke,
    }


def swept_clearance(center, size, axis, stroke, obstacles):
    """
    矩形滑块沿单坐标轴平移的连续扫掠体仍为长方体。
    求运动包络与各立柱的最小水平净距，给出有干涉时的负值
    """
    bounds = []
    for i, key in enumerate(("xMm", "yMm", "zMm")):
        offset = axis[i] * stroke
        bounds.append((center[key] - size[key] / 2 + min(0, offset),
                       center[key] + size[key] / 2 + max(0, offset)))
    gaps = []
    for obstacle in obstacles:
        if bounds[2][1] < obstacle["zMinMm"] or bounds[2][0] > obstacle["zMaxMm"]:
            continue
        dx, dy = (max(lo - obstacle[key], obstacle[key] - hi)
                  for (lo, hi), key in zip(bounds, ("xMm", "yMm")))
        distance = math.hypot(max(0, dx), max(0, dy)) + min(0, max(dx, dy)) - obstacle["radiusMm"]
        gaps.append((distance, obstacle["id"]))
    return min(gaps, default=(None, "")), [[round(a, 4), round(b, 4)] for a, b in bounds]


def verify_fixed_core_release(plan, components, warnings):
    """
    制品随动模下移时，定模侧芯相对制品同时上升和横移。检查导柱空程与实际轨迹，不能仅看最终横移量
    """
    products = [part["shape"] for part in components if part["id"].startswith("product-")]
    parts = {part["id"]: part["shape"] for part in components}
    for index, slider in enumerate(plan.get("sliders", []), 1):
        insert = slider["insert"]
        if not insert.get("axisVerified") or insert.get("side") != "cavity":
            continue
        motion = slider["motion"]
        checks = []
        record = {"samples": checks, "status": "unresolved"}
        motion["releaseCheck"] = record
        try:
            pin = slider["anglePin"]
            core = parts[f"slider-{index}-insert"]
            openings = {s["openingMm"] for s in motion["samples"] if s["openingMm"] > 0}
            if not products or not openings:
                raise ValueError("缺少制品或开模行程")
            openings.add(min(0.25, min(openings) / 2))
            for dz in sorted(openings):
                travel = driven_distance(pin, dz)
                dx, dy = insert["axis"][:2]
                moved = core.translate((dx * travel, dy * travel, dz))
                overlap = 0.0
                for product in products:
                    if moved.BoundingBox().zmin > product.BoundingBox().zmax:
                        continue
                    common = moved.intersect(product)
                    if not common.isValid():
                        raise ValueError("无法确认开模相交体积")
                    overlap += sum(abs(body.Volume()) for body in common.Solids())
                checks.append({"openingMm": round(dz, 6), "strokeMm": round(travel, 6),
                               "overlapMm3": round(overlap, 6)})
                if overlap > 1e-5:
                    record["status"] = "block"
                    break
            else:
                record["status"] = "sampled"
        except Exception:
            note = "定模侧芯与制品的开模时序未能验证，请检查留模方向和驱动。"
        else:
            if record["status"] == "sampled":
                continue
            hit = checks[-1]
            note = ("制品留在动模时，开模 %g mm，定模侧芯退出 %g mm，与制品重叠 %.4f mm³。"
                    "须改为独立预抽或重新设计留模和驱动顺序。" %
                    (hit["openingMm"], hit["strokeMm"], hit["overlapMm3"]))
        record["note"] = note
        motion["status"] = "block"
        motion["note"] = note
        warnings.append(slider["id"] + " " + note + "禁止按当前方案开模。")
