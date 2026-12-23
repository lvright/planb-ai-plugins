"""
iuniva CAD 转换插件的 Python runner。

协议：host 启动该进程，向 stdin 写入一行 JSON 请求，并从 stdout 读取恰好一行结果：

request : {"op": "3d_to_2d" | "2d_to_3d", ...}
result  : PLANB_CAD_CONVERT_RESULT {"ok": bool, "files": [...], ...}

runner 从不接受任意用户代码，只转换已有 CAD 文件。输出只写入经过校验的工作区输出目录。

依赖：cadquery / 几何内核（OCCT HLR）、DXF 解析库（DXF 读写）、图像库（PNG）。
可选：reportlab（矢量 PDF；否则回退 图像库 PDF）、PDF 解析库（PDF 输入）、
图像处理库（栅格输入）、libredwg/ODA（DWG 输入 / 尽力输出 DWG）
"""
import datetime
import hashlib
import json
import math
import os
import re
import shutil
import subprocess
import sys
import tempfile
import xml.etree.ElementTree as ET

from analytic_profile import Profile, closed_profile, planar_profile
from bore_features import axial_bores, project_bores

RESULT_PREFIX = 'PLANB_CAD_CONVERT_RESULT '

# 共享排版内核：文本度量与 bbox 与两个模具插件同源（planb-cadquery 的 layout 包）。
# 内核缺失时退回本文件的保守字符宽度估算，保证 cad-convert 可独立安装运行。
PLUGINS_ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
CADQUERY_LAYOUT = os.path.join(PLUGINS_ROOT, 'planb-cadquery', 'host', 'drawing', 'layout')
if not os.path.isdir(CADQUERY_LAYOUT):
    # 运行时安装副本可能沿用旧品牌目录名（如 fabbox-cadquery），按同仓库插件目录名回退查找
    candidate_root = os.path.join(PLUGINS_ROOT, 'fabbox-cadquery', 'host', 'drawing', 'layout')
    if os.path.isdir(candidate_root):
        CADQUERY_LAYOUT = candidate_root
TEXT_METRICS = None
TEXT_BOX = None
KERNEL_TITLE = None
KERNEL_TABLE = None
KERNEL_NOTES = None
KERNEL_OCCUPANCY = None
KERNEL_RECT = None
KERNEL_PLACE_FREE = None
KERNEL_PLACE_DIM = None
KERNEL_TEMPLATE_SHEET = None
KERNEL_ZONE_LAYOUT = None
KERNEL_NOTES_HEIGHT = None
try:
    if os.path.isdir(CADQUERY_LAYOUT) and CADQUERY_LAYOUT not in sys.path:
        sys.path.insert(0, CADQUERY_LAYOUT)
    from layout.metrics import default_metrics as kernel_default_metrics
    from layout.textbox import TextBox as KernelTextBox
    from layout import notes_box_layout as kernel_notes_layout
    from layout import table_layout as kernel_table_layout
    from layout import title_block_layout as kernel_title_layout
    from layout.occupancy import Occupancy as KernelOccupancy
    from layout.containers import Rect as KernelRect
    from layout.annotation import place_free_label as kernel_place_free
    from layout.annotation import place_dimension_text as kernel_place_dim
    from layout import sheet_layout as kernel_template_sheet
    from layout import zone_layout as kernel_zone_layout
    from layout import notes_required_height as kernel_notes_height
    TEXT_METRICS = kernel_default_metrics()
    TEXT_BOX = KernelTextBox
    KERNEL_TITLE = kernel_title_layout
    KERNEL_TABLE = kernel_table_layout
    KERNEL_NOTES = kernel_notes_layout
    KERNEL_OCCUPANCY = KernelOccupancy
    KERNEL_RECT = KernelRect
    KERNEL_PLACE_FREE = kernel_place_free
    KERNEL_PLACE_DIM = kernel_place_dim
    KERNEL_TEMPLATE_SHEET = kernel_template_sheet
    KERNEL_ZONE_LAYOUT = kernel_zone_layout
    KERNEL_NOTES_HEIGHT = kernel_notes_height
except Exception:
    TEXT_METRICS = None
    TEXT_BOX = None
    KERNEL_TITLE = None
    KERNEL_TABLE = None
    KERNEL_NOTES = None
    KERNEL_OCCUPANCY = None
    KERNEL_RECT = None
    KERNEL_PLACE_FREE = None
    KERNEL_PLACE_DIM = None
    KERNEL_TEMPLATE_SHEET = None
    KERNEL_ZONE_LAYOUT = None
    KERNEL_NOTES_HEIGHT = None

# 投影轴指向观察者，纵轴由 direction × xdir 给出。各视图共用右手坐标系。
VIEWS = {
    'front': {'direction': (0.0, -1.0, 0.0), 'xdir': (1.0, 0.0, 0.0), 'label': '主视图 / FRONT', 'label_cn': '主视图', 'label_en': 'FRONT', 'ascii': 'FRONT'},
    'back': {'direction': (0.0, 1.0, 0.0), 'xdir': (-1.0, 0.0, 0.0), 'label': '后视图 / BACK', 'label_cn': '后视图', 'label_en': 'BACK', 'ascii': 'BACK'},
    'top': {'direction': (0.0, 0.0, 1.0), 'xdir': (1.0, 0.0, 0.0), 'label': '俯视图 / TOP', 'label_cn': '俯视图', 'label_en': 'TOP', 'ascii': 'TOP'},
    'bottom': {'direction': (0.0, 0.0, -1.0), 'xdir': (1.0, 0.0, 0.0), 'label': '仰视图 / BOTTOM', 'label_cn': '仰视图', 'label_en': 'BOTTOM', 'ascii': 'BOTTOM'},
    'right': {'direction': (1.0, 0.0, 0.0), 'xdir': (0.0, 1.0, 0.0), 'label': '右视图 / RIGHT', 'label_cn': '右视图', 'label_en': 'RIGHT', 'ascii': 'RIGHT'},
    'left': {'direction': (-1.0, 0.0, 0.0), 'xdir': (0.0, -1.0, 0.0), 'label': '左视图 / LEFT', 'label_cn': '左视图', 'label_en': 'LEFT', 'ascii': 'LEFT'},
    'iso': {'direction': (1.0, -1.0, 1.0), 'xdir': (1.0, 1.0, 0.0), 'label': '轴测图 / ISO', 'label_cn': '轴测图', 'label_en': 'ISO', 'ascii': 'ISO'},
}
VIEW_ORDER = ['front', 'top', 'right', 'left', 'back', 'bottom', 'iso']
SIX_VIEWS = ['front', 'top', 'right', 'left', 'back', 'bottom']
DEFAULT_VIEWS = ['front', 'top', 'right']
DEFAULT_PART_VIEWS = ['front', 'top', 'right', 'iso']
ORTHO_POSITIONS = {
    'left': (0, 1), 'front': (1, 1), 'right': (2, 1), 'back': (3, 1),
    'top': (1, 0), 'bottom': (1, 2), 'iso': (2, 0),
}
FIRST_ANGLE_POSITIONS = {
    'right': (0, 1), 'front': (1, 1), 'left': (2, 1), 'back': (3, 1),
    'bottom': (1, 0), 'top': (1, 2), 'iso': (0, 2),
}
# 精度容差（mm）：HLR 曲线离散、2D 曲线展平、栅格轮廓简化的默认最大偏差。
DEFAULT_PRECISION_MM = 0.01
DEFAULT_VECTOR_PRECISION_MM = 0.005
DEFAULT_RASTER_PRECISION_MM = 0.05
MIN_PRECISION_MM = 0.0005
MAX_PRECISION_MM = 2.0
# 单条 HLR 边的采样点上限，避免超大半径圆弧在 0.0005 mm 容差下撑爆图纸。
MAX_EDGE_POINTS = 4096
PAPER_SIZES = {
    'A4': (297.0, 210.0),
    'A3': (420.0, 297.0),
    'A2': (594.0, 420.0),
    'A1': (841.0, 594.0),
    'A0': (1189.0, 841.0),
}
# 采用国内外常用的优先比例系列。手工给定的比例仍可在图幅允许时保留。
STANDARD_RATIOS = (100.0, 50.0, 20.0, 10.0, 5.0, 2.0, 1.0, 0.5, 0.2, 0.1,
                   0.05, 0.02, 0.01, 0.005, 0.002, 0.001, 0.0005)
# 工序指导书模板：参考客户工艺流程图图纸的右侧工序栏 + 底部标题栏/BOM 布局。
# 固定 A3 横放，图框 10 mm，右侧工序栏 62 mm，底部标题带 46 mm。
PROCESS_SIDEBAR_WIDTH = 62.0
PROCESS_BOTTOM_HEIGHT = 46.0
PROCESS_BLOCK_HEIGHT = 24.0
PROCESS_DEFAULT_FLOW = ['来料检验 (000)', '加工 (010)', '检验 (020)', '包装 (030)', '出货 (040)']
FORMATS_3D = ('svg', 'dxf', 'png', 'pdf', 'dwg')
RASTER_EXTENSIONS = ('.png', '.jpg', '.jpeg', '.bmp', '.tif', '.tiff', '.webp')
SHEET_MODES = ('views', 'combined', 'six', 'parts', 'auto')
FORMAT_LABELS = {
    'svg': '矢量图纸',
    'dxf': '二维图纸',
    'png': '预览图',
    'pdf': '图纸文件',
    'dwg': 'DWG 图纸',
    'step': '三维模型',
    'stl': '三维模型',
    'json': '装配信息',
}


def fmt_label(fmt):
    """
    把内部格式代号转成面向用户的图纸类型叫法
    """
    return FORMAT_LABELS.get(str(fmt or '').lower(), '图纸')


def view_cn(name):
    """
    把内部视图名转成中文视图名
    """
    return VIEWS.get(name, {}).get('label_cn', '视图')


def emit(payload):
    print(RESULT_PREFIX + json.dumps(payload, ensure_ascii=False))
    sys.stdout.flush()


def fail(message, errors=None, warnings=None, stats=None):
    emit({
        'ok': False,
        'error': message,
        'files': [],
        'errors': list(errors or []),
        'warnings': list(warnings or []),
        'meta': {},
        'stats': stats or {},
    })
    sys.exit(0)


def tail(text, limit=400):
    value = ' | '.join(str(text).strip().splitlines()[-4:])
    return value[:limit]


def round_point(point, digits=4):
    return (round(float(point[0]), digits), round(float(point[1]), digits))


def dedupe(points):
    out = []
    for point in points:
        if not out or point != out[-1]:
            out.append(point)
    return out


def as_bool(value, fallback=False):
    if value is None:
        return fallback
    if isinstance(value, bool):
        return value
    if isinstance(value, (int, float)):
        return bool(value)
    text = str(value).strip().lower()
    if text in ('1', 'true', 'yes', 'on', 'y'):
        return True
    if text in ('0', 'false', 'no', 'off', 'n', ''):
        return False
    return fallback


def parse_precision_mm(value, default):
    """
    解析精度容差（mm）：非法值回退默认，并限制在可计算范围内
    """
    try:
        parsed = float(value)
    except (TypeError, ValueError):
        parsed = default
    if not math.isfinite(parsed) or parsed <= 0:
        parsed = default
    return max(MIN_PRECISION_MM, min(MAX_PRECISION_MM, parsed))


def ascii_text(text):
    return ''.join(ch if ord(ch) < 128 else '?' for ch in str(text or ''))


def clip_text(text, max_mm, size_mm, suffix='…'):
    """
    按图纸毫米近似截断文本（CJK 字符按双倍宽度计）
    """
    if not text:
        return ''
    max_units = max(3.0, float(max_mm) / max(0.1, float(size_mm) * 0.56))
    units = 0.0
    out = []
    for char in str(text):
        weight = 2.0 if ord(char) > 127 else 1.0
        if units + weight > max_units:
            return ''.join(out) + suffix
        out.append(char)
        units += weight
    return ''.join(out)


# 三维加载
def unify_stl_shape(shape):
    """
    合并 STL 三角网里的共面相邻面，避免 HLR 把三角剖分内部边画成图线
    """
    try:
        from OCP.ShapeUpgrade import ShapeUpgrade_UnifySameDomain
        unify = ShapeUpgrade_UnifySameDomain(shape, True, True, False)
        unify.SetLinearTolerance(1e-4)
        unify.SetAngularTolerance(1e-3)
        unify.Build()
        cleaned = unify.Shape()
        if cleaned is not None and not cleaned.IsNull():
            return cleaned, True
    except Exception:
        pass
    return shape, False


def load_3d_shape(path, warnings=None):
    """
    把 STEP/IGES/STL 读成 TopoDS_Shape；不支持的输入抛异常
    """
    ext = os.path.splitext(path)[1].lower()
    from OCP.TopoDS import TopoDS_Shape

    if ext in ('.step', '.stp'):
        from OCP.STEPControl import STEPControl_Reader
        reader = STEPControl_Reader()
        status = reader.ReadFile(path)
        if status != 1:
            raise RuntimeError('三维模型读取失败，请确认文件未损坏或重新导出后再试')
        reader.TransferRoots()
        shape = reader.OneShape()
        source = 'step'
    elif ext in ('.iges', '.igs'):
        from OCP.IGESControl import IGESControl_Reader
        reader = IGESControl_Reader()
        status = reader.ReadFile(path)
        if status != 1:
            raise RuntimeError('三维模型读取失败，请确认文件未损坏或重新导出后再试')
        reader.TransferRoots()
        shape = reader.OneShape()
        source = 'iges'
    elif ext == '.stl':
        from OCP.StlAPI import StlAPI_Reader
        shape = TopoDS_Shape()
        ok = StlAPI_Reader().Read(shape, path)
        if not ok or shape.IsNull():
            raise RuntimeError('三维网格文件读取失败，请确认文件未损坏或重新导出后再试')
        shape, unified = unify_stl_shape(shape)
        if warnings is not None:
            warnings.append('三维网格已合并共面相邻面，减少投影中的多余内部线'
                            if unified else '三维网格整理未生效，已按原始网格出图，请复核图线')
        source = 'stl'
    else:
        raise RuntimeError('不支持的三维模型文件类型：' + ext)
    if shape is None or shape.IsNull():
        raise RuntimeError('文件里没有可用的几何体')
    return shape, source


def shape_bbox(shape):
    """
    毫米单位的包围盒；接受原始 TopoDS_Shape 或 cadquery Shape 包装
    """
    if hasattr(shape, 'wrapped'):
        shape = shape.wrapped
    from OCP.Bnd import Bnd_Box
    from OCP.BRepBndLib import BRepBndLib
    box = Bnd_Box()
    try:
        BRepBndLib.AddOptimal_s(shape, box, True, False)
    except Exception:
        BRepBndLib.Add_s(shape, box)
    if box.IsVoid():
        raise RuntimeError('模型没有可投影的几何尺寸，无法生成图纸')
    xmin, ymin, zmin, xmax, ymax, zmax = box.Get()
    return {
        'min': [round(xmin, 4), round(ymin, 4), round(zmin, 4)],
        'max': [round(xmax, 4), round(ymax, 4), round(zmax, 4)],
        'x': round(xmax - xmin, 4),
        'y': round(ymax - ymin, 4),
        'z': round(zmax - zmin, 4),
    }


def split_solids(shape):
    """
    把 shape/compound 拆成 TopoDS_Solid 实例
    """
    from OCP.TopAbs import TopAbs_SOLID
    from OCP.TopExp import TopExp_Explorer
    from OCP.TopoDS import TopoDS
    solids = []
    explorer = TopExp_Explorer(shape, TopAbs_SOLID)
    while explorer.More():
        try:
            solids.append(TopoDS.Solid_s(explorer.Current()))
        except Exception:
            pass
        explorer.Next()
    return solids


def label_name(label):
    try:
        from OCP.TDataStd import TDataStd_Name
        attr = TDataStd_Name()
        if label.FindAttribute(TDataStd_Name.GetID_s(), attr):
            return str(attr.Get().ToExtString()).strip()
    except Exception:
        pass
    return ''


def repair_text_encoding(value):
    """
    STEP 名称常见 UTF-8 字节被按 latin-1 解码的乱码；能还原就还原
    """
    text = str(value or '')
    if not text:
        return text
    try:
        fixed = text.encode('latin-1').decode('utf-8')
    except (UnicodeEncodeError, UnicodeDecodeError):
        return text
    return fixed if fixed and '�' not in fixed else text


def clean_part_name(name, index):
    value = repair_text_encoding(str(name or '').strip())
    if (not value or 'Open CASCADE' in value or value.startswith('#')
            or value.lower() in ('shape', 'solid') or value.isdigit()):
        value = 'PART %d' % (index + 1)
    return value[:64]


def part_label(part, index):
    name = str(part.get('name') or '').strip()
    if not name or re.fullmatch(r'PART\s*\d+', name, re.I):
        return 'PART %d' % (index + 1)
    return name


def xcaf_parts(path):
    """
    通过 XCAF 尽力读取 STEP 的装配/产品名称与零件形状
    """
    from OCP.IFSelect import IFSelect_RetDone
    from OCP.STEPCAFControl import STEPCAFControl_Reader
    from OCP.TCollection import TCollection_ExtendedString
    from OCP.TDataStd import TDataStd_Name  # noqa: F401
    from OCP.TDF import TDF_LabelSequence
    from OCP.TDocStd import TDocStd_Document
    from OCP.XCAFApp import XCAFApp_Application
    from OCP.XCAFDoc import XCAFDoc_DocumentTool

    app = XCAFApp_Application.GetApplication_s()
    doc = TDocStd_Document(TCollection_ExtendedString('planb'))
    app.NewDocument(TCollection_ExtendedString('planb'), doc)
    reader = STEPCAFControl_Reader()
    try:
        reader.SetNameMode(True)
        reader.SetColorMode(False)
    except Exception:
        pass
    if reader.ReadFile(path) != IFSelect_RetDone:
        raise RuntimeError('装配信息读取失败')
    if not reader.Transfer(doc):
        raise RuntimeError('装配信息无法读取')
    shape_tool = XCAFDoc_DocumentTool.ShapeTool_s(doc.Main())
    free = TDF_LabelSequence()
    shape_tool.GetFreeShapes(free)
    parts = []

    def add_shape(shape, name):
        if shape is None or shape.IsNull():
            return
        solids = split_solids(shape)
        if not solids:
            solids = [shape]
        for solid in solids:
            parts.append({'name': name, 'shape': solid})

    for index in range(1, free.Length() + 1):
        label = free.Value(index)
        name = label_name(label)
        components = TDF_LabelSequence()
        try:
            shape_tool.GetComponents_s(label, components, False)
        except Exception:
            components = TDF_LabelSequence()
        if components.Length() > 0:
            for comp_index in range(1, components.Length() + 1):
                component = components.Value(comp_index)
                comp_name = label_name(component) or name
                try:
                    shape = shape_tool.GetShape_s(component)
                except Exception:
                    shape = None
                add_shape(shape, clean_part_name(comp_name, len(parts)))
        else:
            try:
                shape = shape_tool.GetShape_s(label)
            except Exception:
                shape = None
            add_shape(shape, clean_part_name(name, len(parts)))
    return parts


def load_parts(path, shape, source, warnings):
    """
    返回逐实体的零件（名称 + 形状），供分零件图纸使用
    """
    parts = []
    if source == 'step':
        try:
            parts = xcaf_parts(path)
        except Exception:
            warnings.append('装配名称未能读取，已按实体拆分零件')
            parts = []
    if not parts:
        solids = split_solids(shape)
        if not solids:
            solids = [shape]
        parts = [{'name': 'PART %d' % (index + 1), 'shape': solid} for index, solid in enumerate(solids)]
    cleaned = []
    for index, part in enumerate(parts):
        if part.get('shape') is None or part['shape'].IsNull():
            continue
        try:
            bbox = shape_bbox(part['shape'])
        except Exception:
            continue
        cleaned.append({
            'name': clean_part_name(part.get('name'), index),
            'shape': part['shape'],
            'bbox': bbox,
        })
    return cleaned


# HLR 投影
class ProjectedArc(list):
    """
    图纸排版共用采样点，交换格式另保留解析曲线
    """

    def __init__(self, curve, first, last, tolerance):
        circle = curve.Circle()
        self.center = (circle.Location().X(), circle.Location().Y())
        self.radius = circle.Radius()
        self.full = abs(last - first - math.tau) < 1e-7
        step = 2 * math.acos(max(-1.0, 1.0 - tolerance / self.radius))
        count = min(MAX_EDGE_POINTS - 1, max(8, math.ceil((last - first) / max(step, 1e-9))))
        start = curve.Value(first)
        angle = math.atan2(start.Y() - self.center[1], start.X() - self.center[0])
        sweep = (last - first) * (1 if circle.Axis().Direction().Z() > 0 else -1)
        self.angles = (angle, angle + sweep) if sweep > 0 else (angle + sweep, angle)
        # 将四个象限极值纳入尺寸计算，避免离散步长改变总尺寸。
        angles = {angle + sweep * i / count for i in range(count + 1)}
        for k in range(-6, 7):
            a = k * math.pi / 2
            if self.angles[0] < a < self.angles[1]:
                angles.add(a)
        super().__init__(dedupe([(self.center[0] + math.cos(a) * self.radius,
                                  self.center[1] + math.sin(a) * self.radius)
                                 for a in sorted(angles, reverse=sweep < 0)]))


def sample_edge(edge, tolerance=DEFAULT_PRECISION_MM):
    """
    按弦高容差采样投影边：直线保留端点，曲线按最大偏差自适应加点
    """
    from OCP.BRepAdaptor import BRepAdaptor_Curve
    from OCP.GeomAbs import GeomAbs_Circle, GeomAbs_Line
    from OCP.GCPnts import GCPnts_QuasiUniformDeflection
    curve = BRepAdaptor_Curve(edge)
    first, last = curve.FirstParameter(), curve.LastParameter()
    if not (math.isfinite(first) and math.isfinite(last)) or last <= first:
        return []
    if curve.GetType() == GeomAbs_Circle and curve.Circle().Radius() > 1e-9:
        return ProjectedArc(curve, first, last, tolerance)
    if curve.GetType() == GeomAbs_Line:
        points = []
        for t in (first, last):
            value = curve.Value(t)
            points.append(round_point((value.X(), value.Y())))
        return dedupe(points)
    target = max(1e-6, float(tolerance))
    sampler = None
    try:
        sampler = GCPnts_QuasiUniformDeflection(curve, target)
        if sampler.IsDone() and sampler.NbPoints() > MAX_EDGE_POINTS:
            # 采样点超出预算时按弦高与段数平方反比放大容差，保证出图可读
            scale = math.sqrt(float(sampler.NbPoints()) / float(MAX_EDGE_POINTS))
            sampler = GCPnts_QuasiUniformDeflection(curve, target * scale)
    except Exception:
        sampler = None
    points = []
    if sampler is not None and sampler.IsDone() and sampler.NbPoints() >= 2:
        count = sampler.NbPoints()
        step = 1 if count <= MAX_EDGE_POINTS else max(1, int(math.ceil(count / float(MAX_EDGE_POINTS))))
        indices = list(range(1, count + 1, step))
        if indices[-1] != count:
            indices.append(count)
        for index in indices:
            try:
                t = sampler.Parameter(index)
            except Exception:
                continue
            value = curve.Value(t)
            points.append(round_point((value.X(), value.Y())))
        points = dedupe(points)
        if len(points) >= 2:
            return points
    # 采样器失败时的兜底：按容差估算弦段数（不超过 MAX_EDGE_POINTS）
    from OCP.Bnd import Bnd_Box
    from OCP.BRepBndLib import BRepBndLib
    box = Bnd_Box()
    try:
        BRepBndLib.Add_s(edge, box)
        xmin, ymin, _, xmax, ymax, _ = box.Get()
        span = max(xmax - xmin, ymax - ymin, target)
        count = int(max(8, min(MAX_EDGE_POINTS, math.pi / max(1e-6, math.acos(max(-1.0, 1.0 - target / span))))))
        count = max(8, min(MAX_EDGE_POINTS, count))
    except Exception:
        count = 48
    for index in range(count + 1):
        t = first + (last - first) * (index / float(count))
        value = curve.Value(t)
        points.append(round_point((value.X(), value.Y())))
    return dedupe(points)


def compound_polylines(compound, tolerance=DEFAULT_PRECISION_MM):
    """
    把 HLRToShape compound 采样成 z=0 平面上的投影折线
    """
    from OCP.TopAbs import TopAbs_EDGE
    from OCP.TopExp import TopExp_Explorer
    from OCP.TopoDS import TopoDS
    polys = []
    if compound is None or compound.IsNull():
        return polys
    explorer = TopExp_Explorer(compound, TopAbs_EDGE)
    while explorer.More():
        try:
            edge = TopoDS.Edge_s(explorer.Current())
            points = sample_edge(edge, tolerance)
            if len(points) >= 2:
                polys.append(points)
        except Exception:
            pass
        explorer.Next()
    return polys


def polyline_key(points):
    if isinstance(points, ProjectedArc) and points.full:
        return ('circle', round_point(points.center, 6), round(points.radius, 6))
    normalized = [round_point(point, 6) for point in points]
    reversed_points = list(reversed(normalized))
    forward = tuple(normalized)
    backward = tuple(reversed_points)
    return forward if forward <= backward else backward


def project_view(shape, view_name, tolerance=DEFAULT_PRECISION_MM):
    """
    对一个正交视图运行 OCCT HLR；返回可见/隐藏折线
    """
    from OCP.HLRAlgo import HLRAlgo_Projector
    from OCP.HLRBRep import HLRBRep_Algo, HLRBRep_HLRToShape
    from OCP.gp import gp_Ax2, gp_Dir, gp_Pnt
    spec = VIEWS[view_name]
    algo = HLRBRep_Algo()
    algo.Add(shape)
    projector = HLRAlgo_Projector(gp_Ax2(gp_Pnt(0, 0, 0), gp_Dir(*spec['direction']), gp_Dir(*spec['xdir'])))
    algo.Projector(projector)
    algo.Update()
    algo.Hide()
    hlr = HLRBRep_HLRToShape(algo)
    visible_parts = [hlr.VCompound(), hlr.OutLineVCompound(), hlr.Rg1LineVCompound()]
    hidden_parts = [hlr.HCompound(), hlr.OutLineHCompound(), hlr.Rg1LineHCompound()]
    visible = []
    seen = set()
    for part in visible_parts:
        for points in compound_polylines(part, tolerance):
            key = polyline_key(points)
            if key not in seen:
                visible.append(points)
                seen.add(key)
    hidden = []
    for part in hidden_parts:
        for points in compound_polylines(part, tolerance):
            key = polyline_key(points)
            if key in seen:
                continue
            seen.add(key)
            hidden.append(points)
    return {'visible': visible, 'hidden': hidden}


def projection_bounds(projection):
    xs = []
    ys = []
    for group in ('visible', 'hidden'):
        for points in projection.get(group, []):
            for x, y in points:
                xs.append(x)
                ys.append(y)
    if not xs:
        raise RuntimeError('视图投影没有生成任何图线，模型可能不是实体')
    return min(xs), min(ys), max(xs), max(ys)


def projection_count(projection):
    return len(projection.get('visible', [])) + len(projection.get('hidden', []))


class Projector(object):
    """
    按形状/视图缓存 HLR 投影（整机与逐零件）
    """

    def __init__(self, overall_shape, parts, tolerance=DEFAULT_PRECISION_MM):
        self.overall_shape = overall_shape
        self.parts = parts
        self.tolerance = tolerance
        self.cache = {}
        self.bore_cache = {}
        self.errors = []

    def get(self, scope, index, view_name):
        key = (scope, index, view_name)
        if key in self.cache:
            return self.cache[key]
        shape = self.overall_shape if scope == 'overall' else self.parts[index]['shape']
        try:
            projection = project_view(shape, view_name, self.tolerance)
        except Exception:
            self.errors.append('视图投影未完成（' + VIEWS.get(view_name, {}).get('label_cn', '视图') + '），已跳过该视图；请复核模型几何')
            projection = {'visible': [], 'hidden': []}
        if view_name != 'iso' and (scope != 'overall' or len(self.parts) == 1):
            part = index
            if part not in self.bore_cache:
                try:
                    self.bore_cache[part] = axial_bores(shape)
                except Exception:
                    self.bore_cache[part] = ([], 1)
                    self.errors.append('圆柱孔分析未完成，请复核孔系。')
            bores, _ = self.bore_cache[part]
            projection['bores'] = project_bores(bores, VIEWS[view_name])
        self.cache[key] = projection
        return projection


# 图纸布局
class SheetDrawing(object):
    """
    以图纸毫米为单位的矢量绘图原语，原点左上角、y 向下
    """

    def __init__(self, width, height):
        self.width = float(width)
        self.height = float(height)
        self.lines = []
        self.texts = []
        self.dimensions = []
        self.bore_records = []
        self.bore_table = {"origin": "view-bounds-lower-left", "axes": "right-up", "drawn": False}

    def line(self, points, layer='VIEW', width=None, dash=None):
        clean = [(float(x), float(y)) for x, y in points]
        if len(clean) < 2:
            return
        self.lines.append({'points': clean, 'layer': layer, 'width': width, 'dash': dash})

    def rect(self, x, y, width, height, layer='FRAME', line_width=None, dash=None):
        self.line([(x, y), (x + width, y), (x + width, y + height), (x, y + height), (x, y)],
                  layer=layer, width=line_width, dash=dash)

    def text(self, x, y, text, size=3.0, anchor='start', weight='normal', layer='TEXT',
             ascii_value=None, color=None, prefer_ascii=False, rotate=0):
        value = str(text or '')
        if value == '':
            return
        self.texts.append({
            'x': float(x), 'y': float(y), 'text': value, 'size': float(size),
            'anchor': anchor, 'weight': weight, 'layer': layer,
            'ascii': ascii_value, 'color': color, 'prefer_ascii': prefer_ascii,
            'rotate': float(rotate or 0.0),
        })


LAYER_STYLE = {
    'FRAME': {'width': 0.6, 'color': (17, 24, 39), 'dash': None},
    'TITLE': {'width': 0.35, 'color': (17, 24, 39), 'dash': None},
    'VIEW': {'width': 0.5, 'color': (17, 24, 39), 'dash': None},
    'HIDDEN': {'width': 0.25, 'color': (85, 91, 102), 'dash': (3.0, 1.5)},
    'CENTER': {'width': 0.25, 'color': (75, 85, 99), 'dash': (8.0, 1.5, 0.5, 1.5)},
    'GUIDE': {'width': 0.25, 'color': (55, 65, 81), 'dash': None},
    'ZONE': {'width': 0.35, 'color': (17, 24, 39), 'dash': None},
    'TEXT': {'width': 0.0, 'color': (17, 24, 39), 'dash': None},
    # 特征标注独占一个图层，让 audit_drawing() 能把这些文本从通用“文本压几何”
    # 启发式中排除：标注文本本来就允许压在视图上。颜色用 TEXT，线宽用 GUIDE。
    'CALLOUT': {'width': 0.16, 'color': (17, 24, 39), 'dash': None},
    # 线性尺寸标签出于同样原因独占图层：尺寸标签本来就允许紧贴（或压在）视图几何上。
    'DIM': {'width': 0.0, 'color': (17, 24, 39), 'dash': None},
}
DXF_LAYER = {
    'FRAME': 'FRAME', 'TITLE': 'TITLE', 'VIEW': 'VISIBLE', 'HIDDEN': 'HIDDEN',
    'GUIDE': 'NOTES', 'ZONE': 'FRAME', 'TEXT': 'NOTES', 'CALLOUT': 'NOTES',
    'DIM': 'DIMENSIONS', 'CENTER': 'CENTER',
}
TEXT_LAYER = 'NOTES'


def layer_style(layer, width=None, dash=None):
    base = dict(LAYER_STYLE.get(layer, LAYER_STYLE['VIEW']))
    if width is not None:
        base['width'] = float(width)
    if dash is not None:
        base['dash'] = dash
    return base


def parse_ratio(value):
    if value is None or value == '':
        return None
    if isinstance(value, str):
        text = value.strip().lower().replace('：', ':').replace(' ', '')
        if ':' in text:
            left, right = text.split(':', 1)
            try:
                left_value = float(left)
                right_value = float(right)
            except ValueError:
                return None
            if right_value == 0:
                return None
            return left_value / right_value
        if '/' in text:
            left, right = text.split('/', 1)
            try:
                return float(left) / float(right)
            except (ValueError, ZeroDivisionError):
                return None
        try:
            return float(text)
        except ValueError:
            return None
    try:
        return float(value)
    except (TypeError, ValueError):
        return None


def scale_label(ratio):
    ratio = float(ratio)
    if abs(ratio - 1.0) < 1e-9:
        return '1:1'
    if ratio >= 1.0:
        return ('%g' % round(ratio, 3)) + ':1'
    return '1:' + ('%g' % round(1.0 / ratio, 3))


def parse_paper(value):
    text = str(value or 'auto').strip().upper()
    if text in ('', 'AUTO'):
        return 'auto'
    if text in PAPER_SIZES:
        return text
    return None


def paper_size(paper, orientation):
    width, height = PAPER_SIZES[paper]
    if str(orientation).lower() == 'portrait':
        return height, width
    return width, height


def ortho_positions(views, first_angle=False):
    names = [view['name'] for view in views]
    if len(names) == 1:
        return {names[0]: (0, 0)}
    if len(names) >= 2 and all(name in ORTHO_POSITIONS for name in names):
        grid = FIRST_ANGLE_POSITIONS if first_angle else ORTHO_POSITIONS
        raw = {name: grid[name] for name in names}
        cols = sorted(set(value[0] for value in raw.values()))
        rows = sorted(set(value[1] for value in raw.values()))
        col_map = {value: index for index, value in enumerate(cols)}
        row_map = {value: index for index, value in enumerate(rows)}
        return {name: (col_map[value[0]], row_map[value[1]]) for name, value in raw.items()}
    cols = 1 if len(names) == 1 else (2 if len(names) <= 4 else 3)
    return {name: (index % cols, index // cols) for index, name in enumerate(names)}


def group_view_dims(group, ratio):
    dims = {}
    for view in group['views']:
        try:
            minx, miny, maxx, maxy = projection_bounds(view['projection'])
        except Exception:
            continue
        dims[view['name']] = {
            'minx': minx, 'miny': miny, 'maxx': maxx, 'maxy': maxy,
            'w': max(0.01, (maxx - minx) * ratio),
            'h': max(0.01, (maxy - miny) * ratio),
        }
    return dims


# 文本度量
def char_width(ch):
    code = ord(ch)
    if code < 128:
        if ch == ' ':
            return 0.34
        if ch in 'il.,:;!|`\'':
            return 0.30
        if ch in 'fjrt()[]{}':
            return 0.40
        if ch.isdigit():
            return 0.60
        if ch.isupper():
            return 0.68
        if ch.islower():
            return 0.56
        return 0.48
    return 1.0


def text_width(text, size, bold=False):
    """
    文本前进宽度（mm）：优先用共享排版内核的字体度量，缺失时退回保守估算
    """
    if not text:
        return 0.0
    if TEXT_METRICS is not None:
        return TEXT_METRICS.measure(str(text), float(size), bool(bold))['width']
    width = sum(char_width(ch) for ch in str(text)) * float(size)
    return width * (1.04 if bold else 1.0)


def fit_text_size(text, max_width, preferred, minimum=2.0):
    """
    返回不超过 preferred、且估算宽度仍放得下 max_width 的最大字号
    """
    preferred = float(preferred)
    if max_width <= 0 or not text:
        return preferred
    width = text_width(text, preferred)
    if width <= max_width:
        return preferred
    return max(minimum, round(preferred * (max_width / width) * 0.98, 2))


def ellipsize(text, max_width, size, bold=False):
    """
    用省略号裁剪单行，保证不超过 max_width
    """
    text = str(text or '')
    if not text or text_width(text, size, bold) <= max_width:
        return text
    suffix = '…'
    low, high = 0, len(text)
    while low < high:
        mid = (low + high + 1) // 2
        if text_width(text[:mid] + suffix, size, bold) <= max_width:
            low = mid
        else:
            high = mid - 1
    return (text[:low] + suffix) if low > 0 else ''


WRAP_TOKEN = re.compile(r'[A-Za-z0-9_.:/+\-]+|[\u4e00-\u9fff]|\s+|[^\sA-Za-z0-9_.:/+\-\u4e00-\u9fff]')


def wrap_text(text, max_width, size, bold=False):
    """
    贪心换行：拉丁文按空格，CJK 与超长词可任意断行
    """
    tokens = WRAP_TOKEN.findall(str(text or ''))
    lines = []
    current = ''
    for token in tokens:
        if token.isspace():
            if current:
                current += ' '
            continue
        candidate = current + token
        if current.strip() and text_width(candidate.rstrip(), size, bold) > max_width:
            lines.append(current.rstrip())
            current = token
            while current and text_width(current, size, bold) > max_width:
                cut = len(current)
                while cut > 1 and text_width(current[:cut], size, bold) > max_width:
                    cut -= 1
                lines.append(current[:cut])
                current = current[cut:]
        else:
            current = candidate
    if current.strip():
        lines.append(current.rstrip())
    return [line for line in lines if line] or ['']


def text_extent(item):
    """
    文本项 bbox（文本 y 是基线）：优先共享内核 TextBox，缺失时退回保守估算
    """
    if TEXT_BOX is not None:
        box = TEXT_BOX(item['text'], item['x'], item['y'], item['size'],
                       item.get('anchor') or 'start', item.get('weight') == 'bold')
        return box.bbox()
    width = text_width(item['text'], item['size'], item.get('weight') == 'bold')
    x = float(item['x'])
    anchor = item.get('anchor') or 'start'
    if anchor == 'end':
        x0 = x - width
    elif anchor == 'middle':
        x0 = x - width / 2.0
    else:
        x0 = x
    size = float(item['size'])
    return (x0, float(item['y']) - size * 0.80, x0 + width, float(item['y']) + size * 0.22)


def kernel_layout_available():
    return all((KERNEL_TITLE, KERNEL_TABLE, KERNEL_NOTES, TEXT_METRICS))


def kernel_meta_from(meta):
    """
    cad-convert 内部字段映射到共享标题栏内核的字段名
    """
    return {
        'title': meta.get('title') or '',
        'drawingNo': meta.get('drawing_number') or '',
        'company': meta.get('company') or COMPANY_NAME,
        'stage': meta.get('stage') or '',
        'version': meta.get('revision') or '',
        'material': meta.get('material') or '',
        'weight': meta.get('weight') or '',
        'hardness': meta.get('hardness') or '',
        'scale': meta.get('drawing_scale') or '',
        'revision': meta.get('revision') or '',
        'sheetTotal': meta.get('sheet_total') or 1,
        'sheetIndex': meta.get('sheet_index') or 1,
        'designer': meta.get('designer') or '',
        'checker': meta.get('checker') or '',
        'process': meta.get('process') or '',
        'standardizer': meta.get('standardizer') or '',
        'approver': meta.get('approver') or '',
        'date': meta.get('date') or '',
    }


def emit_kernel_layout(drawing, layout, sheet_height, line_layer='TITLE', text_layer='TEXT'):
    """
    把共享内核的 y-up 布局结果转成 cad-convert 的 y-down 图元
    """
    for x1, y1, x2, y2 in layout.get('lines') or []:
        drawing.line([(x1, sheet_height - y1), (x2, sheet_height - y2)],
                     layer=line_layer, width=0.35)
    for item in layout.get('texts') or []:
        drawing.text(item['x'], sheet_height - item['y'], item['text'],
                     size=item.get('size', 2.5), anchor=item.get('anchor', 'start'),
                     weight='bold' if item.get('bold') else 'normal',
                     layer=text_layer, rotate=item.get('rotate', 0))
    return len(layout.get('texts') or [])


def rects_overlap(first, second, pad=0.25):
    return (first[0] < second[2] - pad and second[0] < first[2] - pad
            and first[1] < second[3] - pad and second[1] < first[3] - pad)


# 图纸布局
LABEL_BAND = 8.5
CELL_GAP_X = 10.0
CELL_GAP_Y = 10.0
GROUP_TITLE_BAND = 7.0
GROUP_GAP = 10.0
VIEW_CELL_MARGINS = {'left': 12.0, 'right': 12.0, 'top': 2.0, 'bottom': 12.0}
TITLE_BLOCK_WIDTH = 180.0
TITLE_BLOCK_HEIGHT = 56.0
COMPANY_TEMPLATES = ('00-00', 'nogo', 'nuogao')
COMPANY_NAME = '东莞市诺高汽车空调设备有限公司'
SHEET_FONT_STACK = "'Songti SC', 'STSong', 'SimSun', 'FangSong', 'PingFang SC', 'Microsoft YaHei', sans-serif"
HEADER_BAND = 7.0
ZONE_TARGET = 50.0


def view_label_lines(name):
    view = VIEWS[name]
    return view.get('label_cn') or view['label'], view.get('label_en') or view.get('ascii') or ''


def zone_count(span):
    count = max(2, int(round(float(span) / ZONE_TARGET)))
    return count if count % 2 == 0 else count + 1



def annotation_extents(dimensions):
    """
    线性尺寸在模型空间需要的四向留白（mm），用于视图单元排版而不挤压几何
    """
    extents = {'left': 0.0, 'right': 0.0, 'top': 0.0, 'bottom': 0.0}
    for dimension in dimensions or []:
        offset = float(dimension.get('offset') or 0.0)
        if not math.isfinite(offset):
            continue
        if dimension.get('type') == 'horizontal':
            if offset >= 0:
                extents['bottom'] = max(extents['bottom'], offset)
            else:
                extents['top'] = max(extents['top'], -offset)
        else:
            if offset >= 0:
                extents['left'] = max(extents['left'], offset)
            else:
                extents['right'] = max(extents['right'], -offset)
    return extents


def layout_group(group, ratio, extents=None, title_band=GROUP_TITLE_BAND):
    """
    布局一组投影（局部毫米，y 向下，原点在左上角）。

    每个视图占一个单元：顶部是两行标签带，下面按标注需要的留白包住投影几何；
    单元之间固定间距，视图互不重叠，也不会压到标题栏、说明栏或相邻尺寸
    """
    views = [view for view in group['views'] if view['name'] in VIEWS]
    dims = group_view_dims({'views': views}, ratio)
    views = [view for view in views if view['name'] in dims]
    if not views:
        return None
    positions = ortho_positions(views, group.get('first_angle', False))
    col_w = {}
    row_h = {}
    extra = extents or {}
    margins = {}
    for key in ('left', 'right', 'top', 'bottom'):
        margins[key] = max(0.0, float(VIEW_CELL_MARGINS.get(key, 0.0)) + max(0.0, float(extra.get(key) or 0.0)) * ratio)
    for view in views:
        name = view['name']
        col, row = positions[name]
        col_w[col] = max(col_w.get(col, 0.0), dims[name]['w'] + margins['left'] + margins['right'])
        row_h[row] = max(row_h.get(row, 0.0), dims[name]['h'] + margins['top'] + margins['bottom'])
    cols = sorted(col_w.keys())
    rows = sorted(row_h.keys())
    col_x = {}
    cursor = 0.0
    for col in cols:
        col_x[col] = cursor
        cursor += col_w[col] + CELL_GAP_X
    width = max(0.01, cursor - CELL_GAP_X)
    row_y = {}
    cursor = 0.0
    for row in rows:
        row_y[row] = cursor
        cursor += LABEL_BAND + row_h[row] + CELL_GAP_Y
    content_height = max(0.01, cursor - CELL_GAP_Y)
    placed = []
    for view in views:
        name = view['name']
        col, row = positions[name]
        cell_w = col_w[col]
        cell_h = row_h[row]
        item_w = dims[name]['w']
        item_h = dims[name]['h']
        x = col_x[col] + margins['left'] + (cell_w - margins['left'] - margins['right'] - item_w) / 2.0
        cell_top = title_band + row_y[row]
        y = (cell_top + LABEL_BAND + margins['top']
             + (cell_h - margins['top'] - margins['bottom'] - item_h) / 2.0)
        placed.append({
            'name': name,
            'projection': view['projection'],
            'x': x,
            'y': y,
            'w': item_w,
            'h': item_h,
            'dims': dims[name],
            'cell_w': cell_w,
            'label_top': cell_top,
            'label_x': col_x[col] + cell_w / 2.0,
            'balloons': view.get('balloons', []),
        })
    return {
        'title': group.get('title', ''),
        'ascii_title': group.get('ascii_title', ''),
        'width': width,
        'height': max(0.01, title_band + content_height),
        'views': placed,
    }


def layout_page_groups(page, ratio, extents=None):
    """
    页面级视图布局：单组页面去掉组标题带（版式与参考图一致），多组页面保留组标题
    """
    groups = [group for group in page.get('groups', []) if group]
    title_band = GROUP_TITLE_BAND if len(groups) > 1 else 0.0
    laid = [layout_group(group, ratio, extents, title_band) for group in groups]
    return [group for group in laid if group]


def page_metrics(laid_groups, gap=GROUP_GAP):
    widths = [group['width'] for group in laid_groups if group]
    heights = [group['height'] for group in laid_groups if group]
    if not widths:
        return {'width': 0.0, 'height': 0.0}
    return {
        'width': max(widths),
        'height': sum(heights) + gap * max(0, len(heights) - 1),
    }


def sheet_geometry(paper, orientation, template=None, notes_meta=None):
    """
    GB/T 14689 图框 + GB/T 10609.1 标题栏，单位图纸毫米（y 向下）。

    左边距是 25 mm 装订边；图纸太窄放不下 180 mm 标题栏时（A4 竖放），改用无装订的
    10 mm 边距，避免标题栏被挤到图形上。

    template='00-00' 切换到公司总成图模板（A4 横放，底部通栏明细栏 + 公司标题栏，
    右上角技术要求），与提供的 00-00 总成图一致
    """
    if template in COMPANY_TEMPLATES:
        # 源图纸是 A3 横放（上传的 PDF 是这张图以 50% 缩印到 A4 竖放）：
        # 图框 25/5/5/5，标题栏 180x56 宽，两块式明细栏
        # （标题栏上方第 1-3 行 + 14 mm 表头，第 4-7 行在其左侧），
        # 右上角是技术要求。
        width, height = paper_size('A3', 'landscape')
        frame = {'left': 25.0, 'top': 5.0, 'right': 415.0, 'bottom': 292.4}
        title = {'x': 235.0, 'y': 236.3, 'w': 180.0, 'h': 56.1}
        parts = {'x': 55.0, 'y': 264.3, 'w': 180.0, 'h': 28.1}
        parts_right = {'x': 235.0, 'y': 201.3, 'w': 180.0, 'h': 35.0}
        notes = {'x': 322.0, 'y': 55.0, 'w': 88.0, 'h': 125.0}
        area = {'left': 45.0, 'right': 228.0, 'top': 12.0, 'bottom': 258.0}
        return {
            'width': width, 'height': height, 'frame': frame, 'title': title,
            'notes': notes, 'area': area, 'binding': True, 'parts_list': parts,
            'parts_list_right': parts_right, 'template': template,
            'zone_columns': zone_count(frame['right'] - frame['left']),
            'zone_rows': zone_count(frame['bottom'] - frame['top']),
        }
    if template == 'process':
        width, height = paper_size('A3', 'landscape')
        frame = {'left': 10.0, 'top': 10.0, 'right': width - 10.0, 'bottom': height - 10.0}
        band_top = frame['bottom'] - PROCESS_BOTTOM_HEIGHT
        sidebar = {'x': frame['right'] - PROCESS_SIDEBAR_WIDTH, 'y': frame['top'],
                   'w': PROCESS_SIDEBAR_WIDTH, 'h': band_top - frame['top']}
        notes_w = max(80.0, sidebar['x'] - frame['left'] - PROCESS_BLOCK_HEIGHT * 5.2 - 18.0)
        parts_list = {'x': sidebar['x'] - 8.0 - PROCESS_BLOCK_HEIGHT * 4.6,
                      'y': band_top - PROCESS_BLOCK_HEIGHT - 2.0,
                      'w': PROCESS_BLOCK_HEIGHT * 4.6, 'h': PROCESS_BLOCK_HEIGHT}
        notes = {'x': frame['left'] + 6.0, 'y': band_top - PROCESS_BLOCK_HEIGHT - 2.0,
                 'w': notes_w, 'h': PROCESS_BLOCK_HEIGHT}
        title = {'x': frame['left'], 'y': band_top,
                 'w': frame['right'] - frame['left'], 'h': PROCESS_BOTTOM_HEIGHT}
        area = {'left': frame['left'] + 8.0, 'right': sidebar['x'] - 8.0,
                'top': frame['top'] + 8.0, 'bottom': band_top - PROCESS_BLOCK_HEIGHT - 8.0}
        return {
            'width': width, 'height': height, 'frame': frame, 'title': title,
            'notes': notes, 'area': area, 'binding': True,
            'parts_list': parts_list, 'template': template,
            'sidebar': {'x': sidebar['x'], 'y': sidebar['y'], 'w': sidebar['w'], 'h': sidebar['h']},
            'zone_columns': 0, 'zone_rows': 0,
        }
    width, height = paper_size(paper, orientation)
    if KERNEL_TEMPLATE_SHEET is not None and TEXT_METRICS is not None:
        lines = notes_lines(notes_meta) if notes_meta else None
        tpl = KERNEL_TEMPLATE_SHEET(paper, orientation, template='part', notes_lines=lines,
                                    heading='技术要求 / NOTES', notes_base_size=2.6,
                                    title_height=TITLE_BLOCK_HEIGHT, metrics=TEXT_METRICS)
        def to_frame(rect):
            return {'left': rect.left, 'top': height - rect.top, 'right': rect.right,
                    'bottom': height - rect.bottom, 'w': rect.width, 'h': rect.height}
        def to_box(rect):
            return {'x': rect.left, 'y': height - rect.top, 'w': rect.width, 'h': rect.height}
        zone = KERNEL_ZONE_LAYOUT(tpl, TEXT_METRICS) if KERNEL_ZONE_LAYOUT is not None else None
        zone_lines = []
        zone_texts = []
        if zone:
            for x1, y1, x2, y2 in zone.get('lines') or []:
                zone_lines.append((x1, height - y1, x2, height - y2))
            for text in zone.get('texts') or []:
                item = dict(text)
                item['y'] = height - float(item['y'])
                zone_texts.append(item)
        return {
            'width': width, 'height': height,
            'frame': to_frame(tpl['frame']),
            'outer': to_frame(tpl['outer']),
            'title': to_box(tpl['title']),
            'notes': to_box(tpl['notes']),
            'area': {'left': tpl['content'].left, 'right': tpl['content'].right,
                     'top': height - tpl['content'].top, 'bottom': height - tpl['content'].bottom},
            'binding': bool(tpl.get('binding')),
            'template': 'part', 'notes_above': bool(tpl.get('notesAbove')),
            'zone_columns': tpl['zoneColumns'], 'zone_rows': tpl['zoneRows'],
            'zone_lines': zone_lines, 'zone_texts': zone_texts,
            'template_warnings': list(tpl.get('warnings') or []),
        }
    left_margin = 25.0
    binding = True
    if width - left_margin - 10.0 < TITLE_BLOCK_WIDTH + 4.0:
        binding = False
        left_margin = 20.0 if paper in ('A0', 'A1') else 10.0
    frame = {'left': left_margin, 'top': 10.0, 'right': width - 10.0, 'bottom': height - 10.0}
    frame_w = frame['right'] - frame['left']
    frame_h = frame['bottom'] - frame['top']
    tb_w = min(TITLE_BLOCK_WIDTH, frame_w)
    tb_h = TITLE_BLOCK_HEIGHT * (tb_w / TITLE_BLOCK_WIDTH)
    title = {'x': frame['right'] - tb_w, 'y': frame['bottom'] - tb_h, 'w': tb_w, 'h': tb_h}
    side_w = title['x'] - frame['left'] - 6.0
    if side_w >= 62.0:
        notes = {'x': frame['left'], 'y': title['y'], 'w': side_w, 'h': tb_h}
    else:
        notes_h = 30.0 if tb_h >= 50.0 else 26.0
        notes = {'x': frame['left'], 'y': title['y'] - notes_h - 4.0, 'w': frame_w, 'h': notes_h}
    area = {
        'left': frame['left'] + 8.0,
        'right': frame['right'] - 8.0,
        'top': frame['top'] + HEADER_BAND + 4.0,
        'bottom': min(title['y'], notes['y']) - 8.0,
    }
    return {
        'width': width, 'height': height, 'frame': frame, 'title': title,
        'notes': notes, 'area': area, 'binding': binding,
        'zone_columns': zone_count(frame_w), 'zone_rows': zone_count(frame_h),
    }


def pages_fit(pages, ratio, paper, orientation, template=None, notes_meta=None, extents=None):
    sheet = sheet_geometry(paper, orientation, template, notes_meta)
    area = sheet['area']
    area_w = area['right'] - area['left']
    area_h = area['bottom'] - area['top']
    for page in pages:
        laid = layout_page_groups(page, ratio, extents)
        laid = [group for group in laid if group]
        if not laid:
            continue
        metrics = page_metrics(laid)
        if metrics['width'] > area_w + 0.4 or metrics['height'] > area_h + 0.4:
            return False
    return True


def exact_fit_ratio(pages, paper, orientation, preferred, template=None, notes_meta=None, extents=None):
    low, high = 0.0002, max(0.0002, preferred)
    if pages_fit(pages, high, paper, orientation, template, notes_meta, extents):
        return high
    if not pages_fit(pages, low, paper, orientation, template, notes_meta, extents):
        return low
    for _ in range(44):
        mid = (low + high) / 2.0
        if pages_fit(pages, mid, paper, orientation, template, notes_meta, extents):
            low = mid
        else:
            high = mid
    return math.floor(low * 1000.0) / 1000.0


def choose_page_setup(pages, request, warnings, notes_meta=None, extents=None):
    orientation = str(request.get('orientation') or 'landscape').lower()
    if orientation not in ('landscape', 'portrait'):
        orientation = 'landscape'
    paper_arg = parse_paper(request.get('paper'))
    if paper_arg is None:
        fail('图幅设置无效；可选自动、A4、A3、A2、A1 或 A0')
    preferred = parse_ratio(request.get('drawingScale'))
    explicit_scale = preferred is not None
    if preferred is None:
        preferred = parse_ratio(request.get('scale'))
        explicit_scale = preferred is not None and preferred != 1.0
    if preferred is None or not math.isfinite(preferred) or preferred <= 0:
        preferred = 1.0
    preferred = max(0.002, min(100.0, float(preferred)))
    template = str(request.get('template') or '').strip().lower()
    if template in COMPANY_TEMPLATES or template == 'process':
        paper = 'A3'
        orientation = 'landscape'
        explicit_scale = template in COMPANY_TEMPLATES

    # 六视图/装配图纸需要给标签和标题栏留空间。自动从 A3 起排，
    # 而不是把产品缩到 A4；常见的 1-3 视图零件图仍用 A4。
    view_count = 0
    for page in pages:
        for group in page.get('groups', []):
            view_count += len(group.get('views', []))
    large_sheet = str(request.get('sheet') or 'views') in ('six', 'parts', 'combined') or view_count >= 4
    if paper_arg == 'auto':
        # 常见零件图在 A4/A3 间选最小图幅；六视图/多零件/装配图从 A2/A1 起。
        # 只有连 1:5 都放不下时才继续换大图幅，避免普通零件直接跳到 A1/A0。
        primary = 'A2' if large_sheet else 'A4'
        secondary = 'A1' if large_sheet else 'A3'
        paper = secondary
        if pages_fit(pages, preferred, primary, orientation, template, notes_meta, extents):
            paper = primary
        elif pages_fit(pages, preferred, secondary, orientation, template, notes_meta, extents):
            paper = secondary
        else:
            order = ['A4', 'A3', 'A2', 'A1', 'A0']
            start = max(order.index(secondary), order.index(primary))
            if not pages_fit(pages, 0.2, secondary, orientation, template, notes_meta, extents):
                for candidate in order[start + 1:]:
                    if pages_fit(pages, 0.2, candidate, orientation, template, notes_meta, extents):
                        paper = candidate
                        break
    else:
        paper = paper_arg
    if template in COMPANY_TEMPLATES:
        paper = 'A3'
        orientation = 'landscape'

    if pages_fit(pages, preferred, paper, orientation, template, notes_meta, extents):
        # 没有显式比例时，利用图纸余量，而不是把 1:1 的小产品留在 A3/A2 大图框中央。
        # 限制自动放大倍数，避免小零件变成示意图。
        if not explicit_scale and preferred < 5.0:
            for ratio in (5.0, 2.0):
                if ratio <= preferred + 1e-9:
                    continue
                if pages_fit(pages, ratio, paper, orientation, template, notes_meta, extents):
                    return paper, orientation, ratio
        return paper, orientation, preferred

    chosen = None
    for ratio in STANDARD_RATIOS:
        if ratio >= preferred - 1e-9:
            continue
        if pages_fit(pages, ratio, paper, orientation, template, notes_meta, extents):
            chosen = ratio
            break
    if chosen is None:
        chosen = exact_fit_ratio(pages, paper, orientation, preferred, template, notes_meta, extents)
    if chosen <= 0.0003:
        fail('视图过多或过大，无法排入 ' + paper + ' 图纸；请减少视图或改用更大图幅')
    if abs(chosen - preferred) > 1e-9:
        warnings.append('图纸比例由 ' + scale_label(preferred) + ' 自动调整为 ' + scale_label(chosen)
                        + ' 以排入 ' + paper + ' 图幅' + ('（指定 drawingScale 已生效但需缩放）' if explicit_scale else ''))
    return paper, orientation, chosen


# 图纸绘制
def draw_frame(drawing, sheet):
    if sheet.get('zone_lines') is not None and sheet.get('outer'):
        outer = sheet['outer']
        frame = sheet['frame']
        drawing.rect(outer['left'], outer['top'], outer['right'] - outer['left'],
                     outer['bottom'] - outer['top'], layer='FRAME', line_width=0.25)
        drawing.rect(frame['left'], frame['top'], frame['right'] - frame['left'],
                     frame['bottom'] - frame['top'], layer='FRAME', line_width=0.7)
        for x1, y1, x2, y2 in sheet.get('zone_lines') or []:
            drawing.line([(x1, y1), (x2, y2)], layer='FRAME', width=0.35)
        for item in sheet.get('zone_texts') or []:
            drawing.text(item['x'], item['y'], item['text'], size=item.get('size', 2.4),
                         anchor=item.get('anchor', 'middle'), layer='ZONE',
                         prefer_ascii=bool(item.get('prefer_ascii')))
        return
    frame = sheet['frame']
    width = sheet['width']
    height = sheet['height']
    drawing.rect(frame['left'], frame['top'], frame['right'] - frame['left'],
                 frame['bottom'] - frame['top'], layer='FRAME', line_width=0.7)
    span_x = frame['right'] - frame['left']
    span_y = frame['bottom'] - frame['top']
    cols = sheet['zone_columns']
    rows = sheet['zone_rows']
    letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
    company = sheet.get('template') in COMPANY_TEMPLATES
    tick = 5.0
    # 标题栏占用的底部分区不画分区号与刻线，避免压住栏内文字
    title_left = sheet['title']['x'] - 2.0
    title_right = sheet['title']['x'] + sheet['title']['w'] + 2.0
    for index in range(1, cols):
        x = frame['left'] + span_x * index / float(cols)
        drawing.line([(x, frame['top']), (x, frame['top'] - tick)], layer='FRAME', width=0.35)
        if not (title_left <= x <= title_right):
            drawing.line([(x, frame['bottom']), (x, frame['bottom'] + tick)], layer='FRAME', width=0.35)
    for index in range(cols):
        cx = frame['left'] + span_x * (index + 0.5) / float(cols)
        letter = (str(index + 1) if company else (letters[index] if index < len(letters) else str(index + 1)))
        drawing.text(cx, frame['top'] - 2.2, letter, size=3.2, anchor='middle', layer='ZONE',
                     prefer_ascii=True)
        if not (title_left <= cx <= title_right):
            drawing.text(cx, frame['bottom'] + 4.6, letter, size=3.2, anchor='middle', layer='ZONE',
                         prefer_ascii=True)
    for index in range(1, rows):
        y = frame['top'] + span_y * index / float(rows)
        drawing.line([(frame['left'], y), (frame['left'] - tick, y)], layer='FRAME', width=0.35)
        drawing.line([(frame['right'], y), (frame['right'] + tick, y)], layer='FRAME', width=0.35)
    for index in range(rows):
        cy = frame['top'] + span_y * (index + 0.5) / float(rows)
        side = letters[index] if (company and index < len(letters)) else str(index + 1)
        drawing.text(frame['left'] - 6.0, cy + 1.1, side, size=3.2, anchor='middle',
                     layer='ZONE', prefer_ascii=True)
        drawing.text(frame['right'] + 6.0, cy + 1.1, side, size=3.2, anchor='middle',
                     layer='ZONE', prefer_ascii=True)
    mid_x = (frame['left'] + frame['right']) / 2.0
    mid_y = (frame['top'] + frame['bottom']) / 2.0
    for points in (
        [(mid_x, 0.8), (mid_x, 5.8)],
        [(mid_x, height - 5.8), (mid_x, height - 0.8)],
        [(0.8, mid_y), (5.8, mid_y)],
        [(width - 5.8, mid_y), (width - 0.8, mid_y)],
    ):
        drawing.line(points, layer='FRAME', width=0.7)


def cellValue(drawing, x, y, width, height, label, value, value_size=3.8, bold=False, ascii_value=None):
    """
    标题栏单元格：上方小号灰标签，基线上是值
    """
    inner = 1.6
    max_w = max(4.0, width - inner * 2.0)
    label_size = 3.0 if height >= 18.0 else 2.5
    drawing.text(x + inner, y + 3.6, ellipsize(label, max_w, label_size), size=label_size,
                 layer='TEXT', color=(107, 114, 128), ascii_value=label, prefer_ascii=True)
    value = '' if value is None else str(value)
    if not value:
        return
    size = max(2.0, fit_text_size(value, max_w, value_size))
    text = ellipsize(value, max_w, size, bold)
    while text != value and size > 2.2:
        size = round(size - 0.2, 2)
        text = ellipsize(value, max_w, size, bold)
    if not text:
        return
    drawing.text(x + inner, y + height - 2.4, text, size=size,
                 weight='bold' if bold else 'normal', layer='TEXT', ascii_value=ascii_value)



def normalize_process_flow(raw, warnings):
    """
    工序流程：字符串或 {name, code} 对象数组，坏条目只警告
    """
    if raw is None or raw == '':
        return []
    if isinstance(raw, str):
        raw = [raw]
    if not isinstance(raw, (list, tuple)):
        warnings.append('工序流程格式不正确，已忽略')
        return []
    entries = []
    for position, item in enumerate(raw):
        if isinstance(item, dict):
            name = str(item.get('name') or item.get('label') or '').strip()
            code = str(item.get('code') or '').strip()
            text = (name + ' (' + code + ')') if name and code else (name or code)
        else:
            text = str(item or '').strip()
        if not text:
            warnings.append('第 %d 项工序为空，已跳过' % (position + 1))
            continue
        entries.append(text)
    return entries[:6]


def normalize_parts_list(raw, warnings):
    """
    校验 host 提供的明细栏行（装配 BOM）
    """
    rows = []
    if not isinstance(raw, list):
        return rows
    for index, item in enumerate(raw[:14]):
        if not isinstance(item, dict):
            continue
        name = str(item.get('name') or '').strip()
        if not name:
            continue
        rows.append({
            'no': str(item.get('no') if item.get('no') is not None else index + 1),
            'code': str(item.get('code') or ''),
            'name': name,
            'qty': str(item.get('qty') if item.get('qty') is not None else 1),
            'material': str(item.get('material') or ''),
            'unit_weight': str(item.get('unitWeight') or ''),
            'total_weight': str(item.get('totalWeight') or ''),
            'note': str(item.get('note') or ''),
        })
    return rows


PARTS_LIST_COLUMNS = (
    ('序号', 9.0, 'middle'), ('代号', 29.0, 'start'), ('名称', 35.0, 'start'),
    ('数量', 9.0, 'middle'), ('材料', 17.0, 'start'),
    ('单件重量', 14.0, 'middle'), ('总计', 14.0, 'middle'),
)


def draw_parts_list_00(drawing, sheet, meta):
    """
    按 PDF 1:1 实测的 00-00 明细栏：14 mm 双层表头，行从下往上排；
    标题栏上方最多 3 行，第 4-7 行放在其左侧块内（4 x 7 mm）。小装配只画用到的行
    """
    rows = meta.get('parts_list') or []
    col_x = (0.0, 8.0, 48.0, 92.0, 100.0, 138.0, 148.0, 160.0, 180.0)
    value_dx = (1.7, 9.7, 49.6, 93.6, 101.6, 139.6, 149.6, 161.6)
    row_h = 7.0
    header_h = 14.0

    def draw_rows(x0, y0, count, first_row):
        width = 180.0
        for index in range(count + 1):
            drawing.line([(x0, y0 + row_h * index), (x0 + width, y0 + row_h * index)],
                         layer='TITLE', width=0.35)
        for offset in col_x:
            drawing.line([(x0 + offset, y0), (x0 + offset, y0 + row_h * count)],
                         layer='TITLE', width=0.35)
        for index in range(count):
            row_number = first_row + (count - 1 - index)
            if row_number < 1 or row_number > len(rows):
                continue
            row = rows[row_number - 1]
            values = [row['no'], row['code'], row['name'], row['qty'], row['material'],
                      row['unit_weight'], row['total_weight'], row['note']]
            for cell, value in enumerate(values):
                if not value:
                    continue
                y = y0 + row_h * index + row_h - 1.8
                width = col_x[cell + 1] - col_x[cell] - 1.8
                if cell in (5, 6):
                    # 重量列很窄；数字在 2.2 mm 下仍可读
                    size = 2.2
                    text = str(value)
                else:
                    size = max(2.2, fit_text_size(str(value), width, 4.6))
                    text = ellipsize(str(value), width, size)
                drawing.text(x0 + value_dx[cell], y, text, size=size, layer='TEXT',
                             prefer_ascii=not any(ord(ch) > 127 for ch in str(value)))

    def draw_header(x0, y0):
        for offset in col_x[1:-1]:
            drawing.line([(x0 + offset, y0), (x0 + offset, y0 + header_h)], layer='TITLE', width=0.35)
        drawing.line([(x0 + 138.0, y0 + 7.0), (x0 + 160.0, y0 + 7.0)], layer='TITLE', width=0.35)
        centers = ((4.0, '序号', 2.8, 2.0), (28.0, '代号', 3.8, 2.0), (70.0, '名称', 3.8, 2.0),
                   (96.0, '数量', 2.8, 2.0), (119.0, '材料', 3.6, 2.0),
                   (143.0, '单件', 2.4, 1.5), (154.0, '总计', 2.4, 1.5),
                   (149.0, '重量', 2.6, 8.5), (170.0, '备注', 3.6, 2.0))
        for center, label, size, dy in centers:
            drawing.text(x0 + center, y0 + dy + 4.0, label, size=size, anchor='middle', layer='TEXT')

    total = len(rows)
    right_count = min(3, max(1, total))
    right_top = 236.3 - header_h - row_h * right_count
    draw_rows(235.0, right_top, right_count, 1)
    draw_header(235.0, 236.3 - header_h)
    if total > 3:
        left_count = min(4, total - 3)
        left_top = 292.4 - row_h * left_count
        draw_rows(55.0, left_top, left_count, 4)


def draw_title_block_00(drawing, sheet, meta):
    """
    按 00-00 总成图 PDF 1:1 实测的公司标题栏（180 x 56 mm）
    """
    x0, y0, width, height = sheet['title']['x'], sheet['title']['y'], sheet['title']['w'], sheet['title']['h']
    drawing.rect(x0, y0, width, height, layer='TITLE', line_width=0.6)
    for y, xa, xb in ((243.3, 235, 315), (250.4, 235, 315), (254.4, 365, 415),
                      (257.3, 235, 315), (264.3, 235, 365), (271.4, 235, 315), (274.3, 315, 365),
                      (274.3, 365, 415), (278.3, 235, 315), (283.3, 315, 365), (285.4, 235, 315)):
        drawing.line([(xa, y), (xb, y)], layer='TITLE', width=0.35)
    for x, ya, yb in ((245.0, 236.3, 264.3), (247.0, 264.3, 292.4),
                      (254.9, 236.3, 264.3), (258.9, 264.3, 292.4), (270.9, 236.3, 264.3),
                      (274.9, 264.3, 292.4), (286.9, 236.3, 292.4), (299.0, 236.3, 264.3),
                      (299.0, 264.3, 292.4), (315.0, 236.3, 292.4), (340.9, 264.3, 292.4),
                      (353.0, 264.3, 283.3), (365.0, 236.3, 292.4)):
        drawing.line([(x, ya), (x, yb)], layer='TITLE', width=0.35)
    labels = (
        (240.0, 259.2, 2.8, '标记'), (250.0, 259.2, 2.8, '处数'), (262.5, 259.2, 2.8, '分区'),
        (279.0, 259.4, 2.2, '更改文件号'), (293.0, 259.2, 2.6, '签名'), (307.0, 259.4, 2.4, '年、月、日'),
        (238.5, 266.2, 3.4, '设计'), (238.5, 273.2, 3.4, '校对'), (238.5, 280.2, 3.4, '审核'),
        (238.5, 287.3, 3.4, '工艺'), (277.0, 287.3, 3.4, '批准'), (277.5, 266.2, 3.4, '标准化'),
        (328.0, 267.7, 2.6, '阶段标记'), (347.0, 267.7, 2.6, '重量'), (359.0, 267.7, 2.6, '比例'),
        (321.5, 286.2, 2.8, '共'), (334.0, 286.2, 2.8, '张'), (343.2, 286.2, 2.8, '第'),
        (357.0, 286.2, 2.8, '张'), (240.0, 251.5, 3.0, 'A/0'), (328.0, 277.5, 2.8, 'A/0'),
    )
    for x, y, size, text in labels:
        drawing.text(x, y + size, text, size=size, anchor='middle', layer='TEXT')
    company = str(meta.get('company') or COMPANY_NAME)
    drawing.text(390.0, 248.0, ellipsize(company, 44.0, 2.9), size=2.9, anchor='middle', layer='TEXT')
    drawing.text(390.0, 261.5, str(meta.get('drawing_type') or '总成图'), size=5.0, anchor='middle', layer='TEXT')
    subtitle = str(meta.get('subtitle') or '')
    if subtitle:
        drawing.text(390.0, 271.5, ellipsize(subtitle, 42.0, 3.2), size=3.2, anchor='middle', layer='TEXT')
    drawing.text(390.0, 285.5, ellipsize(str(meta.get('drawing_number') or ''), 42.0, 3.8),
                 size=3.8, anchor='middle', layer='TEXT', prefer_ascii=True)
    values = (
        (248.0, 270.4, meta.get('designer', '')),
        (248.0, 277.4, meta.get('checker', '')),
        (248.0, 291.5, meta.get('process', '')),
        (288.0, 291.5, meta.get('approver', '')),
        (290.0, 270.4, meta.get('standardizer', '')),
        (326.8, 289.6, str(meta.get('sheet_total', 1))),
        (351.5, 289.6, str(meta.get('sheet_index', 1))),
    )
    for x, y, value in values:
        if value:
            drawing.text(x, y, ellipsize(str(value), 20.0, 3.4), size=3.4, layer='TEXT')
    if meta.get('drawing_scale'):
        drawing.text(359.0, 281.0, str(meta['drawing_scale']), size=3.2, anchor='middle', layer='TEXT', prefer_ascii=True)
    if meta.get('weight'):
        weight_text = str(meta['weight'])
        if len(weight_text) <= 8:
            drawing.text(342.6, 278.8, weight_text, size=2.6, layer='TEXT', prefer_ascii=True)


def draw_title_block(drawing, sheet, meta):
    """
    GB/T 10609.1 标题栏：优先共享排版内核，缺失时退回本文件实现
    """
    if kernel_layout_available():
        tb = sheet['title']
        layout = KERNEL_TITLE(tb['x'], drawing.height - (tb['y'] + tb['h']),
                              tb['w'], tb['h'], kernel_meta_from(meta),
                              metrics=TEXT_METRICS)
        emit_kernel_layout(drawing, layout, drawing.height)
        warnings = getattr(drawing, 'layout_warnings', None)
        if warnings is None:
            warnings = []
            drawing.layout_warnings = warnings
        warnings.extend(layout.get('warnings') or [])
        return
    draw_title_block_legacy(drawing, sheet, meta)


def draw_title_block_legacy(drawing, sheet, meta):
    """
    GB/T 10609.1 标题栏：180 x 56 mm，右下角，四行各 14 mm
    """
    tb = sheet['title']
    x0, y0, width, height = tb['x'], tb['y'], tb['w'], tb['h']
    drawing.rect(x0, y0, width, height, layer='TITLE', line_width=0.5)
    row = height / 4.0
    for index in (1, 2, 3):
        drawing.line([(x0, y0 + row * index), (x0 + width, y0 + row * index)], layer='TITLE',
                     width=0.35)

    name_w = width * 0.58
    cellValue(drawing, x0, y0, name_w, row, '名称 / TITLE', meta.get('title', ''), 7.4, bold=True,
          ascii_value=meta.get('title_ascii'))
    drawing.line([(x0 + name_w, y0), (x0 + name_w, y0 + row)], layer='TITLE', width=0.35)
    cellValue(drawing, x0 + name_w, y0, width - name_w, row, '图样代号 / DWG NO',
          meta.get('drawing_number', ''), 5.0)

    def row_cells(top, cells):
        cursor = x0
        for fraction, label, value, value_size in cells:
            cell_w = width * fraction
            drawing.line([(cursor, top), (cursor, top + row)], layer='TITLE', width=0.35)
            cellValue(drawing, cursor, top, cell_w, row, label, value, value_size)
            cursor += cell_w

    row_cells(y0 + row, [
        (0.16, '设计 / DESIGN', meta.get('designer', ''), 3.6),
        (0.16, '审核 / CHECK', meta.get('checker', ''), 3.6),
        (0.16, '工艺 / PROCESS', meta.get('process', ''), 3.6),
        (0.16, '标准化 / STD', meta.get('standardizer', ''), 3.6),
        (0.16, '批准 / APPROVE', meta.get('approver', ''), 3.6),
        (0.20, '日期 / DATE', meta.get('date', ''), 3.6),
    ])
    row_cells(y0 + row * 2, [
        (0.34, '材料 / MATERIAL', meta.get('material', ''), 3.6),
        (0.14, '重量 / WEIGHT', meta.get('weight', ''), 3.6),
        (0.18, '比例 / SCALE', meta.get('drawing_scale', ''), 4.0),
        (0.17, '共 张 / TOTAL', str(meta.get('sheet_total', 1)), 3.6),
        (0.17, '第 张 / SHEET', str(meta.get('sheet_index', 1)), 3.6),
    ])
    row_cells(y0 + row * 3, [
        (0.58, '单位名称 / COMPANY', meta.get('company', 'iuniva'), 4.0),
        (0.22, '阶段标记 / STAGE', meta.get('stage', ''), 3.6),
        (0.20, '版本 / REV', meta.get('revision', ''), 3.6),
    ])


def process_cell(drawing, x, y, width, height, label, value, label_size=1.9, value_size=2.8, bold=False):
    """
    工序指导书模板的小格：上标签、下值
    """
    drawing.rect(x, y, width, height, layer='TITLE')
    if label:
        drawing.text(x + 1.0, y + label_size + 0.7,
                     ellipsize(label, max(2.0, width - 2.0), label_size),
                     size=label_size, layer='TEXT')
        drawing.text(x + 1.0, y + height - 1.4,
                     ellipsize(str(value or ''), max(2.0, width - 2.0), value_size),
                     size=value_size, weight='bold' if bold else 'normal', layer='TEXT')
    else:
        drawing.text(x + 1.0, y + height / 2.0 + value_size * 0.35,
                     ellipsize(str(value or ''), max(2.0, width - 2.0), value_size),
                     size=value_size, layer='TEXT')


def process_bom_rows(meta, limit=5):
    """
    BOM 行：按零件种类归并，重复实例记数量
    """
    parts = meta.get('parts') or []
    rows = []
    lookup = {}
    for index, part in enumerate(parts):
        key = balloon_part_key(part, index)
        if key in lookup:
            lookup[key]['qty'] += 1
            continue
        row = {
            'index': len(rows) + 1,
            'name': key,
            'code': str(part.get('code') or part.get('partNumber') or part.get('part_number') or ''),
            'qty': 1,
            'note': str(part.get('note') or ''),
        }
        lookup[key] = row
        rows.append(row)
    return rows[:limit]


def draw_process_template(drawing, sheet, meta):
    """
    工序指导书模板：参考客户 01-CR003000-A05 图纸的右侧工序栏 + 底部标题带

    大图区放视图/气泡；底部是公司、编制/审核/批准、零件信息与比例/页次；
    右侧是样品/量产、工序流程、一般公差、用量与单位；BOM 与技术要求压在
    底部标题带上方，占用区域在 sheet['parts_list'] / sheet['notes'] 中登记
    """
    frame = sheet['frame']
    band = sheet['title']
    sidebar = sheet['sidebar']
    # 图框与分区线
    drawing.rect(frame['left'], frame['top'], frame['right'] - frame['left'],
                 frame['bottom'] - frame['top'], layer='FRAME', line_width=0.7)
    drawing.line([(sidebar['x'], sidebar['y']), (sidebar['x'], frame['bottom'])], layer='FRAME', width=0.6)
    drawing.line([(frame['left'], band['y']), (frame['right'], band['y'])], layer='FRAME', width=0.6)
    scale_text = str(meta.get('drawing_scale') or '')
    projection = '第三角' if 'THIRD' in str(meta.get('projection') or '').upper() else '第一角'
    company = str(meta.get('company') or 'iuniva')
    part_name = str(meta.get('title') or meta.get('source_name') or '-')
    part_number = str(meta.get('drawing_number') or '-')
    revision = str(meta.get('revision') or 'A')
    material = str(meta.get('material') or '')
    date_value = str(meta.get('date') or '')
    prepared = str(meta.get('prepared_by') or meta.get('designer') or '')
    verified = str(meta.get('verified_by') or meta.get('checker') or '')
    approved = str(meta.get('approved_by') or meta.get('approver') or '')
    sheet_index = int(meta.get('sheet_index') or 1)
    sheet_total = int(meta.get('sheet_total') or 1)
    rows = process_bom_rows(meta)
    processes = meta.get('process_flow') or PROCESS_DEFAULT_FLOW

    # 底部标题带：公司 / 编制审核 / 零件信息 / 工序与比例
    x0 = frame['left'] + 4.0
    y0 = band['y']
    company_width = 96.0
    logo_x = x0 + 3.0
    drawing.line([(logo_x, y0 + 27.0), (logo_x + 12.0, y0 + 11.0)], layer='FRAME', width=2.0)
    drawing.line([(logo_x + 5.0, y0 + 27.0), (logo_x + 17.0, y0 + 11.0)], layer='FRAME', width=2.0)
    drawing.text(x0 + 23.0, y0 + 19.0, ellipsize(company, company_width - 26.0, 4.2),
                 size=4.2, weight='bold', layer='TEXT')
    drawing.text(x0 + 23.0, y0 + 30.0, '工序指导书', size=5.6, weight='bold', layer='TEXT')
    drawing.line([(x0 + company_width, y0), (x0 + company_width, frame['bottom'])], layer='TITLE', width=0.4)

    block_x = x0 + company_width + 2.0
    process_cell(drawing, block_x, y0, 64.0, band['h'] / 3.0,
                 '编制 / 日期 Prepared by/Date', (prepared + '  ' + date_value).strip(), value_size=2.6)
    process_cell(drawing, block_x, y0 + band['h'] / 3.0, 64.0, band['h'] / 3.0,
                 '审核 / 日期 Verified by/Date', (verified + '  ' + date_value).strip(), value_size=2.6)
    process_cell(drawing, block_x, y0 + band['h'] * 2.0 / 3.0, 64.0, band['h'] / 3.0,
                 '批准 / 日期 Approved by/Date', (approved + '  ' + date_value).strip(), value_size=2.6)

    part_x = block_x + 64.0
    part_w = 92.0
    process_cell(drawing, part_x, y0, part_w, band['h'] / 3.0,
                 '零件名称 Part Name', part_name, value_size=3.0, bold=True)
    process_cell(drawing, part_x, y0 + band['h'] / 3.0, part_w, band['h'] / 3.0,
                 '料号/版本 Part Number/Rev', part_number + ' / ' + revision, value_size=2.6)
    process_cell(drawing, part_x, y0 + band['h'] * 2.0 / 3.0, part_w, band['h'] / 3.0,
                 'ERP 物料编码 ERP Material Code', part_number, value_size=2.6)

    right_x = part_x + part_w
    right_w = frame['right'] - 2.0 - right_x
    cell_w = right_w / 3.0
    cell_h = band['h'] / 3.0
    process_cell(drawing, right_x, y0, cell_w, cell_h, '工序名 Process name', str(processes[0] if processes else ''), value_size=2.5)
    process_cell(drawing, right_x + cell_w, y0, cell_w, cell_h, '材质/规范 Material/Spec', material, value_size=2.5)
    process_cell(drawing, right_x + cell_w * 2.0, y0, cell_w, cell_h, '夹具编码 Mould Code', '-', value_size=2.5)
    process_cell(drawing, right_x, y0 + cell_h, cell_w, cell_h, '比例 SCALE', scale_text, value_size=3.0, bold=True)
    process_cell(drawing, right_x + cell_w, y0 + cell_h, cell_w, cell_h, '投影法 Projection', projection, value_size=2.6)
    process_cell(drawing, right_x + cell_w * 2.0, y0 + cell_h, cell_w, cell_h, '页次 Sheet', '%d of %d' % (sheet_index, sheet_total), value_size=2.6)
    process_cell(drawing, right_x, y0 + cell_h * 2.0, cell_w, cell_h, '用量 QTY', '1 PCS/UNIT', value_size=2.5)
    process_cell(drawing, right_x + cell_w, y0 + cell_h * 2.0, cell_w, cell_h, '单位 Unit', 'MM', value_size=2.6)
    process_cell(drawing, right_x + cell_w * 2.0, y0 + cell_h * 2.0, cell_w, cell_h, '工序版本 Process Rev', revision, value_size=2.6)

    # 右侧工序栏
    sx, sy, sw, sh = sidebar['x'], sidebar['y'], sidebar['w'], sidebar['h']
    drawing.rect(sx, sy, sw, sh, layer='FRAME', line_width=0.6)
    top_cell_h = 9.0
    process_cell(drawing, sx, sy, sw / 2.0, top_cell_h, '样品 S P', '', value_size=2.4)
    process_cell(drawing, sx + sw / 2.0, sy, sw / 2.0, top_cell_h, '量产 M P', '', value_size=2.4)
    drawing.rect(sx + sw / 2.0 + 10.0, sy + 2.2, 3.4, 3.4, layer='TITLE')
    drawing.rect(sx + 10.0, sy + 2.2, 3.4, 3.4, layer='TITLE')
    process_cell(drawing, sx, sy + top_cell_h, sw, top_cell_h, '工序版本 Process Rev', revision, value_size=2.8)
    flow_top = sy + top_cell_h * 2.0 + 4.0
    flow_count = max(1, min(6, len(processes)))
    flow_gap = 4.0
    flow_h = 8.0
    available = max(20.0, band['y'] - flow_top - 100.0)
    if flow_count * (flow_h + flow_gap) > available:
        flow_h = max(5.0, (available - flow_gap * flow_count) / flow_count)
    for index, step in enumerate(processes[:flow_count]):
        box_y = flow_top + index * (flow_h + flow_gap)
        drawing.rect(sx + 5.0, box_y, sw - 10.0, flow_h, layer='TITLE')
        drawing.text(sx + sw / 2.0, box_y + flow_h / 2.0 + 0.9,
                     ellipsize(step, sw - 14.0, 2.6), size=2.6, anchor='middle', layer='TEXT')
        if index < flow_count - 1:
            arrow_y = box_y + flow_h
            drawing.line([(sx + sw / 2.0, arrow_y), (sx + sw / 2.0, arrow_y + flow_gap)], layer='TITLE')
            drawing.line([(sx + sw / 2.0 - 1.6, arrow_y + flow_gap - 1.6),
                          (sx + sw / 2.0, arrow_y + flow_gap),
                          (sx + sw / 2.0 + 1.6, arrow_y + flow_gap - 1.6)], layer='TITLE')
    flow_end = flow_top + flow_count * (flow_h + flow_gap)

    # 一般公差
    tolerance_top = flow_end + 5.0
    tolerance_bottom = band['y'] - 5.0 * 7.0 - 2.0
    if tolerance_bottom - tolerance_top > 16.0:
        drawing.rect(sx + 3.0, tolerance_top, sw - 6.0, tolerance_bottom - tolerance_top, layer='TITLE')
        drawing.text(sx + 5.0, tolerance_top + 3.6, '一般公差 Tolerance', size=2.5, weight='bold', layer='TEXT')
        tolerance_lines = [
            '线性: 0.5<X≤6 : ±0.1',
            '6<X≤30 : ±0.2',
            '30<X≤120 : ±0.3',
            '角度 : ±1°',
        ]
        cursor = tolerance_top + 7.0
        for line in tolerance_lines:
            if cursor > tolerance_bottom - 1.0:
                break
            drawing.text(sx + 5.0, cursor, ellipsize(line, sw - 10.0, 2.3), size=2.3, layer='TEXT')
            cursor += 3.2

    # 底部固定行：用量 / 单位 / 比例 / 投影 / 页次
    bottom_rows = [
        ('用量 QTY', '1 PCS/UNIT'),
        ('单位 Unit', 'MM'),
        ('比例 SCALE', scale_text),
        ('投影法 Projection', projection),
        ('页次 Sheet', '%d of %d' % (sheet_index, sheet_total)),
    ]
    row_height = 7.0
    row_y = band['y'] - row_height * len(bottom_rows) - 2.0
    for index, (label, value) in enumerate(bottom_rows):
        cell_y = row_y + index * row_height
        drawing.rect(sx, cell_y, sw, row_height, layer='TITLE')
        drawing.text(sx + 3.0, cell_y + row_height / 2.0 + 0.8, label, size=2.1, layer='TEXT')
        drawing.text(sx + sw - 3.0, cell_y + row_height / 2.0 + 0.8,
                     ellipsize(value, sw / 2.0 - 4.0, 2.6), size=2.6, anchor='end', layer='TEXT')

    # 技术要求
    notes_box = sheet['notes']
    lines = notes_lines(meta)
    drawing.text(notes_box['x'], notes_box['y'] + 3.6, '技术要求：', size=3.0, weight='bold', layer='TEXT')
    cursor = notes_box['y'] + 7.4
    for line in lines[:4]:
        if cursor > notes_box['y'] + notes_box['h'] - 1.0:
            break
        drawing.text(notes_box['x'], cursor, ellipsize(line, notes_box['w'] - 2.0, 2.4),
                     size=2.4, layer='TEXT')
        cursor += 3.4

    # BOM 表
    bom = sheet['parts_list']
    columns = [0.09, 0.40, 0.27, 0.10, 0.14]
    header_h = 6.0
    drawing.rect(bom['x'], bom['y'], bom['w'], bom['h'], layer='TITLE')
    drawing.line([(bom['x'], bom['y'] + header_h), (bom['x'] + bom['w'], bom['y'] + header_h)], layer='TITLE')
    edges = [bom['x']]
    for ratio_value in columns:
        edges.append(edges[-1] + bom['w'] * ratio_value)
    for edge in edges[1:-1]:
        drawing.line([(edge, bom['y']), (edge, bom['y'] + bom['h'])], layer='TITLE')
    headers = ['序号', '名称', 'ERP物料编码', '数量', '备注']
    for index, label in enumerate(headers):
        drawing.text(edges[index] + 1.0, bom['y'] + 4.2,
                     ellipsize(label, max(2.0, edges[index + 1] - edges[index] - 2.0), 2.1),
                     size=2.1, layer='TEXT')
    row_h = (bom['h'] - header_h) / max(1, len(rows))
    for row_index, row in enumerate(rows):
        row_y = bom['y'] + header_h + row_index * row_h
        if row_index > 0:
            drawing.line([(bom['x'], row_y), (bom['x'] + bom['w'], row_y)], layer='TITLE')
        values = [str(row['index']), row['name'], row['code'], str(row['qty']), row['note']]
        for column, value in enumerate(values):
            cell_w = edges[column + 1] - edges[column] - 2.0
            drawing.text(edges[column] + 1.0, row_y + row_h / 2.0 + 0.9,
                         ellipsize(value, max(2.0, cell_w), 2.3), size=2.3, layer='TEXT')
    if not rows:
        drawing.text(bom['x'] + 2.0, bom['y'] + header_h + 4.0, '（无零件明细）', size=2.4, layer='TEXT')


def notes_lines(meta):
    lines = [
        '1. 尺寸单位为毫米（mm），请按标注及模型复核，不得量图取数。',
        '2. ' + ('第一角投影' if 'FIRST' in str(meta.get('projection', '')).upper() else '第三角投影')
        + '（' + str(meta.get('projection', 'THIRD ANGLE PROJECTION')) + '）。',
        '3. 可见轮廓用粗实线，隐藏轮廓用细虚线。',
        '4. 未注公差、圆角、倒角及表面要求由设计方确认。',
        '5. 自动标注为模型名义尺寸，孔深按圆柱段计算，工艺及尺寸链待审签。',
        '6. 源文件 ' + str(meta.get('source_name', '') or '-') + '，按模型消隐投影生成。',
    ]
    if not meta.get('include_hidden', True):
        lines[2] = '3. 可见轮廓用粗实线，隐藏轮廓已省略。'
    if meta.get("image_profile"):
        resolution = meta.get("image_mm_per_pixel")
        source = "（%g mm/像素）" % resolution if resolution else ""
        lines[4] = "5. 图片拟合参考图%s，开口按贯通假设建模。请复核实长、板厚、孔深及槽窗形状。" % source
    parts = meta.get('parts') or []
    if int(meta.get('solid_count') or 0) > 1 and parts:
        groups = []
        seen = set()
        for index, part in enumerate(parts):
            key = balloon_part_key(part, index)
            if key in seen:
                continue
            seen.add(key)
            groups.append(key)
        legend = ['%d %s' % (index + 1, key) for index, key in enumerate(groups[:8])]
        if len(groups) > 8:
            legend.append('… 共 %d 种' % len(groups))
        lines.append('球标 / BALLOONS：' + '；'.join(legend) + '（共 %d 件实体）' % len(parts))
    return lines


def draw_notes(drawing, sheet, meta):
    """
    注释框：优先共享排版内核，缺失时退回本文件实现
    """
    if kernel_layout_available():
        box = sheet['notes']
        layout = KERNEL_NOTES(box['x'], drawing.height - box['y'], box['w'], box['h'],
                              '技术要求 / NOTES', notes_lines(meta),
                              metrics=TEXT_METRICS, base_size=2.6)
        emit_kernel_layout(drawing, layout, drawing.height, line_layer='TITLE',
                           text_layer='TEXT')
        warnings = getattr(drawing, 'layout_warnings', None)
        if warnings is None:
            warnings = []
            drawing.layout_warnings = warnings
        warnings.extend(layout.get('warnings') or [])
        return
    draw_notes_legacy(drawing, sheet, meta)


def draw_notes_legacy(drawing, sheet, meta):
    notes = sheet['notes']
    x0, y0, width, height = notes['x'], notes['y'], notes['w'], notes['h']
    drawing.rect(x0, y0, width, height, layer='TITLE', line_width=0.35)
    inner = 2.2
    max_w = width - inner * 2.0
    heading = '技术要求 / NOTES'
    size = 3.0
    spacing = 5.4
    wrapped = []
    for line in notes_lines(meta):
        wrapped.extend(wrap_text(line, max_w, size))
    while (len(wrapped) + 1) * spacing + 3.0 > height and size > 2.0:
        size = round(size - 0.1, 2)
        spacing = max(3.9, size * 1.9)
        wrapped = []
        for line in notes_lines(meta):
            wrapped.extend(wrap_text(line, max_w, size))
    cursor = y0 + 4.8
    drawing.text(x0 + inner, cursor, ellipsize(heading, max_w, min(3.1, size + 0.3)),
                 size=min(3.1, size + 0.3), weight='bold', layer='TEXT', ascii_value=heading,
                 prefer_ascii=True)
    cursor += spacing
    for line in wrapped:
        if cursor > y0 + height - 1.6:
            break
        drawing.text(x0 + inner, cursor, line, size=size, layer='TEXT', prefer_ascii=True,
                     ascii_value=line)
        cursor += spacing




def record_linear_dimension(drawing, start, p1, p2, base, angle):
    glyphs = drawing.lines[start:]
    text = drawing.texts[-1]
    for item in [*glyphs, text]:
        item['dimension'] = True
    drawing.dimensions.append({'p1': p1, 'p2': p2, 'base': base, 'angle': angle,
                               'glyphs': glyphs, 'text': text})


def dimension_h(drawing, x0, x1, y, label, offset=5.0):
    """
    视图下方的水平总尺寸，带尺寸界线和箭头
    """
    if x1 <= x0:
        return
    start = len(drawing.lines)
    dy = y + offset
    drawing.line([(x0, y), (x0, dy + 2.0)], layer='GUIDE')
    drawing.line([(x1, y), (x1, dy + 2.0)], layer='GUIDE')
    # 尺寸线在文字处断开，避免线从数字下方穿过
    center = (x0 + x1) / 2.0
    half_gap = text_width(label, 2.2) / 2.0 + 0.8
    if x1 - x0 > half_gap * 2.0 + 2.0:
        drawing.line([(x0, dy), (center - half_gap, dy)], layer='GUIDE')
        drawing.line([(center + half_gap, dy), (x1, dy)], layer='GUIDE')
    else:
        drawing.line([(x0, dy), (x1, dy)], layer='GUIDE')
    drawing.line([(x0, dy), (x0 + 2.2, dy - 1.2)], layer='GUIDE')
    drawing.line([(x0, dy), (x0 + 2.2, dy + 1.2)], layer='GUIDE')
    drawing.line([(x1, dy), (x1 - 2.2, dy - 1.2)], layer='GUIDE')
    drawing.line([(x1, dy), (x1 - 2.2, dy + 1.2)], layer='GUIDE')
    drawing.text((x0 + x1) / 2.0, dy - 1.4, label, size=2.2, anchor='middle', layer='TEXT', prefer_ascii=True)
    record_linear_dimension(drawing, start, (x0, y), (x1, y), (x0, dy), 0)


def dimension_v(drawing, x, y0, y1, label, offset=5.0):
    """
    视图左侧的竖直总尺寸
    """
    if y1 <= y0:
        return
    start = len(drawing.lines)
    dx = x - offset
    drawing.line([(x, y0), (dx - 2.0, y0)], layer='GUIDE')
    drawing.line([(x, y1), (dx - 2.0, y1)], layer='GUIDE')
    drawing.line([(dx, y0), (dx, y1)], layer='GUIDE')
    drawing.line([(dx, y0), (dx - 1.2, y0 + 2.2)], layer='GUIDE')
    drawing.line([(dx, y0), (dx + 1.2, y0 + 2.2)], layer='GUIDE')
    drawing.line([(dx, y1), (dx - 1.2, y1 - 2.2)], layer='GUIDE')
    drawing.line([(dx, y1), (dx + 1.2, y1 - 2.2)], layer='GUIDE')
    drawing.text(dx - 1.8, (y0 + y1) / 2.0, label, size=2.2, anchor='middle',
                 layer='TEXT', prefer_ascii=True, rotate=90)
    record_linear_dimension(drawing, start, (x, y1), (x, y0), (dx, y1), 90)


# 特征标注
# 可选的 request['callouts'] 条目指向某个正交视图里的特征（孔、圆角）。
# 坐标是该视图 HLR 投影平面的 u/v 毫米（与投影 bbox、mapped() 闭包同一空间），不是页面毫米。
CALLOUT_TEXT_SIZE = 2.2
CALLOUT_DEFAULT_OFFSET = 8.0
DIMENSION_TEXT_SIZE = 2.2
DIMENSION_DEFAULT_OFFSET = 8.0
DIMENSION_TYPES = ('horizontal', 'vertical')


def callout_point(value):
    """
    两个数字组成的坐标对返回 [x, y]，否则返回 None
    """
    if isinstance(value, (list, tuple)) and len(value) >= 2:
        try:
            x = float(value[0])
            y = float(value[1])
        except (TypeError, ValueError):
            return None
        if math.isfinite(x) and math.isfinite(y):
            return [x, y]
    return None


def parse_part(value):
    """
    归一化可选的 'part' 作用域。

    返回 ``(scope, reason)``。未给作用域时 ``scope`` 为 None；否则是
    ``{'kind': 'index', 'value': int}``（从 1 开始的零件序号）或
    ``{'kind': 'name', 'value': str}``（小写名称片段）。提供的值不可用时，
    ``reason`` 是一段简短的可读说明
    """
    if value is None:
        return None, ''
    if isinstance(value, bool):
        return None, '不支持布尔值'
    if isinstance(value, int):
        if value >= 1:
            return {'kind': 'index', 'value': int(value)}, ''
        return None, '零件序号必须 >= 1'
    if isinstance(value, float):
        if math.isfinite(value) and value == int(value) and value >= 1:
            return {'kind': 'index', 'value': int(value)}, ''
        return None, '零件序号必须是 >= 1 的整数'
    if isinstance(value, str):
        text = value.strip()
        if text == '':
            return None, ''
        if re.fullmatch(r'\d+', text):
            number = int(text)
            if number >= 1:
                return {'kind': 'index', 'value': number}, ''
            return None, '零件序号必须 >= 1'
        return {'kind': 'name', 'value': text.lower()}, ''
    return None, '必须是零件名（字符串）或零件序号（1 起始的整数）'


def part_description(part):
    if part is None:
        return ''
    if part['kind'] == 'index':
        return '#%d' % part['value']
    return str(part['value'])


def part_matches(part, page_part_index, page_part_name):
    """
    判断带作用域的条目是否属于当前页零件。

    未带作用域的条目（part 为 None）属于所有页，保持旧行为：第一个匹配的视图只画一次。
    字符串作用域匹配不区分大小写的名称片段；数字作用域匹配页面从 1 开始的零件序号
    """
    if part is None:
        return True
    if part['kind'] == 'index':
        return page_part_index is not None and int(page_part_index) + 1 == part['value']
    name = str(page_part_name or '').strip().lower()
    return bool(name) and part['value'] in name


def draw_feature_callout(drawing, mapped, at, to, text):
    """
    ``at`` 处画箭头 + 短线，``to`` 处画标签，坐标已是图纸毫米
    """
    ax, ay = mapped(at)
    bx, by = mapped(to)
    if getattr(drawing, 'template', None) in COMPANY_TEMPLATES:
        # 00-00 风格：箭头指向特征，细引线，标签放在旁边。
        dx, dy = ax - bx, ay - by
        length = math.hypot(dx, dy) or 1.0
        ux, uy = dx / length, dy / length
        tip = (ax, ay)
        base = (ax - ux * 2.2, ay - uy * 2.2)
        drawing.line([(bx, by), base], layer='CALLOUT')
        drawing.line([tip, (base[0] - uy * 1.0, base[1] + ux * 1.0)], layer='CALLOUT')
        drawing.line([tip, (base[0] + uy * 1.0, base[1] - ux * 1.0)], layer='CALLOUT')
        drawing.line([(base[0] - uy * 1.0, base[1] + ux * 1.0),
                      (base[0] + uy * 1.0, base[1] - ux * 1.0)], layer='CALLOUT')
    else:
        drawing.line([(ax, ay), (bx, by)], layer='CALLOUT')
        drawing.line([(ax - 1.1, ay), (ax + 1.1, ay)], layer='CALLOUT')
    if bx >= ax:
        drawing.text(bx + 1.3, by - 1.0, text, size=CALLOUT_TEXT_SIZE, anchor='start',
                     layer='CALLOUT', prefer_ascii=True)
    else:
        drawing.text(bx - 1.3, by - 1.0, text, size=CALLOUT_TEXT_SIZE, anchor='end',
                     layer='CALLOUT', prefer_ascii=True)


def draw_view_callouts(drawing, mapped, dims, view_name, callouts, warnings, state,
                        page_part_index=None, page_part_name=None):
    """
    画属于某个视图的待处理标注；返回实际绘制数量
    """
    drawn = 0
    for callout in callouts:
        index = callout['index']
        if index in state['drawn'] or index in state['warned']:
            continue
        if callout['view'] != view_name:
            continue
        if not part_matches(callout.get('part'), page_part_index, page_part_name):
            continue
        ax, ay = callout['at']
        inside = (dims['minx'] - 1e-6 <= ax <= dims['maxx'] + 1e-6
                  and dims['miny'] - 1e-6 <= ay <= dims['maxy'] + 1e-6)
        if not inside:
            state['warned'].add(index)
            if warnings is not None:
                warnings.append('第 %d 条引线（%s）的位置 (%.3f, %.3f) 超出该视图范围，已跳过'
                                % (index, view_cn(view_name), ax, ay))
            continue
        draw_feature_callout(drawing, mapped, callout['at'], callout['to'], callout['text'])
        state['drawn'].add(index)
        drawn += 1
    return drawn


# 线性尺寸
# 可选的 request['dimensions'] 条目：[{view, type, from, to, offset?, text?,
# part?}]。from/to/offset 与标注使用同一 HLR 投影平面 u/v 毫米；
# offset 在该模型空间度量，并随图纸比例缩放。渲染出的几何与
# _dimension_h()/_dimension_v() 对应：GUIDE 虚线尺寸界线/尺寸线 + 2.2 mm 箭头短线，
# 标签放在专用 DIM 图层，避免 audit_drawing() 把它判成文本压几何。
def points_inside_view(dims, points):
    return all(dims['minx'] - 1e-6 <= point[0] <= dims['maxx'] + 1e-6
               and dims['miny'] - 1e-6 <= point[1] <= dims['maxy'] + 1e-6
               for point in points)


def draw_linear_dimension(drawing, mapped, dimension):
    """
    在图纸毫米坐标里画一条水平/竖直线性尺寸。

    ``offset`` 在投影空间中生效：正值把尺寸线推离特征，朝较小的 v（水平尺寸，即图纸坐标里
    视图下方）或较小的 u（竖直尺寸，即视图左侧），与自动 W/H 尺寸的方向一致
    """
    start = dimension['from']
    end = dimension['to']
    offset = dimension['offset']
    label = dimension['text']
    sign = 1.0 if offset >= 0 else -1.0
    company = getattr(drawing, 'template', None) in COMPANY_TEMPLATES

    def arrow(tip, direction, size=2.2):
        """
        尖端沿 direction 朝向的小型实心观感箭头
        """
        dx, dy = direction
        length = math.hypot(dx, dy) or 1.0
        ux, uy = dx / length, dy / length
        px, py = -uy, ux
        base = (tip[0] - ux * size, tip[1] - uy * size)
        drawing.line([tip, (base[0] + px * size * 0.45, base[1] + py * size * 0.45)], layer='GUIDE')
        drawing.line([tip, (base[0] - px * size * 0.45, base[1] - py * size * 0.45)], layer='GUIDE')
        drawing.line([(base[0] + px * size * 0.45, base[1] + py * size * 0.45),
                      (base[0] - px * size * 0.45, base[1] - py * size * 0.45)], layer='GUIDE')

    if dimension['type'] == 'horizontal':
        line_v = min(start[1], end[1]) - offset
        x0, y_line = mapped([start[0], line_v])
        x1, _unused = mapped([end[0], line_v])
        top_y = mapped(start)[1]
        bottom_y = mapped(end)[1]
        left, right = (x0, x1) if x0 <= x1 else (x1, x0)
        if company:
            gap = 1.0
            drawing.line([(x0, top_y + sign * gap), (x0, y_line + 2.0 * sign)], layer='GUIDE')
            drawing.line([(x1, bottom_y + sign * gap), (x1, y_line + 2.0 * sign)], layer='GUIDE')
            drawing.line([(left, y_line), (right, y_line)], layer='GUIDE')
            arrow((left, y_line), (left - right, 0.0))
            arrow((right, y_line), (right - left, 0.0))
            drawing.text((left + right) / 2.0, y_line - 1.0, label, size=DIMENSION_TEXT_SIZE,
                         anchor='middle', layer='DIM', prefer_ascii=True)
            return
        drawing.line([(x0, top_y), (x0, y_line + 2.0 * sign)], layer='GUIDE')
        drawing.line([(x1, bottom_y), (x1, y_line + 2.0 * sign)], layer='GUIDE')
        drawing.line([(left, y_line), (right, y_line)], layer='GUIDE')
        drawing.line([(left, y_line), (left + 2.2, y_line - 1.2)], layer='GUIDE')
        drawing.line([(left, y_line), (left + 2.2, y_line + 1.2)], layer='GUIDE')
        drawing.line([(right, y_line), (right - 2.2, y_line - 1.2)], layer='GUIDE')
        drawing.line([(right, y_line), (right - 2.2, y_line + 1.2)], layer='GUIDE')
        drawing.text((left + right) / 2.0, y_line - 1.4, label, size=DIMENSION_TEXT_SIZE,
                     anchor='middle', layer='DIM', prefer_ascii=True)
        return
    line_u = min(start[0], end[0]) - offset
    x_line = mapped([line_u, 0.0])[0]
    start_px, start_py = mapped(start)
    end_px, end_py = mapped(end)
    top_y, bottom_y = sorted((start_py, end_py))
    if company:
        gap = 1.0
        drawing.line([(start_px - sign * gap, start_py), (x_line - 2.0 * sign, start_py)], layer='GUIDE')
        drawing.line([(end_px - sign * gap, end_py), (x_line - 2.0 * sign, end_py)], layer='GUIDE')
        drawing.line([(x_line, top_y), (x_line, bottom_y)], layer='GUIDE')
        arrow((x_line, top_y), (0.0, top_y - bottom_y))
        arrow((x_line, bottom_y), (0.0, bottom_y - top_y))
        drawing.text(x_line - 1.4 * sign, (top_y + bottom_y) / 2.0, label, size=DIMENSION_TEXT_SIZE,
                     anchor='middle', rotate=90, layer='DIM', prefer_ascii=True)
        return
    drawing.line([(start_px, start_py), (x_line - 2.0 * sign, start_py)], layer='GUIDE')
    drawing.line([(end_px, end_py), (x_line - 2.0 * sign, end_py)], layer='GUIDE')
    drawing.line([(x_line, top_y), (x_line, bottom_y)], layer='GUIDE')
    drawing.line([(x_line, top_y), (x_line - 1.2, top_y + 2.2)], layer='GUIDE')
    drawing.line([(x_line, top_y), (x_line + 1.2, top_y + 2.2)], layer='GUIDE')
    drawing.line([(x_line, bottom_y), (x_line - 1.2, bottom_y - 2.2)], layer='GUIDE')
    drawing.line([(x_line, bottom_y), (x_line + 1.2, bottom_y - 2.2)], layer='GUIDE')
    drawing.text(x_line - 1.6 * sign, (top_y + bottom_y) / 2.0, label, size=DIMENSION_TEXT_SIZE,
                 anchor='middle', rotate=90, layer='DIM', prefer_ascii=True)



def draw_view_dimensions(drawing, mapped, dims, view_name, dimensions, warnings, state,
                          page_part_index=None, page_part_name=None):
    """
    画属于某个视图的待处理线性尺寸；返回绘制数量
    """
    drawn = 0
    for dimension in dimensions:
        index = dimension['index']
        if index in state['drawn'] or index in state['warned']:
            continue
        if dimension['view'] != view_name:
            continue
        if not part_matches(dimension.get('part'), page_part_index, page_part_name):
            continue
        if not points_inside_view(dims, (dimension['from'], dimension['to'])):
            state['warned'].add(index)
            if warnings is not None:
                warnings.append('第 %d 条尺寸标注（%s）的起止点超出该视图范围，已跳过'
                                % (index, view_cn(view_name)))
            continue
        first = len(drawing.lines)
        draw_linear_dimension(drawing, mapped, dimension)
        p1, p2 = mapped(dimension['from']), mapped(dimension['to'])
        horizontal = dimension['type'] == 'horizontal'
        base = drawing.lines[first + 2]['points'][0]
        record_linear_dimension(drawing, first, p1, p2, base, 0 if horizontal else 90)
        if dimension.get('override'):
            drawing.dimensions[-1]['override'] = dimension['text']
        state['drawn'].add(index)
        drawn += 1
    return drawn


# GD&T（几何公差）
# 可选的 request['gdt'] 特征控制框与 request['datums'] 基准要素符号。
# 条目坐标与标注/尺寸使用同一 HLR 投影平面 u/v 毫米。框/引线/三角形线是 GUIDE
# 几何；所有标签都在 DIM 图层，audit_drawing() 会把它从文本压几何启发式中排除，
# 但仍检查文本/文本与超出图框。轴测图与标注一样忽略这些注记。
GDT_TEXT_SIZE = 2.6
GDT_CELL_HEIGHT = 3.5
GDT_CELL_PAD = 1.1
GDT_DEFAULT_OFFSET = 8.0
GDT_MAX_DATUMS = 3
# 符号格使用短 ASCII 码：内置 PNG/PDF/DXF 字体都有这些字形，
# 而 unicode GD&T 字形（⌖/⏥/…）在 Arial 与 STSong 回退字体里缺失，
# 在 PNG/PDF 里会渲染成空白。
GDT_SYMBOLS = {
    'position': 'POS', 'flatness': 'FLT', 'perpendicularity': 'PERP',
    'parallelism': 'PAR', 'angularity': 'ANG', 'concentricity': 'CONC',
    'symmetry': 'SYM', 'circularity': 'CIRC', 'cylindricity': 'CYL',
    'straightness': 'STR', 'profile': 'PROF', 'runout': 'RUN',
}
GDT_TYPES = tuple(GDT_SYMBOLS)
DATUM_BOX_SIZE = 5.2
DATUM_STEM_HEIGHT = 3.2
DATUM_TRIANGLE_WIDTH = 4.8
DATUM_TRIANGLE_HEIGHT = 3.6


def gdt_cell_width(label, minimum):
    return max(minimum, text_width(label, GDT_TEXT_SIZE) + 2.0 * GDT_CELL_PAD)


def draw_gdt_frame(drawing, attach_x, center_y, frame, direction=1.0):
    """
    画一个特征控制框；返回其在图纸毫米下的总宽度。

    一行方框：符号 | 值 | 基准... | 文本?。``attach_x`` 是框靠近引线一侧的引线连接点：
    ``direction`` 为正时是左边缘（框向右生长），否则是右边缘
    """
    symbol = GDT_SYMBOLS.get(frame['type'], frame['type'][:4].upper())
    cells = [(symbol, gdt_cell_width(symbol, GDT_CELL_HEIGHT)),
             (frame['value'], gdt_cell_width(frame['value'], 6.0))]
    for datum in frame.get('datums') or []:
        cells.append((datum, gdt_cell_width(datum, 4.2)))
    if frame.get('text'):
        cells.append((frame['text'], gdt_cell_width(frame['text'], 5.5)))
    total = sum(width for _label, width in cells)
    left = attach_x if direction >= 0 else attach_x - total
    top = center_y - GDT_CELL_HEIGHT / 2.0
    drawing.rect(left, top, total, GDT_CELL_HEIGHT, layer='GUIDE')
    baseline = center_y + GDT_TEXT_SIZE * 0.30
    x = left
    for label, width in cells:
        drawing.text(x + width / 2.0, baseline, label, size=GDT_TEXT_SIZE,
                     anchor='middle', layer='DIM', prefer_ascii=True)
        x += width
        if x < left + total - 1e-6:
            drawing.line([(x, top), (x, top + GDT_CELL_HEIGHT)], layer='GUIDE')
    return total


def draw_gdt_entry(drawing, mapped, entry):
    ax, ay = mapped(entry['at'])
    bx, by = mapped(entry['to'])
    direction = 1.0 if bx >= ax else -1.0
    drawing.line([(ax, ay), (bx, by)], layer='GUIDE')
    length = math.hypot(bx - ax, by - ay)
    if length > 1e-6:
        ux, uy = (bx - ax) / length, (by - ay) / length
        for angle in (0.5, -0.5):
            cos_a, sin_a = math.cos(angle), math.sin(angle)
            drawing.line([(ax, ay),
                          (ax + (ux * cos_a - uy * sin_a) * 2.2,
                           ay + (ux * sin_a + uy * cos_a) * 2.2)], layer='GUIDE')
    draw_gdt_frame(drawing, bx, by, entry['frame'], direction)


def draw_datum_entry(drawing, mapped, entry):
    """
    基准要素符号：空心三角形、短杆与方框字母
    """
    x, y = mapped(entry['at'])
    half = DATUM_TRIANGLE_WIDTH / 2.0
    base_y = y + DATUM_TRIANGLE_HEIGHT
    drawing.line([(x, y), (x - half, base_y), (x + half, base_y), (x, y)], layer='GUIDE')
    drawing.line([(x, base_y), (x, base_y + DATUM_STEM_HEIGHT)], layer='GUIDE')
    box_top = base_y + DATUM_STEM_HEIGHT
    drawing.rect(x - DATUM_BOX_SIZE / 2.0, box_top, DATUM_BOX_SIZE, DATUM_BOX_SIZE,
                 layer='GUIDE')
    drawing.text(x, box_top + DATUM_BOX_SIZE / 2.0 + GDT_TEXT_SIZE * 0.30, entry['label'],
                 size=GDT_TEXT_SIZE, anchor='middle', layer='DIM', prefer_ascii=True)


def draw_view_gdt(drawing, mapped, dims, view_name, gdt_entries, warnings, state,
                   page_part_index=None, page_part_name=None):
    """
    画属于某个视图的待处理特征控制框；返回数量
    """
    drawn = 0
    for entry in gdt_entries:
        index = entry['index']
        if index in state['drawn'] or index in state['warned']:
            continue
        if entry['view'] != view_name:
            continue
        if not part_matches(entry.get('part'), page_part_index, page_part_name):
            continue
        if not points_inside_view(dims, (entry['at'],)):
            state['warned'].add(index)
            if warnings is not None:
                warnings.append('第 %d 条形位公差（%s）的位置 (%.3f, %.3f) 超出该视图范围，已跳过'
                                % (index, view_cn(view_name), entry['at'][0], entry['at'][1]))
            continue
        draw_gdt_entry(drawing, mapped, entry)
        state['drawn'].add(index)
        drawn += 1
    return drawn


def draw_view_datums(drawing, mapped, dims, view_name, datums, warnings, state,
                      page_part_index=None, page_part_name=None):
    """
    画属于某个视图的待处理基准符号；返回数量
    """
    drawn = 0
    for entry in datums:
        index = entry['index']
        if index in state['drawn'] or index in state['warned']:
            continue
        if entry['view'] != view_name:
            continue
        if not part_matches(entry.get('part'), page_part_index, page_part_name):
            continue
        if not points_inside_view(dims, (entry['at'],)):
            state['warned'].add(index)
            if warnings is not None:
                warnings.append('第 %d 个基准符号（%s）的位置 (%.3f, %.3f) 超出该视图范围，已跳过'
                                % (index, view_cn(view_name), entry['at'][0], entry['at'][1]))
            continue
        draw_datum_entry(drawing, mapped, entry)
        state['drawn'].add(index)
        drawn += 1
    return drawn


BALLOON_RADIUS = 3.1


def circle_rect_overlap(cx, cy, rect, radius=BALLOON_RADIUS, pad=0.5):
    x0, y0, x1, y1 = rect
    nearest_x = min(max(cx, x0), x1)
    nearest_y = min(max(cy, y0), y1)
    return math.hypot(cx - nearest_x, cy - nearest_y) < radius + pad


def point_in_rect(x, y, rect, pad=0.0):
    return rect[0] - pad <= x <= rect[2] + pad and rect[1] - pad <= y <= rect[3] + pad


def segment_rect_overlap(x1, y1, x2, y2, rect, pad=0.0):
    """
    Liang-Barsky 线段/矩形相交判断
    """
    xmin, ymin, xmax, ymax = rect[0] - pad, rect[1] - pad, rect[2] + pad, rect[3] + pad
    dx, dy = x2 - x1, y2 - y1
    t0, t1 = 0.0, 1.0
    for p, q in ((-dx, x1 - xmin), (dx, xmax - x1), (-dy, y1 - ymin), (dy, ymax - y1)):
        if abs(p) < 1e-12:
            if q < 0:
                return False
            continue
        r = q / p
        if p < 0:
            if r > t1:
                return False
            if r > t0:
                t0 = r
        else:
            if r < t0:
                return False
            if r < t1:
                t1 = r
    return t0 <= t1


def balloon_candidates(anchor, drawing, sheet):
    """
    在保留区域之外、零件附近生成候选圆心
    """
    ax, ay = anchor
    frame = sheet['frame']
    texts = [text_extent(item) for item in drawing.texts if item.get('layer') not in ('ZONE',)]
    reserved = [(item['x'], item['y'], item['x'] + item['w'], item['y'] + item['h'])
                for item in getattr(drawing, 'reserved', [])]
    candidates = []
    for angle_index in range(8):
        angle = math.radians(angle_index * 45.0)
        for radius in (12.0, 18.0, 25.0, 33.0, 42.0, 54.0):
            cx = ax + math.cos(angle) * radius
            cy = ay + math.sin(angle) * radius
            if (cx - BALLOON_RADIUS < frame['left'] + 3.0 or cx + BALLOON_RADIUS > frame['right'] - 3.0
                    or cy - BALLOON_RADIUS < frame['top'] + 3.0 or cy + BALLOON_RADIUS > frame['bottom'] - 3.0):
                continue
            if any(circle_rect_overlap(cx, cy, rect, BALLOON_RADIUS, 1.2) for rect in reserved):
                continue
            cost = radius * 0.34
            # 优先放在零件上方/右侧，其次两侧；避免放到下方。
            if angle_index in (6, 7, 0):
                cost -= 1.2
            if angle_index in (3, 4, 5):
                cost += 2.0
            for rect in texts:
                if circle_rect_overlap(cx, cy, rect, BALLOON_RADIUS, 1.0):
                    cost += 80.0
                if segment_rect_overlap(ax, ay, cx, cy, rect, 0.8):
                    cost += 9.0
            for rect in reserved:
                if segment_rect_overlap(ax, ay, cx, cy, rect, 0.8):
                    cost += 55.0
            for box in getattr(drawing, 'view_boxes', []):
                vx, vy, vw, vh = box
                if point_in_rect(cx, cy, (vx, vy, vx + vw, vy + vh), 1.0):
                    cost += 36.0
            candidates.append({'x': cx, 'y': cy, 'cost': cost})
    candidates.sort(key=lambda item: item['cost'])
    return candidates[:24]


def place_balloons(requests, drawing, sheet):
    """
    离散标签布局：贪心播种 + 局部搜索。

    候选圆心按与文本/视图/保留区域的碰撞及引线交叉计分；再用一个小规模确定性局部搜索
    消除气泡之间的两两重叠，不需要外部求解器
    """
    prepared = []
    for request in requests:
        candidates = balloon_candidates((request['x'], request['y']), drawing, sheet)
        if not candidates:
            candidates = [
                {'x': request['x'] + 10.0, 'y': request['y'] - 10.0, 'cost': 100.0},
                {'x': request['x'] - 10.0, 'y': request['y'] - 14.0, 'cost': 102.0},
                {'x': request['x'] + 14.0, 'y': request['y'] + 10.0, 'cost': 104.0},
            ]
        prepared.append((request, candidates))

    minimum_gap = BALLOON_RADIUS * 2.0 + 2.6
    chosen = [None] * len(prepared)
    order = sorted(range(len(prepared)), key=lambda index: prepared[index][0].get('number', index))

    def collision_cost(candidate, others):
        cost = float(candidate.get('cost', 50.0))
        for other in others:
            distance = math.hypot(candidate['x'] - other['x'], candidate['y'] - other['y'])
            if distance < minimum_gap:
                cost += (minimum_gap - distance) * 60.0 + 400.0
        return cost

    for index in order:
        others = [item for item in chosen if item is not None]
        chosen[index] = min(prepared[index][1], key=lambda candidate: collision_cost(candidate, others))

    # 几轮确定性局部搜索：邻居放好后，每个气泡还可以移到更优的候选位置。
    for _ in range(3):
        changed = False
        for index in order:
            others = [item for item in chosen if item is not None and item is not chosen[index]]
            current = chosen[index]
            best = min(prepared[index][1], key=lambda candidate: collision_cost(candidate, others))
            if best is not current and collision_cost(best, others) + 0.01 < collision_cost(current, others):
                chosen[index] = best
                changed = True
        if not changed:
            break

    company = getattr(drawing, 'template', None) in COMPANY_TEMPLATES
    for index, (request, _) in enumerate(prepared):
        candidate = chosen[index]
        cx, cy = candidate['x'], candidate['y']
        ax, ay = request['x'], request['y']
        if company:
            # 00-00 风格：编号在短下划线上方，引线从下划线连到零件，末端带一个小落脚短线。
            flag_y = cy + 1.1
            drawing.line([(cx - 3.0, flag_y), (cx + 3.0, flag_y)], layer='TEXT')
            drawing.text(cx, cy - 0.2, str(request['number']), size=2.9, anchor='middle',
                         layer='TEXT', prefer_ascii=True)
            start = (cx - 3.0, flag_y) if ax <= cx else (cx + 3.0, flag_y)
            drawing.line([start, (ax, ay)], layer='TEXT')
            drawing.line([(ax - 1.6, ay), (ax + 1.6, ay)], layer='TEXT')
            continue
        dx, dy = ax - cx, ay - cy
        distance = math.hypot(dx, dy) or 1.0
        start = (cx + dx / distance * BALLOON_RADIUS, cy + dy / distance * BALLOON_RADIUS)
        drawing.line([start, (ax, ay)], layer='TEXT')
        points = []
        for step in range(25):
            angle = math.pi * 2.0 * step / 24.0
            points.append((cx + math.cos(angle) * BALLOON_RADIUS, cy + math.sin(angle) * BALLOON_RADIUS))
        drawing.line(points, layer='TEXT')
        drawing.text(cx, cy + 1.1, str(request['number']), size=2.5, anchor='middle', layer='TEXT', prefer_ascii=True)


def apply_shared_annotation_solver(drawing, sheet):
    """
    标注求解：把 CALLOUT/DIM 文本当作可移动标注，按共享内核的占用索引做避让

    cad-convert 的标注与视图几何共用图层线；这里只移动文字，不重画引线/尺寸线，
    因此候选位置只避开标题栏/注释框/视图轮廓等几何，不追求引线重路由。
    """
    if not all((KERNEL_OCCUPANCY, KERNEL_RECT, KERNEL_PLACE_FREE, TEXT_BOX, TEXT_METRICS)):
        return 0
    height = drawing.height
    frame = drawing.frame or {'left': 0.0, 'bottom': height, 'right': drawing.width, 'top': 0.0}
    frame_rect = KERNEL_RECT(frame['left'], height - frame['bottom'],
                             frame['right'], height - frame['top'])
    occupancy = KERNEL_OCCUPANCY(frame_rect)
    for box in drawing.reserved or []:
        occupancy.add_rect(KERNEL_RECT(box['x'], height - (box['y'] + box['h']),
                                       box['x'] + box['w'], height - box['y']),
                           'reserved', '保留区')
    for view in drawing.view_boxes or []:
        occupancy.add_rect(KERNEL_RECT(view[0], height - (view[1] + view[3]),
                                       view[0] + view[2], height - view[1]), 'view', '视图')
    for line in drawing.lines or []:
        if line.get('layer') in ('CALLOUT', 'DIM', 'TEXT'):
            continue
        points = line.get('points') or []
        for index in range(len(points) - 1):
            first, second = points[index], points[index + 1]
            occupancy.add_segment((first[0], height - first[1], second[0], height - second[1]),
                                  line.get('layer') or 'VIEW')
    movable = []
    static = []
    for item in drawing.texts or []:
        if item.get('layer') in ('CALLOUT', 'DIM') and abs(float(item.get('rotate') or 0.0)) < 0.01:
            movable.append(item)
        else:
            static.append(item)
    for item in static:
        box = TEXT_BOX(item['text'], item['x'], height - item['y'], item['size'],
                       item.get('anchor') or 'start', item.get('weight') == 'bold').bbox()
        occupancy.add_text(box, item['text'])
    moves = 0
    avoid_layers = ('FRAME', 'TITLE', 'VIEW', 'HIDDEN', 'GUIDE', 'ZONE')
    for item in movable:
        anchor = item.get('anchor') or 'start'
        box = TEXT_BOX(item['text'], item['x'], height - item['y'], item['size'], anchor,
                       item.get('weight') == 'bold').bbox()
        conflicts = (occupancy.text_conflicts(box) or occupancy.rect_conflicts(box)
                     or occupancy.segment_conflicts(box, layers=avoid_layers, tolerance=0.05))
        if conflicts:
            placed = KERNEL_PLACE_FREE(item['x'], height - item['y'], item['text'],
                                       item['size'], anchor, occupancy,
                                       metrics=TEXT_METRICS, max_shift=24.0, step=2.0)
            if placed is not None:
                item['x'] = placed['x']
                item['y'] = height - placed['baseline']
                moves += 1
                box = TEXT_BOX(item['text'], item['x'], height - item['y'], item['size'],
                               anchor, item.get('weight') == 'bold').bbox()
        occupancy.add_text(box, item['text'])
    return moves


def draw_projection(drawing, view, mapped, ratio, include_hidden):
    centers = {}
    for group, layer in (('hidden', 'HIDDEN'), ('visible', 'VIEW')):
        if group == 'hidden' and not include_hidden:
            continue
        for points in view['projection'].get(group, []):
            drawing.line([mapped(point) for point in points], layer=layer)
            if not isinstance(points, ProjectedArc):
                continue
            center = mapped(points.center)
            radius = points.radius * ratio
            drawing.lines[-1]['arc'] = (center, radius, None if points.full else points.angles)
            if points.full and layer == 'VIEW' and view['name'] != 'iso':
                key = tuple(round(v, 5) for v in center)
                centers[key] = max(radius, centers.get(key, 0))
    for (x, y), radius in centers.items():
        if radius < 0.6:
            continue
        arm = radius + min(2.0, radius * 0.65)
        # 从中心向两侧展开，使点画线的长划在圆心相交。
        for dx, dy in ((arm, 0), (-arm, 0), (0, arm), (0, -arm)):
            drawing.line([(x, y), (x + dx, y + dy)], layer='CENTER')


def bore_value(drawing, value):
    # 像素分辨率限制标注的有效位数，原始测量记录仍保留完整精度。
    precision = getattr(drawing, "bore_decimals", 3)
    rounded = round(value, precision)
    return fmtValue(rounded if rounded or not value else value)


def draw_bore_labels(drawing, requests, warnings):
    frame = drawing.frame
    occupied = [text_extent(item) for item in drawing.texts]
    occupied.extend((x, y, x + w, y + h) for x, y, w, h in drawing.view_boxes)
    occupied.extend((b['x'], b['y'], b['x'] + b['w'], b['y'] + b['h']) for b in drawing.reserved)
    for group in requests:
        cx, cy, radius = group['paper']
        entries = group['entries']
        feature = entries[0]
        label = (str(len(entries)) + '×' if len(entries) > 1 else '') + 'Ø' + bore_value(drawing, feature['diameterMm'])
        label += ' 通孔' if feature['through'] else ' 深 ' + bore_value(drawing, feature['depthMm'])
        if feature.get('recess') == 'counterbore':
            label += '  沉孔 Ø%g 深 %g' % (feature['mouthDiameterMm'], feature['recessDepthMm'])
        elif feature.get('recess') == 'countersink':
            label += '  锥孔 Ø%g×%g°' % (feature['mouthDiameterMm'], feature['includedAngleDeg'])
        record = {'view': group['view'], 'label': label, 'features': entries, 'drawn': False}
        drawing.bore_records.append(record)
        x, y, width, height = group['rect']
        positions = []
        for step in range(7):
            for sign in (1, -1):
                for side in (1, -1):
                    tx = x + width + 9 if side == 1 else x - 10
                    ty = cy + sign * (7 + step * 5)
                    positions.append((tx, ty, side))
                    positions.append((cx + side * (9 + step * 5), y - 5 if sign < 0 else y + height + 11, side))
        for tx, ty, side in sorted(positions, key=lambda p: math.hypot(p[0] - cx, p[1] - cy)):
            anchor = 'start' if side == 1 else 'end'
            box = text_extent({'text': label, 'x': tx, 'y': ty, 'size': 3.0, 'anchor': anchor})
            if (box[0] < frame['left'] + 2 or box[1] < frame['top'] + 2 or
                    box[2] > frame['right'] - 2 or box[3] > frame['bottom'] - 2 or
                    any(rects_overlap(box, previous, -1.2) for previous in occupied)):
                continue
            elbow = (tx - 4 * side, ty - 1)
            dx, dy = elbow[0] - cx, elbow[1] - cy
            distance = math.hypot(dx, dy)
            if distance < radius + 3 or dx * side <= 0:
                continue
            ux, uy = dx / distance, dy / distance
            tip = (cx + radius * ux, cy + radius * uy)
            drawing.line([tip, elbow, (tx - side, ty - 1)], layer='CALLOUT')
            for sign in (1, -1):
                drawing.line([tip, (tip[0] + 2.5 * ux - sign * 0.5 * uy,
                                    tip[1] + 2.5 * uy + sign * 0.5 * ux)], layer='CALLOUT')
            drawing.text(tx, ty, label, 3.0, anchor, layer='CALLOUT')
            occupied.append(box)
            record['drawn'] = True
            break
    missing = sum(not r['drawn'] for r in drawing.bore_records)
    if missing and warnings is not None:
        warnings.append('有 %d 组孔位没有足够的标注空间，请放大图幅或拆分视图。' % missing)


def draw_bore_table(drawing, sheet, warnings):
    rows = []
    for group in drawing.bore_records:
        for feature in group["features"]:
            x, y = feature["offsetMm"]
            detail = "通孔" if feature["through"] else "深 " + bore_value(drawing, feature["depthMm"])
            if feature.get("recess") == "counterbore":
                detail += "  沉孔 Ø%g 深 %g" % (feature["mouthDiameterMm"], feature["recessDepthMm"])
            elif feature.get("recess") == "countersink":
                detail += "  锥孔 Ø%g×%g°" % (feature["mouthDiameterMm"], feature["includedAngleDeg"])
            rows.append((view_label_lines(group["view"])[0], bore_value(drawing, x), bore_value(drawing, y),
                         "Ø" + bore_value(drawing, feature["diameterMm"]), detail))
    if not rows:
        return
    headers = ("视图", "X / mm", "Y / mm", "直径 / mm", "深度与入口 / mm")
    rows.sort(key=lambda row: (row[0], float(row[2]), float(row[1]), row[3]))
    rows.insert(0, headers)
    height = (len(rows) + 1) * 7.0
    widths = [max(minimum, math.ceil(max(text_width(row[i], 2.5) for row in rows) * 1.15 + 5))
              for i, minimum in enumerate((17, 17, 17, 19, 30))]
    width = sum(widths)
    area = sheet["area"]
    left, top = area["left"], area["top"]
    right, bottom = area["right"] - width, area["bottom"] - height
    # 优先利用图框角部空白。只允许整表放入，防止部分孔位静默缺失。
    occupied = [text_extent(item) for item in drawing.texts]
    occupied.extend((x, y, x + w, y + h) for x, y, w, h in drawing.view_boxes)
    occupied.extend((b["x"], b["y"], b["x"] + b["w"], b["y"] + b["h"]) for b in drawing.reserved)
    for line in drawing.lines:
        if line["layer"] in ("FRAME", "ZONE", "VIEW", "HIDDEN"):
            continue
        for a, b in zip(line["points"], line["points"][1:]):
            occupied.append((min(a[0], b[0]), min(a[1], b[1]), max(a[0], b[0]), max(a[1], b[1])))
    candidates = [(x, y) for y in (top, bottom) for x in (right, left)]
    candidates.extend((x, y) for x in (right, left)
                      for y in range(math.ceil(top), math.floor(bottom) + 1, 5))
    for x, y in candidates:
        if x < left or y < top or x > right or y > bottom:
            continue
        if any(rects_overlap((x, y, x + width, y + height), box, -1.5) for box in occupied):
            continue
        drawing.rect(x, y, width, height, layer="TITLE")
        drawing.text(x + 2, y + 4.7, "孔位表   各视图外形左下角为原点，X 向右，Y 向上", 2.5)
        for i, row in enumerate(rows):
            line_y = y + (i + 1) * 7
            drawing.line([(x, line_y), (x + width, line_y)], layer="GUIDE")
            cursor = x
            for cell, size in zip(row, widths):
                drawing.text(cursor + size / 2, line_y + 4.7, cell, 2.5, "middle")
                cursor += size
        for i in range(1, len(widths)):
            split = x + sum(widths[:i])
            drawing.line([(split, y + 7), (split, y + height)], layer="GUIDE")
        drawing.bore_table["drawn"] = True
        drawing.bore_table["rectMm"] = [x, y, width, height]
        return
    if warnings is not None:
        warnings.append("孔位表未能整表放入当前图幅，请拆分视图或放大图幅后重试。")


def build_sheet_drawing(page, laid_groups, paper, orientation, ratio, meta,
                        callouts=None, warnings=None, callout_state=None,
                        dimensions=None, dimension_state=None,
                        gdt=None, gdt_state=None, datums=None, datum_state=None,
                        part_index=None, part_name=None, template=None,
                        extents=None, auto_scale=True):
    template = str(template or meta.get('template') or '').strip().lower()
    sheet = sheet_geometry(paper, orientation, template, meta)
    width, height = sheet['width'], sheet['height']
    drawing = SheetDrawing(width, height)
    resolution = meta.get("image_mm_per_pixel")
    drawing.bore_decimals = min(3, max(0, math.ceil(-math.log10(resolution)))) if resolution else 3
    drawing.frame = sheet['frame']
    drawing.template = sheet.get('template')
    drawing.reserved = [box for box in (sheet['title'], sheet['notes'], sheet.get('parts_list'),
                                       sheet.get('parts_list_right'), sheet.get('sidebar')) if box]
    drawing.view_boxes = []
    drawing.view_layout = []
    balloon_requests = []
    bore_requests, labeled_bores = [], set()
    # 每页按实际可用区域放大视图：总装页受多组视图限制，零件分页可单独用更大比例，
    # 避免 A3 上零件视图过小、标签被挤成“右…”这类截断
    area = sheet.get('area') or {}
    avail_w = max(10.0, float(area.get('right') or 0.0) - float(area.get('left') or 0.0))
    avail_h = max(10.0, float(area.get('bottom') or 0.0) - float(area.get('top') or 0.0))
    if auto_scale and 0 < ratio < 5.0:
        ladder = [value for value in STANDARD_RATIOS if ratio < value <= 5.0]
        for candidate in ladder:
            fitted_groups = layout_page_groups(page, candidate, extents)
            if not fitted_groups:
                continue
            fitted_metrics = page_metrics(fitted_groups)
            if fitted_metrics['width'] <= avail_w + 0.4 and fitted_metrics['height'] <= avail_h + 0.4:
                laid_groups = fitted_groups
                ratio = candidate
                meta = dict(meta)
                meta['drawing_scale'] = scale_label(ratio)
                break
    drawing.scale_ratio = ratio
    if callout_state is None:
        callout_state = {'drawn': set(), 'warned': set(), 'count': 0}
    if dimension_state is None:
        dimension_state = {'drawn': set(), 'warned': set(), 'count': 0}
    if gdt_state is None:
        gdt_state = {'drawn': set(), 'warned': set(), 'count': 0}
    if datum_state is None:
        datum_state = {'drawn': set(), 'warned': set(), 'count': 0}
    # 合并图纸把总图与分零件图交错排；page 携带零件索引，调用方传入人读零件名。
    if part_index is None:
        part_index = page.get('part_index')
    page_part_index = part_index
    page_part_name = part_name
    if template == 'process':
        draw_process_template(drawing, sheet, meta)
    else:
        draw_frame(drawing, sheet)
        if template in COMPANY_TEMPLATES:
            draw_parts_list_00(drawing, sheet, meta)
            draw_title_block_00(drawing, sheet, meta)
            draw_notes(drawing, sheet, meta)
        else:
            draw_title_block(drawing, sheet, meta)
            draw_notes(drawing, sheet, meta)
        if template in COMPANY_TEMPLATES:
            frame = sheet['frame']
            header_y = frame['top'] + 7.0
            header = 'PLANBAI ENGINEERING DRAWING'
            drawing.text(frame['left'] + 4.0, header_y, header, size=3.6, weight='bold', layer='TEXT',
                         prefer_ascii=True)
            right_text = 'SHEET %d/%d  ·  %s  ·  %s' % (
                meta.get('sheet_index', 1), meta.get('sheet_total', 1),
                meta.get('paper', paper), scale_label(ratio))
            available = (frame['right'] - 4.0) - (frame['left'] + 4.0 + text_width(header, 3.6, True) + 8.0)
            right_size = max(2.2, fit_text_size(right_text, available, 2.8))
            drawing.text(frame['right'] - 4.0, header_y, ellipsize(right_text, max(6.0, available), right_size),
                         size=right_size, anchor='end', layer='TEXT', prefer_ascii=True)
        if template not in COMPANY_TEMPLATES and warnings is not None:
            for message in sheet.get('template_warnings') or []:
                if message not in warnings:
                    warnings.append(message)
    frame = sheet['frame']
    area = sheet['area']

    area_w = area['right'] - area['left']
    area_h = area['bottom'] - area['top']
    metrics = page_metrics(laid_groups)
    cursor_y = area['top'] + max(0.0, (area_h - metrics['height']) / 2.0)
    show_group_title = len([group for group in page.get('groups', []) if group]) > 1
    for laid in laid_groups:
        if not laid:
            continue
        ox = area['left'] + max(0.0, (area_w - laid['width']) / 2.0)
        oy = cursor_y
        title = ellipsize(laid.get('title', ''), laid['width'], 3.5) if show_group_title else ''
        if title:
            drawing.text(ox, oy + 3.8, title, size=3.5, weight='bold', layer='TEXT',
                         ascii_value=laid.get('ascii_title', ''))
            drawing.line([(ox, oy + 5.6), (ox + laid['width'], oy + 5.6)], layer='GUIDE')
        measured_axes = set()
        for view in laid['views']:
            name = view['name']
            dims = view['dims']
            cn, en = view_label_lines(name)
            label_w = max(6.0, view['cell_w'] - 2.0)
            cn_size = max(2.4, fit_text_size(cn, label_w, 3.5))
            en_size = max(1.9, fit_text_size(en, label_w, 2.6))
            label_x = ox + view['label_x']
            drawing.text(label_x, oy + view['label_top'] + 3.6, ellipsize(cn, label_w, cn_size),
                         size=cn_size, anchor='middle', layer='TEXT',
                         ascii_value=VIEWS[name].get('ascii'))
            if en:
                drawing.text(label_x, oy + view['label_top'] + 7.8, ellipsize(en, label_w, en_size),
                             size=en_size, anchor='middle', layer='TEXT', prefer_ascii=True)

            def mapped(point):
                return (
                    ox + view['x'] + (float(point[0]) - dims['minx']) * ratio,
                    oy + view['y'] + (dims['maxy'] - float(point[1])) * ratio,
                )

            draw_projection(drawing, view, mapped, ratio, meta.get('include_hidden', True))
            if meta.get('include_dimensions', True) and name != 'iso':
                circles = [p for p in view['projection']['visible'] if isinstance(p, ProjectedArc) and p.full]
                by_size = {}
                for hole in view['projection'].get('bores', []):
                    if hole['id'] in labeled_bores or not any(
                            math.dist(p.center, hole['center']) < 1e-4 and
                            abs(2 * p.radius - hole.get('mouthDiameterMm', hole['diameterMm'])) < 1e-4 for p in circles):
                        continue
                    labeled_bores.add(hole['id'])
                    key = tuple(hole.get(field) for field in ('diameterMm', 'through', 'depthMm', 'recess',
                                                              'mouthDiameterMm', 'recessDepthMm', 'includedAngleDeg'))
                    offset = [round(hole['center'][0] - dims['minx'], 5),
                              round(hole['center'][1] - dims['miny'], 5)]
                    by_size.setdefault(key, []).append(dict(hole, offsetMm=offset))
                for holes in by_size.values():
                    bore_requests.append({'view': name, 'entries': holes,
                                          'rect': (ox + view['x'], oy + view['y'], view['w'], view['h']),
                                          'paper': (*mapped(holes[0]['center']),
                                                    holes[0].get('mouthDiameterMm', holes[0]['diameterMm']) * ratio / 2)})
                width_value = dims['maxx'] - dims['minx']
                height_value = dims['maxy'] - dims['miny']
                axis_h, axis_v = ('YZ' if name in ('left', 'right') else
                                  'XY' if name in ('top', 'bottom') else 'XZ')
                if axis_h not in measured_axes:
                    dimension_h(drawing, ox + view['x'], ox + view['x'] + view['w'], oy + view['y'] + view['h'],
                                ('%.3f' % width_value).rstrip('0').rstrip('.'))
                    measured_axes.add(axis_h)
                # 竖直尺寸的旋转标签需要视图左侧的空间。每行只有最左边的视图有这个空隙；
                # 如果每个视图都画，紧凑六视图布局里标签会压到相邻视图的几何上。
                row_peers = [peer for peer in laid['views']
                             if abs(peer['label_top'] - view['label_top']) < 0.01]
                if axis_v not in measured_axes and row_peers and min(row_peers, key=lambda peer: peer['x']) is view:
                    dimension_v(drawing, ox + view['x'], oy + view['y'], oy + view['y'] + view['h'],
                                 ('%.3f' % height_value).rstrip('0').rstrip('.'))
                    measured_axes.add(axis_v)
                if callouts:
                    callout_state['count'] += draw_view_callouts(
                        drawing, mapped, dims, name, callouts, warnings, callout_state,
                        page_part_index, page_part_name)
                if dimensions:
                    dimension_state['count'] += draw_view_dimensions(
                        drawing, mapped, dims, name, dimensions, warnings, dimension_state,
                        page_part_index, page_part_name)
                if gdt:
                    gdt_state['count'] += draw_view_gdt(
                        drawing, mapped, dims, name, gdt, warnings, gdt_state,
                        page_part_index, page_part_name)
                if datums:
                    datum_state['count'] += draw_view_datums(
                        drawing, mapped, dims, name, datums, warnings, datum_state,
                        page_part_index, page_part_name)
            if meta.get('include_balloons', True):
                for balloon in view.get('balloons', []):
                    bx = ox + view['x'] + (float(balloon['x']) - dims['minx']) * ratio
                    by = oy + view['y'] + (dims['maxy'] - float(balloon['y'])) * ratio
                    balloon_requests.append({'number': balloon['number'], 'x': bx, 'y': by})
            drawing.view_boxes.append((ox + view['x'], oy + view['y'], view['w'], view['h']))
            drawing.view_layout.append({
                'name': name, 'rect_mm': [round(v, 5) for v in drawing.view_boxes[-1]],
                'origin_mm': [round(v, 5) for v in mapped((0, 0))],
            })
        cursor_y += laid['height'] + GROUP_GAP
    if balloon_requests:
        place_balloons(balloon_requests, drawing, sheet)
    apply_shared_annotation_solver(drawing, sheet)
    draw_bore_labels(drawing, bore_requests, warnings)
    draw_bore_table(drawing, sheet, warnings)
    return drawing


def audit_drawing(drawing):
    """
    自检：文本/文本、文本/几何、视图/视图、视图/保留区域重叠
    """
    issues = []
    texts = [(text_extent(item), item) for item in drawing.texts]
    for index in range(len(texts)):
        first, item = texts[index]
        for other, other_item in texts[index + 1:]:
            if rects_overlap(first, other, 0.3):
                issues.append({'kind': 'text-overlap', 'a': item['text'], 'b': other_item['text']})
    frame = getattr(drawing, 'frame', None)
    if frame:
        for box, item in texts:
            if item.get('layer') == 'ZONE':
                continue
            if (box[0] < frame['left'] - 0.6 or box[2] > frame['right'] + 0.6
                    or box[1] < frame['top'] - 0.6 or box[3] > frame['bottom'] + 0.6):
                issues.append({'kind': 'outside-frame', 'a': item['text']})
    view_boxes = list(getattr(drawing, 'view_boxes', []))
    for box, item in texts:
        if item.get('layer') in ('ZONE', 'CALLOUT', 'DIM'):
            continue
        for vx, vy, vw, vh in view_boxes:
            if rects_overlap(box, (vx, vy, vx + vw, vy + vh), 0.4):
                issues.append({'kind': 'text-over-geometry', 'a': item['text']})
                break
    for index, (vx, vy, vw, vh) in enumerate(view_boxes):
        view = (vx, vy, vx + vw, vy + vh)
        for ox, oy, ow, oh in view_boxes[index + 1:]:
            if rects_overlap(view, (ox, oy, ox + ow, oy + oh), 0.4):
                issues.append({'kind': 'view-overlap', 'a': 'view'})
        for reserved in getattr(drawing, 'reserved', []):
            other = (reserved['x'], reserved['y'], reserved['x'] + reserved['w'],
                     reserved['y'] + reserved['h'])
            if rects_overlap(view, other, 0.4):
                issues.append({'kind': 'view-over-reserved', 'a': 'view'})
    return issues


# 输出器
def fmtValue(value):
    return ('%.3f' % float(value)).rstrip('0').rstrip('.')


def color_hex(rgb):
    return '#%02x%02x%02x' % (int(rgb[0]), int(rgb[1]), int(rgb[2]))


def xml_escape(text):
    return (str(text).replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
            .replace('"', '&quot;').replace("'", '&apos;'))


def svg_font_family(drawing):
    if getattr(drawing, 'template', None) in COMPANY_TEMPLATES:
        return SHEET_FONT_STACK
    return 'Helvetica, Arial, PingFang SC, Microsoft YaHei, sans-serif'


def write_svg(drawing, target):
    lines = []
    lines.append('<?xml version="1.0" encoding="UTF-8"?>')
    lines.append('<svg xmlns="http://www.w3.org/2000/svg" width="' + fmtValue(drawing.width)
                 + 'mm" height="' + fmtValue(drawing.height) + 'mm" viewBox="0 0 '
                 + fmtValue(drawing.width) + ' ' + fmtValue(drawing.height) + '">')
    lines.append('  <title>iuniva engineering drawing</title>')
    lines.append('  <rect width="100%" height="100%" fill="#ffffff"/>')
    for item in drawing.lines:
        style = layer_style(item['layer'], item.get('width'), item.get('dash'))
        points = item['points']
        path_data = ' '.join(('M' if index == 0 else 'L') + fmtValue(point[0]) + ' ' + fmtValue(point[1])
                             for index, point in enumerate(points))
        dash = ''
        if style.get('dash'):
            dash = ' stroke-dasharray="' + ' '.join(fmtValue(value) for value in style['dash']) + '"'
        lines.append('  <path d="' + path_data + '" fill="none" stroke="' + color_hex(style['color'])
                     + '" stroke-width="' + fmtValue(max(0.05, style['width'])) + '"' + dash
                     + ' stroke-linecap="round" stroke-linejoin="round"/>')
    for item in drawing.texts:
        style = layer_style(item['layer'])
        color = item.get('color') or style['color']
        weight = 'bold' if item.get('weight') == 'bold' else 'normal'
        anchor = {'start': 'start', 'middle': 'middle', 'end': 'end'}.get(item.get('anchor'), 'start')
        rotate = ''
        if abs(float(item.get('rotate') or 0.0)) > 1e-9:
            rotate = ' transform="rotate(' + fmtValue(-float(item['rotate'])) + ' ' + fmtValue(item['x']) + ' ' + fmtValue(item['y']) + ')"'
        lines.append('  <text x="' + fmtValue(item['x']) + '" y="' + fmtValue(item['y']) + '"' + rotate
                     + ' font-family="' + (svg_font_family(drawing)) + '"'
                     + ' font-size="' + fmtValue(item['size']) + '" font-weight="' + weight
                     + '" fill="' + color_hex(color) + '" text-anchor="' + anchor + '">'
                     + xml_escape(item['text']) + '</text>')
    lines.append('</svg>')
    with open(target, 'w', encoding='utf-8') as handle:
        handle.write('\n'.join(lines) + '\n')
    if os.path.getsize(target) <= 0:
        raise RuntimeError('矢量图纸写出失败')


def write_linear_dimensions(msp, drawing):
    from ezdxf.enums import TextEntityAlignment

    def on_sheet(point):
        return point[0], drawing.height - point[1]

    attrs = {'layer': 'DIMENSIONS'}
    for spec in drawing.dimensions:
        item = spec['text']
        dim = msp.add_linear_dim(
            base=on_sheet(spec['base']), p1=on_sheet(spec['p1']), p2=on_sheet(spec['p2']),
            angle=spec['angle'], dimstyle='Standard', text=spec.get('override', '<>'), dxfattribs=attrs,
            override={'dimlfac': 1 / drawing.scale_ratio, 'dimdec': 3, 'dimzin': 8,
                      'dimtxt': item['size'], 'dimasz': 2.2, 'dimgap': 0.8, 'dimtad': 1})
        dim.render()
        # 共用跨格式排版后的图元，保留原生测量点和 <>，让 CAD 修改后可以重算。
        block = dim.dimension.get_geometry_block()
        block.delete_all_entities()
        for line in spec['glyphs']:
            block.add_line(*map(on_sheet, line['points']), dxfattribs=attrs)
        label = block.add_text(item['text'], height=item['size'],
                               dxfattribs={**attrs, 'rotation': spec['angle']})
        label.set_placement(on_sheet((item['x'], item['y'])), align=TextEntityAlignment.CENTER)


def write_dxf(drawing, target, version='R2010', setup=True, check=True):
    import ezdxf
    from ezdxf.enums import TextEntityAlignment
    doc = ezdxf.new(version, setup=setup)
    doc.header['$INSUNITS'] = 4  # 毫米
    doc.header['$MEASUREMENT'] = 1
    doc.header['$LTSCALE'] = 1.0
    layer_specs = [
        ('FRAME', 7, 50), ('TITLE', 7, 35), ('VISIBLE', 7, 50),
        ('HIDDEN', 8, 25), ('NOTES', 8, 18), ('CENTER', 8, 25), ('DIMENSIONS', 7, 25),
    ]
    for name, pattern in [('DASHED', [4.5, 3, -1.5]), ('CENTER', [11.5, 8, -1.5, 0.5, -1.5])]:
        if name not in doc.linetypes:
            doc.linetypes.add(name, pattern=pattern)
    for name, color, lineweight in layer_specs:
        kwargs = {'color': color}
        if name in ('HIDDEN', 'CENTER'):
            kwargs['linetype'] = 'DASHED' if name == 'HIDDEN' else 'CENTER'
        try:
            layer = doc.layers.add(name, **kwargs)
            layer.dxf.lineweight = lineweight
        except Exception:
            pass
    msp = doc.modelspace()
    height = drawing.height

    def entity_layer(layer):
        return DXF_LAYER.get(layer, 'NOTES')

    write_linear_dimensions(msp, drawing)
    for item in drawing.lines:
        if item.get('dimension'):
            continue
        layer = entity_layer(item['layer'])
        points = [(float(x), float(height - y)) for x, y in item['points']]
        if len(points) < 2:
            continue
        attrs = {'layer': layer}
        if item.get('arc'):
            (x, y), radius, angles = item['arc']
            if angles is None:
                msp.add_circle((x, height - y), radius, dxfattribs=attrs)
            else:
                msp.add_arc((x, height - y), radius, math.degrees(angles[0]) % 360,
                            math.degrees(angles[1]) % 360, dxfattribs=attrs)
        elif len(points) == 2 and layer in ('VISIBLE', 'HIDDEN', 'CENTER'):
            msp.add_line(*points, dxfattribs=attrs)
        else:
            msp.add_lwpolyline(points, dxfattribs=attrs)
    align_map = {
        'start': getattr(TextEntityAlignment, 'LEFT', 'LEFT'),
        'middle': getattr(TextEntityAlignment, 'CENTER', 'CENTER'),
        'end': getattr(TextEntityAlignment, 'RIGHT', 'RIGHT'),
    }
    for item in drawing.texts:
        if item.get('dimension'):
            continue
        value = item['text']
        if item.get('prefer_ascii') and item.get('ascii'):
            value = item['ascii']
        elif item.get('ascii') and (not value or all(ord(ch) < 128 for ch in value)):
            value = value
        if not value:
            continue
        try:
            entity = msp.add_text(value, height=max(0.5, float(item['size'])),
                                  dxfattribs={'layer': 'NOTES',
                                              'rotation': float(item.get('rotate') or 0.0)})
            entity.set_placement((float(item['x']), float(height - item['y'])),
                                 align=align_map.get(item.get('anchor'), align_map['start']))
        except Exception:
            continue
    try:
        doc.header['$EXTMIN'] = (0.0, 0.0, 0.0)
        doc.header['$EXTMAX'] = (float(drawing.width), float(drawing.height), 0.0)
    except Exception:
        pass
    doc.saveas(target)
    if check:
        check_doc = ezdxf.readfile(target)
        if len(check_doc.modelspace()) < 1:
            raise RuntimeError('二维图纸写出失败')
        if len(check_doc.modelspace().query('DIMENSION')) != len(drawing.dimensions) or check_doc.audit().has_errors:
            raise RuntimeError('二维图纸校验失败')


def register_pdf_fonts():
    from reportlab.pdfbase import pdfmetrics
    from reportlab.pdfbase.cidfonts import UnicodeCIDFont
    try:
        pdfmetrics.registerFont(UnicodeCIDFont('STSong-Light'))
    except Exception:
        pass


def has_cjk(text):
    return any(ord(char) > 127 for char in str(text or ''))


def write_pdf(drawings, target, meta):
    try:
        from reportlab.lib.units import mm
        from reportlab.pdfgen import canvas
    except Exception:
        meta['pdf_mode'] = 'raster'
        return write_pdf_pillow(drawings, target)
    meta['pdf_mode'] = 'vector'
    register_pdf_fonts()
    first = drawings[0]
    pdf = canvas.Canvas(target, pagesize=(first.width * mm, first.height * mm), pageCompression=1)
    try:
        pdf.setTitle(str(meta.get('title', 'iuniva drawing')))
        pdf.setAuthor('planb-cad-convert')
        pdf.setSubject('CAD drawing sheet generated by planb-cad-convert')
        pdf.setCreator('planb-cad-convert / OCCT HLR')
    except Exception:
        pass
    for drawing in drawings:
        width = drawing.width
        height = drawing.height
        pdf.setPageSize((width * mm, height * mm))
        pdf.setLineCap(1)
        pdf.setLineJoin(1)
        for item in drawing.lines:
            style = layer_style(item['layer'], item.get('width'), item.get('dash'))
            rgb = [channel / 255.0 for channel in style['color']]
            pdf.setStrokeColorRGB(*rgb)
            pdf.setLineWidth(max(0.05, style['width']) * mm)
            if style.get('dash'):
                pdf.setDash([value * mm for value in style['dash']], 0)
            else:
                pdf.setDash([], 0)
            points = item['points']
            path = pdf.beginPath()
            path.moveTo(points[0][0] * mm, (height - points[0][1]) * mm)
            for point in points[1:]:
                path.lineTo(point[0] * mm, (height - point[1]) * mm)
            pdf.drawPath(path, stroke=1, fill=0)
        pdf.setDash([], 0)
        for item in drawing.texts:
            value = item['text']
            if not value:
                continue
            style = layer_style(item['layer'])
            color = item.get('color') or style['color']
            pdf.setFillColorRGB(color[0] / 255.0, color[1] / 255.0, color[2] / 255.0)
            # 标注标签（特征标注、线性尺寸、GD&T 框）使用 Ø / × / R：STSong CID 回退字体没有 Ø 字形，
            # 但这些都是普通 WinAnsi 字形，因此拉丁字符标注仍用 Helvetica
            # （CJK 标注仍用 STSong-Light）。
            latin_annotation = (item.get('layer') in ('CALLOUT', 'DIM')
                                and all(ord(char) <= 0xFF for char in value))
            if latin_annotation:
                font_name = 'Helvetica-Bold' if item.get('weight') == 'bold' else 'Helvetica'
            elif has_cjk(value):
                font_name = 'STSong-Light'
            elif item.get('weight') == 'bold':
                font_name = 'Helvetica-Bold'
            else:
                font_name = 'Helvetica'
            pdf.setFont(font_name, max(0.5, float(item['size'])) * mm)
            x = item['x'] * mm
            y = (height - item['y']) * mm
            anchor = item.get('anchor', 'start')
            rotate = float(item.get('rotate') or 0.0)
            if abs(rotate) > 1e-9:
                pdf.saveState()
                pdf.translate(x, y)
                pdf.rotate(rotate)
                if anchor == 'middle':
                    pdf.drawCentredString(0, 0, value)
                elif anchor == 'end':
                    pdf.drawRightString(0, 0, value)
                else:
                    pdf.drawString(0, 0, value)
                pdf.restoreState()
            elif anchor == 'middle':
                pdf.drawCentredString(x, y, value)
            elif anchor == 'end':
                pdf.drawRightString(x, y, value)
            else:
                pdf.drawString(x, y, value)
        pdf.showPage()
    pdf.save()
    with open(target, 'rb') as handle:
        if handle.read(4) != b'%PDF':
            raise RuntimeError('PDF 图纸写出失败')


def write_pdf_pillow(drawings, target):
    # 同一套图纸共用分辨率，按物理图幅确定像素数，避免回退时打印比例漂移。
    dpi = min(200, 25.4 * 5200 / max(max(d.width, d.height) for d in drawings))
    images = [render_drawing_image(d, long_edge=round(max(d.width, d.height) * dpi / 25.4),
                                   supersample=1) for d in drawings]
    images[0].save(target, 'PDF', resolution=dpi, save_all=True, append_images=images[1:])


FONT_CACHE = {}


def font_candidates(cjk, bold, template=False):
    system = ['/System/Library/Fonts/Supplemental']
    # Windows 出图（PNG / 图像库 PDF 回退）必须能找到中文字体，否则标题栏中文会变成方框。
    windows = os.path.join(os.environ.get('WINDIR', 'C:\\Windows'), 'Fonts')
    win_cjk = [
        os.path.join(windows, 'msyhbd.ttc' if bold else 'msyh.ttc'),
        os.path.join(windows, 'msyh.ttc'),
        os.path.join(windows, 'simhei.ttf'),
        os.path.join(windows, 'simsun.ttc'),
    ]
    win_latin = [
        os.path.join(windows, 'arialbd.ttf' if bold else 'arial.ttf'),
        os.path.join(windows, 'arial.ttf'),
    ]
    if cjk:
        return win_cjk + [
            system[0] + '/Arial Unicode.ttf',
            '/System/Library/Fonts/PingFang.ttc',
            '/System/Library/Fonts/STHeiti Medium.ttc',
            '/System/Library/Fonts/STHeiti Light.ttc',
        '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc',
            '/usr/share/fonts/truetype/noto/NotoSansCJK-Regular.ttc',
            '/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc',
        ]
    candidates = list(win_latin)
    if bold:
        candidates.extend([system[0] + '/Arial Bold.ttf', system[0] + '/Arial Unicode.ttf'])
    candidates.extend([
        system[0] + '/Arial.ttf',
        '/System/Library/Fonts/Helvetica.ttc',
        '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf' if bold else '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',
        'DejaVuSans-Bold.ttf' if bold else 'DejaVuSans.ttf',
    ])
    return candidates


def load_pil_font(size_px, bold=False, cjk=False, template=False):
    from PIL import ImageFont
    key = (int(size_px), bool(bold), bool(cjk), bool(template))
    if key in FONT_CACHE:
        return FONT_CACHE[key]
    font = None
    for candidate in font_candidates(cjk, bold, template):
        try:
            font = ImageFont.truetype(candidate, int(max(6, size_px)))
            break
        except Exception:
            continue
    if font is None:
        try:
            font = ImageFont.load_default(size=int(max(6, size_px)))
        except TypeError:
            font = ImageFont.load_default()
    FONT_CACHE[key] = font
    return font


def dashed_segments(points, pattern):
    phase = 0
    remaining = pattern[0]
    for index in range(len(points) - 1):
        start = points[index]
        end = points[index + 1]
        dx = end[0] - start[0]
        dy = end[1] - start[1]
        length = math.hypot(dx, dy)
        if length <= 1e-9:
            continue
        ux, uy = dx / length, dy / length
        cursor = 0.0
        while cursor < length:
            stop = min(cursor + remaining, length)
            if phase % 2 == 0:
                yield [(start[0] + ux * cursor, start[1] + uy * cursor),
                       (start[0] + ux * stop, start[1] + uy * stop)]
            remaining -= stop - cursor
            cursor = stop
            if remaining < 1e-8:
                phase = (phase + 1) % len(pattern)
                remaining = pattern[phase]


def render_drawing_image(drawing, long_edge=1800, supersample=2):
    from PIL import Image, ImageDraw
    factor = (float(long_edge) / max(drawing.width, drawing.height)) * supersample
    width = max(320, int(round(drawing.width * factor)))
    height = max(240, int(round(drawing.height * factor)))
    image = Image.new('RGB', (width, height), (255, 255, 255))
    draw = ImageDraw.Draw(image)
    for item in drawing.lines:
        style = layer_style(item['layer'], item.get('width'), item.get('dash'))
        color = tuple(int(channel) for channel in style['color'])
        line_width = max(1, int(round(style['width'] * factor)))
        points = [(float(point[0]) * factor, float(point[1]) * factor) for point in item['points']]
        if len(points) < 2:
            continue
        if style.get('dash'):
            for segment in dashed_segments(points, [v * factor for v in style['dash']]):
                draw.line(segment, fill=color, width=line_width)
        else:
            draw.line(points, fill=color, width=line_width, joint='curve')
    for item in drawing.texts:
        value = item['text']
        cjk = has_cjk(value)
        if not cjk and item.get('prefer_ascii') and item.get('ascii'):
            value = item['ascii']
        font = load_pil_font(item['size'] * factor, bold=item.get('weight') == 'bold', cjk=cjk, template=getattr(drawing, 'template', None) in COMPANY_TEMPLATES)
        style = layer_style(item['layer'])
        color = item.get('color') or style['color']
        rotate = float(item.get('rotate') or 0.0)
        try:
            if abs(rotate) > 1e-9:
                draw_rotated_text(draw, item, value, font, tuple(int(channel) for channel in color), factor, rotate)
            else:
                anchor = {'start': 'ls', 'middle': 'ms', 'end': 'rs'}.get(item.get('anchor'), 'ls')
                draw.text((item['x'] * factor, item['y'] * factor), value, font=font,
                          fill=tuple(int(channel) for channel in color), anchor=anchor)
        except Exception:
            draw.text((item['x'] * factor, item['y'] * factor), ascii_text(value), font=font,
                      fill=tuple(int(channel) for channel in color))
    if supersample > 1:
        image = image.resize((max(1, int(round(width / supersample))), max(1, int(round(height / supersample)))),
                             Image.Resampling.LANCZOS)
    return image


def draw_rotated_text(draw, item, value, font, color, factor, rotate):
    """
    为竖直尺寸贴 90 度旋转文本（图像库 不支持旋转）
    """
    from PIL import Image, ImageDraw
    bbox = font.getbbox(value)
    pad = 3
    width = max(1, bbox[2] - bbox[0] + pad * 2)
    height = max(1, bbox[3] - bbox[1] + pad * 2)
    layer = Image.new('RGBA', (width, height), (0, 0, 0, 0))
    ImageDraw.Draw(layer).text((pad - bbox[0], pad - bbox[1]), value, font=font, fill=color)
    layer = layer.rotate(-90 if rotate > 0 else 90, expand=True)
    x = item['x'] * factor
    y = item['y'] * factor
    anchor = item.get('anchor', 'start')
    if anchor == 'middle':
        draw._image.paste(layer, (int(x - layer.width / 2), int(y - layer.height / 2)), layer)
    elif anchor == 'end':
        draw._image.paste(layer, (int(x - layer.width), int(y - layer.height)), layer)
    else:
        draw._image.paste(layer, (int(x), int(y - layer.height)), layer)


def write_png(drawing, target):
    image = render_drawing_image(drawing)
    image.save(target, format='PNG', optimize=True)


class DwgUnavailable(RuntimeError):
    pass


class DxfTooLarge(RuntimeError):
    """
    总装图/大图纸直接整图拉伸没有工程意义，提前拦截
    """

    def __init__(self, message, entities=0, inserts=0):
        super().__init__(message)
        self.entities = int(entities)
        self.inserts = int(inserts)


def find_executable(env_name, names):
    configured = os.environ.get(env_name)
    if configured and os.path.exists(configured):
        return configured
    for name in names:
        found = shutil.which(name)
        if found:
            return found
    return None


def convert_dxf_to_dwg(dxf_path, dwg_path):
    converter = find_executable('PLANB_DXF2DWG', ['dxf2dwg'])
    if not converter:
        raise DwgUnavailable('当前环境无法生成 DWG 图纸，已跳过 DWG 输出；'
                             '请改用 DXF、PDF 或矢量图，或让管理员启用 DWG 转换能力后重试。')
    if os.path.exists(dwg_path):
        os.remove(dwg_path)
    try:
        subprocess.run([converter, '-y', '-o', dwg_path, dxf_path], capture_output=True,
                       text=True, timeout=180)
    except Exception:
        raise RuntimeError('DWG 图纸生成失败，请改用 DXF、PDF 或矢量图')
    if not os.path.exists(dwg_path) or os.path.getsize(dwg_path) <= 0:
        raise RuntimeError('DWG 图纸生成失败，请改用 DXF、PDF 或矢量图')
    with open(dwg_path, 'rb') as handle:
        magic = handle.read(6)
    if not magic.startswith(b'AC10'):
        raise RuntimeError('DWG 图纸生成结果无效，请改用 DXF、PDF 或矢量图')
    return os.path.basename(converter)


def write_outputs(drawings, out_dir, name, formats, meta, warnings):
    # 在同一文件系统内写齐本批次，避免作业中断毁掉旧图，或把上次残页算作新图。
    with tempfile.TemporaryDirectory(prefix='.drawings-', dir=out_dir) as stage:
        files = render_outputs(drawings, stage, name, formats, meta, warnings)
        ready = []
        for fmt in formats:
            group = [item for item in files if item['format'] == fmt]
            if fmt == 'pdf':
                complete = len(group) == 1 and group[0]['pages'] == len(drawings)
            else:
                complete = [f['page'] for f in group] == list(range(1, len(drawings) + 1))
            if complete:
                ready.extend(group)
            elif fmt == 'dwg':
                warnings.append('DWG 图纸未完整生成，已保留原有文件。')
            else:
                raise RuntimeError(fmt.upper() + ' 缺页，本次未替换原图。')
        meta['output_formats'] = list(dict.fromkeys(item['format'] for item in ready))
        if meta.get('pdf_mode') == 'raster':
            warnings.append('当前环境无法生成矢量 PDF，已生成图片式 PDF。请按实际图幅打印并复核比例。')
        publish_drawings(ready, out_dir)
        return ready


def publish_drawings(files, out_dir):
    backups = tempfile.mkdtemp(prefix='.previous-', dir=out_dir)
    changes = []
    try:
        for item in files:
            source = item['path']
            target = os.path.join(out_dir, os.path.basename(source))
            old = None
            if os.path.lexists(target):
                if os.path.islink(target) or not os.path.isfile(target):
                    raise ValueError('图纸目标不是普通文件，已停止替换 ' + target)
                old = os.path.join(backups, os.path.basename(source))
                os.replace(target, old)
            changes.append((target, old))
            os.replace(source, target)
            item['path'] = target
    except Exception as error:
        restore_errors = []
        for target, old in reversed(changes):
            try:
                if old:
                    os.replace(old, target)
                elif os.path.isfile(target):
                    os.remove(target)
            except OSError as exc:
                restore_errors.append(str(exc))
        if restore_errors:
            raise RuntimeError('未能完整恢复图纸，原件备份保留在 ' + backups) from error
        shutil.rmtree(backups, ignore_errors=True)
        raise
    shutil.rmtree(backups, ignore_errors=True)


def render_outputs(drawings, out_dir, name, formats, meta, warnings):
    files = []
    multi = len(drawings) > 1
    dwg_missing = False
    for fmt in formats:
        if fmt == 'pdf':
            target = os.path.join(out_dir, name + '.pdf')
            write_pdf(drawings, target, meta)
            if os.path.getsize(target) > 0:
                files.append({'format': 'pdf', 'path': target, 'bytes': os.path.getsize(target),
                              'pages': len(drawings)})
            continue
        if fmt == 'dwg' and dwg_missing:
            continue
        for index, drawing in enumerate(drawings):
            suffix = '' if not multi else '-第' + str(index + 1) + '页'
            target = os.path.join(out_dir, name + suffix + '.' + fmt)
            try:
                if fmt == 'svg':
                    write_svg(drawing, target)
                elif fmt == 'dxf':
                    write_dxf(drawing, target)
                elif fmt == 'png':
                    write_png(drawing, target)
                elif fmt == 'dwg':
                    temp_dir = tempfile.mkdtemp(prefix='.dwg-', dir=out_dir)
                    try:
                        dxf_target = os.path.join(temp_dir, 'sheet.dxf')
                        write_dxf(drawing, dxf_target, version='R2000', setup=False, check=False)
                        converter = convert_dxf_to_dwg(dxf_target, target)
                        warnings.append('DWG 图纸由本机转换工具生成，复杂图纸可能存在兼容性差异，请人工复核。')
                    finally:
                        shutil.rmtree(temp_dir, ignore_errors=True)
                else:
                    continue
            except DwgUnavailable as error:
                warnings.append(str(error))
                dwg_missing = True
                break
            except Exception:
                warnings.append(fmt_label(fmt) + '输出失败，请检查输出目录与图纸内容后重试。')
                continue
            if os.path.exists(target) and os.path.getsize(target) > 0:
                files.append({'format': fmt, 'path': target, 'bytes': os.path.getsize(target),
                              'page': index + 1})
    return files


# 2D 解析
def local_name(tag):
    return tag.rsplit('}', 1)[-1] if '}' in tag else tag


def point_in_polygon(x, y, polygon):
    inside = False
    count = len(polygon)
    j = count - 1
    for i in range(count):
        xi, yi = polygon[i]
        xj, yj = polygon[j]
        if ((yi > y) != (yj > y)) and (x < (xj - xi) * (y - yi) / ((yj - yi) if yj != yi else 1e-12) + xi):
            inside = not inside
        j = i
    return inside


def polygon_centroid(polygon):
    area = 0.0
    cx = 0.0
    cy = 0.0
    count = len(polygon)
    for i in range(count):
        x0, y0 = polygon[i]
        x1, y1 = polygon[(i + 1) % count]
        cross = x0 * y1 - x1 * y0
        area += cross
        cx += (x0 + x1) * cross
        cy += (y0 + y1) * cross
    if abs(area) < 1e-9:
        xs = [point[0] for point in polygon]
        ys = [point[1] for point in polygon]
        return sum(xs) / len(xs), sum(ys) / len(ys)
    area *= 0.5
    return cx / (6.0 * area), cy / (6.0 * area)


def profile_sample_point(polygon):
    cx, cy = polygon_centroid(polygon)
    if point_in_polygon(cx, cy, polygon):
        return cx, cy
    # 凹轮廓的质心可能落在轮廓外：用水平扫描线找最宽的内部区间，保证测试点严格在内部
    ys = sorted({float(point[1]) for point in polygon})
    best = None
    for index in range(len(ys) - 1):
        low, high = ys[index], ys[index + 1]
        if high - low <= 1e-9:
            continue
        y = (low + high) / 2.0
        xs = []
        count = len(polygon)
        for edge in range(count):
            x0, y0 = polygon[edge]
            x1, y1 = polygon[(edge + 1) % count]
            if (y0 > y) != (y1 > y):
                xs.append(x0 + (x1 - x0) * (y - y0) / (y1 - y0))
        xs.sort()
        for pair in range(0, len(xs) - 1, 2):
            width = xs[pair + 1] - xs[pair]
            x = (xs[pair] + xs[pair + 1]) / 2.0
            if width > 0 and point_in_polygon(x, y, polygon):
                if best is None or width > best[0]:
                    best = (width, (x, y))
    if best is not None:
        return best[1]
    for index in range(len(polygon)):
        x0, y0 = polygon[index]
        x1, y1 = polygon[(index + 1) % len(polygon)]
        mx, my = (x0 + x1) / 2.0, (y0 + y1) / 2.0
        if point_in_polygon(mx, my, polygon):
            return mx, my
    return polygon[0]


def shoelace(polygon):
    total = 0.0
    for index in range(len(polygon)):
        x0, y0 = polygon[index]
        x1, y1 = polygon[(index + 1) % len(polygon)]
        total += x0 * y1 - x1 * y0
    return abs(total) * 0.5


def dxf_unit_scale(doc, warnings=None):
    try:
        units = int(doc.header.get('$INSUNITS', 0))
    except Exception:
        units = 0
    # 微英寸、密耳和美国测量单位不在通用换算库的支持范围内。
    survey_foot = 1200000 / 3937
    mapping = {1: 25.4, 2: 304.8, 3: 1609344.0, 4: 1.0, 5: 10.0, 6: 1000.0, 7: 1000000.0,
               8: 25.4e-6, 9: 0.0254, 10: 914.4, 11: 1e-7, 12: 1e-6, 13: 0.001,
               14: 100.0, 15: 10000.0, 16: 100000.0, 17: 1e12, 18: 149597870700000.0,
               19: 9.4607304725808e18, 20: 3.085677581491367e19,
               21: survey_foot, 22: survey_foot / 12, 23: survey_foot * 3, 24: survey_foot * 5280}
    if units not in mapping and warnings is not None:
        warnings.append('图纸单位缺失或无法识别，暂按毫米处理，请用已知尺寸复核比例。')
    return mapping.get(units, 1.0), units


def read_dxf(path, warnings):
    import ezdxf
    try:
        return ezdxf.readfile(path)
    except Exception as error:
        try:
            from ezdxf import recover
            doc, auditor = recover.readfile(path)
            if len(auditor.errors) > 0:
                warnings.append('图纸读取时已自动修复部分问题，仍有部分图元需要复核。')
            return doc
        except Exception:
            raise error


MAX_DXF_ENTITIES = 20000
MAX_CONTOURS = 3000
MAX_CHAINS = 6000


def chain_open_chains(chains, warnings, gap_mm=None, max_chains=MAX_CHAINS):
    """
    把 LINE/ARC/SPLINE 折线首尾相接成闭合轮廓。

    容差按当前选区/块的实际尺寸自适应（不再用整图对角线），并限制参与链接的线段数，
    避免总装图里几千条散线把 O(n²) 拼接拖死
    """
    if len(chains) > int(max_chains):
        raise DxfTooLarge(
            '选区内开放线段过多（%d 条，上限 %d）；请缩小框选范围，或按图层、块参照只取一个零件或视图。'
            % (len(chains), int(max_chains)))
    xs = [point[0] for chain in chains for point in chain]
    ys = [point[1] for chain in chains for point in chain]
    extent = max(max(xs) - min(xs), max(ys) - min(ys)) if xs else 0.0
    if gap_mm is not None and float(gap_mm) > 0:
        tolerance = float(gap_mm)
    else:
        tolerance = max(0.01, min(1.0, extent * 0.003))
    warnings.append('曲线端点自动吸附容差 %.3f 毫米（按选区尺寸 %.1f 毫米自适应）' % (tolerance, extent))

    def joined(first, second):
        return abs(first[0] - second[0]) <= tolerance and abs(first[1] - second[1]) <= tolerance

    def distance(first, second):
        return math.hypot(first[0] - second[0], first[1] - second[1])

    used = [False] * len(chains)
    loops = []
    leftovers = 0
    for index in range(len(chains)):
        if used[index]:
            continue
        used[index] = True
        points = list(chains[index])
        parts = [chains[index]]
        extended = True
        while extended:
            if len(points) >= 4 and distance(points[0], points[-1]) < 1e-7:
                break
            extended = False
            best = None
            for other_index in range(len(chains)):
                if used[other_index]:
                    continue
                other = chains[other_index]
                if len(other) < 2:
                    continue
                # 候选按端点最近距离选择，而不是按实体顺序先到先得：
                # 相邻轮廓端点多处可接时，先接错的会把两个零件拼成一条错误轮廓。
                if joined(points[-1], other[0]):
                    candidate = (distance(points[-1], other[0]), other_index, 'end_start')
                    if best is None or candidate < best:
                        best = candidate
                if joined(points[-1], other[-1]):
                    candidate = (distance(points[-1], other[-1]), other_index, 'end_end')
                    if best is None or candidate < best:
                        best = candidate
                if joined(points[0], other[-1]):
                    candidate = (distance(points[0], other[-1]), other_index, 'start_end')
                    if best is None or candidate < best:
                        best = candidate
                if joined(points[0], other[0]):
                    candidate = (distance(points[0], other[0]), other_index, 'start_start')
                    if best is None or candidate < best:
                        best = candidate
            if best is not None:
                _gap, other_index, mode = best
                other = chains[other_index]
                segment = other
                if mode in ('end_end', 'start_start') and isinstance(other, Profile):
                    segment = other.reversed()
                if mode.startswith('end'):
                    parts.append(segment)
                else:
                    parts.insert(0, segment)
                if mode == 'end_start':
                    points = points + other[1:]
                elif mode == 'end_end':
                    points = points + list(reversed(other))[1:]
                elif mode == 'start_end':
                    points = other[:-1] + points
                else:
                    points = list(reversed(other))[:-1] + points
                used[other_index] = True
                extended = True
        if len(points) >= 4 and joined(points[0], points[-1]):
            loop = dedupe([round_point(point, 5) for point in points[:-1]])
            if len(loop) >= 3 and shoelace(loop) > 1e-6:
                result = closed_profile(loop, parts)
                if result is loop and any(isinstance(part, Profile) and
                                          any(len(edge) == 3 for edge in part.segments) for part in parts):
                    warnings.append('含圆弧的轮廓已按折线近似拉伸，请复核轮廓')
                loops.append(result)
                continue
        leftovers += 1
    if loops:
        warnings.append('已把 ' + str(len(loops)) + ' 组线段与圆弧首尾相连成闭合轮廓')
    return loops, leftovers


def ocs_point(entity, point):
    """
    块内镜像/旋转后的 OCS 实体（CIRCLE/ARC/POINT/LWPOLYLINE）转 WCS
    """
    try:
        extrusion = entity.dxf.get('extrusion', None)
        if extrusion is None:
            return point
        from ezdxf.math import OCS
        return OCS(extrusion).to_wcs(point)
    except Exception:
        return point


def cheap_entity_extents(entity, block_cache, depth=0):
    """
    区域过滤用的轻量包围盒：避免 DXF 解析库.bbox 递归展开块引用（总装图上会慢几个数量级）
    """
    kind = entity.dxftype()
    try:
        if kind == 'LINE':
            start, end = entity.dxf.start, entity.dxf.end
            return (min(start.x, end.x), min(start.y, end.y),
                    max(start.x, end.x), max(start.y, end.y))
        if kind in ('CIRCLE', 'ARC'):
            center = ocs_point(entity, entity.dxf.center)
            radius = float(entity.dxf.radius)
            return (center.x - radius, center.y - radius,
                    center.x + radius, center.y + radius)
        if kind == 'POINT':
            location = ocs_point(entity, entity.dxf.location)
            return (location.x, location.y, location.x, location.y)
        if kind == 'LWPOLYLINE':
            elevation = float(entity.dxf.get('elevation', 0.0) or 0.0)
            points = [ocs_point(entity, (x, y, elevation))
                      for x, y in entity.get_points('xy')]
            if points:
                xs = [point.x for point in points]
                ys = [point.y for point in points]
                return (min(xs), min(ys), max(xs), max(ys))
        if kind == 'POLYLINE':
            points = [(vertex.dxf.location.x, vertex.dxf.location.y) for vertex in entity.vertices]
            if points:
                xs = [point[0] for point in points]
                ys = [point[1] for point in points]
                return (min(xs), min(ys), max(xs), max(ys))
        if kind == 'SPLINE':
            points = list(entity.control_points) + list(entity.fit_points)
            if points:
                xs = [point.x for point in points]
                ys = [point.y for point in points]
                return (min(xs), min(ys), max(xs), max(ys))
        if kind == 'ELLIPSE':
            center, major = entity.dxf.center, entity.dxf.major_axis
            radius = math.hypot(major.x, major.y) * max(1.0, float(entity.dxf.ratio))
            return (center.x - radius, center.y - radius,
                    center.x + radius, center.y + radius)
        if kind == 'INSERT':
            block = entity.doc.blocks.get(entity.dxf.name) if entity.doc else None
            if block is None:
                return None
            base = cheap_block_extents(block, block_cache, depth + 1)
            if base is None:
                return None
            matrix = entity.matrix44()
            corners = [matrix.transform((x, y, 0.0))
                       for x in (base[0], base[2]) for y in (base[1], base[3])]
            xs = [point.x for point in corners]
            ys = [point.y for point in corners]
            return (min(xs), min(ys), max(xs), max(ys))
    except Exception:
        pass
    return None


def cheap_block_extents(block, block_cache, depth=0):
    key = block.name
    if key in block_cache:
        return block_cache[key]
    if depth > 8:
        return None
    block_cache[key] = None  # 防止自引用块无限递归
    low = [float('inf'), float('inf')]
    high = [float('-inf'), float('-inf')]
    found = False
    for entity in block:
        extents = cheap_entity_extents(entity, block_cache, depth + 1)
        if extents is None:
            continue
        low[0] = min(low[0], extents[0])
        low[1] = min(low[1], extents[1])
        high[0] = max(high[0], extents[2])
        high[1] = max(high[1], extents[3])
        found = True
    block_cache[key] = (low[0], low[1], high[0], high[1]) if found else None
    return block_cache[key]


def entity_extents(entity, block_cache):
    return cheap_entity_extents(entity, block_cache, 0)


def box_intersects(first, second):
    return not (first[2] < second[0] or first[0] > second[2]
                or first[3] < second[1] or first[1] > second[3])


def profile_center(polygon):
    xs = [point[0] for point in polygon]
    ys = [point[1] for point in polygon]
    return (min(xs) + max(xs)) / 2.0, (min(ys) + max(ys)) / 2.0


def profiles_bbox(profiles):
    xs = [point[0] for polygon in profiles for point in polygon]
    ys = [point[1] for polygon in profiles for point in polygon]
    if not xs:
        return None
    return [min(xs), min(ys), max(xs), max(ys)]


def normalize_region(region):
    if region in (None, '', []):
        return None
    try:
        x0, y0, x1, y1 = [float(value) for value in region]
    except Exception:
        raise ValueError('框选范围必须由四个数字组成（图纸坐标）')
    return (min(x0, x1), min(y0, y1), max(x0, x1), max(y0, y1))


def collect_planar(entity, unit_scale, flatten, closed, chains):
    try:
        profile = planar_profile(entity, unit_scale, flatten * unit_scale)
    except (ValueError, AttributeError, TypeError, ZeroDivisionError, StopIteration):
        return False
    if not profile:
        return False
    if profile.circle:
        closed.append(profile)
    elif len(profile) >= 4 and math.dist(profile[0], profile[-1]) < 1e-7:
        profile.pop()
        if shoelace(profile) < 1e-6:
            return False
        closed.append(profile)
    else:
        chains.append(profile)
    return True


def extract_dxf_profiles(path, layers=None, region=None, blocks=None, meta=None,
                         gap_mm=None, max_chains=MAX_CHAINS,
                         flatten_mm=DEFAULT_VECTOR_PRECISION_MM):
    """
    从 DXF 提取闭合轮廓。

    ``region`` / ``layers`` / ``blocks`` 用于从总装图里只取一个视图/零件：
    先按实体范围与图层/块名过滤（避免展开整图的上千个块），再按轮廓中心点裁剪。
    未提供任何过滤且实体数超过阈值时抛 ``DxfTooLarge``，不做无意义的整图拉伸
    """
    from ezdxf import path as ezpath
    warnings = []
    doc = read_dxf(path, warnings)
    unit_scale, insunits = dxf_unit_scale(doc, warnings)
    # 展平容差是 mm；解析库的 flattening 按图纸单位计算，必须除以单位换算系数
    # （米制图纸 1 单位=1000 mm 时，固定 0.05 单位会被放大成 50 mm 误差）。
    flatten = max(1e-7, float(flatten_mm) / max(unit_scale, 1e-12))
    msp = doc.modelspace()
    block_cache = {}
    layer_set = {str(item) for item in (layers or []) if str(item).strip()} or None
    block_set = {str(item) for item in (blocks or []) if str(item).strip()} or None
    region_box = normalize_region(region)
    total_entities = len(msp)
    insert_count = len(msp.query('INSERT'))
    max_entities = int((meta or {}).get('maxEntities') or MAX_DXF_ENTITIES)
    if meta is not None:
        meta.update({
            'entities': total_entities,
            'inserts': insert_count,
            'region': list(region_box) if region_box else None,
            'layers': sorted(layer_set) if layer_set else None,
            'blocks': sorted(block_set) if block_set else None,
        })
        try:
            extmin, extmax = doc.header.get('$EXTMIN'), doc.header.get('$EXTMAX')
            if extmin and extmax and abs(float(extmin[0])) < 1e12:
                meta['drawingBbox'] = [float(extmin[0]), float(extmin[1]),
                                       float(extmax[0]), float(extmax[1])]
        except Exception:
            pass
    if not (layer_set or block_set or region_box) and total_entities > max_entities:
        raise DxfTooLarge(
            '图纸过大（%d 个模型空间实体、%d 个块参照），疑似总装图；整图拉伸会生成大量无关轮廓。'
            '请框选图纸范围，或按图层、块参照只转换一个视图或零件；确需整图转换时请显式跳过整图保护。'
            % (total_entities, insert_count),
            total_entities, insert_count)
    closed = []
    chains = []
    open_count = 0
    skipped = 0
    exploded = 0
    hatch_count = 0
    skip_types = ('TEXT', 'MTEXT', 'DIMENSION', 'LEADER', 'POINT', 'ATTDEF', 'ATTRIB', 'VIEWPORT',
                  'SOLID', '3DFACE', 'REGION', 'IMAGE', 'WIPEOUT', 'MLINE')

    def add_closed(points):
        if len(points) >= 2 and abs(points[0][0] - points[-1][0]) < 1e-6 \
                and abs(points[0][1] - points[-1][1]) < 1e-6:
            points = points[:-1]
        points = dedupe([round_point(point, 5) for point in points])
        if len(points) >= 3 and shoelace(points) > 1e-6:
            closed.append(points)
            return True
        if len(points) >= 3:
            warnings.append('闭合轮廓自交或面积为零，已跳过（请检查图纸轮廓是否打结或重叠）')
        return False

    def collect(entity, inside_block=False):
        nonlocal open_count, skipped, exploded, hatch_count
        kind = entity.dxftype()
        layer = str(entity.dxf.get('layer', ''))
        # blocks 白名单选中的顶层 INSERT 按“块名”放行，layers 只过滤块内内容
        if layer_set and layer not in layer_set \
                and not (inside_block and layer == '0') \
                and not (block_set and not inside_block):
            skipped += 1
            return
        if block_set and not inside_block:
            if kind != 'INSERT':
                skipped += 1
                return
            if str(entity.dxf.get('name', '')) not in block_set:
                skipped += 1
                return
        if region_box is not None:
            extents = entity_extents(entity, block_cache)
            if extents is not None and not box_intersects(extents, region_box):
                skipped += 1
                return
        if kind == 'INSERT':
            # 展开块引用，让块内几何参与实体构建。
            try:
                children = list(entity.virtual_entities())
            except Exception:
                warnings.append('块参照展开失败（' + str(entity.dxf.get('name', '?')) + '），已跳过；请复核图纸块定义')
                skipped += 1
                return
            exploded += 1
            for child in children:
                collect(child, inside_block=True)
            return
        if kind in skip_types:
            skipped += 1
            return
        if kind == 'HATCH':
            try:
                hatch_paths = ezpath.from_hatch(entity)
            except Exception:
                warnings.append('填充边界解析失败，已跳过；请复核图纸填充区域')
                skipped += 1
                return
            if not isinstance(hatch_paths, (list, tuple)):
                hatch_paths = [hatch_paths]
            for hatch_path in hatch_paths:
                try:
                    points = [(float(vertex.x) * unit_scale, float(vertex.y) * unit_scale)
                              for vertex in hatch_path.flattening(flatten)]
                except Exception:
                    continue
                if add_closed(points):
                    hatch_count += 1
                else:
                    skipped += 1
            return
        if collect_planar(entity, unit_scale, flatten, closed, chains):
            return
        try:
            entity_path = ezpath.make_path(entity)
            points = [(float(vertex.x) * unit_scale, float(vertex.y) * unit_scale)
                      for vertex in entity_path.flattening(flatten)]
        except Exception:
            skipped += 1
            return
        if len(points) < 2:
            skipped += 1
            return
        is_closed = bool(getattr(entity_path, 'is_closed', False))
        if not is_closed and len(points) >= 4:
            first, last = points[0], points[-1]
            is_closed = abs(first[0] - last[0]) < 1e-6 and abs(first[1] - last[1]) < 1e-6
        if is_closed:
            if not add_closed(points):
                skipped += 1
        else:
            chains.append(points)

    for entity in msp:
        collect(entity)
    if chains:
        loops, leftovers = chain_open_chains(chains, warnings, gap_mm=gap_mm, max_chains=max_chains)
        closed.extend(loops)
        open_count = leftovers
    if exploded:
        warnings.append('已展开 ' + str(exploded) + ' 个块参照')
    if hatch_count:
        warnings.append('已从 ' + str(hatch_count) + ' 条填充边界提取闭合轮廓')
    if region_box is not None:
        kept = []
        for polygon in closed:
            cx, cy = profile_center(polygon)
            if region_box[0] <= cx <= region_box[2] and region_box[1] <= cy <= region_box[3]:
                kept.append(polygon)
        if len(kept) != len(closed):
            warnings.append('已按指定区域过滤闭合轮廓：%d → %d（按轮廓中心点判断）'
                            % (len(closed), len(kept)))
        closed = kept
    if meta is not None:
        meta.update({'closed': len(closed), 'open': open_count})
    return closed, open_count, skipped, warnings, unit_scale, insunits


def profiles_from_entities(entities, unit_scale, warnings, gap_mm=None,
                            max_chains=MAX_CHAINS, layer_set=None,
                            flatten_mm=DEFAULT_VECTOR_PRECISION_MM):
    """
    从一个块实例展开后的实体里提取闭合轮廓（供装配树逐件拉伸）
    """
    from ezdxf import path as ezpath
    flatten = max(1e-7, float(flatten_mm) / max(unit_scale, 1e-12))
    closed = []
    chains = []
    skip_types = ('TEXT', 'MTEXT', 'DIMENSION', 'LEADER', 'POINT', 'ATTDEF', 'ATTRIB', 'VIEWPORT',
                  'SOLID', '3DFACE', 'REGION', 'IMAGE', 'WIPEOUT', 'MLINE')

    def add_closed(points):
        if len(points) >= 2 and abs(points[0][0] - points[-1][0]) < 1e-6 \
                and abs(points[0][1] - points[-1][1]) < 1e-6:
            points = points[:-1]
        points = dedupe([round_point(point, 5) for point in points])
        if len(points) >= 3 and shoelace(points) > 1e-6:
            closed.append(points)

    def visit(entity):
        kind = entity.dxftype()
        if kind == 'INSERT':
            try:
                children = list(entity.virtual_entities())
            except Exception:
                return
            for child in children:
                visit(child)
            return
        layer = str(entity.dxf.get('layer', ''))
        if layer_set and layer not in layer_set and layer != '0':
            return
        if kind in skip_types:
            return
        if kind == 'HATCH':
            try:
                hatch_paths = ezpath.from_hatch(entity)
            except Exception:
                return
            if not isinstance(hatch_paths, (list, tuple)):
                hatch_paths = [hatch_paths]
            for hatch_path in hatch_paths:
                try:
                    add_closed([(float(vertex.x) * unit_scale, float(vertex.y) * unit_scale)
                                for vertex in hatch_path.flattening(flatten)])
                except Exception:
                    continue
            return
        if collect_planar(entity, unit_scale, flatten, closed, chains):
            return
        try:
            entity_path = ezpath.make_path(entity)
            points = [(float(vertex.x) * unit_scale, float(vertex.y) * unit_scale)
                      for vertex in entity_path.flattening(flatten)]
        except Exception:
            return
        if len(points) < 2:
            return
        is_closed = bool(getattr(entity_path, 'is_closed', False))
        if not is_closed and len(points) >= 4:
            is_closed = abs(points[0][0] - points[-1][0]) < 1e-6 \
                and abs(points[0][1] - points[-1][1]) < 1e-6
        if is_closed:
            add_closed(points)
        else:
            chains.append(points)

    for entity in entities:
        visit(entity)
    if chains:
        loops, _leftovers = chain_open_chains(chains, warnings, gap_mm=gap_mm, max_chains=max_chains)
        closed.extend(loops)
    return closed


def svg_numbers(text):
    return [float(value) for value in re.findall(r'[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?', text or '')]


def ellipse_points(cx, cy, rx, ry, tolerance, minimum=8, maximum=4096):
    """
    按弦高容差生成椭圆（圆）折线点，容差以对象半径计
    """
    rx, ry = abs(float(rx)), abs(float(ry))
    if rx <= 0 or ry <= 0:
        return []
    radius = max(rx, ry)
    step = 1.0
    if tolerance is not None and 0 < float(tolerance) < radius * 2.0:
        cosine = max(-1.0, min(1.0, 1.0 - float(tolerance) / radius))
        step = 2.0 * math.acos(cosine)
    if step <= 1e-9:
        count = maximum
    else:
        count = int(math.ceil(2.0 * math.pi / step))
    count = max(int(minimum), min(int(maximum), count))
    return [(cx + rx * math.cos(2.0 * math.pi * index / count),
             cy + ry * math.sin(2.0 * math.pi * index / count)) for index in range(count)]


def fit_circle_points(points):
    """
    对轮廓点做最小二乘圆拟合，返回 (cx, cy, r, 径向残差 RMS)
    """
    try:
        import numpy as np
        arr = np.asarray([[float(point[0]), float(point[1])] for point in points], dtype=float)
    except Exception:
        return None
    if arr.ndim != 2 or len(arr) < 6:
        return None
    x = arr[:, 0]
    y = arr[:, 1]
    design = np.column_stack([2.0 * x, 2.0 * y, np.ones_like(x)])
    target = x * x + y * y
    try:
        solution, _residuals, _rank, _singular = np.linalg.lstsq(design, target, rcond=None)
    except Exception:
        return None
    cx, cy = float(solution[0]), float(solution[1])
    value = float(solution[2]) + cx * cx + cy * cy
    if not all(math.isfinite(item) for item in (cx, cy, value)) or value <= 0:
        return None
    radius = math.sqrt(value)
    radial = np.hypot(x - cx, y - cy) - radius
    residual = float(np.sqrt(np.mean(radial * radial)))
    return cx, cy, radius, residual


SVG_LENGTH_UNITS_MM = {
    'mm': 1.0, 'cm': 10.0, 'in': 25.4, 'pt': 25.4 / 72.0, 'pc': 25.4 / 6.0,
    'px': 25.4 / 96.0, '': 25.4 / 96.0,
}
SVG_SKIP_TAGS = {
    'defs', 'clippath', 'mask', 'pattern', 'marker', 'symbol', 'title', 'desc',
    'metadata', 'style', 'script', 'lineargradient', 'radialgradient', 'filter',
    'text', 'tspan', 'textpath', 'image', 'foreignobject', 'animate',
    'animatetransform', 'animatecolor', 'set', 'stop', 'cursor', 'font', 'font-face', 'view',
}


def svg_parse_number_unit(text):
    match = re.fullmatch(r'\s*([-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?)\s*([a-zA-Z%]*)\s*', str(text or ''))
    if not match:
        return None, ''
    return float(match.group(1)), match.group(2).lower()


def svg_length_mm(value, default=None):
    """
    根元素 width/height 换算成 mm：px 与无单位按 96 DPI，物理单位直接换算
    """
    number, unit = svg_parse_number_unit(value)
    if number is None or unit == '%':
        return default
    if unit in SVG_LENGTH_UNITS_MM:
        return number * SVG_LENGTH_UNITS_MM[unit]
    return None


def svg_user_length(value, default, mm_per_user):
    """
    元素几何长度换算到当前用户坐标；物理单位按视图比例换算，无单位/px 保持用户单位
    """
    number, unit = svg_parse_number_unit(value)
    if number is None or unit == '%':
        return default
    if unit in ('', 'px'):
        return number
    if unit in SVG_LENGTH_UNITS_MM and mm_per_user > 0:
        return number * SVG_LENGTH_UNITS_MM[unit] / mm_per_user
    return number


def svg_matrix_multiply(first, second):
    """
    2D 仿射矩阵相乘 first ∘ second（先应用 second，再应用 first）
    """
    a1, b1, c1, d1, e1, f1 = first
    a2, b2, c2, d2, e2, f2 = second
    return (
        a1 * a2 + c1 * b2,
        b1 * a2 + d1 * b2,
        a1 * c2 + c1 * d2,
        b1 * c2 + d1 * d2,
        a1 * e2 + c1 * f2 + e1,
        b1 * e2 + d1 * f2 + f1,
    )


def svg_matrix_point(matrix, point):
    a, b, c, d, e, f = matrix
    return (a * point[0] + c * point[1] + e, b * point[0] + d * point[1] + f)


def svg_matrix_scale(matrix):
    a, b, c, d = matrix[:4]
    return max(math.hypot(a, b), math.hypot(c, d), 1e-12)


def svg_parse_transform(text, warnings=None):
    """
    解析 SVG transform 列表（matrix/translate/scale/rotate/skew）
    """
    matrix = (1.0, 0.0, 0.0, 1.0, 0.0, 0.0)
    for name, raw in re.findall(r'([a-zA-Z]+)\s*\(([^)]*)\)', str(text or '')):
        values = svg_numbers(raw)
        key = name.lower()
        item = None
        if key == 'matrix' and len(values) >= 6:
            item = tuple(values[:6])
        elif key == 'translate' and len(values) >= 1:
            item = (1.0, 0.0, 0.0, 1.0, values[0], values[1] if len(values) > 1 else 0.0)
        elif key == 'scale' and len(values) >= 1:
            scalar = values[1] if len(values) > 1 else values[0]
            item = (values[0], 0.0, 0.0, scalar, 0.0, 0.0)
        elif key == 'rotate' and len(values) >= 1:
            angle = math.radians(values[0])
            cos_a, sin_a = math.cos(angle), math.sin(angle)
            rotation = (cos_a, sin_a, -sin_a, cos_a, 0.0, 0.0)
            if len(values) >= 3:
                cx, cy = values[1], values[2]
                shift = (1.0, 0.0, 0.0, 1.0, cx, cy)
                back = (1.0, 0.0, 0.0, 1.0, -cx, -cy)
                item = svg_matrix_multiply(svg_matrix_multiply(shift, rotation), back)
            else:
                item = rotation
        elif key == 'skewx' and len(values) >= 1:
            item = (1.0, 0.0, math.tan(math.radians(values[0])), 1.0, 0.0, 0.0)
        elif key == 'skewy' and len(values) >= 1:
            item = (1.0, math.tan(math.radians(values[0])), 0.0, 1.0, 0.0, 0.0)
        if item is None:
            if warnings is not None:
                warnings.append('已忽略无法识别的矢量变换设置')
            continue
        matrix = svg_matrix_multiply(matrix, item)
    return matrix


def svg_root_matrix(root, warnings):
    """
    按 width/height 与 viewBox 建立「用户坐标 → mm」的根变换
    """
    width_attr = root.get('width')
    height_attr = root.get('height')
    viewbox_attr = root.get('viewBox')
    width_mm = svg_length_mm(width_attr)
    height_mm = svg_length_mm(height_attr)
    viewbox = None
    if viewbox_attr:
        values = svg_numbers(viewbox_attr)
        if len(values) >= 4 and values[2] > 0 and values[3] > 0:
            viewbox = (values[0], values[1], values[2], values[3])
    if viewbox is not None:
        vx, vy, vw, vh = viewbox
        if width_mm is None and height_mm is None:
            width_mm, height_mm = vw, vh
            warnings.append('矢量图缺少尺寸标注，已按 1 用户单位 = 1 毫米处理')
        elif width_mm is None:
            width_mm = height_mm * vw / vh
        elif height_mm is None:
            height_mm = width_mm * vh / vw
        scale_x = width_mm / vw
        scale_y = height_mm / vh
        preserve = str(root.get('preserveAspectRatio') or 'xMidYMid meet').strip()
        if preserve.lower().startswith('none'):
            return (scale_x, 0.0, 0.0, scale_y, -scale_x * vx, -scale_y * vy)
        tokens = preserve.split()
        align = tokens[0] if tokens else 'xMidYMid'
        mode = tokens[1] if len(tokens) > 1 else 'meet'
        scale = max(scale_x, scale_y) if mode == 'slice' else min(scale_x, scale_y)
        align_x = 0.5 if 'xMid' in align else (1.0 if 'xMax' in align else 0.0)
        align_y = 0.5 if 'YMid' in align else (1.0 if 'YMax' in align else 0.0)
        offset_x = (width_mm - vw * scale) * align_x
        offset_y = (height_mm - vh * scale) * align_y
        return (scale, 0.0, 0.0, scale, offset_x - scale * vx, offset_y - scale * vy)
    if width_attr is None and height_attr is None:
        warnings.append('矢量图缺少尺寸与视框信息，已按 1 用户单位 = 1 毫米处理')
        return (1.0, 0.0, 0.0, 1.0, 0.0, 0.0)
    # 无 viewBox 时用户坐标单位是 px（CSS 96 DPI 假定）
    factor = 25.4 / 96.0
    return (factor, 0.0, 0.0, factor, 0.0, 0.0)


def arc_points(x0, y0, rx, ry, rotation, large_arc, sweep, x1, y1, count=None, tolerance=None):
    rx, ry = abs(rx), abs(ry)
    if rx < 1e-9 or ry < 1e-9:
        return [(x1, y1)]
    if tolerance is None and count is None:
        count = 24
    phi = math.radians(rotation)
    cos_phi, sin_phi = math.cos(phi), math.sin(phi)
    dx, dy = (x0 - x1) / 2.0, (y0 - y1) / 2.0
    x1p = cos_phi * dx + sin_phi * dy
    y1p = -sin_phi * dx + cos_phi * dy
    ratio = (x1p * x1p) / (rx * rx) + (y1p * y1p) / (ry * ry)
    if ratio > 1:
        factor = math.sqrt(ratio)
        rx *= factor
        ry *= factor
    numerator = max(0.0, rx * rx * ry * ry - rx * rx * y1p * y1p - ry * ry * x1p * x1p)
    denominator = rx * rx * y1p * y1p + ry * ry * x1p * x1p
    factor = math.sqrt(numerator / denominator) if denominator > 1e-12 else 0.0
    if large_arc == sweep:
        factor = -factor
    cxp = factor * rx * y1p / ry if ry != 0 else 0.0
    cyp = -factor * ry * x1p / rx if rx != 0 else 0.0
    cx = cos_phi * cxp - sin_phi * cyp + (x0 + x1) / 2.0
    cy = sin_phi * cxp + cos_phi * cyp + (y0 + y1) / 2.0

    def angle(ux, uy, vx, vy):
        dot = ux * vx + uy * vy
        length = math.hypot(ux, uy) * math.hypot(vx, vy)
        if length == 0:
            return 0.0
        cosine = max(-1.0, min(1.0, dot / length))
        sign = 1.0 if ux * vy - uy * vx > 0 else -1.0
        return sign * math.acos(cosine)
    ux, uy = (x1p - cxp) / rx, (y1p - cyp) / ry
    vx, vy = (-x1p - cxp) / rx, (-y1p - cyp) / ry
    theta0 = angle(1.0, 0.0, ux, uy)
    delta = angle(ux, uy, vx, vy)
    if not sweep and delta > 0:
        delta -= 2 * math.pi
    elif sweep and delta < 0:
        delta += 2 * math.pi
    if tolerance is not None:
        radius = max(rx, ry)
        step = 1.0
        if 0 < float(tolerance) < radius * 2.0:
            step = 2.0 * math.acos(max(-1.0, min(1.0, 1.0 - float(tolerance) / radius)))
        if step <= 1e-9:
            count = 4096
        else:
            count = int(math.ceil(abs(delta) / step))
        count = max(2, min(4096, count))
    elif count is None:
        count = 24
    points = []
    for index in range(1, int(count) + 1):
        theta = theta0 + delta * (index / float(count))
        px = cos_phi * rx * math.cos(theta) - sin_phi * ry * math.sin(theta) + cx
        py = sin_phi * rx * math.cos(theta) + cos_phi * ry * math.sin(theta) + cy
        points.append((px, py))
    return points


def svg_rounded_rect_points(x, y, width, height, rx, ry, tolerance):
    rx = min(max(float(rx), 0.0), width / 2.0)
    ry = min(max(float(ry), 0.0), height / 2.0)
    if rx <= 1e-9 or ry <= 1e-9:
        return [(x, y), (x + width, y), (x + width, y + height), (x, y + height)]

    def corner(cx, cy, start_deg, end_deg):
        radius = max(rx, ry)
        step = 1.0
        if 0 < tolerance < radius * 2.0:
            step = 2.0 * math.acos(max(-1.0, min(1.0, 1.0 - tolerance / radius)))
        span = math.radians(abs(end_deg - start_deg))
        count = max(2, min(1024, int(math.ceil(span / max(step, 1e-9)))))
        result = []
        for index in range(1, count + 1):
            angle = math.radians(start_deg + (end_deg - start_deg) * index / float(count))
            result.append((cx + rx * math.cos(angle), cy + ry * math.sin(angle)))
        return result
    points = [(x + rx, y)]
    points.extend(corner(x + width - rx, y + ry, -90.0, 0.0))
    points.extend(corner(x + width - rx, y + height - ry, 0.0, 90.0))
    points.extend(corner(x + rx, y + height - ry, 90.0, 180.0))
    points.extend(corner(x + rx, y + ry, 180.0, 270.0))
    return points


def quadratic_bezier_points(begin, control, end, tolerance):
    control1 = (begin[0] + 2.0 / 3.0 * (control[0] - begin[0]),
                begin[1] + 2.0 / 3.0 * (control[1] - begin[1]))
    control2 = (end[0] + 2.0 / 3.0 * (control[0] - end[0]),
                end[1] + 2.0 / 3.0 * (control[1] - end[1]))
    return bezier_sample(begin, control1, control2, end, tolerance)


def parse_svg_path(d, tolerance=DEFAULT_VECTOR_PRECISION_MM):
    tokens = re.findall(r'([MmLlHhVvCcSsQqTtAaZz])|([-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?)', d or '')
    stream = [(first or second) for first, second in tokens if first or second]
    index = 0
    command = None
    current = (0.0, 0.0)
    start = (0.0, 0.0)
    points = []
    closed = False
    subpaths = []
    last_control = None

    def read(count):
        nonlocal index
        values = []
        for _ in range(count):
            if index >= len(stream):
                raise ValueError('矢量图形路径数据不完整')
            values.append(float(stream[index]))
            index += 1
        return values

    def flush():
        nonlocal points, closed
        if len(points) >= 2:
            clean = dedupe([round_point(point, 5) for point in points])
            is_closed = closed or (len(clean) >= 2 and abs(clean[0][0] - clean[-1][0]) < 1e-9
                                    and abs(clean[0][1] - clean[-1][1]) < 1e-9)
            subpaths.append((clean, is_closed))
        points = []
        closed = False

    while index < len(stream):
        token = stream[index]
        if len(token) == 1 and token.isalpha():
            command = token
            index += 1
            if command in 'Zz':
                closed = True
                current = start
                flush()
                last_control = None
                continue
        elif command is None:
            raise ValueError('矢量图形路径缺少绘制指令')
        upper = command.upper()
        relative = command.islower()
        if upper == 'M':
            values = read(2)
            x, y = (current[0] + values[0], current[1] + values[1]) if relative else (values[0], values[1])
            flush()
            current = (x, y)
            start = (x, y)
            points = [(x, y)]
            command = 'l' if relative else 'L'
            last_control = None
        elif upper == 'L':
            values = read(2)
            current = (current[0] + values[0], current[1] + values[1]) if relative else (values[0], values[1])
            points.append(current)
            last_control = None
        elif upper == 'H':
            value = read(1)[0]
            x = current[0] + value if relative else value
            current = (x, current[1])
            points.append(current)
            last_control = None
        elif upper == 'V':
            value = read(1)[0]
            y = current[1] + value if relative else value
            current = (current[0], y)
            points.append(current)
            last_control = None
        elif upper in ('C', 'S'):
            if upper == 'C':
                values = read(6)
                if relative:
                    control1 = (current[0] + values[0], current[1] + values[1])
                    control2 = (current[0] + values[2], current[1] + values[3])
                    end = (current[0] + values[4], current[1] + values[5])
                else:
                    control1 = (values[0], values[1])
                    control2 = (values[2], values[3])
                    end = (values[4], values[5])
            else:
                values = read(4)
                control1 = last_control or current
                if relative:
                    control2 = (current[0] + values[0], current[1] + values[1])
                    end = (current[0] + values[2], current[1] + values[3])
                else:
                    control2 = (values[0], values[1])
                    end = (values[2], values[3])
            begin = current
            points.extend(bezier_sample(begin, control1, control2, end, tolerance))
            last_control = control2
            current = end
        elif upper in ('Q', 'T'):
            if upper == 'Q':
                values = read(4)
                if relative:
                    control = (current[0] + values[0], current[1] + values[1])
                    end = (current[0] + values[2], current[1] + values[3])
                else:
                    control = (values[0], values[1])
                    end = (values[2], values[3])
            else:
                values = read(2)
                control = last_control or current
                end = (current[0] + values[0], current[1] + values[1]) if relative else (values[0], values[1])
            begin = current
            points.extend(quadratic_bezier_points(begin, control, end, tolerance))
            last_control = control
            current = end
        elif upper == 'A':
            values = read(7)
            rx, ry, rotation = values[0], values[1], values[2]
            large_arc, sweep = int(values[3]) != 0, int(values[4]) != 0
            end = (current[0] + values[5], current[1] + values[6]) if relative else (values[5], values[6])
            points.extend(arc_points(current[0], current[1], rx, ry, rotation,
                                     large_arc, sweep, end[0], end[1], tolerance=tolerance))
            current = end
            last_control = None
        else:
            raise ValueError('矢量图形路径包含不支持的绘制指令')
    flush()
    return subpaths


def parse_svg_profiles(path, precision_mm=DEFAULT_VECTOR_PRECISION_MM):
    tree = ET.parse(path)
    root = tree.getroot()
    profiles = []
    open_count = 0
    warnings = []
    by_id = {}
    for element in root.iter():
        identifier = element.get('id')
        if identifier:
            by_id[str(identifier)] = element
    precision_mm = parse_precision_mm(precision_mm, DEFAULT_VECTOR_PRECISION_MM)
    root_transform = svg_root_matrix(root, warnings)

    def add_geometry(subpaths, matrix):
        nonlocal open_count
        for points, closed in subpaths:
            if len(points) < 2:
                open_count += 1
                continue
            mapped = dedupe([round_point(svg_matrix_point(matrix, point), 5) for point in points])
            if len(mapped) >= 2 and abs(mapped[0][0] - mapped[-1][0]) < 1e-6 \
                    and abs(mapped[0][1] - mapped[-1][1]) < 1e-6:
                closed = True
                mapped = mapped[:-1]
            if closed:
                clean = dedupe(mapped)
                if len(clean) >= 3 and shoelace(clean) > 1e-6:
                    profiles.append(clean)
                else:
                    open_count += 1
            elif len(mapped) >= 2:
                open_count += 1

    def walk(element, parent_matrix, depth=0):
        tag = local_name(element.tag)
        lower = tag.lower()
        if lower in SVG_SKIP_TAGS:
            return
        if str(element.get('display') or '').strip().lower() == 'none':
            return
        style = str(element.get('style') or '').lower().replace(' ', '')
        if 'display:none' in style or 'visibility:hidden' in style:
            return
        own = svg_parse_transform(element.get('transform'), warnings)
        local = svg_matrix_multiply(parent_matrix, own)
        if lower == 'use':
            if depth >= 8:
                return
            href = element.get('{http://www.w3.org/1999/xlink}href') or element.get('href') or ''
            href = str(href).strip()
            target = by_id.get(href.lstrip('#')) if href.startswith('#') else None
            if target is None:
                warnings.append('矢量图引用的图形不存在，已跳过')
                return
            local_scale = svg_matrix_scale(local)
            x = svg_user_length(element.get('x'), 0.0, local_scale)
            y = svg_user_length(element.get('y'), 0.0, local_scale)
            used = svg_matrix_multiply(local, (1.0, 0.0, 0.0, 1.0, x, y))
            if local_name(target.tag).lower() == 'symbol':
                for child in list(target):
                    walk(child, used, depth + 1)
            else:
                walk(target, used, depth + 1)
            return
        if lower in ('svg', 'g', 'a', 'switch'):
            local_scale = svg_matrix_scale(local)
            x = svg_user_length(element.get('x'), 0.0, local_scale) if lower == 'svg' else 0.0
            y = svg_user_length(element.get('y'), 0.0, local_scale) if lower == 'svg' else 0.0
            if x != 0.0 or y != 0.0:
                local = svg_matrix_multiply(local, (1.0, 0.0, 0.0, 1.0, x, y))
            for child in list(element):
                walk(child, local, depth)
            return
        local_scale = svg_matrix_scale(local)
        tolerance = max(1e-7, precision_mm / max(local_scale, 1e-12))
        try:
            if lower == 'path':
                subpaths = parse_svg_path(element.get('d', ''), tolerance)
            elif lower == 'polygon':
                values = svg_numbers(element.get('points', ''))
                points = list(zip(values[0::2], values[1::2]))
                subpaths = [(points, True)] if len(points) >= 2 else []
            elif lower == 'polyline':
                values = svg_numbers(element.get('points', ''))
                points = list(zip(values[0::2], values[1::2]))
                subpaths = [(points, False)] if len(points) >= 2 else []
            elif lower == 'rect':
                x = svg_user_length(element.get('x'), 0.0, local_scale)
                y = svg_user_length(element.get('y'), 0.0, local_scale)
                width = svg_user_length(element.get('width'), 0.0, local_scale)
                height = svg_user_length(element.get('height'), 0.0, local_scale)
                if width > 0 and height > 0:
                    rx_attr = element.get('rx')
                    ry_attr = element.get('ry')
                    rx = svg_user_length(rx_attr, None, local_scale) if rx_attr not in (None, '') else None
                    ry = svg_user_length(ry_attr, None, local_scale) if ry_attr not in (None, '') else None
                    if rx is None and ry is None:
                        rx, ry = 0.0, 0.0
                    elif rx is None:
                        rx = ry
                    elif ry is None:
                        ry = rx
                    points = svg_rounded_rect_points(x, y, width, height, rx, ry, tolerance)
                    subpaths = [(points, True)]
                else:
                    subpaths = []
            elif lower == 'circle':
                cx = svg_user_length(element.get('cx'), 0.0, local_scale)
                cy = svg_user_length(element.get('cy'), 0.0, local_scale)
                r = svg_user_length(element.get('r'), 0.0, local_scale)
                subpaths = [(ellipse_points(cx, cy, r, r, tolerance, minimum=16), True)] if r > 0 else []
            elif lower == 'ellipse':
                cx = svg_user_length(element.get('cx'), 0.0, local_scale)
                cy = svg_user_length(element.get('cy'), 0.0, local_scale)
                rx = svg_user_length(element.get('rx'), 0.0, local_scale)
                ry = svg_user_length(element.get('ry'), 0.0, local_scale)
                subpaths = [(ellipse_points(cx, cy, rx, ry, tolerance, minimum=16), True)] if rx > 0 and ry > 0 else []
            elif lower == 'line':
                x1 = svg_user_length(element.get('x1'), 0.0, local_scale)
                y1 = svg_user_length(element.get('y1'), 0.0, local_scale)
                x2 = svg_user_length(element.get('x2'), 0.0, local_scale)
                y2 = svg_user_length(element.get('y2'), 0.0, local_scale)
                subpaths = [([(x1, y1), (x2, y2)], False)]
            else:
                return
        except Exception as error:
            warnings.append('部分矢量图元无法识别，已跳过')
            return
        add_geometry(subpaths, local)

    walk(root, root_transform)
    return profiles, open_count, warnings



# PDF 2D 解析
def pdf_xy(point):
    if hasattr(point, 'x') and hasattr(point, 'y'):
        return float(point.x), float(point.y)
    return float(point[0]), float(point[1])


def bezier_sample(p0, p1, p2, p3, tolerance=0.05):
    """
    自适应展平三次贝塞尔：控制点到弦的偏差小于容差才停止细分
    """
    values = []
    limit = max(1e-4, float(tolerance))
    stack = [(p0, p1, p2, p3, 0)]

    def midpoint(first, second):
        return ((first[0] + second[0]) / 2.0, (first[1] + second[1]) / 2.0)

    while stack:
        a, b, c, d, depth = stack.pop()
        if depth >= 16:
            values.append(d)
            continue
        dx, dy = d[0] - a[0], d[1] - a[1]
        length = math.hypot(dx, dy)
        if length <= 1e-12:
            deviation = max(math.hypot(b[0] - a[0], b[1] - a[1]),
                            math.hypot(c[0] - a[0], c[1] - a[1]))
        else:
            deviation = max(abs((b[0] - a[0]) * dy - (b[1] - a[1]) * dx),
                            abs((c[0] - a[0]) * dy - (c[1] - a[1]) * dx)) / length
        if deviation <= limit:
            values.append(d)
            continue
        ab = midpoint(a, b)
        bc = midpoint(b, c)
        cd = midpoint(c, d)
        abc = midpoint(ab, bc)
        bcd = midpoint(bc, cd)
        abcd = midpoint(abc, bcd)
        stack.append((abcd, bcd, cd, d, depth + 1))
        stack.append((a, ab, abc, abcd, depth + 1))
    return values


def extract_pdf_profiles(path, request, warnings):
    import fitz
    precision_mm = parse_precision_mm(request.get('precisionMm'), DEFAULT_VECTOR_PRECISION_MM)
    page_no = 1
    try:
        page_no = int(request.get('page') or 1)
    except (TypeError, ValueError):
        page_no = 1
    doc = fitz.open(path)
    try:
        if page_no < 1 or page_no > doc.page_count:
            raise RuntimeError('所选页码超出范围（共 ' + str(doc.page_count) + ' 页）')
        page = doc[page_no - 1]
        page_w = float(page.rect.width)
        page_h = float(page.rect.height)
        try:
            pdf_scale = float(request.get('pdfScale') or 1.0)
        except (TypeError, ValueError):
            pdf_scale = 1.0
        if not math.isfinite(pdf_scale) or pdf_scale <= 0:
            pdf_scale = 1.0
        scale = 25.4 / 72.0 * pdf_scale
        tolerance_pt = max(1e-5, precision_mm / max(scale, 1e-12))
        page_w_mm = page_w * scale
        page_h_mm = page_h * scale
        profiles = []
        open_count = 0
        skipped = 0
        for drawing in page.get_drawings():
            items = drawing.get('items') or []
            subpaths = []
            current = []
            closed_hint = bool(drawing.get('closePath'))

            def flush():
                nonlocal current
                if len(current) >= 2:
                    closed = closed_hint or (abs(current[0][0] - current[-1][0]) < 1e-6
                                             and abs(current[0][1] - current[-1][1]) < 1e-6)
                    subpaths.append((list(current), closed))
                current = []

            for item in items:
                kind = item[0]
                if kind == 'l':
                    p1 = pdf_xy(item[1])
                    p2 = pdf_xy(item[2])
                    if current and (abs(current[-1][0] - p1[0]) > 1e-4 or abs(current[-1][1] - p1[1]) > 1e-4):
                        flush()
                    if not current:
                        current.append(p1)
                    current.append(p2)
                elif kind == 'c':
                    p0 = pdf_xy(item[1])
                    p1 = pdf_xy(item[2])
                    p2 = pdf_xy(item[3])
                    p3 = pdf_xy(item[4])
                    if current and (abs(current[-1][0] - p0[0]) > 1e-4 or abs(current[-1][1] - p0[1]) > 1e-4):
                        flush()
                    if not current:
                        current.append(p0)
                    current.extend(bezier_sample(p0, p1, p2, p3, tolerance_pt))
                elif kind == 're':
                    flush()
                    rect = item[1]
                    points = [(rect.x0, rect.y0), (rect.x1, rect.y0), (rect.x1, rect.y1),
                              (rect.x0, rect.y1), (rect.x0, rect.y0)]
                    subpaths.append((points, True))
                elif kind == 'qu':
                    flush()
                    quad = item[1]
                    points = []
                    for attr in ('ul', 'ur', 'lr', 'll', 'ul'):
                        try:
                            points.append(pdf_xy(getattr(quad, attr)))
                        except Exception:
                            pass
                    if len(points) >= 4:
                        subpaths.append((points, True))
                else:
                    skipped += 1
            flush()
            for points, closed in subpaths:
                clean = dedupe([round_point(point, 5) for point in points])
                if len(clean) < 2:
                    skipped += 1
                    continue
                converted = [(x * scale, (page_h - y) * scale) for x, y in clean]
                if closed:
                    if len(converted) >= 2 and abs(converted[0][0] - converted[-1][0]) < 1e-6 and abs(converted[0][1] - converted[-1][1]) < 1e-6:
                        converted = converted[:-1]
                    converted = dedupe(converted)
                    if len(converted) < 3 or shoelace(converted) <= 1e-6:
                        skipped += 1
                        continue
                    xs = [point[0] for point in converted]
                    ys = [point[1] for point in converted]
                    if (max(xs) - min(xs) > page_w_mm * 0.9) and (max(ys) - min(ys) > page_h_mm * 0.9):
                        skipped += 1
                        warnings.append('已忽略页面边框或背景类闭合路径')
                        continue
                    profiles.append(converted)
                else:
                    open_count += 1
        unit_note = ('按 PDF 第 ' + str(page_no) + ' 页读取，图纸比例系数 '
                     + ('%g' % pdf_scale) + '，曲线细化精度 '
                     + ('%g' % precision_mm) + ' 毫米')
        if not profiles:
            mode = str(request.get('pdfMode') or 'auto').lower()
            if mode != 'vector':
                dpi = float(request.get('dpi') or 300)
                pix = page.get_pixmap(dpi=int(max(72, min(600, dpi))), alpha=False)
                from PIL import Image
                image = Image.frombytes('RGB', (pix.width, pix.height), pix.samples)
                raster_options = dict(request)
                raster_options['pixelSize'] = 25.4 / dpi
                warnings.append('PDF 中没有可用的矢量轮廓，已按图片方式提取')
                r_profiles, r_open, r_skipped, r_warnings, _, raster_meta = extract_raster_profiles(
                    image, raster_options, warnings)
                return (r_profiles, r_open, r_skipped, warnings,
                        unit_note + '；矢量轮廓提取失败，已按图片方式提取')
        return profiles, open_count, skipped, warnings, unit_note
    finally:
        doc.close()


# 栅格 2D 解析
def raster_mode(auto_mode, fg, warnings):
    return auto_mode


def extract_raster_profiles(source, request, warnings):
    from PIL import Image, ImageOps
    import numpy as np
    import cv2
    if isinstance(source, Image.Image):
        image = source.copy()
    else:
        image = Image.open(source)
        image.load()
    try:
        image = ImageOps.exif_transpose(image)
    except Exception:
        pass
    dpi = request.get('dpi')
    if not dpi:
        info = image.info or {}
        value = info.get('dpi')
        if isinstance(value, (tuple, list)) and value:
            dpi = value[0]
        elif isinstance(value, (int, float)):
            dpi = value
    try:
        dpi = float(dpi or 96.0)
    except (TypeError, ValueError):
        dpi = 96.0
    if dpi <= 0:
        dpi = 96.0
    pixel_size = request.get('pixelSize')
    try:
        mm_per_px = float(pixel_size) if pixel_size else 25.4 / dpi
    except (TypeError, ValueError):
        mm_per_px = 25.4 / dpi
    if image.mode in ('RGBA', 'LA') or (image.mode == 'P' and 'transparency' in image.info):
        rgba = image.convert('RGBA')
        background = Image.new('RGBA', rgba.size, (255, 255, 255, 255))
        background.alpha_composite(rgba)
        image = background.convert('RGB')
    else:
        image = image.convert('RGB')
    original_w, original_h = image.size
    precision_mm = parse_precision_mm(request.get('precisionMm'), DEFAULT_RASTER_PRECISION_MM)
    max_side = 4096
    downscale = min(1.0, float(max_side) / max(1, original_w, original_h))
    if downscale < 1.0:
        image = image.resize((max(1, int(original_w * downscale)), max(1, int(original_h * downscale))),
                             Image.Resampling.LANCZOS)
        mm_per_px = mm_per_px / downscale
        warnings.append('图片尺寸过大，已缩小 %.2f 倍以加快处理；换算比例约 %.4f 毫米/像素'
                        % (downscale, mm_per_px))
    gray = np.array(image.convert('L'))
    height, width = gray.shape
    border = np.concatenate([gray[0, :], gray[-1, :], gray[:, 0], gray[:, -1]]).astype(np.float32)
    background_value = float(np.median(border))
    diff = np.abs(gray.astype(np.float32) - background_value)
    threshold = request.get('threshold')
    try:
        threshold = float(threshold) if threshold not in (None, '') else 0.0
    except (TypeError, ValueError):
        threshold = 0.0
    if threshold <= 0:
        diff8 = np.clip(diff, 0, 255).astype(np.uint8)
        otsu, _ = cv2.threshold(diff8, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
        threshold = max(18.0, float(otsu))
    fg = (diff > threshold).astype(np.uint8)
    if float(fg.mean()) > 0.75:
        fg = 1 - fg
    ratio = float(fg.mean())
    mode = str(request.get('rasterMode') or 'auto').lower()
    if mode not in ('auto', 'lineart', 'outline', 'silhouette'):
        mode = 'auto'
    if mode == 'auto':
        kernel = np.ones((3, 3), np.uint8)
        eroded = cv2.erode(fg, kernel, iterations=1)
        drop = 1.0 - float(eroded.sum()) / max(1.0, float(fg.sum()))
        mode = 'lineart' if (ratio < 0.32 and drop > 0.30) else 'silhouette'
    elif mode == 'outline':
        mode = 'lineart'
    min_area_mm2 = request.get('minAreaMm2')
    try:
        min_area_mm2 = float(min_area_mm2) if min_area_mm2 not in (None, '') else 0.5
    except (TypeError, ValueError):
        min_area_mm2 = 0.5
    min_area_px = max(4.0, min_area_mm2 / max(1e-12, mm_per_px * mm_per_px))
    if mode == 'lineart':
        background_mask = (1 - fg).astype(np.uint8)
        count, labels, stats, _ = cv2.connectedComponentsWithStats(background_mask, 8)
        enclosed = np.zeros_like(background_mask)
        for index in range(1, count):
            x, y, w, h, area = stats[index]
            if x > 0 and y > 0 and x + w < width and y + h < height:
                enclosed[labels == index] = 1
        mask = (enclosed * 255).astype(np.uint8)
        warnings.append('已按线稿模式识别封闭区域')
    else:
        mask = (fg * 255).astype(np.uint8)
        warnings.append('已按轮廓模式识别前景区域')
    contours, _ = cv2.findContours(mask, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_SIMPLE)
    # 简化容差按 mm 目标换算成像素，不再使用固定 0.8 px（随 DPI 变化的绝对误差）
    epsilon_px = max(0.5, precision_mm / max(1e-9, mm_per_px))
    circle_tolerance_px = max(0.25, precision_mm / max(1e-9, mm_per_px))
    profiles = []
    open_count = 0
    skipped = 0
    for contour in contours:
        area = cv2.contourArea(contour)
        if area < min_area_px:
            skipped += 1
            continue
        perimeter = cv2.arcLength(contour, True)
        if perimeter <= 0:
            skipped += 1
            continue
        points = None
        fit = fit_circle_points(contour.reshape(-1, 2))
        if fit is not None:
            fit_cx, fit_cy, fit_radius, fit_residual = fit
            circle_area = math.pi * fit_radius * fit_radius
            area_delta = abs(area - circle_area) / max(1e-9, circle_area)
            if (fit_radius > 2.0 and area_delta <= 0.12
                    and fit_residual <= max(0.9, 0.04 * fit_radius)):
                points = ellipse_points(fit_cx, fit_cy, fit_radius, fit_radius,
                                        circle_tolerance_px, minimum=24, maximum=2048)
        if points is None:
            approx = cv2.approxPolyDP(contour, epsilon_px, True)
            points = [tuple(point[0]) for point in approx]
        if len(points) < 3:
            skipped += 1
            continue
        converted = [(float(x) * mm_per_px, float(height - y) * mm_per_px) for x, y in points]
        converted = dedupe([round_point(point, 4) for point in converted])
        if len(converted) >= 2 and abs(converted[0][0] - converted[-1][0]) < 1e-6 and abs(converted[0][1] - converted[-1][1]) < 1e-6:
            converted = converted[:-1]
        if len(converted) < 3 or shoelace(converted) <= max(0.05, min_area_mm2 * 0.5):
            skipped += 1
            continue
        xs = [point[0] for point in converted]
        ys = [point[1] for point in converted]
        if (max(xs) - min(xs) > 0.95 * width * mm_per_px) and (max(ys) - min(ys) > 0.95 * height * mm_per_px):
            skipped += 1
            warnings.append('已忽略图片边缘的边框轮廓')
            continue
        profiles.append(converted)
    unit_note = ('图片按约 ' + ('%.4f' % mm_per_px) + ' 毫米/像素换算；轮廓简化与圆拟合精度 '
                 + ('%g' % precision_mm) + ' 毫米')
    metadata = {'mode': mode, 'dpi': dpi, 'pixel_size_mm': round(mm_per_px, 6),
                'precision_mm': precision_mm}
    return profiles, open_count, skipped, warnings, unit_note, metadata


# DWG 解析
def sanitize_dxf_handles(source, target):
    with open(source, 'r', encoding='utf-8', errors='replace') as handle:
        lines = handle.read().splitlines()
    pairs = []
    for index in range(0, len(lines) - 1, 2):
        pairs.append((lines[index].strip(), lines[index + 1]))
    used = set()
    next_handle = 0x100
    output = []
    for code, value in pairs:
        if code == '5':
            current = value.strip()
            valid = bool(re.fullmatch(r'[0-9A-Fa-f]+', current or ''))
            if not valid or current in ('', '0') or current.upper() in used:
                while True:
                    candidate = format(next_handle, 'X')
                    next_handle += 1
                    if candidate not in used:
                        break
                value = candidate
            used.add(value.strip().upper())
        output.append((code, value))
    with open(target, 'w', encoding='utf-8') as handle:
        for code, value in output:
            handle.write(code + '\n' + value + '\n')
    return target


def shared_dwg_convert():
    """
    复用 planb-cadquery 的 DWG 转换（ODA 优先 + 质量门禁），避免两套实现质量不一致
    """
    here = os.path.dirname(os.path.abspath(__file__))
    plugin_dir = os.path.dirname(here)
    sibling = os.path.join(os.path.dirname(plugin_dir), 'planb-cadquery', 'host', 'drawing')
    if os.path.isdir(sibling) and sibling not in sys.path:
        sys.path.insert(0, sibling)
    try:
        import dwg_convert  # type: ignore
        return dwg_convert
    except Exception:
        return None


def dxf_readable(path):
    try:
        import ezdxf
        return len(ezdxf.readfile(path).modelspace()) > 0
    except Exception:
        try:
            from ezdxf import recover
            doc, _auditor = recover.readfile(path)
            return len(doc.modelspace()) > 0
        except Exception:
            return False


def accept_dxf(raw_path, work_dir):
    """
    优先直接用；不可读时先修复句柄再试（LibreDWG 输出常见重复/无效句柄）
    """
    if not raw_path or not os.path.isfile(raw_path):
        return None
    if dxf_readable(raw_path):
        return raw_path
    sanitized = os.path.join(work_dir, 'converted-clean.dxf')
    try:
        sanitize_dxf_handles(raw_path, sanitized)
    except Exception:
        return None
    return sanitized if dxf_readable(sanitized) else None


def convert_dwg_to_dxf(path, work_dir):
    shared = shared_dwg_convert()
    if shared is not None:
        result = shared.convert(path, work_dir, allow_lossy=False)
        accepted = accept_dxf(result.get('dxf'), work_dir)
        if accepted:
            return accepted, str(result.get('converter') or 'shared')
        raise DwgUnavailable(
            'DWG 图纸暂时无法转换。请让设计方另存为 DXF 图纸后重试。')
    # 兼容只安装 cad-convert 的环境：odafc → dwg2dxf，且产物必须能被 DXF 解析库 读取
    output = os.path.join(work_dir, 'converted.dxf')
    try:
        from ezdxf.addons import odafc
        odafc.readfile(path).saveas(output)
        if dxf_readable(output):
            return output, 'odafc'
    except Exception:
        pass
    converter = find_executable('PLANB_DWG2DXF', ['dwg2dxf', 'ODAFileConverter'])
    if not converter:
        raise DwgUnavailable('当前环境无法读取 DWG 图纸；请先另存为 DXF 图纸后重试。')
    base = os.path.basename(converter).lower()
    if base.startswith('odafileconverter'):
        in_dir = os.path.join(work_dir, 'dwg-in')
        out_dir = os.path.join(work_dir, 'dwg-out')
        os.makedirs(in_dir, exist_ok=True)
        os.makedirs(out_dir, exist_ok=True)
        shutil.copyfile(path, os.path.join(in_dir, 'input.dwg'))
        subprocess.run([converter, in_dir, out_dir, 'ACAD2018', 'DXF', '0', '1', '*.DWG'],
                       capture_output=True, text=True, timeout=300)
        candidates = [os.path.join(out_dir, name) for name in os.listdir(out_dir)
                      if name.lower().endswith('.dxf')]
        if not candidates:
            raise DwgUnavailable('DWG 图纸转换没有生成可用结果；请另存为 DXF 图纸后重试。')
        output = max(candidates, key=os.path.getmtime)
    else:
        try:
            subprocess.run([converter, '-y', '-o', output, path], capture_output=True,
                           text=True, timeout=300)
        except Exception:
            raise DwgUnavailable('DWG 图纸转换失败；请另存为 DXF 图纸后重试。')
    if not os.path.exists(output) or os.path.getsize(output) <= 0:
        raise DwgUnavailable('DWG 图纸转换没有生成可用结果；请另存为 DXF 图纸后重试。')
    accepted = accept_dxf(output, work_dir)
    if accepted:
        return accepted, os.path.basename(converter)
    raise DwgUnavailable('DWG 图纸转换结果无法读取；请让设计方另存为 DXF 图纸后重试。')


# 2D -> 实体
def bbox_of(polygon):
    xs = [point[0] for point in polygon]
    ys = [point[1] for point in polygon]
    return min(xs), min(ys), max(xs), max(ys)


def profile_box(polygon):
    x0, y0, x1, y1 = bbox_of(polygon)
    return {
        'x0': x0, 'y0': y0, 'x1': x1, 'y1': y1,
        'w': max(1e-9, x1 - x0), 'h': max(1e-9, y1 - y0),
        'cx': (x0 + x1) / 2.0, 'cy': (y0 + y1) / 2.0,
        'area': shoelace(polygon),
    }


def point_segment_distance(x, y, first, second):
    x0, y0 = first
    x1, y1 = second
    dx, dy = x1 - x0, y1 - y0
    length2 = dx * dx + dy * dy
    if length2 <= 1e-18:
        return math.hypot(x - x0, y - y0)
    t = max(0.0, min(1.0, ((x - x0) * dx + (y - y0) * dy) / length2))
    return math.hypot(x - (x0 + t * dx), y - (y0 + t * dy))


def polygon_boundary_distance(x, y, polygon):
    best = float('inf')
    count = len(polygon)
    for index in range(count):
        value = point_segment_distance(x, y, polygon[index], polygon[(index + 1) % count])
        if value < best:
            best = value
    return best


def profile_boundary_gap(first, second):
    """
    两条轮廓边界的最大双向偏差（抽样），用于区分「重复绘制」与「有间距的嵌套轮廓」
    """
    gap = 0.0
    for source, target in ((first, second), (second, first)):
        count = len(source)
        step = max(1, count // 16)
        for index in range(0, count, step):
            point = source[index]
            value = polygon_boundary_distance(point[0], point[1], target)
            if value > gap:
                gap = value
    return gap


def dedupe_profiles(profiles, warnings):
    """
    只删除真正的重复轮廓（PDF 描边+填充、栅格边缘重复绘制）。

    仅圆心或 bbox 相同绝不能合并两条不同轮廓：法兰的 100x100 外圆与 90x90 内孔同心。
    重复必须同时满足 bbox（IoU >= 0.98）、面积（差 2% 内）与圆心（跨度 0.5% 内），
    且包含另一条轮廓的轮廓永不合并
    """
    if len(profiles) < 2:
        return profiles
    boxes = [profile_box(polygon) for polygon in profiles]
    keep = [True] * len(profiles)
    removed = 0
    for first in range(len(profiles)):
        if not keep[first]:
            continue
        for second in range(first + 1, len(profiles)):
            if not keep[second]:
                continue
            a = boxes[first]
            b = boxes[second]
            span = max(a['w'], a['h'], b['w'], b['h'])
            inter_w = max(0.0, min(a['x1'], b['x1']) - max(a['x0'], b['x0']))
            inter_h = max(0.0, min(a['y1'], b['y1']) - max(a['y0'], b['y0']))
            intersection = inter_w * inter_h
            union = a['w'] * a['h'] + b['w'] * b['h'] - intersection
            iou = intersection / union if union > 1e-12 else 0.0
            if iou < 0.98:
                continue
            if abs(a['area'] - b['area']) > 0.02 * max(a['area'], b['area'], 1e-12):
                continue
            if math.hypot(a['cx'] - b['cx'], a['cy'] - b['cy']) > 0.005 * span:
                continue
            # bbox/面积/质心都接近还不够：同心圆环外圆与内孔只差 1% 半径时也会通过上述阈值，
            # 必须再比较边界间距，只有几乎重合的描边双线才允许合并。
            if profile_boundary_gap(profiles[first], profiles[second]) > max(0.02, span * 0.0015):
                continue
            # 圆环与它自己的孔 bbox 必然不同（IoU < 0.98），
            # 因此 bbox 完全相同就是重复，即使一方的采样点落在另一方内部
            # （PDF 填充+描边会把同一个槽画两遍）。
            if a['area'] >= b['area']:
                keep[second] = False
            else:
                keep[first] = False
            removed += 1
            if not keep[first]:
                break
    if removed:
        warnings.append('已合并 ' + str(removed) + ' 条重复轮廓（外形、面积与位置几乎相同，非嵌套关系）')
    return [profiles[index] for index in range(len(profiles)) if keep[index]]


def profile_hierarchy(profiles):
    """
    为每条轮廓找最近的包含轮廓 -> (父索引, 深度)
    """
    areas = [shoelace(polygon) for polygon in profiles]
    samples = [profile_sample_point(polygon) for polygon in profiles]
    parents = [-1] * len(profiles)
    depths = [0] * len(profiles)
    for index in range(len(profiles)):
        best = -1
        for other_index in range(len(profiles)):
            if other_index == index:
                continue
            if areas[other_index] <= areas[index] * 1.000001:
                continue
            if point_in_polygon(samples[index][0], samples[index][1], profiles[other_index]):
                if best < 0 or areas[other_index] < areas[best]:
                    best = other_index
        parents[index] = best
    # 按面积从大到小，保证访问子轮廓前父轮廓的深度已确定。
    for index in sorted(range(len(profiles)), key=lambda item: areas[item], reverse=True):
        parent = parents[index]
        depths[index] = 0 if parent < 0 else depths[parent] + 1
    return parents, depths


def classify_profiles(profiles):
    """
    由包含层级返回 (外轮廓, 孔, 最大深度)
    """
    parents, depths = profile_hierarchy(profiles)
    outers = [profiles[index] for index in range(len(profiles)) if depths[index] % 2 == 0]
    holes = [profiles[index] for index in range(len(profiles)) if depths[index] % 2 == 1]
    return outers, holes, (max(depths) if depths else 0)


def build_solid_specs(profiles):
    """
    把每个偶数深度轮廓与直接位于其内的孔配对。

    深度 2、4、... 的孤岛各自成为独立实体，因此带窗口的板与窗口内的独立凸台会保留为两个体
    """
    parents, depths = profile_hierarchy(profiles)
    specs = []
    for index in range(len(profiles)):
        if depths[index] % 2 != 0:
            continue
        holes = []
        for other in range(len(profiles)):
            if parents[other] == index and depths[other] == depths[index] + 1:
                holes.append(profiles[other])
        specs.append({'outer': profiles[index], 'holes': holes, 'depth': depths[index]})
    return specs


def wire_from_points(points):
    import cadquery as cq
    if isinstance(points, Profile):
        return points.wire()
    return cq.Wire.makePolygon([cq.Vector(float(x), float(y), 0.0) for x, y in points], close=True)


def export_step_checked(shape, target, checks):
    import cadquery as cq
    directory = os.path.dirname(CADQUERY_LAYOUT)
    with tempfile.TemporaryDirectory(prefix='.step-', dir=os.path.dirname(target)) as temp:
        candidate = os.path.join(temp, 'model.step')
        cq.exporters.export(shape, candidate, 'STEP')
        if os.path.isfile(os.path.join(directory, 'solid_check.py')):
            if directory not in sys.path:
                sys.path.insert(0, directory)
            from solid_check import check_step, solid_facts
            verification = check_step(candidate, solid_facts(shape))
        else:
            # 独立安装时同样复核数量、坐标和单体体积。
            restored = cq.importers.importStep(candidate).val()
            before, after = shape.Solids(), restored.Solids()
            if not before or len(before) != len(after) or not restored.isValid():
                raise ValueError('三维模型回读校验失败')
            a, b = shape.BoundingBox(), restored.BoundingBox()
            bounds = max(abs(getattr(a, key) - getattr(b, key)) for key in
                         ('xmin', 'ymin', 'zmin', 'xmax', 'ymax', 'zmax'))
            v1, v2 = sorted(s.Volume() for s in before), sorted(s.Volume() for s in after)
            delta = max(abs(x - y) / max(x, 1e-5) for x, y in zip(v1, v2))
            if not all(math.isfinite(v) and v > 0 for v in v1 + v2) or bounds > 0.01 or delta > 1e-4:
                raise ValueError('三维模型回读尺寸偏差超出允许范围')
            verification = {'valid': True, 'solids': len(after), 'maxBoundsDeltaMm': bounds,
                            'maxVolumeDeltaRatio': delta, 'volumeMm3': sum(v2)}
        checks['stepReadback'] = verification
        os.replace(candidate, target)


def export_mesh(shape, target, tolerance):
    with tempfile.TemporaryDirectory(prefix='.mesh-', dir=os.path.dirname(target)) as temp:
        candidate = os.path.join(temp, 'model.stl')
        if not shape.exportStl(candidate, tolerance=tolerance, angularTolerance=0.08, relative=False):
            raise ValueError('三维网格生成失败，请检查实体几何')
        if os.path.getsize(candidate) <= 84:
            raise ValueError('三维网格没有生成有效表面')
        os.replace(candidate, target)


def extrude_spec(spec, thickness):
    """
    拉伸一个外轮廓并逐个切掉它的孔。

    互不相交的内环与外框直接构面，避免布尔求交把椭圆边改成近似样条。
    交叠开口再逐个切除，保留槽穿过型腔等复合特征
    """
    import cadquery as cq
    height = float(thickness)
    outer_wire = wire_from_points(spec['outer'])
    inner_wires = [wire_from_points(hole) for hole in spec['holes']]
    if inner_wires:
        try:
            face = cq.Face.makeFromWires(outer_wire, inner_wires)
            if face.isValid() and len(face.innerWires()) == len(inner_wires):
                solid = cq.Solid.extrudeLinear(outer_wire, inner_wires, cq.Vector(0.0, 0.0, height))
                expected = face.Area() * height
                if solid.isValid() and math.isclose(solid.Volume(), expected, rel_tol=1e-6, abs_tol=1e-7):
                    return solid, expected
        except (ValueError, RuntimeError):
            pass
    solid = cq.Solid.extrudeLinear(outer_wire, [], cq.Vector(0.0, 0.0, height))
    face = cq.Face.makeFromWires(outer_wire, [])
    for wire in inner_wires:
        cutter = cq.Solid.extrudeLinear(wire, [], cq.Vector(0.0, 0.0, height * 2.0))
        cutter = cutter.translate(cq.Vector(0.0, 0.0, -height / 2.0))
        solid = solid.cut(cutter)
        try:
            face = face.cut(cq.Face.makeFromWires(wire, []))
        except Exception:
            pass
    try:
        expected = face.Area() * height
    except Exception:
        expected = 0.0
    return solid, expected


def extrude_profiles(profiles, thickness, warnings):
    """
    每个外轮廓连同自己的孔一起拉伸；孤岛保持为独立实体。

    返回 (compound_or_solid, 期望体积)。旧的全局并/差会让嵌套轮廓不可靠：
    窗口内的孤岛会被父孔钻掉，法兰也可能丢掉内孔
    """
    import cadquery as cq
    specs = build_solid_specs(profiles)
    if not specs:
        raise RuntimeError('没有可拉伸的外轮廓（所有轮廓都被判定为孔，检查轮廓是否嵌套异常）')
    solids = []
    expected_volume = 0.0
    for spec in specs:
        try:
            solid, expected = extrude_spec(spec, thickness)
        except Exception:
            warnings.append('轮廓拉伸失败（轮廓嵌套层级 ' + str(spec['depth']) + '），已跳过；请复核图纸轮廓')
            continue
        try:
            volume = float(solid.Volume())
            valid = bool(solid.isValid())
        except Exception:
            volume = 0.0
            valid = False
        if not valid:
            # 几何内核 能修复小的自交/接缝问题；修复后体积仍为 0 的实体不可用。
            try:
                repaired = solid.fix()
                if repaired is not None:
                    solid = repaired
                    valid = bool(solid.isValid())
                    volume = float(solid.Volume())
                    if valid and volume > 1e-9:
                        warnings.append('实体未通过校验，已自动修复（轮廓嵌套层级 ' + str(spec['depth']) + '）')
            except Exception:
                pass
        if valid and volume > 1e-9:
            solids.append(solid)
            expected_volume += max(0.0, float(expected)) if expected else 0.0
        else:
            warnings.append('拉伸结果无效或体积为 0，已跳过一条轮廓（轮廓嵌套层级 ' + str(spec['depth']) + '）')
    if not solids:
        raise RuntimeError('所有轮廓拉伸后都不是有效实体；检查轮廓是否自交、重叠或退化')
    shape = cq.Compound.makeCompound(solids) if len(solids) > 1 else solids[0]
    return shape, expected_volume


def validate_solid(shape, expected_volume, thickness, warnings):
    """
    导出前对拉伸实体做结构化自检
    """
    checks = {'valid': False, 'volume': None, 'solids': 0, 'thickness': thickness}
    try:
        checks['valid'] = bool(shape.isValid())
    except Exception:
        checks['valid'] = False
    try:
        checks['volume'] = round(float(shape.Volume()), 3)
    except Exception:
        checks['volume'] = None
    try:
        checks['solids'] = len(shape.Solids())
    except Exception:
        checks['solids'] = 1
    if checks['volume'] is not None and expected_volume > 1e-9:
        delta = abs(checks['volume'] - expected_volume) / expected_volume
        checks['expected_volume'] = round(expected_volume, 3)
        checks['volume_delta'] = round(delta, 4)
        if delta > 0.02:
            warnings.append('体积与「轮廓面积 x 厚度」相差 %.1f%%，可能存在自交或重叠轮廓'
                            % (delta * 100.0))
    if not checks['valid']:
        warnings.append('实体几何校验未通过，可能存在自交面或退化边')
    if checks['volume'] is not None and checks['volume'] <= 0:
        warnings.append('实体体积为 0，轮廓可能自交或退化')
    return checks


def render_selection_png(profiles, target, region=None):
    """
    把选中的 2D 轮廓画成 PNG，便于调整 region / layers / blocks
    """
    try:
        import matplotlib
        matplotlib.use('Agg')
        import matplotlib.pyplot as plt
        from matplotlib.patches import Rectangle
    except Exception:
        return False
    fig, ax = plt.subplots(figsize=(10, 7), dpi=130)
    for polygon in profiles:
        xs = [point[0] for point in polygon] + [polygon[0][0]]
        ys = [point[1] for point in polygon] + [polygon[0][1]]
        ax.plot(xs, ys, color='#c0392b', linewidth=0.8)
    if region:
        ax.add_patch(Rectangle((region[0], region[1]), region[2] - region[0],
                               region[3] - region[1], fill=False, edgecolor='#2c6fbb',
                               linestyle='--', linewidth=1.2))
    ax.set_aspect('equal', adjustable='datalim')
    ax.grid(True, color='#e5e7eb', linewidth=0.5)
    ax.set_title('二维选区预览（%d 条轮廓）' % len(profiles))
    fig.savefig(target, bbox_inches='tight')
    plt.close(fig)
    return True


def render_solid_png(shape, target, size=1000):
    directory = os.path.dirname(CADQUERY_LAYOUT)
    if os.path.isfile(os.path.join(directory, 'solid_preview.py')):
        sys.path.insert(0, directory)
        from solid_preview import render_solid
        return render_solid(shape, target, size)
    return render_standalone_png(shape, target, size)


def render_standalone_png(shape, target, size):
    import numpy as np
    from PIL import Image, ImageDraw
    vertices, triangles = shape.tessellate(0.2)
    if not triangles:
        raise RuntimeError('实体没有可渲染的三角面')
    points = np.array([[vertex.x, vertex.y, vertex.z] for vertex in vertices], dtype=float)
    faces = np.array(triangles, dtype=int)
    center = (points.min(axis=0) + points.max(axis=0)) / 2.0
    points = points - center
    span = float((points.max(axis=0) - points.min(axis=0)).max())
    if span <= 0:
        raise RuntimeError('实体尺寸为 0，无法渲染预览')
    scale = (size * 0.72) / span
    elevation = np.radians(30.0)
    azimuth = np.radians(-52.0)
    eye = np.array([math.cos(elevation) * math.cos(azimuth), math.cos(elevation) * math.sin(azimuth), math.sin(elevation)])
    forward = -eye / np.linalg.norm(eye)
    up_world = np.array([0.0, 0.0, 1.0])
    right = np.cross(forward, up_world)
    right = right / np.linalg.norm(right)
    up = np.cross(right, forward)
    depth = points @ forward
    screen_x = points @ right
    screen_y = points @ up
    light = np.array([0.38, -0.5, 0.78])
    light = light / np.linalg.norm(light)
    triangles3d = points[faces]
    normals = np.cross(triangles3d[:, 1] - triangles3d[:, 0], triangles3d[:, 2] - triangles3d[:, 0])
    lengths = np.linalg.norm(normals, axis=1)
    lengths[lengths == 0] = 1.0
    normals = normals / lengths[:, None]
    shade = 0.55 + 0.45 * np.abs(normals @ light)
    base = np.array([79.0, 131.0, 241.0])
    colors = np.clip(base[None, :] * shade[:, None] + 38.0 * (1.0 - shade[:, None]), 0, 255).astype(np.uint8)
    face_depth = depth[faces].mean(axis=1)
    order = np.argsort(face_depth)
    image = Image.new('RGB', (size, size), (255, 255, 255))
    draw = ImageDraw.Draw(image)
    center_px = size / 2.0
    for index in order:
        face = faces[index]
        polygon = [(center_px + screen_x[vertex] * scale, center_px - screen_y[vertex] * scale) for vertex in face]
        draw.polygon(polygon, fill=tuple(int(channel) for channel in colors[index]))
    image.save(target, format='PNG')


# 操作
def normalize_views(request, key='views', default=None):
    raw = request.get(key)
    if raw is None or raw == '' or raw == []:
        raw = list(default or DEFAULT_VIEWS)
    if isinstance(raw, str):
        raw = [item.strip() for item in raw.split(',')]
    views = []
    for item in raw:
        value = str(item).strip().lower()
        if value in VIEWS and value not in views:
            views.append(value)
    if not views:
        fail('视图设置无效；可选主视图、俯视图、右视图、左视图、后视图、仰视图或轴测图')
    return views


def normalize_formats_3d(request):
    raw = request.get('formats')
    if raw is None:
        raw = request.get('format')
    if raw is None or raw == '' or raw == []:
        raw = ['svg']
    if isinstance(raw, str):
        raw = raw.split(',')
    formats = []
    for item in raw:
        value = str(item).strip().lower().replace('.', '')
        if value not in FORMATS_3D:
            fail('不支持的输出格式：' + str(item) + '；可选矢量图纸、二维图纸、预览图、PDF 或 DWG 图纸')
        if value not in formats:
            formats.append(value)
    return formats or ['svg']


def normalize_formats_2d(request):
    raw = request.get('formats')
    if raw is None:
        raw = request.get('format')
    requested = raw not in (None, '', [])
    if not requested:
        raw = ['step', 'stl', 'png']
    if isinstance(raw, str):
        raw = raw.split(',')
    formats = []
    for item in raw:
        value = str(item).strip().lower().replace('.', '')
        if value == 'stp':
            value = 'step'
        if value not in ('step', 'stl', 'png'):
            if requested:
                fail('输出格式无效：' + str(item) + '；支持三维模型与预览图')
            continue
        if value not in formats:
            formats.append(value)
    return formats or ['step', 'stl', 'png']


def normalize_callouts(raw, warnings):
    """
    校验可选的 request['callouts']；坏条目只警告，不抛异常。

    每个条目：{'view': str, 'at': [u, v], 'to': [u, v]?, 'text': str,
    'kind': str?, 'part': str|int?}。请求里没有该字段 -> []，图纸保持不变
    """
    if raw is None or raw == '':
        return []
    if isinstance(raw, dict):
        raw = [raw]
    if not isinstance(raw, (list, tuple)):
        warnings.append('引线列表格式不正确，已忽略')
        return []
    callouts = []
    for position, item in enumerate(raw):
        number = position + 1
        if not isinstance(item, dict):
            warnings.append('第 %d 条引线格式不正确，已跳过' % number)
            continue
        view = str(item.get('view') or '').strip().lower()
        if view not in VIEWS:
            warnings.append('第 %d 条引线的视图无效（%s），已跳过' % (number, view or '空'))
            continue
        at = callout_point(item.get('at'))
        if at is None:
            warnings.append('第 %d 条引线缺少有效位置，已跳过' % number)
            continue
        to = callout_point(item.get('to'))
        if to is None:
            if item.get('to') not in (None, ''):
                warnings.append('第 %d 条引线的终点位置无效，已改用默认终点' % number)
            to = [at[0] + CALLOUT_DEFAULT_OFFSET, at[1] + CALLOUT_DEFAULT_OFFSET]
        text = str(item.get('text') or '').strip()
        if not text:
            warnings.append('第 %d 条引线缺少文字说明，已跳过' % number)
            continue
        kind = str(item.get('kind') or '').strip().lower() or 'feature'
        part, part_reason = parse_part(item.get('part'))
        if part_reason:
            warnings.append('第 %d 条引线的所属零件无效（%s），已跳过' % (number, part_reason))
            continue
        callouts.append({'index': number, 'view': view, 'at': at, 'to': to,
                         'text': text, 'kind': kind, 'part': part})
    return callouts


def normalize_dimensions(raw, warnings):
    """
    校验可选的 request['dimensions'] 线性尺寸。

    每个条目：{'view': str, 'type': 'horizontal'|'vertical', 'from': [u, v],
    'to': [u, v], 'offset': float?, 'text': str?, 'part': str|int?}。
    坏条目只警告不抛异常；请求里没有该字段 -> []
    """
    if raw is None or raw == '':
        return []
    if isinstance(raw, dict):
        raw = [raw]
    if not isinstance(raw, (list, tuple)):
        warnings.append('尺寸标注列表格式不正确，已忽略')
        return []
    dimensions = []
    for position, item in enumerate(raw):
        number = position + 1
        if not isinstance(item, dict):
            warnings.append('第 %d 条尺寸标注格式不正确，已跳过' % number)
            continue
        view = str(item.get('view') or '').strip().lower()
        if view not in VIEWS:
            warnings.append('第 %d 条尺寸标注的视图无效（%s），已跳过' % (number, view or '空'))
            continue
        kind = str(item.get('type') or '').strip().lower()
        if kind not in DIMENSION_TYPES:
            warnings.append('第 %d 条尺寸标注的方向无效（%s），可选水平或垂直'
                            % (number, kind or '空'))
            continue
        start = callout_point(item.get('from'))
        end = callout_point(item.get('to'))
        if start is None or end is None:
            warnings.append('第 %d 条尺寸标注的起止点无效，已跳过' % number)
            continue
        span = abs(end[0] - start[0]) if kind == 'horizontal' else abs(end[1] - start[1])
        if span < 1e-9:
            warnings.append('第 %d 条尺寸标注的长度为 0，已跳过' % number)
            continue
        raw_offset = item.get('offset')
        if raw_offset in (None, ''):
            offset = DIMENSION_DEFAULT_OFFSET
        else:
            try:
                offset = float(raw_offset)
            except (TypeError, ValueError):
                offset = float('nan')
            if not math.isfinite(offset):
                warnings.append('第 %d 条尺寸标注的偏移量无效，已改用默认 %.1f 毫米'
                                % (number, DIMENSION_DEFAULT_OFFSET))
                offset = DIMENSION_DEFAULT_OFFSET
        text = str(item.get('text') or '').strip()
        if not text:
            text = ('%.3f' % span).rstrip('0').rstrip('.')
        part, part_reason = parse_part(item.get('part'))
        if part_reason:
            warnings.append('第 %d 条尺寸标注的所属零件无效（%s），已跳过' % (number, part_reason))
            continue
        dimensions.append({'index': number, 'view': view, 'type': kind,
                           'from': start, 'to': end, 'offset': offset,
                           'text': text, 'part': part, 'override': bool(str(item.get('text') or '').strip())})
    return dimensions


def gdt_value_text(value):
    """
    把特征控制框的值转成显示字符串，不可用时返回 ''
    """
    if value is None or isinstance(value, bool):
        return ''
    if isinstance(value, (int, float)):
        if isinstance(value, float) and not math.isfinite(value):
            return ''
        text = ('%.4f' % float(value)).rstrip('0').rstrip('.')
        return text
    return str(value).strip()


def normalize_gdt_frame(raw, number, warnings):
    """
    校验单条 gdt 的 frame：{type, value, datums?}
    """
    if not isinstance(raw, dict):
        warnings.append('第 %d 条形位公差缺少公差框信息，已跳过' % number)
        return None
    kind = str(raw.get('type') or '').strip().lower()
    if kind not in GDT_SYMBOLS:
        warnings.append('第 %d 条形位公差的公差类型无效（%s），请使用位置度、平面度、垂直度等约定类型'
                        % (number, kind or '空'))
        return None
    value = gdt_value_text(raw.get('value'))
    if not value:
        warnings.append('第 %d 条形位公差的公差值必须是数字或非空文字，已跳过' % number)
        return None
    if len(value) > 24:
        warnings.append('第 %d 条形位公差的公差值过长（超过 24 个字符），已跳过' % number)
        return None
    datums = []
    raw_datums = raw.get('datums')
    if raw_datums not in (None, ''):
        if isinstance(raw_datums, (list, tuple)):
            for position, token in enumerate(raw_datums):
                text = '' if token is None or isinstance(token, bool) else str(token).strip()
                if not text or len(text) > 8:
                    warnings.append('第 %d 条形位公差的第 %d 个基准无效，已忽略'
                                    % (number, position + 1))
                    continue
                if len(datums) >= GDT_MAX_DATUMS:
                    warnings.append('第 %d 条形位公差的基准超过 %d 个，多余项已忽略'
                                    % (number, GDT_MAX_DATUMS))
                    break
                datums.append(text.upper())
        else:
            warnings.append('第 %d 条形位公差的基准列表格式不正确，已忽略' % number)
    return {'type': kind, 'value': value, 'datums': datums, 'text': ''}


def normalize_gdt(raw, warnings):
    """
    校验可选的 request['gdt'] 特征控制框。

    每个条目：{'view': str, 'at': [u, v], 'to': [u, v]?, 'frame':
    {'type': str, 'value': str|number, 'datums': [str]?}, 'text': str?,
    'part': str|int?}。坏条目只警告不抛异常；缺失 -> []
    """
    if raw is None or raw == '':
        return []
    if isinstance(raw, dict):
        raw = [raw]
    if not isinstance(raw, (list, tuple)):
        warnings.append('形位公差列表格式不正确，已忽略')
        return []
    entries = []
    for position, item in enumerate(raw):
        number = position + 1
        if not isinstance(item, dict):
            warnings.append('第 %d 条形位公差格式不正确，已跳过' % number)
            continue
        view = str(item.get('view') or '').strip().lower()
        if view not in VIEWS:
            warnings.append('第 %d 条形位公差的视图无效（%s），已跳过' % (number, view or '空'))
            continue
        at = callout_point(item.get('at'))
        if at is None:
            warnings.append('第 %d 条形位公差的位置无效，已跳过' % number)
            continue
        to = callout_point(item.get('to'))
        if to is None:
            if item.get('to') not in (None, ''):
                warnings.append('第 %d 条形位公差的终点无效，已改用默认终点' % number)
            to = [at[0] + GDT_DEFAULT_OFFSET, at[1] + GDT_DEFAULT_OFFSET]
        frame = normalize_gdt_frame(item.get('frame'), number, warnings)
        if frame is None:
            continue
        text_cell = str(item.get('text') or '').strip()
        if len(text_cell) > 24:
            warnings.append('第 %d 条形位公差的说明文字过长（超过 24 个字符），已忽略' % number)
            text_cell = ''
        frame['text'] = text_cell
        part, part_reason = parse_part(item.get('part'))
        if part_reason:
            warnings.append('第 %d 条形位公差的所属零件无效（%s），已跳过' % (number, part_reason))
            continue
        entries.append({'index': number, 'view': view, 'at': at, 'to': to,
                        'frame': frame, 'part': part})
    return entries


def normalize_datums(raw, warnings):
    """
    校验可选的 request['datums'] 基准要素符号。

    每个条目：{'view': str, 'at': [u, v], 'label': str, 'part': str|int?}。
    坏条目只警告不抛异常；请求里没有该字段 -> []
    """
    if raw is None or raw == '':
        return []
    if isinstance(raw, dict):
        raw = [raw]
    if not isinstance(raw, (list, tuple)):
        warnings.append('基准符号列表格式不正确，已忽略')
        return []
    entries = []
    for position, item in enumerate(raw):
        number = position + 1
        if not isinstance(item, dict):
            warnings.append('第 %d 个基准符号格式不正确，已跳过' % number)
            continue
        view = str(item.get('view') or '').strip().lower()
        if view not in VIEWS:
            warnings.append('第 %d 个基准符号的视图无效（%s），已跳过' % (number, view or '空'))
            continue
        at = callout_point(item.get('at'))
        if at is None:
            warnings.append('第 %d 个基准符号的位置无效，已跳过' % number)
            continue
        label = item.get('label')
        label = '' if label is None or isinstance(label, bool) else str(label).strip()
        if not label or len(label) > 8:
            warnings.append('第 %d 个基准符号的字母代号必须是 1–8 个字符，已跳过' % number)
            continue
        part, part_reason = parse_part(item.get('part'))
        if part_reason:
            warnings.append('第 %d 个基准符号的所属零件无效（%s），已跳过' % (number, part_reason))
            continue
        entries.append({'index': number, 'view': view, 'at': at,
                        'label': label, 'part': part})
    return entries


def balloon_part_key(part, fallback_index=0):
    """
    气泡按零件种类归并：去掉 A_ 前缀与末尾实例编号

    184 个实体里大量是同一根口琴管/散热带的重复实例；逐个给气泡会把几十个
    气泡压在同一个投影中心，必须按种类合并成单个球标
    """
    name = str(part.get('name') or part.get('label') or '').strip()
    if not name:
        return 'PART %d' % (fallback_index + 1)
    key = re.sub(r'^[A-Za-z]+[_-]', '', name)
    key = re.sub(r'[_-]*\d+$', '', key).strip()
    # 源 STEP 没有零件名时只有 PART 1/PART 2，保留原名避免误合并
    if not key or re.fullmatch(r'PART\s*', key, re.I):
        return name
    return key


def attach_balloons(group, projector, parts, limit=20):
    if not group or len(parts) < 2:
        return
    target = next((view for view in group['views'] if view['name'] == 'iso'), group['views'][0])
    # 没有零件名的装配体（只有 PART 1/PART 2）不做球标，避免 20 个无名气泡堆在一起
    names = [str(part.get('name') or '').strip() for part in parts]
    if names and not any(name and not re.fullmatch(r'PART\s*\d*', name, re.I) for name in names):
        return
    balloons = []
    seen = set()
    for index, part in enumerate(parts):
        key = balloon_part_key(part, index)
        if key in seen:
            continue
        projection = projector.get('part', index, target['name'])
        if projection_count(projection) == 0:
            continue
        try:
            minx, miny, maxx, maxy = projection_bounds(projection)
        except Exception:
            continue
        seen.add(key)
        balloons.append({'number': len(balloons) + 1, 'name': key,
                         'x': (minx + maxx) / 2.0, 'y': (miny + maxy) / 2.0})
        if len(balloons) >= limit:
            break
    target['balloons'] = balloons


def group_from_projector(projector, title, ascii_title, scope, index, names, warnings):
    views = []
    for name in names:
        projection = projector.get(scope, index, name)
        if projection_count(projection) == 0:
            continue
        views.append({'name': name, 'projection': projection})
    if not views:
        return None
    return {'title': title, 'ascii_title': ascii_title, 'views': views}


def plan_pages(projector, parts, request, warnings):
    sheet = str(request.get('sheet') or 'views').strip().lower()
    if sheet == 'auto':
        sheet = 'combined' if len(parts) > 1 else 'views'
    if sheet not in ('views', 'combined', 'six', 'parts'):
        fail('图纸版式设置无效；可选按视图出图、总装分图、六视图、零件分图或自动')
    views = normalize_views(request, 'views', DEFAULT_VIEWS)
    part_views = normalize_views(request, 'partViews', DEFAULT_PART_VIEWS)
    include_parts = as_bool(request.get('includeParts'), True)
    try:
        max_parts = int(request.get('maxParts') or 16)
    except (TypeError, ValueError):
        max_parts = 16
    max_parts = max(1, min(64, max_parts))
    limited_parts = parts[:max_parts]
    if len(parts) > max_parts:
        warnings.append('装配体含 ' + str(len(parts)) + ' 个实体，仅输出前 ' + str(max_parts)
                        + ' 个零件的分图（可用 maxParts 调整）')

    pages = []
    if sheet == 'combined':
        groups = []
        if not set(SIX_VIEWS).issubset(views):
            title_a = ('A — OVERALL · 3-VIEW / 总体三视图' if views == DEFAULT_VIEWS
                       else 'A — OVERALL · VIEWS / 总体视图')
            ascii_a = ('A - OVERALL 3-VIEW' if views == DEFAULT_VIEWS else 'A - OVERALL VIEWS')
            group = group_from_projector(projector, title_a, ascii_a, 'overall', 0, views, warnings)
            if group:
                attach_balloons(group, projector, parts)
                groups.append(group)
        prefix = 'B - ' if groups else ''
        group = group_from_projector(projector, prefix + 'OVERALL · 6-VIEW / 总体六视图',
                                      prefix + 'OVERALL 6-VIEW', 'overall', 0,
                                      SIX_VIEWS if groups else views, warnings)
        if group:
            attach_balloons(group, projector, parts)
            groups.append(group)
        if groups:
            pages.append({'groups': groups, 'part_index': None})
        if include_parts and len(parts) > 1:
            for index, part in enumerate(limited_parts):
                label = part_label(part, index)
                title = ('PART %d / %d' % (index + 1, len(parts)) if label == 'PART %d' % (index + 1)
                         else 'PART %d / %d · %s' % (index + 1, len(parts), label))
                group = group_from_projector(projector, title, ascii_text(title), 'part', index,
                                              part_views, warnings)
                if group:
                    pages.append({'groups': [group], 'part_index': index})
    elif sheet == 'six':
        names = list(SIX_VIEWS)
        if 'iso' in views:
            names.append('iso')
        group = group_from_projector(projector, 'OVERALL · 6-VIEW / 总体六视图',
                                      'OVERALL - 6-VIEW', 'overall', 0, names, warnings)
        if group:
            attach_balloons(group, projector, parts)
            pages.append({'groups': [group], 'part_index': None})
    elif sheet == 'parts':
        if len(parts) > 1:
            for index, part in enumerate(limited_parts):
                label = part_label(part, index)
                title = ('PART %d / %d' % (index + 1, len(parts)) if label == 'PART %d' % (index + 1)
                         else 'PART %d / %d · %s' % (index + 1, len(parts), label))
                group = group_from_projector(projector, title, ascii_text(title), 'part', index,
                                              part_views, warnings)
                if group:
                    pages.append({'groups': [group], 'part_index': index})
        else:
            group = group_from_projector(projector, 'OVERALL / 总体视图', 'OVERALL',
                                          'overall', 0, views, warnings)
            if group:
                pages.append({'groups': [group], 'part_index': None})
    else:
        group = group_from_projector(projector, 'OVERALL / 总体视图', 'OVERALL',
                                      'overall', 0, views, warnings)
        if group:
            attach_balloons(group, projector, parts)
            pages.append({'groups': [group], 'part_index': None})
    if not pages:
        fail('没有可输出的视图：模型没有生成任何图线，或文件不是有效实体。')
    return pages, sheet, views


def op_3d_to_2d(request):
    from OCP.HLRBRep import HLRBRep_Algo  # noqa: F401（缺少 几何内核 时给出清晰错误）
    path = request['input']
    out_dir = request['outDir']
    name = request['name']
    formats = normalize_formats_3d(request)
    warnings = []
    precision_mm = parse_precision_mm(request.get('precisionMm'), DEFAULT_PRECISION_MM)
    requested_scale = parse_ratio(request.get('scale'))
    if requested_scale is None or not math.isfinite(requested_scale) or requested_scale <= 0:
        requested_scale = 1.0
    requested_scale = max(0.05, min(20.0, float(requested_scale)))
    try:
        shape, source = load_3d_shape(path, warnings)
        bbox = shape_bbox(shape)
        parts = load_parts(path, shape, source, warnings)
    except Exception:
        fail('无法读取三维文件：文件可能已损坏、受保护或不是有效的三维模型；请确认文件能正常打开后重试。')
    if not parts:
        fail('三维文件里没有可用的实体，无法生成图纸。')
    projector = Projector(shape, parts, precision_mm)
    pages, sheet_mode, requested_views = plan_pages(projector, parts, request, warnings)
    warnings.extend(error for error in projector.errors if error not in warnings)
    ambiguous_bores = sum(count for _, count in projector.bore_cache.values())
    if ambiguous_bores:
        warnings.append('%d 处圆柱内壁未能确认为普通孔，请复核台阶、锥底或相贯结构。' % ambiguous_bores)
    template = str(request.get('template') or '').strip().lower()
    if template not in COMPANY_TEMPLATES and template != 'process':
        template = None
    company = str(request.get('company') or (COMPANY_NAME if template in COMPANY_TEMPLATES else 'iuniva')).strip() or 'iuniva'
    process_flow = normalize_process_flow(request.get('processFlow'), warnings)
    if not process_flow:
        process_flow = list(PROCESS_DEFAULT_FLOW)
    drawing_type = str(request.get('drawingType') or '').strip()
    if not drawing_type:
        drawing_type = '总成图' if str(request.get('sheet') or '') in ('combined', 'parts') else '零件图'
    parts_list = normalize_parts_list(request.get('partsList'), warnings)
    title = str(request.get('title') or name).strip() or name
    title_ascii = ascii_text(title)
    source_name = os.path.basename(path)
    drawing_number = str(request.get('drawingNumber') or '').strip()
    if not drawing_number:
        digest = hashlib.sha1((name + ':' + source_name).encode('utf-8')).hexdigest()[:8].upper()
        drawing_number = 'FBX-' + digest
    revision = str(request.get('revision') or 'A').strip().upper()[:8] or 'A'
    date_value = str(request.get('date') or '').strip() or datetime.date.today().isoformat()
    projection_raw = str(request.get('projection') or 'third').strip().lower()
    if projection_raw not in ('first', '1', '第一视角', '第一角', 'third', '3', '第三视角', '第三角'):
        fail('投影方式需要指定第一角法或第三角法')
    projection = 'FIRST ANGLE PROJECTION' if projection_raw in ('first', '1', '第一视角', '第一角') else 'THIRD ANGLE PROJECTION'
    for page in pages:
        for group in page['groups']:
            group['first_angle'] = projection.startswith('FIRST')
    include_hidden = as_bool(request.get('includeHidden'), True)
    include_dimensions = as_bool(request.get('includeDimensions'), True)
    include_balloons = as_bool(request.get('includeBalloons'), True)
    callouts = normalize_callouts(request.get('callouts'), warnings)
    dimensions = normalize_dimensions(request.get('dimensions'), warnings)
    gdt = normalize_gdt(request.get('gdt'), warnings)
    datums = normalize_datums(request.get('datums'), warnings)
    resolution = request.get("imageMmPerPixel") if request.get("imageProfile") is True else None
    if not isinstance(resolution, (int, float)) or not math.isfinite(resolution) or resolution <= 0:
        resolution = None
    notes_meta = {
        'image_profile': request.get('imageProfile') is True,
        'image_mm_per_pixel': resolution,
        'source_name': source_name,
        'projection': projection,
        'include_hidden': include_hidden,
        'parts': [{'index': index + 1, 'name': part['name'], 'bbox': part['bbox']}
                  for index, part in enumerate(parts)],
        'solid_count': len(parts),
    }
    extents = annotation_extents(dimensions if include_dimensions else [])
    auto_scale = parse_ratio(request.get('drawingScale')) is None and requested_scale == 1.0
    paper, orientation, ratio = choose_page_setup(pages, request, warnings, notes_meta, extents)
    if template in COMPANY_TEMPLATES and request.get('drawingScale') is None and request.get('scale') is None:
        for candidate in (1.0, 0.5, 0.2, 0.1):
            if pages_fit(pages, candidate, paper, orientation, template, notes_meta, extents):
                ratio = candidate
                break
    width, height = paper_size(paper, orientation)

    meta_base = {
        'image_profile': notes_meta['image_profile'],
        'image_mm_per_pixel': resolution,
        'source_format': source,
        'source_name': source_name,
        'source_name_ascii': ascii_text(source_name),
        'hlr': 'OCP HLRBRep_Algo',
        'precision_mm': precision_mm,
        'bbox': bbox,
        'scale': requested_scale,
        'drawing_scale': scale_label(ratio),
        'drawing_scale_ratio': ratio,
        'paper': paper,
        'orientation': orientation,
        'page_size_mm': [round(width, 2), round(height, 2)],
        'svg_size_mm': [round(width, 2), round(height, 2)],
        'pages': len(pages),
        'formats': formats,
        'sheet_mode': sheet_mode,
        'title': title,
        'title_ascii': title_ascii,
        'drawing_number': drawing_number,
        'revision': revision,
        'date': date_value,
        'projection': projection,
        'include_hidden': include_hidden,
        'include_dimensions': include_dimensions,
        'include_balloons': include_balloons,
        'callouts_drawn': 0,
        'dimensions_drawn': 0,
        'gdt_drawn': 0,
        'datums_drawn': 0,
        'parts': [{'index': index + 1, 'name': part['name'], 'bbox': part['bbox']}
                  for index, part in enumerate(parts)],
        'solid_count': len(parts),
        'template': template,
        'company': company,
        'drawing_type': drawing_type,
        'parts_list': parts_list,
        'subtitle': str(request.get('subtitle') or '').strip(),
        'weight': str(request.get('weight') or '').strip(),
        'designer': str(request.get('designer') or '').strip(),
        'checker': str(request.get('checker') or '').strip(),
        'approver': str(request.get('approver') or '').strip(),
        'process': str(request.get('process') or '').strip(),
        'standardizer': str(request.get('standardizer') or '').strip(),
        'stage': str(request.get('stage') or '').strip(),
        'material': str(request.get('material') or '').strip(),
        'prepared_by': str(request.get('preparedBy') or request.get('designer') or '').strip(),
        'verified_by': str(request.get('verifiedBy') or request.get('checker') or '').strip(),
        'approved_by': str(request.get('approvedBy') or request.get('approver') or '').strip(),
        'process_flow': process_flow,
    }
    drawings = []
    view_stats = []
    layout_issues = []
    callout_state = {'drawn': set(), 'warned': set(), 'count': 0}
    dimension_state = {'drawn': set(), 'warned': set(), 'count': 0}
    gdt_state = {'drawn': set(), 'warned': set(), 'count': 0}
    datum_state = {'drawn': set(), 'warned': set(), 'count': 0}
    active_callouts = callouts if include_dimensions else []
    active_dimensions = dimensions if include_dimensions else []
    active_gdt = gdt if include_dimensions else []
    active_datums = datums if include_dimensions else []
    page_parts = []
    for page_index, page in enumerate(pages):
        laid = layout_page_groups(page, ratio, extents)
        if not laid:
            continue
        page_meta = dict(meta_base)
        page_meta['sheet_index'] = page_index + 1
        page_meta['sheet_total'] = len(pages)
        page_meta['title'] = title
        page_meta['title_ascii'] = title_ascii
        part_index = page.get('part_index')
        part_name = None
        if part_index is not None:
            part_name = part_label(parts[part_index], part_index)
            page_parts.append((part_index, part_name))
            generic = part_name == 'PART %d' % (part_index + 1)
            page_meta['title'] = title + (' · PART ' + str(part_index + 1) if generic
                                          else ' · ' + part_name)
            page_meta['title_ascii'] = ascii_text(page_meta['title'])
        drawing = build_sheet_drawing(page, laid, paper, orientation, ratio, page_meta,
                                      active_callouts, warnings, callout_state,
                                      dimensions=active_dimensions,
                                      dimension_state=dimension_state,
                                      gdt=active_gdt, gdt_state=gdt_state,
                                      datums=active_datums, datum_state=datum_state,
                                      part_index=part_index, part_name=part_name, template=template,
                                      extents=extents, auto_scale=auto_scale)
        drawings.append(drawing)
        layout_issues.extend(audit_drawing(drawing))
        for group in page['groups']:
            for view in group['views']:
                projection = view['projection']
                view_stats.append({
                    'view': view['name'],
                    'visible_edges': len(projection.get('visible', [])),
                    'hidden_edges': len(projection.get('hidden', [])),
                    'page': page_index + 1,
                    'part': (parts[part_index]['name'] if part_index is not None else 'OVERALL'),
                })
    total_visible = sum(item['visible_edges'] for item in view_stats)
    total_hidden = sum(item['hidden_edges'] for item in view_stats)
    def _scope_warning(label, entry):
        """
        说明带标注的条目为什么没有画到图纸上
        """
        part = entry.get('part')
        if part is not None and not any(part_matches(part, index, name)
                                        for index, name in page_parts):
            return '第 %d 条%s的零件（%s）不在本次图纸中，已跳过' % (
                entry['index'], label, part_description(part))
        return '第 %d 条%s的视图（%s）不在本次图纸中，已跳过' % (
            entry['index'], label, view_cn(entry['view']))

    for callout in active_callouts:
        index = callout['index']
        if index in callout_state['drawn'] or index in callout_state['warned']:
            continue
        if callout['view'] == 'iso':
            continue
        warnings.append(_scope_warning('引线', callout))
    for dimension in active_dimensions:
        index = dimension['index']
        if index in dimension_state['drawn'] or index in dimension_state['warned']:
            continue
        if dimension['view'] == 'iso':
            continue
        warnings.append(_scope_warning('尺寸标注', dimension))
    for entry in active_gdt:
        index = entry['index']
        if index in gdt_state['drawn'] or index in gdt_state['warned']:
            continue
        if entry['view'] == 'iso':
            continue
        warnings.append(_scope_warning('形位公差', entry))
    for entry in active_datums:
        index = entry['index']
        if index in datum_state['drawn'] or index in datum_state['warned']:
            continue
        if entry['view'] == 'iso':
            continue
        warnings.append(_scope_warning('基准符号', entry))
    meta_base['callouts_drawn'] = int(callout_state['count'])
    meta_base['dimensions_drawn'] = int(dimension_state['count'])
    meta_base['gdt_drawn'] = int(gdt_state['count'])
    meta_base['datums_drawn'] = int(datum_state['count'])
    meta_base['views'] = view_stats
    meta_base['visible_edges'] = total_visible
    meta_base['hidden_edges'] = total_hidden
    if layout_issues:
        warnings.append('图纸版式检查发现 ' + str(len(layout_issues)) + ' 处文字或视图重叠、越界，已尽量压缩；请人工复核图面。')
    meta_base['layout_issues'] = layout_issues[:20]
    meta_base['page_layouts'] = [
        {'scale': scale_label(drawing.scale_ratio), 'ratio': drawing.scale_ratio, 'views': drawing.view_layout,
         'holeGroups': drawing.bore_records, 'holeTable': drawing.bore_table}
        for drawing in drawings
    ]
    meta_base['hole_count'] = sum(len(group['features']) for d in drawings for group in d.bore_records)
    meta_base['hole_groups_drawn'] = sum(g['drawn'] for d in drawings for g in d.bore_records)
    meta_base['bore_faces_to_review'] = ambiguous_bores
    meta_base['drawing_scale'] = scale_label(drawings[0].scale_ratio)
    meta_base['drawing_scale_ratio'] = drawings[0].scale_ratio
    try:
        files = write_outputs(drawings, out_dir, name, formats, meta_base, warnings)
    except Exception:
        fail('图纸写出失败：输出未完整生成，本次未替换原有文件。请检查输出目录后重试。', warnings=warnings)
    if not files:
        fail('转换完成但没有可用的输出文件。'
             + ('DWG 图纸未能生成，请改用二维图纸、矢量图、图片或 PDF。' if 'dwg' in formats else '请检查输出目录后重试。'),
             warnings=warnings)
    warnings = [warning for warning in warnings if warning]
    return {
        'ok': True,
        'files': files,
        'errors': [],
        'warnings': warnings,
        'meta': meta_base,
        'stats': {
            'views': len(view_stats),
            'visible_edges': total_visible,
            'hidden_edges': total_hidden,
            'pages': len(drawings),
            'parts': len(parts),
            'precision_mm': precision_mm,
            'formats': formats,
        },
    }


def op_2d_to_assembly(request):
    """
    块/图层 -> 装配树：每个块实例单独拉伸，按块/图层分组并回写间隙(Z 偏移)
    """
    import cadquery as cq
    from cadquery import exporters
    path = request['input']
    out_dir = request['outDir']
    name = request['name']
    try:
        thickness = float(request.get('thickness', 3.0))
    except (TypeError, ValueError):
        thickness = 3.0
    thickness = max(0.01, min(10000.0, thickness))
    try:
        clearance = float(request.get('clearanceMm', 0.5))
    except (TypeError, ValueError):
        clearance = 0.5
    clearance = max(0.0, min(1000.0, clearance))
    mode = str(request.get('clearanceMode') or 'stack').lower()
    if mode not in ('stack', 'none'):
        mode = 'stack'
    group_by = str(request.get('groupBy') or 'block').lower()
    if group_by not in ('block', 'layer'):
        group_by = 'block'
    try:
        max_instances = int(request.get('maxInstances') or 100)
    except (TypeError, ValueError):
        max_instances = 100
    max_instances = max(1, min(5000, max_instances))
    formats = normalize_formats_2d(request)
    precision_mm = parse_precision_mm(request.get('precisionMm'), DEFAULT_VECTOR_PRECISION_MM)
    region = request.get('region')
    layers = request.get('layers')
    blocks = request.get('blocks')
    try:
        gap_mm = float(request.get('gapToleranceMm') or 0.0)
    except (TypeError, ValueError):
        gap_mm = 0.0
    gap_mm = gap_mm if gap_mm > 0 else None
    try:
        max_chains = int(request.get('maxChains') or MAX_CHAINS)
    except (TypeError, ValueError):
        max_chains = MAX_CHAINS
    warnings = []
    temp_dirs = []
    source = 'dxf'
    dwg_converter = None
    try:
        if path.lower().endswith('.dwg'):
            temp_dir = tempfile.mkdtemp(prefix='.dwg-', dir=out_dir)
            temp_dirs.append(temp_dir)
            dxf_path, dwg_converter = convert_dwg_to_dxf(path, temp_dir)
            source = 'dwg'
        else:
            dxf_path = path
        doc = read_dxf(dxf_path, warnings)
        unit_scale, insunits = dxf_unit_scale(doc, warnings)
        layer_set = {str(item) for item in (layers or []) if str(item).strip()} or None
        block_set = {str(item) for item in (blocks or []) if str(item).strip()} or None
        region_box = normalize_region(region)
        msp = doc.modelspace()
        inserts = list(msp.query('INSERT'))
        if not (layer_set or block_set or region_box) and len(inserts) > 200:
            raise DxfTooLarge(
                '检测到 %d 个块参照但没有 blocks/layers/region 过滤；整图装配会生成大量无关实例。'
                '请用 blocks=[...] 或 layers=[...] 选择零件/视图。' % len(inserts), len(msp), len(inserts))
        block_cache = {}
        raw_instances = []
        for entity in inserts:
            block_name = str(entity.dxf.get('name') or '')
            layer = str(entity.dxf.get('layer') or '')
            if block_set is not None and block_name not in block_set:
                continue
            if region_box is not None:
                extents = entity_extents(entity, block_cache)
                if extents is not None and not box_intersects(extents, region_box):
                    continue
            try:
                children = list(entity.virtual_entities())
            except Exception:
                warnings.append('块 %s 展开失败，已跳过；请复核图纸块定义' % block_name)
                continue
            profiles = profiles_from_entities(children, unit_scale, warnings, gap_mm,
                                               max_chains, layer_set, precision_mm)
            if not profiles:
                continue
            insert = entity.dxf.insert
            raw_instances.append({
                'block': block_name,
                'layer': layer,
                'insert': [round(float(insert.x), 3), round(float(insert.y), 3)],
                'rotationDeg': round(float(entity.dxf.get('rotation', 0) or 0), 3),
                'scale': [round(float(entity.dxf.get('xscale', 1) or 1), 6),
                          round(float(entity.dxf.get('yscale', 1) or 1), 6)],
                'profiles': profiles,
            })
            if len(raw_instances) >= max_instances:
                warnings.append('实例数达到上限 %d，其余块参照已忽略' % max_instances)
                break
        if not raw_instances:
            fail('没有可用的块实例（请检查筛选条件或块内是否有闭合轮廓）',
                 warnings=warnings, stats={'inserts': len(inserts)})
        raw_instances.sort(key=lambda item: (item['block'], item['insert'][1], item['insert'][0]))
        shapes = []
        instances = []
        for index, item in enumerate(raw_instances):
            z_offset = index * (thickness + clearance) if mode == 'stack' else 0.0
            try:
                shape, _expected = extrude_profiles(item['profiles'], thickness, warnings)
            except Exception:
                warnings.append('块 %s 的实例拉伸失败，已跳过' % item['block'])
                continue
            if z_offset:
                shape = shape.translate(cq.Vector(0.0, 0.0, z_offset))
            bbox = shape_bbox(shape)
            try:
                volume = round(float(shape.Volume()), 3)
            except Exception:
                volume = 0.0
            instance_id = '%s-%03d' % (re.sub(r'[^0-9A-Za-z_-]+', '_', item['block']) or 'part', index)
            instances.append({
                'id': instance_id,
                'block': item['block'],
                'layer': item['layer'],
                'insert': item['insert'],
                'rotationDeg': item['rotationDeg'],
                'scale': item['scale'],
                'contours': len(item['profiles']),
                'solids': len(shape.Solids()),
                'bbox': bbox,
                'volumeMm3': volume,
                'zOffsetMm': round(z_offset, 3),
            })
            shapes.append(shape)
        if not shapes:
            fail('所有块实例拉伸后都没有有效实体（块轮廓可能未闭合）',
                 warnings=warnings, stats={'instances': len(raw_instances)})
        combined = cq.Compound.makeCompound(shapes) if len(shapes) > 1 else shapes[0]
        checks = validate_solid(combined, 0.0, thickness, warnings)
        # 平面重叠（XY）检查：stack 模式下用 Z 偏移消除 3D 干涉；none 模式下即 3D 干涉
        overlaps = []
        for i in range(len(instances)):
            for j in range(i + 1, len(instances)):
                a, b = instances[i]['bbox'], instances[j]['bbox']
                ox = min(a['max'][0], b['max'][0]) - max(a['min'][0], b['min'][0])
                oy = min(a['max'][1], b['max'][1]) - max(a['min'][1], b['min'][1])
                if ox > 0 and oy > 0:
                    overlaps.append({'a': instances[i]['id'], 'b': instances[j]['id'],
                                     'overlapX': round(ox, 3), 'overlapY': round(oy, 3)})
        groups = {}
        for item in instances:
            key = ('block:' if group_by == 'block' else 'layer:') + str(item[group_by])
            groups.setdefault(key, []).append(item['id'])
        tree = {'id': 'root', 'children': [
            {'id': key, 'children': ids} for key, ids in sorted(groups.items())]}
        assembly_doc = {
            'schema': 'planb-assembly-tree/v1',
            'name': name,
            'source': source,
            'units': 'mm',
            'thicknessMm': thickness,
            'clearanceMm': clearance,
            'clearanceMode': mode,
            'groupBy': group_by,
            'instances': instances,
            'tree': tree,
            'clearance': {
                'checkedPairs': len(instances) * (len(instances) - 1) // 2,
                'planarOverlaps': overlaps,
                'zStacked': len(instances) if mode == 'stack' else 0,
            },
        }
        files = []
        if 'step' in formats:
            target = os.path.join(out_dir, name + '.step')
            export_step_checked(combined, target, checks)
            if os.path.getsize(target) > 0:
                files.append({'format': 'step', 'path': target, 'bytes': os.path.getsize(target)})
        if 'stl' in formats:
            bbox = shape_bbox(combined)
            span = max(float(bbox.get('x', 0.0)), float(bbox.get('y', 0.0)))
            target = os.path.join(out_dir, name + '.stl')
            export_mesh(combined, target, max(0.01, min(0.04, span / 2000.0)))
            if os.path.getsize(target) > 0:
                files.append({'format': 'stl', 'path': target, 'bytes': os.path.getsize(target)})
        if 'png' in formats:
            target = os.path.join(out_dir, name + '.png')
            render_solid_png(combined, target)
            if os.path.getsize(target) > 0:
                files.append({'format': 'png', 'path': target, 'bytes': os.path.getsize(target)})
        json_path = os.path.join(out_dir, name + '-assembly.json')
        with open(json_path, 'w', encoding='utf-8') as handle:
            json.dump(assembly_doc, handle, ensure_ascii=False, indent=2)
            handle.write('\n')
        meta = {
            'source_format': source,
            'input_kind': source,
            'unit': 'mm',
            'thickness': thickness,
            'precision_mm': precision_mm,
            'assembly': {
                'instances': len(instances),
                'groups': len(groups),
                'clearanceMode': mode,
                'clearanceMm': clearance,
                'planarOverlaps': len(overlaps),
                'tree': tree,
            },
            'checks': checks,
        }
        if dwg_converter:
            meta['dwg_converter'] = dwg_converter
        stats = {
            'assembly_instances': len(instances),
            'assembly_groups': len(groups),
            'planar_overlaps': len(overlaps),
            'clearance_mm': clearance,
            'inserts': len(inserts),
            'precision_mm': precision_mm,
            'closed_contours': sum(item['contours'] for item in instances),
        }
        if insunits is not None:
            stats['insunits'] = insunits
        return {'ok': True, 'files': files, 'errors': [],
                'warnings': [warning for warning in warnings if warning],
                'meta': meta, 'stats': stats}
    finally:
        for temp_dir in temp_dirs:
            shutil.rmtree(temp_dir, ignore_errors=True)


def op_2d_to_3d(request):
    import cadquery as cq  # noqa: F401（缺少依赖时给出清晰错误）
    from cadquery import exporters
    path = request['input']
    out_dir = request['outDir']
    name = request['name']
    thickness = request.get('thickness', 3.0)
    try:
        thickness = float(thickness)
    except (TypeError, ValueError):
        thickness = 3.0
    if not math.isfinite(thickness) or thickness <= 0:
        fail('拉伸厚度必须是正数（毫米）')
    thickness = max(0.01, min(10000.0, thickness))
    formats = normalize_formats_2d(request)
    vector_precision = parse_precision_mm(request.get('precisionMm'), DEFAULT_VECTOR_PRECISION_MM)
    raster_precision = parse_precision_mm(request.get('precisionMm'), DEFAULT_RASTER_PRECISION_MM)
    region = request.get('region')
    layers = request.get('layers')
    blocks = request.get('blocks')
    preview = as_bool(request.get('preview'), False)
    allow_large = as_bool(request.get('allowLarge'), False)
    try:
        max_entities = int(request.get('maxEntities') or MAX_DXF_ENTITIES)
    except (TypeError, ValueError):
        max_entities = MAX_DXF_ENTITIES
    try:
        max_contours = int(request.get('maxContours') or MAX_CONTOURS)
    except (TypeError, ValueError):
        max_contours = MAX_CONTOURS
    max_entities = max_entities if max_entities > 0 else MAX_DXF_ENTITIES
    max_contours = max_contours if max_contours > 0 else MAX_CONTOURS
    if allow_large:
        max_entities = 10 ** 12
    try:
        gap_mm = float(request.get('gapToleranceMm') or 0.0)
    except (TypeError, ValueError):
        gap_mm = 0.0
    gap_mm = gap_mm if gap_mm > 0 else None
    try:
        max_chains = int(request.get('maxChains') or MAX_CHAINS)
    except (TypeError, ValueError):
        max_chains = MAX_CHAINS
    max_chains = max_chains if max_chains > 0 else MAX_CHAINS
    dxf_meta = {'maxEntities': max_entities}

    ext = os.path.splitext(path)[1].lower()
    warnings = []
    source = ''
    unit_scale = 1.0
    insunits = None
    raster_meta = {}
    temp_dirs = []
    unit_note = ''
    open_count = 0
    skipped = 0
    pdf_page = None
    dwg_converter = None
    try:
        try:
            if ext == '.dxf':
                profiles, open_count, skipped, warnings, unit_scale, insunits = extract_dxf_profiles(
                    path, layers=layers, region=region, blocks=blocks, meta=dxf_meta,
                    gap_mm=gap_mm, max_chains=max_chains, flatten_mm=vector_precision)
                source = 'dxf'
                unit_note = ('图纸按 '
                             + ('毫米' if unit_scale == 1.0 else str(unit_scale) + ' 毫米/单位') + ' 换算')
            elif ext == '.dwg':
                temp_dir = tempfile.mkdtemp(prefix='.dwg-', dir=out_dir)
                temp_dirs.append(temp_dir)
                dxf_path, dwg_converter = convert_dwg_to_dxf(path, temp_dir)
                profiles, open_count, skipped, warnings, unit_scale, insunits = extract_dxf_profiles(
                    dxf_path, layers=layers, region=region, blocks=blocks, meta=dxf_meta,
                    gap_mm=gap_mm, max_chains=max_chains, flatten_mm=vector_precision)
                source = 'dwg'
                unit_note = ('图纸按 '
                             + ('毫米' if unit_scale == 1.0 else str(unit_scale) + ' 毫米/单位') + ' 换算')
            elif ext == '.svg':
                profiles, open_count, warnings = parse_svg_profiles(path, vector_precision)
                skipped = 0
                unit_scale = 1.0
                source = 'svg'
                unit_note = ('矢量图已按图面尺寸换算为毫米，并应用图元变换与引用；曲线细化精度 '
                             + ('%g' % vector_precision) + ' 毫米')
            elif ext == '.pdf':
                try:
                    pdf_page = int(request.get('page') or 1)
                except (TypeError, ValueError):
                    pdf_page = 1
                profiles, open_count, skipped, warnings, unit_note = extract_pdf_profiles(
                    path, request, warnings)
                source = 'pdf'
                unit_scale = 1.0
            elif ext in RASTER_EXTENSIONS:
                profiles, open_count, skipped, warnings, unit_note, raster_meta = extract_raster_profiles(
                    path, request, warnings)
                source = 'image'
                unit_scale = 1.0
            else:
                fail('不支持的文件类型：' + ext + '；请提供二维图纸、矢量图或常见图片格式')
        except SystemExit:
            raise
        except DxfTooLarge as error:
            fail(str(error), warnings=warnings,
                 stats={'entities': error.entities, 'inserts': error.inserts})
        except DwgUnavailable as error:
            fail(str(error), warnings=warnings)
        except Exception as error:
            message = str(error) if isinstance(error, (DwgUnavailable,)) else ''
            if message:
                fail(message, warnings=warnings)
            fail('无法解析二维图纸或图片：文件可能已损坏、受保护或包含不支持的图元；'
                 '请确认文件能正常打开，或另存为常见图纸格式后重试。', warnings=warnings)

        unit_scale_arg = request.get('unitScale')
        if unit_scale_arg not in (None, ''):
            try:
                factor = float(unit_scale_arg)
            except (TypeError, ValueError):
                factor = None
            if factor is None or not math.isfinite(factor) or factor <= 0:
                fail('单位换算系数必须是正数', warnings=warnings)
            if abs(factor - 1.0) > 1e-12:
                profiles = [polygon.scaled(factor) if isinstance(polygon, Profile)
                            else [(float(x) * factor, float(y) * factor) for x, y in polygon]
                            for polygon in profiles]
                unit_scale *= factor
                unit_note += '；已按额外换算系数 ' + ('%g' % factor) + ' 调整'

        profiles = dedupe_profiles(profiles, warnings)
        stats = {
            'closed_contours': len(profiles),
            'open_contours': open_count,
            'skipped_entities': skipped,
            'thickness': thickness,
            'unit_scale': unit_scale,
            'input_kind': source,
            'precision_mm': raster_precision if source == 'image' else vector_precision,
        }
        if insunits is not None:
            stats['insunits'] = insunits
        if pdf_page is not None:
            stats['pdf_page'] = pdf_page
        if dwg_converter:
            stats['dwg_converter'] = dwg_converter
        if raster_meta:
            stats.update({key: value for key, value in raster_meta.items() if value is not None})
        selection_bbox = profiles_bbox(profiles)
        thin_limit = max(1.0, thickness * 2.0)
        thin_contours = 0
        for polygon in profiles:
            xs = [point[0] for point in polygon]
            ys = [point[1] for point in polygon]
            if min(max(xs) - min(xs), max(ys) - min(ys)) <= thin_limit:
                thin_contours += 1
        stats['thin_contours'] = thin_contours
        if thin_contours:
            warnings.append('薄件/小轮廓 %d 条（最小边 ≤ %.1f 毫米），已全部保留并拉伸' % (thin_contours, thin_limit))
        if gap_mm:
            stats['gap_tolerance_mm'] = gap_mm
        for key in ('entities', 'inserts', 'region', 'layers', 'blocks', 'drawingBbox'):
            if dxf_meta.get(key) is not None:
                stats[key] = dxf_meta[key]
        if selection_bbox:
            stats['selection_bbox'] = selection_bbox
        if (region or layers or blocks) and source not in ('dxf', 'dwg'):
            warnings.append('范围框、图层或块参照筛选仅对二维图纸生效，当前输入已忽略这些筛选')
        if len(profiles) > max_contours:
            fail('选区仍包含 %d 条闭合轮廓（上限 %d）；请缩小框选范围，或按图层、块参照只取一个零件或视图。'
                 % (len(profiles), max_contours), warnings=warnings, stats=stats)
        if not profiles:
            fail('没有找到闭合轮廓；检测到 ' + str(open_count)
                 + ' 条开放轮廓。请确认图纸中的轮廓已经闭合，或提供轮廓清晰、对比明确的图纸或图片。',
                 warnings=warnings, stats=stats)
        outers, holes, max_depth = classify_profiles(profiles)
        stats['outer_contours'] = len(outers)
        stats['hole_contours'] = len(holes)
        stats['max_nesting_depth'] = max_depth
        if not outers:
            fail('轮廓全部被判为孔（嵌套异常），无法生成实体。', warnings=warnings, stats=stats)
        try:
            combined, expected_volume = extrude_profiles(profiles, thickness, warnings)
            shape = combined
            bbox = shape_bbox(shape) if not hasattr(shape, 'wrapped') else shape_bbox(shape.wrapped)
            checks = validate_solid(shape, expected_volume, thickness, warnings)
            checks['exact_circles'] = sum(1 for p in profiles if isinstance(p, Profile) and p.circle)
            checks['exact_arcs'] = sum(1 for p in profiles if isinstance(p, Profile)
                                        for edge in p.segments if len(edge) == 3)
            for kind in ('ELLIPSE', 'SPLINE'):
                checks['exact_' + kind.lower() + 's'] = sum(
                    1 for p in profiles if isinstance(p, Profile)
                    for edge in p.segments if getattr(edge, 'kind', '') == kind)
            volume = checks.get('volume')
            stats['checks'] = checks
            if not checks['valid'] or checks['solids'] < 1 or volume is None or not math.isfinite(volume) or volume <= 0:
                fail('拉伸结果无效（体积 ' + str(volume) + '）：轮廓可能自交、重叠、未闭合或尺寸退化。',
                     warnings=warnings, stats=stats)
            span = max(float(bbox.get('x', 0.0)), float(bbox.get('y', 0.0)), float(bbox.get('z', 0.0)))
            if span > 5000.0 or span < 0.5:
                warnings.append('模型尺寸跨度约 ' + ('%.1f' % span) + ' 毫米，疑似单位不正确；'
                                '请核对图纸单位，必要时调整换算系数（例如英寸图纸填 25.4）')
            stl_tolerance = max(0.01, min(0.04, span / 2000.0))
            files = []
            if 'step' in formats:
                target = os.path.join(out_dir, name + '.step')
                export_step_checked(combined, target, checks)
                if os.path.getsize(target) > 0:
                    files.append({'format': 'step', 'path': target, 'bytes': os.path.getsize(target)})
                else:
                    warnings.append('三维模型导出结果为空，请重试')
            if 'stl' in formats:
                target = os.path.join(out_dir, name + '.stl')
                export_mesh(combined, target, stl_tolerance)
                if os.path.getsize(target) > 0:
                    files.append({'format': 'stl', 'path': target, 'bytes': os.path.getsize(target)})
                else:
                    warnings.append('三维网格导出结果为空，请重试')
            if 'png' in formats:
                target = os.path.join(out_dir, name + '.png')
                render_solid_png(shape, target)
                if os.path.getsize(target) > 0:
                    files.append({'format': 'png', 'path': target, 'bytes': os.path.getsize(target)})
                else:
                    warnings.append('预览图生成结果为空，请重试')
            if preview:
                target = os.path.join(out_dir, name + '-选区.png')
                if render_selection_png(profiles, target, dxf_meta.get('region')):
                    files.append({'format': 'png', 'path': target,
                                  'bytes': os.path.getsize(target), 'kind': 'selection-preview'})
                else:
                    warnings.append('选区预览图生成失败，请确认当前环境可以绘制图片后重试。')
            if not files:
                fail('三维实体已生成，但所有输出格式都未能写出。请检查输出目录后重试。', warnings=warnings, stats=stats)
            meta = {
                'source_format': source,
                'input_kind': source,
                'unit': 'mm',
                'thickness': thickness,
                'precision_mm': raster_precision if source == 'image' else vector_precision,
                'bbox': bbox,
                'volume': volume,
                'unit_note': unit_note,
                'closed_contours': len(profiles),
                'open_contours': open_count,
                'outer_contours': len(outers),
                'hole_contours': len(holes),
                'selection_bbox': selection_bbox,
                'drawing_bbox': dxf_meta.get('drawingBbox'),
                'region': dxf_meta.get('region'),
                'layers': dxf_meta.get('layers'),
                'blocks': dxf_meta.get('blocks'),
                'thin_contours': thin_contours,
                'gap_tolerance_mm': gap_mm,
                'checks': checks,
            }
            if pdf_page is not None:
                meta['pdf_page'] = pdf_page
            if dwg_converter:
                meta['dwg_converter'] = dwg_converter
            if raster_meta:
                meta.update({key: value for key, value in raster_meta.items() if value is not None})
            return {
                'ok': True,
                'files': files,
                'errors': [],
                'warnings': [warning for warning in warnings if warning],
                'meta': meta,
                'stats': stats,
            }
        except SystemExit:
            raise
        except Exception:
            fail('二维轮廓拉伸失败：轮廓可能自交、重叠、未闭合或尺寸异常；请检查图纸后重试。',
                 warnings=warnings, stats=stats)
    finally:
        for temp_dir in temp_dirs:
            shutil.rmtree(temp_dir, ignore_errors=True)


def main():
    raw = sys.stdin.readline()
    if not raw or not raw.strip():
        emit({'ok': False, 'error': '转换请求为空，请重试', 'files': [], 'errors': [],
              'warnings': [], 'meta': {}, 'stats': {}})
        return
    try:
        request = json.loads(raw)
    except Exception:
        emit({'ok': False, 'error': '转换请求无法读取，请重试', 'files': [], 'errors': [],
              'warnings': [], 'meta': {}, 'stats': {}})
        return
    op = request.get('op')
    for key in ('input', 'outDir'):
        if not isinstance(request.get(key), str) or request.get(key) == '':
            emit({'ok': False, 'error': '转换请求不完整，请重试', 'files': [], 'errors': [],
                  'warnings': [], 'meta': {}, 'stats': {}})
            return
    if not isinstance(request.get('name'), str) or request.get('name').strip() == '':
        request['name'] = '三维实体' if op in ('2d_to_3d', '2d_to_assembly') else '工程图'
    if request['name'] in ('.', '..') or any(mark in request['name'] for mark in ('/', '\\', '\x00')):
        fail('输出名称不能包含目录或空字符')
    try:
        os.makedirs(request['outDir'], exist_ok=True)
    except Exception:
        emit({'ok': False, 'error': '无法创建输出目录，请检查目录权限后重试', 'files': [], 'errors': [],
              'warnings': [], 'meta': {}, 'stats': {}})
        return
    try:
        if op == '3d_to_2d':
            result = op_3d_to_2d(request)
        elif op == '2d_to_3d':
            result = op_2d_to_3d(request)
        elif op == '2d_to_assembly':
            result = op_2d_to_assembly(request)
        else:
            emit({'ok': False, 'error': '不支持的转换类型', 'files': [], 'errors': [],
                  'warnings': [], 'meta': {}, 'stats': {}})
            return
        emit(result)
    except SystemExit:
        raise
    except Exception:
        emit({
            'ok': False,
            'error': '转换过程未能完成，请确认输入文件可以正常打开后重试；仍失败请联系管理员检查转换环境。',
            'files': [],
            'errors': [],
            'warnings': [],
            'meta': {},
            'stats': {},
        })


if __name__ == '__main__':
    main()
