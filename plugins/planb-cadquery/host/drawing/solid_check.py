"""
实体导出前后的拓扑、体积与坐标核对
"""

import json
import math
import os
import tempfile


def steel_equivalent_mass(parts, verification):
    """
    按已核对的实体净体积估算模具质量，排除随装配输出的产品与条料
    """
    if not verification or not verification.get("valid") or len(parts) != verification.get("components"):
        return None
    volumes = [float(part.get("volumeMm3") or 0) for part in parts]
    if not volumes or any(not math.isfinite(v) or v <= 0 for v in volumes):
        return None
    if not math.isclose(sum(volumes), verification["volumeMm3"], rel_tol=1e-4, abs_tol=len(parts) * 0.005):
        return None
    excluded = [part["id"] for part in parts if part.get("category") in ("product", "strip")]
    volume = sum(v for part, v in zip(parts, volumes) if part["id"] not in excluded)
    if volume <= 0:
        return None
    return {"basis": "steel-equivalent", "densityGPerCm3": 7.85, "volumeMm3": round(volume, 2),
            "estimatedKg": round(volume * 7.85e-6, 3), "excludedPartIds": excluded}


def assembly_mass_label(parts_dir):
    if parts_dir:
        directory = os.path.dirname(os.path.abspath(parts_dir))
        try:
            with open(os.path.join(directory, "assembly-report.json"), encoding="utf-8") as handle:
                report = json.load(handle)
            with open(os.path.join(directory, "parts-manifest.json"), encoding="utf-8") as handle:
                parts = json.load(handle)["parts"]
            mass = steel_equivalent_mass(parts, report.get("stepVerification"))
            if mass:
                return "估算 %.1f kg" % mass["estimatedKg"]
        except (OSError, ValueError, TypeError, KeyError, AttributeError):
            pass
    return "待核算"


def shape_of(value):
    import cadquery as cq

    if isinstance(value, cq.Assembly):
        return value.toCompound()
    if isinstance(value, cq.Workplane):
        shapes = value.vals()
        if not shapes or not all(isinstance(item, cq.Shape) for item in shapes):
            raise ValueError('工作平面为空或包含非几何对象，请返回完成建模的实体或草图')
        return shapes[0] if len(shapes) == 1 else cq.Compound.makeCompound(shapes)
    if not isinstance(value, cq.Shape):
        raise ValueError('请将工作平面、形状或装配体赋给 result')
    return value


def bounds(shape):
    box = shape.BoundingBox()
    result = (box.xmin, box.ymin, box.zmin, box.xmax, box.ymax, box.zmax)
    if not all(map(math.isfinite, result)):
        raise ValueError('几何包围盒含非有限坐标')
    return result


def solid_facts(shape):
    solids = shape.Solids()
    if not solids:
        raise ValueError('结果不含封闭实体。二维线框或面请仅导出 DXF / SVG')
    if not shape.isValid():
        raise ValueError('实体未通过 BRepCheck 校验，请检查自交、零厚度与退化面')
    volumes = sorted(s.Volume() for s in solids)
    if any(not math.isfinite(v) or v <= 1e-10 for v in volumes):
        raise ValueError('存在零体积、反向或非有限体积的实体')
    return {'solids': len(solids), 'bounds': bounds(shape), 'volumes': volumes, 'volume': sum(volumes)}


def check_step(path, original):
    import cadquery as cq

    actual = solid_facts(shape_of(cq.importers.importStep(path)))
    if actual['solids'] != original['solids']:
        raise ValueError('STEP 回读实体数不一致，预期 %d，实测 %d' % (original['solids'], actual['solids']))
    delta = max(abs(a - b) for a, b in zip(actual['bounds'], original['bounds']))
    relative = max(abs(a - b) / max(abs(b), 1e-5) for a, b in zip(actual['volumes'], original['volumes']))
    if delta > 0.01 or relative > 1e-4:
        raise ValueError('STEP 回读几何偏差过大，边界差 %.6g mm，最大单件体积误差 %.6g%%' % (delta, relative * 100))
    return {'valid': True, 'solids': actual['solids'], 'maxBoundsDeltaMm': round(delta, 8),
            'maxVolumeDeltaRatio': round(relative, 10), 'volumeMm3': round(actual['volume'], 6)}


def extrude_plate(path, outline, openings, thickness):
    """
    以板中心为原点，一次拉伸外环和全部内环，避免布尔失败后残留未切除的孔
    """
    import cadquery as cq

    if not math.isfinite(thickness) or thickness <= 0:
        raise ValueError('板厚必须为正数')
    bottom = -thickness / 2

    def polygon(points):
        vertices = []
        for x, y in points:
            point = (float(x), float(y), bottom)
            if not all(map(math.isfinite, point)):
                raise ValueError('轮廓含无效坐标')
            if not vertices or math.dist(point, vertices[-1]) > 1e-7:
                vertices.append(point)
        if vertices and math.dist(vertices[0], vertices[-1]) < 1e-7:
            vertices.pop()
        if len(vertices) < 3:
            raise ValueError('轮廓少于三个有效顶点')
        area = abs(math.fsum(a[0] * b[1] - a[1] * b[0]
                             for a, b in zip(vertices, vertices[1:] + vertices[:1]))) / 2
        if area < 1e-8:
            raise ValueError('轮廓面积为零，请检查自交与退化边')
        return cq.Wire.makePolygon(vertices, close=True), area

    outer, area = polygon(outline)
    inner = []
    for index, opening in enumerate(openings, start=1):
        try:
            diameter = float(opening.get('diameterMm') or 0)
            if diameter > 0:
                center = (float(opening['xMm']), float(opening['yMm']), bottom)
                wire = cq.Wire.makeCircle(diameter / 2, center, (0, 0, 1))
                removed = math.pi * diameter ** 2 / 4
            else:
                wire, removed = polygon(opening.get('pointsMm') or [])
            inner.append(wire)
            area -= removed
        except Exception as exc:
            raise ValueError('开口 %s 无法成环，%s' % (opening.get('id') or index, exc)) from exc
    face = cq.Face.makeFromWires(outer, inner)
    if area <= 0 or not face.isValid() or len(face.innerWires()) != len(inner):
        raise ValueError('请检查主轮廓自交、开口越界、接触或相互嵌套')
    solid = cq.Solid.extrudeLinear(outer, inner, (0, 0, thickness))
    facts = solid_facts(solid)
    if facts['solids'] != 1 or not math.isclose(facts['volume'], area * thickness, rel_tol=1e-6, abs_tol=1e-6):
        raise ValueError('板件实体体积与轮廓扣除开口后的净面积不符')
    with tempfile.TemporaryDirectory(dir=os.path.dirname(os.path.abspath(path))) as stage:
        candidate = os.path.join(stage, 'product.step')
        cq.exporters.export(solid, candidate)
        report = check_step(candidate, facts)
        os.replace(candidate, path)
    report.update(openings=len(inner), netAreaMm2=round(area, 6))
    return solid, report


def check_assembly(path, components):
    import cadquery as cq

    bodies = []
    multi = {}
    for component in components:
        shape = component.get("shape")
        if shape is None or not shape.Solids():
            raise ValueError("装配零件缺少实体 " + str(component["id"]))
        if len(shape.Solids()) != 1:
            multi[component["id"]] = len(shape.Solids())
        bodies.append(shape)
    report = check_step(path, solid_facts(cq.Compound.makeCompound(bodies)))
    report["components"] = len(bodies)
    report["multiSolidComponents"] = multi
    return report


def preview_mesh(shape, deflection, angle):
    from OCP.BRepMesh import BRepMesh_IncrementalMesh
    from OCP.BRepTools import BRepTools

    # STL 与预览共用拓扑，必须清理旧三角网格，否则后续弦高调整不会生效。
    BRepTools.Clean_s(shape.wrapped)
    mesher = BRepMesh_IncrementalMesh(shape.wrapped, deflection, False, angle, False)
    if not mesher.IsDone():
        raise ValueError("装配预览三角化未完成")
    vertices, triangles = shape.tessellate(deflection * 2, angle)
    points = [[round(v.x, 3), round(v.y, 3), round(v.z, 3)] for v in vertices]
    return points, [i for face in triangles for i in face]


def reduce_preview(points, indices, limit, warnings):
    if len(indices) <= 3 * limit:
        return points, indices
    try:
        from vtkmodules.vtkCommonCore import vtkPoints
        from vtkmodules.vtkCommonDataModel import vtkCellArray, vtkPolyData
        from vtkmodules.vtkFiltersCore import vtkCleanPolyData, vtkDecimatePro, vtkFeatureEdges
    except ImportError:
        warnings.append("缺少网格简化依赖，产品预览超出面数预算，保留源模型供复核")
        return [], []

    vertices = vtkPoints()
    vertices.SetDataTypeToDouble()
    for point in points:
        vertices.InsertNextPoint(*point)
    faces = vtkCellArray()
    for i in range(0, len(indices), 3):
        faces.InsertNextCell(3, indices[i:i + 3])
    mesh = vtkPolyData()
    mesh.SetPoints(vertices)
    mesh.SetPolys(faces)
    # STL 的相邻面没有公共索引，先焊接同坐标顶点，再做保拓扑的边折叠。
    clean = vtkCleanPolyData()
    clean.SetInputData(mesh)
    clean.ConvertPolysToLinesOff()
    clean.ConvertLinesToPointsOff()
    clean.Update()
    reducer = vtkDecimatePro()
    reducer.SetInputConnection(clean.GetOutputPort())
    reducer.PreserveTopologyOn()
    reducer.SplittingOff()
    reducer.BoundaryVertexDeletionOff()
    reducer.SetTargetReduction(max(0, 1 - 0.98 * limit / max(1, clean.GetOutput().GetNumberOfPolys())))
    reducer.Update()
    result = reducer.GetOutput()

    def boundary_count(poly):
        edges = vtkFeatureEdges()
        edges.SetInputData(poly)
        edges.FeatureEdgesOff()
        edges.ManifoldEdgesOff()
        edges.BoundaryEdgesOn()
        edges.NonManifoldEdgesOn()
        edges.Update()
        return edges.GetOutput().GetNumberOfCells()

    if not 0 < result.GetNumberOfPolys() <= limit or boundary_count(result) > boundary_count(clean.GetOutput()):
        warnings.append("无法在面数预算内保留产品拓扑，省略简化网格，请检查源模型")
        return [], []
    warnings.append(f"预览保拓扑简化至 {result.GetNumberOfPolys()} 个面，测量请使用源模型")
    points = [list(result.GetPoint(i)) for i in range(result.GetNumberOfPoints())]
    indices = [result.GetCell(i).GetPointId(j) for i in range(result.GetNumberOfCells()) for j in range(3)]
    return points, indices
