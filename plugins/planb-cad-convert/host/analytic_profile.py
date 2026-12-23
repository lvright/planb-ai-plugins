"""
保留平面 DXF 的解析边，采样点仅参与选区、嵌套和预览
"""

import math
from itertools import groupby


class CurveSegment(list):
    def __init__(self, start, end, edge, kind):
        super().__init__([start, end])
        self.edge = edge
        self.kind = kind

    def reversed(self):
        return CurveSegment(self[-1], self[0], self.edge.reverse(), self.kind)


def spline_edge(entity, scale):
    import cadquery as cq
    from OCP.BRepBuilderAPI import BRepBuilderAPI_MakeEdge
    from OCP.Geom import Geom_BSplineCurve
    from OCP.TColgp import TColgp_Array1OfPnt
    from OCP.TColStd import TColStd_Array1OfInteger, TColStd_Array1OfReal
    from OCP.gp import gp_Pnt

    # 周期曲线与仅给拟合点的曲线不能直接套用非周期节点表。
    controls = entity.control_points
    degree = int(entity.dxf.degree)
    if entity.dxf.flags & 2 or not 1 <= degree <= 25 or len(controls) <= degree:
        return None
    if len(entity.knots) != len(controls) + degree + 1 or len(entity.weights) not in (0, len(controls)):
        return None
    poles = TColgp_Array1OfPnt(1, len(controls))
    weights = TColStd_Array1OfReal(1, len(controls))
    for i, (x, y, z) in enumerate(controls):
        if abs(z - controls[0][2]) * scale > 1e-7:
            return None
        poles.SetValue(i + 1, gp_Pnt(x * scale, y * scale, 0))
        weight = entity.weights[i] if len(entity.weights) else 1.0
        if not math.isfinite(weight) or weight <= 0:
            return None
        weights.SetValue(i + 1, weight)
    pairs = [(value, len(list(group))) for value, group in groupby(entity.knots)]
    knots = TColStd_Array1OfReal(1, len(pairs))
    multiplicities = TColStd_Array1OfInteger(1, len(pairs))
    for i, (value, count) in enumerate(pairs, 1):
        knots.SetValue(i, value)
        multiplicities.SetValue(i, count)
    curve = Geom_BSplineCurve(poles, weights, knots, multiplicities, degree, False)
    return cq.Edge(BRepBuilderAPI_MakeEdge(curve).Edge())


class Profile(list):
    def __init__(self, points, segments=(), circle=None):
        super().__init__(points)
        self.segments = segments
        self.circle = circle

    def scaled(self, factor):
        def scale(point):
            return tuple(value * factor for value in point)

        segments = [CurveSegment(scale(e[0]), scale(e[1]), e.edge.scale(factor), e.kind)
                    if isinstance(e, CurveSegment) else [scale(p) for p in e] for e in self.segments]
        return Profile([scale(p) for p in self], segments, scale(self.circle) if self.circle else None)

    def reversed(self):
        return Profile(self[::-1], [s.reversed() if isinstance(s, CurveSegment) else s[::-1]
                                    for s in reversed(self.segments)], self.circle)

    def wire(self):
        import cadquery as cq
        if self.circle:
            x, y, radius = self.circle
            return cq.Wire.makeCircle(radius, cq.Vector(x, y, 0), cq.Vector(0, 0, 1))
        edges = []
        for segment in self.segments:
            if isinstance(segment, CurveSegment):
                edges.append(segment.edge)
                continue
            points = [cq.Vector(x, y, 0) for x, y in segment]
            if len(points) == 2:
                edges.append(cq.Edge.makeLine(*points))
            else:
                edges.append(cq.Edge.makeThreePointArc(*points))
        wire = cq.Wire.assembleEdges(edges)
        if not wire.IsClosed() or not wire.isValid():
            raise ValueError('解析边未闭合，请检查端点与多段线凸度')
        return wire


def planar_profile(entity, scale, tolerance):
    kind = entity.dxftype()
    if kind not in ('CIRCLE', 'LINE', 'ARC', 'LWPOLYLINE', 'POLYLINE', 'ELLIPSE', 'SPLINE'):
        return None
    if kind not in ('LINE', 'SPLINE') and abs(abs(entity.dxf.extrusion.z) - 1) > 1e-9:
        return None

    def xy(point):
        return point.x * scale, point.y * scale

    if kind in ('ELLIPSE', 'SPLINE'):
        import cadquery as cq
        if kind == 'ELLIPSE':
            axis = entity.dxf.major_axis
            if abs(axis.z) > 1e-8 or not 0 < entity.dxf.ratio <= 1:
                return None
            radius = axis.magnitude * scale
            start, end = entity.dxf.start_param, entity.dxf.end_param
            edge = cq.Edge.makeEllipse(radius, radius * entity.dxf.ratio,
                                       (*xy(entity.dxf.center), 0), (0, 0, entity.dxf.extrusion.z),
                                       (axis.x, axis.y, 0), math.degrees(start), math.degrees(end))
        else:
            edge = spline_edge(entity, scale)
        if edge is None or not edge.isValid():
            return None
        points = [xy(v) for v in entity.flattening(tolerance / scale, segments=8)]
        if len(points) < 2 or math.dist(points[0], edge.startPoint().toTuple()[:2]) > 1e-6 or (
                math.dist(points[-1], edge.endPoint().toTuple()[:2]) > 1e-6):
            return None
        return Profile(points, [CurveSegment(points[0], points[-1], edge, kind)])
    if kind == 'LINE':
        start, end = xy(entity.dxf.start), xy(entity.dxf.end)
        if math.dist(start, end) < 1e-8:
            return None
        return Profile([start, end], [(start, end)])
    if kind in ('LWPOLYLINE', 'POLYLINE'):
        if kind == 'POLYLINE' and not entity.is_2d_polyline:
            return None
        points, segments = [], []
        for child in entity.virtual_entities():
            edge = planar_profile(child, scale, tolerance)
            if not edge or (points and math.dist(points[-1], edge[0]) > 1e-6):
                # 负凸度的弧实体方向与轮廓方向相反。
                if not edge or not points or math.dist(points[-1], edge[-1]) > 1e-6:
                    return None
                edge = edge.reversed()
            if not points and child.dxftype() == 'ARC':
                first = next(entity.vertices_in_wcs() if kind == 'LWPOLYLINE' else iter(entity.points_in_wcs()))
                if math.dist(xy(first), edge[-1]) < 1e-6:
                    edge = edge.reversed()
            points.extend(edge[1:] if points else edge)
            segments.extend(edge.segments)
        return Profile(points, segments) if len(points) >= 2 else None
    cx, cy = xy(entity.ocs().to_wcs(entity.dxf.center))
    radius = float(entity.dxf.radius) * scale
    if not math.isfinite(radius) or radius <= 1e-8:
        return None
    step = max(1e-8, 2 * math.acos(max(-1, 1 - tolerance / radius)))
    if kind == 'CIRCLE':
        count = max(16, min(4096, 4 * math.ceil(math.pi / (2 * step))))
        points = [(cx + radius * math.cos(i * math.tau / count), cy + radius * math.sin(i * math.tau / count))
                  for i in range(count)]
        return Profile(points, circle=(cx, cy, radius))
    start = entity.dxf.start_angle
    span = (entity.dxf.end_angle - start) % 360
    if span < 1e-8:
        return None
    count = min(4096, max(4, 2 * math.ceil(math.radians(span) / (2 * step))))
    points = [xy(v) for v in entity.vertices(start + span * i / count for i in range(count + 1))]
    return Profile(points, [(points[0], points[count // 2], points[-1])])


def closed_profile(points, chains):
    if not all(isinstance(c, Profile) and c.segments for c in chains):
        return points
    edges = [edge for chain in chains for edge in chain.segments]
    if any(math.dist(edges[i - 1][-1], edge[0]) > 1e-7 for i, edge in enumerate(edges)):
        return points
    return Profile(points, edges)
