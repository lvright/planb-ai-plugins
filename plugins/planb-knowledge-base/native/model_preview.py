"""
知识库三维模型预览：用 OCP 读取 STEP/IGES/STL，按三角面片预算采样后输出单行 JSON

协议：argv 为 [文件路径, 扩展名, 三角面片预算]，stdout 最后一行以 MODEL_PREVIEW_RESULT 开头；
依赖缺失或文件损坏时输出 ok:false，退出码保持 0，由宿主预览器回退到外包尺寸示意
"""
from __future__ import annotations

import json
import math
import sys

RESULT_PREFIX = 'MODEL_PREVIEW_RESULT'
DEFAULT_BUDGET = 5000


def emit(payload):
    """
    把结果写成单行协议输出
    """
    line = RESULT_PREFIX + ' ' + json.dumps(payload, ensure_ascii=False, separators=(',', ':'))
    sys.stdout.buffer.write((line + '\n').encode('utf-8'))
    sys.stdout.buffer.flush()


def fail(message):
    """
    输出失败原因并正常退出，交给宿主决定回退方案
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
        status = reader.ReadFile(path)
        if status != IFSelect_RetDone:
            raise RuntimeError('STEP 读取失败')
        reader.TransferRoots()
        shape = reader.OneShape()
        if shape is None or shape.IsNull():
            raise RuntimeError('STEP 文件没有几何')
        return shape
    if ext in ('iges', 'igs'):
        from OCP.IGESControl import IGESControl_Reader
        reader = IGESControl_Reader()
        status = reader.ReadFile(path)
        if status != IFSelect_RetDone:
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
        ok = StlAPI_Reader().Read(shape, path)
        if not ok or shape.IsNull():
            raise RuntimeError('STL 读取失败')
        return shape
    raise RuntimeError('不支持的三维格式：' + ext)


def face_triangles(shape):
    """
    统计并遍历所有面的三角面片数量
    """
    from OCP.BRep import BRep_Tool
    from OCP.TopAbs import TopAbs_FACE
    from OCP.TopExp import TopExp_Explorer
    from OCP.TopLoc import TopLoc_Location
    from OCP.TopoDS import TopoDS
    total = 0
    explorer = TopExp_Explorer(shape, TopAbs_FACE)
    while explorer.More():
        face = TopoDS.Face_s(explorer.Current())
        location = TopLoc_Location()
        triangulation = BRep_Tool.Triangulation_s(face, location)
        if triangulation:
            total += triangulation.NbTriangles()
        explorer.Next()
    return total


def sample_positions(shape, budget):
    """
    按预算采样三角面片，返回每个三角形九个坐标的扁平数组与采样步长
    """
    from OCP.BRep import BRep_Tool
    from OCP.BRepMesh import BRepMesh_IncrementalMesh
    from OCP.TopAbs import TopAbs_FACE, TopAbs_REVERSED
    from OCP.TopExp import TopExp_Explorer
    from OCP.TopLoc import TopLoc_Location
    from OCP.TopoDS import TopoDS
    total = face_triangles(shape)
    if total <= 0:
        raise RuntimeError('模型没有可网格化的面')
    stride = max(1, int(math.ceil(total / float(budget))))
    positions = []
    kept = 0
    index = 0
    explorer = TopExp_Explorer(shape, TopAbs_FACE)
    while explorer.More():
        face = TopoDS.Face_s(explorer.Current())
        location = TopLoc_Location()
        triangulation = BRep_Tool.Triangulation_s(face, location)
        if triangulation:
            transform = location.Transformation()
            reversed_face = face.Orientation() == TopAbs_REVERSED
            for tri_index in range(1, triangulation.NbTriangles() + 1):
                if index % stride == 0:
                    first, second, third = triangulation.Triangle(tri_index).Get()
                    if reversed_face:
                        second, third = third, second
                    for node_index in (first, second, third):
                        point = triangulation.Node(node_index).Transformed(transform)
                        positions.append(round(point.X(), 3))
                        positions.append(round(point.Y(), 3))
                        positions.append(round(point.Z(), 3))
                    kept += 1
                index += 1
        explorer.Next()
    return positions, kept, total, stride


def main():
    """
    读取参数、网格化并输出预览网格 JSON
    """
    try:
        if len(sys.argv) < 3:
            raise RuntimeError('缺少文件路径或格式参数')
        path = sys.argv[1]
        ext = str(sys.argv[2] or '').lower()
        try:
            budget = int(sys.argv[3]) if len(sys.argv) > 3 else DEFAULT_BUDGET
        except (TypeError, ValueError):
            budget = DEFAULT_BUDGET
        budget = max(500, min(20000, budget))
        from OCP.BRepBndLib import BRepBndLib
        from OCP.BRepMesh import BRepMesh_IncrementalMesh
        from OCP.Bnd import Bnd_Box
        shape = read_shape(path, ext)
        box = Bnd_Box()
        BRepBndLib.Add_s(shape, box)
        if box.IsVoid():
            raise RuntimeError('模型没有几何')
        xmin, ymin, zmin, xmax, ymax, zmax = box.Get()
        diagonal = math.sqrt((xmax - xmin) ** 2 + (ymax - ymin) ** 2 + (zmax - zmin) ** 2) or 1.0
        tolerance = max(0.05, diagonal * 0.004)
        for _ in range(4):
            BRepMesh_IncrementalMesh(shape, tolerance, False, 0.5, True).Perform()
            if face_triangles(shape) <= budget * 1.5:
                break
            tolerance *= 2.0
        positions, kept, total, stride = sample_positions(shape, budget)
        if kept <= 0 or not positions:
            raise RuntimeError('模型没有可采样的三角面片')
        emit({
            'ok': True,
            'ext': ext,
            'bbox': [round(xmax - xmin, 3), round(ymax - ymin, 3), round(zmax - zmin, 3)],
            'triangles': kept,
            'totalTriangles': total,
            'sampledEvery': stride,
            'positions': positions,
        })
    except Exception as error:
        fail(error)


main()
