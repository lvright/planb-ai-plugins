"""
生成「还原精度」夹具：真值 STEP + 由真值投影得到的三视图 DXF + 期望指标

与 make-drawing-fixtures.py 的区别：
1) 每个用例都有真值实体（CadQuery 建模 → STEP），可以算 3D 面距离、体积、孔位；
2) 图纸不是手画的，而是真值的 HLR 投影（圆弧保留为 ARC/CIRCLE 实体，不退化成折线），
   因此「图纸是完美的」——模型与图纸的任何偏差都是还原误差；
3) 用例带余量：圆角、沉孔、台阶、回转体，覆盖当前重建核心的表示上限。

命令行：
python3 make-fidelity-fixtures.py --outdir <dir> [--case all|plate|counterbore|stepped|flange]

产物：<outdir>/<case>/truth.step、<case>.dxf、expected.json，并打印一行 JSON 汇总
"""
import argparse
import json
import math
import os
import sys

import cadquery as cq

CORE_DIR = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)),
                                         '..', '..', '..', 'host', 'drawing', 'recon_core'))
sys.path.insert(0, CORE_DIR)
import core_utils as U  # noqa: E402

MARKER = 'FIDELITY_FIXTURE_RESULT '
VIEW_GAP = 35.0
FRAME_MARGIN = 18.0


def require_ezdxf():
    try:
        import ezdxf
    except Exception as error:  # noqa: BLE001
        raise SystemExit('夹具需要 ezdxf：' + str(error))
    return ezdxf


def to_drawing_frame(shape, depth):
    """
    规范建模坐标系（主面在 XY、厚度沿 Z）-> 图纸坐标系（厚度沿 Y）

    重建核心按 front=(X,Z)、top=(X,Y)、right=(Y,Z) 出图，主视图必须落在 XZ 面上
    """
    rotated = shape.rotate((0, 0, 0), (1, 0, 0), 90)
    return rotated.translate((0, depth, 0))


def build_plate():
    """
    100×60 板，四角 R8 圆角 + 4×Ø6 + Ø20，厚度 10
    """
    body = (cq.Workplane('XY').box(100, 60, 10, centered=(False, False, False))
            .edges('|Z').fillet(8.0)
            .faces('>Z').workplane(origin=(50, 30, 10))
            .pushPoints([(-30, -15), (30, -15), (-30, 15), (30, 15)]).hole(6.0)
            .faces('>Z').workplane(origin=(50, 30, 10)).hole(20.0))
    return to_drawing_frame(body, 10.0), {
        'bboxMm': [100.0, 10.0, 60.0],
        'holeCount': 5,
        'holeDiameters': [6.0, 6.0, 6.0, 6.0, 20.0],
        'features': ['corner_fillet_r8', 'through_holes'],
        'views': ['front', 'top', 'right'],
    }


def build_counterbore():
    """
    60×40 板，Ø10 通孔 + Ø16 沉孔深 6（隐藏深度：图纸只给两个同心圆）
    """
    body = (cq.Workplane('XY').box(60, 40, 12, centered=(False, False, False))
            .faces('>Z').workplane(origin=(30, 20, 12)).cboreHole(10.0, 16.0, 6.0))
    return to_drawing_frame(body, 12.0), {
        'bboxMm': [60.0, 12.0, 40.0],
        'holeCount': 2,
        'holeDiameters': [10.0, 16.0],
        'features': ['counterbore_depth_hidden'],
        'expectedDepthSource': 'hidden-line',
        'expectedDepthMm': 6.0,
        'views': ['front', 'top', 'right'],
        'hiddenLines': True,
    }


def build_stepped():
    """
    80×30 深、40 高的台阶块：右上 30×20 半截去掉，主视图呈 L 形

    规范坐标里 Y 是高度、Z 是深度（to_drawing_frame 会把两者对调），
    台阶必须沿高度方向切，否则切出来的是厚度方向的一半，不是台阶
    """
    body = (cq.Workplane('XY').box(80, 40, 30, centered=(False, False, False))
            .cut(cq.Workplane('XY').box(30, 20, 30, centered=(False, False, False))
                 .translate((50, 20, 0)))
            .faces('>Z').workplane(origin=(20, 10, 30)).hole(12.0))
    return to_drawing_frame(body, 30.0), {
        'bboxMm': [80.0, 30.0, 40.0],
        'holeCount': 1,
        'holeDiameters': [12.0],
        'features': ['step', 'through_hole'],
        'views': ['front', 'top', 'right'],
    }


def build_flange():
    """
    回转法兰：Ø80×12，中心 Ø40 通孔，Ø64 分布圆上 6×Ø8
    """
    body = (cq.Workplane('XY').circle(40.0).extrude(12.0)
            .faces('>Z').workplane(origin=(0, 0, 12)).hole(40.0)
            .faces('>Z').workplane(origin=(0, 0, 12))
            .polarArray(32.0, 0.0, 360.0, 6).hole(8.0))
    return to_drawing_frame(body, 12.0), {
        'bboxMm': [80.0, 12.0, 80.0],
        'holeCount': 7,
        'holeDiameters': [8.0, 8.0, 8.0, 8.0, 8.0, 8.0, 40.0],
        'features': ['revolve', 'bolt_circle'],
        'views': ['front', 'right'],
    }


def build_noisy():
    """
    80×8×50 板 + 4×Ø6 + Ø12，但圆按 1.05 倍画（模拟栅格/PDF 提取噪声），标注仍是精确值

    用来验证「标注值作为硬约束」：几何噪声必须被标注拉回真值
    """
    body = (cq.Workplane('XY').box(80, 50, 8, centered=(False, False, False))
            .faces('>Z').workplane(origin=(40, 25, 8))
            .pushPoints([(-25, -10), (25, -10), (-25, 10), (25, 10)]).hole(6.0)
            .faces('>Z').workplane(origin=(40, 25, 8)).hole(12.0))
    return to_drawing_frame(body, 8.0), {
        'bboxMm': [80.0, 8.0, 50.0],
        'holeCount': 5,
        'holeDiameters': [6.0, 6.0, 6.0, 6.0, 12.0],
        'features': ['annotated_diameter_constraint', 'noisy_circles'],
        'views': ['front', 'top', 'right'],
        'circleScale': 1.05,
    }


def build_bracket():
    """
    3 mm 折弯件（L 形）：60×40 底板 + 40 高立板，外弯 R7 / 内弯 R4

    外形由两段同心圆弧组成，考察「折弯圆弧是否是真正的圆弧」而不是折线
    """
    profile = (cq.Workplane('XY')
               .moveTo(60, 0).lineTo(7, 0)
               .radiusArc((0, 7), 7)
               .lineTo(0, 40).lineTo(3, 40).lineTo(3, 7)
               .radiusArc((7, 3), -4)
               .lineTo(60, 3).close())
    body = profile.extrude(40)
    return to_drawing_frame(body, 40.0), {
        'bboxMm': [60.0, 40.0, 40.0],
        'holeCount': 0,
        'holeDiameters': [],
        'features': ['sheet_metal_bend', 'concentric_arcs'],
        'views': ['front', 'top', 'right'],
    }


def build_counterbore_nohidden():
    """
    与 counterbore 同一个零件，但图纸不带虚线：深度无从得知

    用来锁住「没有信息就必须人工确认」的诚实性；不能因为另一个用例能反解深度，
    就让这个用例悄悄给出一个猜出来的模型
    """
    body = (cq.Workplane('XY').box(60, 40, 12, centered=(False, False, False))
            .faces('>Z').workplane(origin=(30, 20, 12)).cboreHole(10.0, 16.0, 6.0))
    return to_drawing_frame(body, 12.0), {
        'bboxMm': [60.0, 12.0, 40.0],
        'holeCount': 2,
        'holeDiameters': [10.0, 16.0],
        'features': ['counterbore_without_depth_info'],
        'expectedDepthSource': 'unverified',
        'views': ['front', 'top', 'right'],
        'expectNeedsReview': True,
    }


def build_counterbore_note():
    depth = 3.75
    body = (cq.Workplane('XY').box(60, 40, 12, centered=(False, False, False))
            .faces('>Z').workplane(origin=(30, 20, 12)).cboreHole(10.0, 16.0, depth))
    return to_drawing_frame(body, 12.0), {
        'bboxMm': [60.0, 12.0, 40.0],
        'holeCount': 2,
        'holeDiameters': [10.0, 16.0],
        'features': ['counterbore_depth_note'],
        'expectedDepthMm': depth,
        'expectedDepthSource': 'annotation',
        'views': ['front', 'top', 'right'],
    }


def build_ellipse():
    """
    椭圆板 80×50×8 + 2×Ø8：主视图是椭圆，非圆曲线不能靠 ARC/CIRCLE 简化

    CadQuery 的自由样条轮廓会自交变成无效实体，椭圆是稳定可用的非圆曲线试验件
    """
    body = (cq.Workplane('XY').ellipse(40.0, 25.0).extrude(8.0)
            .faces('>Z').workplane(origin=(0, 0, 8)).pushPoints([(-20, 0), (20, 0)]).hole(8.0))
    return to_drawing_frame(body, 8.0), {
        'bboxMm': [80.0, 8.0, 50.0],
        'holeCount': 2,
        'holeDiameters': [8.0, 8.0],
        'features': ['ellipse_outline', 'through_holes'],
        'views': ['front', 'top', 'right'],
    }


def build_spline():
    """
    样条轮廓板（凸透镜状，半径带 3 次谐波扰动）+ 2×Ø8

    自由样条轮廓以前会自交成无效实体；用闭合点环 + spline 拟合可得到有效实体，
    用来覆盖「轮廓不是直线/圆/椭圆」的还原链路
    """
    points = []
    for angle in range(0, 360, 30):
        wobble = 1.0 + 0.08 * math.sin(math.radians(3 * angle))
        points.append((30.0 * math.cos(math.radians(angle)) * wobble,
                       25.0 * math.sin(math.radians(angle)) * wobble))
    body = (cq.Workplane('XY').moveTo(*points[0]).spline(points[1:] + [points[0]]).close()
            .extrude(8.0)
            .faces('>Z').workplane(origin=(0, 0, 8)).pushPoints([(-15.0, 0.0), (15.0, 0.0)]).hole(8.0))
    shape = to_drawing_frame(body, 8.0)
    box = shape.val().BoundingBox()
    return shape, {
        'bboxFromActual': True,
        'bboxMm': [round(box.xlen, 3), round(box.ylen, 3), round(box.zlen, 3)],
        'holeCount': 2,
        'holeDiameters': [8.0, 8.0],
        'features': ['spline_outline', 'through_holes'],
        'views': ['front', 'top', 'right'],
    }


CASES = {
    'plate': build_plate,
    'counterbore': build_counterbore,
    'stepped': build_stepped,
    'flange': build_flange,
    'noisy': build_noisy,
    'bracket': build_bracket,
    'counterbore-nohidden': build_counterbore_nohidden,
    'counterbore-note': build_counterbore_note,
    'ellipse': build_ellipse,
    'spline': build_spline,
}


def hlr_edges(shape, role, hidden=False):
    """
    取 HLR 边（TopoDS_Edge 列表），hidden=True 取被遮挡的虚线
    """
    from OCP.HLRAlgo import HLRAlgo_Projector
    from OCP.HLRBRep import HLRBRep_Algo, HLRBRep_HLRToShape
    from OCP.TopAbs import TopAbs_EDGE
    from OCP.TopExp import TopExp_Explorer
    from OCP.TopoDS import TopoDS
    from OCP.gp import gp_Ax2, gp_Dir, gp_Pnt
    spec = U.VIEW_SPECS[role]
    algo = HLRBRep_Algo()
    algo.Add(shape.wrapped if hasattr(shape, 'wrapped') else shape)
    algo.Projector(HLRAlgo_Projector(
        gp_Ax2(gp_Pnt(0, 0, 0), gp_Dir(*spec['direction']), gp_Dir(*spec['xdir']))))
    algo.Update()
    algo.Hide()
    hlr = HLRBRep_HLRToShape(algo)
    edges = []
    parts = ((hlr.HCompound(), hlr.OutLineHCompound())
             if hidden else (hlr.VCompound(), hlr.OutLineVCompound(), hlr.Rg1LineVCompound()))
    for part in parts:
        if part is None or part.IsNull():
            continue
        explorer = TopExp_Explorer(part, TopAbs_EDGE)
        while explorer.More():
            edges.append(TopoDS.Edge_s(explorer.Current()))
            explorer.Next()
    return edges


def edge_primitives(edge):
    """
    单个边 -> 图元：整数/整圆弧出 CIRCLE/ARC，其余按折线出 LINE
    """
    from OCP.BRepAdaptor import BRepAdaptor_Curve
    from OCP.GeomAbs import GeomAbs_Circle, GeomAbs_Line
    curve = BRepAdaptor_Curve(edge)
    first, last = curve.FirstParameter(), curve.LastParameter()
    if not (math.isfinite(first) and math.isfinite(last)) or abs(last - first) < 1e-9:
        return []
    if curve.GetType() == GeomAbs_Line:
        a = curve.Value(first)
        b = curve.Value(last)
        return [('line', (a.X(), a.Y()), (b.X(), b.Y()))]
    if curve.GetType() == GeomAbs_Circle:
        circle = curve.Circle()
        center = circle.Location()
        radius = float(circle.Radius())
        samples = [curve.Value(first), curve.Value((first + last) * 0.5), curve.Value(last)]
        angles = [math.atan2(point.Y() - center.Y(), point.X() - center.X()) for point in samples]
        sweep = (angles[2] - angles[0]) % (2 * math.pi)
        if (last - first) >= 2 * math.pi - 1e-6:
            return [('circle', (center.X(), center.Y()), radius)]
        forward = ((angles[1] - angles[0]) % (2 * math.pi)) <= sweep + 1e-9
        if forward:
            return [('arc', (center.X(), center.Y()), radius,
                     math.degrees(angles[0]) % 360.0,
                     math.degrees(angles[0] + sweep) % 360.0)]
        return [('arc', (center.X(), center.Y()), radius,
                 math.degrees(angles[2]) % 360.0, math.degrees(angles[0]) % 360.0)]
    if curve.GetType() == 2:  # GeomAbs_Ellipse
        ellipse = curve.Ellipse()
        center = ellipse.Location()
        x_axis = ellipse.XAxis().Direction()
        major = float(ellipse.MajorRadius())
        ratio = float(ellipse.MinorRadius()) / major if major > 1e-9 else 1.0
        return [('ellipse', (center.X(), center.Y()),
                 (x_axis.X() * major, x_axis.Y() * major), ratio)]
    # 非直线/圆的曲线（椭圆、B 样条）按弦高收敛取点：固定 32 段在 200 mm 轮廓上
    # （尚未输出 DXF ELLIPSE 实体：图元包围盒/布局还只认 line/circle/arc，加实体类型要先扩这三处）
    # 弦高可达 1 mm 以上，图纸本身就失真，后面再准也没有意义
    coarse = [curve.Value(first + (last - first) * index / 32.0) for index in range(33)]
    length = sum(math.hypot(coarse[index + 1].X() - coarse[index].X(),
                            coarse[index + 1].Y() - coarse[index].Y())
                 for index in range(32))
    count = max(16, min(256, int(length / 0.5) + 1))
    points = []
    for index in range(count):
        value = curve.Value(first + (last - first) * index / float(count - 1))
        points.append((value.X(), value.Y()))
    deduped = [points[0]]
    for point in points[1:]:
        if math.hypot(point[0] - deduped[-1][0], point[1] - deduped[-1][1]) > 1e-6:
            deduped.append(point)
    return [('line', deduped[index], deduped[index + 1])
            for index in range(len(deduped) - 1)]


def view_primitives(shape, role, hidden=False):
    """
    视图 -> (图元列表, 包围盒)
    """
    primitives = []
    xs = []
    ys = []
    for edge in hlr_edges(shape, role, hidden=hidden):
        for primitive in edge_primitives(edge):
            primitives.append(primitive)
            box = primitive_bounds(primitive)
            xs.extend([box[0], box[2]])
            ys.extend([box[1], box[3]])
    if not xs:
        raise SystemExit('视图没有图元：' + role)
    return primitives, [min(xs), min(ys), max(xs), max(ys)]


def translate_primitive(primitive, dx, dy):
    if primitive[0] == 'line':
        return ('line', (primitive[1][0] + dx, primitive[1][1] + dy),
                (primitive[2][0] + dx, primitive[2][1] + dy))
    if primitive[0] == 'circle':
        return ('circle', (primitive[1][0] + dx, primitive[1][1] + dy), primitive[2])
    if primitive[0] == 'ellipse':
        return ('ellipse', (primitive[1][0] + dx, primitive[1][1] + dy), primitive[2], primitive[3])
    if primitive[0] == 'spline':
        return ('spline', [(point[0] + dx, point[1] + dy) for point in primitive[1]])
    return ('arc', (primitive[1][0] + dx, primitive[1][1] + dy), primitive[2],
            primitive[3], primitive[4])


def layout_views(shape, roles, hidden=False):
    """
    标准三视图布局：主视左下，俯视放上方，侧视放右侧

    hidden=True 时输出虚线图元，但布局位置仍按可见轮廓计算，保证两类线重合
    """
    views = {}
    for role in roles:
        primitives, bounds = view_primitives(shape, role, hidden=hidden)
        if hidden:
            _visible, bounds = view_primitives(shape, role)
        views[role] = {'primitives': primitives, 'bounds': bounds}
    origin_x = FRAME_MARGIN + 20.0
    origin_y = FRAME_MARGIN + 30.0
    placements = {}
    front_bounds = views['front']['bounds']
    placements['front'] = (origin_x - front_bounds[0], origin_y - front_bounds[1])
    if 'top' in views:
        top_bounds = views['top']['bounds']
        placements['top'] = (origin_x - top_bounds[0],
                             origin_y + (front_bounds[3] - front_bounds[1]) + VIEW_GAP - top_bounds[1])
    if 'right' in views:
        right_bounds = views['right']['bounds']
        placements['right'] = (origin_x + (front_bounds[2] - front_bounds[0]) + VIEW_GAP - right_bounds[0],
                               origin_y - right_bounds[1])
    placed = {}
    for role, (dx, dy) in placements.items():
        key = role + ('__hidden' if hidden else '')
        placed[key] = [translate_primitive(primitive, dx, dy)
                       for primitive in views[role]['primitives']]
    return placed


def write_dxf(path, placed, meta):
    """
    写 DXF：图元按类型出实体，另加图框、标题栏与尺寸文字
    """
    ezdxf = require_ezdxf()
    doc = ezdxf.new('R2010')
    doc.header['$INSUNITS'] = 4
    doc.header['$MEASUREMENT'] = 1
    msp = doc.modelspace()
    circle_scale = float(meta.get('circleScale') or 1.0)
    for role, primitives in placed.items():
        hidden = role.endswith('__hidden')
        layer = 'HIDDEN' if hidden else None
        linetype = 'DASHED' if hidden else None
        for primitive in primitives:
            kind = primitive[0]
            attribs = {'layer': layer or ('OUTLINE' if kind == 'line' else 'HOLE')}
            if linetype:
                attribs['linetype'] = linetype
            if kind == 'line':
                msp.add_line(primitive[1], primitive[2], dxfattribs=attribs)
            elif kind == 'circle':
                # 噪声夹具按比例放大圆，模拟栅格/PDF 提取误差；标注文字保持精确值
                msp.add_circle(primitive[1], primitive[2] * circle_scale, dxfattribs=attribs)
            elif kind == 'ellipse':
                msp.add_ellipse(primitive[1], primitive[2], primitive[3],
                                start_param=0.0, end_param=2 * math.pi, dxfattribs=attribs)
            else:
                msp.add_arc(primitive[1], primitive[2], primitive[3], primitive[4],
                            dxfattribs=attribs)
    xs = []
    ys = []
    for primitives in placed.values():
        for primitive in primitives:
            box = primitive_bounds(primitive)
            xs.extend([box[0], box[2]])
            ys.extend([box[1], box[3]])
    x0, x1 = min(xs) - FRAME_MARGIN, max(xs) + FRAME_MARGIN + 95.0
    y0, y1 = min(ys) - FRAME_MARGIN, max(ys) + FRAME_MARGIN
    msp.add_lwpolyline([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], close=True,
                       dxfattribs={'layer': 'FRAME'})
    msp.add_lwpolyline([(x1 - 95.0, y0), (x1, y0), (x1, y0 + 26.0), (x1 - 95.0, y0 + 26.0)],
                       close=True, dxfattribs={'layer': 'FRAME'})
    msp.add_text(meta['partNo'], dxfattribs={'height': 3.5, 'layer': 'TITLE'}).set_placement(
        (x1 - 90.0, y0 + 19.0))
    msp.add_text(meta['name'], dxfattribs={'height': 3.5, 'layer': 'TITLE'}).set_placement(
        (x1 - 90.0, y0 + 13.0))
    msp.add_text(meta['material'], dxfattribs={'height': 2.5, 'layer': 'TITLE'}).set_placement(
        (x1 - 90.0, y0 + 7.0))
    msp.add_text('比例 1:1', dxfattribs={'height': 2.5, 'layer': 'TITLE'}).set_placement(
        (x1 - 90.0, y0 + 2.0))
    for text, x, y in meta['dimensions']:
        msp.add_text(text, dxfattribs={'height': 3.0, 'layer': 'DIM'}).set_placement((x, y))
    doc.saveas(path)
    return [x0, y0, x1, y1]


def primitive_bounds(primitive):
    """
    单个图元包围盒：line/circle/arc/ellipse 统一出口

    椭圆的极值不能简单用主轴长度，要按主轴方向分解：
    amp_x = hypot(a·cosθ, b·sinθ)，amp_y = hypot(a·sinθ, b·cosθ)
    """
    if primitive[0] == 'line':
        return [primitive[1][0], primitive[1][1], primitive[2][0], primitive[2][1]]
    if primitive[0] == 'spline':
        xs = [point[0] for point in primitive[1]]
        ys = [point[1] for point in primitive[1]]
        return [min(xs), min(ys), max(xs), max(ys)]
    if primitive[0] == 'ellipse':
        cx, cy = primitive[1]
        ax, ay = primitive[2]
        major = math.hypot(ax, ay)
        minor = major * float(primitive[3])
        theta = math.atan2(ay, ax)
        amp_x = math.hypot(major * math.cos(theta), minor * math.sin(theta))
        amp_y = math.hypot(major * math.sin(theta), minor * math.cos(theta))
        return [cx - amp_x, cy - amp_y, cx + amp_x, cy + amp_y]
    cx, cy = primitive[1]
    radius = primitive[2]
    return [cx - radius, cy - radius, cx + radius, cy + radius]


def bounds_of_primitives(primitives):
    """
    图元集合包围盒（圆按直径展开）
    """
    xs = []
    ys = []
    for primitive in primitives:
        box = primitive_bounds(primitive)
        xs.extend([box[0], box[2]])
        ys.extend([box[1], box[3]])
    return [min(xs), min(ys), max(xs), max(ys)] if xs else None


def dimension_texts(placed, meta):
    """
    尺寸文字放在视图外侧：能被 IR 解析成 dimensions，又不压住轮廓、彼此不重叠
    """
    texts = []
    front = bounds_of_primitives(placed.get('front') or [])
    if front is None:
        return texts
    width, depth, height = meta['bboxMm'][0], meta['bboxMm'][1], meta['bboxMm'][2]
    texts.append(('%.0f' % width, front[0] + width * 0.5, front[1] - 8.0))
    texts.append(('%.0f' % height, front[0] - 14.0, front[1] + height * 0.5))
    if 'top' in placed:
        top = bounds_of_primitives(placed['top'])
        if top:
            texts.append(('%.0f' % depth, top[0] + depth * 0.5, top[1] - 8.0))
    offset = 8.0
    for diameter in sorted(set(meta['holeDiameters'])):
        text = 'Ø%g' % diameter
        if meta.get('expectedDepthSource') == 'annotation' and diameter == max(meta['holeDiameters']):
            text = '沉孔 %s 深 %g' % (text, meta['expectedDepthMm'])
        texts.append((text, front[2] + 9.0, front[3] + offset))
        offset += 9.0
    return texts


def verify_truth(shape, meta, name):
    """
    真值自检：实际 bbox/体积必须与用例声明一致

    夹具自己错了会让基准数字失去意义（例如台阶切错方向），所以建模后立刻核对
    """
    solid = shape.val() if hasattr(shape, 'val') else shape
    bbox = U.shape_bbox(solid)
    volume = U.shape_volume(solid)
    size = [round(value, 3) for value in bbox[0]]
    if meta.get('bboxFromActual'):
        # 参数化/样条轮廓的尺寸由几何决定，声明值改为实测值（仍会打印，便于复核）
        meta['bboxMm'] = size
        meta['volumeMm3'] = round(volume, 3)
        return meta
    expected = [round(value, 3) for value in meta['bboxMm']]
    if any(abs(size[index] - expected[index]) > 0.01 for index in range(3)):
        raise SystemExit('%s 真值 bbox 与声明不一致：实际 %s，声明 %s' % (name, size, expected))
    meta['volumeMm3'] = round(volume, 3)
    return meta


def build_case(name, outdir):
    shape, meta = CASES[name]()
    meta = verify_truth(shape, meta, name)
    case_dir = os.path.join(outdir, name)
    os.makedirs(case_dir, exist_ok=True)
    step_path = os.path.join(case_dir, 'truth.step')
    cq.exporters.export(cq.Workplane(obj=shape.val() if hasattr(shape, 'val') else shape), step_path)
    roles = meta['views']
    solid = shape.val() if hasattr(shape, 'val') else shape
    placed = layout_views(solid, roles)
    if meta.get('hiddenLines'):
        placed.update(layout_views(solid, roles, hidden=True))
    meta = dict(meta)
    meta.update({'case': name, 'partNo': 'FID-' + name.upper(), 'name': name,
                 'material': 'Q235'})
    meta['dimensions'] = dimension_texts(placed, meta)
    dxf_path = os.path.join(case_dir, name + '.dxf')
    frame = write_dxf(dxf_path, placed, meta)
    meta['frameMm'] = [round(value, 2) for value in frame]
    meta['step'] = step_path
    meta['dxf'] = dxf_path
    with open(os.path.join(case_dir, 'expected.json'), 'w', encoding='utf-8') as handle:
        json.dump(meta, handle, ensure_ascii=False, indent=1)
    return meta


def main(argv=None):
    parser = argparse.ArgumentParser()
    parser.add_argument('--outdir', required=True)
    parser.add_argument('--case', default='all')
    args = parser.parse_args(argv)
    outdir = os.path.abspath(args.outdir)
    os.makedirs(outdir, exist_ok=True)
    names = list(CASES) if args.case == 'all' else [args.case]
    results = [build_case(name, outdir) for name in names]
    print(MARKER + json.dumps({'ok': True, 'outdir': outdir, 'cases': results}, ensure_ascii=False))
    return 0


if __name__ == '__main__':
    sys.exit(main())
