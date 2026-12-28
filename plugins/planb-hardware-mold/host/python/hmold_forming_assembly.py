"""
深拉深/成形模 3D 装配：标准板叠 + 拉深凸/凹模 + 压边圈 + 顶件/卸料 +
导柱导套/弹簧/螺钉/销 + 产品腔体，输出 XCAF STEP、逐件 STEP、预览网格与装配报告

本模块只服务 analysis.product.processType == "deep-draw" 的成形件；
旧薄板冲压路径仍由 hmold_assembly.py 处理，避免干扰既有回归。
"""
import math
import os
import time

import hmold_detail as detail_lib
import vendor_step
import hmold_forming_faces as faces
from hmold_marking import mark_components
from hmold_motion import inspect_motion


def import_base():
    import hmold_assembly
    return hmold_assembly


def finite(value, fallback=0.0):
    try:
        number = float(value)
    except (TypeError, ValueError):
        return fallback
    return number if math.isfinite(number) else fallback


def round_number(value, digits=4):
    return round(finite(value), digits)


def product_shell_path(request, analysis):
    candidates = []
    if isinstance(analysis, dict):
        candidates.extend([analysis.get("productStepPath"), analysis.get("productStepAbsolute")])
        product = analysis.get("product") if isinstance(analysis.get("product"), dict) else {}
        candidates.extend([product.get("productStepPath"), product.get("stepPath")])
    candidates.append(request.get("productStepPath"))
    for value in candidates:
        if isinstance(value, str) and value.strip() and os.path.isfile(value):
            return value
    return ""


def section_profile(base, cq, rim, clearance):
    """
    口沿外环保留解析边，内偏等距形成凸模直壁，分裂或自交时停止建模
    """
    outer = rim.outerWire().translate((0, 0, -rim.Center().z))

    def offset(amount):
        wires = outer.offset2D(amount, kind="intersection")
        if len(wires) != 1 or not wires[0].IsClosed() or not wires[0].isValid():
            raise base.AssemblyError("工作轮廓偏置后分裂或自交，请复核壁厚、内圆角和单边间隙。")
        return wires[0]

    punch = offset(-clearance)
    if abs(outer.distance(punch) - clearance) > 0.001:
        raise base.AssemblyError("工作轮廓实测间隙与设计不一致，请复核截面。")
    return outer, punch, offset(-0.1), offset(0.2)


def fillet_tool(shape, edges, radius, name, warnings):
    if radius > 0 and edges:
        try:
            candidate = shape.Solids()[0].fillet(radius, edges)
            if candidate.isValid() and len(candidate.Solids()) == 1:
                return candidate, radius
        except Exception:
            pass
    warnings.append(name + "圆角与轮廓不相容，保留直口，须重新设计圆角。")
    return shape, 0.0


def build_components(base, cq, analysis, product_shape, warnings, design=None):
    """
    使用同一组模板、孔位和工作轮廓建模与出图，顶件块位于贯通凹腔内
    """
    design = design or {}
    product = analysis.get("product") or {}
    shell = product.get("shell") or {}
    part = design.get("part") or {}
    die_base = design.get("dieBase") or {}
    clearance = design.get("clearance") or {}
    if len(product_shape.Solids()) != 1:
        raise base.AssemblyError("拉深工位需要单一制品实体。")
    product_shape = faces.orient_shell(cq, product_shape)
    if product_shape is None:
        raise base.AssemblyError("未找到单一闭合口沿，须确认拉深轴向、翻边和分工序方案。")
    box = product_shape.BoundingBox()
    cx, cy = (box.xmin + box.xmax) / 2, (box.ymin + box.ymax) / 2
    centered = product_shape.translate((-cx, -cy, 0))
    t = finite(part.get("thicknessMm"), finite(shell.get("nominalThicknessMm"), finite(product.get("thicknessMm"), 1)))
    depth = finite(part.get("drawDepthMm"), finite(shell.get("drawDepthMm"), box.zlen - t))
    gap = finite(clearance.get("drawingMm"), 1.1 * t)
    if min(depth, t, gap) <= 0 or 2 * gap >= min(box.xlen, box.ylen):
        raise base.AssemblyError("拉深深度、材料厚度或单边间隙不可用，请复核工艺。")
    planes = faces.shell_planes(cq, centered)
    if not planes or abs(planes[3]-t) > 1e-4 or abs(depth+t-box.zlen) > 2e-4:
        raise base.AssemblyError("制品底部缺少配对平面，或实测料厚、深度与方案不符，请确认拉深基准。")
    faces.check_sidewalls(centered)
    formed, piercings = faces.close_piercings(cq, centered, planes)
    rim_face = planes[0]
    outer, inner, ejector_profile, holder_profile = section_profile(base, cq, rim_face, gap)
    # 只有平底且侧壁为口沿直挤的壳体才允许采用工艺圆角。复杂面按实物分离，保留原有圆角。
    detailed = bool(piercings or len(centered.Faces()) > len(rim_face.Edges()) + 3)
    if not detailed:
        slab = cq.Solid.extrudeLinear(outer.translate((0, 0, box.zmin)), [], (0, 0, t))
        wall = cq.Solid.extrudeLinear(rim_face.outerWire(), rim_face.innerWires(), (0, 0, -depth))
        detailed = abs(centered.Volume()-slab.Volume()-wall.Volume()) > 1e-4 or centered.cut(slab, wall).Volume() > 1e-5
    width, length = outer.BoundingBox().xlen, outer.BoundingBox().ylen
    w = finite(die_base.get("wMm"), max(250, math.ceil(box.xlen + 200)))
    l = finite(die_base.get("lMm"), max(250, math.ceil(box.ylen + 200)))
    templates = {row["id"]: row for row in design.get("plates", [])}
    post_d = finite(die_base.get("guidePostDiaMm"), 32)
    sleeve_d = post_d + 12
    flange_h = 8 if post_d >= 32 else 6
    spring_gap = finite(die_base.get("springGapMm"), 60)
    travel = round_number(depth + t + 1.5)
    z = 0.0
    plates = []

    def plate(key, source, title, thickness, shoe=False):
        nonlocal z
        raw = templates.get(source, {})
        thick = finite(raw.get("thicknessMm"), thickness)
        row = {"id": key, "role": key, "name": title,
               "wMm": finite(raw.get("wMm"), w if shoe else w - 30),
               "lMm": finite(raw.get("lMm"), l if shoe else l - 30),
               "thicknessMm": thick, "z0Mm": round_number(z), "z1Mm": round_number(z + thick),
               "material": raw.get("materialName"), "hardness": raw.get("hardnessHRC"),
               "holes": [], "threads": [], "counterbores": [], "pockets": [], "openings": []}
        z += thick
        plates.append(row)
        return row

    lower = plate("lower-shoe", "lower-shoe", "下模座", 50, True)
    backing = plate("lower-backing", "lower-backing", "下垫板", 20)
    die = plate("die-insert", "draw-die", "拉深凹模镶块", max(30, math.ceil(depth+t+20)))
    z += t
    holder = plate("blank-holder", "blank-holder", "压边圈", 20)
    z += spring_gap
    retainer = plate("punch-holder", "punch-holder", "凸模固定板", 25)
    support = plate("upper-backing", "upper-backing", "上垫板", 20)
    upper = plate("upper-shoe", "upper-shoe", "上模座", 40, True)
    if min(die["wMm"] - width, die["lMm"] - length) < 120:
        raise base.AssemblyError("拉深工作区距模板外边不足 60 mm，无法容纳导向与压边机构，须加大模架。")
    spring_outer, spring_free, wire_d = (30, 80, 4.5) if travel < 18 else (40, 100, 6)
    if travel + 7 > upper["thicknessMm"] - 5 or travel >= spring_free - spring_gap:
        raise base.AssemblyError("单次拉深超出压边弹簧预压或卸料螺钉行程，请分工序拉深或另配长行程压边装置。")
    die_z = die["z1Mm"]
    punch_z = die_z - depth
    ejector_z = die_z - box.zlen
    shift = (0, 0, die_z - box.zmax)
    formed = formed.translate(shift)
    p_height = finite(templates.get("ejector-plate", {}).get("thicknessMm"), 16)
    if ejector_z - p_height < die["z0Mm"]:
        raise base.AssemblyError("顶件块厚度超出凹模下方空间，请加厚凹模或调整顶件。")
    half_x, half_y = min(p["wMm"] for p in plates)/2, min(p["lMm"] for p in plates)/2
    signs = [(-1, -1), (1, -1), (-1, 1), (1, 1)]
    guides = [(sx * (half_x-post_d/2-16), sy * (half_y-post_d/2-16)) for sx, sy in signs]
    if die_base.get("guidePostCount") == 2:
        guides = guides[:2]
    bolts = [(sx * (width/2+25), sy * (length/2+25)) for sx, sy in signs]
    screws = [(sx * (half_x-17), sy * 19) for sx, sy in signs]
    dowels = [(0, sy * (half_y-15)) for sy in (-1, 1)]
    posts, sleeves, fits = [], [], []
    springs = []
    # 导向柱长度由现场/目录压力机行程和最低有效啮合共同决定，避免只到上模座顶面。
    machine = (design.get("machineLimits") or {}) if isinstance(design.get("machineLimits"), dict) else {}
    press = (design.get("press") or {}) if isinstance(design.get("press"), dict) else {}
    machine_stroke = finite(machine.get("strokeMm"), finite(press.get("strokeMm"), 0.0))
    guide_engagement = max(20.0, finite(die_base.get("minimumGuideEngagementMm"), 20.0))
    guide_lift = max(machine_stroke, travel)
    guide_post_top = upper["z0Mm"] + guide_lift + guide_engagement
    guide_extension = guide_post_top - upper["z1Mm"]
    max_extension = max(120.0, upper["thicknessMm"] * 3.0)
    if guide_extension > max_extension:
        raise base.AssemblyError(
            f"压力机行程 {guide_lift:.3f} mm 要求导柱高出上模座 {guide_extension:.3f} mm，"
            f"超过自动导向长度上限 {max_extension:.3f} mm；须增加长导柱/辅助导向或调整行程后复核。")
    guide_fixed_length = lower["thicknessMm"] - 5.0
    fasteners = {"screws": [], "upperScrews": [], "stripperBolts": [], "dowels": [], "upperDowels": []}

    def point(pos):
        return {"xMm": round_number(pos[0]), "yMm": round_number(pos[1])}

    def hole(row, pos, diameter, kind):
        row["holes"].append({**point(pos), "diameterMm": diameter, "kind": kind, "through": True})

    def bore(row, pos, diameter, height, side="top"):
        row["counterbores"].append({**point(pos), "diameterMm": diameter, "depthMm": height,
                                    "kind": "counterbore", "side": side})

    def thread(row, pos, diameter, height, side="top"):
        row["threads"].append({**point(pos), "diameterMm": diameter, "depthMm": height,
                               "kind": "screw-thread", "side": side})

    for pos in guides:
        post = {**point(pos), "diameterMm": post_d, "z0Mm": 5, "z1Mm": round_number(guide_post_top),
                "fixedLengthMm": round_number(guide_fixed_length),
                "workingStrokeMm": round_number(guide_lift),
                "minimumEngagementMm": round_number(guide_engagement),
                "postExtensionAboveUpperMm": round_number(guide_extension)}
        sleeve = {**point(pos), "outerDiameterMm": sleeve_d, "innerDiameterMm": post_d,
                  "flangeHeightMm": flange_h, "flangeDiameterMm": sleeve_d + 12,
                  "z0Mm": upper["z0Mm"], "z1Mm": upper["z1Mm"]}
        if base.engineering_fits:
            fits.append(base.engineering_fits.guide_fit(post, sleeve, post_d, sleeve_d))
        posts.append(post)
        sleeves.append(sleeve)
        hole(lower, pos, post_d, "guide-press")
        for row in (backing, die, holder, retainer, support):
            hole(row, pos, post_d + 0.6, "guide-clearance")
        hole(upper, pos, sleeve_d, "bushing-press")
        bore(upper, pos, sleeve_d + 12.5, flange_h)

    for index, pos in enumerate(bolts, 1):
        thread(holder, pos, 10, 15)
        for row in (retainer, support, upper):
            hole(row, pos, 13.5, "bolt-clearance")
        bore(upper, pos, 20.5, 7 + travel)
        fasteners["stripperBolts"].append({**point(pos), "id": f"stripper-bolt-{index}",
            "z0Mm": holder["z1Mm"] - 15, "z1Mm": upper["z1Mm"], "diameterMm": 10,
            "shoulderDiameterMm": 13, "headDiameterMm": 20, "headDepthMm": 7,
            "engagementMm": 15, "releaseMm": travel, "threadPlateId": "blank-holder"})
        springs.append({**point(pos), "id": f"spring-{index}", "z0Mm": holder["z1Mm"],
                        "z1Mm": retainer["z0Mm"], "freeLengthMm": spring_free, "compressedLengthMm": spring_gap,
                        "outerDiameterMm": spring_outer, "innerDiameterMm": spring_outer - 2*wire_d, "wireDiaMm": wire_d})
    screw = detail_lib.standard_spec("socket-screw", {"diameterMm": 12})
    for index, pos in enumerate(screws, 1):
        for row in (lower, backing, support, upper):
            hole(row, pos, 13, "screw-clearance")
        bore(lower, pos, screw["headDiaMm"] + 0.5, screw["headHeightMm"], "bottom")
        bore(upper, pos, screw["headDiaMm"] + 0.5, screw["headHeightMm"])
        thread(die, pos, 12, 18, "bottom")
        thread(retainer, pos, 12, 18)
        fasteners["screws"].append({**point(pos), "id": f"screw-lower-{index}", "module": "lower",
            "diameterMm": 12, "z0Mm": 0, "lengthMm": die["z0Mm"] + 18})
        fasteners["upperScrews"].append({**point(pos), "id": f"screw-upper-{index}", "module": "upper",
            "diameterMm": 12, "z1Mm": upper["z1Mm"], "lengthMm": upper["z1Mm"] - support["z0Mm"] + 18})
    for index, pos in enumerate(dowels, 1):
        for row in (lower, backing, die, retainer, support, upper):
            hole(row, pos, 8, "dowel-press")
        fasteners["dowels"].append({**point(pos), "id": f"dowel-lower-{index}",
            "diameterMm": 8, "z0Mm": lower["z1Mm"] - 12, "z1Mm": die["z0Mm"] + 12})
        fasteners["upperDowels"].append({**point(pos), "id": f"dowel-upper-{index}",
            "diameterMm": 8, "z0Mm": support["z0Mm"] - 12, "z1Mm": upper["z0Mm"] + 12})
    # 顶件以模座底面外部机构驱动。仅在产品中心确有支承面时开推杆通道。
    pin_d = min(16, width/3, length/3)
    pin_circle = cq.Wire.makeCircle(pin_d/2, (0, 0, 0), (0, 0, 1))
    pad = cq.Face.makeFromWires(pin_circle)
    if abs(pad.intersect(cq.Face.makeFromWires(ejector_profile)).Area() - pad.Area()) > 1e-4:
        raise base.AssemblyError("顶件块中心支承面不足，请复核偏置顶件方案。")
    for row in (lower, backing):
        hole(row, (0, 0), pin_d + 0.5, "ejector-clearance")

    plan = {"schema": "planb-hardware-mold/forming-plan/v1", "structureType": "forming",
            "guideMotion": {"workingStrokeMm": round_number(guide_lift),
                            "minimumEngagementMm": round_number(guide_engagement),
                            "postTopZmm": round_number(guide_post_top),
                            "postExtensionAboveUpperMm": round_number(guide_extension),
                            "fixedLengthMm": round_number(guide_fixed_length),
                            "sleeveLengthMm": round_number(upper["thicknessMm"]),
                            "throughPlateCheck": True},
            "componentName": product.get("componentName"), "punchCount": 1,
            "layout": {"widthMm": w, "lengthMm": l, "heightMm": round_number(z),
                       "springGapMm": spring_gap, "materialThicknessMm": t, "dieTopZmm": die_z,
                       "productCenterOffsetMm": {"xMm": round_number(cx), "yMm": round_number(cy)}},
            "plates": plates, "guides": {"posts": posts, "bushings": sleeves},
            "guideFits": fits, "fasteners": fasteners, "springs": springs}
    components = base.build_plate_solids(cq, plan, warnings)
    by_role = {c["role"]: c for c in components}
    for row in plates:
        item = by_role[row["role"]]
        if row in (die, holder):
            item.update(id=row["role"], category="die", color="#4f6f7c" if row is die else "#8a9aa8")
        row["id"] = item["id"]
        row["features"] = detail_lib.plate_feature_list(row)
        item["material"], item["hardness"] = row["material"], row["hardness"]

    def extrude(wire, lo, hi):
        return cq.Solid.extrudeLinear(wire.translate((0, 0, lo)), [], cq.Vector(0, 0, hi-lo))

    def opening(row, wire, purpose):
        item = by_role[row["role"]]
        cut = item["shape"].cut(extrude(wire, row["z0Mm"] - 1, row["z1Mm"] + 1))
        if not base.shape_usable(cut) or len(cut.Solids()) != 1 or cut.Volume() >= item["shape"].Volume():
            raise base.AssemblyError(row["name"] + "型孔未贯通，请核对产品截面。")
        item["shape"] = cut
        bounds = wire.BoundingBox()
        row["features"].append(detail_lib.feature("opening", width=bounds.xlen, length=bounds.ylen,
                                                  depth=row["thicknessMm"], purpose=purpose, through=True))

    opening(die, outer, "拉深凹腔")
    opening(holder, holder_profile, "压边圈让位")
    opening(retainer, inner, "凸模定位")
    die_part = by_role["die-insert"]
    rim = [edge for edge in die_part["shape"].Edges()
           if abs(edge.BoundingBox().zmin - die_z) < 1e-4 and edge.BoundingBox().zlen < 1e-4
           and outer.distance(edge.translate((0, 0, -die_z))) < 1e-4]
    die_part["shape"], die_r = fillet_tool(die_part["shape"], rim,
        finite(clearance.get("dieRadiusMm"), 4*t), "凹模入口", warnings)
    if detailed:
        punch, ejector, surface = faces.separate_tools(
            formed, extrude(inner, ejector_z-1, retainer["z1Mm"]),
            extrude(ejector_profile, ejector_z-p_height, die_z+1), die_part["shape"], gap, t)
        surface["piercings"] = piercings
        surface["sourceFaces"] = len(centered.Faces())
        plan["workingFaces"] = surface
        punch_r = None
    else:
        punch = extrude(inner, punch_z, retainer["z1Mm"])
        end_edges = [edge for edge in punch.Edges() if abs(edge.BoundingBox().zmax-punch_z) < 1e-4]
        punch, punch_r = fillet_tool(punch, end_edges,
            finite(clearance.get("punchRadiusMm"), 3*t), "凸模端部", warnings)
        ejector = extrude(ejector_profile, ejector_z-p_height, ejector_z)
    top = max((f for f in die_part["shape"].Faces() if f.geomType() == "PLANE" and
               abs(f.Center().z - die_z) < 1e-4), key=lambda f: f.Area())
    mouth = min(top.innerWires(), key=lambda wire: math.hypot(wire.Center().x, wire.Center().y)).BoundingBox()
    plan["drawTool"] = {"widthMm": round_number(width), "lengthMm": round_number(length),
                        "holderWidthMm": round_number(holder_profile.BoundingBox().xlen),
                        "holderLengthMm": round_number(holder_profile.BoundingBox().ylen),
                        "punchHeightMm": round_number(punch.BoundingBox().zlen),
                        "dieMouthWidthMm": round_number(mouth.xlen),
                        "dieMouthLengthMm": round_number(mouth.ylen),
                        "clearanceMm": gap, "dieRadiusMm": die_r, "punchRadiusMm": punch_r,
                        "drawDepthMm": depth, "holderTravelMm": travel,
                        "punchWidthMm": round_number(inner.BoundingBox().xlen),
                        "punchLengthMm": round_number(inner.BoundingBox().ylen)}
    components.extend([
        {"id": "punch-draw", "name": "拉深凸模", "role": "draw-punch", "category": "punch",
         "punchKind": "draw", "color": "#c08a4a", "shape": punch, "standard": False,
         "visible": True, "explode": {"xMm": 0, "yMm": 0, "zMm": 45}},
        {"id": "ejector", "name": "顶件块", "role": "ejector", "category": "die",
         "color": "#7a8f9c", "shape": ejector,
         "standard": False, "visible": True, "explode": {"xMm": 0, "yMm": 0, "zMm": -16}},
        {"id": "ejector-pin-1", "name": "顶杆", "role": "ejector-pin", "category": "guide",
         "color": "#94a3b8", "shape": base.solid_cylinder(cq, 0, 0, 0, ejector_z-p_height, pin_d/2),
         "standard": False, "visible": True, "explode": {"xMm": 0, "yMm": 0, "zMm": -30}},
    ])
    components.extend(base.build_standard_components(cq, plan, warnings))
    try:
        vendor_step.apply_vendor_geometries(cq, components, design, warnings)
    except Exception as error:
        warnings.append("供应商几何替换失败，须复核参数化标准件：" + str(error)[:120])
    if base.engineering_fits:
        base.engineering_fits.plate_limits(plates)
    for row in plates:
        row["featureCounts"] = detail_lib.feature_summary(row["features"])["byKind"]
        row["featureTotal"] = len(row["features"])
    features = [feature for row in plates for feature in row["features"]]
    plan["detailFeatureSummary"] = detail_lib.feature_summary(features)
    plan["detailFeatureTotal"] = len(features)
    plan["standardParts"] = detail_lib.component_metadata_list([c for c in components if c.get("standard")])
    plan["standardPartCount"] = len(plan["standardParts"])
    if detailed:
        warnings.append("工作面保留产品实面，直壁按单边间隙等距偏置。已抽查刚体轴向脱离，局部圆角、回弹及减薄需试模复核。")
        if piercings:
            warnings.append(f"底部 {len(piercings)} 处贯通开口按后冲处理，拉深时封料，后冲模须另行设计。")
    else:
        warnings.append("平底直壁壳按口沿等距偏置并施加工艺圆角，实际底角须经试模确认。")
    warnings.append("仅建拉深工位，落料、修边、吊装夹紧、顶件驱动、限位和压边力选型须另行复核。")
    ghost = {"id": "product-ghost", "name": "产品实体（参考）", "role": "product", "category": "strip",
             "color": "#d9a441", "shape": centered.translate(shift),
             "standard": False, "visible": False, "opacity": 0.45,
             "explode": {"xMm": 0, "yMm": 0, "zMm": 0}, "reference": True}
    return components, plan, ghost


def interference_pairs(plan):
    pairs = [("punch-draw", "die-insert", "clear"), ("punch-draw", "blank-holder", "clear"),
             ("punch-draw", "ejector", "clear"), ("punch-draw", "plate-punch-holder", "contact"),
             ("punch-draw", "plate-upper-backing", "contact"), ("blank-holder", "die-insert", "clear"),
             ("ejector", "die-insert", "clear"), ("ejector-pin-1", "ejector", "contact"),
             ("ejector-pin-1", "plate-lower-shoe", "clear"), ("ejector-pin-1", "plate-lower-backing", "clear"),
             ("plate-lower-shoe", "plate-lower-backing", "contact"), ("plate-lower-backing", "die-insert", "contact"),
             ("plate-punch-holder", "plate-upper-backing", "contact"), ("plate-upper-backing", "plate-upper-shoe", "contact")]
    for index in range(1, len(plan["guides"]["posts"]) + 1):
        post, sleeve = f"guide-post-{index}", f"guide-bushing-{index}"
        pairs += [(post, sleeve, "guided"), (post, "plate-lower-shoe", "contact"),
                  (sleeve, "plate-upper-shoe", "contact")]
        pairs.extend((post, plate["id"], "clear") for plate in plan["plates"]
                     if plate["role"] not in ("lower-shoe", "upper-shoe"))
    for index in range(1, len(plan["springs"]) + 1):
        spring, bolt = f"spring-{index}", f"stripper-bolt-{index}"
        pairs += [(spring, "blank-holder", "contact"), (spring, "plate-punch-holder", "contact"),
                  (spring, bolt, "clear"), (spring, "punch-draw", "clear"),
                  (bolt, "plate-upper-shoe", "clear"), (bolt, "plate-upper-backing", "clear"),
                  (bolt, "plate-punch-holder", "clear"), (bolt, "blank-holder", "fastener")]
    for side, backing, work in [("upper", "plate-upper-backing", "plate-punch-holder"),
                                ("lower", "plate-lower-backing", "die-insert")]:
        for kind, group in (("screw", "screws"), ("dowel", "dowels")):
            key = "upper" + group.capitalize() if side == "upper" else group
            for row in plan["fasteners"][key]:
                pairs += [(row["id"], f"plate-{side}-shoe", "contact"),
                          (row["id"], backing, "clear" if kind == "screw" else "contact"),
                          (row["id"], work, "fastener" if kind == "screw" else "contact")]
    return pairs


def build_forming_report(components, plan, interference, warnings, timings):
    bounds = None
    for component in components:
        bbox = component["shape"].BoundingBox()
        if bounds is None:
            bounds = {"xMin": bbox.xmin, "yMin": bbox.ymin, "zMin": bbox.zmin,
                      "xMax": bbox.xmax, "yMax": bbox.ymax, "zMax": bbox.zmax}
        else:
            bounds["xMin"] = min(bounds["xMin"], bbox.xmin)
            bounds["yMin"] = min(bounds["yMin"], bbox.ymin)
            bounds["zMin"] = min(bounds["zMin"], bbox.zmin)
            bounds["xMax"] = max(bounds["xMax"], bbox.xmax)
            bounds["yMax"] = max(bounds["yMax"], bbox.ymax)
            bounds["zMax"] = max(bounds["zMax"], bbox.zmax)
    return {
        "schema": "planb-hardware-mold/assembly-report/v1",
        "detail": "forming",
        "coordinate": {"origin": "下模座底面中心", "zAxis": "+Z（开模方向）"},
        "partsCount": len(components),
        "solidCount": sum(len(item["shape"].Solids()) for item in components),
        "totalVolumeMm3": round_number(sum(item["shape"].Volume() for item in components), 2),
        "motion": plan["motion"], "marking": plan["marking"],
        "workingFaces": plan.get("workingFaces"),
        "bbox": {"xMm": round_number(bounds["xMax"] - bounds["xMin"], 2) if bounds else 0.0,
                 "yMm": round_number(bounds["yMax"] - bounds["yMin"], 2) if bounds else 0.0,
                 "zMm": round_number(bounds["zMax"] - bounds["zMin"], 2) if bounds else 0.0},
        "plates": plan.get("plates") or [],
        "machining": {"plates": {str(plate.get("id")): {"holes": len(plate["holes"]),
                                                       "counterbores": len(plate.get("counterbores") or []), "threads": int((plate.get("featureCounts") or {}).get("thread", 0)),
                                                       "pockets": int((plate.get("featureCounts") or {}).get("pocket", 0))}
                                for plate in (plan.get("plates") or [])},
                      "holes": sum(len(plate["holes"]) for plate in plan["plates"]),
                      "punches": 1,
                      "guidePosts": len([item for item in (plan.get("standardParts") or [])
                                         if str(item.get("role")) == "guide-post"]),
                      "springs": len(plan.get("springs") or []),
                      "screws": sum(len(plan["fasteners"][k]) for k in ("screws", "upperScrews")),
                      "dowels": sum(len(plan["fasteners"][k]) for k in ("dowels", "upperDowels")),
                      "stripperBolts": len(plan["fasteners"]["stripperBolts"]), "dieOpenings": 1, "stripMode": "forming",
                      "detailFeatureSummary": plan.get("detailFeatureSummary") or {},
                      "detailFeatureTotal": int(plan.get("detailFeatureTotal") or 0),
                      "standardParts": plan.get("standardParts") or []},
        "interference": interference,
        "timings": timings,
        "warnings": warnings,
    }


def run_forming_assembly(request):
    base = import_base()
    cq = base.import_cadquery()
    base.ensure_ocp()
    analysis = request.get("analysis") if isinstance(request.get("analysis"), dict) else {}
    product = analysis.get("product") if isinstance(analysis.get("product"), dict) else {}
    process_type = str(product.get("processType") or "").strip()
    if process_type != "deep-draw":
        raise base.AssemblyError("成形模装配只接受 analysis.product.processType=deep-draw 的输入")
    out_dir = str(request.get("outDir") or "").strip()
    if out_dir == "":
        raise base.AssemblyError("缺少 outDir，无法写出成形模装配")
    out_dir = os.path.abspath(out_dir)
    base.ensure_directory(out_dir)
    warnings = []
    started = time.time()
    step_path = product_shell_path(request, analysis)
    if not step_path:
        raise base.AssemblyError("缺少成形件产品 STEP，无法构建拉深凹模/凸模")
    try:
        product_shape = cq.importers.importStep(step_path).val()
    except Exception as exc:
        raise base.AssemblyError("成形件产品 STEP 读取失败：" + str(exc)[:200])
    if not product_shape.isValid():
        raise base.AssemblyError("成形件产品 STEP 有效性检查失败，请修复几何后重新出图。")
    try:
        components, plan, product_ghost = build_components(base, cq, analysis, product_shape, warnings, request.get("design"))
    except faces.FormingError as exc:
        raise base.AssemblyError(str(exc)) from exc
    interference = base.check_interference(cq, components, interference_pairs(plan), warnings)
    plan["motion"] = inspect_motion(plan, request.get("design") or {}, components, warnings)
    plan["marking"] = mark_components(cq, components, warnings)
    parts_dir = os.path.join(out_dir, "parts")
    manifest, part_files = base.export_parts_and_manifest(cq, components, parts_dir, warnings)
    manifest_path = os.path.join(out_dir, "parts-manifest.json")
    base.write_json(manifest_path, manifest)
    files = {"step": None, "stl": None, "previewMeshes": None, "assemblyReport": None,
             "formingPlan": None, "machiningPlan": None, "isometricSvg": None,
             "partsManifest": os.path.abspath(manifest_path), "parts": part_files}
    if plan.get("workingFaces"):
        reference = os.path.join(out_dir, "成形制品参考.step")
        cq.exporters.export(product_ghost["shape"], reference)
        files["formedReference"] = os.path.abspath(reference)
    plan_path = os.path.join(out_dir, "forming-plan.json")
    base.write_json(plan_path, plan)
    files["formingPlan"] = os.path.abspath(plan_path)
    files["machiningPlan"] = os.path.abspath(plan_path)
    step_out = os.path.join(out_dir, "模具装配.step")
    try:
        base.write_xcaf_assembly_step(cq, components, str(request.get("name") or "forming"), step_out, warnings)
        files["step"] = os.path.abspath(step_out)
    except Exception as exc:
        warnings.append("成形模 XCAF 装配 STEP 导出失败：" + str(exc)[:240])
    # 网格化会改变包围盒缓存，回读必须在生成网格前对比原实体。
    timings = {"planMs": 0.0, "partsMs": round_number((time.time() - started) * 1000.0, 0),
               "hlrMs": 0.0, "totalMs": round_number((time.time() - started) * 1000.0, 0)}
    report = build_forming_report(components, plan, interference, warnings, timings)
    if files["step"]:
        from solid_check import check_assembly, steel_equivalent_mass
        report["stepVerification"] = check_assembly(files["step"], components)
        if report["stepVerification"]["valid"]:
            report["massEstimate"] = steel_equivalent_mass(manifest["parts"], report["stepVerification"])
    solids = [component["shape"] for component in components]
    stl_path = os.path.join(out_dir, "模具装配.stl")
    try:
        base.export_stl(cq, solids, stl_path)
        if os.path.isfile(stl_path):
            files["stl"] = os.path.abspath(stl_path)
    except Exception as exc:
        warnings.append("成形模 STL 导出失败：" + str(exc)[:180])
    preview_config = request.get("preview") if isinstance(request.get("preview"), dict) else {}
    max_parts = int(base.clamp_number(base.finite_number(preview_config.get("maxParts"), 80), 1, 200))
    max_triangles = int(base.clamp_number(base.finite_number(preview_config.get("maxTriangles"), 90000), 2000, 90000))
    # 产品 ghost 只进预览网格（默认隐藏，客户端型腔视图显示），不参与干涉检查、BOM、逐件 STEP 与装配报告计数
    preview_components = list(components) + [product_ghost]
    preview_records, preview_triangles = base.build_preview_records(preview_components, max_parts, max_triangles, warnings)
    preview_path = os.path.join(out_dir, "preview-meshes.json")
    base.write_json(preview_path, {"schema": "planb-hardware-mold/preview-meshes/v1", "parts": preview_records})
    files["previewMeshes"] = os.path.abspath(preview_path)
    # 整模等轴测 HLR 对复杂凹模型腔耗时不可控；P1 4 张图纸会提供正式 HLR 视图，
    # 这里交给前端三角网格预览，避免 P0 装配因单张 SVG 卡住
    files["isometricSvg"] = None
    timings["totalMs"] = round_number((time.time() - started) * 1000.0, 0)
    report["referencePartCount"] = 1
    report["coordinate"]["productCenterOffsetMm"] = plan.get("layout", {}).get("productCenterOffsetMm") or {"xMm": 0.0, "yMm": 0.0}
    report["referenceParts"] = [{"id": product_ghost["id"], "name": product_ghost["name"], "role": product_ghost["role"],
                                 "category": product_ghost["category"], "note": "型腔产品参考实体，不参与干涉/BOM 计数"}]
    report_path = os.path.join(out_dir, "assembly-report.json")
    base.write_json(report_path, report)
    files["assemblyReport"] = os.path.abspath(report_path)
    if files["step"] is None and files["stl"] is None:
        raise base.AssemblyError("成形模装配 STEP 与 STL 都导出失败：" + "；".join(warnings[-3:]))
    return {
        "ok": True,
        "detail": "forming",
        "files": files,
        "warnings": warnings,
        "degraded": (not report.get("stepVerification", {}).get("valid") or
                     bool(interference["unexpected"] or interference["needsReview"]) or
                     plan["motion"]["status"] == "fail" or not plan["drawTool"]["dieRadiusMm"] or
                     (not plan.get("workingFaces") and not plan["drawTool"]["punchRadiusMm"])),
        "partCount": len(components),
        "previewTriangles": preview_triangles,
        "report": report,
        "error": None,
    }
