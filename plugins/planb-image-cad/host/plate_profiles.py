"""
板件轮廓的解析特征与像素证据
"""

import math

import cv2
import numpy as np


def fit_opening(contour):
    points = contour.reshape(-1, 2).astype(float)
    (cx, cy), (width, height), angle = cv2.minAreaRect(contour)
    if min(width, height) < 5:
        return None
    if width < height:
        width, height, angle = height, width, angle + 90
    angle = (angle + 90) % 180 - 90
    theta = math.radians(angle)
    c, s = math.cos(theta), math.sin(theta)
    u, v = ((points - (cx, cy)) @ np.array([[c, -s], [s, c]])).T
    # 检查整个轮廓到候选边界的距离，避免把钝角多边形或文字串当成长槽。
    end = (width - height) / 2
    radial_error = np.abs(np.hypot(np.maximum(np.abs(u) - end, 0), v) - height / 2)
    rect_error = np.abs(np.maximum(np.abs(u) - width / 2, np.abs(v) - height / 2))
    shape = {'cx': float(cx), 'cy': float(cy), 'width': float(width), 'height': float(height),
             'angle': float(angle)}
    if width <= height * 1.12:
        x, y = points.T
        cx, cy, _ = np.linalg.lstsq(np.column_stack((2*x, 2*y, np.ones_like(x))), x*x + y*y, rcond=None)[0]
        radii = np.hypot(x - cx, y - cy)
        r = float(np.mean(radii))
        error = float(np.percentile(abs(radii - r), 95))
        area_ratio = cv2.contourArea(contour) / (math.pi * r * r) if r else 0
        if r >= 3 and error <= max(0.9, 0.025 * r) and 0.91 <= area_ratio <= 1.05:
            return {'kind': 'circle', 'cx': float(cx), 'cy': float(cy), 'r': r, 'errorPx': error}
    rectangular = float(np.percentile(rect_error, 98))
    radial = float(np.percentile(radial_error, 98))
    if rectangular <= 0.98 and rect_error.max() <= 1.35 and cv2.contourArea(contour) >= width * height * 0.95:
        return {**shape, 'kind': 'rectangle', 'errorPx': rectangular}
    if width >= height * 1.18 and radial <= max(1.35, height * 0.02) and radial_error.max() <= 2.0:
        return {**shape, 'kind': 'slot', 'errorPx': radial}
    # 由两条切线到圆弧采样点的距离反算半径；四角都要有足够证据，不能靠长直边稀释残差。
    dx, dy = width / 2 - np.abs(u), height / 2 - np.abs(v)
    radii = []
    for su, sv in ((1, 1), (1, -1), (-1, 1), (-1, -1)):
        valid = (su * u > 0) & (sv * v > 0) & (dx > 0.8) & (dy > 0.8)
        if valid.sum() < 3:
            return None
        estimates = dx[valid] + dy[valid] + np.sqrt(2 * dx[valid] * dy[valid])
        radii.append(float(np.median(estimates)))
    radius = float(np.median(radii))
    if 4 <= radius < height / 2 - 1 and np.ptp(radii) <= max(1.5, radius * 0.08):
        corners = (dx < radius) & (dy < radius)
        residual = np.abs(np.hypot(radius - dx[corners], radius - dy[corners]) - radius)
        if residual.size and np.percentile(residual, 95) <= 1.05 and residual.max() < 1.6:
            return {**shape, 'kind': 'rounded-rectangle', 'radius': radius,
                    'errorPx': float(np.percentile(residual, 95))}
    return None


def stroke_pair(outer, inner):
    if not inner or outer['kind'] != inner['kind']:
        return False
    if math.hypot(outer['cx'] - inner['cx'], outer['cy'] - inner['cy']) > 1.8:
        return False
    if outer['kind'] == 'circle':
        return 0 < outer['r'] - inner['r'] <= 4.5
    dx = outer['width'] - inner['width']
    dy = outer['height'] - inner['height']
    return 0 < min(dx, dy) and max(dx, dy) <= 9 and abs(dx - dy) <= 2


def detect_openings(contours, hierarchy, outer):
    children = {}
    for index, entry in enumerate(hierarchy[0]):
        if cv2.contourArea(contours[index]) >= 24:
            children.setdefault(entry[3], []).append(index)
    outline = contours[outer]
    area = cv2.contourArea(outline)
    roots = children.get(outer, [])
    # 线稿内侧的白区与外轮廓近似等大，实心剪影的孔则直接位于外轮廓下。
    inner = next((i for i in roots if cv2.contourArea(contours[i]) > area * 0.82
                  and all(abs(a-b) <= tol for a, b, tol in zip(
                      cv2.boundingRect(contours[i]), cv2.boundingRect(outline), (5, 5, 10, 10)))), None)
    if inner is not None:
        roots = children.get(inner, [])
    features, review = [], []
    if len(roots) > 512:
        raise ValueError('内轮廓超过 512 个，请裁剪单个板件并移除文字标注')
    for i in roots:
        contour = contours[i]
        x, y, w, h = cv2.boundingRect(contour)
        candidate = fit_opening(contour)
        if not candidate:
            if min(w, h) >= 5:
                review.append('像素框 (%d, %d, %d, %d) 内轮廓不明确，未切除' % (x, y, w, h))
            continue
        nested = children.get(i, [])
        if len(nested) == 1:
            opposite = fit_opening(contours[nested[0]])
            if stroke_pair(candidate, opposite):
                for key in ('cx', 'cy', 'r', 'width', 'height', 'radius'):
                    if key in candidate:
                        candidate[key] = (candidate[key] + opposite[key]) / 2
                nested = children.get(nested[0], [])
        if nested:
            review.append('像素位置 (%d, %d) 存在嵌套轮廓，需确认沉孔、深度或岛形，未自动切除' % (x, y))
            continue
        features.append(candidate)
    return features, review
