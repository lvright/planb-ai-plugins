"""
按图纸坐标读取二维曲线，弦高和闭合容差按毫米指定
"""

import math


def arc_angles(start, sweep, radius_mm, tolerance_mm=0.01):
    # 极点单独加入，保证弦高满足要求的同时不缩小包围盒。
    step = math.degrees(2 * math.acos(max(-1, 1 - tolerance_mm / radius_mm)))
    segments = math.ceil(sweep / min(15, max(0.01, step)))
    angles = {start + i * sweep / segments for i in range(segments + 1)}
    angles.update(90 * i for i in range(math.floor(start / 90) + 1, math.ceil((start + sweep) / 90)))
    return sorted(angles)


def circle_segments(radius_mm, minimum):
    step = math.acos(max(-1, 1 - 0.01 / radius_mm))
    return max(minimum, 4 * math.ceil(math.pi / (4 * max(step, math.pi / 36000))))


def curve_points(entity, unit_to_mm, tolerance_mm=0.01):
    kind = entity.dxftype()
    tolerance = tolerance_mm / unit_to_mm
    if kind == "LINE":
        return [entity.dxf.start, entity.dxf.end], False
    if kind in ("ARC", "CIRCLE"):
        radius = float(entity.dxf.radius)
        if radius <= 0:
            raise ValueError("圆或圆弧半径必须为正")
        # 限制异常单位下的离散点数，分段包含四象限极点。
        start = float(entity.dxf.start_angle) if kind == "ARC" else 0.0
        end = float(entity.dxf.end_angle) if kind == "ARC" else 360.0
        sweep = (end - start) % 360 or 360
        angles = arc_angles(start, sweep, radius * unit_to_mm, tolerance_mm)
        return list(entity.vertices(angles)), kind == "CIRCLE"
    if kind in ("LWPOLYLINE", "POLYLINE"):
        closed = bool(entity.closed if kind == "LWPOLYLINE" else entity.is_closed)
        if not entity.has_arc:
            return list(entity.vertices_in_wcs() if kind == "LWPOLYLINE" else entity.points_in_wcs()), closed
        # 负凸度的虚拟圆弧仍按逆时针返回。按多段线起点和上一段末点恢复原行进方向。
        start = next(iter(entity.vertices_in_wcs() if kind == "LWPOLYLINE" else entity.points_in_wcs()))
        points = [start]
        for segment in entity.virtual_entities():
            piece, unused = curve_points(segment, unit_to_mm, tolerance_mm)
            if math.dist(points[-1], piece[-1]) < math.dist(points[-1], piece[0]):
                piece.reverse()
            if math.dist(points[-1], piece[0]) * unit_to_mm > 1e-4:
                raise ValueError("多段线圆弧端点不连续")
            points.extend(piece[1:])
        return points, closed
    if kind in ("ELLIPSE", "SPLINE"):
        points = list(entity.flattening(tolerance))
        closed = len(points) > 2 and math.dist(points[0], points[-1]) * unit_to_mm <= 1e-5
        return points, closed
    if kind == "LEADER":
        return list(entity.vertices), False
    return [], False
