"""
知识库三维模型加工特征识别：从 OCCT 形状按几何规则识别孔/口袋/台阶/通道/倒角/圆角

分类逻辑与 CAD 插件的 STEP 特征识别同源（MFCAD++ 评测的几何规则），这里作为知识库 native 脚本的一部分运行，
不依赖 cadquery 的 Python 包，只需要 OCP；输出特征实例清单供模型 meta、分块与 AI 分析使用
"""
from __future__ import annotations

import json
import math
import sys

MARKER = "MODEL_FEATURES_RESULT "
SCHEMA = "planb-kb-step-features/v1"
DEFAULT_TOLERANCE_MM = 0.001
MAX_VOLUME_DELTA_PCT = 1.0
TWO_PI = 2.0 * math.pi
MAX_FEATURES = 200

CONFIDENCE = {
    "hole": "high",
    "pocket": "high",
    "step": "high",
    "passage": "medium",
    "chamfer": "medium",
    "fillet": "high",
}
FEATURE_CLASSES = ["hole", "pocket", "step", "passage", "chamfer", "fillet"]


def measure_heal_state(shape):
    """
    面/壳/实体数、包围盒、体积、自由边与合法性，用于几何清理前后对比
    """
    from OCP.BRepBndLib import BRepBndLib
    from OCP.BRepCheck import BRepCheck_Analyzer
    from OCP.BRepGProp import BRepGProp
    from OCP.Bnd import Bnd_Box
    from OCP.GProp import GProp_GProps
    from OCP.ShapeAnalysis import ShapeAnalysis_FreeBounds
    from OCP.TopAbs import TopAbs_EDGE, TopAbs_FACE, TopAbs_SHELL, TopAbs_SOLID
    from OCP.TopExp import TopExp
    from OCP.TopTools import TopTools_IndexedMapOfShape

    def count(kind):
        index_map = TopTools_IndexedMapOfShape()
        TopExp.MapShapes_s(shape, kind, index_map)
        return index_map.Extent()

    def count_edges(compound):
        if compound is None:
            return 0
        index_map = TopTools_IndexedMapOfShape()
        TopExp.MapShapes_s(compound, TopAbs_EDGE, index_map)
        return index_map.Extent()

    props = GProp_GProps()
    BRepGProp.VolumeProperties_s(shape, props)
    box = Bnd_Box()
    BRepBndLib.Add_s(shape, box)
    bbox = [round(value, 4) for value in box.Get()] if not box.IsVoid() else None
    free = ShapeAnalysis_FreeBounds(shape)
    return {
        "faces": count(TopAbs_FACE),
        "shells": count(TopAbs_SHELL),
        "solids": count(TopAbs_SOLID),
        "freeEdges": count_edges(free.GetOpenWires()) + count_edges(free.GetClosedWires()),
        "volumeMm3": round(props.Mass(), 3),
        "bboxMinMax": bbox,
        "valid": bool(BRepCheck_Analyzer(shape).IsValid()),
    }


def heal_shape(shape, tolerance_mm=DEFAULT_TOLERANCE_MM):
    """
    容差清理 + 同域合并，清理后不合法/实体数变少/体积漂移超阈值时退回原形状
    """
    from OCP.BRepCheck import BRepCheck_Analyzer
    from OCP.ShapeFix import ShapeFix_Shape
    from OCP.ShapeUpgrade import ShapeUpgrade_UnifySameDomain

    before = measure_heal_state(shape)
    warnings = []
    tolerance = max(float(tolerance_mm or DEFAULT_TOLERANCE_MM), 1e-6)
    fixed = shape
    try:
        fixer = ShapeFix_Shape(shape)
        fixer.SetPrecision(tolerance)
        fixer.SetMaxTolerance(max(tolerance * 100.0, 0.1))
        fixer.Perform()
        fixed = fixer.Shape()
    except Exception as exc:
        warnings.append("ShapeFix 失败：" + str(exc)[:160])
    merged = fixed
    try:
        unify = ShapeUpgrade_UnifySameDomain(fixed, True, True, False)
        unify.Build()
        merged = unify.Shape()
    except Exception as exc:
        warnings.append("同域合并失败：" + str(exc)[:160])
    after = measure_heal_state(merged)
    delta = after["volumeMm3"] - before["volumeMm3"]
    delta_pct = (abs(delta) / before["volumeMm3"] * 100.0) if before["volumeMm3"] else 0.0
    accepted = True
    if not BRepCheck_Analyzer(merged).IsValid():
        accepted = False
        warnings.append("清理后几何不合法，已退回原始形状")
    elif after["solids"] < before["solids"]:
        accepted = False
        warnings.append("清理后实体数从 %d 变成 %d，已退回原始形状" % (before["solids"], after["solids"]))
    elif delta_pct > MAX_VOLUME_DELTA_PCT:
        accepted = False
        warnings.append("清理后体积漂移 %.2f%%，已退回原始形状" % delta_pct)
    if after["freeEdges"] > 0:
        warnings.append("模型有 %d 条自由边（开口壳），体积与特征结果需结合原文件核对" % after["freeEdges"])
    return {
        "shape": merged if accepted else shape,
        "stats": {
            "toleranceMm": round(tolerance, 6),
            "facesMerged": before["faces"] - after["faces"],
            "volumeDeltaMm3": round(delta, 3),
            "volumeDeltaPct": round(delta_pct, 4),
            "accepted": accepted,
            "warnings": warnings,
        },
    }


def feature_payload(item):
    """
    裁剪特征实例字段，去掉面索引等调试信息后再进入 meta 与模型上下文
    """
    return {
        "class": item.get("class"),
        "confidence": item.get("confidence"),
        "faceCount": item.get("faceCount"),
        "areaMm2": item.get("areaMm2"),
        "extentMm": item.get("extentMm"),
        "depthMm": item.get("depthMm"),
        "diameterMm": item.get("diameterMm"),
        "radiiMm": item.get("radiiMm"),
        "axis": item.get("axis"),
        "openings": item.get("openings"),
    }


# 几何：面指标与邻接

def read_face_metrics(face):
    """
    单面的曲面类型、面积、包围盒、特征尺寸参数。

    BRepAdaptor_Surface 给的是底层曲面的法向/轴向，没有考虑面的朝向；
    用 TopAbs_REVERSED 翻转后才和“外法向”一致，毛坯边界判断依赖这一点
    """
    from OCP.BRepAdaptor import BRepAdaptor_Surface
    from OCP.BRepBndLib import BRepBndLib
    from OCP.BRepGProp import BRepGProp
    from OCP.BRepLProp import BRepLProp_SLProps
    from OCP.Bnd import Bnd_Box
    from OCP.GProp import GProp_GProps
    from OCP.GeomAbs import (
        GeomAbs_BezierSurface, GeomAbs_BSplineSurface, GeomAbs_Cone,
        GeomAbs_Cylinder, GeomAbs_Plane, GeomAbs_Sphere, GeomAbs_Torus,
    )
    from OCP.TopAbs import TopAbs_REVERSED

    flip = -1.0 if face.Orientation() == TopAbs_REVERSED else 1.0

    def direction_of(vector):
        return [round(vector.X() * flip, 6), round(vector.Y() * flip, 6),
                round(vector.Z() * flip, 6)]

    kinds = {
        GeomAbs_Plane: "plane", GeomAbs_Cylinder: "cylinder",
        GeomAbs_Cone: "cone", GeomAbs_Sphere: "sphere",
        GeomAbs_Torus: "torus", GeomAbs_BSplineSurface: "bspline",
        GeomAbs_BezierSurface: "bezier",
    }
    surface = BRepAdaptor_Surface(face)
    kind = kinds.get(surface.GetType(), "other")

    props = GProp_GProps()
    BRepGProp.SurfaceProperties_s(face, props)
    box = Bnd_Box()
    BRepBndLib.Add_s(face, box)
    xmin, ymin, zmin, xmax, ymax, zmax = box.Get()

    metric = {
        "surface": kind,
        "areaMm2": round(props.Mass(), 4),
        "bboxMm": [
            round(xmax - xmin, 4), round(ymax - ymin, 4), round(zmax - zmin, 4),
        ],
        "bboxMin": [round(xmin, 4), round(ymin, 4), round(zmin, 4)],
        "bboxMax": [round(xmax, 4), round(ymax, 4), round(zmax, 4)],
        "radiusMm": None,
        "uRangeDeg": None,
        "heightMm": None,
        "axis": None,
        "inward": None,
        "normal": None,
        "fullTurn": False,
    }
    if kind == "plane":
        metric["normal"] = direction_of(surface.Plane().Axis().Direction())
    elif kind == "cylinder":
        cylinder = surface.Cylinder()
        metric["radiusMm"] = round(cylinder.Radius(), 4)
        metric["axis"] = direction_of(cylinder.Axis().Direction())
        metric["uRangeDeg"] = round(math.degrees(surface.LastUParameter() -
                                                 surface.FirstUParameter()), 3)
        metric["heightMm"] = round(abs(surface.LastVParameter() -
                                       surface.FirstVParameter()), 4)
        metric["fullTurn"] = metric["uRangeDeg"] >= math.degrees(TWO_PI) - 1.0
        # 圆柱面朝向：法向指向轴线 = 内孔；背离轴线 = 凸台外壁。
        mid_u = (surface.FirstUParameter() + surface.LastUParameter()) / 2.0
        mid_v = (surface.FirstVParameter() + surface.LastVParameter()) / 2.0
        point = surface.Value(mid_u, mid_v)
        local = BRepLProp_SLProps(surface, mid_u, mid_v, 1, 1e-9)
        normal = local.Normal()
        location = cylinder.Axis().Location()
        radial = [point.X() - location.X(), point.Y() - location.Y(),
                  point.Z() - location.Z()]
        axis_dir = metric["axis"]
        axial = sum(radial[i] * axis_dir[i] for i in range(3))
        radial = [radial[i] - axial * axis_dir[i] for i in range(3)]
        outward = [normal.X() * flip, normal.Y() * flip, normal.Z() * flip]
        metric["inward"] = sum(outward[i] * radial[i] for i in range(3)) < 0
    elif kind == "cone":
        cone = surface.Cone()
        metric["radiusMm"] = round(cone.RefRadius(), 4)
        metric["axis"] = direction_of(cone.Axis().Direction())
        metric["uRangeDeg"] = round(math.degrees(surface.LastUParameter() -
                                                 surface.FirstUParameter()), 3)
        metric["halfAngleDeg"] = round(math.degrees(cone.SemiAngle()), 3)
        metric["fullTurn"] = metric["uRangeDeg"] >= math.degrees(TWO_PI) - 1.0
    elif kind == "sphere":
        metric["radiusMm"] = round(surface.Sphere().Radius(), 4)
    elif kind == "torus":
        torus = surface.Torus()
        metric["radiusMm"] = round(torus.MajorRadius(), 4)
        metric["minorRadiusMm"] = round(torus.MinorRadius(), 4)
        metric["uRangeDeg"] = round(math.degrees(surface.LastUParameter() -
                                                 surface.FirstUParameter()), 3)
        metric["fullTurn"] = metric["uRangeDeg"] >= math.degrees(TWO_PI) - 1.0
    return metric


def map_faces(shape):
    """
    按 OCC 面序返回 (面列表, [邻接面索引])
    """
    from OCP.TopAbs import TopAbs_EDGE, TopAbs_FACE
    from OCP.TopExp import TopExp
    from OCP.TopTools import (TopTools_IndexedDataMapOfShapeListOfShape,
                              TopTools_IndexedMapOfShape)
    from OCP.TopoDS import TopoDS

    face_map = TopTools_IndexedMapOfShape()
    TopExp.MapShapes_s(shape, TopAbs_FACE, face_map)
    count = face_map.Extent()
    faces = [TopoDS.Face_s(face_map.FindKey(index)) for index in range(1, count + 1)]
    adjacency = [set() for _ in range(count)]

    edge_map = TopTools_IndexedDataMapOfShapeListOfShape()
    TopExp.MapShapesAndAncestors_s(shape, TopAbs_EDGE, TopAbs_FACE, edge_map)
    for position in range(1, edge_map.Extent() + 1):
        owners = [face_map.FindIndex(item) - 1 for item in edge_map.FindFromIndex(position)]
        owners = [index for index in owners if index >= 0]
        for index in owners:
            adjacency[index].update(other for other in owners if other != index)
    return faces, adjacency


def read_shape(step_path):
    """
    用 OCP 读取 STEP 文件并返回 OCCT 形状
    """
    from OCP.IFSelect import IFSelect_RetDone
    from OCP.STEPControl import STEPControl_Reader
    reader = STEPControl_Reader()
    if reader.ReadFile(step_path) != IFSelect_RetDone:
        raise RuntimeError("STEP 读取失败")
    reader.TransferRoots()
    shape = reader.OneShape()
    if shape is None or shape.IsNull():
        raise RuntimeError("STEP 文件没有几何")
    return shape



def measure_shape(shape):
    """
    实体的包围盒、体积、实体数；几何清理在 step_heal 里做
    """
    from OCP.BRepGProp import BRepGProp
    from OCP.GProp import GProp_GProps
    from OCP.TopAbs import TopAbs_SOLID
    from OCP.TopExp import TopExp
    from OCP.TopTools import TopTools_IndexedMapOfShape

    solid_map = TopTools_IndexedMapOfShape()
    TopExp.MapShapes_s(shape, TopAbs_SOLID, solid_map)
    props = GProp_GProps()
    BRepGProp.VolumeProperties_s(shape, props)
    return {
        "solidCount": solid_map.Extent(),
        "volumeMm3": round(props.Mass(), 3),
    }


def union_bbox(bbox_min, bbox_max, face):
    for axis in range(3):
        bbox_min[axis] = min(bbox_min[axis], face["bboxMin"][axis])
        bbox_max[axis] = max(bbox_max[axis], face["bboxMax"][axis])


def build_model(metrics):
    """
    面指标 -> 分类用的模型字典（包围盒取全部面的并集）
    """
    bbox_min = [math.inf] * 3
    bbox_max = [-math.inf] * 3
    for face in metrics:
        union_bbox(bbox_min, bbox_max, face)
    return {
        "faces": metrics,
        "bboxMm": [round(bbox_max[axis] - bbox_min[axis], 4) for axis in range(3)],
        "bboxMinMm": [round(value, 4) for value in bbox_min],
        "bboxMaxMm": [round(value, 4) for value in bbox_max],
    }


# 粗分类

def axis_of(normal):
    """
    轴对齐法向 -> (轴号, 符号)；非轴对齐返回 None
    """
    for axis in range(3):
        if abs(abs(normal[axis]) - 1.0) <= 1e-6 and all(
                abs(normal[other]) <= 1e-6 for other in range(3) if other != axis):
            return axis, 1 if normal[axis] > 0 else -1
    return None


def annular_groove_faces(faces):
    """
    同轴、不同半径的整圆圆柱面 = 环形沟槽（O 型圈槽是这一类）
    """
    groups = {}
    for index, face in enumerate(faces):
        if face["surface"] != "cylinder" or not face["fullTurn"] or not face["axis"]:
            continue
        axis = list(face["axis"])
        sign = next((1.0 if value > 0 else -1.0 for value in axis if abs(value) > 1e-9), 1.0)
        axis = tuple(round(value * sign, 3) for value in axis)
        center = [(face["bboxMin"][i] + face["bboxMax"][i]) / 2.0 for i in range(3)]
        dot = sum(center[i] * axis[i] for i in range(3))
        projected = tuple(round(center[i] - dot * axis[i], 2) for i in range(3))
        groups.setdefault((axis, projected), []).append(index)

    result = set()
    for members in groups.values():
        if len({round(faces[index]["radiusMm"], 3) for index in members}) >= 2:
            result.update(members)
    return result


def stock_neighbors(faces, members, predicted):
    """
    分量直接相邻的 stock 面，返回去重后的轴对齐 (轴, 符号) 列表。

    同一块毛坯面可能和分量共享多条边（口袋四壁都贴顶面），必须按方向去重，
    否则“只开一个口”会被数成多个方向
    """
    result = []
    member_set = set(members)
    for index in members:
        for other in faces[index]["adjacent"]:
            if other in member_set or predicted[other] != "stock":
                continue
            normal = faces[other]["normal"]
            axis_sign = axis_of(normal) if normal else None
            if axis_sign and axis_sign not in result:
                result.append(axis_sign)
    return result


def is_chamfer_face(faces, index, tolerance=0.02):
    """
    平面倒角：斜面的法向等于两个相邻轴对齐面法向的单位和。

    45° 倒角切在凸边上，两侧正好是互相垂直的毛坯面（顶面 + 侧面）；口袋的
    斜壁只有一个轴对齐邻居（槽底或顶面），拿不出这样一对法向
    """
    face = faces[index]
    if face["surface"] != "plane" or not face["normal"]:
        return False
    if axis_of(face["normal"]):
        return False
    aligned = []
    for other in face["adjacent"]:
        neighbour = faces[other]
        if neighbour["surface"] != "plane" or not neighbour["normal"]:
            continue
        sign = axis_of(neighbour["normal"])
        if sign:
            aligned.append((sign[0], neighbour["normal"]))
    for first in range(len(aligned)):
        for second in range(first + 1, len(aligned)):
            if aligned[first][0] == aligned[second][0]:
                continue
            total = [aligned[first][1][axis] + aligned[second][1][axis] for axis in range(3)]
            length = math.sqrt(sum(value * value for value in total))
            if length <= 1e-9:
                continue
            if all(abs(total[axis] / length - face["normal"][axis]) <= tolerance
                   for axis in range(3)):
                return True
    return False


def classify_component(faces, members, predicted):
    """
    平面类分量：按“开口贴到几个毛坯方向”判 pocket/passage/step。

    长宽比不参与判定：实测 GT pocket 与 slot 的包围盒长宽比中位数是 2.31 和
    2.03，完全不可分，靠比例猜只会制造假槽。细长口袋由调用方看 extentMm
    自行判断是不是槽
    """
    surfaces = {}
    for index in members:
        name = faces[index]["surface"]
        surfaces[name] = surfaces.get(name, 0) + 1
    cylinders = [index for index in members if faces[index]["surface"] == "cylinder"]
    bores = [index for index in cylinders if (faces[index]["uRangeDeg"] or 0) >= 270]
    if (bores and len(bores) == len(cylinders) and surfaces.get("plane", 0) <= 1
            and all(faces[index].get("inward") is not False for index in bores)):
        # 近整圆的孔壁 + 至多一个底：盲孔的典型构型（整圆孔在种子阶段已判过）。
        # 圆头槽的两端是部分圆（<270°），不会落进这一条，也不会吃掉圆角。
        return "hole"
    if not surfaces.get("plane"):
        # 无平面分量：全部是相切过渡面才判倒圆；否则只是被拆散的槽/口袋圆头端壁。
        if all(faces[index].get("blend") for index in members):
            return "fillet"
        return "other"

    neighbors = stock_neighbors(faces, members, predicted)
    axes = {axis for axis, _ in neighbors}
    opposite = any(
        (axis, 1) in neighbors and (axis, -1) in neighbors for axis, _ in neighbors
    )

    if len(neighbors) <= 1:
        return "pocket"
    if opposite and len(axes) == 1:
        return "passage"
    return "step"


def annotate_blends(shape, metrics):
    """
    给圆柱面打 blend 标记：与所有相邻平面都相切 = 圆角过渡面。

    倒圆角的圆柱面在两条边界上与相邻平面法向连续（相切）；台阶/槽的圆弧壁
    与底面成 90°，法向不连续。只看圆弧角度分不开这两种（实测圆弧台阶壁也有
    45°~135° 的短弧），相切才是倒圆的定义
    """
    from OCP.BRepAdaptor import BRepAdaptor_Curve, BRepAdaptor_Surface
    from OCP.TopAbs import TopAbs_EDGE, TopAbs_FACE
    from OCP.TopExp import TopExp
    from OCP.TopTools import (TopTools_IndexedDataMapOfShapeListOfShape,
                              TopTools_IndexedMapOfShape)
    from OCP.TopoDS import TopoDS

    for metric in metrics:
        metric["blend"] = None

    face_map = TopTools_IndexedMapOfShape()
    TopExp.MapShapes_s(shape, TopAbs_FACE, face_map)
    edge_map = TopTools_IndexedDataMapOfShapeListOfShape()
    TopExp.MapShapesAndAncestors_s(shape, TopAbs_EDGE, TopAbs_FACE, edge_map)

    axes = {}
    for index, metric in enumerate(metrics):
        if metric["surface"] == "cylinder" and metric["inward"] is not None:
            surface = BRepAdaptor_Surface(TopoDS.Face_s(face_map.FindKey(index + 1)))
            location = surface.Cylinder().Axis().Location()
            axes[index] = ([location.X(), location.Y(), location.Z()], metric["axis"])

    tangents = {}
    for position in range(1, edge_map.Extent() + 1):
        owners = [face_map.FindIndex(item) - 1 for item in edge_map.FindFromIndex(position)]
        if len(owners) != 2:
            continue
        edge = TopoDS.Edge_s(edge_map.FindKey(position))
        curve = BRepAdaptor_Curve(edge)
        point = curve.Value(0.5 * (curve.FirstParameter() + curve.LastParameter()))
        for cylinder_index, other_index in (owners, owners[::-1]):
            metric = metrics[cylinder_index]
            if cylinder_index not in axes or metric.get("fullTurn"):
                continue
            other = metrics[other_index]
            if other["surface"] != "plane" or not other["normal"]:
                continue
            location, axis = axes[cylinder_index]
            radial = [point.X() - location[0], point.Y() - location[1],
                      point.Z() - location[2]]
            axial = sum(radial[axis_index] * axis[axis_index] for axis_index in range(3))
            radial = [radial[axis_index] - axial * axis[axis_index] for axis_index in range(3)]
            length = math.sqrt(sum(value * value for value in radial))
            if length <= 1e-9:
                continue
            sign = -1.0 if metric["inward"] else 1.0
            unit = [sign * value / length for value in radial]
            dot = sum(unit[axis_index] * other["normal"][axis_index] for axis_index in range(3))
            tangents.setdefault(cylinder_index, []).append((abs(dot), tuple(other["normal"])))

    for index, metric in enumerate(metrics):
        if metric["surface"] != "cylinder" or metric["fullTurn"]:
            continue
        tangent = {normal for dot, normal in tangents.get(index, []) if dot >= 0.9}
        # 倒圆角要相切于两块互不平行的面；槽/口袋的弧形端壁相切的是两块平行侧壁
        # （法向相反），几何上是半个圆柱，不是倒圆。
        if len(tangent) < 2:
            continue
        antiparallel = any(
            sum(first[axis] * second[axis] for axis in range(3)) <= -0.9
            for first in tangent for second in tangent if first != second
        )
        metric["blend"] = not antiparallel


def on_stock_boundary(face, low, high, tol):
    if face["surface"] != "plane" or not face["normal"]:
        return False
    axis_sign = axis_of(face["normal"])
    if axis_sign is None:
        return False
    axis, sign = axis_sign
    plane = face["bboxMax"][axis] if sign > 0 else face["bboxMin"][axis]
    edge = high[axis] if sign > 0 else low[axis]
    return abs(plane - edge) <= tol


def predict(model):
    faces = model["faces"]
    low = model["bboxMinMm"]
    high = model["bboxMaxMm"]
    tol = max(max(model["bboxMm"]) * 1e-5, 1e-4)

    predicted = ["other"] * len(faces)
    for index, face in enumerate(faces):
        if on_stock_boundary(face, low, high, tol):
            predicted[index] = "stock"

    # 整圆孔壁 / 环形槽 / 锥面单面即可判定，先钉死，避免被相邻平面
    # 特征连通成一个分量后一起降级成平面特征。
    annular = annular_groove_faces(faces)
    for index, face in enumerate(faces):
        if predicted[index] != "other":
            continue
        if index in annular:
            predicted[index] = "pocket"
        elif face["surface"] == "torus":
            predicted[index] = "fillet"
        elif face["surface"] == "cone":
            predicted[index] = "chamfer"
        elif face["surface"] == "cylinder" and face["fullTurn"]:
            # 法向背离轴线的整圆柱是凸台外壁（增材），不是切削孔。
            predicted[index] = "stock" if face.get("inward") is False else "hole"
        elif is_chamfer_face(faces, index):
            predicted[index] = "chamfer"
        elif face.get("blend") and (face["uRangeDeg"] or 0) < 150:
            # 相切过渡面 + 短弧（<150°）才是倒圆。实测 GT round 圆弧不超过 135°，
            # 而槽/口袋的圆头端壁是 180° 相切圆弧，几何上是半个圆柱。
            predicted[index] = "fillet"
    # 单面即可判定的特征：只有它们能“吸收”贴着自己的无名面（盲孔底面、
    # 环形槽槽底）。相邻的分离腔体互相吸收会连锁误判，所以不参与。
    seeded = [label not in ("other", "stock") for label in predicted]

    assigned = [predicted[index] != "other" for index in range(len(faces))]
    for seed in range(len(faces)):
        if assigned[seed]:
            continue
        stack = [seed]
        assigned[seed] = True
        members = []
        while stack:
            current = stack.pop()
            members.append(current)
            for other in faces[current]["adjacent"]:
                if not assigned[other]:
                    assigned[other] = True
                    stack.append(other)
        label = classify_component(faces, members, predicted)
        if not stock_neighbors(faces, members, predicted):
            # 没有毛坯开口的面组只能贴在某一个已判特征上：盲孔底面、环形槽槽底。
            adjacent = {predicted[other] for index in members
                        for other in faces[index]["adjacent"]
                        if seeded[other]}
            if len(adjacent) == 1:
                label = adjacent.pop()
        for index in members:
            predicted[index] = label
    refine_passages(faces, predicted, low, high)
    return predicted


def refine_passages(faces, predicted, low, high):
    """
    贯通腔细化：贴住某轴两端毛坯、沿该轴占满毛坯的连通面组 = 通道。

    台阶和通道在几何上是连着的，连通分量会把通道并进台阶整体判成台阶。
    这里用“单面同时贴住某轴的正负两端”这个强信号（实测口袋面 0%、通道面
    约 50% 命中）把通道子集拆出来，并要求该子集沿同一轴占满整个毛坯
    """
    candidates = {}
    for index, label in enumerate(predicted):
        if label not in ("step", "pocket"):
            continue
        face = faces[index]
        if not face["normal"]:
            continue
        aligned = axis_of(face["normal"])
        neighbors = stock_neighbors(faces, [index], predicted)
        for axis in range(3):
            if (axis, 1) not in neighbors or (axis, -1) not in neighbors:
                continue
            if aligned and aligned[0] == axis:
                # 法向平行于贯通轴的面是台阶侧壁（切口本身），不是通道内壁。
                continue
            candidates[index] = axis
            break

    seen = set()
    for seed in sorted(candidates):
        if seed in seen:
            continue
        axis = candidates[seed]
        stack = [seed]
        seen.add(seed)
        members = []
        while stack:
            current = stack.pop()
            members.append(current)
            for other in faces[current]["adjacent"]:
                if other in candidates and candidates[other] == axis and other not in seen:
                    seen.add(other)
                    stack.append(other)
        if len(members) < 2:
            continue
        # 整组的开口必须只有这一轴的正负两端；还开着顶面的是通槽/台阶，不是通道。
        openings = set(stock_neighbors(faces, members, predicted))
        if openings != {(axis, 1), (axis, -1)}:
            continue
        bbox_min = [math.inf] * 3
        bbox_max = [-math.inf] * 3
        for index in members:
            union_bbox(bbox_min, bbox_max, faces[index])
        depth = high[axis] - low[axis]
        if depth > 0 and bbox_max[axis] - bbox_min[axis] >= 0.99 * depth:
            for index in members:
                predicted[index] = "passage"


def group_instances(faces, predicted):
    """
    同类且相邻的面归成一个特征实例（两个独立孔不会被合并）
    """
    parent = list(range(len(faces)))

    def find(index):
        while parent[index] != index:
            parent[index] = parent[parent[index]]
            index = parent[index]
        return index

    for index, face in enumerate(faces):
        if predicted[index] == "stock":
            continue
        for other in face["adjacent"]:
            if predicted[other] == predicted[index]:
                root_a, root_b = find(index), find(other)
                if root_a != root_b:
                    parent[root_b] = root_a

    groups = {}
    for index, face in enumerate(faces):
        if predicted[index] == "stock":
            continue
        groups.setdefault(find(index), []).append(index)
    return [(sorted(members), predicted[members[0]]) for members in groups.values()]


def describe(faces, members, label, predicted):
    bbox_min = [math.inf] * 3
    bbox_max = [-math.inf] * 3
    area = 0.0
    for index in members:
        union_bbox(bbox_min, bbox_max, faces[index])
        area += faces[index]["areaMm2"]
    extent = [round(bbox_max[axis] - bbox_min[axis], 4) for axis in range(3)]

    radii = sorted({round(faces[index]["radiusMm"], 4) for index in members
                    if faces[index]["surface"] in ("cylinder", "cone")
                    and faces[index]["radiusMm"]})
    heights = [faces[index]["heightMm"] for index in members
               if faces[index]["surface"] == "cylinder" and faces[index]["heightMm"]]
    depth = max(heights) if heights else min(extent)
    axis = next((faces[index]["axis"] for index in members
                 if faces[index]["surface"] == "cylinder" and faces[index]["axis"]), None)

    return {
        "class": label,
        "confidence": CONFIDENCE.get(label, "low"),
        "faceIndices": members,
        "faceCount": len(members),
        "areaMm2": round(area, 3),
        "extentMm": extent,
        "depthMm": round(depth, 3),
        "diameterMm": round(radii[0] * 2, 3) if len(radii) == 1 else None,
        "radiiMm": radii,
        "axis": axis,
        "openings": len({other for index in members
                         for other in faces[index]["adjacent"]
                         if predicted[other] == "stock"}),
    }


def classify(model):
    """
    返回 (每面粗类, 特征实例列表)
    """
    faces = model["faces"]
    predicted = predict(model)
    features = [describe(faces, members, label, predicted)
                for members, label in group_instances(faces, predicted)
                if label != "other"]
    features.sort(key=lambda item: (FEATURE_CLASSES.index(item["class"])
                                    if item["class"] in FEATURE_CLASSES else 99,
                                    -item["faceCount"]))
    return predicted, features


def classify_coarse(model):
    """
    只要每面粗类，供 benchmark 评测复用
    """
    return predict(model)


# 运行时入口

def inspect_shape(shape, heal=True, tolerance_mm=DEFAULT_TOLERANCE_MM):
    """
    对已读取的 OCCT 形状执行几何清理并返回加工特征清单
    """
    healing = None
    if heal:
        healed = heal_shape(shape, tolerance_mm)
        healing = healed["stats"]
        shape = healed["shape"]
    faces, adjacency = map_faces(shape)
    metrics = [read_face_metrics(face) for face in faces]
    annotate_blends(shape, metrics)
    for index, metric in enumerate(metrics):
        metric["adjacent"] = sorted(adjacency[index])
    model = build_model(metrics)
    _, features = classify(model)
    measured = measure_shape(shape)
    warnings = list((healing or {}).get("warnings") or [])
    if not features:
        warnings.append("未识别到加工特征：可能是自由曲面件、多实体装配，或特征朝内不可见")
    if measured["solidCount"] > 1:
        warnings.append("文件含 %d 个实体，特征清单按整体包围盒判定，多零件装配建议分件识别" % measured["solidCount"])
    counts = {}
    for item in features:
        counts[item["class"]] = counts.get(item["class"], 0) + 1
    return {
        "ok": True,
        "schema": SCHEMA,
        "bboxMm": model["bboxMm"],
        "faceCount": len(metrics),
        "solidCount": measured["solidCount"],
        "volumeMm3": measured["volumeMm3"],
        "featureCounts": counts,
        "features": [feature_payload(item) for item in features[:MAX_FEATURES]],
        "warnings": warnings[:12],
        "healing": healing,
    }


def inspect_step(step_path, heal=True, tolerance_mm=DEFAULT_TOLERANCE_MM):
    """
    读取 STEP 文件并返回加工特征清单
    """
    try:
        shape = read_shape(step_path)
    except Exception as error:
        return {"ok": False, "error": "STEP 导入失败：" + str(error)[:240]}
    return inspect_shape(shape, heal=heal, tolerance_mm=tolerance_mm)


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print(MARKER + json.dumps({"ok": False, "error": "缺少 STEP 路径"}, ensure_ascii=False))
        sys.exit(2)
    result = inspect_step(sys.argv[1])
    print(MARKER + json.dumps(result, ensure_ascii=False))
    sys.exit(0 if result.get("ok") else 1)
