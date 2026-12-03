"""
2D 输入「拆图检测」：判断输入是不是一张包含多视图/图框/标题栏的整页图纸。

cad_2d_to_3d 的定位是「单个闭合轮廓拉伸」；整页工程图直接全图拉伸会把图框、标题栏和
其它视图一起挤出（真实证据：EK86J-MBF4 输出 1503.96 × 1060.11 × 10 mm，而真值只有
85 × 10 × 212 mm）。本脚本只做只读检测，给 host 提供：

* views：检测到的视图包围盒（图纸坐标）与尺寸（mm），按面积/位置排序；
* frame / titleBlock：是否识别到图框与标题栏；
* recommendedView：默认建议只拉伸的主视图（优先孔圆候选最多的视图，其次面积最大）；
* recommendation：给 Agent / 用户的中文下一步建议。

协议：argv[1] 是 JSON 请求 {"path": "..."}，stdout 最后一行打印
`FABBOX_VIEW_DETECT_RESULT {json}`。只读，不写任何文件
"""
import json
import math
import os
import re
import shutil
import subprocess
import sys
import tempfile
import traceback

MARKER = 'FABBOX_VIEW_DETECT_RESULT '
MM_PER_PT = 25.4 / 72.0
UNIT_TO_MM = {1: 25.4, 2: 304.8, 4: 1.0, 5: 10.0, 6: 1000.0, 10: 914.4}


def emit(payload):
    print(MARKER + json.dumps(payload, ensure_ascii=False))


def fail(message, **extra):
    payload = {'ok': False, 'error': message}
    payload.update(extra)
    emit(payload)


# 通用聚类
def cluster_boxes(items, pad):
    """
    并查集聚类：包围盒相交/间距 <= pad 的实体归为同一视图
    """
    if not items:
        return []
    parent = list(range(len(items)))

    def find(index):
        while parent[index] != index:
            parent[index] = parent[parent[index]]
            index = parent[index]
        return index

    for first in range(len(items)):
        ax0, ay0, ax1, ay1 = items[first]['box']
        for second in range(first + 1, len(items)):
            bx0, by0, bx1, by1 = items[second]['box']
            if ax0 - pad <= bx1 and bx0 <= ax1 + pad and ay0 - pad <= by1 and by0 <= ay1 + pad:
                ra, rb = find(first), find(second)
                if ra != rb:
                    parent[rb] = ra
    groups = {}
    for index in range(len(items)):
        groups.setdefault(find(index), []).append(index)
    clusters = []
    for indices in groups.values():
        x0 = min(items[index]['box'][0] for index in indices)
        y0 = min(items[index]['box'][1] for index in indices)
        x1 = max(items[index]['box'][2] for index in indices)
        y1 = max(items[index]['box'][3] for index in indices)
        circles = sum(1 for index in indices if items[index].get('circle'))
        clusters.append({
            'indices': indices,
            'bbox': [x0, y0, x1, y1],
            'width': x1 - x0,
            'height': y1 - y0,
            'area': (x1 - x0) * (y1 - y0),
            'circles': circles,
        })
    return clusters


def analyze_items(items, text_points, unit_to_mm, source_kind):
    """
    从几何实体 + 文字点检测图框、标题栏与视图。

    聚类只对线/折线做并查集；圆/圆弧单独收集后再按「圆心落在视图框内」并入视图，
    否则圆孔会和外轮廓分成两个簇，视图被拆散
    """
    if not items:
        return {'ok': False, 'error': '没有可分析的几何实体'}
    xs = [item['box'][0] for item in items] + [item['box'][2] for item in items]
    ys = [item['box'][1] for item in items] + [item['box'][3] for item in items]
    span = max(max(xs) - min(xs), max(ys) - min(ys), 1e-6)
    pad = max(span * 0.006, 1e-6)
    # 图框：横贯图纸的长水平线 + 纵向长垂直线，且边角处有文字（标题栏）。
    horizontals = []
    verticals = []
    for item in items:
        if item.get('kind') not in ('LINE', 'POLYLINE', 'LWPOLYLINE', 'rect'):
            continue
        x0, y0, x1, y1 = item['box']
        if (y1 - y0) <= max(1e-6, span * 0.005) and (x1 - x0) >= span * 0.4:
            horizontals.append(item)
        elif (x1 - x0) <= max(1e-6, span * 0.005) and (y1 - y0) >= span * 0.3:
            verticals.append(item)
    frame = None
    title_region = None
    if horizontals and verticals:
        frame_box = [
            min(item['box'][0] for item in horizontals + verticals),
            min(item['box'][1] for item in horizontals + verticals),
            max(item['box'][2] for item in horizontals + verticals),
            max(item['box'][3] for item in horizontals + verticals),
        ]
        frame_width = frame_box[2] - frame_box[0]
        frame_height = frame_box[3] - frame_box[1]
        candidate_region = [
            frame_box[0] + frame_width * 0.55, frame_box[1],
            frame_box[2], frame_box[1] + frame_height * 0.25,
        ]
        title_texts = [
            point for point in text_points
            if candidate_region[0] <= point[0] <= candidate_region[2] and candidate_region[1] <= point[1] <= candidate_region[3]
        ]
        if len(title_texts) >= 2:
            frame = frame_box
            title_region = candidate_region
    title_items = set()
    if frame is not None and title_region is not None:
        for index, item in enumerate(items):
            x0, y0, x1, y1 = item['box']
            if title_region[0] - pad <= x0 and x1 <= title_region[2] + pad and title_region[1] - pad <= y0 and y1 <= title_region[3] + pad:
                title_items.add(index)
    frame_items = set()
    if frame is not None:
        fw = frame[2] - frame[0]
        fh = frame[3] - frame[1]
        for index, item in enumerate(items):
            x0, y0, x1, y1 = item['box']
            if abs(y0 - frame[1]) <= pad * 2 and abs(y1 - frame[1]) <= pad * 2 and (x1 - x0) >= fw * 0.4:
                frame_items.add(index)
            elif abs(y0 - frame[3]) <= pad * 2 and abs(y1 - frame[3]) <= pad * 2 and (x1 - x0) >= fw * 0.4:
                frame_items.add(index)
            elif abs(x0 - frame[0]) <= pad * 2 and abs(x1 - frame[0]) <= pad * 2 and (y1 - y0) >= fh * 0.3:
                frame_items.add(index)
            elif abs(x0 - frame[2]) <= pad * 2 and abs(x1 - frame[2]) <= pad * 2 and (y1 - y0) >= fh * 0.3:
                frame_items.add(index)
    excluded = len(frame_items | title_items)
    active_lines = [
        item for index, item in enumerate(items)
        if not item.get('circle') and index not in frame_items and index not in title_items
    ]
    active_circles = [
        item for index, item in enumerate(items)
        if item.get('circle') and index not in frame_items and index not in title_items
    ]
    span_active = span
    pad_active = max(span_active * 0.012, 1e-6)
    clusters = cluster_boxes(active_lines, pad_active)
    # 圆孔并入包含它的视图框（按圆心判断），避免视图被圆孔拆散。
    unassigned_circles = []
    for circle in active_circles:
        cx = (circle['box'][0] + circle['box'][2]) / 2.0
        cy = (circle['box'][1] + circle['box'][3]) / 2.0
        owner = None
        for cluster in clusters:
            x0, y0, x1, y1 = cluster['bbox']
            if x0 - pad_active <= cx <= x1 + pad_active and y0 - pad_active <= cy <= y1 + pad_active:
                owner = cluster
                break
        if owner is None:
            unassigned_circles.append(circle)
            continue
        owner['circles'] += 1
        owner['bbox'] = [
            min(owner['bbox'][0], circle['box'][0]), min(owner['bbox'][1], circle['box'][1]),
            max(owner['bbox'][2], circle['box'][2]), max(owner['bbox'][3], circle['box'][3]),
        ]
    if unassigned_circles:
        clusters.extend(cluster_boxes(unassigned_circles, pad_active))
    views = []
    for cluster in clusters:
        x0, y0, x1, y1 = cluster['bbox']
        width, height = x1 - x0, y1 - y0
        if width <= 0 or height <= 0:
            continue
        if min(width, height) < max(span_active * 0.02, 1e-6):
            continue
        if len(cluster['indices']) < 3:
            continue
        views.append({
            'bbox': [round(value, 4) for value in cluster['bbox']],
            'widthMm': round(width * unit_to_mm, 3),
            'heightMm': round(height * unit_to_mm, 3),
            'areaMm2': round(width * height * unit_to_mm * unit_to_mm, 3),
            'circles': cluster['circles'],
            'entityCount': len(cluster['indices']) + cluster['circles'],
            'roleHint': 'unknown',
        })
    views.sort(key=lambda view: (view['bbox'][0], -view['bbox'][1]))
    for index, view in enumerate(views, start=1):
        view['index'] = index
    recommended = None
    if views:
        with_circles = [view for view in views if view['circles'] > 0]
        pool = with_circles if with_circles else views
        recommended = max(pool, key=lambda view: (view['circles'], view['areaMm2']))
        recommended['roleHint'] = 'front'
    multi_view = len(views) >= 2
    payload = {
        'ok': True,
        'sourceKind': source_kind,
        'unitToMm': unit_to_mm,
        'views': views,
        'viewCount': len(views),
        'multiView': multi_view,
        'frame': [round(value, 4) for value in frame] if frame else None,
        'titleBlock': [round(value, 4) for value in title_region] if title_region else None,
        'excludedEntities': excluded,
        'recommendedView': recommended['index'] if recommended else None,
    }
    if multi_view or frame:
        payload['recommendation'] = (
            '检测到 %d 个视图%s：cad_2d_to_3d 默认只拉伸推荐主视图（第 %s 个，%s × %s mm），'
            '不再把图框/标题栏整页拉伸。图纸 → 零件 3D 请优先调用 drawing_reconstruct（确定性重建）；'
            '如需整页轮廓（例如只想取所有外轮廓）显式传 view="all"。'
            % (
                len(views),
                '、图框/标题栏' if frame else '',
                str(recommended['index']) if recommended else '?',
                str(recommended['widthMm']) if recommended else '?',
                str(recommended['heightMm']) if recommended else '?',
            )
        )
    else:
        payload['recommendation'] = '只检测到 1 个视图且没有图框，按原有单轮廓拉伸路径处理。'
    return payload


# DXF/DWG
def collect_dxf_items(dxf_path):
    import ezdxf
    doc = ezdxf.readfile(dxf_path)
    msp = doc.modelspace()
    units = doc.header.get('$INSUNITS')
    unit_to_mm = UNIT_TO_MM.get(units, 1.0)
    items = []
    text_points = []
    for entity in msp:
        kind = entity.dxftype()
        try:
            if kind == 'LINE':
                start, end = entity.dxf.start, entity.dxf.end
                box = [min(start[0], end[0]), min(start[1], end[1]), max(start[0], end[0]), max(start[1], end[1])]
                items.append({'kind': 'LINE', 'box': box})
            elif kind in ('LWPOLYLINE', 'POLYLINE'):
                points = [(float(point[0]), float(point[1])) for point in entity.get_points('xy')] if kind == 'LWPOLYLINE' else [
                    (float(vertex.dxf.location[0]), float(vertex.dxf.location[1])) for vertex in entity.vertices]
                if len(points) < 2:
                    continue
                xs = [point[0] for point in points]
                ys = [point[1] for point in points]
                items.append({'kind': 'LWPOLYLINE', 'box': [min(xs), min(ys), max(xs), max(ys)]})
            elif kind == 'CIRCLE':
                center = entity.dxf.center
                radius = float(entity.dxf.radius)
                items.append({
                    'kind': 'CIRCLE', 'circle': True,
                    'box': [center[0] - radius, center[1] - radius, center[0] + radius, center[1] + radius],
                })
            elif kind == 'ARC':
                center = entity.dxf.center
                radius = float(entity.dxf.radius)
                items.append({
                    'kind': 'ARC', 'circle': True,
                    'box': [center[0] - radius, center[1] - radius, center[0] + radius, center[1] + radius],
                })
            elif kind == 'ELLIPSE':
                center = entity.dxf.center
                major = float(entity.dxf.major_axis[0])
                minor = float(entity.dxf.major_axis[1])
                radius = max(abs(major), abs(minor), 1e-6)
                items.append({
                    'kind': 'ELLIPSE', 'circle': True,
                    'box': [center[0] - radius, center[1] - radius, center[0] + radius, center[1] + radius],
                })
            elif kind in ('TEXT', 'MTEXT'):
                position = entity.dxf.insert if kind == 'TEXT' else entity.dxf.insert
                text_points.append((float(position[0]), float(position[1])))
            elif kind == 'INSERT':
                block = doc.blocks.get(entity.dxf.name)
                if block is None:
                    continue
                xs = []
                ys = []
                for virtual in entity.virtual_entities():
                    if virtual.dxftype() == 'LINE':
                        xs.extend([virtual.dxf.start[0], virtual.dxf.end[0]])
                        ys.extend([virtual.dxf.start[1], virtual.dxf.end[1]])
                    elif virtual.dxftype() == 'CIRCLE':
                        center = virtual.dxf.center
                        radius = float(virtual.dxf.radius)
                        xs.extend([center[0] - radius, center[0] + radius])
                        ys.extend([center[1] - radius, center[1] + radius])
                if xs and ys:
                    items.append({'kind': 'INSERT', 'box': [min(xs), min(ys), max(xs), max(ys)]})
        except Exception:
            continue
    return items, text_points, unit_to_mm


def convert_dwg(dwg_path):
    """
    DWG 尽力转 DXF：优先 ODA File Converter（headless），其次 LibreDWG dwg2dxf
    """
    temp_dir = tempfile.mkdtemp(prefix='fabbox-view-detect-')
    out_path = os.path.join(temp_dir, os.path.splitext(os.path.basename(dwg_path))[0] + '.dxf')
    oda = os.environ.get('FABBOX_ODA_CONVERTER', '').strip() or shutil.which('ODAFileConverter')
    dwg2dxf = shutil.which('dwg2dxf')
    errors = []
    if oda:
        # ODA CLI：输入目录 输出目录 输出格式 输出版本 递归 审计 过滤
        out_dir = temp_dir
        command = [oda, os.path.dirname(os.path.abspath(dwg_path)), out_dir, 'DXF', 'R2010', '0', '1', os.path.basename(dwg_path)]
        run = subprocess.run(command, capture_output=True, text=True, timeout=180)
        candidate = os.path.join(out_dir, os.path.splitext(os.path.basename(dwg_path))[0] + '.dxf')
        if run.returncode == 0 and os.path.isfile(candidate):
            return candidate, 'oda', temp_dir
        errors.append('ODA 转换失败：' + (run.stderr or '')[-300:])
    if dwg2dxf:
        run = subprocess.run([dwg2dxf, '-y', '-o', out_path, dwg_path], capture_output=True, text=True, timeout=180)
        if run.returncode == 0 and os.path.isfile(out_path):
            return out_path, 'dwg2dxf', temp_dir
        errors.append('dwg2dxf 转换失败：' + (run.stderr or '')[-300:])
    shutil.rmtree(temp_dir, ignore_errors=True)
    raise RuntimeError('没有可用的 DWG→DXF 转换器（装 ODA File Converter 或 LibreDWG）；' + ('；'.join(errors) or ''))


def detect_dxf(path):
    items, text_points, unit_to_mm = collect_dxf_items(path)
    return analyze_items(items, text_points, unit_to_mm, 'dxf')


def detect_dwg(path):
    dxf_path, converter, temp_dir = convert_dwg(path)
    try:
        payload = detect_dxf(dxf_path)
        payload['sourceKind'] = 'dwg'
        payload['dwgConverter'] = converter
        payload['note'] = 'DWG 经 ' + converter + ' 转 DXF 后检测；minimal DXF 会丢失块/属性/标题栏文字。'
        return payload
    finally:
        shutil.rmtree(temp_dir, ignore_errors=True)


# PDF
def detect_pdf(path):
    import fitz
    doc = fitz.open(path)
    try:
        page = doc[0]
        items = []
        text_points = []
        for drawing in page.get_drawings():
            rect = drawing.get('rect')
            if rect is None or rect.is_empty:
                continue
            box = [float(rect.x0), float(rect.y0), float(rect.x1), float(rect.y1)]
            kinds = {item[0] for item in drawing.get('items') or []}
            circle = 'c' in kinds and abs((box[2] - box[0]) - (box[3] - box[1])) <= max(1.0, (box[2] - box[0]) * 0.15)
            items.append({'kind': 'LINE' if 'l' in kinds else 'path', 'box': box, 'circle': circle})
        for word in page.get_text('words'):
            text_points.append(((float(word[0]) + float(word[2])) / 2.0, (float(word[1]) + float(word[3])) / 2.0))
        payload = analyze_items(items, text_points, MM_PER_PT, 'pdf')
        payload['unit'] = 'mm（1 pt = 25.4/72 mm）'
        return payload
    finally:
        doc.close()


def main(argv=None):
    argv = list(sys.argv[1:] if argv is None else argv)
    if not argv:
        fail('usage: view_detect.py <json-request>')
        return 2
    try:
        request = json.loads(argv[0])
    except json.JSONDecodeError as error:
        fail('请求 JSON 解析失败：' + str(error))
        return 2
    path = str(request.get('path') or '').strip()
    if not path or not os.path.isfile(path):
        fail('输入文件不存在：' + path)
        return 1
    ext = os.path.splitext(path)[1].lower()
    try:
        if ext == '.dxf':
            payload = detect_dxf(path)
        elif ext == '.dwg':
            payload = detect_dwg(path)
        elif ext == '.pdf':
            payload = detect_pdf(path)
        else:
            fail('拆图检测只支持 DXF/DWG/PDF；' + ext + ' 输入按原有单轮廓路径处理',
                 supported=False, sourceKind=ext.lstrip('.'))
            return 0
        payload['file'] = os.path.basename(path)
        emit(payload)
        return 0
    except Exception as exc:  # noqa: BLE001 - 检测失败交给 host 降级，不阻断转换
        fail('拆图检测失败：' + str(exc), trace=traceback.format_exc(limit=3))
        return 0


if __name__ == '__main__':
    sys.exit(main())
