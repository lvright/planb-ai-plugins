"""
HLR 重投影校验（cad-recon 的 verification 生产者）。

用 OCCT HLRBRep_Algo 把重建实体沿 front/top/right/... 投影成 2D 线段（mm），
与 IR 中对应视图的 segments/arcs/circles 对比：

1) 两套线框各自按包围盒平移到左下角原点；
2) 模型投影按图纸包围盒的尺度做统一缩放 s=median(图纸宽/模型宽, 图纸高/模型高)，
并枚举 4 种镜像/翻转（模型投影坐标系与图纸视图坐标系可能镜像），取 IoU 最大者；
3) 计算双向 chamfer 距离（mm）、绘图覆盖率、模型覆盖率、栅格化 IoU（512 网格）；
4) 输出 overlay PNG（红=图纸线、蓝=模型投影线、绿=重合）。

对外接口：
drawing_segments(view) -> [[x0,y0,x1,y1], ...]
compare_view(shape, view, ...) -> metrics dict
verify_shape(shape, ir, outdir, views=None) -> verification dict（写进 recon.json）
CLI（单独复跑）：python3 reproject.py --step X.step --ir D/ir.json --outdir D/repro
"""
from __future__ import annotations

import argparse
import json
import math
import os
import re
import sys

import numpy as np

ROLE_LABELS = {'front': '主视', 'back': '后视', 'top': '俯视', 'bottom': '仰视',
               'left': '左视', 'right': '右视', 'iso': '轴测'}

CORE_DIR = os.path.dirname(os.path.abspath(__file__))
if CORE_DIR not in sys.path:
    sys.path.insert(0, CORE_DIR)

import core_utils as U  # noqa: E402
import edge_metrics as E  # noqa: E402

VIEW_ALIAS = {
    'front': 'front', 'top': 'top', 'right': 'right', 'left': 'left',
    'back': 'back', 'bottom': 'bottom',
}
ORTHO_ROLES = ['front', 'top', 'right', 'left', 'back', 'bottom']
# 每个视图的 (水平轴, 垂直轴) 在模型 bbox 中的毫米长度索引：0=X, 1=Y, 2=Z
ROLE_AXES = {
    'front': (0, 2),
    'back': (0, 2),
    'top': (0, 1),
    'bottom': (0, 1),
    'right': (1, 2),
    'left': (1, 2),
}


def drawing_segments(view, contour_only=True):
    """
    视图 -> 轮廓线框线段（mm，视图局部坐标）。

    contour_only=True 时只取 segmentTypes=='contour' 的实体线（默认），
    排除尺寸线/中心线等「标注」几何，避免重投影 IoU 被非轮廓线稀释
    """
    segments = []
    raw_segments = view.get('segments') or []
    types = view.get('segmentTypes') or []
    for index, segment in enumerate(raw_segments):
        segment_type = types[index] if index < len(types) else 'contour'
        # 虚线不参与重投影比对：模型 HLR 只输出可见边，比虚线会凭空抬高偏差
        if contour_only and segment_type not in ('contour', None, ''):
            continue
        segments.append([float(segment[0]), float(segment[1]), float(segment[2]), float(segment[3])])
    for arc in view.get('arcs') or []:
        cx, cy, radius = float(arc['cx']), float(arc['cy']), float(arc['r'])
        a0, a1 = float(arc['a0']), float(arc['a1'])
        sweep = (a1 - a0) % 360.0 or 360.0
        steps = max(6, int(sweep / 10.0) + 1)
        points = [(cx + radius * math.cos(math.radians(a0 + sweep * index / steps)),
                   cy + radius * math.sin(math.radians(a0 + sweep * index / steps)))
                  for index in range(steps + 1)]
        for a, b in zip(points, points[1:]):
            segments.append([a[0], a[1], b[0], b[1]])
    for circle in view.get('circles') or []:
        cx, cy, radius = float(circle['cx']), float(circle['cy']), float(circle['r'])
        steps = 72
        points = [(cx + radius * math.cos(2 * math.pi * index / steps),
                   cy + radius * math.sin(2 * math.pi * index / steps)) for index in range(steps + 1)]
        for a, b in zip(points, points[1:]):
            segments.append([a[0], a[1], b[0], b[1]])
    return segments


def model_segments(shape, role, with_hidden=False):
    project = VIEW_ALIAS.get(role)
    if project is None:
        return None
    projection = U.hlr_project(shape, project, with_hidden=with_hidden)
    segments = U.segments_from_polylines(projection['visible'])
    return dedupe_segments(segments)


def dedupe_segments(segments, tol=0.02):
    """
    去重（STEP/布尔后的重复边、反向边）并按 0.01mm 舍入稳定输出
    """
    result = []
    seen = set()
    for segment in segments:
        key = (round(segment[0] / tol), round(segment[1] / tol),
               round(segment[2] / tol), round(segment[3] / tol))
        reverse = (key[2], key[3], key[0], key[1])
        if key in seen or reverse in seen:
            continue
        seen.add(key)
        result.append([float(round(value, 4)) for value in segment])
    return result


def fill_mask_from_loops(loops, bounds, size):
    """
    视图闭合 loops -> 填充掩码（外轮廓填充，内孔挖空）
    """
    from PIL import Image, ImageDraw
    x0, y0, x1, y1 = [float(v) for v in bounds]
    width = max(x1 - x0, 1e-9)
    height = max(y1 - y0, 1e-9)
    image = Image.new('L', (size, size), 0)
    draw = ImageDraw.Draw(image)
    for loop in loops or []:
        points = loop.get('points') or []
        if len(points) < 3:
            continue
        converted = [((float(point[0]) - x0) / width * (size - 1),
                      (1.0 - (float(point[1]) - y0) / height) * (size - 1)) for point in points]
        fill = 255 if loop.get('kind') == 'outer' else 0
        draw.polygon(converted, fill=fill)
    return np.asarray(image) > 127


def fill_mask_from_segments(segments, bounds, size):
    """
    线框掩码 -> 填充掩码（取每条闭合轮廓内部：外边界填充，孔洞由内边界再挖空）
    """
    from scipy import ndimage
    mask = U.rasterize_segments(segments, bounds, size=size, line_width=2)
    filled = ndimage.binary_fill_holes(mask)
    holes = np.logical_and(filled, ~mask)
    # 内孔：填充后出现、且面积 < 外轮廓 20% 的空洞保持为空
    labeled, count = ndimage.label(holes)
    if count:
        areas = ndimage.sum(holes, labeled, range(1, count + 1))
        total = max(filled.sum(), 1)
        for index, area in enumerate(areas, start=1):
            if area < total * 0.2:
                filled[labeled == index] = False
    return filled


def apply_flip(segments, bounds, flip_x, flip_y):
    x0, y0, x1, y1 = bounds
    width = x1 - x0
    height = y1 - y0
    result = []
    for segment in segments:
        xs = [segment[0], segment[2]]
        ys = [segment[1], segment[3]]
        if flip_x:
            xs = [x0 + (x1 - value) for value in xs]
        if flip_y:
            ys = [y0 + (y1 - value) for value in ys]
        result.append([xs[0], ys[0], xs[1], ys[1]])
    return result


def compare_view(shape, view, grid=512, line_width=3, with_hidden=False, overlay_path=None,
                 title=None):
    """
    按视图角色对比；角色明显对不上时换其余正交方向重测，取覆盖率最好的

    视图角色由 IR 推断，同尺寸视图可能互相抢角色（矩形俯视抢 front、椭圆主视被判成 top）。
    按角色硬比会给出「模型正确、读数 3.7 mm」的假偏差，并把好模型标成 needsReview
    """
    result = compare_view_role(shape, view, grid=grid, line_width=line_width,
                               with_hidden=with_hidden, overlay_path=overlay_path, title=title)
    if not result.get('ok'):
        return result
    if (result.get('edgeDrawingToModelP95Mm') or 0.0) <= 1.0:
        return result
    best = result
    for alternative in ORTHO_ROLES:
        if alternative == view.get('role'):
            continue
        trial = compare_view_role(shape, dict(view, role=alternative), grid=grid,
                                  line_width=line_width, with_hidden=with_hidden,
                                  overlay_path=None, title=None)
        if not trial.get('ok'):
            continue
        if (trial.get('edgeDrawingToModelP95Mm') or 0.0) < (best.get('edgeDrawingToModelP95Mm') or 0.0):
            trial['roleRequested'] = view.get('role')
            trial['roleUsed'] = alternative
            best = trial
    return best


def compare_view_role(shape, view, grid=512, line_width=3, with_hidden=False, overlay_path=None,
                      title=None):
    """
    模型投影 vs 图纸视图的对比指标
    """
    role = view.get('role')
    drawing = drawing_segments(view)
    drawing_bounds = U.segments_bounds(drawing)
    if drawing_bounds is None or not drawing:
        return {'ok': False, 'reason': '图纸视图没有线段'}
    model = model_segments(shape, role, with_hidden=with_hidden)
    if not model:
        return {'ok': False, 'reason': 'HLR 投影没有生成任何边（role=%s）' % role}
    model_bounds = U.segments_bounds(model)
    drawing_w = drawing_bounds[2] - drawing_bounds[0]
    drawing_h = drawing_bounds[3] - drawing_bounds[1]
    model_w = model_bounds[2] - model_bounds[0]
    model_h = model_bounds[3] - model_bounds[1]
    ratio_w = drawing_w / model_w if model_w > 1e-9 else 1.0
    ratio_h = drawing_h / model_h if model_h > 1e-9 else 1.0
    scale = float(np.median([ratio_w, ratio_h]))
    best = None
    for flip_x in (False, True):
        for flip_y in (False, True):
            flipped = apply_flip(model, model_bounds, flip_x, flip_y)
            shifted, _shifted_bounds = U.normalize_segments(flipped)
            scaled = [[s[0] * scale, s[1] * scale, s[2] * scale, s[3] * scale] for s in shifted]
            drawing_shifted, _ = U.normalize_segments(drawing, drawing_bounds)
            drawing_mask = U.rasterize_segments(drawing_shifted, [0, 0, drawing_w, drawing_h],
                                                size=grid, line_width=line_width)
            model_mask = U.rasterize_segments(scaled, [0, 0, drawing_w, drawing_h],
                                              size=grid, line_width=line_width)
            metrics = U.mask_metrics(drawing_mask, model_mask)
            metrics.update({'flipX': flip_x, 'flipY': flip_y, 'scale': round(scale, 6)})
            # 镜像/对齐要用毫米级边线距离选，不能只比栅格 IoU：
            # top/right 方向的模型投影常是负坐标，翻转后 IoU 接近而边线差 3.5 mm，
            # 只按 IoU 选会挑到错误翻转，把正确模型判成 needsReview
            edge = E.edge_distance(drawing_shifted, scaled, step=0.2)
            metrics['_edgeP95'] = edge['p95Mm']
            if best is None or metrics['_edgeP95'] < best['_edgeP95'] - 1e-9:
                best = metrics
                best['_drawing_mask'] = drawing_mask
                best['_model_mask'] = model_mask
                best['_scaled'] = scaled
    # 轮廓填充 IoU（silhouette）：对线稿投影内部填充后比较，避免「模型多画真实边线」被不公平惩罚
    # 模型投影复用线稿对比时选出的镜像/缩放/对齐结果，保证两套掩码在同一坐标系
    drawing_fill = fill_mask_from_loops(view.get('loops') or [], [0, 0, drawing_w, drawing_h], grid)
    model_fill = fill_mask_from_segments(best['_scaled'], [0, 0, drawing_w, drawing_h], grid)
    silhouette = U.mask_metrics(drawing_fill, model_fill)
    cell_area = (drawing_w / grid) * (drawing_h / grid)
    # chamfer 像素 -> mm
    mm_per_px = max(drawing_w, drawing_h) / max(grid - 1, 1)
    # 解析式边线距离（不缩放）：栅格 chamfer 的分辨率约 0.2 mm/格，
    # 会吃掉亚毫米误差，策略选优与交付读数都要用这里的毫米值
    drawing_shifted, _ = U.normalize_segments(drawing, drawing_bounds)
    edge = E.edge_distance(drawing_shifted, best['_scaled'], step=0.2)
    size_error_width = ((model_bounds[2] - model_bounds[0])
                        - (drawing_bounds[2] - drawing_bounds[0]))
    size_error_height = ((model_bounds[3] - model_bounds[1])
                         - (drawing_bounds[3] - drawing_bounds[1]))
    result = {
        'ok': True,
        'role': role,
        'iou': round(float(best['iou']), 4),
        'iouTolerant1px': round(float(best.get('iouTolerant1px') or 0.0), 4),
        'drawingCoverage': round(float(best['drawingCoverage']), 4),
        'modelCoverage': round(float(best['modelCoverage']), 4),
        'chamferDrawingToModelMm': round(float(best['chamferDrawingToModel']) * mm_per_px, 3)
        if best['chamferDrawingToModel'] is not None else None,
        'chamferModelToDrawingMm': round(float(best['chamferModelToDrawing']) * mm_per_px, 3)
        if best['chamferModelToDrawing'] is not None else None,
        'flipX': best['flipX'],
        'flipY': best['flipY'],
        'scale': best['scale'],
        'drawingBoundsMm': [round(value, 3) for value in drawing_bounds],
        'modelBoundsMm': [round(value, 3) for value in model_bounds],
        'drawingSegmentCount': len(drawing),
        'drawingContourSegments': sum(1 for segment_type in (view.get('segmentTypes') or [])
                                      if segment_type == 'contour'),
        'modelSegmentCount': len(model),
        'iouSilhouette': round(float(silhouette['iou']), 4),
        'drawingSilhouetteAreaMm2': round(float(drawing_fill.sum()) * cell_area, 2),
        'modelSilhouetteAreaMm2': round(float(model_fill.sum()) * cell_area, 2),
        'silhouetteAreaDeltaMm2': round(float(model_fill.sum() - drawing_fill.sum()) * cell_area, 2),
        'edgeP95Mm': edge['p95Mm'],
        'edgeMaxMm': edge['maxMm'],
        'edgeDrawingToModelP95Mm': edge['bToA']['p95Mm'],
        'edgeModelToDrawingP95Mm': edge['aToB']['p95Mm'],
        'sizeErrorWidthMm': round(float(size_error_width), 3),
        'sizeErrorHeightMm': round(float(size_error_height), 3),
        'gridSize': grid,
    }
    if overlay_path:
        try:
            U.save_overlay(overlay_path,
                           U.normalize_segments(drawing, drawing_bounds)[0],
                           best['_scaled'], [0, 0, drawing_w, drawing_h],
                           [0, 0, drawing_w * scale, drawing_h * scale],
                           size=max(512, grid), title=title or ('role=%s IoU=%.3f' % (role, best['iou'])))
            result['overlay'] = os.path.abspath(overlay_path)
        except Exception as error:  # noqa: BLE001
            result['overlayError'] = str(error)[:200]
    return result


def check_dimensions(shape, ir, views):
    """
    把视图线性尺寸/直径尺寸和模型 bbox/孔径对账
    """
    from core_utils import shape_bbox, count_cylindrical_holes
    bbox = shape_bbox(shape)
    if bbox is None:
        return [], {'ok': False, 'reason': '模型没有包围盒'}, {'count': 0, 'byDiameter': {}, 'holes': []}
    size = bbox[0]
    hole_info = count_cylindrical_holes(shape)
    hole_diameters = sorted({hole['diameterMm'] for hole in hole_info['holes']})
    checks = []
    by_role = {view.get('role'): view for view in views}
    for role in ('front', 'top', 'right', 'left'):
        view = by_role.get(role)
        if not view:
            continue
        axes = ROLE_AXES[role]
        candidates = [size[axes[0]], size[axes[1]]]
        for dimension in view.get('dimensions') or []:
            kind = dimension.get('kind')
            value = dimension.get('valueMm')
            if kind not in ('linear', 'diameter', 'thickness') or not value:
                continue
            text = str(dimension.get('text') or '')
            if kind == 'linear' and text and not re.match(r'^[\d.\s±+\-]+(?:mm)?$', text.strip(), re.IGNORECASE):
                continue  # 中文/编号类备注（如 4A-螺柱）不是尺寸，过滤
            if kind == 'linear':
                measured = min(candidates, key=lambda item: abs(item - float(value)))
                checks.append({
                    'view': role, 'kind': 'linear', 'text': dimension.get('text') or '',
                    'drawingMm': round(float(value), 3), 'modelMm': round(float(measured), 3),
                    'deltaMm': round(float(measured) - float(value), 3),
                    'ok': abs(float(measured) - float(value)) <= max(0.5, float(value) * 0.01),
                })
            elif kind == 'diameter':
                target = float(value)
                if not hole_diameters:
                    measured = None
                    ok = False
                else:
                    measured = min(hole_diameters, key=lambda item: abs(item - target))
                    ok = abs(measured - target) <= max(0.3, target * 0.05)
                checks.append({
                    'view': role, 'kind': 'diameter', 'text': dimension.get('text') or '',
                    'drawingMm': round(target, 3),
                    'modelMm': round(float(measured), 3) if measured is not None else None,
                    'ok': ok,
                })
    summary = {
        'ok': all(check['ok'] for check in checks) if checks else None,
        'checks': len(checks),
        'failed': [check for check in checks if not check['ok']][:20],
        'holeCount': hole_info['count'],
        'holeByDiameter': hole_info['byDiameter'],
        'bboxMm': [round(value, 3) for value in size],
    }
    return checks, summary, hole_info


def verify_shape(shape, ir, outdir=None, views=None, roles=None, grid=512, write_overlay=True,
                 label=''):
    """
    主校验入口：返回写进 recon.json 的 verification 结构
    """
    views = views or [view for view in (ir.get('views') or []) if isinstance(view, dict)]
    if roles is None:
        roles = [role for role in ('front', 'top', 'right', 'left')
                 if any(view.get('role') == role for view in views)]
    os.makedirs(outdir, exist_ok=True) if outdir else None
    view_metrics = {}
    overlays = {}
    for role in roles:
        view = next((item for item in views if item.get('role') == role), None)
        if view is None:
            continue
        overlay_path = None
        if outdir and write_overlay:
            overlay_path = os.path.join(outdir, '重投影对比-%s.png' % ROLE_LABELS.get(role, '视图'))
        try:
            metrics = compare_view(shape, view, grid=grid, overlay_path=overlay_path,
                                   title='%s %s' % (label, ROLE_LABELS.get(role, role)))
        except Exception as error:  # noqa: BLE001
            metrics = {'ok': False, 'reason': str(error)[:300]}
        view_metrics[role] = metrics
        if metrics.get('overlay'):
            overlays[role] = metrics.pop('overlay')
    checks, dimension_summary, hole_info = check_dimensions(shape, ir, views)
    valid = [metrics for metrics in view_metrics.values() if metrics.get('ok')]
    if valid:
        iou_mean = float(np.mean([metrics['iou'] for metrics in valid]))
        drawing_coverage = float(np.mean([metrics['drawingCoverage'] for metrics in valid]))
        model_coverage = float(np.mean([metrics['modelCoverage'] for metrics in valid]))
        chamfer = float(np.mean([metrics['chamferDrawingToModelMm'] for metrics in valid
                                 if metrics.get('chamferDrawingToModelMm') is not None] or [0.0]))
        # 选优依据：图纸边线被模型覆盖得多好（毫米）+ 尺寸残差；两者都不受栅格量化影响
        edge_p95 = float(np.mean([metrics.get('edgeDrawingToModelP95Mm') or 0.0
                                  for metrics in valid]))
        size_error = float(np.mean([max(abs(metrics.get('sizeErrorWidthMm') or 0.0),
                                        abs(metrics.get('sizeErrorHeightMm') or 0.0))
                                    for metrics in valid]))
    else:
        iou_mean = 0.0
        drawing_coverage = 0.0
        model_coverage = 0.0
        chamfer = None
        edge_p95 = 0.0
        size_error = 0.0
    verification = {
        'views': view_metrics,
        'overlays': overlays,
        'dimensions': checks,
        'dimensionSummary': dimension_summary,
        'holeSummary': {'count': hole_info['count'], 'byDiameter': hole_info['byDiameter'],
                        'holes': hole_info['holes'][:60]},
        'iouMean': round(iou_mean, 4),
        'iouSilhouetteMean': round(float(np.mean([metrics['iouSilhouette'] for metrics in valid])), 4)
        if valid else 0.0,
        'drawingCoverageMean': round(drawing_coverage, 4),
        'modelCoverageMean': round(model_coverage, 4),
        'chamferDrawingToModelMmMean': round(chamfer, 3) if chamfer is not None else None,
        'edgeP95MmMean': round(edge_p95, 3),
        'sizeErrorMmMean': round(size_error, 3),
        # 选优分数 = 边线误差项 + 尺寸残差项 + 覆盖率项，均为「越小越好」的单调映射
        'score': round(0.55 / (1.0 + edge_p95 / 0.25)
                       + 0.25 / (1.0 + size_error / 0.25)
                       + 0.2 * drawing_coverage, 4),
        'viewsCompared': [role for role in view_metrics if view_metrics[role].get('ok')],
    }
    return verification


def main(argv=None):
    parser = argparse.ArgumentParser(description='HLR 重投影校验')
    parser.add_argument('--step', required=True)
    parser.add_argument('--ir', required=True)
    parser.add_argument('--outdir', required=True)
    parser.add_argument('--grid', type=int, default=512)
    args = parser.parse_args(argv)
    from core_utils import load_step_shape
    ir = U.load_json(args.ir)
    shape = load_step_shape(args.step).val()
    verification = verify_shape(shape, ir, args.outdir, grid=args.grid)
    print('CORE_REPROJECT_RESULT ' + json.dumps({
        'ok': True,
        'iouMean': verification['iouMean'],
        'score': verification['score'],
        'views': {role: {'iou': metrics.get('iou')} for role, metrics in verification['views'].items()},
        'outdir': os.path.abspath(args.outdir),
    }, ensure_ascii=False))
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
