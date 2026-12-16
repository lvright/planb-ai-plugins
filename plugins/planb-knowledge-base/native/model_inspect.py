"""
知识库三维模型几何统计：用 OCP 读取 STEP/IGES/STL，输出包围盒、体积、面统计与孔候选

协议：argv 为 [文件路径, 扩展名]，stdout 最后一行以 MODEL_INFO_RESULT 开头；
依赖缺失或文件损坏时输出 ok:false，退出码保持 0，宿主保留纯文件头抽取结果
"""
from __future__ import annotations

import json
import math
import sys

RESULT_PREFIX = 'MODEL_INFO_RESULT'
TWO_PI = 2.0 * math.pi


def emit(payload):
    """
    把结果写成单行协议输出
    """
    line = RESULT_PREFIX + ' ' + json.dumps(payload, ensure_ascii=False, separators=(',', ':'))
    sys.stdout.buffer.write((line + '\n').encode('utf-8'))
    sys.stdout.buffer.flush()


def fail(message):
    """
    输出失败原因并正常退出
    """
    emit({'ok': False, 'error': str(message)})
    sys.exit(0)


def read_shape(path, ext):
    """
    按扩展名读取 STEP/IGES/STL 并返回 OCCT 形状
    """
    from OCP.IFSelect import IFSelect_RetDone
    if ext in ('step', 'stp'):
        from OCP.STEPControl import STEPControl_Reader
        reader = STEPControl_Reader()
        if reader.ReadFile(path) != IFSelect_RetDone:
            raise RuntimeError('STEP 读取失败')
        reader.TransferRoots()
        shape = reader.OneShape()
        if shape is None or shape.IsNull():
            raise RuntimeError('STEP 文件没有几何')
        return shape
    if ext in ('iges', 'igs'):
        from OCP.IGESControl import IGESControl_Reader
        reader = IGESControl_Reader()
        if reader.ReadFile(path) != IFSelect_RetDone:
            raise RuntimeError('IGES 读取失败')
        reader.TransferRoots()
        shape = reader.OneShape()
        if shape is None or shape.IsNull():
            raise RuntimeError('IGES 文件没有几何')
        return shape
    if ext == 'stl':
        from OCP.StlAPI import StlAPI_Reader
        from OCP.TopoDS import TopoDS_Shape
        shape = TopoDS_Shape()
        if not StlAPI_Reader().Read(shape, path) or shape.IsNull():
            raise RuntimeError('STL 读取失败')
        return shape
    raise RuntimeError('不支持的三维格式：' + ext)


def measure_shape(shape):
    """
    统计实体/壳/面/边数量、体积、表面积与包围盒
    """
    from OCP.Bnd import Bnd_Box
    from OCP.BRepBndLib import BRepBndLib
    from OCP.BRepGProp import BRepGProp
    from OCP.GProp import GProp_GProps
    from OCP.TopAbs import TopAbs_EDGE, TopAbs_FACE, TopAbs_SHELL, TopAbs_SOLID
    from OCP.TopExp import TopExp
    from OCP.TopTools import TopTools_IndexedMapOfShape
    counts = {}
    for label, kind in (('solidCount', TopAbs_SOLID), ('shellCount', TopAbs_SHELL), ('faceCount', TopAbs_FACE), ('edgeCount', TopAbs_EDGE)):
        shape_map = TopTools_IndexedMapOfShape()
        TopExp.MapShapes_s(shape, kind, shape_map)
        counts[label] = shape_map.Extent()
    box = Bnd_Box()
    BRepBndLib.Add_s(shape, box)
    if box.IsVoid():
        raise RuntimeError('模型没有几何')
    xmin, ymin, zmin, xmax, ymax, zmax = box.Get()
    volume_props = GProp_GProps()
    BRepGProp.VolumeProperties_s(shape, volume_props)
    area_props = GProp_GProps()
    BRepGProp.SurfaceProperties_s(shape, area_props)
    counts['bboxMm'] = [round(xmax - xmin, 3), round(ymax - ymin, 3), round(zmax - zmin, 3)]
    counts['volumeMm3'] = round(abs(volume_props.Mass()), 3)
    counts['areaMm2'] = round(area_props.Mass(), 3)
    return counts


def surface_statistics(shape):
    """
    统计曲面类型，并把整圈向内的圆柱面归为孔候选
    """
    from OCP.BRepAdaptor import BRepAdaptor_Surface
    from OCP.BRepLProp import BRepLProp_SLProps
    from OCP.GeomAbs import (
        GeomAbs_BezierSurface, GeomAbs_BSplineSurface, GeomAbs_Cone,
        GeomAbs_Cylinder, GeomAbs_Plane, GeomAbs_Sphere, GeomAbs_Torus,
    )
    from OCP.TopAbs import TopAbs_FACE, TopAbs_REVERSED
    from OCP.TopExp import TopExp_Explorer
    from OCP.TopoDS import TopoDS
    kinds = {
        GeomAbs_Plane: 'plane', GeomAbs_Cylinder: 'cylinder', GeomAbs_Cone: 'cone',
        GeomAbs_Sphere: 'sphere', GeomAbs_Torus: 'torus',
        GeomAbs_BSplineSurface: 'bspline', GeomAbs_BezierSurface: 'bezier',
    }
    stats = {}
    holes = {}
    cylinder_total = 0
    explorer = TopExp_Explorer(shape, TopAbs_FACE)
    while explorer.More():
        face = TopoDS.Face_s(explorer.Current())
        explorer.Next()
        surface = BRepAdaptor_Surface(face)
        kind = kinds.get(surface.GetType(), 'other')
        stats[kind] = stats.get(kind, 0) + 1
        if kind != 'cylinder':
            continue
        cylinder_total += 1
        cylinder = surface.Cylinder()
        radius = float(cylinder.Radius())
        u_range = float(surface.LastUParameter() - surface.FirstUParameter())
        if u_range < TWO_PI - 0.05:
            continue
        flip = -1.0 if face.Orientation() == TopAbs_REVERSED else 1.0
        mid_u = (surface.FirstUParameter() + surface.LastUParameter()) / 2.0
        mid_v = (surface.FirstVParameter() + surface.LastVParameter()) / 2.0
        point = surface.Value(mid_u, mid_v)
        local = BRepLProp_SLProps(surface, mid_u, mid_v, 1, 1e-9)
        normal = local.Normal()
        axis = cylinder.Axis()
        location = axis.Location()
        direction = axis.Direction()
        axis_dir = [float(direction.X()) * flip, float(direction.Y()) * flip, float(direction.Z()) * flip]
        radial = [float(point.X()) - float(location.X()), float(point.Y()) - float(location.Y()), float(point.Z()) - float(location.Z())]
        axial = sum(radial[index] * axis_dir[index] for index in range(3))
        radial = [radial[index] - axial * axis_dir[index] for index in range(3)]
        outward = [float(normal.X()) * flip, float(normal.Y()) * flip, float(normal.Z()) * flip]
        inward = sum(outward[index] * radial[index] for index in range(3)) < 0
        if not inward:
            continue
        diameter = round(radius * 2.0, 3)
        key = str(diameter)
        if key not in holes:
            holes[key] = {'diameterMm': diameter, 'count': 0}
        holes[key]['count'] += 1
    return {
        'surfaceTypes': stats,
        'cylinderFaces': cylinder_total,
        'holes': sorted(holes.values(), key=lambda item: -item['count']),
    }


def main():
    """
    读取参数并输出几何统计 JSON
    """
    try:
        if len(sys.argv) < 3:
            raise RuntimeError('缺少文件路径或格式参数')
        path = sys.argv[1]
        ext = str(sys.argv[2] or '').lower()
        shape = read_shape(path, ext)
        metrics = measure_shape(shape)
        surface = surface_statistics(shape)
        payload = {'ok': True, 'engine': 'OCP/OCCT', 'ext': ext}
        payload.update(metrics)
        payload.update(surface)
        if ext in ('step', 'stp', 'iges', 'igs'):
            try:
                import step_features
                report = step_features.inspect_shape(shape)
                if report.get('ok'):
                    payload['features'] = report.get('features', [])
                    payload['featureCounts'] = report.get('featureCounts', {})
                    payload['featureWarnings'] = report.get('warnings', [])
                    payload['healing'] = report.get('healing')
            except Exception as error:
                payload['features'] = []
                payload['featureCounts'] = {}
                payload['featureWarnings'] = ['特征识别失败：' + str(error)[:200]]
        emit(payload)
    except Exception as error:
        fail(error)


main()
