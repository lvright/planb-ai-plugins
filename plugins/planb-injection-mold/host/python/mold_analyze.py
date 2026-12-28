"""
产品输入分析

把 STEP/IGES/STL/DXF/DWG/PDF 输入解析成模具方案需要的产品分析数据：包围盒、体积、表面积、
投影面积、壁厚、拔模角、孔与倒扣，并输出预览网格与实体产品 STEP
STEP/IGES 复用 planb-cadquery 插件的 shape healing 与面特征识别模块，DXF/DWG/PDF 复用其图纸解析模块

协议
    python3 mold_analyze.py --input request.json --output result.json
    request: { path, ext, workDir, options: { material, thicknessMm } }
    result: { ok, analysis, files, warnings, error }
    退出码 0 成功 / 1 可读错误 / 2 依赖缺失
"""
import json
import math
import os
import re
import shutil
import sys
import tempfile
import traceback

from mold_shell import align_shell

SCHEMA_ANALYSIS = "planb-mold/product/v1"
SCHEMA_MESH = "planb-mold/mesh/v1"
PLUGINS_ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
CADQUERY_PLUGIN = os.path.join(PLUGINS_ROOT, "planb-cadquery")
CAD_STEP_DIR = os.path.join(CADQUERY_PLUGIN, "host", "step")
CAD_DRAWING_DIR = os.path.join(CADQUERY_PLUGIN, "host", "drawing")
DEFAULT_THICKNESS_MM = 2.5
MAX_PRODUCT_TRIANGLES = 40000
MAX_WALL_RAYS = 120
MAX_WALL_FACES = 30
MAX_SOLID_FORMATS = ("step", "stp", "iges", "igs")
DRAWING_FORMATS = ("dxf", "dwg", "pdf")
MM_PER_PT = 25.4 / 72.0
EXIT_OK = 0
EXIT_ERROR = 1
EXIT_DEPENDENCY = 2

# 产品材料密度兜底值：宿主侧若能从材料目录读到密度会覆盖这里，保证单独跑分析时重量不为空
DENSITY_FALLBACK = {
    "ABS": 1.05, "PP": 0.91, "PE": 0.94, "PS": 1.05, "PC": 1.20,
    "PA66": 1.14, "PA6": 1.13, "POM": 1.41, "PBT": 1.31, "PMMA": 1.18,
    "PVC": 1.38, "TPE": 1.05, "PA6-GF30": 1.35,
}

PLASTIC_IDS = ["ABS", "PP", "PC", "PA66", "POM", "PBT", "PMMA", "PE", "PS", "PVC", "TPE", "PA6-GF30"]

MATERIAL_TEXT_RULES = [
    ("PA6-GF30", (r"PA6\s*[-+]\s*GF\s*30", r"PA66\s*[-+]\s*GF\s*30", r"尼龙加纤", r"加玻纤尼龙")),
    ("PA66", (r"PA66", r"尼龙66")),
    ("PA6", (r"PA6", r"尼龙")),
    ("PMMA", (r"PMMA", r"亚克力", r"压克力")),
    ("POM", (r"POM", r"赛钢")),
    ("PBT", (r"PBT",)),
    ("PC", (r"PC", r"聚碳酸酯")),
    ("PVC", (r"PVC",)),
    ("TPE", (r"TPE",)),
    ("ABS", (r"ABS",)),
    ("PP", (r"PP", r"聚丙烯")),
    ("PE", (r"PE", r"聚乙烯")),
    ("PS", (r"PS", r"聚苯乙烯")),
]


class DependencyError(RuntimeError):
    """
    Python 几何或图纸依赖缺失：宿主据此返回可执行的安装提示
    """


class AnalysisError(RuntimeError):
    """
    输入可读但几何无法分析：错误信息直接给用户
    """


def read_json(path):
    with open(path, "r", encoding="utf-8") as handle:
        return json.load(handle)


def write_json(path, payload):
    ensure_directory(os.path.dirname(os.path.abspath(path)))
    with open(path, "w", encoding="utf-8") as handle:
        json.dump(payload, handle, ensure_ascii=False)


def ensure_directory(path):
    if path:
        os.makedirs(path, exist_ok=True)
    return path


def notify(message):
    """
    诊断信息走 stderr，结果只走 --output 文件，避免污染协议
    """
    try:
        print("[mold-analyze] " + str(message), file=sys.stderr)
    except Exception:
        pass


def round_number(value, digits=3):
    try:
        number = float(value)
    except (TypeError, ValueError):
        return 0.0
    if not math.isfinite(number):
        return 0.0
    return round(number, digits)


def round_vector(values, digits=3):
    return [round_number(value, digits) for value in (values or [])]


def clamp_number(value, low, high, fallback=0.0):
    try:
        number = float(value)
    except (TypeError, ValueError):
        return fallback
    if not math.isfinite(number):
        return fallback
    return max(low, min(high, number))


def clean_text(value):
    return re.sub(r"\s+", " ", str(value or "")).strip()


def prepare_cad_paths():
    """
    同级 cadquery 插件目录：<plugins>/planb/planb-cadquery，缺失时给可执行提示
    """
    if not os.path.isdir(CADQUERY_PLUGIN):
        raise DependencyError(
            "需要启用 planb-cadquery 插件（提供图纸解析与 STEP 几何 Python 模块）；"
            "请先安装或启用 CADQuery 插件后重试")
    for directory in (CAD_STEP_DIR, CAD_DRAWING_DIR):
        if not os.path.isdir(directory):
            raise DependencyError(
                "planb-cadquery 插件缺少 Python 模块目录 " + os.path.basename(directory) +
                "；请更新 CADQuery 插件到包含图纸/STEP 模块的版本")
        if directory not in sys.path:
            sys.path.insert(0, directory)


def import_cadquery():
    try:
        import cadquery as cq
    except ImportError as exc:
        raise DependencyError(
            "需要安装 cadquery/OCP 才能做模具产品分析：python3 -m pip install cadquery（" + str(exc) + "）")
    return cq


def import_step_modules():
    prepare_cad_paths()
    try:
        import step_heal
        import step_inspect
    except ImportError as exc:
        raise DependencyError("三维模型读取组件不可用，请检查插件安装是否完整") from exc
    return step_heal, step_inspect


def import_drawing_modules():
    prepare_cad_paths()
    try:
        import drawing_dxf
        import drawing_views
    except ImportError as exc:
        raise DependencyError("二维图纸解析组件不可用，请检查插件安装是否完整") from exc
    return drawing_dxf, drawing_views


def import_fitz():
    try:
        import fitz
    except ImportError as exc:
        raise DependencyError(
            "PDF 输入需要 PyMuPDF：python3 -m pip install pymupdf（" + str(exc) + "）")
    return fitz


def import_numpy():
    try:
        import numpy
    except ImportError as exc:
        raise DependencyError("缺少网格解析组件，无法读取网格模型，请检查计算环境配置")
    return numpy


def normalize_axis(axis):
    """
    轴向统一成单位向量并把首个非零分量取正，便于孔合并与倒扣判断
    """
    values = [float(component or 0) for component in (axis or [])][:3]
    if len(values) < 3:
        return [0.0, 0.0, 1.0]
    length = math.sqrt(sum(value * value for value in values))
    if length <= 1e-9:
        return [0.0, 0.0, 1.0]
    values = [value / length for value in values]
    for value in values:
        if abs(value) > 1e-6:
            if value < 0:
                values = [-component for component in values]
            break
    return [round(value, 6) for value in values]


def axis_basis(axis):
    """
    给定轴向返回两个与它垂直的单位基，用于把空间位置降维成合并键
    """
    direction = normalize_axis(axis)
    reference = [0.0, 0.0, 1.0] if abs(direction[2]) < 0.9 else [1.0, 0.0, 0.0]
    first = [
        reference[1] * direction[2] - reference[2] * direction[1],
        reference[2] * direction[0] - reference[0] * direction[2],
        reference[0] * direction[1] - reference[1] * direction[0],
    ]
    first = normalize_axis(first)
    second = normalize_axis([
        direction[1] * first[2] - direction[2] * first[1],
        direction[2] * first[0] - direction[0] * first[2],
        direction[0] * first[1] - direction[1] * first[0],
    ])
    return first, second


def projected_center(center, axis):
    first, second = axis_basis(axis)
    return (
        round(sum(center[index] * first[index] for index in range(3)), 1),
        round(sum(center[index] * second[index] for index in range(3)), 1),
    )


def extent_along(bbox_mm, axis):
    direction = normalize_axis(axis)
    return sum(float(bbox_mm[index] or 0) * abs(direction[index]) for index in range(3))


def convex_hull_area(points):
    """
    XY 凸包面积：投影面积按最大轮廓取，凹口不计入
    """
    dataset = sorted(set((round(float(x), 4), round(float(y), 4)) for x, y in points))
    if len(dataset) < 3:
        return 0.0

    def cross(origin, first, second):
        return ((first[0] - origin[0]) * (second[1] - origin[1])
                - (first[1] - origin[1]) * (second[0] - origin[0]))

    lower = []
    for point in dataset:
        while len(lower) >= 2 and cross(lower[-2], lower[-1], point) <= 1e-9:
            lower.pop()
        lower.append(point)
    upper = []
    for point in reversed(dataset):
        while len(upper) >= 2 and cross(upper[-2], upper[-1], point) <= 1e-9:
            upper.pop()
        upper.append(point)
    hull = lower[:-1] + upper[:-1]
    if len(hull) < 3:
        return 0.0
    area = 0.0
    for index in range(len(hull)):
        current = hull[index]
        following = hull[(index + 1) % len(hull)]
        area += current[0] * following[1] - following[0] * current[1]
    return abs(area) / 2.0


def polygon_area(points):
    area = 0.0
    count = len(points)
    for index in range(count):
        current = points[index]
        following = points[(index + 1) % count]
        area += float(current[0]) * float(following[1]) - float(following[0]) * float(current[1])
    return abs(area) / 2.0


def tessellate_shape(shape, tolerance=0.25, angular_tolerance=0.35):
    """
    三角化实体并限制面数：超过上限逐步放宽容差，保证预览网格不会拖垮客户端
    """
    current = float(tolerance)
    angular = float(angular_tolerance)
    vertices = []
    triangles = []
    attempts = 0
    while attempts < 7:
        vertices, triangles = shape.tessellate(current, angular)
        if len(triangles) <= MAX_PRODUCT_TRIANGLES:
            break
        current *= 1.7
        angular = min(1.2, angular * 1.5)
        attempts += 1
    warning = ""
    if len(triangles) > MAX_PRODUCT_TRIANGLES:
        warning = "产品网格面数超过 " + str(MAX_PRODUCT_TRIANGLES) + "，已按最大容差采样，预览会偏粗糙"
    flat_vertices = []
    for vertex in vertices:
        flat_vertices.extend([round_number(vertex.x, 3), round_number(vertex.y, 3), round_number(vertex.z, 3)])
    flat_indices = []
    for triangle in triangles:
        flat_indices.extend([int(triangle[0]), int(triangle[1]), int(triangle[2])])
    return flat_vertices, flat_indices, warning


def write_product_mesh(workdir, vertices, indices, source, warnings):
    if len(indices) > 3 * MAX_PRODUCT_TRIANGLES:
        if CAD_DRAWING_DIR not in sys.path:
            sys.path.insert(0, CAD_DRAWING_DIR)
        from solid_check import reduce_preview
        points = [vertices[i:i + 3] for i in range(0, len(vertices), 3)]
        points, indices = reduce_preview(points, indices, MAX_PRODUCT_TRIANGLES, warnings)
        if not indices:
            return None
        vertices = [value for point in points for value in point]
    path = os.path.join(workdir, "product-mesh.json")
    write_json(path, {
        "schema": SCHEMA_MESH,
        "vertices": vertices,
        "indices": indices,
        "source": source,
    })
    return os.path.abspath(path)


def collect_vertex_projection(shape):
    from OCP.BRep import BRep_Tool
    from OCP.TopAbs import TopAbs_VERTEX
    from OCP.TopExp import TopExp_Explorer
    from OCP.TopoDS import TopoDS

    points = []
    explorer = TopExp_Explorer(shape, TopAbs_VERTEX)
    while explorer.More():
        vertex = TopoDS.Vertex_s(explorer.Current())
        point = BRep_Tool.Pnt_s(vertex)
        points.append((point.X(), point.Y()))
        explorer.Next()
    return points


def measure_shape_metrics(shape, step_modules):
    step_heal, step_inspect = step_modules
    faces, adjacency = step_inspect.map_faces(shape)
    metrics = []
    for face in faces:
        metric = step_inspect.read_face_metrics(face)
        metrics.append(metric)
    for index, metric in enumerate(metrics):
        metric["adjacent"] = sorted(adjacency[index])
    model = step_inspect.build_model(metrics)
    predicted, features = step_inspect.classify(model)
    measured = step_inspect.measure_shape(shape)
    return faces, metrics, model, features, measured


def sample_freeform_draft(face, metric):
    """
    B 样条/自由曲面侧面：按 UV 网格采样法向估算拔模角，返回 (拔模角, 权重) 列表
    """
    from OCP.BRepAdaptor import BRepAdaptor_Surface
    from OCP.BRepLProp import BRepLProp_SLProps
    from OCP.TopAbs import TopAbs_REVERSED

    samples = []
    try:
        surface = BRepAdaptor_Surface(face)
        flip = -1.0 if face.Orientation() == TopAbs_REVERSED else 1.0
        u_first = surface.FirstUParameter()
        u_last = surface.LastUParameter()
        v_first = surface.FirstVParameter()
        v_last = surface.LastVParameter()
        area = max(1.0, float(metric.get("areaMm2") or 1.0))
        weight = area / 9.0
        for u_step in (0.25, 0.5, 0.75):
            for v_step in (0.25, 0.5, 0.75):
                u = u_first + (u_last - u_first) * u_step
                v = v_first + (v_last - v_first) * v_step
                props = BRepLProp_SLProps(surface, u, v, 1, 1e-9)
                normal = props.Normal()
                vertical = abs(float(normal.Z()) * flip)
                if vertical > 0.5:
                    continue
                samples.append((math.degrees(math.asin(min(1.0, vertical))), weight))
    except Exception:
        return []
    return samples


def draft_statistics(metrics, faces=None):
    """
    拔模角：统计近竖直的侧面并按面积加权；平面直接用法向，自由曲面按法向采样
    """
    samples = []
    freeform_sampled = False
    for index, metric in enumerate(metrics):
        area = float(metric.get("areaMm2") or 0)
        if area <= 0.5:
            continue
        surface = metric.get("surface")
        if surface == "plane":
            normal = metric.get("normal")
            if not normal:
                continue
            vertical = abs(float(normal[2]))
            if vertical > 0.5:
                continue
            draft = math.degrees(math.asin(min(1.0, max(-1.0, vertical))))
            samples.append((draft, area))
        elif surface == "cylinder":
            axis = normalize_axis(metric.get("axis"))
            if abs(axis[2]) >= 0.999:
                samples.append((0.0, area))
        elif surface == "cone":
            axis = normalize_axis(metric.get("axis"))
            half_angle = metric.get("halfAngleDeg")
            if abs(axis[2]) >= 0.999 and half_angle is not None:
                samples.append((abs(float(half_angle)), area))
        elif surface in ("bspline", "bezier", "other", "sphere", "torus") and faces and index < len(faces):
            sampled = sample_freeform_draft(faces[index], metric)
            if sampled:
                freeform_sampled = True
                samples.extend(sampled)
    if not samples:
        return {"min": 0.0, "mean": 0.0, "weightedMean": 0.0, "freeformSampled": False}
    values = [item[0] for item in samples]
    total_area = sum(item[1] for item in samples)
    weighted = sum(item[0] * item[1] for item in samples) / total_area if total_area > 0 else 0.0
    return {
        "min": round_number(min(values), 2),
        "mean": round_number(sum(values) / len(values), 2),
        "weightedMean": round_number(weighted, 2),
        "freeformSampled": freeform_sampled,
    }


def detect_holes(metrics, bbox_mm):
    """
    圆柱孔识别：整圆朝内的圆柱面就是孔壁，同轴同径的相邻面合并成一个孔
    """
    raw = []
    for metric in metrics:
        if metric.get("surface") != "cylinder":
            continue
        if metric.get("inward") is not True:
            continue
        # 允许 300° 以上的近整圆：孔被相邻面切分时会留下小缺口
        if not metric.get("fullTurn") and float(metric.get("uRangeDeg") or 0) < 300.0:
            continue
        diameter = round_number(float(metric.get("radiusMm") or 0) * 2.0, 3)
        if diameter <= 0.2:
            continue
        axis = normalize_axis(metric.get("axis"))
        low = metric.get("bboxMin") or [0, 0, 0]
        high = metric.get("bboxMax") or [0, 0, 0]
        center = [(float(low[index]) + float(high[index])) / 2.0 for index in range(3)]
        depth = float(metric.get("heightMm") or 0) or extent_along([float(high[index]) - float(low[index]) for index in range(3)], axis)
        raw.append({
            "axis": axis,
            "diameterMm": diameter,
            "center": center,
            "depthMm": max(0.01, depth),
            "bboxMin": [float(value) for value in low],
            "bboxMax": [float(value) for value in high],
        })
    groups = {}
    for hole in raw:
        key = (tuple(hole["axis"]), round(hole["diameterMm"], 1),
               projected_center(hole["center"], hole["axis"]))
        if key not in groups:
            groups[key] = []
        groups[key].append(hole)
    holes = []
    for items in groups.values():
        low = [min(item["bboxMin"][index] for item in items) for index in range(3)]
        high = [max(item["bboxMax"][index] for item in items) for index in range(3)]
        axis = items[0]["axis"]
        center = [(low[index] + high[index]) / 2.0 for index in range(3)]
        diameter = round_number(sum(item["diameterMm"] for item in items) / len(items), 3)
        depth = max(item["depthMm"] for item in items)
        span = extent_along(bbox_mm, axis)
        through = bool(span > 0 and depth >= span * 0.9)
        holes.append({
            "diameterMm": diameter,
            "depthMm": round_number(depth, 2),
            "through": through,
            "axis": axis,
            "center": center,
            "mode": "z" if abs(axis[2]) >= 0.9 else "side",
        })
    holes.sort(key=lambda item: (item["diameterMm"], item["center"][0], item["center"][1], item["center"][2]))
    result = []
    for index, hole in enumerate(holes):
        result.append({
            "id": "H" + str(index + 1),
            "diameterMm": hole["diameterMm"],
            "depthMm": hole["depthMm"],
            "through": hole["through"],
            "axis": hole["axis"],
            "xMm": round_number(hole["center"][0], 2),
            "yMm": round_number(hole["center"][1], 2),
            "zMm": round_number(hole["center"][2], 2),
            "mode": hole["mode"],
        })
    return result


def detect_undercuts(holes, metrics, features=None):
    """
    倒扣：非 Z 向孔需要滑块；横向凸台外圆与侧向口袋/通道也按倒扣提示
    """
    undercuts = []
    for hole in holes:
        if hole.get("mode") != "side":
            continue
        undercuts.append({
            "id": "U" + str(len(undercuts) + 1),
            "kind": "side-hole",
            "axis": hole["axis"],
            "sizeMm": hole["diameterMm"],
            "note": "侧向孔（Φ" + str(hole["diameterMm"]) + " mm）需滑块或斜顶成型，脱模方向不能直接抽芯",
        })
    for metric in metrics:
        if metric.get("surface") != "cylinder":
            continue
        if metric.get("inward") or not metric.get("fullTurn"):
            continue
        axis = normalize_axis(metric.get("axis"))
        if abs(axis[2]) >= 0.9:
            continue
        diameter = round_number(float(metric.get("radiusMm") or 0) * 2.0, 3)
        if diameter <= 0.5:
            continue
        undercuts.append({
            "id": "U" + str(len(undercuts) + 1),
            "kind": "boss",
            "axis": axis,
            "sizeMm": diameter,
            "note": "横向凸台（Φ" + str(diameter) + " mm）构成侧向倒扣，需要滑块或斜顶",
        })
    known = {(tuple(item["axis"]), round(item["sizeMm"], 1))
             for item in undercuts if item.get("kind") == "side-hole"}
    for feature in features or []:
        name = feature.get("class")
        if name not in ("pocket", "passage", "hole"):
            continue
        axis = normalize_axis(feature.get("axis"))
        if abs(axis[2]) >= 0.9:
            continue
        diameter = feature.get("diameterMm")
        extent = feature.get("extentMm") or []
        size = float(diameter) if diameter else (max(extent) if extent else 0.0)
        if size <= 0.5:
            continue
        key = (tuple(axis), round(size, 1))
        if name == "hole":
            if key in known:
                continue
            known.add(key)
            kind = "side-hole"
            note = "侧向孔（特征识别 Φ" + str(round_number(size, 2)) + " mm）需滑块或斜顶成型"
        else:
            kind = "side-opening"
            note = "侧向口袋或通道（尺寸约 " + str(round_number(size, 2)) + " mm）构成倒扣，需要滑块或斜顶"
        undercuts.append({
            "id": "U" + str(len(undercuts) + 1),
            "kind": kind,
            "axis": axis,
            "sizeMm": round_number(size, 2),
            "note": note,
        })
        if len(undercuts) >= 12:
            break
    return undercuts


def profiled_undercuts(holes, metrics, features, box):
    """
    合并共轴相接的侧向阶梯孔，同一孔壁在几何分类中的口袋实例不再重复生成滑块
    """
    groups = []
    members = set()
    for hole in holes:
        if hole["mode"] != "side":
            continue
        axis = hole["axis"]
        coord = [hole[key] for key in ("xMm", "yMm", "zMm")]
        axial = sum(a * b for a, b in zip(coord, axis))
        start, end = axial - hole["depthMm"] / 2, axial + hole["depthMm"] / 2
        radial = [p - a * axial for p, a in zip(coord, axis)]
        for group in groups:
            if (axis == group["axis"] and math.dist(group["radial"], radial) < 0.02
                    and start <= group["end"] + 0.05 and end >= group["start"] - 0.05):
                group["start"] = min(start, group["start"])
                group["end"] = max(end, group["end"])
                group["holes"].append(hole)
                break
        else:
            groups.append({"axis": axis, "radial": radial, "start": start, "end": end, "holes": [hole]})
        for index, metric in enumerate(metrics):
            if metric.get("surface") != "cylinder" or not metric.get("inward") or not metric.get("fullTurn"):
                continue
            center = [(a+b)/2 for a,b in zip(metric["bboxMin"], metric["bboxMax"])]
            if (normalize_axis(metric["axis"]) == axis and math.dist(coord, center) < 0.02
                    and abs(2 * metric["radiusMm"] - hole["diameterMm"]) < 0.002):
                members.add(index)
    others = [f for f in features if not members.intersection(f.get("faceIndices", []))]
    undercuts = detect_undercuts([], metrics, others)
    for group in groups:
        axis = group["axis"]
        center = sum(a*b for a,b in zip(box.center.toTuple(), axis))
        side = 1 if (group["start"] + group["end"])/2 >= center else -1
        items = group["holes"]
        biggest = max(items, key=lambda h: h["diameterMm"])
        sizes = "、".join("Φ" + str(h["diameterMm"]) for h in items)
        undercuts.append({"id": "U" + str(len(undercuts) + 1), "kind": "side-hole",
                          "axis": [side * a for a in axis], "sizeMm": biggest["diameterMm"],
                          "holeId": biggest["id"], "holeIds": [h["id"] for h in items],
                          "note": "侧向" + ("阶梯孔" if len(items) > 1 else "孔") + "（" + sizes + " mm），需复核抽芯闭合与行程"})
    return undercuts


def wall_thickness_by_rays(shape, faces, metrics, bbox_mm, verified_shell=False):
    """
    已确认的直壁壳只朝材料内部测量，其余形状保留双向采样
    """
    from OCP.BRepAdaptor import BRepAdaptor_Surface
    from OCP.BRepClass import BRepClass_FaceClassifier
    from OCP.BRepGProp import BRepGProp
    from OCP.BRepLProp import BRepLProp_SLProps
    from OCP.GProp import GProp_GProps
    from OCP.IntCurvesFace import IntCurvesFace_ShapeIntersector
    from OCP.TopAbs import TopAbs_IN, TopAbs_REVERSED
    from OCP.gp import gp_Dir, gp_Lin, gp_Pnt

    candidates = []
    for index, metric in enumerate(metrics):
        if metric.get("surface") != "plane":
            continue
        if float(metric.get("areaMm2") or 0) < 1.0:
            continue
        candidates.append(index)
    candidates.sort(key=lambda index: -float(metrics[index].get("areaMm2") or 0))
    candidates = candidates[:MAX_WALL_FACES]
    if not candidates:
        return [], []
    intersector = IntCurvesFace_ShapeIntersector()
    intersector.Load(shape, 1e-6)
    max_distance = max(2.0, min(40.0, 0.8 * max(bbox_mm or [10, 10, 10])))
    samples = []
    face_limits = []
    for index in candidates:
        face = faces[index]
        try:
            surface = BRepAdaptor_Surface(face)
            props = GProp_GProps()
            BRepGProp.SurfaceProperties_s(face, props)
            center = props.CentreOfMass()
            # 环形口沿的面心可能落在空腔中，向外射线还可能跨过空腔击中另一侧内壁。
            if verified_shell and BRepClass_FaceClassifier(face, center, 1e-6).State() != TopAbs_IN:
                continue
            u = (surface.FirstUParameter() + surface.LastUParameter()) / 2.0
            v = (surface.FirstVParameter() + surface.LastVParameter()) / 2.0
            local = BRepLProp_SLProps(surface, u, v, 1, 1e-9)
            normal = local.Normal()
            flip = -1.0 if face.Orientation() == TopAbs_REVERSED else 1.0
            outward = [normal.X() * flip, normal.Y() * flip, normal.Z() * flip]
            origin = [center.X(), center.Y(), center.Z()]
            face_values = []
            for sign in ((-1.0,) if verified_shell else (1.0, -1.0)):
                direction = [sign * outward[0], sign * outward[1], sign * outward[2]]
                start = [origin[0] + direction[0] * 0.01, origin[1] + direction[1] * 0.01,
                         origin[2] + direction[2] * 0.01]
                line = gp_Lin(gp_Pnt(start[0], start[1], start[2]),
                              gp_Dir(direction[0], direction[1], direction[2]))
                intersector.Perform(line, 0.0, max_distance + 5.0)
                nearest = None
                point = gp_Pnt(origin[0], origin[1], origin[2])
                for hit in range(1, intersector.NbPnt() + 1):
                    distance = intersector.Pnt(hit).Distance(point)
                    if distance < 0.12 or distance > max_distance:
                        continue
                    if nearest is None or distance < nearest:
                        nearest = distance
                if nearest is not None:
                    samples.append(nearest)
                    face_values.append(nearest)
            if face_values:
                face_limits.append((min(face_values), max(face_values)))
        except Exception:
            continue
        if len(samples) >= MAX_WALL_RAYS:
            break
    return samples, face_limits


def wall_thickness_from_volume(volume_mm3, surface_area_mm2):
    if surface_area_mm2 <= 0:
        return None
    return 2.0 * float(volume_mm3) / float(surface_area_mm2)


def summarize_wall_thickness(samples, volume_mm3, surface_area_mm2):
    values = [float(value) for value in samples if value is not None and value > 0.1]
    if len(values) >= 2:
        values.sort()
        keep = values[:int(len(values) * 0.95) + 1]
        return {
            "min": round_number(min(keep), 3),
            "mean": round_number(sum(keep) / len(keep), 3),
            "method": "ray-sample",
        }
    fallback = wall_thickness_from_volume(volume_mm3, surface_area_mm2)
    if fallback and fallback > 0:
        return {"min": round_number(fallback, 3), "mean": round_number(fallback, 3), "method": "2v/s"}
    return {"min": 0.0, "mean": 0.0, "method": "2v/s"}


def count_feature_classes(features, holes):
    counts = {"hole": len(holes), "pocket": 0, "step": 0, "passage": 0, "chamfer": 0, "fillet": 0}
    for feature in features or []:
        name = feature.get("class")
        if name in counts and name != "hole":
            counts[name] += 1
    return counts


def summarize_geometry(metrics, features, healed_stats, source, measured):
    """
    记录实体几何保真度，供模具方案和加工图纸核对输入是否被简化
    """
    surface_types = {}
    for metric in metrics or []:
        name = str(metric.get("surface") or "other")
        surface_types[name] = surface_types.get(name, 0) + 1
    before = (healed_stats or {}).get("before") or {}
    box = source.BoundingBox()
    return {
        "representation": "BREP",
        "sourceFaceCount": int(before.get("faces") or 0),
        "sourceEdgeCount": len(source.Edges()),
        "faceCount": len(metrics),
        "edgeCount": len(measured.Edges()),
        "surfaceTypes": surface_types,
        "originMm": round_vector([box.center.x, box.center.y, box.zmin], 6),
        "featureInstanceCount": len(features or []),
        "healingAccepted": bool((healed_stats or {}).get("accepted", True)),
        "volumeDeltaPct": round_number((healed_stats or {}).get("volumeDeltaPct"), 4),
    }


def copy_solid_to_product(source_path, ext, workdir):
    target = os.path.join(workdir, "product.step")
    if ext in ("step", "stp"):
        if os.path.realpath(source_path) != os.path.realpath(target):
            shutil.copyfile(source_path, target)
        return os.path.abspath(target)
    cq = import_cadquery()
    try:
        workplane = import_solid_workplane(cq, source_path)
        cq.exporters.export(workplane, target)
    except Exception as exc:
        raise AnalysisError("三维模型转换失败，请先用建模软件另存为通用三维格式后再试")
    return os.path.abspath(target)


def import_solid_workplane(cq, source_path):
    """
    统一入口：STEP 优先，IGES 走 OCP 的 IGES 读取器
    """
    extension = os.path.splitext(source_path)[1].lower()
    if extension in (".step", ".stp"):
        return cq.importers.importStep(source_path)
    if extension in (".iges", ".igs"):
        from OCP.IGESControl import IGESControl_Reader

        reader = IGESControl_Reader()
        status = reader.ReadFile(source_path)
        if status != 1:
            raise AnalysisError("三维模型读取失败，请先用建模软件转换为受支持的三维格式后再试")
        reader.TransferRoots()
        shape = reader.OneShape()
        if shape is None or shape.IsNull():
            raise AnalysisError("三维模型没有可用的实体几何，请先转换成通用三维格式")
        return cq.Workplane(obj=cq.Shape.cast(shape))
    raise AnalysisError("不是可导入的实体格式：" + extension)


def analyze_solid_product(source_path, ext, workdir, options):
    """
    STEP/IGES：几何清理、面指标、投影面积、拔模、壁厚、孔与倒扣，并输出网格与产品 STEP
    """
    cq = import_cadquery()
    step_heal, step_inspect = import_step_modules()
    warnings = []
    try:
        workplane = import_solid_workplane(cq, source_path)
        original = workplane.val().wrapped
    except AnalysisError:
        raise
    except Exception as exc:
        raise AnalysisError("实体导入失败（" + ext + "）：" + str(exc)[:300]
                            + "；请确认文件未损坏且为有效的 STEP/IGES 文件")
    # 调姿保留原件的曲面和拓扑，合并同域面仅用于识别被拆成多段的圆孔。
    source = cq.Shape.cast(original)
    oriented, shell = align_shell(cq, source, options.get("orientation", "auto"))
    # 旧版宿主会丢弃环带与朝向，转而按包络高度分型，升级后混用会产生错误装配。
    if shell and shell.get("method") == "profiled" and not options.get("profiledParting"):
        raise AnalysisError("当前运行的注塑插件不支持多层壳体分型，请完全退出并重新打开 iUniva 后从原件生成。")
    healed = step_heal.heal_shape(oriented.wrapped, 0.001)
    shape = healed["shape"]
    if shell:
        if shell.get("method") == "profiled":
            warnings.append("多层壳体原开口 " + shell["sourceOpening"] + " 对准动模侧 −Z，最宽环带距产品最低面 "
                            + str(shell["partingPositionMm"]) + " mm。须复核内筋、侧孔及凸缘倒扣与脱离行程。")
        else:
            warnings.append("直壁开口壳已按口沿分型，原开口 " + shell["sourceOpening"] + " 对准动模侧 −Z，内深 "
                            + str(shell["depthMm"]) + " mm。请核对开模方向、拔模及制品留模侧。")
    warnings.extend((healed.get("stats") or {}).get("warnings") or [])
    faces, metrics, model, features, measured = measure_shape_metrics(shape, (step_heal, step_inspect))
    box = oriented.BoundingBox()
    bbox = [box.xlen, box.ylen, box.zlen]
    volume = float(measured["volumeMm3"] or 0)
    surface_area = sum(float(metric.get("areaMm2") or 0) for metric in metrics)
    projected = shell["projectedAreaMm2"] if shell else convex_hull_area(collect_vertex_projection(shape))
    holes = detect_holes(metrics, bbox)
    if shell and shell.get("method") == "profiled":
        from mold_seats import gate_seat
        shell["gateSeat"] = gate_seat(cq, oriented, shell)
        undercuts = profiled_undercuts(holes, metrics, features, box)
    else:
        undercuts = detect_undercuts(holes, metrics, features)
    samples, face_limits = wall_thickness_by_rays(shape, faces, metrics, bbox, verified_shell=bool(shell))
    thickness = summarize_wall_thickness(samples, volume, surface_area)
    draft_raw = draft_statistics(metrics, faces)
    draft = {
        "min": draft_raw["min"],
        "mean": draft_raw["mean"],
        "weightedMean": draft_raw["weightedMean"],
    }
    if measured.get("solidCount", 1) > 1:
        warnings.append("输入含 " + str(measured["solidCount"]) + " 个实体，按整体包围盒分析；多零件装配建议分件输入")
    if not holes:
        warnings.append("未识别到圆柱孔：可能是自由曲面孔、异形孔或特征朝内，孔数与孔径按 0 处理")
    material = normalize_material(options.get("material"))
    density = DENSITY_FALLBACK.get(material, 1.0) if material else 1.0
    shape_object = cq.Shape.cast(shape)
    geometry = summarize_geometry(metrics, features, healed.get("stats"), oriented, shape_object)
    try:
        vertices, indices, mesh_warning = tessellate_shape(shape_object)
    except Exception as exc:
        raise AnalysisError("产品三角化失败：" + str(exc)[:240])
    if mesh_warning:
        warnings.append(mesh_warning)
    mesh_path = write_product_mesh(workdir, vertices, indices, "step", warnings)
    if shell:
        step_path = os.path.abspath(os.path.join(workdir, "product.step"))
        if os.path.realpath(source_path) == os.path.realpath(step_path):
            step_path = os.path.abspath(os.path.join(workdir, "oriented-product.step"))
        cq.exporters.export(oriented, step_path)
    else:
        step_path = copy_solid_to_product(source_path, ext, workdir)
    thickness_mm = round_number((options.get("thicknessMm") or 0), 3)
    return {
        "analysis": {
            "schema": SCHEMA_ANALYSIS,
            "source": {
                "file": os.path.basename(source_path),
                "format": ext,
                "name": os.path.splitext(os.path.basename(source_path))[0],
                "base": "3d",
                "pythonUsed": True,
                "warnings": warnings,
            },
            "product": {
                "openShell": shell,
                "bboxMm": {"x": round_number(bbox[0], 2), "y": round_number(bbox[1], 2), "z": round_number(bbox[2], 2)},
                "volumeMm3": round_number(volume, 1),
                "surfaceAreaMm2": round_number(surface_area, 1),
                "weightG": round_number(volume / 1000.0 * density, 1),
                "projectedAreaMm2": round_number(projected, 1),
                "solidCount": int(measured.get("solidCount") or 1),
                "faceCount": len(metrics),
                "wallThicknessMm": thickness,
                "draftDeg": draft,
                "holes": holes,
                "undercuts": undercuts,
                "features": count_feature_classes(features, holes),
                "geometry": geometry,
                "materialHint": material,
                "thicknessHintMm": thickness_mm if thickness_mm > 0 else None,
            },
            "drawing": None,
            "productMeshPath": mesh_path,
            "productStepPath": step_path,
            "risks": [],
            "notes": [
                "三维模型经几何清理后分析，体积与面积按实体几何计算",
                "投影面积取封闭口沿外轮廓，保留实际圆角" if shell else "投影面积为全部顶点 XY 凸包面积，凹口不计入",
                "壁厚按平面面心法向射线采样估算",
                "孔由圆柱面几何识别，同轴同径面合并；侧向孔、横向凸台与侧向口袋按倒扣输出",
                "拔模角按平面与曲面法向采样估算，水平面不计入",
            ],
        },
        "files": [
            {"path": mesh_path, "label": "产品预览网格"},
            {"path": step_path, "label": "产品模型"},
        ],
        "warnings": warnings,
    }


def normalize_material(value):
    """
    材料标识归一化到材料目录的塑料 id；未知返回 None
    """
    raw = clean_text(value).upper()
    if not raw:
        return None
    compact = raw.replace(" ", "").replace("_", "")
    for material in PLASTIC_IDS:
        if compact == material.replace("-", ""):
            return material
    aliases = {
        "PA6+GF30": "PA6-GF30",
        "PA66+GF30": "PA6-GF30",
        "PA66-GF30": "PA6-GF30",
        "PA6GF30": "PA6-GF30",
        "NYLON": "PA6",
        "聚丙烯": "PP",
        "聚乙烯": "PE",
        "聚碳酸酯": "PC",
        "亚克力": "PMMA",
        "赛钢": "POM",
    }
    for token, material in aliases.items():
        if token in compact:
            return material
    for material, patterns in MATERIAL_TEXT_RULES:
        for pattern in patterns:
            try:
                if re.search(pattern, compact, re.IGNORECASE):
                    return material
            except re.error:
                continue
    return None


def parse_material_texts(texts):
    for text in texts or []:
        upper = str(text or "").upper()
        for material, patterns in MATERIAL_TEXT_RULES:
            for pattern in patterns:
                try:
                    if re.search(pattern, upper, re.IGNORECASE):
                        return material
                except re.error:
                    continue
    return None


def parse_thickness_texts(texts):
    """
    从各类图纸文字里解析板厚/料厚：参数优先，其次板厚、T=、δ= 等常见写法
    """
    patterns = (
        r"(?:板厚|料厚|壁厚|厚度|肉厚)\s*[=:：]?\s*(\d+(?:\.\d+)?)",
        r"(?:^|[\s(（])T\s*[=:：]\s*(\d+(?:\.\d+)?)",
        r"(?:^|[\s(（])T(\d+(?:\.\d+)?)",
        r"δ\s*[=:：]?\s*(\d+(?:\.\d+)?)",
        r"(?:^|[\s(（])t\s*[=:：]\s*(\d+(?:\.\d+)?)",
    )
    for pattern in patterns:
        for text in texts or []:
            match = re.search(pattern, str(text or ""), re.IGNORECASE)
            if not match:
                continue
            try:
                value = float(match.group(1))
            except (TypeError, ValueError):
                continue
            if 0.2 <= value <= 30.0:
                return round(value, 3)
    return None


def parse_scale_texts(texts):
    """
    图纸比例标注：1:2 记为 2，1:1 记为 1
    """
    for text in texts or []:
        match = re.search(r"(?<!\d)(\d+(?:\.\d+)?)\s*:\s*(\d+(?:\.\d+)?)", str(text or ""))
        if not match:
            continue
        try:
            first = float(match.group(1))
            second = float(match.group(2))
        except (TypeError, ValueError):
            continue
        if first > 0 and second > 0:
            ratio = second / first
            if 0.02 <= ratio <= 50.0:
                return round(ratio, 3)
    return None


def scan_dxf_texts(dxf_path):
    """
    全局扫描 DXF 文本：标题栏与技术要求里的板厚往在视图包围盒之外
    """
    import ezdxf

    values = []
    document = ezdxf.readfile(dxf_path)
    for entity in document.modelspace():
        kind = entity.dxftype()
        try:
            if kind == "TEXT":
                values.append(entity.dxf.text)
            elif kind == "MTEXT":
                values.append(entity.plain_text() if hasattr(entity, "plain_text") else entity.text)
            elif kind == "INSERT":
                for attrib in getattr(entity, "attribs", []):
                    values.append(attrib.dxf.text)
        except Exception:
            continue
        if len(values) >= 4000:
            break
    return [clean_text(value) for value in values if clean_text(value)]


def choose_drawing_view(views):
    """
    选主视图：面积优先，闭合轮廓与外形视图加分，剖视图降权
    """
    best = None
    best_score = 0.0
    for view in views or []:
        points = view.get("profilePointsMm") or []
        if len(points) < 3:
            continue
        width = float(view.get("widthMm") or 0)
        height = float(view.get("heightMm") or 0)
        if width <= 0.5 or height <= 0.5:
            continue
        score = width * height
        if view.get("profileClosed"):
            score *= 1.25
        if view.get("viewKind") != "section":
            score *= 1.2
        if view.get("holes"):
            score *= 1.05
        if score > best_score:
            best_score = score
            best = view
    return best


def select_drawing_holes(view):
    """
    主视图圆孔：优先取闭环包含性判定的孔，退化时按圆直径占比筛选，同心圆只留最小直径
    """
    points = view.get("profilePointsMm") or []
    xs = [float(point[0]) for point in points]
    ys = [float(point[1]) for point in points]
    span = min(max(xs) - min(xs), max(ys) - min(ys)) if points else 0.0
    circles = []
    for circle in view.get("holes") or []:
        diameter = float(circle.get("diameter") or 0)
        if diameter <= 0.2 or (span > 0 and diameter >= span * 0.98):
            continue
        circles.append({"xMm": float(circle.get("x") or 0), "yMm": float(circle.get("y") or 0), "diameterMm": diameter})
    if not circles:
        for circle in view.get("holeCandidates") or []:
            diameter = float(circle.get("diameter") or 0)
            if diameter <= 0.2 or (span > 0 and diameter >= span * 0.45):
                continue
            circles.append({"xMm": float(circle.get("x") or 0), "yMm": float(circle.get("y") or 0), "diameterMm": diameter})
    groups = []
    for circle in circles:
        for group in groups:
            distance = math.hypot(circle["xMm"] - group[0]["xMm"], circle["yMm"] - group[0]["yMm"])
            if distance <= 0.02:
                group.append(circle)
                break
        else:
            groups.append([circle])
    selected = []
    for group in groups:
        smallest = min(group, key=lambda item: item["diameterMm"])
        selected.append({
            "xMm": round_number(smallest["xMm"], 3),
            "yMm": round_number(smallest["yMm"], 3),
            "diameterMm": round_number(smallest["diameterMm"], 3),
        })
    selected.sort(key=lambda item: (item["diameterMm"], item["xMm"], item["yMm"]))
    return selected


def collect_drawing_texts(dxf_path, view, payload, extra_texts=None):
    values = []
    for item in view.get("texts") or []:
        values.append(item.get("text"))
    for item in extra_texts or []:
        values.append(item)
    if payload:
        title = payload.get("title") or {}
        for key in ("name", "number", "material", "scale"):
            values.append(title.get(key))
        calibration = payload.get("calibration") or {}
        values.append(calibration.get("drawingScale"))
    if dxf_path and os.path.isfile(dxf_path):
        try:
            values.extend(scan_dxf_texts(dxf_path))
        except Exception:
            pass
    texts = []
    for value in values:
        text = clean_text(value)
        if text and text not in texts:
            texts.append(text)
    return texts[:200]


def build_extruded_product(workdir, outline, holes, windows, thickness):
    from solid_check import extrude_plate

    xs, ys = zip(*outline)
    cx = (min(xs) + max(xs)) / 2
    cy = (min(ys) + max(ys)) / 2
    local = [(x - cx, y - cy) for x, y in outline]
    openings = [dict(hole, xMm=hole["xMm"] - cx, yMm=hole["yMm"] - cy) for hole in holes]
    for window in windows:
        openings.append({"id": window["id"], "pointsMm": [(x - cx, y - cy) for x, y in window["pointsMm"]]})
    step_path = os.path.abspath(os.path.join(workdir, "product.step"))
    try:
        solid, report = extrude_plate(step_path, local, openings, thickness)
    except Exception as exc:
        raise AnalysisError("产品板件实体生成失败，" + str(exc)[:240]) from exc
    return solid, step_path, report


def analyze_drawing_product(source_path, ext, workdir, options):
    """
    DXF/DWG/PDF：提取主视图外轮廓与圆孔，读取厚度/材料，拉伸成产品实体
    """
    cq = import_cadquery()
    drawing_dxf, drawing_views = import_drawing_modules()
    warnings = []
    payload = None
    dxf_path = source_path
    texts = []
    # 图纸解析的中间文件（转换 DXF、视图 PNG、临时 DXG）放系统临时目录，
    # input/ 只保留契约要求的分析 JSON、报告、产品网格与产品 STEP
    scratch = tempfile.mkdtemp(prefix="planb-injection-mold-drawing-")
    try:
        if ext == "pdf":
            view, pdf_texts, pdf_warnings = extract_pdf_drawing(source_path, scratch, drawing_views, drawing_dxf)
            texts = list(pdf_texts)
            warnings.extend(pdf_warnings)
            title_value = os.path.splitext(os.path.basename(source_path))[0]
            scale_value = parse_scale_texts(texts)
        else:
            if ext == "dwg":
                try:
                    dxf_path, convert_warnings, _converted = drawing_dxf.convert_dwg(source_path, scratch)
                except Exception as exc:
                    raise AnalysisError(str(exc)[:600] if str(exc).strip()
                                        else "DWG 转换失败；请安装 ODA File Converter，或从 CAD 导出 DXF 后重试")
                warnings.extend(convert_warnings)
            try:
                payload = drawing_dxf.extract(dxf_path, scratch, render_preview=False)
            except Exception as exc:
                raise AnalysisError("图纸解析失败：" + str(exc)[:300])
            warnings.extend(payload.get("warnings") or [])
            view = choose_drawing_view(payload.get("views") or [])
            if view is None:
                raise AnalysisError("图纸中没有找到闭合的产品主视图；请确认图纸包含零件外形轮廓，或提供带闭合轮廓的二维图纸")
            if view.get("profileClosed") is False:
                raise AnalysisError("主视图轮廓未闭合或存在自交，请修复缺口、交叉边后重新导入。")
            if (payload.get("calibration") or {}).get("source") == "mixed":
                raise AnalysisError("图纸混用多个比例，请单独导出等比例产品主视图后重新导入。")
            texts = collect_drawing_texts(dxf_path, view, payload)
            title_raw = payload.get("title") or {}
            title_value = clean_text(title_raw.get("name")) or clean_text(title_raw.get("number")) or os.path.splitext(
                os.path.basename(source_path))[0]
            scale_value = parse_scale_texts([title_raw.get("scale")])
            if scale_value is None:
                calibration = payload.get("calibration") or {}
                scale_value = round_number(calibration.get("scaleRatio") or 1.0, 3)
    finally:
        shutil.rmtree(scratch, ignore_errors=True)
    view = drawing_dxf.model_profile(view)
    outline = [(round_number(point[0], 3), round_number(point[1], 3)) for point in (view.get("profilePointsMm") or [])]
    if len(outline) < 3:
        raise AnalysisError("主视图外轮廓点数不足，无法拉伸成产品实体；请提供带闭合轮廓的二维图纸")
    holes = select_drawing_holes(view)
    requested_thickness = clamp_number(options.get("thicknessMm"), 0.0, 60.0, 0.0)
    parsed_thickness = parse_thickness_texts(texts)
    if requested_thickness > 0:
        thickness = round_number(requested_thickness, 3)
        thickness_source = "参数"
    elif parsed_thickness:
        thickness = parsed_thickness
        thickness_source = "图纸文本"
    else:
        thickness = DEFAULT_THICKNESS_MM
        thickness_source = "假设"
        warnings.append("厚度未从图纸解析，按 " + str(DEFAULT_THICKNESS_MM) + " mm 假设；可在生成时指定板厚")
    material = normalize_material(options.get("material")) or parse_material_texts(texts)
    windows = [{"id": "W" + str(index), "pointsMm": item["pointsMm"], "throughAssumed": True}
               for index, item in enumerate(view.get("pockets") or [], start=1)
               if len(item.get("pointsMm") or []) >= 3]
    if windows:
        warnings.append("主视图有 %d 个非圆内轮廓，已按贯通开口建模。请结合剖视图复核深度、台阶和岛形。" % len(windows))
    solid, step_path, verification = build_extruded_product(workdir, outline, holes, windows, thickness)
    box = solid.BoundingBox()
    bbox = [box.xlen, box.ylen, box.zlen]
    volume = float(solid.Volume())
    surface_area = float(solid.Area())
    face_count = len(solid.Faces())
    projected = abs(polygon_area(outline))
    try:
        vertices, indices, mesh_warning = tessellate_shape(solid, 0.3, 0.4)
    except Exception as exc:
        raise AnalysisError("拉伸实体三角化失败：" + str(exc)[:240])
    if mesh_warning:
        warnings.append(mesh_warning)
    mesh_path = write_product_mesh(workdir, vertices, indices, "extruded-drawing", warnings)
    density = DENSITY_FALLBACK.get(material, 1.0) if material else 1.0
    drawing_holes = [{"xMm": item["xMm"], "yMm": item["yMm"], "diameterMm": item["diameterMm"]} for item in holes]
    product_holes = []
    for index, hole in enumerate(holes):
        product_holes.append({
            "id": "H" + str(index + 1),
            "diameterMm": hole["diameterMm"],
            "depthMm": thickness,
            "through": True,
            "axis": [0.0, 0.0, 1.0],
            "xMm": round_number(hole["xMm"] - (min(p[0] for p in outline) + max(p[0] for p in outline)) / 2.0, 2),
            "yMm": round_number(hole["yMm"] - (min(p[1] for p in outline) + max(p[1] for p in outline)) / 2.0, 2),
            "zMm": 0.0,
            "mode": "z",
        })
    if not holes:
        warnings.append("主视图未识别到圆孔，请核对异形开口和侧向特征")
    drawing_width = max(float(point[0]) for point in outline) - min(float(point[0]) for point in outline)
    drawing_height = max(float(point[1]) for point in outline) - min(float(point[1]) for point in outline)
    source_warnings = list(warnings)
    return {
        "analysis": {
            "schema": SCHEMA_ANALYSIS,
            "source": {
                "file": os.path.basename(source_path),
                "format": ext,
                "name": os.path.splitext(os.path.basename(source_path))[0],
                "base": "2d",
                "pythonUsed": True,
                "warnings": source_warnings,
            },
            "product": {
                "bboxMm": {"x": round_number(bbox[0], 2), "y": round_number(bbox[1], 2), "z": round_number(bbox[2], 2)},
                "volumeMm3": round_number(volume, 1),
                "surfaceAreaMm2": round_number(surface_area, 1),
                "weightG": round_number(volume / 1000.0 * density, 1),
                "projectedAreaMm2": round_number(projected, 1),
                "solidCount": 1,
                "faceCount": face_count,
                "wallThicknessMm": {"min": thickness, "mean": thickness, "method": "extrusion"},
                "draftDeg": {"min": 0.0, "mean": 0.0, "weightedMean": 0.0},
                "holes": product_holes,
                "undercuts": [],
                "features": {
                    "hole": len(holes),
                    "pocket": len(view.get("pockets") or []),
                    "step": 0,
                    "passage": 0,
                    "chamfer": 0,
                    "fillet": 0,
                },
                "materialHint": material,
                "thicknessHintMm": thickness,
            },
            "drawing": {
                "sheet": {
                    "widthMm": round_number(drawing_width, 2),
                    "heightMm": round_number(drawing_height, 2),
                    "scale": round_number(scale_value if scale_value else 1.0, 3),
                },
                "outline": [[point[0], point[1]] for point in outline],
                "holes": drawing_holes,
                "openings": windows,
                "stepVerification": verification,
                "calibration": (payload or {}).get("calibration"),
                "coordinates": "model-lower-left-y-up",
                "thicknessMm": thickness,
                "title": title_value,
                "texts": texts[:60],
            },
            "productMeshPath": mesh_path,
            "productStepPath": step_path,
            "risks": [],
            "notes": [
                "2D 图纸按主视图外轮廓、圆孔与闭合内轮廓拉伸成实体，厚度来源为" + thickness_source,
                "台阶、凸台、侧面特征与拔模信息不在 2D 主视图内，拉伸模型为板件近似",
                "投影面积按外轮廓多边形面积计算，孔面积不扣除",
                "孔按主视图圆孔识别，同心圆只保留最小直径（通常是通孔）",
            ],
        },
        "files": [
            {"path": mesh_path, "label": "产品预览网格"},
            {"path": step_path, "label": "产品模型"},
        ],
        "warnings": source_warnings,
    }


def read_stl_triangles(source_path, numpy):
    """
    STL 三角面片读取：二进制优先，失败再按 ASCII 解析
    """
    import struct

    with open(source_path, "rb") as handle:
        data = handle.read()
    warnings = []
    if len(data) >= 84:
        count = struct.unpack("<I", data[80:84])[0]
        if count > 0 and len(data) >= 84 + count * 50:
            dtype = numpy.dtype([("normal", "<f4", (3,)), ("corners", "<f4", (3, 3)), ("attr", "<u2")])
            records = numpy.frombuffer(data, dtype=dtype, count=count, offset=84)
            triangles = records["corners"].astype(numpy.float64)
            return triangles, warnings
    text = data.decode("utf-8", "ignore")
    matches = re.findall(
        r"vertex\s+([-+0-9.eE]+)\s+([-+0-9.eE]+)\s+([-+0-9.eE]+)", text)
    if not matches:
        raise AnalysisError("网格模型中没有可读的三角面片，文件可能损坏")
    coordinates = numpy.array(matches, dtype=numpy.float64)
    if len(coordinates) % 3 != 0:
        coordinates = coordinates[:len(coordinates) - len(coordinates) % 3]
        warnings.append("网格模型顶点数不是 3 的倍数，末尾残缺面片已忽略")
    triangles = coordinates.reshape((-1, 3, 3))
    return triangles, warnings


def analyze_stl_product(source_path, ext, workdir, options):
    """
    STL：散度定理算体积、三角面片解析表面积/投影/拔模，壁厚退化为 2V/S
    """
    numpy = import_numpy()
    triangles, warnings = read_stl_triangles(source_path, numpy)
    if len(triangles) == 0:
        raise AnalysisError("网格模型中没有可读的三角面片")
    points = triangles.reshape((-1, 3))
    minimum = points.min(axis=0)
    maximum = points.max(axis=0)
    bbox = (maximum - minimum).astype(float)
    first = triangles[:, 0]
    second = triangles[:, 1]
    third = triangles[:, 2]
    signed_volume = numpy.einsum("ij,ij->i", first, numpy.cross(second, third))
    volume = abs(float(signed_volume.sum()) / 6.0)
    cross = numpy.cross(second - first, third - first)
    cross_length = numpy.linalg.norm(cross, axis=1)
    areas = cross_length / 2.0
    surface_area = float(areas.sum())
    sample_step = max(1, len(points) // 20000)
    projected = convex_hull_area([(float(point[0]), float(point[1])) for point in points[::sample_step]])
    draft_samples = []
    total_weight = 0.0
    weighted_sum = 0.0
    for index in range(len(triangles)):
        if cross_length[index] <= 1e-9:
            continue
        normal_z = float(cross[index][2] / cross_length[index])
        if abs(normal_z) > 0.5:
            continue
        draft = math.degrees(math.asin(min(1.0, abs(normal_z))))
        weight = float(areas[index])
        draft_samples.append(draft)
        weighted_sum += draft * weight
        total_weight += weight
    if draft_samples:
        draft = {
            "min": round_number(min(draft_samples), 2),
            "mean": round_number(sum(draft_samples) / len(draft_samples), 2),
            "weightedMean": round_number(weighted_sum / total_weight, 2) if total_weight > 0 else 0.0,
        }
    else:
        draft = {"min": 0.0, "mean": 0.0, "weightedMean": 0.0}
    thickness = summarize_wall_thickness([], volume, surface_area)
    warnings.append("网格模型无法识别孔、倒扣与真实拔模方向，三维装配按盒形凹腔降级")
    if volume <= 0:
        warnings.append("网格模型体积计算为 0，网格可能不封闭或法向不一致")
    material = normalize_material(options.get("material"))
    density = DENSITY_FALLBACK.get(material, 1.0) if material else 1.0
    selected = triangles
    vertices = []
    for triangle in selected:
        for corner in triangle:
            vertices.extend([round_number(corner[0], 3), round_number(corner[1], 3), round_number(corner[2], 3)])
    indices = []
    for index in range(len(selected)):
        indices.extend([index * 3, index * 3 + 1, index * 3 + 2])
    mesh_path = write_product_mesh(workdir, vertices, indices, "stl", warnings)
    thickness_mm = clamp_number(options.get("thicknessMm"), 0.0, 60.0, 0.0)
    return {
        "analysis": {
            "schema": SCHEMA_ANALYSIS,
            "source": {
                "file": os.path.basename(source_path),
                "format": ext,
                "name": os.path.splitext(os.path.basename(source_path))[0],
                "base": "3d",
                "pythonUsed": True,
                "warnings": warnings,
            },
            "product": {
                "bboxMm": {"x": round_number(bbox[0], 2), "y": round_number(bbox[1], 2), "z": round_number(bbox[2], 2)},
                "volumeMm3": round_number(volume, 1),
                "surfaceAreaMm2": round_number(surface_area, 1),
                "weightG": round_number(volume / 1000.0 * density, 1),
                "projectedAreaMm2": round_number(projected, 1),
                "solidCount": 1,
                "faceCount": int(len(triangles)),
                "wallThicknessMm": thickness,
                "draftDeg": draft,
                "holes": [],
                "undercuts": [],
                "features": {"hole": 0, "pocket": 0, "step": 0, "passage": 0, "chamfer": 0, "fillet": 0},
                "materialHint": material,
                "thicknessHintMm": thickness_mm if thickness_mm > 0 else None,
            },
            "drawing": None,
            "productMeshPath": mesh_path,
            "productStepPath": None,
            "risks": [],
            "notes": [
                "网格模型按三角面片计算体积与表面积",
                "投影面积按平面轮廓凸包估算",
                "拔模角按近竖直面片法向面积加权估算，方向仅作参考",
                "没有实体产品模型，三维装配将对镶件做盒形凹腔降级",
            ],
        },
        "files": [{"path": mesh_path, "label": "产品预览网格"}],
        "warnings": warnings,
    }


def choose_pdf_view(views):
    """
    PDF 候选视图：面积大的通常是主视图，线段数过少的跳过
    """
    best = None
    best_score = 0.0
    for view in views or []:
        segments = view.get("segments") or []
        if len(segments) < 4:
            continue
        width = float(view.get("widthMm") or 0)
        height = float(view.get("heightMm") or 0)
        if width <= 0.5 or height <= 0.5:
            continue
        score = width * height * (1.0 + min(1.0, len(segments) / 400.0))
        if score > best_score:
            best_score = score
            best = view
    return best


def write_pdf_segments_dxf(path, segments, circles, mirror_height=None):
    """
    把 PDF 视图线段/曲线写回临时 DXF，交给 drawing_dxf 组装闭合外轮廓
    """
    import ezdxf

    ensure_directory(os.path.dirname(os.path.abspath(path)))
    document = ezdxf.new("R2010")
    document.header["$INSUNITS"] = 4
    modelspace = document.modelspace()
    widths = [float(item.get("w") or 0) for item in segments]
    max_width = max(widths) if widths else 0.0
    threshold = max(0.12, max_width * 0.5)
    for item in segments:
        if float(item.get("w") or 0) < threshold:
            continue
        if item.get("a") and item.get("b"):
            modelspace.add_line(tuple(item["a"]), tuple(item["b"]))
        elif item.get("bezier"):
            curve = [tuple(point) for point in item["bezier"]]
            if len(curve) == 4:
                previous = curve[0]
                for step in range(1, 13):
                    ratio = step / 12.0
                    remain = 1.0 - ratio
                    point = (
                        remain ** 3 * curve[0][0] + 3 * remain * remain * ratio * curve[1][0]
                        + 3 * remain * ratio * ratio * curve[2][0] + ratio ** 3 * curve[3][0],
                        remain ** 3 * curve[0][1] + 3 * remain * remain * ratio * curve[1][1]
                        + 3 * remain * ratio * ratio * curve[2][1] + ratio ** 3 * curve[3][1],
                    )
                    modelspace.add_line(previous, point)
                    previous = point
            elif len(curve) >= 2:
                for index in range(1, len(curve)):
                    modelspace.add_line(curve[index - 1], curve[index])
        elif item.get("rect"):
            (x0, y0), (x1, y1) = item["rect"]
            # 矩形项在视图切分里按屏幕向下坐标记录，与线段/曲线的向上坐标相反，这里统一翻正
            if mirror_height is not None:
                y0, y1 = float(mirror_height) - float(y1), float(mirror_height) - float(y0)
            modelspace.add_lwpolyline([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], close=True)
    for circle in circles or []:
        center = circle.get("center") or [0, 0]
        diameter = float(circle.get("diameterMm") or 0)
        if diameter > 0.2:
            modelspace.add_circle((float(center[0]), float(center[1])), diameter / 2.0)
    document.saveas(path)
    return path


def scan_pdf_page_segments(source_path, view):
    """
    兜底：PDF 路径被拆成独立线段时，直接扫描页面绘图项生成线段
    """
    fitz = import_fitz()
    document = fitz.open(source_path)
    try:
        page_index = max(0, min(len(document) - 1, int(view.get("page") or 1) - 1))
        page = document[page_index]
        box = view.get("bboxPt") or [0.0, 0.0, page.rect.width, page.rect.height]
        width_mm = float(view.get("widthMm") or 0)
        height_mm = float(view.get("heightMm") or 0)
        scale = float(view.get("scaleRealPerPaper") or 1.0) * MM_PER_PT
        span_x = max(1e-6, float(box[2]) - float(box[0]))
        span_y = max(1e-6, float(box[3]) - float(box[1]))
        scale_x = width_mm / span_x if width_mm > 0 else scale
        scale_y = height_mm / span_y if height_mm > 0 else scale
        clip = fitz.Rect(box) + (-4, -4, 4, 4)

        def project(point):
            return [round((float(point.x) - float(box[0])) * scale_x, 3),
                    round((float(box[3]) - float(point.y)) * scale_y, 3)]

        segments = []
        for drawing in page.get_drawings():
            try:
                rect = drawing.get("rect")
                if rect is not None and not fitz.Rect(rect).intersects(clip):
                    continue
            except Exception:
                pass
            weight = round(float(drawing.get("width") or 0), 2)
            for item in drawing.get("items") or []:
                kind = item[0]
                if kind == "l":
                    segments.append({"w": weight, "a": project(item[1]), "b": project(item[2])})
                elif kind == "c":
                    segments.append({"w": weight, "bezier": [project(item[index]) for index in (1, 2, 3, 4)]})
                elif kind == "qu":
                    quad = item[1]
                    rect = getattr(quad, "rect", quad)
                    corners = [
                        fitz.Point(rect.x0, rect.y0), fitz.Point(rect.x1, rect.y0),
                        fitz.Point(rect.x1, rect.y1), fitz.Point(rect.x0, rect.y1),
                    ]
                    for index in range(4):
                        segments.append({"w": weight, "a": project(corners[index]),
                                         "b": project(corners[(index + 1) % 4])})
                elif kind == "re":
                    rect = item[1]
                    corners = [
                        fitz.Point(rect.x0, rect.y0), fitz.Point(rect.x1, rect.y0),
                        fitz.Point(rect.x1, rect.y1), fitz.Point(rect.x0, rect.y1),
                    ]
                    for index in range(4):
                        segments.append({"w": weight, "a": project(corners[index]),
                                         "b": project(corners[(index + 1) % 4])})
        return segments
    finally:
        document.close()


def extract_pdf_drawing(source_path, workdir, drawing_views, drawing_dxf):
    """
    PDF：按页拆视图 → 线段写回临时 DXF → 复用 DXF 解析组装外轮廓与圆孔
    """
    fitz = import_fitz()
    try:
        document = fitz.open(source_path)
    except Exception as exc:
        raise AnalysisError("图纸文件打不开，请确认文件未损坏且为有效二维图纸，或改用其他二维图纸格式")
    views = []
    warnings = []
    try:
        page_count = min(len(document), 6)
        for page_index in range(page_count):
            page = document[page_index]
            try:
                if not page.get_drawings():
                    continue
            except Exception:
                continue
            single_path = os.path.join(workdir, "pdf-page-%02d.pdf" % (page_index + 1))
            single = fitz.open()
            single.insert_pdf(document, from_page=page_index, to_page=page_index)
            single.save(single_path)
            single.close()
            page_dir = os.path.join(workdir, "pdf-page-%02d" % (page_index + 1))
            ensure_directory(page_dir)
            try:
                payload = drawing_views.extract_file(single_path, page_dir, max_views=8)
            except Exception as exc:
                notify("PDF 第 " + str(page_index + 1) + " 页视图切分失败：" + str(exc)[:160])
                continue
            try:
                words = [word[4] for word in page.get_text("words")]
            except Exception:
                words = []
            for view in payload.get("views") or []:
                view["page"] = page_index + 1
                view["pageTexts"] = words[:2000]
                views.append(view)
            warnings.extend(payload.get("warnings") or [])
    finally:
        document.close()
    best = choose_pdf_view(views)
    if best is None:
        raise AnalysisError("图纸中没有找到可用的零件视图；请提供配套二维图纸，或确认图纸包含可编辑的矢量线条")
    refined_dir = os.path.join(workdir, "pdf-refined")
    ensure_directory(refined_dir)
    candidate_dxf = os.path.join(workdir, "pdf-view.dxf")
    write_pdf_segments_dxf(candidate_dxf, best.get("segments") or [], best.get("circleCandidates") or [],
                           float(best.get("heightMm") or 0) or None)
    view = None
    try:
        refined = drawing_dxf.extract(candidate_dxf, refined_dir, render_preview=False, tolerance_mm=0.5)
        warnings.extend(refined.get("warnings") or [])
        view = choose_drawing_view(refined.get("views") or [])
    except Exception as exc:
        notify("PDF 线段组装失败，尝试整页扫描：" + str(exc)[:160])
    if view is None:
        segments = scan_pdf_page_segments(source_path, best)
        if not segments:
            raise AnalysisError("图纸视图线条无法组装成闭合外轮廓；请提供带闭合轮廓的二维图纸")
        scan_dir = os.path.join(workdir, "pdf-scan")
        ensure_directory(scan_dir)
        scan_dxf = os.path.join(workdir, "pdf-scan.dxf")
        write_pdf_segments_dxf(scan_dxf, segments, best.get("circleCandidates") or [])
        try:
            scanned = drawing_dxf.extract(scan_dxf, scan_dir, render_preview=False, tolerance_mm=0.5)
            warnings.extend(scanned.get("warnings") or [])
            view = choose_drawing_view(scanned.get("views") or [])
        except Exception as exc:
            raise AnalysisError("图纸视图无法组装成闭合外轮廓；请提供带闭合轮廓的二维图纸")
    if view is None:
        raise AnalysisError("图纸中没有找到闭合的产品主视图；请提供配套二维图纸，或确认图纸包含可编辑的矢量线条")
    texts = list(best.get("pageTexts") or [])
    for item in view.get("texts") or []:
        texts.append(item.get("text"))
    warnings.append("图纸视图按自动提取的线条还原，尺寸来自标题栏比例与尺寸线校准，正式开模前必须人工复核")
    return view, texts, warnings


def parse_arguments(argv):
    input_path = ""
    output_path = ""
    index = 0
    while index < len(argv):
        token = argv[index]
        if token == "--input" and index + 1 < len(argv):
            input_path = argv[index + 1]
            index += 2
            continue
        if token == "--output" and index + 1 < len(argv):
            output_path = argv[index + 1]
            index += 2
            continue
        index += 1
    return input_path, output_path


def run_analysis(request):
    if not isinstance(request, dict):
        raise AnalysisError("分析请求内容异常，请重试")
    source_path = os.path.abspath(str(request.get("path") or ""))
    extension = str(request.get("ext") or os.path.splitext(source_path)[1]).lower().lstrip(".")
    workdir = os.path.abspath(str(request.get("workDir") or ""))
    options = request.get("options") or {}
    if not os.path.isfile(source_path):
        raise AnalysisError("输入文件不存在：" + source_path)
    if not workdir:
        raise AnalysisError("缺少 workDir，无法写出产品分析文件")
    ensure_directory(workdir)
    if extension in MAX_SOLID_FORMATS:
        result = analyze_solid_product(source_path, extension, workdir, options)
    elif extension == "stl":
        result = analyze_stl_product(source_path, extension, workdir, options)
    elif extension in DRAWING_FORMATS:
        result = analyze_drawing_product(source_path, extension, workdir, options)
    else:
        raise AnalysisError("不支持的输入格式：" + extension + "；支持三维模型（STEP/IGES/STL）与二维图纸（DXF/DWG/PDF）")
    analysis = result["analysis"]
    files = list(result.get("files") or [])
    warnings = list(result.get("warnings") or [])
    analysis_path = os.path.join(workdir, "analysis.json")
    write_json(analysis_path, analysis)
    files.insert(0, {"path": os.path.abspath(analysis_path), "label": "产品分析记录"})
    return {"ok": True, "analysis": analysis, "files": files, "warnings": warnings}


def main(argv=None):
    argv = list(sys.argv[1:] if argv is None else argv)
    input_path, output_path = parse_arguments(argv)
    if not input_path or not output_path:
        print("用法：mold_analyze.py --input request.json --output result.json", file=sys.stderr)
        return EXIT_ERROR
    try:
        request = read_json(input_path)
    except Exception as exc:
        notify("请求文件读取失败：" + str(exc))
        return EXIT_ERROR
    code = EXIT_ERROR
    try:
        result = run_analysis(request)
        code = EXIT_OK
    except DependencyError as exc:
        result = {"ok": False, "error": str(exc), "warnings": []}
        code = EXIT_DEPENDENCY
    except AnalysisError as exc:
        result = {"ok": False, "error": str(exc), "warnings": []}
        code = EXIT_ERROR
    except Exception as exc:
        result = {
            "ok": False,
            "error": "产品分析失败：" + str(exc)[:400],
            "warnings": [],
            "trace": traceback.format_exc(limit=4),
        }
        code = EXIT_ERROR
    try:
        write_json(output_path, result)
    except Exception as exc:
        notify("结果文件写入失败：" + str(exc))
        return EXIT_ERROR
    notify("分析完成：" + ("成功" if result.get("ok") else str(result.get("error"))))
    return code


if __name__ == "__main__":
    sys.exit(main())
