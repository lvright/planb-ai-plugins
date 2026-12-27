"""
成形件（深拉深/冲压壳体）分析：从 STEP 装配中选择目标组件与外壳实体，
输出板厚样本、拉深深度、毛坯估算、孔清单与产品 STEP/预览网格

热仿真/装配 STEP 常用厚壁简化实体，不能直接沿用薄板最小包围尺寸作板厚；
本模块通过面法向射线采样和体积/面积关系给出等效板厚，并把非等均匀壁厚风险
写入 warnings，供 P2 工艺与 P3 仿真桥接明确假设。
"""
import json
import math

import hmold_forming_faces as faces
import os


def finite_number(value, fallback=0.0):
    try:
        number = float(value)
    except (TypeError, ValueError):
        return fallback
    if not math.isfinite(number):
        return fallback
    return number


def round_number(value, digits=3):
    return round(finite_number(value), digits)


def read_json(path):
    if not path or not os.path.isfile(path):
        return None
    try:
        with open(path, "r", encoding="utf-8") as stream:
            return json.load(stream)
    except (OSError, ValueError):
        return None


def write_json(path, payload):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as stream:
        json.dump(payload, stream, ensure_ascii=False, separators=(",", ":"))
        stream.write("\n")
    return path


def import_cadquery():
    import cadquery as cq
    return cq


def component_label_name(label):
    try:
        from OCP.TDataStd import TDataStd_Name
        attribute = TDataStd_Name()
        if label.FindAttribute(TDataStd_Name.GetID_s(), attribute):
            return str(attribute.Get().ToExtString())
    except Exception:
        return ""
    return ""


def walk_labels(tool, label, depth=0):
    try:
        from OCP.TDF import TDF_LabelSequence
    except Exception:
        return []
    rows = []
    name = component_label_name(label)
    try:
        shape = tool.GetShape_s(label)
    except Exception:
        shape = None
    rows.append({"label": label, "name": name, "depth": depth, "assembly": bool(tool.IsAssembly_s(label)), "shape": shape})
    if tool.IsAssembly_s(label):
        children = TDF_LabelSequence()
        tool.GetComponents_s(label, children)
        for index in range(1, children.Length() + 1):
            rows.extend(walk_labels(tool, children.Value(index), depth + 1))
    return rows


def read_step_components(source_path):
    try:
        from OCP.STEPCAFControl import STEPCAFControl_Reader
        from OCP.TDocStd import TDocStd_Document
        from OCP.TCollection import TCollection_ExtendedString
        from OCP.XCAFDoc import XCAFDoc_DocumentTool
        from OCP.TDF import TDF_LabelSequence
    except Exception as exc:
        raise RuntimeError("缺少 STEP XCAF 读取依赖：" + str(exc)[:160])
    document = TDocStd_Document(TCollection_ExtendedString("planb-hardware-mold-forming"))
    reader = STEPCAFControl_Reader()
    reader.SetNameMode(True)
    reader.SetColorMode(True)
    status = reader.ReadFile(source_path)
    if int(status) != 1:
        raise RuntimeError("STEP 读取失败，状态码 " + str(status))
    reader.Transfer(document)
    tool = XCAFDoc_DocumentTool.ShapeTool_s(document.Main())
    free_shapes = TDF_LabelSequence()
    tool.GetFreeShapes(free_shapes)
    rows = []
    for index in range(1, free_shapes.Length() + 1):
        rows.extend(walk_labels(tool, free_shapes.Value(index)))
    return rows


def find_target_component(rows, component_name=""):
    if not rows:
        return None
    wanted = str(component_name or "").strip().lower()
    candidates = [row for row in rows if row.get("shape") is not None and not row["shape"].IsNull()]
    if wanted:
        for row in candidates:
            if wanted == str(row.get("name") or "").lower():
                return row
        for row in candidates:
            if wanted in str(row.get("name") or "").lower():
                return row
    tokens = ("下盖", "下壳", "底壳", "lower", "bottom")
    for row in candidates:
        name = str(row.get("name") or "").lower()
        if any(token in name for token in tokens):
            return row
    return None


def shape_solids(cq, shape):
    try:
        return list(cq.Shape.cast(shape.wrapped).Solids()) if hasattr(shape, "wrapped") else list(shape.Solids())
    except Exception:
        try:
            return list(shape.Solids())
        except Exception:
            return []


def choose_shell_solid(solids):
    if not solids:
        return None, []
    ranked = sorted(solids, key=lambda item: finite_number(item.Area(), 0.0), reverse=True)
    shell = ranked[0]
    ignored = ranked[1:]
    return shell, ignored


def sample_wall_thickness(shape):
    cq = import_cadquery()
    try:
        from OCP.IntCurvesFace import IntCurvesFace_ShapeIntersector
        from OCP.gp import gp_Pnt, gp_Dir, gp_Lin
    except Exception:
        return []
    samples = []
    try:
        intersector = IntCurvesFace_ShapeIntersector()
        intersector.Load(shape.wrapped, 1e-6)
    except Exception:
        return []
    total_area = max(1e-9, finite_number(shape.Area(), 0.0))
    for face in shape.Faces():
        try:
            area = finite_number(face.Area(), 0.0)
            if area < max(1.0, total_area * 0.002):
                continue
            # 带内孔的平面重心可能落在开口里，圆柱重心也不在表面，均不可作为射线起点。
            if face.geomType() != "PLANE":
                continue
            center = face.Center()
            if face.distance(cq.Vertex.makeVertex(*center.toTuple())) > 1e-5:
                continue
            normal = face.normalAt()
        except Exception:
            continue
        try:
            line = gp_Lin(gp_Pnt(center.x, center.y, center.z), gp_Dir(-normal.x, -normal.y, -normal.z))
            intersector.Perform(line, 1e-6, 1e6)
            distances = []
            for index in range(1, intersector.NbPnt() + 1):
                distance = intersector.WParameter(index)
                if distance > 1e-4:
                    distances.append(float(distance))
            if not distances:
                continue
            samples.append({"distanceMm": round_number(min(distances), 4), "areaMm2": round_number(area, 3)})
        except Exception:
            continue
    return samples


def summarize_thickness(samples):
    if not samples:
        return {"nominalThicknessMm": 0.0, "minMm": 0.0, "medianMm": 0.0, "maxMm": 0.0,
                "uniform": False, "measuredThicknessMm": 0.0, "samples": []}
    ordered = sorted(samples, key=lambda item: item["areaMm2"], reverse=True)
    total_area = sum(item["areaMm2"] for item in ordered) or 1.0
    # 只有面积占比足够大的面才参与板厚判定，避免小圆角/倒角把料厚带偏
    stable = [item for item in ordered if item["areaMm2"] >= max(1.0, total_area * 0.02)]
    distances = sorted(item["distanceMm"] for item in stable) or sorted(item["distanceMm"] for item in ordered)
    nominal = distances[0] if distances else 0.0
    median = distances[len(distances) // 2] if distances else 0.0
    maximum = distances[-1] if distances else 0.0
    uniform = bool(maximum > 0 and nominal > 0 and maximum / nominal <= 1.6)
    return {
        "nominalThicknessMm": round_number(nominal, 4),
        "measuredThicknessMm": round_number(median, 4),
        "minMm": round_number(nominal, 4),
        "medianMm": round_number(median, 4),
        "maxMm": round_number(maximum, 4),
        "uniform": uniform,
        "samples": ordered[:24],
    }


def detect_axial_holes(shape):
    holes = []
    try:
        from OCP.BRepAdaptor import BRepAdaptor_Surface
        from OCP.TopoDS import TopoDS
        from OCP.BRepTools import BRepTools
    except Exception:
        return holes
    seen = set()
    for face in shape.Faces():
        try:
            if face.geomType() != "CYLINDER" or face.Area() < 0.8:
                continue
            adaptor = BRepAdaptor_Surface(TopoDS.Face_s(face.wrapped))
            cylinder = adaptor.Cylinder()
            radius = finite_number(cylinder.Radius(), 0.0)
            axis = cylinder.Axis().Direction()
            if radius <= 0.25 or radius > 6.0:
                continue
            # 只有接近整圆的圆柱面才是孔；内圆角/侧壁过渡只占部分圆周
            uv = BRepTools.UVBounds_s(face.wrapped)
            span = abs(float(uv[1]) - float(uv[0]))
            if span < 5.0:
                continue
            axis_name = "z"
            if abs(axis.X()) >= 0.98:
                axis_name = "x"
            elif abs(axis.Y()) >= 0.98:
                axis_name = "y"
            center = face.Center()
            key = (round(center.x, 1), round(center.y, 1), round(radius, 2))
            if key in seen:
                continue
            seen.add(key)
            box = face.BoundingBox()
            holes.append({
                "xMm": round_number(center.x, 3),
                "yMm": round_number(center.y, 3),
                "zMm": round_number(center.z, 3),
                "diameterMm": round_number(radius * 2.0, 3),
                "depthMm": round_number(max(box.xlen, box.ylen, box.zlen), 3),
                "axis": axis_name,
            })
        except Exception:
            continue
    holes.sort(key=lambda item: (item["axis"], round(item["xMm"], 2), round(item["yMm"], 2), item["diameterMm"]))
    return holes


def export_product(cq, shape, workdir):
    step_path = os.path.join(workdir, "product.step")
    try:
        cq.exporters.export(cq.Workplane(obj=shape), step_path)
    except Exception as exc:
        return None, "产品实体 STEP 导出失败：" + str(exc)[:160]
    if not os.path.isfile(step_path) or os.path.getsize(step_path) < 200:
        return None, "产品实体 STEP 文件为空"
    return step_path, ""


def export_mesh(cq, shape, workdir):
    try:
        vertices, faces = shape.tessellate(0.3, 0.4)
    except Exception as exc:
        return None, "产品三角化失败：" + str(exc)[:160]
    if not faces:
        return None, "产品三角网格为空"
    points = []
    for vertex in vertices:
        points.extend([round_number(vertex.x, 3), round_number(vertex.y, 3), round_number(vertex.z, 3)])
    indices = []
    for face in faces:
        indices.extend([int(face[0]), int(face[1]), int(face[2])])
    path = os.path.join(workdir, "product-mesh.json")
    write_json(path, {"schema": "planb-hardware-mold/product-mesh/v1", "source": "step-forming",
                      "vertices": points, "indices": indices})
    return path, ""


def blank_estimate(volume, nominal_thickness, bbox):
    width = max(1.0, finite_number(bbox[0]))
    height = max(1.0, finite_number(bbox[1]))
    material_area = volume / nominal_thickness if nominal_thickness > 0.05 else 0.0
    projected = width * height
    area = max(material_area * 1.04, projected * 0.78)
    allowance = 4.0
    ratio = height / width if width > 0 else 1.0
    length = math.sqrt(area * ratio)
    blank_width = area / max(1.0, length)
    return {
        "areaMm2": round_number(area, 2),
        "lengthMm": round_number(length, 2),
        "widthMm": round_number(blank_width, 2),
        "method": "surface-area/neutral-layer",
        "confidence": "low",
        "allowanceMm": allowance,
        "materialAreaMm2": round_number(material_area, 2),
        "projectedAreaMm2": round_number(projected, 2),
    }


def analyze_formed_step(source_path, ext, workdir, options):
    """
    返回 analysis dict 或 None（旧薄板路径处理）
    """
    options = options if isinstance(options, dict) else {}
    rows = []
    try:
        rows = read_step_components(source_path)
    except Exception:
        return None
    target = find_target_component(rows, options.get("componentName") or options.get("component"))
    single = target is None and len(rows) == 1 and not (options.get("componentName") or options.get("component"))
    if single:
        target = {**rows[0], "name": os.path.splitext(os.path.basename(source_path))[0]}
    if target is None:
        return None
    cq = import_cadquery()
    try:
        shape = cq.Shape.cast(target["shape"])
    except Exception:
        return None
    solids = shape_solids(cq, shape)
    if not solids:
        return None
    shell, ignored = choose_shell_solid(solids)
    oriented = faces.orient_shell(cq, shell)
    planes = faces.shell_planes(cq, oriented) if oriented else None
    if single and (ignored or not planes):
        return None
    if oriented:
        shell = oriented
    try:
        closed, piercings = faces.close_piercings(cq, shell, planes) if planes else (shell, [])
    except Exception as exc:
        raise faces.FormingError("底部开口配对失败，请核对孔口与压筋的料厚、倒角及轮廓。") from exc
    bbox = shell.BoundingBox()
    volume = finite_number(shell.Volume(), 0.0)
    area = finite_number(shell.Area(), 0.0)
    if volume <= 0 or area <= 0:
        return None
    thickness = summarize_thickness(sample_wall_thickness(shell))
    effective_thickness = 2.0 * volume / area if area > 0 else 0.0
    input_thickness = finite_number(options.get("thicknessMm"))
    if input_thickness > 0:
        nominal = input_thickness
        thickness_source = "input"
    elif planes:
        nominal = planes[3]
        thickness_source = "3d-floor"
    elif effective_thickness > 0.05:
        # 薄壳体积/双面面积给出等效料厚；对非均匀壁厚这是体积等效值，不是真实板厚
        nominal = effective_thickness
        thickness_source = "3d-effective"
    else:
        nominal = finite_number(thickness.get("nominalThicknessMm")) or 1.0
        thickness_source = "3d-sampled"
    if nominal <= 0.05:
        nominal = 1.0
        thickness_source = "material-default"
    thickness["nominalThicknessMm"] = round_number(nominal, 4)
    thickness["effectiveThicknessMm"] = round_number(effective_thickness, 4)
    thickness["thicknessSource"] = thickness_source
    bbox_mm = [round_number(bbox.xlen, 4), round_number(bbox.ylen, 4), round_number(bbox.zlen, 4)]
    draw_depth = max(0.0, bbox_mm[2] - nominal)
    formed = bbox_mm[2] > max(3.0 * nominal, 3.0)
    if not formed:
        return None
    blank = blank_estimate(closed.Volume(), nominal, bbox_mm)
    holes = detect_axial_holes(shell) if not planes else []
    warnings = []
    if ignored:
        warnings.append("STEP 组件「" + target["name"] + "」含 " + str(len(solids))
                        + " 个实体，按最大面域选外壳，忽略 " + str(len(ignored)) + " 个内部实体")
    if not thickness.get("uniform"):
        warnings.append("外壳壁厚样本 " + str(thickness.get("minMm")) + "–" + str(thickness.get("maxMm"))
                        + " mm 非等料厚；若为热仿真简化实体，正式开模必须提供实际料厚/展开图")
    warnings.append("成形件按深拉深/冲压假设，毛坯为面积估算（" + blank["method"]
                    + "，置信度 " + blank["confidence"] + "），未做真实回弹补偿")
    step_path, step_error = export_product(cq, shell, workdir)
    mesh_path, mesh_error = export_mesh(cq, shell, workdir)
    if step_error:
        warnings.append(step_error)
    if mesh_error:
        warnings.append(mesh_error)
    hole_entries = []
    for index, hole in enumerate(holes):
        diameter = finite_number(hole.get("diameterMm"))
        if diameter <= 0.2:
            continue
        hole_entries.append({
            "id": "H" + str(index + 1),
            "diameterMm": round_number(diameter, 3),
            "xMm": round_number(hole.get("xMm") - bbox.center.x, 3),
            "yMm": round_number(hole.get("yMm") - bbox.center.y, 3),
            "zMm": round_number(hole.get("zMm") - bbox.zmin, 3),
            "depthMm": round_number(hole.get("depthMm"), 3),
            "through": False,
            "mode": str(hole.get("axis") or "z"),
            "kind": "round",
            "axis": str(hole.get("axis") or "z"),
        })
    if planes:
        hole_entries = [{"id": row["id"], "diameterMm": row["diameterMm"], "xMm": row["xMm"], "yMm": row["yMm"],
                        "depthMm": round_number(planes[3], 4), "through": True, "kind": "round", "axis": "z", "mode": "z"}
                        for row in piercings if row["kind"] == "circle"]
        if piercings:
            warnings.append(f"底部 {len(piercings)} 处贯通开口按后冲处理，落料估算已补回孔料。")
    elif hole_entries:
        warnings.append("孔按 3D 轴线记录，拉深后冲孔位置需工艺复核")
        if any(hole.get("axis") in ("x", "y") for hole in hole_entries):
            warnings.append("识别到侧向孔，需要侧冲/斜楔机构；P0 成形模暂未包含侧冲结构，P1 图纸需标注")
    else:
        warnings.append("外壳上未识别到整圆通孔；内部实体的孔/缺口未纳入成形模冲孔清单")
    outline = [
        [round_number(-bbox_mm[0] / 2.0, 3), round_number(-bbox_mm[1] / 2.0, 3)],
        [round_number(bbox_mm[0] / 2.0, 3), round_number(-bbox_mm[1] / 2.0, 3)],
        [round_number(bbox_mm[0] / 2.0, 3), round_number(bbox_mm[1] / 2.0, 3)],
        [round_number(-bbox_mm[0] / 2.0, 3), round_number(bbox_mm[1] / 2.0, 3)],
    ]
    analysis = {
        "schema": "planb-hardware-mold/analysis/v1",
        "source": {
            "file": os.path.basename(source_path),
            "format": ext,
            "name": os.path.splitext(os.path.basename(source_path))[0],
            "base": "3d",
            "pythonUsed": True,
            "analyzer": "step-forming",
            "warnings": list(warnings),
        },
        "product": {
            "name": os.path.splitext(os.path.basename(source_path))[0],
            "componentName": target["name"],
            "processType": "deep-draw",
            "formed": True,
            "bboxMm": {"x": bbox_mm[0], "y": bbox_mm[1], "z": bbox_mm[2]},
            "volumeMm3": round_number(volume, 2),
            "surfaceAreaMm2": round_number(area, 2),
            "weightG": round_number(volume / 1000.0 * 2.7, 2),
            "thicknessMm": round_number(nominal, 4),
            "thicknessSource": thickness_source,
            "flatAreaMm2": round_number(blank["areaMm2"], 2),
            "openingPerimeterMm": round_number(sum(h["perimeterMm"] for h in piercings), 4),
            "flatPerimeterMm": round_number(2.0 * (blank["lengthMm"] + blank["widthMm"]), 2),
            "blankLengthMm": blank["lengthMm"],
            "blankWidthMm": blank["widthMm"],
            "blankEstimate": blank,
            "outline": outline,
            "holes": hole_entries,
            "openings": piercings if planes else [{
                "id": "O" + str(index + 1),
                "kind": "circle",
                "shape": "circle",
                "name": "圆孔",
                "stage": "formed",
                "through": True,
                "diameterMm": hole["diameterMm"],
                "widthMm": hole["diameterMm"],
                "heightMm": hole["diameterMm"],
                "areaMm2": round_number(math.pi * hole["diameterMm"] ** 2 / 4.0, 3),
                "perimeterMm": round_number(math.pi * hole["diameterMm"], 3),
                "xMm": hole["xMm"],
                "yMm": hole["yMm"],
                "pointsMm": [],
                "source": "formed-3d-hole",
            } for index, hole in enumerate(hole_entries)],
            "bends": [],
            "flatPattern": None,
            "features": {"hole": len(hole_entries), "slot": 0, "notch": 0, "pocket": 0, "opening": len(piercings) if planes else len(hole_entries)},
            "solidCount": 1,
            "faceCount": len(shell.Faces()),
            "materialHint": "",
            "shell": {
                "componentName": target["name"],
                "selectedSolidIndex": 0,
                "ignoredSolidCount": len(ignored),
                "bboxMm": bbox_mm,
                "floorThicknessMm": round_number(planes[3], 4) if planes else None,
                "volumeMm3": round_number(volume, 2),
                "surfaceAreaMm2": round_number(area, 2),
                "drawDepthMm": round_number(draw_depth, 4),
                "nominalThicknessMm": round_number(nominal, 4),
                "measuredThicknessMm": thickness.get("measuredThicknessMm"),
                "effectiveThicknessMm": round_number(effective_thickness, 4),
                "uniform": bool(thickness.get("uniform")),
                "thicknessSamples": thickness.get("samples") or [],
                "volumeAreaRatio": round_number(volume / area, 4),
            },
        },
        "drawing": None,
        "forming": {
            "targetComponent": target["name"],
            "selectedSolidIndex": 0,
            "ignoredSolids": len(ignored),
            "processType": "deep-draw",
            "drawDepthMm": round_number(draw_depth, 4),
            "compression": "按闭合口沿确定拉深方向，底部配对平面实测料厚" if planes else "简化实体按成形件处理，须复核实际料厚",
        },
        "risks": [],
        "notes": [
            "单实体按口沿与底部配对面识别成形件" if single else "STEP 装配按名称选择目标组件，再按最大面域选外壳实体",
            "以主底部配对平面间距校核料厚" if planes else "沿面法向采样壁厚，以面积与体积估算名义料厚",
            "毛坯为面积/中性层估算，深拉深展开、回弹与壁厚减薄需 P2/工艺复核",
        ],
        "productMeshPath": mesh_path or "",
        "productStepPath": step_path or "",
    }
    # P2：在成形分析里附带拉深工艺解析校核，报告/方案直接消费；失败不阻塞 P0 几何
    try:
        import hmold_forming_process
        process_payload = {
            "analysis": analysis,
            "productStepPath": step_path or "",
            "material": options.get("material") or "",
            "quantity": options.get("quantity") or 0,
            "options": options,
        }
        process_result = hmold_forming_process.build_forming_process(process_payload)
        if process_result.get("ok") and isinstance(process_result.get("forming"), dict):
            analysis["formingProcess"] = process_result["forming"]
            for warning in process_result.get("warnings") or []:
                if warning not in warnings:
                    warnings.append(warning)
            analysis["source"]["warnings"] = list(warnings)
    except Exception as exc:
        warnings.append("P2 成形工艺解析跳过：" + str(exc)[:160])
        analysis["source"]["warnings"] = list(warnings)
    return {"ok": True, "analysis": analysis, "warnings": warnings}
