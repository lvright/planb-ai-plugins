"""
还原精度度量：解析式 2D 边线距离 + 3D 实体相似度 + 孔位/孔径对账

与 reproject.py 的区别（这是本模块存在的理由）：
1) 不做包围盒缩放对齐。reproject 会先把模型投影缩放到图纸 bbox，尺寸误差被归一化掉，
   本模块只做平移 + 镜像对齐，宽度/高度误差单独以毫米报告；
2) 不栅格化。reproject 在 512 栅格上算 chamfer，分辨率约 0.2 mm/px，亚毫米误差不可见；
   本模块按 0.05 mm 步长采样、解析求点到线段/圆弧距离；
3) 双向分位数 + 分视图 + 最大偏差位置，用于定位「哪条边差多少」；
4) 有真值 STEP 时补 3D 面距离、体积、轴序、孔位/孔径对账。

命令行：
python3 fidelity_metrics.py --step model.step [--truth truth.step] --ir ir.json --outdir D
最后一行输出 FIDELITY_RESULT {json}
"""
from __future__ import annotations

import argparse
import json
import math
import os
import sys

import numpy as np

CORE_DIR = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)),
                                         '..', '..', 'host', 'drawing', 'recon_core'))
if CORE_DIR not in sys.path:
    sys.path.insert(0, CORE_DIR)

import core_utils as U  # noqa: E402

SAMPLE_STEP_MM = 0.05
TWO_PI = 2.0 * math.pi
ORTHO_ROLES = ('front', 'top', 'right', 'left', 'back', 'bottom')


def segment_samples(segment, step=SAMPLE_STEP_MM):
    """
    线段按步长采样（含两端点）
    """
    x0, y0, x1, y1 = [float(value) for value in segment]
    length = math.hypot(x1 - x0, y1 - y0)
    count = max(2, int(math.ceil(length / step)) + 1)
    ratios = np.linspace(0.0, 1.0, count)
    return np.stack([x0 + (x1 - x0) * ratios, y0 + (y1 - y0) * ratios], axis=1)


def arc_samples(arc, step=SAMPLE_STEP_MM):
    """
    圆弧按步长采样；a0/a1 为度，扫掠角按逆时针取模
    """
    cx, cy, radius = float(arc['cx']), float(arc['cy']), float(arc['r'])
    a0, a1 = float(arc['a0']), float(arc['a1'])
    sweep = (a1 - a0) % 360.0 or 360.0
    count = max(2, int(math.ceil(math.radians(sweep) * radius / step)) + 1)
    angles = np.radians(a0 + sweep * np.linspace(0.0, 1.0, count))
    return np.stack([cx + radius * np.cos(angles), cy + radius * np.sin(angles)], axis=1)


def circle_samples(circle, step=SAMPLE_STEP_MM):
    """
    整圆按周长步长采样
    """
    cx, cy, radius = float(circle['cx']), float(circle['cy']), float(circle['r'])
    count = max(8, int(math.ceil(TWO_PI * radius / step)))
    angles = np.linspace(0.0, TWO_PI, count, endpoint=False)
    return np.stack([cx + radius * np.cos(angles), cy + radius * np.sin(angles)], axis=1)


def line_primitive(segment):
    return {'kind': 'line', 'segment': [float(value) for value in segment],
            'points': segment_samples(segment),
            'length': math.hypot(float(segment[2]) - float(segment[0]),
                                 float(segment[3]) - float(segment[1]))}


def drawing_primitives(view, contour_only=True):
    """
    IR 视图 -> 解析图元（mm）。圆弧保留 a0/a1 精确求距，不退化成折线
    """
    primitives = []
    types = view.get('segmentTypes') or []
    for index, segment in enumerate(view.get('segments') or []):
        kind = types[index] if index < len(types) else 'contour'
        # 虚线只用于内部深度推断；模型 HLR 不输出虚线，参与比对会凭空抬高偏差
        if contour_only and kind not in ('contour', None, ''):
            continue
        primitives.append(line_primitive(segment))
    for arc in view.get('arcs') or []:
        sweep = (float(arc['a1']) - float(arc['a0'])) % 360.0 or 360.0
        primitives.append({'kind': 'arc', 'arc': arc, 'points': arc_samples(arc),
                           'length': math.radians(sweep) * float(arc['r'])})
    for circle in view.get('circles') or []:
        primitives.append({'kind': 'circle', 'circle': circle, 'points': circle_samples(circle),
                           'length': TWO_PI * float(circle['r'])})
    return primitives


def point_segment_distance(points, segment):
    """
    点到线段集合的距离
    """
    x, y = points[:, 0], points[:, 1]
    x0, y0, x1, y1 = [float(value) for value in segment]
    dx, dy = x1 - x0, y1 - y0
    length_sq = dx * dx + dy * dy
    if length_sq < 1e-18:
        return np.hypot(x - x0, y - y0)
    ratio = np.clip(((x - x0) * dx + (y - y0) * dy) / length_sq, 0.0, 1.0)
    return np.hypot(x - (x0 + dx * ratio), y - (y0 + dy * ratio))


def point_primitive_distance(points, primitive):
    """
    点到单个图元的距离；圆弧按「角度区间内取径向差，区间外取端点距」精确求
    """
    if primitive['kind'] == 'line':
        return point_segment_distance(points, primitive['segment'])
    shape = primitive.get('arc') or primitive.get('circle')
    cx, cy, radius = float(shape['cx']), float(shape['cy']), float(shape['r'])
    radial = np.abs(np.hypot(points[:, 0] - cx, points[:, 1] - cy) - radius)
    if primitive['kind'] == 'circle':
        return radial
    a0 = float(shape['a0'])
    sweep = (float(shape['a1']) - a0) % 360.0 or 360.0
    angles = np.degrees(np.arctan2(points[:, 1] - cy, points[:, 0] - cx))
    inside = ((angles - a0) % 360.0) <= sweep + 1e-9
    ends = np.radians([a0, a0 + sweep])
    endpoint_x = cx + radius * np.cos(ends)
    endpoint_y = cy + radius * np.sin(ends)
    to_ends = np.minimum(np.hypot(points[:, 0] - endpoint_x[0], points[:, 1] - endpoint_y[0]),
                         np.hypot(points[:, 0] - endpoint_x[1], points[:, 1] - endpoint_y[1]))
    return np.where(inside, radial, to_ends)


def primitives_distance(points, primitives, chunk=2048):
    """
    每个采样点到图元集合的最近距离
    """
    if not primitives or len(points) == 0:
        return None
    result = np.full(len(points), np.inf)
    for start in range(0, len(points), chunk):
        block = points[start:start + chunk]
        best = np.full(len(block), np.inf)
        for primitive in primitives:
            best = np.minimum(best, point_primitive_distance(block, primitive))
        result[start:start + chunk] = best
    return result


def model_projection(shape, role, with_hidden=False):
    """
    模型 HLR 投影 -> 线段坐标（mm）
    """
    projection = U.hlr_project(shape, role, with_hidden=with_hidden)
    segments = U.segments_from_polylines(projection['visible'])
    return [segment for segment in segments
            if math.hypot(segment[2] - segment[0], segment[3] - segment[1]) > 1e-9]


def segments_bounds(segments):
    if not segments:
        return None
    xs = np.array([value for segment in segments for value in (segment[0], segment[2])])
    ys = np.array([value for segment in segments for value in (segment[1], segment[3])])
    return [float(xs.min()), float(ys.min()), float(xs.max()), float(ys.max())]


def transform_segment(segment, bounds, flip_x, flip_y, dx, dy):
    """
    按镜像 + 平移变换线段（镜像围绕模型投影包围盒）
    """
    x0, y0, x1, y1 = [float(value) for value in segment]
    x0, x1 = ([bounds[0] + bounds[2] - x0, bounds[0] + bounds[2] - x1]
              if flip_x else [x0, x1])
    y0, y1 = ([bounds[1] + bounds[3] - y0, bounds[1] + bounds[3] - y1]
              if flip_y else [y0, y1])
    return [x0 + dx, y0 + dy, x1 + dx, y1 + dy]


def percentile_summary(values):
    if values is None or len(values) == 0:
        return None
    return {
        'p50Mm': round(float(np.percentile(values, 50)), 4),
        'p95Mm': round(float(np.percentile(values, 95)), 4),
        'p99Mm': round(float(np.percentile(values, 99)), 4),
        'maxMm': round(float(np.max(values)), 4),
        'meanMm': round(float(np.mean(values)), 4),
    }


VIEW_AXES = {
    'front': (0, 2), 'back': (0, 2),
    'top': (0, 1), 'bottom': (0, 1),
    'right': (1, 2), 'left': (1, 2),
}


def model_view_size(shape, role):
    """
    模型在视图方向上的尺寸（毫米），直接取实体 bbox，不用 HLR 线框

    HLR 会把圆弧离散成折线，Ø80 的圆的投影包围盒会短 0.2 mm 左右；
    尺寸残差比的是零件尺寸，不是线框采样精度
    """
    axes = VIEW_AXES.get(role)
    bbox = U.shape_bbox(shape)
    if axes is None or bbox is None:
        return None
    size = bbox[0]
    return (size[axes[0]], size[axes[1]])


def view_fidelity(shape, view, with_hidden=False, allow_role_fallback=True):
    """
    单视图还原精度：只平移 + 4 种镜像对齐，双向距离按模型->图纸 p95 选最优

    widthErrorMm/heightErrorMm 是模型投影与图纸视图包围盒差（毫米），与对齐方式无关，
    是尺寸精度最直接的读数
    """
    drawing = drawing_primitives(view)
    if not drawing:
        return {'ok': False, 'reason': '图纸视图没有轮廓图元'}
    role = view.get('role')
    segments = model_projection(shape, role, with_hidden=with_hidden)
    if not segments:
        return {'ok': False, 'reason': 'HLR 投影没有生成任何边'}
    drawing_bounds = bounds_of(drawing)
    model_bounds = segments_bounds(segments)
    # 角色可能被 IR 判错（同尺寸矩形视图抢到 front，L 形被判成 bottom），
    # 此时按角色投影会得到「正确模型 + 巨偏差」的假读数；投影尺寸对得上但
    # 双向距离悬殊时，尝试其余正交方向并取最优，记录实际使用的方向
    size_ok = (abs((model_bounds[2] - model_bounds[0]) - (drawing_bounds[2] - drawing_bounds[0]))
               <= max(1.0, 0.02 * (drawing_bounds[2] - drawing_bounds[0]))
               and abs((model_bounds[3] - model_bounds[1]) - (drawing_bounds[3] - drawing_bounds[1]))
               <= max(1.0, 0.02 * (drawing_bounds[3] - drawing_bounds[1])))
    if not size_ok:
        candidates = []
        for alternative in ('front', 'top', 'right', 'left', 'back', 'bottom'):
            if alternative == role:
                continue
            alternative_segments = model_projection(shape, alternative, with_hidden=with_hidden)
            if not alternative_segments:
                continue
            alternative_bounds = segments_bounds(alternative_segments)
            width_ok = (abs((alternative_bounds[2] - alternative_bounds[0])
                            - (drawing_bounds[2] - drawing_bounds[0]))
                        <= max(1.0, 0.02 * (drawing_bounds[2] - drawing_bounds[0])))
            height_ok = (abs((alternative_bounds[3] - alternative_bounds[1])
                             - (drawing_bounds[3] - drawing_bounds[1]))
                         <= max(1.0, 0.02 * (drawing_bounds[3] - drawing_bounds[1])))
            if width_ok and height_ok:
                candidates.append((alternative, alternative_bounds, alternative_segments))
        if candidates:
            role = candidates[0][0]
            segments = candidates[0][2]
            model_bounds = candidates[0][1]
            size_ok = True
    drawing_width = drawing_bounds[2] - drawing_bounds[0]
    drawing_height = drawing_bounds[3] - drawing_bounds[1]
    exact_size = model_view_size(shape, view.get('role'))
    if exact_size is not None:
        width_error = exact_size[0] - drawing_width
        height_error = exact_size[1] - drawing_height
    else:
        width_error = (model_bounds[2] - model_bounds[0]) - drawing_width
        height_error = (model_bounds[3] - model_bounds[1]) - drawing_height
    drawing_points = np.concatenate([primitive['points'] for primitive in drawing], axis=0)
    best = None
    for flip_x in (False, True):
        for flip_y in (False, True):
            dx = drawing_bounds[0] - model_bounds[0]
            dy = drawing_bounds[1] - model_bounds[1]
            placed = [transform_segment(segment, model_bounds, flip_x, flip_y, dx, dy)
                      for segment in segments]
            placed_primitives = [line_primitive(segment) for segment in placed]
            placed_points = np.concatenate([primitive['points'] for primitive in placed_primitives],
                                           axis=0)
            model_to_drawing = primitives_distance(placed_points, drawing)
            score = float(np.percentile(model_to_drawing, 95))
            if best is None or score < best['score']:
                best = {'score': score, 'flipX': flip_x, 'flipY': flip_y,
                        'placed': placed, 'placedPrimitives': placed_primitives,
                        'placedPoints': placed_points, 'modelToDrawing': model_to_drawing}
    if best is None:
        return {'ok': False, 'reason': '对齐失败'}
    drawing_to_model = primitives_distance(drawing_points, best['placedPrimitives'])
    worst = int(np.argmax(best['modelToDrawing']))
    result = {
        'ok': True,
        'role': view.get('role'),
        'flipX': best['flipX'],
        'flipY': best['flipY'],
        'widthErrorMm': round(float(width_error), 4),
        'heightErrorMm': round(float(height_error), 4),
        'modelToDrawing': percentile_summary(best['modelToDrawing']),
        'drawingToModel': percentile_summary(drawing_to_model),
        'drawingBoundsMm': [round(value, 3) for value in drawing_bounds],
        'modelBoundsMm': [round(value, 3) for value in model_bounds],
        'sampledModelPoints': int(len(best['placedPoints'])),
        'sampledDrawingPoints': int(len(drawing_points)),
        'worstModelPointMm': [round(float(best['placedPoints'][worst][0]), 3),
                              round(float(best['placedPoints'][worst][1]), 3)],
    }
    # 角色被 IR 判错时（同尺寸矩形视图抢到 front），按角色投影会给出「正确模型 + 巨偏差」；
    # 覆盖率明显不够时换其余正交方向重测，取覆盖率最好的方向并记录实际使用方向
    if allow_role_fallback and result['drawingToModel']['p95Mm'] > 1.0:
        best_result = result
        for alternative in ORTHO_ROLES:
            if alternative == view.get('role'):
                continue
            trial = view_fidelity(shape, dict(view, role=alternative), with_hidden=with_hidden,
                                  allow_role_fallback=False)
            if trial.get('ok') and trial['drawingToModel']['p95Mm'] < best_result['drawingToModel']['p95Mm']:
                best_result = trial
        if best_result is not result:
            best_result = dict(best_result)
            best_result['roleRequested'] = view.get('role')
            best_result['roleUsed'] = best_result.get('role')
            return best_result
    return result


def bounds_of(primitives):
    points = [primitive['points'] for primitive in primitives]
    if not points:
        return None
    stacked = np.concatenate(points, axis=0)
    return [float(stacked[:, 0].min()), float(stacked[:, 1].min()),
            float(stacked[:, 0].max()), float(stacked[:, 1].max())]


def tessellate(shape, tolerance=0.02):
    """
    三角化 -> 顶点 (n,3) 与三角面索引 (m,3)
    """
    vertices, triangles = shape.tessellate(tolerance)
    points = np.array([[float(point.x), float(point.y), float(point.z)] for point in vertices])
    faces = np.array(triangles, dtype=int).reshape(-1, 3)
    return points, faces


def sample_points(vertices, faces):
    """
    顶点 + 面心作为表面采样点；面心保证大平面中间也有采样
    """
    if len(faces) == 0:
        return vertices
    return np.concatenate([vertices, vertices[faces].mean(axis=1)], axis=0)


def point_triangle_distance(points, triangle):
    """
    点到三角面的精确最近距离（Ericson 重心区域判定，向量化）
    """
    a = triangle[0]
    ab = triangle[1] - a
    ac = triangle[2] - a
    ap = points - a
    d1 = ap @ ab
    d2 = ap @ ac
    bp = points - triangle[1]
    d3 = bp @ ab
    d4 = bp @ ac
    cp = points - triangle[2]
    d5 = cp @ ab
    d6 = cp @ ac
    closest = np.empty_like(points)
    va = d3 * d6 - d5 * d4
    vb = d5 * d2 - d1 * d6
    vc = d1 * d4 - d3 * d2
    done = np.zeros(len(points), dtype=bool)

    def assign(mask, value):
        effective = mask & ~done
        if effective.any():
            closest[effective] = value[effective]
            done[effective] = True

    assign((d1 <= 0) & (d2 <= 0), a + np.zeros_like(points))
    assign((d3 >= 0) & (d4 <= d3), triangle[1] + np.zeros_like(points))
    assign((vc <= 0) & (d1 >= 0) & (d3 <= 0),
           a + ab * (d1 / np.where(np.abs(d1 - d3) < 1e-18, 1e-18, d1 - d3))[:, None])
    assign((d6 >= 0) & (d5 <= d6), triangle[2] + np.zeros_like(points))
    assign((vb <= 0) & (d2 >= 0) & (d6 <= 0),
           a + ac * (d2 / np.where(np.abs(d2 - d6) < 1e-18, 1e-18, d2 - d6))[:, None])
    assign((va <= 0) & ((d4 - d3) >= 0) & ((d5 - d6) >= 0),
           triangle[1] + (triangle[2] - triangle[1])
           * ((d4 - d3) / np.where(np.abs((d4 - d3) + (d5 - d6)) < 1e-18, 1e-18,
                                   (d4 - d3) + (d5 - d6)))[:, None])
    rest = ~done
    if rest.any():
        denominator = np.where(np.abs(va + vb + vc) < 1e-18, 1e-18, va + vb + vc)
        v = (vb / denominator)[:, None]
        w = (vc / denominator)[:, None]
        closest[rest] = (a + ab * v + ac * w)[rest]
    return np.linalg.norm(points - closest, axis=1)


class TriangleTree:
    """
    三角面 AABB 树：批量点到网格的精确最近距离

    按最近顶点/面心取候选会漏掉细长三角形（质心可能远在 10 mm 外，
    但点其实落在该面内部），因此用包围盒层级 + 下界剪枝做精确查询
    """

    LEAF_SIZE = 8

    def __init__(self, vertices, faces):
        self.vertices = vertices
        self.faces = faces
        self.centroids = vertices[faces].mean(axis=1)
        self.node_min = []
        self.node_max = []
        self.node_left = []
        self.node_right = []
        self.node_start = []
        self.node_end = []
        self.leaf_cursor = 0
        order, _root = self.build(np.arange(len(faces)))
        self.face_vertices = vertices[faces[order]]

    def add_node(self, triangles):
        node = len(self.node_min)
        self.node_min.append(triangles.min(axis=(0, 1)))
        self.node_max.append(triangles.max(axis=(0, 1)))
        self.node_left.append(-1)
        self.node_right.append(-1)
        self.node_start.append(-1)
        self.node_end.append(-1)
        return node

    def build(self, subset):
        triangles = self.vertices[self.faces[subset]]
        node = self.add_node(triangles)
        if len(subset) <= self.LEAF_SIZE:
            self.node_start[node] = 0 if not hasattr(self, 'leaf_cursor') else self.leaf_cursor
            self.leaf_cursor = self.node_start[node] + len(subset)
            self.node_end[node] = self.leaf_cursor
            return np.asarray(subset), node
        extent = triangles.max(axis=(0, 1)) - triangles.min(axis=(0, 1))
        axis = int(np.argmax(extent))
        ordered = subset[np.argsort(self.centroids[subset, axis], kind='stable')]
        middle = len(ordered) // 2
        left_order, left_node = self.build(ordered[:middle])
        right_order, right_node = self.build(ordered[middle:])
        self.node_left[node] = left_node
        self.node_right[node] = right_node
        return np.concatenate([left_order, right_order]), node

    def distance(self, points):
        best = np.full(len(points), np.inf)
        node_min = np.asarray(self.node_min)
        node_max = np.asarray(self.node_max)
        stack = [(0, np.arange(len(points)))]
        while stack:
            node_id, ids = stack.pop()
            if len(ids) == 0:
                continue
            lower = bbox_distance(points[ids], node_min[node_id], node_max[node_id])
            ids = ids[lower < best[ids] - 1e-12]
            if len(ids) == 0:
                continue
            if self.node_start[node_id] >= 0:
                for face in range(self.node_start[node_id], self.node_end[node_id]):
                    distance = point_triangle_distance(points[ids], self.face_vertices[face])
                    best[ids] = np.minimum(best[ids], distance)
                continue
            stack.append((self.node_left[node_id], ids))
            stack.append((self.node_right[node_id], ids))
        return best


def bbox_distance(points, low, high):
    """
    点到包围盒的下界距离
    """
    clamped = np.clip(points, low, high)
    return np.linalg.norm(points - clamped, axis=1)


def permute_points(points, order):
    """
    把真值点云换到模型坐标系：模型轴 order[i] 对应真值轴 i
    """
    result = np.empty_like(points)
    for index in range(3):
        result[:, order[index]] = points[:, index]
    return result


def permute_triangles(vertices, faces, order):
    """
    三角面随点云一起换坐标系
    """
    return permute_points(vertices, order), faces


def shape_distance(model_shape, truth_shape, order, delta, tolerance=0.02):
    """
    双向表面距离（毫米）：真值网格先按轴序置换并平移，与模型同坐标系
    """
    model_vertices, model_faces = tessellate(model_shape, tolerance)
    truth_vertices, truth_faces = tessellate(truth_shape, tolerance)
    truth_vertices = permute_points(truth_vertices, order) + np.asarray(delta)
    if len(model_faces) == 0 or len(truth_faces) == 0:
        return {'ok': False, 'reason': '三角化后没有面'}
    model_to_truth = TriangleTree(truth_vertices, truth_faces).distance(
        sample_points(model_vertices, model_faces))
    truth_to_model = TriangleTree(model_vertices, model_faces).distance(
        sample_points(truth_vertices, truth_faces))
    return {
        'ok': True,
        'modelToTruth': percentile_summary(model_to_truth),
        'truthToModel': percentile_summary(truth_to_model),
        'hausdorffMm': round(float(max(model_to_truth.max(), truth_to_model.max())), 4),
        'sampledModelPoints': int(len(model_to_truth)),
        'sampledTruthPoints': int(len(truth_to_model)),
    }


def axis_order_search(model_bbox, truth_bbox):
    """
    bbox 轴序搜索：重建核心可能置换坐标轴，取总误差最小的置换
    """
    import itertools
    best = None
    for order in itertools.permutations(range(3)):
        errors = [abs(model_bbox[order[index]] - truth_bbox[index]) for index in range(3)]
        total = sum(errors)
        if best is None or total < best['total']:
            best = {'order': list(order), 'errorsMm': [round(value, 4) for value in errors],
                    'total': total}
    return {'axisOrder': best['order'], 'bboxErrorsMm': best['errorsMm'],
            'bboxMaxErrorMm': round(max(best['errorsMm']), 4)}


def hole_reconciliation(model_shape, truth_shape, axis_order, delta):
    """
    孔位/孔径对账：真值孔心按轴序置换并平移后以最近中心配对
    """
    model_holes = U.count_cylindrical_holes(model_shape)['holes']
    truth_holes = U.count_cylindrical_holes(truth_shape)['holes']
    unmatched = []
    for hole in truth_holes:
        center = [0.0, 0.0, 0.0]
        for index in range(3):
            center[axis_order[index]] = hole['center'][index]
        unmatched.append({'diameterMm': hole['diameterMm'],
                          'center': [center[index] + delta[index] for index in range(3)]})
    matches = []
    for hole in model_holes:
        if not unmatched:
            break
        distances = [math.dist(hole['center'], item['center']) for item in unmatched]
        index = int(np.argmin(distances))
        if distances[index] <= max(3.0, hole['diameterMm']):
            item = unmatched.pop(index)
            matches.append({'diameterErrorMm': round(hole['diameterMm'] - item['diameterMm'], 4),
                            'centerErrorMm': round(float(distances[index]), 4)})
    diameter_errors = [abs(item['diameterErrorMm']) for item in matches]
    center_errors = [item['centerErrorMm'] for item in matches]
    return {
        'modelCount': len(model_holes),
        'truthCount': len(truth_holes),
        'matched': len(matches),
        'missing': len(unmatched),
        'diameterErrorMaxMm': round(max(diameter_errors), 4) if diameter_errors else None,
        'centerErrorMaxMm': round(max(center_errors), 4) if center_errors else None,
    }


def evaluate(model_shape, ir, truth_shape=None):
    """
    整件还原精度报告
    """
    views = [view_fidelity(model_shape, view)
             for view in ir.get('views') or [] if view.get('role') in ORTHO_ROLES]
    ok_views = [item for item in views if item.get('ok')]
    report = {'schema': 'cad-fidelity/v1', 'views': views, 'viewCount': len(ok_views)}
    if ok_views:
        report['p95ModelToDrawingMmMax'] = round(
            max(item['modelToDrawing']['p95Mm'] for item in ok_views), 4)
        report['p95ModelToDrawingMmMean'] = round(
            float(np.mean([item['modelToDrawing']['p95Mm'] for item in ok_views])), 4)
        report['sizeErrorMmMax'] = round(
            max(max(abs(item['widthErrorMm']), abs(item['heightErrorMm'])) for item in ok_views), 4)
        # 门槛用「图纸边线被覆盖」方向：模型多出的真实边（面片棱、相切边）不算还原误差，
        # 反方向只用于诊断，避免把正确模型判成错的
        report['p95DrawingToModelMmMax'] = round(
            max(item['drawingToModel']['p95Mm'] for item in ok_views), 4)
    if truth_shape is not None:
        model_bbox = U.shape_bbox(model_shape)
        truth_bbox = U.shape_bbox(truth_shape)
        order = axis_order_search(model_bbox[0], truth_bbox[0])
        permuted_truth_min = [truth_bbox[1][index] for index in [order['axisOrder'].index(axis)
                                                                for axis in range(3)]]
        delta = [model_bbox[1][index] - permuted_truth_min[index] for index in range(3)]
        volume_model = U.shape_volume(model_shape)
        volume_truth = U.shape_volume(truth_shape)
        report['solid'] = {
            'axisOrder': order['axisOrder'],
            'bboxErrorsMm': order['bboxErrorsMm'],
            'bboxMaxErrorMm': order['bboxMaxErrorMm'],
            'volumeModelMm3': round(volume_model, 3),
            'volumeTruthMm3': round(volume_truth, 3),
            'volumeErrorPct': round((volume_model - volume_truth) / max(volume_truth, 1e-9) * 100.0, 3),
            'translationMm': [round(value, 4) for value in delta],
            'distance': shape_distance(model_shape, truth_shape, order['axisOrder'], delta),
            'holes': hole_reconciliation(model_shape, truth_shape, order['axisOrder'], delta),
        }
    return report


def load_shape(path):
    """
    导入 STEP 并取底层 Shape：HLR 与 tessellate 都要 Shape，不要 Workplane
    """
    import cadquery as cq
    return cq.importers.importStep(path).val()


def main(argv=None):
    parser = argparse.ArgumentParser()
    parser.add_argument('--step', required=True)
    parser.add_argument('--truth')
    parser.add_argument('--ir', required=True)
    parser.add_argument('--outdir')
    args = parser.parse_args(argv)
    model_shape = load_shape(args.step)
    truth_shape = load_shape(args.truth) if args.truth else None
    with open(args.ir, 'r', encoding='utf-8') as handle:
        ir = json.load(handle)
    report = evaluate(model_shape, ir, truth_shape)
    if args.outdir:
        os.makedirs(args.outdir, exist_ok=True)
        path = os.path.join(args.outdir, 'fidelity.json')
        with open(path, 'w', encoding='utf-8') as handle:
            json.dump(report, handle, ensure_ascii=False, indent=1)
        report['path'] = os.path.abspath(path)
    print('FIDELITY_RESULT ' + json.dumps(report, ensure_ascii=False))
    return 0


if __name__ == '__main__':
    sys.exit(main())
