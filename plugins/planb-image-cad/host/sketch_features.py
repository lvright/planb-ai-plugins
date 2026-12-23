"""
把线框分析转换成保守的参数化特征图。

只转换闭合轮廓与被包含的圆，不臆造尺寸：未提供 mm/像素标定时结果标记为未标定，
不得用作制造模型。

在原始转换之上补了两类真实缺陷修复：

* 圆校验：``cv2.HoughCircles`` 会对长尺寸线/引线起反应，箭头与线段交点会投票出不存在的圆，
落在零件轮廓内就形成假孔。因此每个候选圆都要通过几何与像素证据校验：半径界限为
``2 px <= r <= 0.45 * min(轮廓 bbox 宽, 高)``；在 analyze.py 写出的同坐标 Canny 边缘图上
采样圆周并要求最低命中率，由少量交叉线拼出的圆会被拒绝；同心圆默认保留通孔径（小半径），
去掉更大的沉孔轮廓，而不是输出两个孔。
* 多视图厚度：单张俯视图无法恢复厚度。可选的侧视图（同一 analysis.json 的另一个视图，
或通过 ``sideAnalysis`` 指定的另一份 analysis.json）用自身轮廓像素宽度对已知 mm 宽度标定，
其像素高度即拉伸厚度；显式的 ``thickness``/``thicknessMm`` 始终优先。

向后兼容：所有新增请求字段都是可选的；不传时保持原行为（拉伸 + 孔，默认厚度 3 mm）
"""
import json
import math
import os
import sys

from image_to_3d import feature_mm

RESULT = 'IMAGE_CAD_SKETCH_FEATURES_RESULT '

# 圆校验阈值（像素单位；可用 request 里的 circleValidation 覆盖）
MIN_RADIUS_PX = 2.0
MAX_RADIUS_FRACTION = 0.45          # 半径上限 = 轮廓短边 * 0.45
MIN_EDGE_SUPPORT = 0.6              # 圆周采样命中率下限
EDGE_SUPPORT_TOLERANCE_PX = 2       # 边缘搜索半径（容忍 Hough 圆心/半径取整误差）
EDGE_SUPPORT_SAMPLES = 72           # 圆周采样点数
CONCENTRIC_TOL_FRACTION = 0.25      # 同心判定：圆心距 <= max(4 px, 0.25 * 大半径)
CONCENTRIC_TOL_MIN_PX = 4.0
DEFAULT_THICKNESS_MM = 3.0


def emit(payload):
    print(RESULT + json.dumps(payload, ensure_ascii=False))


def polygon_area(points):
    area = 0.0
    for index, point in enumerate(points):
        nxt = points[(index + 1) % len(points)]
        area += point[0] * nxt[1] - nxt[0] * point[1]
    return abs(area) / 2.0


def polygon_bbox(points):
    xs = [point[0] for point in points]
    ys = [point[1] for point in points]
    return min(xs), min(ys), max(xs), max(ys)


def point_in_polygon(x, y, points):
    inside = False
    j = len(points) - 1
    for i in range(len(points)):
        xi, yi = points[i]
        xj, yj = points[j]
        if ((yi > y) != (yj > y)) and (x < (xj - xi) * (y - yi) / ((yj - yi) or 1e-9) + xi):
            inside = not inside
        j = i
    return inside


def numeric(value):
    """
    尽力转成有限浮点数；缺失或非法返回 None（不把 0 当作缺失）
    """
    if value is None or isinstance(value, bool):
        return None
    try:
        number = float(value)
    except (TypeError, ValueError):
        return None
    return number if math.isfinite(number) else None


def rounding_options(request):
    """
    允许调用方在不破坏默认值的前提下调整圆校验参数
    """
    override = request.get('circleValidation') if isinstance(request.get('circleValidation'), dict) else {}
    min_radius = numeric(override.get('minRadiusPx'))
    max_fraction = numeric(override.get('maxRadiusFraction'))
    min_support = numeric(override.get('minEdgeSupport'))
    return {
        'min_radius_px': MIN_RADIUS_PX if min_radius is None else max(0.0, min_radius),
        'max_radius_fraction': MAX_RADIUS_FRACTION if max_fraction is None else max(0.0, min(max_fraction, 1.0)),
        'min_edge_support': MIN_EDGE_SUPPORT if min_support is None else max(0.0, min(min_support, 1.0)),
        'concentric_policy': str(request.get('concentricPolicy') or 'through'),
    }


# 圆周边缘支撑：用 analyze.py 的视图N-边缘图.png（与坐标同尺度）做像素级验证
def load_edge_map(analysis_path, view, request):
    """
    读取视图的 Canny 边缘图；失败返回 None
    """
    candidates = []
    explicit = request.get('edgeMap')
    if explicit:
        candidates.append(explicit if os.path.isabs(explicit) else os.path.join(os.path.dirname(analysis_path), explicit))
    relative = view.get('canny')
    if relative:
        candidates.append(relative if os.path.isabs(relative) else os.path.join(os.path.dirname(analysis_path), relative))
    for path in candidates:
        if not os.path.isfile(path):
            continue
        try:
            import cv2
        except Exception:
            return None
        edge_map = cv2.imread(path, cv2.IMREAD_GRAYSCALE)
        if edge_map is not None:
            return edge_map
    return None


def circle_edge_support(edge_map, cx, cy, radius):
    """
    容差内命中边缘像素的圆周采样点占比
    """
    if edge_map is None:
        return None
    height, width = edge_map.shape[:2]
    tolerance = EDGE_SUPPORT_TOLERANCE_PX
    hits = 0
    total = 0
    for index in range(EDGE_SUPPORT_SAMPLES):
        angle = 2.0 * math.pi * index / EDGE_SUPPORT_SAMPLES
        x = int(round(cx + radius * math.cos(angle)))
        y = int(round(cy + radius * math.sin(angle)))
        if x < 0 or y < 0 or x >= width or y >= height:
            continue
        total += 1
        window = edge_map[max(0, y - tolerance):y + tolerance + 1, max(0, x - tolerance):x + tolerance + 1]
        if window.size and int(window.max()) > 0:
            hits += 1
    return round(hits / total, 4) if total else 0.0


# 圆校验：半径/边缘支撑/同心去重；返回保留的圆与完整过滤诊断
def validate_circles(view, analysis_path, points, bbox, request, warnings):
    x0, y0, x1, y1 = bbox
    px_width = max(1.0, x1 - x0)
    px_height = max(1.0, y1 - y0)
    options = rounding_options(request)
    max_radius_px = options['max_radius_fraction'] * min(px_width, px_height)
    edge_map = load_edge_map(analysis_path, view, request)
    if edge_map is None:
        warnings.append('未找到边缘图：跳过圆周边缘支撑校验，假圆过滤能力下降；请重新分析图片。')

    raw_circles = view.get('circles') or []
    dropped = []
    candidates = []
    inside_profile = 0
    for circle in raw_circles:
        cx = numeric(circle.get('cx'))
        cy = numeric(circle.get('cy'))
        radius = numeric(circle.get('r'))
        if cx is None or cy is None or radius is None:
            continue
        item = {
            'cx': round(cx, 2), 'cy': round(cy, 2), 'r': round(radius, 2),
            'edgeSupport': circle_edge_support(edge_map, cx, cy, radius),
        }
        reason = None
        if not (x0 < cx < x1 and y0 < cy < y1):
            reason = 'outside_profile_bbox'
        elif not point_in_polygon(cx, cy, points):
            reason = 'outside_profile'
        if reason is None:
            inside_profile += 1
        if reason is None and radius < options['min_radius_px']:
            reason = 'radius_too_small'
        if reason is None and radius > max_radius_px:
            reason = 'radius_too_large'
        if reason is None and item['edgeSupport'] is not None and item['edgeSupport'] < options['min_edge_support']:
            reason = 'weak_edge_support'
        if reason is None:
            candidates.append(item)
        else:
            item['reason'] = reason
            dropped.append(item)

    # 同心去重：默认保留小半径（通孔径），丢弃更大的沉头/外圆轮廓。
    clusters = []
    for candidate in sorted(candidates, key=lambda entry: (entry['cx'], entry['cy'], entry['r'])):
        for cluster in clusters:
            reference = cluster[0]
            tolerance = max(CONCENTRIC_TOL_MIN_PX, CONCENTRIC_TOL_FRACTION * max(reference['r'], candidate['r']))
            if math.hypot(candidate['cx'] - reference['cx'], candidate['cy'] - reference['cy']) <= tolerance:
                cluster.append(candidate)
                break
        else:
            clusters.append([candidate])
    kept = []
    policy = options['concentric_policy']
    for cluster in clusters:
        by_radius = sorted(cluster, key=lambda entry: entry['r'])
        if policy == 'keep':
            kept.extend(by_radius)
            continue
        keeper = by_radius[-1] if policy == 'largest' else by_radius[0]
        kept.append(keeper)
        for other in cluster:
            if other is keeper:
                continue
            duplicate = dict(other)
            duplicate['reason'] = 'concentric_duplicate'
            duplicate['keptRadiusPx'] = keeper['r']
            dropped.append(duplicate)
    kept.sort(key=lambda entry: (entry['cx'], entry['cy']))

    diagnostics = {
        'inputCircles': len(raw_circles),
        'insideProfileCircles': inside_profile,
        'kept': len(kept),
        'keptCircles': [dict(entry) for entry in kept],
        'dropped': dropped,
        'edgeChecked': edge_map is not None,
        'thresholds': {
            'minRadiusPx': round(options['min_radius_px'], 3),
            'maxRadiusPx': round(max_radius_px, 2),
            'minEdgeSupport': round(options['min_edge_support'], 3),
            'edgeSupportSamples': EDGE_SUPPORT_SAMPLES,
            'edgeSupportTolerancePx': EDGE_SUPPORT_TOLERANCE_PX,
            'concentricTolFraction': CONCENTRIC_TOL_FRACTION,
            'concentricPolicy': policy,
        },
    }
    return kept, diagnostics


# 多视图厚度：侧视图轮廓像素高度 × 侧视图自身比例（由已知 mm 宽度校准）
def pick_side_contour(view, warnings):
    plate = view.get('plateProfile')
    if plate:
        fit = plate.get('outerFit')
        if not fit or fit.get('kind') != 'rectangle' or plate.get('sideReview', plate.get('review')):
            warnings.append('侧视图没有唯一完整的矩形基准，不能确认板厚。')
            return None
        return {'bbox': polygon_bbox(plate['outerPx']), 'pxWidth': fit['width'], 'pxHeight': fit['height']}
    view_width = numeric(view.get('width')) or 0.0
    view_height = numeric(view.get('height')) or 0.0
    contours = [item for item in (view.get('contours') or []) if len(item.get('points') or []) >= 3]
    candidates = []
    for contour in contours:
        points = contour['points']
        try:
            x0, y0, x1, y1 = polygon_bbox(points)
        except (TypeError, ValueError):
            continue
        if x1 - x0 <= 1 or y1 - y0 <= 1:
            continue
        area = polygon_area(points)
        if area < view_width * view_height * 0.0002:
            continue
        candidates.append((area, points, (x0, y0, x1, y1)))
    if not candidates:
        warnings.append('侧视图中没有可用的闭合轮廓，无法推断厚度。')
        return None
    candidates.sort(key=lambda item: item[0], reverse=True)
    area, points, bbox = candidates[0]
    x0, y0, x1, y1 = bbox
    return {
        'points': points,
        'bbox': [round(value, 2) for value in bbox],
        'pxWidth': round(max(y1 - y0, x1 - x0), 2),
        'pxHeight': round(min(y1 - y0, x1 - x0), 2),
        'area': round(area, 2),
    }


def infer_side_thickness(side_view, side_meta, main_px, main_calibration, request, warnings):
    """
    返回 (推断结果 dict 或 None, 失败原因)
    """
    calibrated, mm_per_px, width_mm, height_mm = main_calibration
    if not calibrated:
        warnings.append('主视图未做毫米校准，无法用侧视图推断厚度（需要 widthMm/heightMm/mmPerPixel）。')
        return None, 'main_view_uncalibrated'
    contour = pick_side_contour(side_view, warnings)
    if not contour:
        return None, 'side_view_has_no_contour'
    px_width = contour['pxWidth']
    px_height = contour['pxHeight']
    main_px_width, main_px_height = main_px
    side_mm_per_px = None
    basis = ''
    known_width = numeric(request.get('sideKnownWidthMm'))
    spans = [main_px_width * mm_per_px, main_px_height * mm_per_px]
    if known_width is not None and known_width > 0:
        if min(abs(known_width - span) for span in spans) > 2 * (mm_per_px + known_width / px_width):
            warnings.append('侧视长边与主视长宽不一致，请复核选区和比例。')
            return None, 'side_width_mismatch'
        side_mm_per_px = known_width / px_width
        basis = 'sideKnownWidthMm'
    if side_mm_per_px is None:
        tolerance_w = max(2.0, main_px_width * 0.02)
        tolerance_h = max(2.0, main_px_height * 0.02)
        if abs(px_width - main_px_width) <= tolerance_w:
            side_mm_per_px = spans[0] / px_width
            basis = 'sideWidthMatchesProfileWidth'
        elif abs(px_width - main_px_height) <= tolerance_h:
            side_mm_per_px = spans[1] / px_width
            basis = 'sideWidthMatchesProfileHeight'
        else:
            warnings.append('两视图像素跨度不同，请提供 sideKnownWidthMm。')
            return None, 'side_scale_unknown'
    thickness = px_height * side_mm_per_px
    if thickness <= 0:
        warnings.append('侧视图推断出的厚度 <= 0，已忽略。')
        return None, 'invalid_side_thickness'
    if thickness >= min(spans):
        warnings.append('侧视图推断厚度 ' + str(round(thickness, 3)) + ' mm 大于零件短边，疑似视图比例/轮廓错误，已忽略。')
        return None, 'side_thickness_larger_than_profile'
    inference = {
        'value': round(thickness, 3),
        'basis': basis,
        'sideMmPerPixel': round(side_mm_per_px, 6),
        'thicknessPx': round(px_height, 4),
        'sidePxWidth': contour['pxWidth'],
        'sidePxHeight': contour['pxHeight'],
        'sideContourBBoxPx': contour['bbox'],
        'sideViewIndex': side_meta.get('viewIndex'),
        'sideViewImage': side_meta.get('image'),
        'sideAnalysis': side_meta.get('analysis'),
    }
    return inference, None


def resolve_side_view(data, analysis_path, request, warnings, main_view_index=0):
    """
    解析可选侧视图：可来自当前 analysis.json 的另一个视图，或另一份 analysis.json
    """
    side_analysis = request.get('sideAnalysis')
    side_view_index = numeric(request.get('sideViewIndex'))
    same_analysis = side_analysis and os.path.abspath(side_analysis if os.path.isabs(side_analysis) else os.path.join(os.path.dirname(analysis_path), side_analysis)) == os.path.abspath(analysis_path)
    if same_analysis and (side_view_index is None or int(side_view_index) == int(main_view_index)):
        warnings.append('侧视图与主视图指向同一份分析结果中的同一个视图，无法作为侧视图；请提供另一个视图或另一份分析结果。')
        return None, None
    if side_analysis:
        if not os.path.isabs(side_analysis):
            side_analysis = os.path.join(os.path.dirname(analysis_path), side_analysis)
        if not os.path.isfile(side_analysis):
            warnings.append('指定的侧视图分析结果不存在：' + str(side_analysis))
            return None, None
        try:
            side_data = json.load(open(side_analysis, 'r', encoding='utf-8'))
        except Exception as error:
            warnings.append('sideAnalysis 读取失败：' + str(error))
            return None, None
        side_views = side_data.get('views') or []
        index = int(side_view_index) if side_view_index is not None else 0
        if not side_views or index < 0 or index >= len(side_views):
            warnings.append('sideAnalysis 中没有 sideViewIndex=' + str(index) + ' 的视图。')
            return None, None
        view = side_views[index]
        view['view_index'] = index
        return view, {'viewIndex': index, 'image': view.get('image'), 'analysis': os.path.basename(side_analysis), 'analysisPath': side_analysis}
    if side_view_index is not None:
        views = data.get('views') or []
        index = int(side_view_index)
        if index < 0 or index >= len(views):
            warnings.append('sideViewIndex=' + str(index) + ' 超出 views 范围（共 ' + str(len(views)) + ' 个）。')
            return None, None
        if index == int(main_view_index):
            warnings.append('sideViewIndex 不能等于主视图 viewIndex=' + str(index) + '；多视图厚度需要另一个视图。')
            return None, None
        view = views[index]
        view['view_index'] = index
        return view, {'viewIndex': index, 'image': view.get('image'), 'analysis': os.path.basename(analysis_path), 'analysisPath': analysis_path}
    return None, None


def profile_feature(item, origin, scale):
    shape = feature_mm(item, origin, scale)
    data = {'center': [shape['cx'], shape['cy']], 'fitErrorMm': shape['fitErrorMm']}
    if shape['kind'] == 'circle':
        return {**data, 'kind': 'hole', 'diameter': round(2 * shape['r'], 6)}
    data['angle'] = shape['angle']
    if shape['kind'] == 'slot':
        return {**data, 'kind': 'slot', 'length': shape['width'], 'diameter': shape['height']}
    return {**data, 'kind': shape['kind'], 'width': shape['width'], 'height': shape['height'],
            'radius': shape.get('radius', 0)}


def main():
    request = json.load(open(sys.argv[1], 'r', encoding='utf-8'))
    analysis_path = request['analysis']
    out_dir = request.get('outDir') or os.path.dirname(analysis_path)
    os.makedirs(out_dir, exist_ok=True)
    data = json.load(open(analysis_path, 'r', encoding='utf-8'))
    views = data.get('views') or []
    if not views:
        emit({'ok': False, 'error': '分析结果中没有视图，请重新分析图片。'})
        return
    view_index = int(request.get('viewIndex', 0) or 0)
    if view_index < 0 or view_index >= len(views):
        emit({'ok': False, 'error': '视图序号超出范围（共 ' + str(len(views)) + ' 个视图）'})
        return
    image = views[view_index]
    warnings = []
    width, height = float(image.get('width') or 0), float(image.get('height') or 0)
    if image.get('plateError'):
        emit({'ok': False, 'error': '轮廓分析失败，请裁切单个板件。' + image['plateError']})
        return
    plate = image.get('plateProfile')
    if plate and (plate.get('widthPx') != width or plate.get('heightPx') != height):
        emit({'ok': False, 'error': '解析轮廓与线框坐标系不一致，请重新分析图片'})
        return
    contours = [item for item in (image.get('contours') or []) if len(item.get('points') or []) >= 3]
    candidates = []
    for contour in contours:
        points = contour['points']
        x0, y0, x1, y1 = polygon_bbox(points)
        if (x1 - x0) * (y1 - y0) > width * height * 0.8 and len(contours) > 1:
            continue
        area = polygon_area(points)
        if area < width * height * 0.0005:
            continue
        candidates.append((area, contour, (x0, y0, x1, y1)))
    if plate:
        points = plate['outerPx']
        candidates = [(polygon_area(points), {'points': points}, polygon_bbox(points))]
        warnings.extend(plate['review'])
        if not plate.get('outerFit'):
            warnings.append('外形按像素折线近似，请复核圆角与轮廓公差。')
    if not candidates:
        emit({'ok': False, 'error': '没有可用的闭合轮廓'})
        return
    candidates.sort(key=lambda item: item[0], reverse=True)
    area, contour, bbox = candidates[0]
    points = contour['points']
    x0, y0, x1, y1 = bbox
    px_width, px_height = max(1.0, x1 - x0), max(1.0, y1 - y0)

    # 显式比例指向原图像素，分析线框可能已等比缩小。
    width_mm = numeric(request.get('widthMm'))
    height_mm = numeric(request.get('heightMm'))
    calibrated = False
    mm_per_px = None
    request_mm_per_px = numeric(request.get('mmPerPixel'))
    pixel_scale = numeric(image.get('pixelScale', 1))
    if not pixel_scale or pixel_scale <= 0:
        emit({'ok': False, 'error': '图片缩放比例无效，请重新分析'})
        return
    requestLabels = {'widthMm': '已知宽度', 'heightMm': '已知高度', 'mmPerPixel': '每像素毫米数',
                     'thicknessMm': '板厚', 'thickness': '板厚', 'sideKnownWidthMm': '侧视图已知宽度'}
    for key in ('widthMm', 'heightMm', 'mmPerPixel', 'thicknessMm', 'thickness', 'sideKnownWidthMm'):
        if request.get(key) is not None and (numeric(request[key]) or 0) <= 0:
            emit({'ok': False, 'error': requestLabels.get(key, '尺寸参数') + '必须为正数'})
            return
    if request_mm_per_px and request_mm_per_px > 0:
        mm_per_px = request_mm_per_px / pixel_scale
        calibrated = True
    elif width_mm and width_mm > 0:
        mm_per_px = width_mm / px_width
        calibrated = True
    elif height_mm and height_mm > 0:
        mm_per_px = height_mm / px_height
        calibrated = True
    else:
        mm_per_px = 1.0
    for known, extent in ((width_mm, px_width), (height_mm, px_height)):
        if known and abs(known - extent * mm_per_px) > 2 * mm_per_px:
            emit({'ok': False, 'error': '宽度、高度与标定比例不一致，请检查图片是否变形并复核尺寸'})
            return

    # 厚度：显式 > 侧视图推断 > 默认 3 mm
    explicit_thickness = numeric(request.get('thicknessMm'))
    explicit_key = 'thicknessMm'
    if explicit_thickness is None:
        explicit_thickness = numeric(request.get('thickness'))
        explicit_key = 'thickness'
    thickness = DEFAULT_THICKNESS_MM
    thickness_source = 'default'
    side_inference = None
    if explicit_thickness is not None and explicit_thickness > 0:
        thickness = explicit_thickness
        thickness_source = 'explicit'
    else:
        side_view, side_meta = resolve_side_view(data, analysis_path, request, warnings, view_index)
        if side_view is not None:
            side_inference, failure = infer_side_thickness(
                side_view, side_meta, (px_width, px_height), (calibrated, mm_per_px, width_mm, height_mm), request, warnings)
            if side_inference is not None:
                thickness = side_inference['value']
                thickness_source = 'side_view'
            elif failure:
                warnings.append('无法从侧视图推断厚度（' + failure + '），改用默认 ' + str(DEFAULT_THICKNESS_MM) + ' mm。')
        elif request.get('sideViewIndex') is not None or request.get('sideAnalysis'):
            warnings.append('侧视图参数无效，改用默认 ' + str(DEFAULT_THICKNESS_MM) + ' mm。')
        if thickness_source == 'default':
            warnings.append('未提供厚度且没有可用的侧视图：厚度按默认 ' + str(DEFAULT_THICKNESS_MM) + ' mm，必须人工确认。')
    if thickness <= 0:
        warnings.append('板厚值无效，改用默认 ' + str(DEFAULT_THICKNESS_MM) + ' mm。')
        thickness = DEFAULT_THICKNESS_MM
        thickness_source = 'default'

    # 圆校验 → 孔特征
    # 轮廓层级能排除槽端和沉孔的外环，旧分析文件仍按候选圆做边缘校验。
    evidence = {**image, 'circles': plate['holes']} if plate else image
    kept_circles, circle_filter = validate_circles(evidence, analysis_path, points, bbox, request, warnings)
    circle_filter['source'] = 'closedContours' if plate else 'hough'
    circle_filter['houghCircles'] = len(image.get('circles') or [])
    if plate and circle_filter['dropped']:
        warnings.append('部分闭合圆未通过圆周校验，未自动切除，请复核孔数与孔径。')
    holes = []
    for circle in kept_circles:
        cx, cy, radius = float(circle['cx']), float(circle['cy']), float(circle['r'])
        holes.append({
            'op': 'hole', 'diameter': round(radius * 2.0 * mm_per_px, 3),
            'center': [round((cx - x0) * mm_per_px, 3), round((y1 - cy) * mm_per_px, 3)],
            'depth': 0,
        })
    if circle_filter['kept'] != len(holes):
        warnings.append('圆校验通过数量与孔数量不一致，请复核孔位与孔径。')

    # 局部坐标：bbox 左下角为原点，Y 向上，单位 mm（未标定时为像素）。
    profile = []
    for point in points:
        profile.append([round((point[0] - x0) * mm_per_px, 3), round((y1 - point[1]) * mm_per_px, 3)])
    outline = profile_feature(plate['outerFit'], (x0, y1), mm_per_px) if plate and plate['outerFit'] else None
    openings = []
    for item in plate['openings'] if plate else []:
        opening = profile_feature(item, (x0, y1), mm_per_px)
        openings.append({'op': 'slot' if opening['kind'] == 'slot' else 'window', **opening, 'depth': 0})
    part = {
        'id': request.get('partName') or '零件',
        'type': 'extruded_profile',
        'dimensions': {
            'x': round(px_width * mm_per_px, 3),
            'y': round(px_height * mm_per_px, 3),
            'z': round(thickness, 3),
        },
        'features': [{
            'op': 'extrude',
            'profile': profile,
            'outline': outline,
            'height': round(thickness, 3),
            'origin': [0, 0, 0],
        }] + holes + openings,
        'source': {
            'analysis': os.path.basename(analysis_path),
            'image': image.get('image'),
            'calibrated': calibrated,
            'analysisPixelScale': pixel_scale,
            'thicknessSource': thickness_source,
            'reviewReasons': warnings,
            'contour_area_px': round(area, 2),
            'circle_input': circle_filter['inputCircles'],
            'circle_kept': circle_filter['kept'],
        },
    }
    result = {
        'ok': True,
        'calibrated': calibrated,
        'mmPerPixel': mm_per_px,
        'originalMmPerPixel': mm_per_px * pixel_scale if calibrated else None,
        'part': part,
        'thickness': {
            'value': round(thickness, 3),
            'source': thickness_source,
            'explicitKey': explicit_key if thickness_source == 'explicit' else None,
            'sideView': side_inference,
        },
        'circleFilter': circle_filter,
        'warnings': warnings if calibrated else [
            '缺少毫米校准：当前坐标按 1 像素 = 1 毫米，禁止用于制造'
        ] + warnings,
        'note': '单视图可识别板件外形、圆孔、长槽和矩形窗。开口按贯通建模，隐藏边、孔深和尺寸仍需复核。',
    }
    open(os.path.join(out_dir, 'features.json'), 'w', encoding='utf-8').write(json.dumps(result, ensure_ascii=False, indent=2))
    emit(result)


if __name__ == '__main__':
    main()
