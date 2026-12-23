"""
按结构化 spec 校验生成的 image-CAD 工程
"""
import json
import os
import sys

RESULT = 'IMAGE_CAD_VERIFY_RESULT '


def emit(payload):
    print(RESULT + json.dumps(payload, ensure_ascii=False))


def load_shape(path):
    from OCP.STEPControl import STEPControl_Reader
    reader = STEPControl_Reader()
    status = reader.ReadFile(path)
    if status != 1:
        raise RuntimeError('三维模型读取未成功')
    reader.TransferRoots()
    return reader.OneShape()


def shape_checks(shape):
    from OCP.Bnd import Bnd_Box
    from OCP.BRepBndLib import BRepBndLib
    from OCP.BRepCheck import BRepCheck_Analyzer
    from OCP.BRepGProp import BRepGProp
    from OCP.GProp import GProp_GProps
    from OCP.TopAbs import TopAbs_SOLID
    from OCP.TopExp import TopExp_Explorer
    box = Bnd_Box()
    BRepBndLib.AddOptimal_s(shape, box, False, False)
    xmin, ymin, zmin, xmax, ymax, zmax = box.Get()
    props = GProp_GProps()
    BRepGProp.VolumeProperties_s(shape, props)
    explorer = TopExp_Explorer(shape, TopAbs_SOLID)
    solids = 0
    while explorer.More():
        solids += 1
        explorer.Next()
    return {
        'bbox': {'x': round(xmax - xmin, 3), 'y': round(ymax - ymin, 3), 'z': round(zmax - zmin, 3)},
        'volume': round(float(props.Mass()), 3),
        'solids': solids,
        'valid': bool(BRepCheck_Analyzer(shape).IsValid()),
    }


def compare_dimensions(spec, bbox):
    dims = spec.get('dimensions') if isinstance(spec, dict) else None
    if not isinstance(dims, dict):
        return [], ['缺少关键尺寸，无法做尺寸对比']
    key_map = {'x': ['x', 'length'], 'y': ['y', 'width'], 'z': ['z', 'height', 'thickness']}
    comparisons = []
    warnings = []
    for axis, keys in key_map.items():
        expected = None
        for key in keys:
            if key in dims and isinstance(dims[key], (int, float)):
                expected = float(dims[key])
                break
        if expected is None:
            warnings.append('缺少 %s 方向尺寸' % axis)
            continue
        actual = float(bbox.get(axis, 0.0))
        error = abs(actual - expected)
        tolerance = max(0.5, abs(expected) * 0.01)
        comparisons.append({'axis': axis, 'expected': expected, 'actual': actual,
                            'error': round(error, 3), 'tolerance': round(tolerance, 3),
                            'pass': error <= tolerance})
    return comparisons, warnings


def main():
    request = json.load(open(sys.argv[1], 'r', encoding='utf-8'))
    assembly = request['assembly']
    spec = request.get('spec') or {}
    drawing_dir = request.get('drawingDir')
    out_dir = request.get('outDir') or os.path.dirname(assembly)
    os.makedirs(out_dir, exist_ok=True)
    errors = []
    warnings = []
    checks = {}
    try:
        shape = load_shape(assembly)
        checks = shape_checks(shape)
        if not checks['valid']:
            errors.append('三维模型有效性检查未通过')
        if not checks['solids']:
            errors.append('装配中没有实体')
        if checks['volume'] <= 0:
            errors.append('体积为 0')
    except Exception as error:
        errors.append('三维模型读取或几何检查未完成。')
    comparisons, dim_warnings = compare_dimensions(spec, checks.get('bbox', {}))
    warnings.extend(dim_warnings)
    for item in comparisons:
        if not item['pass']:
            errors.append('%s 方向尺寸不符：期望 %s，实际 %s' % (item['axis'], item['expected'], item['actual']))
    drawing_files = []
    if isinstance(request.get('drawingFiles'), list):
        for file in request['drawingFiles']:
            if os.path.isfile(file) and os.path.getsize(file):
                drawing_files.append(file)
            else:
                errors.append('图纸缺失或为空：' + os.path.basename(file))
        if request.get('drawingStatus') != 'ready' or not drawing_files:
            errors.append('本次工程图未完整生成，请核对指定格式和页数')
    elif drawing_dir and os.path.isdir(drawing_dir):
        for name in sorted(os.listdir(drawing_dir)):
            file = os.path.join(drawing_dir, name)
            if (os.path.splitext(name)[1].lower() in ('.png', '.pdf', '.dxf', '.svg', '.dwg')
                    and os.path.isfile(file) and os.path.getsize(file)):
                drawing_files.append(file)
    if not drawing_files:
        warnings.append('没有找到二维图纸文件')
    part_specs = spec.get('part_specs') if isinstance(spec, dict) else None
    if isinstance(part_specs, list) and checks.get('solids') and len(part_specs) != checks['solids']:
        warnings.append('零件数量不一致：方案 %d 件，模型实体 %d 个' % (len(part_specs), checks['solids']))
    report = {
        'ok': not errors,
        'passed': not errors,
        'checks': checks,
        'dimensions': comparisons,
        'drawingStatus': request.get('drawingStatus') or 'unverified',
        'drawingFiles': drawing_files,
        'errors': errors,
        'warnings': warnings,
        'note': '尺寸对比基于方案尺寸与装配外形；隐藏特征和多视图一致性仍需人工审核。',
    }
    open(os.path.join(out_dir, 'verification.json'), 'w', encoding='utf-8').write(json.dumps(report, ensure_ascii=False, indent=2))
    bbox = checks.get('bbox') or {}
    lines = ['# 图片转 CAD 验收报告', '', '## 结果', '通过' if report['ok'] else '未通过', '',
             '## 几何检查',
             '- 几何有效性：' + ('有效' if checks.get('valid') else '无效'),
             '- 实体数量：%s' % checks.get('solids', 0),
             '- 体积：%s mm³' % checks.get('volume', '-'),
             '- 外形尺寸：%s × %s × %s mm' % (bbox.get('x', '-'), bbox.get('y', '-'), bbox.get('z', '-')), '',
             '## 尺寸对比']
    axis_labels = {'x': '长', 'y': '宽', 'z': '高'}
    for item in comparisons:
        lines.append('- %s方向：期望 %s mm，实际 %s mm，误差 %s mm，%s' % (
            axis_labels.get(item['axis'], item['axis']), item['expected'], item['actual'], item['error'],
            '通过' if item['pass'] else '未通过'))
    lines.extend(['', '## 问题', *(['- ' + item for item in errors] or ['- 无']), '', '## 提醒', *(['- ' + item for item in warnings] or ['- 无'])])
    open(os.path.join(out_dir, '验收报告.md'), 'w', encoding='utf-8').write('\n'.join(lines))
    emit(report)


if __name__ == '__main__':
    main()
