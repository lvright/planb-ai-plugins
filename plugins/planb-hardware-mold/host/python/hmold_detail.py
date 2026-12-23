"""
五金模具细节工程化公共库：真实标准件几何、零件元数据、板件特征清单与特征摘要

装配（flat/forming）统一调用本模块，避免两套简化圆柱/圆管与标准件库脱节；
特征清单同时服务 machining-plan / forming-plan、装配报告与 .hmold 详情摘要
"""
import math
import os


def import_standard_parts():
    try:
        import hmold_standard_parts
        return hmold_standard_parts
    except Exception:
        return None


def finite(value, fallback=0.0):
    try:
        number = float(value)
    except (TypeError, ValueError):
        return fallback
    return number if math.isfinite(number) else fallback


def round_number(value, digits=3):
    return round(finite(value), digits)


def clean(value):
    return str(value if value is not None else "").strip()


def standard_spec(category, spec):
    library = import_standard_parts()
    if library is None:
        return None
    try:
        return library.resolve_standard_spec(category, spec if isinstance(spec, dict) else {})
    except Exception:
        return None


SHAPE_CACHE = {}


def library_shape(category, resolved):
    library = import_standard_parts()
    if library is None:
        return None
    builder = getattr(library, "BUILDERS", {}).get(category)
    if builder is None:
        return None
    key_items = []
    for name, value in sorted(resolved.items()):
        if isinstance(value, (int, float)) and not isinstance(value, bool):
            key_items.append((name, round(float(value), 4)))
        elif isinstance(value, str):
            key_items.append((name, value))
    key = (category, tuple(key_items))
    if key in SHAPE_CACHE:
        return SHAPE_CACHE[key]
    shape = builder(resolved)
    SHAPE_CACHE[key] = shape
    return shape


def orient_shape(cq, shape, z0, z1, flip_x=False):
    working = shape
    if flip_x:
        working = working.rotate(cq.Vector(0, 0, 0), cq.Vector(1, 0, 0), 180.0)
    box = working.BoundingBox()
    return working.translate(cq.Vector(0.0, 0.0, finite(z0) - box.zmin))


def standard_component(cq, category, spec, component_id, name, role, color, x_mm, y_mm, z0, z1,
                       fit="", data_quality="library", flip_x=False, overrides=None,
                       quantities=None):
    """
    构建真实标准件实体并返回带 code/spec/standard/material/hardness/fit/dataQuality 的零件记录
    失败返回 (None, error)
    """
    library = import_standard_parts()
    if library is None:
        return None, "标准件库不可用"
    resolved = standard_spec(category, spec)
    if not resolved:
        return None, "标准件规格无法解析"
    resolved = dict(resolved)
    if isinstance(overrides, dict):
        resolved.update(overrides)
    span = max(0.2, finite(z1) - finite(z0))
    try:
        if category == "guide-post":
            resolved["lengthMm"] = span
            resolved["fixedLengthMm"] = finite(resolved.get("fixedLengthMm"), min(40.0, span * 0.55))
            resolved["fixedDiaMm"] = finite(resolved.get("fixedDiaMm"), resolved.get("guideDiaMm", 25.0))
        elif category == "guide-bushing":
            flange_height = finite(resolved.get("flangeHeightMm"), 7.0)
            resolved["lengthMm"] = span + flange_height
        elif category in ("dowel-pin", "stripper-bolt", "pilot-pin"):
            resolved["lengthMm"] = span
        elif category == "socket-screw":
            head_height = finite(resolved.get("headHeightMm"), 8.0)
            resolved["lengthMm"] = max(4.0, span - head_height)
        elif category == "die-spring":
            resolved["freeLengthMm"] = span
            resolved["totalTurns"] = max(3.0, finite(resolved.get("totalTurns"), 8.0))
        shape = library_shape(category, resolved)
        if shape is None:
            return None, "该类别没有实体构建器"
        shape = orient_shape(cq, shape, z0, z1, flip_x=flip_x)
        shape = library.move_shape(shape, x_mm, y_mm, 0.0)
        metrics = library.shape_metrics(shape)
        density = library.material_density_g_cm3(resolved)
        mass_g = round_number(metrics["volumeMm3"] / 1000.0 * density, 3)
    except Exception as exc:
        return None, str(exc)[:180]
    component = {
        "id": component_id,
        "name": name,
        "role": role,
        "category": "fastener" if category in ("socket-screw", "dowel-pin", "stripper-bolt") else (
            "spring" if category == "die-spring" else "guide"),
        "color": color,
        "shape": shape,
        "standard": True,
        "visible": True,
        "opacity": 0.9 if category == "die-spring" else 1.0,
        "explode": {"xMm": 0.0, "yMm": 0.0, "zMm": 12.0},
        "code": clean(resolved.get("partNumber")),
        "spec": clean(resolved.get("spec")),
        "standardCode": clean(resolved.get("standard")),
        "material": clean(resolved.get("material")),
        "hardness": clean(resolved.get("hardnessHRC")),
        "fit": clean(fit),
        "dataQuality": clean(data_quality) or "library",
        "massG": mass_g,
        "bboxMm": metrics["bboxMm"],
        "faceCount": metrics.get("faceCount"),
    }
    return component, None


def default_metadata(component, data_quality="approximate"):
    """
    为没有标准件库规格的零件补齐展示字段，避免 BOM/明细缺列
    """
    role = clean(component.get("role"))
    category = clean(component.get("category"))
    name = clean(component.get("name"))
    code = clean(component.get("code"))
    if not code:
        prefix = {
            "guide-post": "GP", "guide-bushing": "GBU", "return-pin": "RP", "ejector-pin": "EJ",
            "spring": "SP", "screw": "SC", "dowel": "DP", "eye-bolt": "EB", "limit-block": "LB",
            "punch": "PU", "plate": "PL", "die": "DI", "product": "PR",
        }.get(role, "HM")
        code = prefix + "-" + str(component.get("id") or name)[-12:]
        component["code"] = code
    if not clean(component.get("spec")):
        box = component.get("bboxMm") if isinstance(component.get("bboxMm"), dict) else None
        if box:
            component["spec"] = (str(round_number(box.get("xMm"), 1)) + "×"
                                 + str(round_number(box.get("yMm"), 1)) + "×"
                                 + str(round_number(box.get("zMm"), 1)))
        else:
            component["spec"] = name
    if not clean(component.get("standardCode")):
        component["standardCode"] = "GB/T 2851/2861（参考）" if category in ("guide", "fastener", "spring") else "企标（参考）"
    if not clean(component.get("material")):
        component["material"] = {"guide": "20# 渗碳", "spring": "65Mn", "fastener": "12.9 级",
                                 "plate": "45#", "die": "Cr12MoV", "punch": "Cr12MoV"}.get(category, "45#")
    if not clean(component.get("hardness")):
        component["hardness"] = {"guide": "HRC58-62", "spring": "HRC45-50", "plate": "HRC28-32",
                                 "die": "HRC60-62", "punch": "HRC60-62"}.get(category, "—")
    if not clean(component.get("fit")):
        component["fit"] = {"guide-post": "H7/g6", "guide-bushing": "H7/r6", "return-pin": "H7/g6",
                            "ejector-pin": "H7/g6", "dowel": "H7/m6", "screw": "6H/6g"}.get(role, "—")
    component["dataQuality"] = clean(component.get("dataQuality")) or clean(data_quality)
    return component


def feature(kind, x=0.0, y=0.0, diameter=None, width=None, length=None, depth=None,
            tolerance="", fit="", purpose="", standard="", side="", through=False, extra=None):
    record = {
        "kind": clean(kind),
        "positionMm": [round_number(x, 3), round_number(y, 3)],
        "diameterMm": round_number(diameter, 3) if diameter is not None else None,
        "widthMm": round_number(width, 3) if width is not None else None,
        "lengthMm": round_number(length, 3) if length is not None else None,
        "depthMm": round_number(depth, 3) if depth is not None else None,
        "tolerance": clean(tolerance),
        "fit": clean(fit),
        "purpose": clean(purpose),
        "standard": clean(standard),
        "through": bool(through),
    }
    if side:
        record["side"] = clean(side)
    if isinstance(extra, dict):
        record.update(extra)
    return record


def plate_feature_list(plate):
    """
    把加工计划板件的 holes/counterbores/threads/pockets/openings 展开成逐条特征
    kind 取 through / counterbore / thread / dowel / guide / opening / pocket / cooling / ejector
    """
    features = []
    plate_id = clean(plate.get("id"))
    role = clean(plate.get("role"))
    for hole in plate.get("holes") or []:
        if not isinstance(hole, dict):
            continue
        kind = clean(hole.get("kind")) or "through"
        mapped = "guide" if "guide" in kind or "bushing" in kind else ("dowel" if "dowel" in kind else ("ejector" if "eject" in kind else "through"))
        fit = hole.get("fit") or {"guide-press": "H7/r6", "bushing-press": "H7/r6",
                                  "dowel-press": "H7/m6"}.get(kind, "")
        features.append(feature(mapped, hole.get("xMm"), hole.get("yMm"),
                                diameter=hole.get("diameterMm"), depth=hole.get("depthMm"),
                                tolerance=hole.get("tolerance") or ("H7" if fit else ""), fit=fit,
                                purpose=hole.get("purpose") or kind,
                                standard=hole.get("standard") or ("GB/T 1800.2 / ISO 286-2" if fit else "GB/T 1804-m"),
                                through=hole.get("through", True), extra={"sourceKind": kind, "plateId": plate_id}))
    for bore in plate.get("counterbores") or []:
        if not isinstance(bore, dict):
            continue
        features.append(feature("counterbore", bore.get("xMm"), bore.get("yMm"),
                                diameter=bore.get("diameterMm"), depth=bore.get("depthMm"),
                                tolerance=bore.get("tolerance") or "H12", fit="沉孔",
                                purpose=bore.get("kind") or "沉头孔", standard="GB/T 152.3",
                                side=bore.get("side"), extra={"plateId": plate_id}))
    for thread in plate.get("threads") or []:
        if not isinstance(thread, dict):
            continue
        features.append(feature("thread", thread.get("xMm"), thread.get("yMm"),
                                diameter=thread.get("diameterMm"), depth=thread.get("depthMm"),
                                tolerance="6H", fit="螺纹",
                                purpose=thread.get("kind") or "螺纹孔",
                                standard=thread.get("standard") or "GB/T 197 / ISO 965-1",
                                side=thread.get("side"), extra={"plateId": plate_id}))
    for pocket in plate.get("pockets") or []:
        if not isinstance(pocket, dict):
            continue
        features.append(feature("pocket", pocket.get("xMm"), pocket.get("yMm"),
                                width=pocket.get("wMm"), length=pocket.get("lMm"),
                                depth=pocket.get("depthMm"), tolerance="H12", fit="开框",
                                purpose=pocket.get("kind") or "开框",
                                through=pocket.get("through", False), extra={"plateId": plate_id}))
    for opening in plate.get("openings") or []:
        if not isinstance(opening, dict):
            continue
        points = opening.get("points") if isinstance(opening.get("points"), list) else []
        xs = [finite(point[0]) for point in points if isinstance(point, (list, tuple)) and len(point) >= 2]
        ys = [finite(point[1]) for point in points if isinstance(point, (list, tuple)) and len(point) >= 2]
        features.append(feature("opening", (min(xs) + max(xs)) / 2.0 if xs else 0.0,
                                (min(ys) + max(ys)) / 2.0 if ys else 0.0,
                                width=(max(xs) - min(xs)) if xs else None,
                                length=(max(ys) - min(ys)) if ys else None,
                                tolerance=opening.get("tolerance") or "±0.05",
                                fit="异形开口", purpose=opening.get("kind") or "异形开口",
                                standard="配作", extra={"plateId": plate_id, "points": points,
                                                         "clearanceMm": opening.get("clearanceMm")}))
    return features


def feature_summary(features):
    summary = {}
    for item in features or []:
        kind = clean(item.get("kind")) or "other"
        summary[kind] = summary.get(kind, 0) + 1
    return {"total": len(features or []), "byKind": summary}


def attach_plan_features(plan):
    """
    给 machining-plan / forming-plan 的板件补 features[]、featureCounts 与 detailFeatureSummary
    """
    if not isinstance(plan, dict):
        return plan
    all_features = []
    for plate in plan.get("plates") or []:
        if not isinstance(plate, dict):
            continue
        features = plate_feature_list(plate)
        counts = {}
        for item in features:
            counts[item["kind"]] = counts.get(item["kind"], 0) + 1
        plate["features"] = features
        plate["featureCounts"] = counts
        plate["featureTotal"] = len(features)
        all_features.extend(features)
    insert = plan.get("dieInsert") if isinstance(plan.get("dieInsert"), dict) else None
    if insert:
        features = plate_feature_list(insert)
        counts = {}
        for item in features:
            counts[item["kind"]] = counts.get(item["kind"], 0) + 1
        insert["features"] = features
        insert["featureCounts"] = counts
        insert["featureTotal"] = len(features)
        all_features.extend(features)
    plan["detailFeatureSummary"] = feature_summary(all_features)
    plan["detailFeatureTotal"] = len(all_features)
    return plan


def component_metadata_list(components):
    """BOM/装配报告用：标准件与工作件元数据摘要"""
    rows = []
    for component in components or []:
        if not isinstance(component, dict):
            continue
        default_metadata(component)
        rows.append({
            "id": clean(component.get("id")),
            "name": clean(component.get("name")),
            "role": clean(component.get("role")),
            "category": clean(component.get("category")),
            "code": clean(component.get("code")),
            "spec": clean(component.get("spec")),
            "standard": clean(component.get("standardCode")),
            "material": clean(component.get("material")),
            "hardness": clean(component.get("hardness")),
            "fit": clean(component.get("fit")),
            "dataQuality": clean(component.get("dataQuality")),
            "massG": component.get("massG"),
            "isStandard": bool(component.get("standard")),
        })
    return rows
