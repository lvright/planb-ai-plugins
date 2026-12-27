"""
用制品与成型镶件实物的工作面投影、轴向圆柱面和断面生成结构复核图
"""
from collections import Counter
from functools import partial
import math

from OCP.Bnd import Bnd_Box
from OCP.BRepAdaptor import BRepAdaptor_Curve, BRepAdaptor_Surface
from OCP.BRepAlgoAPI import BRepAlgoAPI_Section
from OCP.BRepBndLib import BRepBndLib
from OCP.BRepBuilderAPI import BRepBuilderAPI_Transform
from OCP.BRepGProp import BRepGProp
from OCP.BRepTools import BRepTools_WireExplorer
from OCP.GCPnts import GCPnts_QuasiUniformDeflection
from OCP.GeomAbs import GeomAbs_Cylinder, GeomAbs_Plane
from OCP.GProp import GProp_GProps
from OCP.ShapeAnalysis import ShapeAnalysis_FreeBounds
from OCP.TopAbs import TopAbs_EDGE, TopAbs_FACE, TopAbs_REVERSED
from OCP.TopExp import TopExp_Explorer
from OCP.TopoDS import TopoDS
from OCP.TopTools import TopTools_HSequenceOfShape
from OCP.gp import gp_Ax1, gp_Dir, gp_Pln, gp_Pnt, gp_Trsf

from mold_projection import arc_extrema


SHEETS = (
    ("06-制品精密结构图", "product", -1),
    ("07-型芯精密结构图", "core", 1),
    ("08-型腔精密结构图", "cavity", -1),
)


def precision_builders(ctx, drawing):
    # 制品图先于两张镶件图出图，窗口与断面按同一腔位对照。
    reference = {}
    return [(name, partial(build_precision_sheet, ctx, drawing, name, kind, sign, reference))
            for name, kind, sign in SHEETS]


def bounds(shape):
    box = Bnd_Box()
    BRepBndLib.AddOptimal_s(shape, box, False, False)
    return box.Get()


def axial_features(shape):
    """
    同轴且同高度的圆柱拼接面须覆盖完整侧面积，避免把筋根圆角和中断圆弧当作孔
    """
    areas, levels = Counter(), Counter()
    count = 0
    explorer = TopExp_Explorer(shape, TopAbs_FACE)
    while explorer.More():
        face = TopoDS.Face_s(explorer.Current())
        explorer.Next()
        count += 1
        surface = BRepAdaptor_Surface(face)
        if surface.GetType() == GeomAbs_Plane:
            plane = surface.Plane()
            if abs(plane.Axis().Direction().Z()) > 1 - 1e-10:
                props = GProp_GProps()
                BRepGProp.SurfaceProperties_s(face, props)
                levels[round(plane.Location().Z(), 6)] += props.Mass()
            continue
        if surface.GetType() != GeomAbs_Cylinder:
            continue
        cylinder = surface.Cylinder()
        if abs(cylinder.Axis().Direction().Z()) < 1 - 1e-10:
            continue
        center = cylinder.Location()
        _, _, z0, _, _, z1 = bounds(face)
        inner = (face.Orientation() == TopAbs_REVERSED) == cylinder.Position().Direct()
        props = GProp_GProps()
        BRepGProp.SurfaceProperties_s(face, props)
        key = tuple(round(v, 6) for v in (center.X(), center.Y(), cylinder.Radius(), z0, z1))
        areas[(*key, inner)] += props.Mass()
    full = [(x, y, r, lo, hi, inner) for (x, y, r, lo, hi, inner), area in areas.items()
            if r > 0 and hi > lo and math.isclose(area, math.tau * r * (hi - lo), rel_tol=2e-5)]
    return count, sorted(full, key=lambda p: (-p[1], p[0], p[2], p[3])), levels


def clip_segment(a, b, rect):
    xmin, ymin, xmax, ymax = rect
    x, y = a
    dx, dy = b[0] - x, b[1] - y
    lower, upper = 0.0, 1.0
    for delta, distance in ((-dx, x - xmin), (dx, xmax - x), (-dy, y - ymin), (dy, ymax - y)):
        if delta < 0:
            lower = max(lower, distance / delta)
        elif delta > 0:
            upper = min(upper, distance / delta)
        elif distance < 0:
            return None
    if lower >= upper:
        return None
    return (x + lower * dx, y + lower * dy), (x + upper * dx, y + upper * dy)


def clip_arc(arc, rect):
    """
    用圆与窗口各边直线的交点分段，保留逆时针圆弧及跨零度的区间
    """
    cx, cy, radius, start, end = arc
    xmin, ymin, xmax, ymax = rect
    if cx + radius < xmin or cx - radius > xmax or cy + radius < ymin or cy - radius > ymax:
        return
    cuts = {start, end}
    for edge, origin, phase in ((xmin, cx, 0), (xmax, cx, 0), (ymin, cy, 90), (ymax, cy, 90)):
        if abs(edge - origin) >= radius:
            continue
        theta = math.degrees(math.acos((edge - origin) / radius))
        for angle in (phase - theta, phase + theta):
            value = start + (angle - start) % 360
            if start < value < end:
                cuts.add(value)
    ordered = sorted(cuts)
    for a, b in zip(ordered, ordered[1:]):
        angle = math.radians((a + b) / 2)
        x, y = cx + radius * math.cos(angle), cy + radius * math.sin(angle)
        if xmin <= x <= xmax and ymin <= y <= ymax and b - a > 1e-8:
            yield cx, cy, radius, a, b


def clipped_view(view, rect):
    lines, arcs, circles, polylines = [], [], [], []
    for a, b in view["lines"]:
        segment = clip_segment(a, b, rect)
        if segment:
            lines.append(segment)
    for points in view["polylines"]:
        chunk = []
        for a, b in zip(points, points[1:]):
            segment = clip_segment(a, b, rect)
            if segment:
                if not chunk or math.dist(chunk[-1], segment[0]) > 1e-7:
                    chunk = [segment[0]]
                    polylines.append(chunk)
                chunk.append(segment[1])
            else:
                chunk = []
    for arc in view["arcs"]:
        arcs.extend(clip_arc(arc, rect))
    for circle in view["circles"]:
        for arc in clip_arc((*circle, 0, 360), rect):
            if arc[-1] - arc[-2] == 360:
                circles.append(circle)
            else:
                arcs.append(arc)
    return dict(lines=lines, arcs=arcs, circles=circles, polylines=polylines)


def scale_for(limit):
    ratio = max(s * 10 ** k for s in (1, 1.25, 2, 2.5, 4, 5, 8)
                for k in range(-5, 5) if s * 10 ** k <= limit)
    return ratio, f"{ratio:g}:1" if ratio >= 1 else f"1:{1 / ratio:.6g}"


def curve_anchors(view):
    for points in (*view["polylines"], *view["lines"]):
        yield points[0]
        yield points[-1]
    for arc in view["arcs"]:
        yield from arc_extrema(arc)
    for x, y, r in view["circles"]:
        yield x + r, y
        yield x - r, y
        yield x, y - r
        yield x, y + r


def detail_windows(view, box, features, sign):
    """
    以可见边端点密度选取两个独立区域，优先覆盖圆柱结构，长条件不会反复放大同一端
    """
    x0, y0, x1, y1 = box
    width, height = x1 - x0, y1 - y0
    scale, label = scale_for(240 / (0.31 * max(width, height)))
    w, h = 240 / scale, 176 / scale
    anchors = list(curve_anchors(view))
    axes = [(sign * x, y) for x, y, *_ in features]
    # 固定候选网格控制大型件的运算量，计算时使用模型坐标，裁边前不舍入。
    cells = []
    for i in range(9):
        for j in range(9):
            cx = (x0 + x1) / 2 + (i - 4) / 8 * max(0, width - w * 0.84)
            cy = (y0 + y1) / 2 + (j - 4) / 8 * max(0, height - h * 0.84)
            score = sum(abs(x - cx) < w / 2 and abs(y - cy) < h / 2 for x, y in anchors)
            score += 6 * sum(abs(x - cx) < w * 0.4 and abs(y - cy) < h * 0.4 for x, y in axes)
            cells.append((score, cx, cy))
    selected = []
    for score, cx, cy in sorted(cells, reverse=True):
        if any(abs(cx - x) < w and abs(cy - y) < h for x, y in selected):
            continue
        rect = (cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2)
        curves = clipped_view(view, rect)
        if not any(curves.values()):
            continue
        selected.append((cx, cy))
        yield rect, curves, scale, label
        if len(selected) == 2:
            break


def place_view(drawing, sheet, view, rect, left, bottom, scale):
    mapper = drawing.make_mapper(rect[:2], rect[2:], left, bottom, scale)
    counts = drawing.draw_hlr(sheet, {"visible": view}, mapper, include_hidden=False)
    if not counts["visible"]:
        raise drawing.DrawingsError("精密结构图未获得有效轮廓")
    sheet.stats["visibleEdges"] += counts["visible"]
    sheet.stats["views"] += 1
    return mapper


def section_hatch(sheet, drawing, section, mapper):
    # 曲线始终使用解析投影，填充独立按闭环裁切。断环不能按首尾连接自动补钢。
    edges, wires = TopTools_HSequenceOfShape(), TopTools_HSequenceOfShape()
    explorer = TopExp_Explorer(section, TopAbs_EDGE)
    while explorer.More():
        edges.Append(explorer.Current())
        explorer.Next()
    ShapeAnalysis_FreeBounds.ConnectEdgesToWires_s(edges, 1e-5, False, wires)
    loops = []
    for index in range(1, wires.Length() + 1):
        wire = TopoDS.Wire_s(wires.Value(index))
        if not wire.Closed():
            return
        points = []
        explorer = BRepTools_WireExplorer(wire)
        while explorer.More():
            edge = explorer.Current()
            curve = GCPnts_QuasiUniformDeflection(BRepAdaptor_Curve(edge), 0.002)
            if not curve.IsDone():
                return
            samples = [curve.Value(i) for i in range(1, curve.NbPoints() + 1)]
            if edge.Orientation() == TopAbs_REVERSED:
                samples.reverse()
            points.extend(drawing.map_point(mapper, p.X(), p.Y()) for p in samples)
            explorer.Next()
        loops.append(points)
    if loops:
        sheet.hatch(loops, spacing=2.8)


def section_view(shape, station, drawing, longitudinal):
    plane = (gp_Pln(gp_Pnt(station, 0, 0), gp_Dir(1, 0, 0)) if longitudinal
             else gp_Pln(gp_Pnt(0, station, 0), gp_Dir(0, 1, 0)))
    cut = BRepAlgoAPI_Section(shape, plane)
    if not cut.IsDone():
        return None
    rotate = gp_Trsf()
    rotate.SetRotation(gp_Ax1(gp_Pnt(0, 0, 0), gp_Dir(1, 0, 0)), -math.pi / 2)
    if longitudinal:
        align_y = gp_Trsf()
        align_y.SetRotation(gp_Ax1(gp_Pnt(0, 0, 0), gp_Dir(0, 0, 1)), -math.pi / 2)
        rotate.Multiply(align_y)
    section = BRepBuilderAPI_Transform(cut.Shape(), rotate).Shape()
    view = drawing.compound_curves(section, 0.002)
    if not view["edges"]:
        return None
    x0, y0, _, x1, y1, _ = bounds(section)
    if x1 - x0 <= 1e-6 or y1 - y0 <= 1e-6:
        return None
    return view, (x0, y0, x1, y1), section


def draw_section(drawing, sheet, shape, mapper, candidates, sign, longitudinal=False):
    for station in dict.fromkeys(candidates):
        result = section_view(shape, station, drawing, longitudinal)
        if result:
            break
    else:
        raise drawing.DrawingsError("制品或镶件的断面不可用")
    section, rect, solid_section = result
    width, height = rect[2] - rect[0], rect[3] - rect[1]
    if longitudinal:
        cx, cy, w, h, label_y, ref, abscissa = 447, 51, 252, 38, 78, "D—D", "Y"
    else:
        cx, cy, w, h, label_y, ref, abscissa = 165, 87, 215, 78, 143, "C—C", "X"
    scale, label = scale_for(min(w / width, h / height))
    left, bottom = cx - width * scale / 2, cy - height * scale / 2
    local = place_view(drawing, sheet, section, rect, left, bottom, scale)
    section_hatch(sheet, drawing, solid_section, local)
    right = left + width * scale
    sheet.dim_h(left, right, bottom - 10, bottom, width, size=2.8)
    sheet.dim_v(bottom, bottom + height * scale, right + 12, right, height, size=2.8)
    axis = "X" if longitudinal else "Y"
    sheet.text("TEXT", cx, label_y, f"{ref}  断面  /  {axis} = {station:.3f} mm     {abscissa} 向右，Z 向上     {label}",
               3.1, anchor="middle", bold=True)
    if longitudinal:
        x = drawing.map_point(mapper, sign * station, 0)[0]
        for y, direction in ((mapper["y"], -1), (mapper["y"] + mapper["heightMm"], 1)):
            sheet.line("CENTER", x, y, x, y + direction * 4)
            sheet.text("TEXT", x, y + direction * 6.5, "D", 2.8, anchor="middle", bold=True)
        return station
    y = drawing.map_point(mapper, 0, station)[1]
    for x, direction in ((mapper["x"], -1), (mapper["x"] + mapper["widthMm"], 1)):
        sheet.line("CENTER", x, y, x + direction * 7, y)
        sheet.text("TEXT", x + direction * 9, y, "C", 2.8, anchor="middle", bold=True)
    return station


def draw_detail(drawing, sheet, mapper, window, sign, index, features, section_y):
    rect, curves, scale, scale_label = window
    x0, y0, x1, y1 = rect
    left, bottom, name = 327, (356, 105)[index], "AB"[index]
    center_x, center_y = sign * (x0 + x1) / 2, (y0 + y1) / 2
    sheet.detail_frame(left, bottom, 240, 176,
                       f"局部 {name}    中心 X {center_x:.3f}    Y {center_y:.3f}", scale_label)
    detail = place_view(drawing, sheet, curves, rect, left, bottom, scale)
    x, y = drawing.map_point(mapper, x0, y0)
    sheet.rect("CENTER", x, y, (x1 - x0) * mapper["s"], (y1 - y0) * mapper["s"])
    leader_x = min(mapper["x"], x) - 6
    leader_y = y + (y1 - y0) * mapper["s"]
    if abs(leader_y - section_y) < 6:
        leader_y = y
    sheet.line("CENTER", leader_x, leader_y, x, leader_y)
    sheet.text("TEXT", leader_x - 3, leader_y, name, 3.5, anchor="middle", bold=True)
    # 仅标注投影中确实可见、且在窗口内完整出现的圆柱口部。
    visible = {(round(x, 4), round(y, 4), round(r, 4)) for x, y, r in curves["circles"]}
    sweep = Counter()
    for x, y, r, a, b in curves["arcs"]:
        sweep[round(x, 4), round(y, 4), round(r, 4)] += b - a
    visible.update(key for key, angle in sweep.items() if abs(angle - 360) < 1e-4)
    candidates = []
    for x, y, r, *_ in features:
        x *= sign
        if (round(x, 4), round(y, 4), round(r, 4)) in visible and r * scale > 2:
            candidates.append((x, y, r))
    if candidates:
        x, y, r = min(candidates, key=lambda p: (min(p[1] - y0, y1 - p[1]) - p[2], -p[2]))
        xx, yy = drawing.map_point(detail, x, y)
        sheet.center_cross(xx, yy, min(9, r * scale))
        base = bottom - 11 if y - y0 < y1 - y else bottom + 188
        sheet.dim_h(xx - r * scale, xx + r * scale, base, yy, r * 2,
                    text=f"Φ{r * 2:.3f}", size=2.8)


def draw_schedule(sheet, features, levels, face_count, shape_box, kind, sign, factor):
    x0, y0, z0, x1, y1, z1 = shape_box
    columns = [{"title": title, "width": width, "align": "middle"} for title, width in
               (("序号", 15), ("圆柱面", 23), ("轴心 X", 33), ("轴心 Y", 33), ("直径", 29),
                ("起点 Z", 34), ("终点 Z", 34))]
    rows = [[str(i), "内圆" if inner else "外圆", *(f"{v:.3f}" for v in (x, y, r * 2, lo, hi))]
            for i, (x, y, r, lo, hi, inner) in enumerate(features[:43], 1)]
    used = 0
    if rows:
        label = f"轴向整圆柱面    装配坐标 / mm    列出 {len(rows)} / {len(features)} 段"
        used = sheet.hole_table(610, 537, label, columns, rows, row_height=7.4,
                                header_height=8, font_size=2.65, plate_id=kind)
    if levels and len(rows) <= 10:
        if used:
            used += 8
        label = f"平行于分型面的台阶    按净面积合计取前 {min(16, len(levels))} 层    共 {len(levels)} 层"
        columns = [{"title": title, "width": width, "align": "middle"} for title, width in
                   (("装配 Z", 45), ("距最低面", 45), ("距最高面", 45), ("净面积合计 / mm²", 66))]
        rows = [[f"{z:.3f}", f"{z - z0:.3f}", f"{z1 - z:.3f}", f"{area:.3f}"]
                for z, area in sorted(levels.most_common(16), reverse=True)]
        used += sheet.draw_table(610, 537 - used, columns, rows, heading=label, row_height=7.4,
                                 header_height=8, font_size=2.65)
    if not used:
        used = 18
        sheet.text("TEXT", 610, 530, "未检出连续整周的轴向圆柱面，异形结构见工作面与断面。", 2.8)
    notes = [
        f"实体共 {face_count} 个面，外廓 X × Y × Z 为 {x1 - x0:.3f} × {y1 - y0:.3f} × {z1 - z0:.3f} mm。",
        f"以模具中心及分型面为基准，Z 范围 {z0:.3f} 至 {z1:.3f} mm。",
        ("从动模侧观察，图面向右为 −X。" if sign < 0 else "从定模侧观察，图面向右为 +X。")
        + " 图面向上为 +Y，表内坐标不随视向翻转。",
        "制品采用装配中的成型尺寸" + (f"，设计收缩补偿倍率 {factor:g}。" if factor else "。")
        if kind == "product" else "以装配内的成型镶件为准，侧面刻字位置见总装图。",
        "内圆与外圆按实体侧区分，起止值为直壁段端点。表内不含局部圆弧和侧向孔。"
        if features else "未检出连续整周的轴向圆柱面。标高只统计平行于分型面的平面，斜面和圆角另行核对。",
        "断面宽、高为剖切位置实测值。筋、卡扣、倒扣与滑块分界需结合实体检查。",
        "图面尺寸用于结构复核，放电间隙、配合公差和加工余量另行审签。",
    ]
    sheet.draw_notes_box(610, 184, 201, 93, "尺寸基准与复核范围", notes, base_size=2.75)
    return 537 - used


def draw_isometric(drawing, sheet, shape, sign, top):
    available = min(170, top - 214)
    if available < 58:
        return
    projection = drawing.hlr_of([shape], "iso" if sign > 0 else "iso-bottom",
                                deflection=0.005, with_hidden=False)
    view = projection["visible"]
    points = list(curve_anchors(view))
    for polyline in view["polylines"]:
        points.extend(polyline)
    xs, ys = zip(*points)
    w, h = max(xs) - min(xs), max(ys) - min(ys)
    scale, label = scale_for(min(194 / w, available / h))
    center = (top + 194) / 2
    place_view(drawing, sheet, view, (min(xs), min(ys), max(xs), max(ys)),
               710 - w * scale / 2, center - h * scale / 2, scale)
    sheet.stats["hlrMs"] += projection["ms"]
    sheet.text("TEXT", 710, center - h * scale / 2 - 8, f"工作面轴测    /    {label}",
               3.1, anchor="middle", bold=True)


def build_precision_sheet(ctx, drawing, name, kind, sign, reference):
    # 不调用带毛坯替代或重新定位的接口，图纸和零件必须共享同一装配坐标。
    part = ctx.find_product_part() if kind == "product" else ctx.find_part(["insert-" + kind, kind + "-insert"])
    shape = ctx.load_solid(part["path"]) if part else None
    if shape is None:
        raise drawing.DrawingsError("精密结构图需要可读取的逐件实体")
    ctx.parts_used.append(part["id"])
    face_count, features, levels = axial_features(shape)
    shape_box = bounds(shape)
    x0, y0, _, x1, y1, _ = shape_box
    box = (x0, y0, x1, y1) if sign > 0 else (-x1, y0, -x0, y1)
    width, height = x1 - x0, y1 - y0
    scale, label = scale_for(min(218 / width, 348 / height))
    number, title = name.split("-", 1)
    sheet = drawing.Sheet(name, title, "A1", f"MD-{ctx.drawing_prefix}-{number}",
                          int(number), ctx.sheet_total, label)
    material = ctx.design.get("product", {}).get("materialName") if kind == "product" else ctx.insert_material_label(kind)
    drawing.draw_furniture(ctx, sheet, title, material=material)
    direction = "从 +Z 观察" if sign > 0 else "从 −Z 观察"
    sheet.text("TEXT", 44, 562, title, 6, bold=True)
    sheet.text("TEXT", 327, 562, f"工作面局部放大    /    {direction}", 3.8, bold=True)
    sheet.text("TEXT", 610, 562, "iUniva模具设计", 4.2, bold=True)
    sheet.line("BOM", 44, 554, 811, 554)
    sheet.text("TEXT", 165, 540, f"工作面    /    {direction}    {label}", 3.4, anchor="middle", bold=True)
    projection = drawing.hlr_of([shape], "top" if sign > 0 else "bottom", deflection=0.002, with_hidden=False)
    sheet.stats["hlrMs"] += projection["ms"]
    view = projection["visible"]
    left, bottom = 165 - width * scale / 2, 340 - height * scale / 2
    mapper = place_view(drawing, sheet, view, box, left, bottom, scale)
    sheet.dim_h(left, left + width * scale, bottom + height * scale + 13, bottom + height * scale, width, size=3.2)
    sheet.dim_v(bottom, bottom + height * scale, left - 16, left, height, size=3.2)
    windows = []
    if kind != "product":
        for rect, ratio, label in reference.get("windows", []):
            if sign > 0:
                rect = (-rect[2], rect[1], -rect[0], rect[3])
            curves = clipped_view(view, rect)
            if any(curves.values()):
                windows.append((rect, curves, ratio, label))
    if len(windows) < 2:
        windows = sorted(detail_windows(view, box, features, sign), key=lambda item: (-item[0][1], item[0][0]))
    axes = Counter(y for _, y, *_ in features)
    candidates = [y for y, _ in axes.most_common(2)] + [(y0 + y1) / 2]
    candidates.extend((w[0][1] + w[0][3]) / 2 for w in windows)
    if "y" in reference:
        candidates.insert(0, reference["y"])
    station_y = draw_section(drawing, sheet, shape, mapper, candidates, sign)
    candidates = [(x0 + x1) / 2] + [x for x, _ in Counter(p[0] for p in features).most_common(2)]
    candidates.extend(sign * (w[0][0] + w[0][2]) / 2 for w in windows)
    if "x" in reference:
        candidates.insert(0, reference["x"])
    station_x = draw_section(drawing, sheet, shape, mapper, candidates, sign, longitudinal=True)
    if kind == "product":
        reference.update(x=station_x, y=station_y, windows=[(r, s, l) for r, _, s, l in windows])
    section_y = drawing.map_point(mapper, 0, station_y)[1]
    for index, window in enumerate(windows):
        draw_detail(drawing, sheet, mapper, window, sign, index, features, section_y)
    top = draw_schedule(sheet, features, levels, face_count, shape_box, kind, sign,
                        ctx.design.get("cavity", {}).get("scaleFactor"))
    draw_isometric(drawing, sheet, shape, sign, top)
    sheet.pin_detail_dimensions(0)
    return sheet
