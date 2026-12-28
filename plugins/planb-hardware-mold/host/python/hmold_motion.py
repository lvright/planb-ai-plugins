"""
冲裁和拉深的轴向开模、脱料与导向复核
"""
import math


def pressure_center(plan):
    """
    同材等厚、刃口同时切入时，以各段冲裁周长作为载荷权重
    """
    lengths = []
    for punch in plan["punches"]:
        if punch["kind"] == "hole":
            lengths.append((math.pi * punch["diameterMm"], punch["xMm"], punch["yMm"]))
        else:
            points = (plan["dieInsert"]["openings"][0]["points"]
                      if punch["kind"] == "blank" else punch["profile"])
            for a, b in zip(points, points[1:] + points[:1]):
                lengths.append((math.dist(a, b), (a[0]+b[0])/2, (a[1]+b[1])/2))
    perimeter = sum(row[0] for row in lengths)
    if perimeter <= 0:
        return None
    x, y = (sum(row[0] * row[axis] for row in lengths) / perimeter for axis in (1, 2))
    return {"xMm": round(x, 3), "yMm": round(y, 3), "eccentricityMm": round(math.hypot(x, y), 3)}


def inspect_motion(plan, design, components, warnings):
    press = design.get("press") or {}
    forming = plan.get("drawTool")
    supplied = design.get("machineLimits")
    machine = supplied if supplied is not None else press
    source = "现场" if supplied is not None else "目录"
    stroke = float(machine.get("strokeMm") or 0)
    layout = plan["layout"]
    checks = []
    summary = {"pass": 0, "warn": 0, "fail": 0}
    shapes = {component["id"]: component["shape"] for component in components}
    stages = []

    def check(key, title, status, detail):
        checks.append({"id": key, "label": title, "status": status, "detail": detail})
        summary[status] += 1
        if status != "pass":
            warnings.append(title + "：" + detail)

    if forming:
        penetration = forming["drawDepthMm"]
        release = forming["holderTravelMm"]
        working = "punch-draw"
        holder = "blank-holder"
    else:
        penetration = layout["materialTopZmm"] - plan["punches"][0]["z0Mm"]
        bolts = plan["fasteners"]["stripperBolts"]
        upper = next(row for row in plan["plates"] if row["role"] == "upper-shoe")
        travels = [bore["depthMm"] - bolt["headDepthMm"] for bolt in bolts
                   for bore in upper["counterbores"]
                   if (bore["xMm"], bore["yMm"]) == (bolt["xMm"], bolt["yMm"])]
        release = min(travels, default=0)
        valid_heads = len(travels) == len(bolts) >= 2 and max(travels) - release <= 0.01
        check("head-seat", "卸料螺钉限位", "pass" if valid_heads else "fail",
              f"{len(travels)} 处沉孔，扣除螺钉头高后最小行程 {release:.3f} mm，须对称布置并同步限位。")
        working = "punch-blank"
        holder = "plate-stripper"

    reserve = release - penetration
    check("release", "压边圈行程" if forming else "卸料板行程", "pass" if reserve > 0 else "fail",
          f"工作段 {penetration:.3f} mm，随动前行程 {release:.3f} mm，脱离余量 {reserve:.3f} mm。")
    if stroke > 0:
        check("travel", "压力机开口", "pass" if stroke > release else "fail",
              f"{source}行程 {stroke:g} mm，扣除随动前行程后可抬升 {stroke-release:.3f} mm，需核实送料、取件空间。")
    else:
        check("travel", "压力机开口", "warn", "缺少实际行程，开口和导向需复核。")
    pad = 0 if supplied is not None else float(press.get("padMm") or 0)
    height = layout["heightMm"] + pad
    limit = machine.get("maxHeightMm" if supplied is not None else "shutHeightMm")
    minimum = machine.get("minHeightMm" if supplied is not None else "shutHeightMinMm")
    outside = (minimum and height < minimum) or (limit and height > limit)
    check("height", "装模高度", "fail" if outside else "pass" if minimum and limit else "warn",
          f"闭高 {height:.2f} mm（含垫板 {pad:g} mm），{source}装模范围 {minimum or '待核'} 至 {limit or '待核'} mm。")
    required = press.get("requiredWithLoadT")
    capacity = machine.get("tonnageT")
    check("capacity", "压力机负荷", "warn" if not required or not capacity else
          "pass" if required <= capacity else "fail",
          f"按负荷率需 {required or '待核'} T，{source}机型 {capacity or '待核'} T，须核定许用偏载与能量曲线。")

    guides = plan.get("guides", {})
    posts = guides.get("posts", [])
    bushes = guides.get("bushings", [])
    guide_pairs = list(zip(posts, bushes))
    guide_meta = plan.get("guideMotion") if isinstance(plan.get("guideMotion"), dict) else {}
    required_engagement = max(10.0, float(guide_meta.get("minimumEngagementMm") or 20.0))
    valid_guides = len(posts) == len(bushes) >= 2
    radial_clearances = []
    through_ok = True
    for post, bush in guide_pairs:
        offset = math.hypot(post["xMm"] - bush["xMm"], post["yMm"] - bush["yMm"])
        clearance = (bush.get("modelBoreDiaMm", bush["innerDiameterMm"]) -
                     post.get("modelShaftDiaMm", post["diameterMm"])) / 2
        radial_clearances.append(clearance)
        valid_guides &= offset <= clearance and clearance > 0
        through_ok &= post["z0Mm"] <= 5.0 + 1e-3
        plate_rows = plan.get("plates") or []
        lower_shoe = next((row for row in plate_rows if row.get("role") == "lower-shoe"), {})
        upper_shoe = next((row for row in plate_rows if row.get("role") == "upper-shoe"), {})
        through_ok &= post["z0Mm"] + post.get("fixedLengthMm", 0.0) <= lower_shoe.get("z1Mm", post["z0Mm"]) + 1e-3
        through_ok &= bush["z0Mm"] >= upper_shoe.get("z0Mm", bush["z0Mm"]) - 1e-3
        through_ok &= bush["z1Mm"] <= upper_shoe.get("z1Mm", bush["z1Mm"]) + 1e-3

    def engagement(lift):
        return round(min((max(0.0, min(b["z1Mm"] + lift, p["z1Mm"]) -
                              max(b["z0Mm"] + lift, p["z0Mm"] + p["fixedLengthMm"]))
                          for p, b in guide_pairs), default=0), 3)

    for label, lift in [("闭模", 0.0), ("退出一半", penetration / 2),
                        ("工作面脱离", penetration), ("开始随动", release), ("上止点", stroke)]:
        if lift < 0 or (label == "上止点" and not stroke) or (stroke and lift > stroke):
            continue
        stages.append({"label": label, "upperLiftMm": round(lift, 3),
                       "stripperLiftMm": round(max(0, lift-release), 3),
                       "guideEngagementMm": engagement(lift)})
    critical = engagement(release)
    remaining = engagement(stroke) if stroke else None
    top_ok = remaining is None or remaining >= required_engagement - 1e-3
    check("guide-through", "导向件穿板与固定", "pass" if through_ok else "fail",
          "导柱固定段位于下模座内，导套位于上模座板厚范围内。" if through_ok
          else "导柱固定段或导套位置超出对应模座板厚，禁止用延长穿板代替正确安装。")
    check("guidance", "导向副轴向重合", "fail" if not valid_guides or not critical or not top_ok else
          "pass",
          f"{len(guide_pairs)} 对导向副，开始随动时最小重合 {critical:g} mm，" +
          (f"上止点重合 {remaining:g} mm，要求 ≥ {required_engagement:g} mm。" if remaining is not None
           else f"要求最小有效啮合 ≥ {required_engagement:g} mm，未提供压力机上止点。") +
          ("导向副缺失、偏心超过径向间隙或有效啮合不足。" if not valid_guides or not top_ok else ""))
    springs = plan.get("springs") or []
    if springs:
        preload = min(s["freeLengthMm"] - s["compressedLengthMm"] - release for s in springs)
        check("preload", "弹簧随动预压", "pass" if preload > 0 else "fail",
              f"{len(springs)} 支，开始随动时最小预压量 {preload:.2f} mm，须按供应商载荷曲线校核弹力及寿命。")
    else:
        check("preload", "弹簧随动预压", "warn", "缺少弹簧参数，请核实压料驱动与复位。")
    # 实体相对位移只取中间工位及限位点，闭模干涉由主装配单独执行。
    observations = []
    try:
        for lift in (penetration / 2, release):
            moving = shapes[working].translate((0, 0, lift))
            for fixed in (holder, "die-insert"):
                gap = moving.distance(shapes[fixed])
                if not math.isfinite(gap):
                    raise ValueError("距离不可用")
                observations.append({"a": working, "b": fixed, "upperLiftMm": round(lift, 3),
                                     "gapMm": round(gap, 5)})
        min_gap = min(row["gapMm"] for row in observations)
        check("sampled-gap", "运动位置实体检查", "pass" if min_gap > 0.00001 else "fail",
              f"工作件对凹模及{'压边圈' if forming else '卸料板'}共 {len(observations)} 次测距，最小 {min_gap:.4f} mm。")
    except Exception:
        check("sampled-gap", "运动位置实体检查", "warn", "实体缺失或测距未完成，请复查中间位置。")
    center = None if forming else pressure_center(plan)
    if center:
        eccentricity = center["eccentricityMm"]
        force = (design.get("force") or {}).get("shearingKn")
        moment = f"按冲裁力估算偏载力矩 {eccentricity * force / 1000:.3f} kN·m。" if force else ""
        check("center", "单工位冲裁压力中心", "warn" if eccentricity > 0 else "pass",
              f"相对模心 X {center['xMm']:g}、Y {center['yMm']:g} mm，偏心 {eccentricity:g} mm。" +
              moment + "按等厚同时冲裁估算，连续模需按工位和动作时序重新合成。")
    return {"status": "fail" if summary["fail"] else "warn" if summary["warn"] else "pass",
            "summary": summary, "checks": checks, "stages": stages, "pressureCenter": center,
            "strokeMm": stroke or None, "releaseMm": round(release, 3),
            "closedHeightMm": layout["heightMm"], "measurements": observations,
            "guideMotion": {"minimumEngagementMm": round(required_engagement, 3),
                            "topEngagementMm": remaining, "radialClearanceMm": round(min(radial_clearances), 4) if radial_clearances else 0.0,
                            "throughPlateCheck": through_ok},
            "note": "仅校核轴向开模关键位置和行程链。未覆盖连续扫掠、板料成形、受力挠曲、顶件驱动与回弹。"}
