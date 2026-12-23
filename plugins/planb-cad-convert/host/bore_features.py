"""
以圆柱、端面、环形台阶和圆锥的共边关系识别轴向孔
"""

import math


def dot(point, direction):
    return sum(a * b for a, b in zip(point, direction))


def axial_bores(shape):
    import cadquery as cq
    from OCP.BRepAdaptor import BRepAdaptor_Surface
    from OCP.TopAbs import TopAbs_REVERSED

    body = cq.Shape.cast(shape)
    solids = body.Solids()
    if len(solids) != 1:
        return [], 0
    body = solids[0]
    faces = body.Faces()
    if len(faces) > 4000:
        return [], 1
    box = body.BoundingBox()
    spans = ((box.xmin, box.xmax), (box.ymin, box.ymax), (box.zmin, box.zmax))
    ends, shoulders = {}, {}
    for face in faces:
        if face.geomType() != 'PLANE':
            continue
        outer = face.outerWire()
        inner = face.innerWires()
        if len(inner) == 1 and len(face.Edges()) == 2:
            a, b = outer.Edges()[0], inner[0].Edges()[0]
            if (all(e.geomType() == 'CIRCLE' and e.IsClosed() for e in (a, b)) and
                    math.dist(a.arcCenter().toTuple(), b.arcCenter().toTuple()) < 1e-5 and
                    a.radius() > b.radius() + 1e-5):
                shoulders[b] = a
        for wire in [outer, *inner]:
            edges = wire.Edges()
            if len(edges) != 1 or edges[0].geomType() != 'CIRCLE' or not edges[0].IsClosed():
                continue
            if wire.isSame(outer) and inner:
                continue
            ends[edges[0]] = 'floor' if wire.isSame(outer) else 'opening'

    sections, by_edge = [], {}
    for face in faces:
        kind = face.geomType()
        if kind not in ('CYLINDER', 'CONE') or face.wrapped.Orientation() != TopAbs_REVERSED:
            continue
        surface = BRepAdaptor_Surface(face.wrapped)
        primitive = surface.Cylinder() if kind == 'CYLINDER' else surface.Cone()
        direction = primitive.Axis().Direction().Coord()
        axis = max(range(3), key=lambda i: abs(direction[i]))
        if abs(direction[axis]) < 1 - 1e-10:
            continue
        circles = [edge for edge in face.Edges() if edge.geomType() == 'CIRCLE' and edge.IsClosed()]
        # 圆角和长槽端部是部分圆柱面，不计入待复核的完整孔壁。
        if not circles:
            continue
        number = len(sections)
        sections.append(None)
        if len(circles) != 2 or len(face.Edges()) != 3:
            continue
        circles.sort(key=lambda e: e.arcCenter().toTuple()[axis])
        centers = [e.arcCenter().toTuple() for e in circles]
        radii = [e.radius() for e in circles]
        length = centers[1][axis] - centers[0][axis]
        area = math.pi * sum(radii) * math.hypot(length, radii[1] - radii[0])
        if length < 1e-5 or not math.isclose(face.Area(), area, rel_tol=1e-5):
            continue
        openings = [i for i, edge in enumerate(circles)
                    if ends.get(edge) == 'opening' and abs(centers[i][axis] - spans[axis][i]) < 1e-4]
        sections[number] = (kind, axis, circles, centers, radii, length, openings)
        for i, edge in enumerate(circles):
            by_edge.setdefault(edge, []).append((number, i))

    result, used = [], set()
    for number, section in enumerate(sections):
        if section is None or section[0] != 'CYLINDER':
            continue
        _, axis, edges, centers, radii, length, openings = section
        floor = [i for i, edge in enumerate(edges) if ends.get(edge) == 'floor']
        feature = {'axis': axis, 'diameterMm': round(2 * radii[0], 6), 'depthMm': round(length, 6)}
        if len(openings) == 2 or (len(openings) == 1 and len(floor) == 1):
            result.append({**feature, 'through': len(openings) == 2,
                           'openings': {(-1, 1)[i]: centers[i] for i in openings}})
            used.add(number)
            continue
        # 从小径端沿同轴台阶或锥面到口部。仅接受一端敞开且中间无其他分支的单级沉孔。
        if len(openings) + len(floor) != 1:
            continue
        inside = 1 - (openings or floor)[0]
        edge = edges[inside]
        join = shoulders.get(edge, edge)
        matches = [(j, k) for j, k in by_edge.get(join, []) if j != number]
        if len(matches) != 1:
            continue
        other, near = matches[0]
        kind, direction, _, points, sizes, height, mouths = sections[other]
        if direction != axis or near != 1 - inside or mouths != [inside]:
            continue
        if sizes[inside] <= radii[inside] + 1e-5:
            continue
        if edge in shoulders:
            if kind != 'CYLINDER':
                continue
            feature['recess'] = 'counterbore'
        else:
            if kind != 'CONE' or abs(sizes[near] - radii[inside]) > 1e-5:
                continue
            feature['recess'] = 'countersink'
            feature['includedAngleDeg'] = round(2 * math.degrees(math.atan2(sizes[inside] - sizes[near], height)), 5)
        result.append({**feature, 'through': bool(openings), 'depthMm': round(length + height, 6),
                       'mouthDiameterMm': round(sizes[inside] * 2, 6), 'recessDepthMm': round(height, 6),
                       'openings': {(-1, 1)[inside]: points[inside]}})
        used.update((number, other))
    return result, len(sections) - len(used)


def project_bores(bores, spec):
    direction, x_axis = spec['direction'], spec['xdir']
    y_axis = tuple(direction[(i+1) % 3] * x_axis[(i+2) % 3] -
                   direction[(i+2) % 3] * x_axis[(i+1) % 3] for i in range(3))
    candidates = []
    for number, bore in enumerate(bores):
        point = bore['openings'].get(direction[bore['axis']])
        if point is None:
            continue
        fields = {key: value for key, value in bore.items() if key not in ('axis', 'openings')}
        candidates.append({**fields, 'id': number, 'center': (dot(point, x_axis), dot(point, y_axis)),
                           'openingMm': point})
    return candidates
