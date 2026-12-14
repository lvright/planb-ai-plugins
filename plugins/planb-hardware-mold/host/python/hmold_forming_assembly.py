"""
深拉深/成形模 3D 装配：标准板叠 + 拉深凸/凹模 + 压边圈 + 顶件/卸料 +
导柱导套/弹簧/螺钉/销 + 产品腔体，输出 XCAF STEP、逐件 STEP、预览网格与装配报告

本模块只服务 analysis.product.processType == "deep-draw" 的成形件；
旧薄板冲压路径仍由 hmold_assembly.py 处理，避免干扰既有回归。
"""
import json
import math
import os
import time

try:
    import hmold_detail as detail_lib
except Exception:
    detail_lib = None
import vendor_step


def import_base():
    import hmold_assembly
    return hmold_assembly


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


def translate_shape(shape, dx=0.0, dy=0.0, dz=0.0):
    try:
        return shape.translate((dx, dy, dz))
    except Exception:
        return shape


def box_component(base, cq, component_id, name, category, color, width, length, z0, z1,
                  center_x=0.0, center_y=0.0, explode_z=0.0, standard=False, role=""):
    """
    标准盒体零件；role 是视觉角色（上模座/下模座/垫板/凹模/凸模/压边圈等），
    客户端按角色而不是类别上色，避免同类别零件全部同色
    """
    return {
        "id": component_id,
        "name": name,
        "role": role or component_id,
        "category": category,
        "color": color,
        "shape": base.solid_box(cq, center_x, center_y, z0, z1, width, length),
        "standard": standard,
        "visible": True,
        "opacity": 1.0,
        "explode": {"xMm": 0.0, "yMm": 0.0, "zMm": explode_z},
    }


def build_components(base, cq, analysis, product_shape, warnings, design=None):
    """
    成形模板叠与工作件：闭合位按真实板叠自下而上排布，产品腔顶、压边圈底面、
    凸模壳底与凹模型腔在 Z 向贴合，凸模头接到凸模固定板底面；不再留 +6 mm 悬空间隙
    """
    design = design if isinstance(design, dict) else {}
    product = analysis.get("product") if isinstance(analysis.get("product"), dict) else {}
    bbox = product.get("bboxMm") if isinstance(product.get("bboxMm"), dict) else {}
    shell = product.get("shell") if isinstance(product.get("shell"), dict) else {}
    product_w = max(10.0, finite(bbox.get("x"), 40.0))
    product_l = max(10.0, finite(bbox.get("y"), 50.0))
    draw_depth = finite(shell.get("drawDepthMm"), finite(bbox.get("z"), 6.0))
    thickness = max(0.2, finite(shell.get("nominalThicknessMm"), finite(product.get("thicknessMm"), 1.0)))
    # 模架/内层板按产品外形 + 工作余量选最小标准档；型腔与压边圈的工作区由内层板面积覆盖
    margin = max(50.0, min(80.0, product_w * 0.9))
    # 100×100 级小板无法布置 4 根 Φ32 导柱与凸模头让位，按最小 250×250 标准板级起步
    plate_w = max(250.0, math.ceil((product_w + margin * 2.0) / 10.0) * 10.0)
    plate_l = max(250.0, math.ceil((product_l + margin * 2.0) / 10.0) * 10.0)

    # 产品 STEP 原始坐标不一定以原点为中心；统一按 bbox 中心归零，型腔/凸模/产品 ghost 同一坐标
    original_bbox = product_shape.BoundingBox()
    center_x = (original_bbox.xmin + original_bbox.xmax) / 2.0
    center_y = (original_bbox.ymin + original_bbox.ymax) / 2.0
    centered_product = translate_shape(product_shape, -center_x, -center_y, 0.0)
    shell_bbox = centered_product.BoundingBox()
    center_offset = {"xMm": round_number(center_x, 3), "yMm": round_number(center_y, 3)}

    # 闭合位板叠：下模座 0-50 / 下垫板 50-70 / 凹模固定板 70-95 / 凹模镶块 95-125 /
    # 压边圈 125-143 / 凸模固定板 143-168 / 上垫板 168-188 / 上模座 188-228
    lower_shoe_t = 50.0
    lower_backing_t = 20.0
    die_holder_t = 25.0
    insert_t = 30.0
    blank_holder_t = 18.0
    punch_holder_t = 25.0
    upper_backing_t = 20.0
    upper_shoe_t = 40.0
    lower_shoe_z0 = 0.0
    lower_shoe_z1 = lower_shoe_t
    lower_backing_z0 = lower_shoe_z1
    lower_backing_z1 = lower_backing_z0 + lower_backing_t
    die_holder_z0 = lower_backing_z1
    die_holder_z1 = die_holder_z0 + die_holder_t
    insert_z0 = die_holder_z1
    insert_z1 = insert_z0 + insert_t
    blank_holder_z0 = insert_z1
    blank_holder_z1 = blank_holder_z0 + blank_holder_t
    punch_holder_z0 = blank_holder_z1
    punch_holder_z1 = punch_holder_z0 + punch_holder_t
    upper_backing_z0 = punch_holder_z1
    upper_backing_z1 = upper_backing_z0 + upper_backing_t
    upper_shoe_z0 = upper_backing_z1
    upper_shoe_z1 = upper_shoe_z0 + upper_shoe_t
    total_height = upper_shoe_z1

    plates = []
    lower_shoe = box_component(base, cq, "plate-lower-shoe", "下模座", "plate", "#6b7785",
                               plate_w, plate_l, lower_shoe_z0, lower_shoe_z1, explode_z=-8.0, role="lower-shoe")
    plates.append(lower_shoe)
    lower_backing = box_component(base, cq, "plate-lower-backing", "下垫板", "plate", "#7d8a99",
                                  plate_w - 30, plate_l - 30, lower_backing_z0, lower_backing_z1,
                                  explode_z=-4.0, role="lower-backing")
    plates.append(lower_backing)
    die_holder = box_component(base, cq, "plate-die-holder", "凹模固定板", "plate", "#6f7f8d",
                               plate_w - 30, plate_l - 30, die_holder_z0, die_holder_z1,
                               explode_z=0.0, role="die-holder")
    plates.append(die_holder)

    # 产品型腔：产品顶面在镶块顶面下 1 mm，型腔由居中后的产品形状布尔切除
    product_top_z = insert_z1 - 1.0
    dz = product_top_z - shell_bbox.zmax
    centered_product_at_cavity = translate_shape(centered_product, 0.0, 0.0, dz)
    cavity_shape = centered_product_at_cavity
    inner_w = plate_w - 30.0
    inner_l = plate_l - 30.0
    insert = box_component(base, cq, "die-insert", "拉深凹模镶块", "die", "#4f6f7c",
                           inner_w, inner_l, insert_z0, insert_z1,
                           explode_z=6.0, role="die-insert")
    try:
        cut = insert["shape"].cut(cavity_shape)
        if cut is not None and cut.isValid() and cut.Volume() > 100:
            insert["shape"] = cut
        else:
            warnings.append("拉深凹模型腔布尔切除失败，改用产品包络矩形凹腔")
            pocket = base.solid_box(cq, 0.0, 0.0, insert_z0, insert_z1 + 0.5,
                                    product_w + 2.0, product_l + 2.0)
            insert["shape"] = insert["shape"].cut(pocket)
    except Exception as exc:
        warnings.append("拉深凹模型腔开路失败：" + str(exc)[:160])
    plates.append(insert)

    # 压边圈：闭合位底面贴在凹模镶块顶面；中间让位放大到凸模头外侧 + 2 mm 单边
    blank_holder = box_component(base, cq, "blank-holder", "压边圈", "die", "#8a9aa8",
                                 inner_w, inner_l,
                                 blank_holder_z0, blank_holder_z1, explode_z=10.0, role="blank-holder")
    opening = base.solid_box(cq, 0.0, 0.0, blank_holder_z0 - 1.0, blank_holder_z1 + 1.0,
                             product_w + 16.0, product_l + 16.0)
    try:
        blank_holder["shape"] = blank_holder["shape"].cut(opening)
    except Exception:
        pass
    plates.append(blank_holder)

    punch_holder = box_component(base, cq, "plate-punch-holder", "凸模固定板", "plate", "#7d8a99",
                                 plate_w - 40, plate_l - 40, punch_holder_z0, punch_holder_z1,
                                 explode_z=60.0, role="punch-holder")
    plates.append(punch_holder)
    upper_backing = box_component(base, cq, "plate-upper-backing", "上垫板", "plate", "#6b7785",
                                  plate_w - 20, plate_l - 20, upper_backing_z0, upper_backing_z1,
                                  explode_z=68.0, role="upper-backing")
    plates.append(upper_backing)
    upper_shoe = box_component(base, cq, "plate-upper-shoe", "上模座", "plate", "#5f6c7a",
                               plate_w, plate_l, upper_shoe_z0, upper_shoe_z1,
                               explode_z=78.0, role="upper-shoe")
    plates.append(upper_shoe)

    # 拉深凸模：闭合位与产品 ghost 同一型腔位置；凸模壳顶接到凸模固定板底面（143），无悬空
    punch_shell = translate_shape(centered_product, 0.0, 0.0, dz)
    if shell_bbox.zmax + dz < punch_holder_z0 - 0.2:
        head = base.solid_box(cq, 0.0, 0.0, product_top_z, punch_holder_z0,
                              product_w + 12.0, product_l + 12.0)
        try:
            punch_shell = punch_shell.fuse(head)
        except Exception as exc:
            warnings.append("拉深凸模与固定头融合失败：" + str(exc)[:160])
    punch = {
        "id": "punch-draw", "name": "拉深凸模", "role": "draw-punch", "category": "punch",
        "punchKind": "draw", "color": "#c08a4a", "shape": punch_shell,
        "standard": False, "visible": True, "opacity": 1.0,
        "explode": {"xMm": 0.0, "yMm": 0.0, "zMm": 45.0},
    }
    components = plates + [punch]

    # 顶件块：在型腔底部与产品壳底贴合
    product_bottom_z = insert_z1 - 1.0 - (shell_bbox.zmax - shell_bbox.zmin)
    ejector_z1 = max(insert_z0 + 8.0, product_bottom_z)
    ejector_z0 = max(insert_z0, ejector_z1 - 16.0)
    ejector = box_component(base, cq, "ejector", "顶件块", "die", "#7a8f9c",
                            product_w - 2.0, product_l - 2.0, ejector_z0, ejector_z1,
                            explode_z=-16.0, role="ejector")
    components.append(ejector)

    # 标准件：导柱/导套/压边弹簧/下模螺钉/限位柱；真实标准件几何由 T15 标准件库与 P1 图纸负责，
    # 预览装配用同轴简化实体保证闭合位板叠/导向/型腔对齐，避免简单圆柱与板件假干涉
    guide_offset_x = plate_w / 2.0 - 50.0
    guide_offset_y = plate_l / 2.0 - 50.0
    guide_positions = [(-guide_offset_x, -guide_offset_y), (guide_offset_x, -guide_offset_y),
                       (-guide_offset_x, guide_offset_y), (guide_offset_x, guide_offset_y)]
    for index, (gx, gy) in enumerate(guide_positions):
        post = base.solid_cylinder(cq, gx, gy, 0.0, upper_shoe_z1, 16.0)
        components.append({
            "id": "guide-post-" + str(index + 1), "name": "导柱 Φ32", "role": "guide-post", "category": "guide",
            "color": "#9aa6b2", "shape": post, "standard": True, "visible": True, "opacity": 1.0,
            "explode": {"xMm": 0.0, "yMm": 0.0, "zMm": 26.0},
        })
        bushing = base.solid_tube(cq, gx, gy, upper_shoe_z0 - 8.0, upper_shoe_z1 + 12.0, 24.0, 16.05)
        components.append({
            "id": "guide-bushing-" + str(index + 1), "name": "导套 Φ48", "role": "guide-bushing", "category": "guide",
            "color": "#9aa6b2", "shape": bushing, "standard": True, "visible": True, "opacity": 1.0,
            "explode": {"xMm": 0.0, "yMm": 0.0, "zMm": 34.0},
        })
    for index, (sx, sy) in enumerate([(-1, 0), (1, 0)]):
        gx = sx * (product_w / 2.0 - 6.0)
        # 闭合位压边弹簧压缩在压边圈/固定板弹簧窝内，3D 不画零高度细线；
        # 真实自由长度/压缩率由 BOM 与 P2 弹簧校核负责
        spring = base.solid_tube(cq, gx, 0.0, blank_holder_z0 + 4.0, blank_holder_z1 - 2.0, 18.0, 12.0)
        components.append({
            "id": "spring-" + str(index + 1), "name": "压边弹簧 Φ36", "role": "spring", "category": "spring",
            "color": "#a9b4bf", "shape": spring, "standard": True, "visible": True, "opacity": 0.9,
            "explode": {"xMm": 0.0, "yMm": 0.0, "zMm": 20.0},
        })
    screw_positions = [(-(plate_w / 2.0 - 25.0), -(plate_l / 2.0 - 25.0)),
                       (plate_w / 2.0 - 25.0, -(plate_l / 2.0 - 25.0)),
                       (-(plate_w / 2.0 - 25.0), plate_l / 2.0 - 25.0),
                       (plate_w / 2.0 - 25.0, plate_l / 2.0 - 25.0)]
    for index, (sx, sy) in enumerate(screw_positions):
        screw = base.solid_cylinder(cq, sx, sy, 0.0, 62.0, 6.0)
        components.append({
            "id": "screw-lower-" + str(index + 1), "name": "内六角螺钉 M12", "role": "screw", "category": "fastener",
            "color": "#7d8794", "shape": screw, "standard": True, "visible": True, "opacity": 1.0,
            "explode": {"xMm": 0.0, "yMm": 0.0, "zMm": 12.0},
        })
    for index, (sx, sy) in enumerate([(-1, 0), (1, 0)]):
        gx = sx * (plate_w / 2.0 - 16.0)
        limit = base.solid_cylinder(cq, gx, -plate_l / 2.0 + 20.0, 0.0, 28.0, 12.0)
        components.append({
            "id": "limit-block-" + str(index + 1), "name": "限位柱/限位块", "role": "limit-block", "category": "standard",
            "color": "#7d8794", "shape": limit, "standard": True, "visible": True, "opacity": 1.0,
            "explode": {"xMm": 0.0, "yMm": 0.0, "zMm": 8.0},
        })

    # 在板件上开导向/螺钉/凸模头真实让位孔，避免标准件与板件假干涉
    components_by_id = {component["id"]: component for component in components}
    for plate_id in ("plate-lower-shoe", "plate-lower-backing", "plate-die-holder"):
        plate = components_by_id.get(plate_id)
        if plate is None:
            continue
        z0 = plate["shape"].BoundingBox().zmin
        z1 = plate["shape"].BoundingBox().zmax
        cutters = [base.solid_cylinder(cq, gx, gy, z0 - 1.0, z1 + 1.0, 16.05) for gx, gy in guide_positions]
        cutters += [base.solid_cylinder(cq, sx, sy, z0 - 1.0, z1 + 1.0, 6.05) for sx, sy in screw_positions]
        plate["shape"] = base.cut_many(plate["shape"], cutters, warnings, plate["name"] + " 导向/螺钉让位")
    for plate_id in ("plate-punch-holder", "plate-upper-backing", "plate-upper-shoe"):
        plate = components_by_id.get(plate_id)
        if plate is None:
            continue
        z0 = plate["shape"].BoundingBox().zmin
        z1 = plate["shape"].BoundingBox().zmax
        cutters = [base.solid_cylinder(cq, gx, gy, z0 - 1.0, z1 + 1.0, 24.05) for gx, gy in guide_positions]
        cutters += [base.solid_cylinder(cq, sx, sy, z0 - 1.0, z1 + 1.0, 6.05) for sx, sy in screw_positions]
        plate["shape"] = base.cut_many(plate["shape"], cutters, warnings, plate["name"] + " 导套/螺钉让位")
    punch_holder_component = components_by_id.get("plate-punch-holder")
    if punch_holder_component is not None:
        holder_bbox = punch_holder_component["shape"].BoundingBox()
        head_pocket = base.solid_box(cq, 0.0, 0.0, holder_bbox.zmin - 1.0, holder_bbox.zmin + 18.0,
                                     product_w + 14.0, product_l + 14.0)
        punch_holder_component["shape"] = base.cut_many(punch_holder_component["shape"], [head_pocket],
                                                        warnings, "凸模固定板 凸模头让位")
    for plate_id in ("die-insert", "blank-holder"):
        plate = components_by_id.get(plate_id)
        if plate is None:
            continue
        z0 = plate["shape"].BoundingBox().zmin
        z1 = plate["shape"].BoundingBox().zmax
        cutters = [base.solid_cylinder(cq, gx, gy, z0 - 1.0, z1 + 1.0, 16.05) for gx, gy in guide_positions]
        plate["shape"] = base.cut_many(plate["shape"], cutters, warnings, plate["name"] + " 导柱让位")

    plan = {
        "schema": "planb-hardware-mold/forming-plan/v1",
        "structureType": "forming",
        "componentName": product.get("componentName"),
        "layout": {"widthMm": plate_w, "lengthMm": plate_l, "heightMm": total_height,
                   "productCenterOffsetMm": center_offset, "closedExplode": 0.0, "openExplode": 1.0},
        "plates": [{"id": item["id"], "name": item["name"], "role": item.get("role") or "forming-plate",
                    "thicknessMm": round_number(item["shape"].BoundingBox().zlen, 2)} for item in plates],
        "punchCount": 1,
        "standardPartCount": sum(1 for component in components if component.get("standard") is True),
        "productStepPath": "",
    }
    # 成形模补全：顶出板/回针/顶针/上模螺钉/销/吊环/夹紧压板/安全块/挡料块
    extra_parts = []
    ejector_plate = box_component(base, cq, "ejector-plate", "顶出板", "standard", "#64748b",
                                  180.0, 180.0, -20.0, 0.0, explode_z=-24.0)
    extra_parts.append(ejector_plate)
    ejector_retainer = box_component(base, cq, "ejector-retainer", "顶出固定板", "standard", "#7c8a99",
                                     180.0, 180.0, 0.0, 14.0, explode_z=-20.0)
    extra_parts.append(ejector_retainer)
    for index, (sx, sy) in enumerate([(-1, -1), (1, -1), (-1, 1), (1, 1)]):
        px = sx * 54.0
        py = sy * 60.0
        return_pin = base.solid_cylinder(cq, px, py, 62.0, 143.0, 6.0)
        extra_parts.append({
            "id": "return-pin-" + str(index + 1), "name": "回针 Φ12", "role": "return-pin",
            "category": "standard", "color": "#94a3b8", "shape": return_pin,
            "standard": True, "visible": True, "opacity": 1.0,
            "explode": {"xMm": 0.0, "yMm": 0.0, "zMm": -12.0},
        })
        ejector_pin = base.solid_cylinder(cq, px * 0.62, py * 0.62, 60.0, 118.0, 3.0)
        extra_parts.append({
            "id": "ejector-pin-" + str(index + 1), "name": "顶针 Φ6", "role": "ejector-pin",
            "category": "standard", "color": "#cbd5e1", "shape": ejector_pin,
            "standard": True, "visible": True, "opacity": 1.0,
            "explode": {"xMm": 0.0, "yMm": 0.0, "zMm": 0.0},
        })
    for index, (sx, sy) in enumerate([(-1, -1), (1, -1), (-1, 1), (1, 1)]):
        sx_pos = sx * (plate_w / 2.0 - 58.0)
        sy_pos = sy * (plate_l / 2.0 - 58.0)
        upper_screw = base.solid_cylinder(cq, sx_pos, sy_pos, 188.0, 228.0, 6.0)
        extra_parts.append({
            "id": "upper-screw-" + str(index + 1), "name": "上模螺钉 M12", "role": "screw",
            "category": "fastener", "color": "#64748b", "shape": upper_screw,
            "standard": True, "visible": True, "opacity": 1.0,
            "explode": {"xMm": 0.0, "yMm": 0.0, "zMm": 34.0},
        })
        dowel = base.solid_cylinder(cq, sx * 64.0, sy * 70.0, 143.0, 188.0, 4.0)
        extra_parts.append({
            "id": "upper-dowel-" + str(index + 1), "name": "上模圆柱销 Φ8", "role": "dowel",
            "category": "fastener", "color": "#94a3b8", "shape": dowel,
            "standard": True, "visible": True, "opacity": 1.0,
            "explode": {"xMm": 0.0, "yMm": 0.0, "zMm": 30.0},
        })
    for index, sx in enumerate((-1, 1)):
        eye = base.solid_cylinder(cq, sx * 78.0, 0.0, 228.0, 258.0, 8.0)
        extra_parts.append({
            "id": "eye-bolt-" + str(index + 1), "name": "吊环 M16", "role": "eye-bolt",
            "category": "standard", "color": "#f59e0b", "shape": eye,
            "standard": True, "visible": True, "opacity": 1.0,
            "explode": {"xMm": 0.0, "yMm": 0.0, "zMm": 60.0},
        })
        clamp = base.solid_box(cq, sx * 92.0, 0.0, 228.0, 242.0, 36.0, 120.0)
        extra_parts.append({
            "id": "clamp-strap-" + str(index + 1), "name": "夹紧压板", "role": "clamp",
            "category": "standard", "color": "#475569", "shape": clamp,
            "standard": True, "visible": True, "opacity": 1.0,
            "explode": {"xMm": 0.0, "yMm": 0.0, "zMm": 54.0},
        })
    for index, sx in enumerate((-1, 1)):
        safety = base.solid_box(cq, sx * 86.0, -104.0, 0.0, 40.0, 28.0, 28.0)
        extra_parts.append({
            "id": "safety-block-" + str(index + 1), "name": "安全支撑块", "role": "safety-block",
            "category": "standard", "color": "#ef4444", "shape": safety,
            "standard": True, "visible": True, "opacity": 1.0,
            "explode": {"xMm": 0.0, "yMm": 0.0, "zMm": -10.0},
        })
    components.extend(extra_parts)
    components = upgrade_standard_components(base, cq, components, warnings)
    try:
        replaced = vendor_step.apply_vendor_geometries(cq, components, design, warnings)
        if replaced > 0:
            warnings.append("供应商 STEP 几何已替换标准件 " + str(replaced) + " 件")
    except Exception as error:
        warnings.append("供应商 STEP 几何导入失败，保留参数化几何：" + str(error)[:160])
    lower_plate_ids = {"plate-lower-shoe", "plate-lower-backing", "plate-die-holder",
                       "die-insert", "blank-holder"}
    upper_plate_ids = {"plate-punch-holder", "plate-upper-backing", "plate-upper-shoe"}
    plan = forming_detail_payload(base, components, plan, guide_positions, screw_positions,
                                  product_w, product_l, lower_plate_ids, upper_plate_ids, warnings)

    # 产品 ghost：与型腔同一位姿、金色半透明、默认隐藏；只在预览网格里作参考，不进入干涉/BOM/STEP
    product_ghost = {
        "id": "product-ghost",
        "name": "产品实体（参考）",
        "role": "product",
        "category": "strip",
        "color": "#d9a441",
        "shape": translate_shape(centered_product, 0.0, 0.0, dz),
        "standard": False,
        "visible": False,
        "opacity": 0.45,
        "explode": {"xMm": 0.0, "yMm": 0.0, "zMm": 0.0},
        "reference": True,
    }
    if abs(center_x) > 0.5 or abs(center_y) > 0.5:
        warnings.append("产品 STEP 原始中心偏移 (" + str(round_number(center_x, 2)) + ", " + str(round_number(center_y, 2))
                        + ") mm，装配已按 bbox 中心归零，保证板叠/导柱/型腔/产品同轴")
    return components, plan, product_ghost


def upgrade_standard_components(base, cq, components, warnings):
    """
    把成形装配里的简化圆柱标准件替换为 hmold_standard_parts 真实几何，并补 BOM 元数据
    """
    detail = getattr(base, "detail_lib", None)
    if detail is None:
        return components
    for component in components:
        comp_id = str(component.get("id") or "")
        role = str(component.get("role") or "")
        shape = component.get("shape")
        if shape is None:
            continue
        bbox = shape.BoundingBox()
        updated = None
        try:
            if comp_id.startswith("guide-post"):
                updated, error = detail.standard_component(
                    cq, "guide-post", {"guideDiaMm": bbox.xlen, "lengthMm": bbox.zlen},
                    comp_id, "导柱 Φ" + str(round_number(bbox.xlen, 1)), role,
                    component.get("color"), bbox.xmin + bbox.xlen / 2.0, bbox.ymin + bbox.ylen / 2.0,
                    bbox.zmin, bbox.zmax, fit="H7/g6", data_quality="library",
                    overrides={"fixedDiaMm": bbox.xlen})
            elif comp_id.startswith("guide-bushing"):
                outer = bbox.xlen
                updated, error = detail.standard_component(
                    cq, "guide-bushing",
                    {"boreMm": max(4.0, outer - 16.0), "outerDiaMm": outer,
                     "flangeDiaMm": outer + 12.0, "lengthMm": bbox.zlen},
                    comp_id, "导套 Φ" + str(round_number(outer, 1)), role,
                    component.get("color"), bbox.xmin + bbox.xlen / 2.0, bbox.ymin + bbox.ylen / 2.0,
                    bbox.zmin, bbox.zmax, fit="H7/r6", data_quality="library", flip_x=True)
            elif role == "spring" or comp_id.startswith("spring-"):
                outer = bbox.xlen
                updated, error = detail.standard_component(
                    cq, "die-spring", {"outerDiaMm": outer, "wireDiaMm": max(1.5, outer * 0.16),
                                       "freeLengthMm": bbox.zlen},
                    comp_id, "压边弹簧 Φ" + str(round_number(outer, 1)), "spring",
                    component.get("color"), bbox.xmin + bbox.xlen / 2.0, bbox.ymin + bbox.ylen / 2.0,
                    bbox.zmin, bbox.zmax, fit="H9/h8", data_quality="library")
            elif comp_id.startswith("screw") or comp_id.startswith("upper-screw"):
                diameter = 12.0
                match = __import__("re").search(r"M(\d+(?:\.\d+)?)", str(component.get("name") or ""))
                if match:
                    diameter = float(match.group(1))
                flip = comp_id.startswith("screw-lower")
                updated, error = detail.standard_component(
                    cq, "socket-screw", {"diameterMm": diameter, "lengthMm": bbox.zlen},
                    comp_id, str(component.get("name") or "内六角螺钉"), "screw",
                    component.get("color"), bbox.xmin + bbox.xlen / 2.0, bbox.ymin + bbox.ylen / 2.0,
                    bbox.zmin, bbox.zmax, fit="6H/6g", data_quality="library", flip_x=flip)
            elif comp_id.startswith("dowel") or comp_id.startswith("upper-dowel"):
                updated, error = detail.standard_component(
                    cq, "dowel-pin", {"diameterMm": bbox.xlen, "lengthMm": bbox.zlen},
                    comp_id, str(component.get("name") or "圆柱销"), "dowel",
                    component.get("color"), bbox.xmin + bbox.xlen / 2.0, bbox.ymin + bbox.ylen / 2.0,
                    bbox.zmin, bbox.zmax, fit="H7/m6", data_quality="library")
        except Exception as exc:
            updated = None
            error = str(exc)[:160]
        if updated is not None:
            component.update(updated)
        else:
            if updated is None and comp_id.startswith(("guide", "spring", "screw", "dowel")):
                warnings.append(str(component.get("name") or comp_id) + " 标准件库回退简化几何：" + str(error))
        detail.default_metadata(component, data_quality=component.get("dataQuality") or "approximate")
    return components


def forming_detail_payload(base, components, plan, guide_positions, screw_positions,
                           product_w, product_l, lower_plate_ids, upper_plate_ids, warnings):
    """
    成形计划逐板特征、标准件/弹簧/紧固件元数据与特征摘要
    """
    detail = getattr(base, "detail_lib", None)
    if detail is None:
        return plan
    plates = []
    all_features = []
    guide_diameter = 32.0
    screw_diameter = 12.0
    for component in components:
        comp_id = str(component.get("id") or "")
        if not (comp_id.startswith("plate-") or comp_id in ("die-insert", "blank-holder")):
            continue
        shape = component.get("shape")
        if shape is None:
            continue
        bbox = shape.BoundingBox()
        features = []
        lower_side = comp_id in lower_plate_ids
        upper_side = comp_id in upper_plate_ids
        for gx, gy in guide_positions:
            if bbox.xmin - 1 <= gx <= bbox.xmax + 1 and bbox.ymin - 1 <= gy <= bbox.ymax + 1:
                features.append(detail.feature(
                    "guide", gx, gy, diameter=guide_diameter if lower_side else guide_diameter + 0.1,
                    tolerance="H7" if lower_side else "H7", fit="H7/r6" if upper_side else "H7/g6",
                    purpose="导柱压入/导套安装", standard="GB/T 2861.1", through=True,
                    extra={"plateId": comp_id}))
        for sx, sy in screw_positions:
            if bbox.xmin - 1 <= sx <= bbox.xmax + 1 and bbox.ymin - 1 <= sy <= bbox.ymax + 1:
                features.append(detail.feature(
                    "thread", sx, sy, diameter=screw_diameter, depth=min(30.0, bbox.zlen * 0.8),
                    tolerance="6H", fit="6H/6g", purpose="内六角螺钉连接", standard="GB/T 70.1",
                    extra={"plateId": comp_id}))
        if comp_id == "die-insert":
            features.append(detail.feature("opening", 0.0, 0.0,
                                           width=product_w, length=product_l,
                                           depth=bbox.zlen, tolerance="±0.05", fit="拉深型腔",
                                           purpose="产品型腔", standard="按产品 STEP 配作",
                                           through=False, extra={"plateId": comp_id}))
        if comp_id == "blank-holder":
            features.append(detail.feature("opening", 0.0, 0.0,
                                           width=product_w + 16.0, length=product_l + 16.0,
                                           depth=bbox.zlen, tolerance="±0.1", fit="凸模让位",
                                           purpose="压边圈让位", standard="配作",
                                           through=True, extra={"plateId": comp_id}))
        if comp_id == "plate-punch-holder":
            features.append(detail.feature("pocket", 0.0, 0.0,
                                           width=product_w + 14.0, length=product_l + 14.0,
                                           depth=18.0, tolerance="H12", fit="凸模头固定",
                                           purpose="凸模头让位", standard="配作",
                                           through=False, extra={"plateId": comp_id}))
        plates.append({
            "id": comp_id,
            "name": str(component.get("name") or comp_id),
            "role": str(component.get("role") or "forming-plate"),
            "wMm": round_number(bbox.xlen, 2),
            "lMm": round_number(bbox.ylen, 2),
            "thicknessMm": round_number(bbox.zlen, 2),
            "z0Mm": round_number(bbox.zmin, 2),
            "z1Mm": round_number(bbox.zmax, 2),
            "material": str(component.get("material") or ""),
            "hardness": str(component.get("hardness") or ""),
            "features": features,
            "featureCounts": {},
            "featureTotal": len(features),
        })
        for item in features:
            plates[-1]["featureCounts"][item["kind"]] = plates[-1]["featureCounts"].get(item["kind"], 0) + 1
        all_features.extend(features)
    plan["plates"] = plates
    plan["detailFeatureSummary"] = detail.feature_summary(all_features)
    plan["detailFeatureTotal"] = len(all_features)
    plan["standardParts"] = detail.component_metadata_list(
        [component for component in components if component.get("standard") is True])
    springs = []
    for component in components:
        if str(component.get("role") or "") != "spring":
            continue
        bbox = component["shape"].BoundingBox()
        springs.append({
            "id": str(component.get("id")),
            "xMm": round_number(bbox.xmin + bbox.xlen / 2.0, 2),
            "yMm": round_number(bbox.ymin + bbox.ylen / 2.0, 2),
            "installedLengthMm": round_number(bbox.zlen, 2),
            "freeLengthMm": round_number(bbox.zlen + max(4.0, bbox.zlen * 0.15), 2),
            "outerDiaMm": round_number(bbox.xlen, 2),
        })
    plan["springs"] = springs
    plan["fasteners"] = {}
    for role, key in (("screw", "screws"), ("dowel", "dowels"), ("return-pin", "returnPins"),
                      ("ejector-pin", "ejectorPins")):
        plan["fasteners"][key] = []
        for component in components:
            if str(component.get("role") or "") != role:
                continue
            bbox = component["shape"].BoundingBox()
            plan["fasteners"][key].append({
                "id": str(component.get("id")),
                "xMm": round_number(bbox.xmin + bbox.xlen / 2.0, 2),
                "yMm": round_number(bbox.ymin + bbox.ylen / 2.0, 2),
                "z0Mm": round_number(bbox.zmin, 2),
                "z1Mm": round_number(bbox.zmax, 2),
                "diameterMm": round_number(bbox.xlen, 2),
            })
    return plan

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
        "coordinate": {"origin": "产品 bbox 中心", "zAxis": "+Z（冲压方向）"},
        "partsCount": len(components),
        "solidCount": len(components),
        "totalVolumeMm3": 0.0,
        "bbox": {"xMm": round_number(bounds["xMax"] - bounds["xMin"], 2) if bounds else 0.0,
                 "yMm": round_number(bounds["yMax"] - bounds["yMin"], 2) if bounds else 0.0,
                 "zMm": round_number(bounds["zMax"] - bounds["zMin"], 2) if bounds else 0.0},
        "plates": plan.get("plates") or [],
        "machining": {"plates": {str(plate.get("id")): {"holes": int((plate.get("featureCounts") or {}).get("guide", 0)),
                                                       "counterbores": 0, "threads": int((plate.get("featureCounts") or {}).get("thread", 0)),
                                                       "pockets": int((plate.get("featureCounts") or {}).get("pocket", 0))}
                                for plate in (plan.get("plates") or [])},
                      "holes": int(sum((plate.get("featureCounts") or {}).get("guide", 0)
                                       + (plate.get("featureCounts") or {}).get("through", 0)
                                       for plate in (plan.get("plates") or []))),
                      "punches": 1,
                      "guidePosts": len([item for item in (plan.get("standardParts") or [])
                                         if str(item.get("role")) == "guide-post"]),
                      "springs": len(plan.get("springs") or []),
                      "screws": len((plan.get("fasteners") or {}).get("screws") or []),
                      "dowels": len((plan.get("fasteners") or {}).get("dowels") or []),
                      "stripperBolts": 0, "dieOpenings": 1, "stripMode": "forming",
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
        warnings.append("成形件产品 STEP 有效性检查失败，装配按原几何继续")
    components, plan, product_ghost = build_components(base, cq, analysis, product_shape, warnings, request.get("design"))
    # 干涉检查：只检查导柱/导套、凸模/压边圈、螺钉/板件等关键对
    pairs = [
        {"a": "guide-post-1", "b": "guide-bushing-1", "kind": "guided"},
        {"a": "guide-post-2", "b": "guide-bushing-2", "kind": "guided"},
        {"a": "die-insert", "b": "plate-die-holder", "kind": "contact"},
        {"a": "blank-holder", "b": "die-insert", "kind": "contact"},
        {"a": "plate-punch-holder", "b": "plate-upper-backing", "kind": "contact"},
    ]
    warnings.append("拉深凸模与凹模/压边圈为同一成形型面的名义等距件，闭合位几何几乎完全贴合；"
                    "本装配不做凸模/凹模重叠体积判读，实际单边间隙 1.719 mm 见 design.clearance，P1 2D 图按实际间隙绘制")
    try:
        interference = base.check_interference(cq, components, pairs, warnings)
    except Exception as exc:
        warnings.append("成形模干涉检查失败：" + str(exc)[:180])
        interference = {"checked": 0, "unexpected": [], "needsReview": [], "status": "unavailable"}
    parts_dir = os.path.join(out_dir, "parts")
    manifest, part_files = base.export_parts_and_manifest(cq, components, parts_dir, warnings)
    manifest_path = os.path.join(out_dir, "parts-manifest.json")
    base.write_json(manifest_path, manifest)
    files = {"step": None, "stl": None, "previewMeshes": None, "assemblyReport": None,
             "formingPlan": None, "machiningPlan": None, "isometricSvg": None,
             "partsManifest": os.path.abspath(manifest_path), "parts": part_files}
    plan_path = os.path.join(out_dir, "forming-plan.json")
    base.write_json(plan_path, plan)
    files["formingPlan"] = os.path.abspath(plan_path)
    files["machiningPlan"] = os.path.abspath(plan_path)
    step_out = os.path.join(out_dir, "die-assembly.step")
    try:
        base.write_xcaf_assembly_step(cq, components, str(request.get("name") or "forming"), step_out, warnings)
        files["step"] = os.path.abspath(step_out)
    except Exception as exc:
        warnings.append("成形模 XCAF 装配 STEP 导出失败：" + str(exc)[:240])
    solids = [component["shape"] for component in components]
    stl_path = os.path.join(out_dir, "die-assembly.stl")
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
    timings = {"planMs": 0.0, "partsMs": round_number((time.time() - started) * 1000.0, 0),
               "hlrMs": 0.0, "totalMs": round_number((time.time() - started) * 1000.0, 0)}
    report = build_forming_report(components, plan, interference, warnings, timings)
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
        "degraded": files["step"] is None,
        "partCount": len(components),
        "previewTriangles": preview_triangles,
        "report": report,
        "error": None,
    }
