"""
图片（截图/扫描图纸）→ 3D 的最小确定性链路（planb-image-cad 插件）。

定位：单视图板件/线稿的「栅格 → 轮廓 + 孔 → 板厚拉伸」，以及可选的双视图厚度融合。
与 LLM 直接写 CadQuery 不同，几何来自像素轮廓检测，毫米尺寸只来自**显式校准**：

explicit  : mmPerPixel
dpi       : 扫描/截图 DPI → mmPerPixel = 25.4 / dpi
user      : knownMm + knownPx（用户量得的已知长度 / 对应像素长度）
ocr       : OCR 尺寸文字（knownMm 或 dimensionText）+ 对应线长 knownPx

没有校准或没有板厚 → 直接返回 needsReview / 明确错误，**不生成假的毫米几何**，
也不允许声称可制造。照片（无标注、无比例尺）只能走「说明无法保证尺寸」的路线。

协议：argv[1] 是 JSON 请求，stdout 最后一行 `IMAGE_CAD_TO_3D_RESULT {json}`
"""
import json
import math
import os
import sys
import traceback
from collections import Counter

MARKER = 'IMAGE_CAD_TO_3D_RESULT '
CALIBRATION_SOURCES = ('explicit', 'dpi', 'user', 'ocr')


def emit(payload):
    print(MARKER + json.dumps(payload, ensure_ascii=False))
    sys.stdout.flush()


def write_json(path, payload):
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    with open(path, 'w', encoding='utf-8') as handle:
        json.dump(payload, handle, ensure_ascii=False, indent=1)
        handle.write('\n')


# 轮廓检测
def detect_contours(image_path, threshold=None, side_view=False):
    import cv2

    image = cv2.imread(image_path, cv2.IMREAD_GRAYSCALE)
    if image is None:
        raise RuntimeError('图片无法读取（格式不支持或文件损坏）：' + image_path)
    return detect_plate(image, threshold, side_view)


def detect_plate(image, threshold=None, side_view=False):
    import cv2
    import numpy as np
    from plate_profiles import detect_openings, fit_opening

    if np.median(np.concatenate((image[0], image[-1], image[:, 0], image[:, -1]))) < 128:
        image = 255 - image
    if threshold is None:
        otsu, _ = cv2.threshold(image, 0, 255, cv2.THRESH_BINARY_INV + cv2.THRESH_OTSU)
        threshold = max(200, int(otsu))
    _, binary = cv2.threshold(image, int(threshold), 255, cv2.THRESH_BINARY_INV)
    binary = cv2.morphologyEx(binary, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8))
    contours, hierarchy = cv2.findContours(binary, cv2.RETR_TREE, cv2.CHAIN_APPROX_NONE)
    if not contours:
        return None
    outer = max(range(len(contours)), key=lambda i: cv2.contourArea(contours[i]))
    border = contours[outer]
    area = cv2.contourArea(border)
    if area < 30:
        return None
    features, review = detect_openings(contours, hierarchy, outer)
    x, y, width, height = cv2.boundingRect(border)
    if min(x, y) <= 0 or x + width >= image.shape[1] or y + height >= image.shape[0]:
        review.append('轮廓触及图像边缘，请确认未裁掉外形')
    outer_fit = fit_opening(border)
    # 薄板侧视的文字面积可接近板件本身，按校准方向的跨度与矩形证据区分。
    side_review = list(review)
    for i, entry in enumerate(hierarchy[0]):
        if i == outer or entry[3] >= 0 or cv2.contourArea(contours[i]) <= area * 0.12:
            continue
        if outer_fit and outer_fit['kind'] == 'rectangle':
            other = fit_opening(contours[i])
            if max(cv2.minAreaRect(contours[i])[1]) < outer_fit['width'] * 0.45 and (
                    not other or other['kind'] != 'rectangle'):
                if '检测到多个大轮廓，仅提取最大视图，需确认选区' not in review:
                    review.append('检测到多个大轮廓，仅提取最大视图，需确认选区')
                continue
        side_review.append('检测到多个大轮廓，仅提取最大视图，需确认选区')
        if side_review[-1] not in review:
            review.append(side_review[-1])
        break
    if outer_fit and outer_fit['kind'] == 'rectangle' and abs(outer_fit['angle'] % 90) < 0.01:
        outer_points = [(x, y), (x + width - 1, y), (x + width - 1, y + height - 1), (x, y + height - 1)]
    else:
        approx = cv2.approxPolyDP(border, 0.9, True)
        outer_points = [(float(point[0][0]), float(point[0][1])) for point in approx]
    if len(outer_points) < 3:
        return None
    if not outer_fit and area / (width * height) < 0.06:
        review.append('外框闭合面积过小，可能包含引线或断裂轮廓')
    return {
        'widthPx': int(image.shape[1]), 'heightPx': int(image.shape[0]), 'outerPx': outer_points,
        'outerFit': outer_fit, 'review': side_review if side_view else review, 'sideReview': side_review,
        'holes': [item for item in features if item['kind'] == 'circle'],
        'openings': [item for item in features if item['kind'] != 'circle'],
    }


# 校准
def resolve_calibration(request, detection, ocr_texts):
    """
    返回 (mm_per_px, source, confidence, notes)；不合法时返回 (None, ...)
    """
    calibration = request.get('calibration') if isinstance(request.get('calibration'), dict) else {}
    mode = str(calibration.get('mode') or '').strip().lower()
    notes = []
    if mode == 'explicit' or calibration.get('mmPerPixel'):
        try:
            value = float(calibration.get('mmPerPixel'))
        except (TypeError, ValueError):
            value = 0.0
        if math.isfinite(value) and value > 0:
            return value, 'explicit', 'high', notes
        return None, 'explicit', 'low', ['mmPerPixel 必须是正数']
    if mode == 'dpi' or calibration.get('dpi'):
        try:
            dpi = float(calibration.get('dpi'))
        except (TypeError, ValueError):
            dpi = 0.0
        if math.isfinite(dpi) and dpi > 0:
            return 25.4 / dpi, 'dpi', 'high', ['按 DPI ' + str(dpi) + ' 换算（1 in = 25.4 mm）']
        return None, 'dpi', 'low', ['dpi 必须是正数']
    if mode == 'user' or (not mode and not calibration.get('dimensionText') and
                          calibration.get('knownMm') and calibration.get('knownPx')):
        try:
            known_mm = float(calibration.get('knownMm'))
            known_px = float(calibration.get('knownPx'))
        except (TypeError, ValueError):
            return None, 'user', 'low', ['knownMm / knownPx 必须是正数']
        if math.isfinite(known_mm) and math.isfinite(known_px) and known_mm > 0 and known_px > 0:
            notes.append('用户已知长度 %.3f mm 对应 %.1f px' % (known_mm, known_px))
            return known_mm / known_px, 'user', 'high', notes
        return None, 'user', 'low', ['knownMm / knownPx 必须是正数']
    if mode == 'ocr' or calibration.get('dimensionText'):
        # OCR 校准：尺寸值来自 OCR 文字（或用户给出并从 OCR 中得到确认），线长来自像素轮廓/用户量取。
        known_mm = None
        try:
            known_mm = float(calibration.get('knownMm')) if calibration.get('knownMm') is not None else None
        except (TypeError, ValueError):
            known_mm = None
        dimension_text = str(calibration.get('dimensionText') or '').strip()
        if known_mm is None and dimension_text:
            import re
            match = re.fullmatch(r'[ØΦφRr]?\s*(\d+(?:\.\d+)?)', dimension_text)
            if match:
                known_mm = float(match.group(1))
        ocr_values = [item.get('value') for item in ocr_texts if isinstance(item, dict)]
        matched_ocr = known_mm is not None and any(abs(float(value) - known_mm) <= 0.01 for value in ocr_values if isinstance(value, (int, float)))
        if known_mm is None or not math.isfinite(known_mm) or known_mm <= 0:
            return None, 'ocr', 'low', ['OCR 校准需要 knownMm 或 dimensionText（尺寸值必须来自 OCR/用户确认，不能猜）']
        if not matched_ocr:
            notes.append('OCR 文字中未找到与 knownMm=%.2f 完全一致的值：校准需人工确认' % known_mm)
        try:
            known_px = float(calibration.get('knownPx')) if calibration.get('knownPx') is not None else 0.0
        except (TypeError, ValueError):
            known_px = 0.0
        if not math.isfinite(known_px) or known_px <= 0:
            return None, 'ocr', 'low', ['无法确定对应线长（knownPx）']
        confidence = 'medium' if matched_ocr else 'low'
        notes.append('OCR 尺寸 %.3f mm 对应指定线长 %.1f px' % (known_mm, known_px))
        return known_mm / known_px, 'ocr', confidence, notes
    return None, mode or 'none', 'low', ['未提供显式校准（mmPerPixel / dpi / knownMm+knownPx / OCR 尺寸）']


def resolve_thickness(request, mm_per_px, main):
    explicit = request.get('thickness')
    try:
        value = float(explicit) if explicit is not None else 0.0
    except (TypeError, ValueError):
        value = 0.0
    if math.isfinite(value) and value > 0:
        return value, 'explicit', 'high', []
    side = request.get('sideImage')
    if isinstance(side, str) and side.strip() != '' and os.path.isfile(side):
        side_mm_per_px = None
        try:
            if request.get('sideMmPerPixel') is not None:
                side_mm_per_px = float(request.get('sideMmPerPixel'))
        except (TypeError, ValueError):
            side_mm_per_px = None
        if side_mm_per_px is None or not math.isfinite(side_mm_per_px) or side_mm_per_px <= 0:
            return None, 'side', 'low', ['sideImage 需要同时给出 sideMmPerPixel（侧视图自己的校准）']
        detection = detect_contours(side, request.get('threshold'), side_view=True)
        if detection is None:
            return None, 'side', 'low', ['侧视图没有检测到闭合轮廓']
        side_fit = detection['outerFit']
        if not side_fit or side_fit['kind'] != 'rectangle' or detection['review']:
            return None, 'side', 'low', ['侧视图没有唯一完整的矩形基准，请显式提供板厚']
        short_px = side_fit['height']
        value = short_px * side_mm_per_px
        primary = main.get('outerFit')
        if primary and 'width' in primary:
            spans = [primary[axis] * mm_per_px for axis in ('width', 'height')]
        elif primary and primary['kind'] == 'circle':
            spans = [2 * primary['r'] * mm_per_px]
        else:
            spans = [(max(coords) - min(coords)) * mm_per_px for coords in zip(*main['outerPx'])]
        length = side_fit['width'] * side_mm_per_px
        # 两个视图的描边和量化各可带来约两个像素的不确定度。
        tolerance = 2 * (mm_per_px + side_mm_per_px)
        if min(abs(length - span) for span in spans) > tolerance or value >= min(spans):
            return None, 'side', 'low', ['侧视长边或板厚与主视外形不符，请核查两图比例和方向']
        return value, 'side-view', 'medium', ['板厚取自侧视图短边 %.1f px × %.4f mm/px' % (short_px, side_mm_per_px)]
    return None, 'none', 'low', ['未提供 thickness（板厚必须显式给出或由校准后的侧视图推断）']


# 重建
def profile_wire(item):
    import cadquery as cq
    profile = cq.Workplane('XY').center(item['cx'], item['cy'])
    if item['kind'] == 'circle':
        return profile.circle(item['r']).val()
    if item['kind'] == 'slot':
        return profile.slot2D(item['width'], item['height'], item['angle']).val()
    wire = profile.rect(item['width'], item['height']).val()
    if item['kind'] == 'rounded-rectangle':
        wire = wire.fillet2D(item['radius'], wire.Vertices())
    return wire.rotate(
        (item['cx'], item['cy'], 0), (item['cx'], item['cy'], 1), item['angle'])


def build_solid(outer_mm, border, holes, openings, thickness):
    import cadquery as cq
    exterior = profile_wire(border) if border else cq.Workplane('XY').polyline(outer_mm).close().val()
    interiors = [profile_wire(item) for item in holes + openings]
    face = cq.Face.makeFromWires(exterior, interiors)
    if not face.isValid() or len(face.innerWires()) != len(interiors):
        raise ValueError('开口相交、越界或外形不闭合，请检查单视图与比例')
    shape = cq.Solid.extrudeLinear(exterior, interiors, cq.Vector(0, 0, thickness))
    if not shape.isValid() or len(shape.Solids()) != 1 or not math.isclose(
            shape.Volume(), face.Area() * thickness, rel_tol=1e-7, abs_tol=1e-6):
        raise ValueError('板件拉伸校验失败，请检查轮廓、槽宽和厚度')
    return shape, [exterior, *interiors]


def write_profile(wires, target):
    import cadquery as cq
    import ezdxf
    cq.exporters.exportDXF(wires, target, doc_units=4)
    doc = ezdxf.readfile(target)
    if doc.units != 4 or len(doc.modelspace()) != sum(len(w.Edges()) for w in wires) or doc.audit().has_errors:
        raise ValueError('二维轮廓 DXF 回读不一致，请复核图元和单位')


def shape_stats(shape):
    from OCP.Bnd import Bnd_Box
    from OCP.BRepBndLib import BRepBndLib
    from OCP.BRepGProp import BRepGProp
    from OCP.GProp import GProp_GProps
    box = Bnd_Box()
    BRepBndLib.Add_s(shape, box, False)
    if box.IsVoid():
        return None, None
    xmin, ymin, zmin, xmax, ymax, zmax = box.Get()
    props = GProp_GProps()
    BRepGProp.VolumeProperties_s(shape, props)
    return (
        [round(float(xmax - xmin), 4), round(float(ymax - ymin), 4), round(float(zmax - zmin), 4)],
        round(float(props.Mass()), 3),
    )


def draw_overlay(image_path, wires, origin, mm_per_px, out_path):
    from PIL import Image, ImageDraw
    image = Image.open(image_path).convert('RGB')
    draw = ImageDraw.Draw(image)
    for index, wire in enumerate(wires):
        color = (220, 30, 30) if index == 0 else (30, 60, 220)
        for edge in wire.Edges():
            count = 2 if edge.geomType() == 'LINE' else min(2048, max(32, math.ceil(edge.Length() / mm_per_px)))
            points = edge.positions([i / (count - 1) for i in range(count)])
            draw.line([(origin[0] + p.x / mm_per_px, origin[1] - p.y / mm_per_px)
                       for p in points], fill=color, width=2)
    image.save(out_path)


def feature_mm(item, origin, scale):
    result = {
        'kind': item['kind'], 'cx': round((item['cx'] - origin[0]) * scale, 6),
        'cy': round((origin[1] - item['cy']) * scale, 6),
        'fitErrorMm': round(item['errorPx'] * scale, 6),
    }
    for key in ('r', 'width', 'height', 'radius'):
        if key in item:
            result[key] = round(item[key] * scale, 6)
    if 'angle' in item:
        result['angle'] = round(-item['angle'], 6)
    return result


def main(argv=None):
    argv = list(sys.argv[1:] if argv is None else argv)
    if not argv:
        emit({'ok': False, 'error': '缺少图片重建请求'})
        return 2
    try:
        request = json.loads(argv[0])
    except json.JSONDecodeError as error:
        emit({'ok': False, 'error': '图片重建请求无法读取'})
        return 2
    image = str(request.get('image') or '').strip()
    output_dir = str(request.get('outputDir') or '').strip()
    if not image or not os.path.isfile(image):
        emit({'ok': False, 'error': '图片不存在：' + image})
        return 1
    if not output_dir:
        emit({'ok': False, 'error': '缺少输出位置'})
        return 2
    name = str(request.get('name') or os.path.splitext(os.path.basename(image))[0]).strip() or '图片零件'
    result = {
        'schema': 'cad-recon/v1',
        'strategy': 'image_plate_extrude',
        'image': image,
        'calibration': {},
        'files': {},
        'geometry': {},
        'checks': [],
        'assumptions': [],
        'reviewReasons': [],
        'needsReview': True,
        'ok': False,
    }
    recon_path = os.path.join(output_dir, 'recon.json')
    try:
        os.makedirs(output_dir, exist_ok=True)
        detection = detect_contours(image, request.get('threshold'))
        if detection is None:
            result['error'] = '没有检测到闭合外轮廓：图片可能是照片/低对比度/线条断开'
            result['reviewReasons'].append('未检测到闭合轮廓')
            result['assumptions'].append('照片无标注/比例尺时无法保证尺寸，只能作为参考')
            write_json(recon_path, result)
            emit({'ok': False, 'error': result['error'], 'needsReview': True, 'reconPath': recon_path,
                  'hint': '优先使用矢量图纸重建；照片请说明无法保证尺寸，并让用户提供关键尺寸。'})
            return 0
        # OCR 文字用于「尺寸值确认」，不用于自动猜比例。
        ocr_texts = []
        ocr_available = False
        try:
            from ocr_utils import parse_dimension, run_ocr
            items, ocr_available = run_ocr(image)
            ocr_texts = [parsed for parsed in (parse_dimension(item) for item in items) if parsed is not None]
        except Exception:
            ocr_available = False
        mm_per_px, source, confidence, calibration_notes = resolve_calibration(request, detection, ocr_texts)
        result['calibration'] = {
            'source': source, 'confidence': confidence,
            'mmPerPixel': round(mm_per_px, 8) if mm_per_px else None,
            'ocrAvailable': ocr_available,
            'notes': calibration_notes,
        }
        if mm_per_px is None:
            result['error'] = '缺少毫米校准：请提供每像素毫米数、DPI、已知长度或图上标注尺寸。'
            result['reviewReasons'].append('无校准：不生成毫米几何（禁止伪造尺寸）')
            result['assumptions'].extend(calibration_notes)
            write_json(recon_path, result)
            emit({'ok': False, 'error': result['error'], 'needsReview': True, 'reconPath': recon_path,
                  'hint': '请用户提供 DPI、已知长度或图上标注尺寸；没有校准的图片只能作为参考模型，不能声称可制造。'})
            return 0
        thickness, thickness_source, thickness_confidence, thickness_notes = resolve_thickness(request, mm_per_px, detection)
        result['assumptions'].extend(calibration_notes)
        result['assumptions'].extend(thickness_notes)
        if thickness is None:
            result['error'] = '无法确定板厚：' + '，'.join(thickness_notes)
            result['reviewReasons'].append('板厚未确定（禁止猜测）')
            write_json(recon_path, result)
            emit({'ok': False, 'error': result['error'], 'needsReview': True, 'reconPath': recon_path,
                  'hint': '请补充侧视图，或直接提供板厚（毫米）。'})
            return 0
        xs = [point[0] for point in detection['outerPx']]
        ys = [point[1] for point in detection['outerPx']]
        x_min, y_min = min(xs), min(ys)
        height_px = max(ys) - y_min
        # 图像坐标 y 向下，模型坐标 y 向上：翻正后再换算 mm。
        outer_mm = [
            [round((point[0] - x_min) * mm_per_px, 4), round((height_px - (point[1] - y_min)) * mm_per_px, 4)]
            for point in detection['outerPx']
        ]
        origin = (x_min, max(ys))
        result['reviewReasons'].extend(detection['review'])
        holes_mm = [feature_mm(item, origin, mm_per_px) for item in detection['holes']]
        openings = [feature_mm(item, origin, mm_per_px) for item in detection['openings']]
        border = feature_mm(detection['outerFit'], origin, mm_per_px) if detection['outerFit'] else None
        if not border:
            result['reviewReasons'].append('外形按像素折线近似，请复核圆角、倒角和轮廓公差')
        fit_items = ([border] if border else []) + holes_mm + openings
        result['pixelEvidence'] = {
            'mmPerPixel': mm_per_px,
            'maxFitErrorMm': max((item['fitErrorMm'] for item in fit_items), default=None),
            'contourCount': len(fit_items), 'outlineApproximate': not bool(border),
        }
        shape, wires = build_solid(outer_mm, border, holes_mm, openings, thickness)
        bbox, volume = shape_stats(shape.wrapped)
        if bbox is None or volume <= 0:
            raise RuntimeError('实体无效（外形尺寸或体积为空）')
        step_path = os.path.join(output_dir, name + '.step')
        stl_path = os.path.join(output_dir, name + '.stl')
        overlay_path = os.path.join(output_dir, name + '-原图叠图.png')
        import cadquery as cq
        dxf_path = os.path.join(output_dir, name + '.dxf')
        cq.exporters.export(shape, step_path)
        restored = cq.importers.importStep(step_path)
        if len(restored.solids().vals()) != 1 or not restored.val().isValid() or not math.isclose(
                restored.val().Volume(), shape.Volume(), rel_tol=1e-5):
            raise ValueError('三维模型回读后实体数量、有效性或体积不一致')
        if not shape.exportStl(stl_path, tolerance=0.02, angularTolerance=0.08, relative=False):
            raise ValueError('网格模型导出未成功')
        write_profile(wires, dxf_path)
        draw_overlay(image, wires, origin, mm_per_px, overlay_path)
        features = {
            'image': image,
            'calibration': result['calibration'],
            'mmPerPixel': mm_per_px,
            'thicknessMm': thickness,
            'outerMm': outer_mm,
            'outerFeature': border,
            'pixelEvidence': result['pixelEvidence'],
            'reviewReasons': result['reviewReasons'],
            'originPx': list(origin),
            'openingsMm': openings,
            'holesMm': holes_mm,
            'bboxMm': bbox,
        }
        features_path = os.path.join(output_dir, 'features.json')
        write_json(features_path, features)
        result['files'] = {'step': step_path, 'stl': stl_path, 'dxf': dxf_path, 'png': overlay_path, 'features': features_path}
        drawing_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))),
                                   'planb-cadquery', 'host', 'drawing')
        if os.path.isfile(os.path.join(drawing_dir, 'solid_preview.py')):
            try:
                sys.path.insert(0, drawing_dir)
                from solid_preview import render_solid
                preview = os.path.join(output_dir, name + '-着色预览.png')
                render_solid(shape, preview)
                result['files']['preview'] = preview
            except Exception as error:
                result['assumptions'].append('着色预览失败，请打开 STEP 检查：' + str(error)[:120])
        result['geometry'] = {
            'bboxMm': bbox, 'volumeMm3': volume, 'holeCount': len(holes_mm),
            'holeDiameters': dict(Counter(str(round(2.0 * hole['r'], 3)) for hole in holes_mm)),
            'openingsMm': openings, 'originPx': list(origin),
        }
        result['checks'] = [
            {'name': 'contour_detected', 'ok': True, 'detail': '外轮廓 %d 点；孔候选 %d 个' % (len(outer_mm), len(holes_mm))},
            {'name': 'calibration', 'ok': confidence == 'high', 'detail': '来源 %s，置信度 %s' % (source, confidence)},
            {'name': 'thickness', 'ok': thickness_confidence in ('high', 'medium'), 'detail': '板厚 %.3f mm 来源 %s' % (thickness, thickness_source)},
        ]
        if confidence != 'high' or thickness_confidence != 'high':
            result['reviewReasons'].append('校准或板厚的置信度不是高：交付前必须人工核对比例与板厚')
        needs_review = bool(result['reviewReasons'])
        result['assumptions'].append('每像素 %.6g mm，单视图开口按贯通建模，需核对真实深度及公差' % mm_per_px)
        result['checks'].append({'name': 'step_dxf_readback', 'ok': True, 'detail': '单实体、体积与毫米轮廓回读通过'})
        result['needsReview'] = needs_review
        result['ok'] = True
        if needs_review:
            result['assumptions'].append('需人工确认：不能声称已通过自检，也不能直接作为可制造结论')
        write_json(recon_path, result)
        emit({
            'ok': True,
            'image': image,
            'calibration': result['calibration'],
            'thicknessMm': thickness,
            'thicknessSource': thickness_source,
            'bboxMm': bbox,
            'volumeMm3': volume,
            'holeCount': len(holes_mm),
            'holesMm': holes_mm,
            'openingsMm': openings,
            'needsReview': needs_review,
            'reviewReasons': result['reviewReasons'],
            'assumptions': result['assumptions'],
            'files': result['files'],
            'reconPath': recon_path,
            'featuresPath': features_path,
        })
        return 0
    except Exception as exc:  # noqa: BLE001 - CLI 必须结构化失败
        result['error'] = '图片重建失败：' + str(exc)
        result['trace'] = traceback.format_exc(limit=4)
        try:
            write_json(recon_path, result)
        except Exception:
            pass
        emit({
            'ok': False,
            'error': result['error'],
            'needsReview': True,
            'reconPath': recon_path,
            'hint': '请确认图片是清晰线稿，并检查建模与图像处理环境是否可用；照片请说明无法保证尺寸。',
        })
        return 1


if __name__ == '__main__':
    sys.exit(main())
