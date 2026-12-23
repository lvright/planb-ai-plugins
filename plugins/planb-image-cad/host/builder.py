"""
image-to-CAD builder：执行模型编写的 CadQuery 零件脚本，导出单件 STEP/STL，
再合并成装配 STEP 并回传元数据
"""
import json
import math
import os
import sys
import tempfile

RESULT = 'IMAGE_CAD_BUILD_RESULT '


def emit(payload):
    print(RESULT + json.dumps(payload, ensure_ascii=False))


def checked_export(cq, shape, path):
    solids = shape.Solids()
    if not solids or not shape.isValid() or any(
            not math.isfinite(s.Volume()) or s.Volume() <= 1e-10 for s in solids):
        raise ValueError('零件含无效实体、开放曲面或零体积')
    with tempfile.TemporaryDirectory(dir=os.path.dirname(path)) as work:
        candidate = os.path.join(work, 'model.step')
        cq.exporters.export(shape, candidate, 'STEP')
        restored = cq.importers.importStep(candidate)
        items = restored.solids().vals()
        if len(items) != len(solids) or not all(item.isValid() for item in items):
            raise ValueError('三维模型回读后实体数量或有效性不一致')
        original_box = shape.BoundingBox()
        box = cq.Compound.makeCompound(items).BoundingBox()
        bounds = max(abs(getattr(original_box, axis) - getattr(box, axis))
                     for axis in ('xmin', 'xmax', 'ymin', 'ymax', 'zmin', 'zmax'))
        before = sorted(s.Volume() for s in solids)
        after = sorted(s.Volume() for s in items)
        delta = max(abs(a - b) / max(a, 1e-5) for a, b in zip(before, after))
        if bounds > 0.01 or delta > 1e-4 or not all(math.isfinite(v) and v > 0 for v in after):
            raise ValueError('三维模型回读后体积或坐标偏差超限')
        os.replace(candidate, path)
    return {'solids': len(items), 'valid': True, 'maxBoundsDeltaMm': bounds, 'maxVolumeDeltaRatio': delta,
            'volume': round(sum(after), 6),
            'bbox': {axis: round(getattr(box, axis + 'len'), 4) for axis in 'xyz'}}


def main():
    if len(sys.argv) < 2:
        emit({'ok': False, 'error': '缺少模型构建请求'})
        return
    request = json.load(open(sys.argv[1], 'r', encoding='utf-8'))
    out_dir = request['outDir']
    parts = request.get('parts') or []
    os.makedirs(out_dir, exist_ok=True)
    import cadquery as cq
    from cadquery import exporters

    built = []
    shapes = []
    warnings = []
    names = set()
    for index, part in enumerate(parts):
        name = str(part.get('name') or ('零件%d' % (index + 1))).strip() or ('零件%d' % (index + 1))
        script = str(part.get('script') or '')
        if (not script.strip() or os.path.basename(name) != name or name.casefold() in names
                or name.casefold() in ('assembly', '装配体') or name in ('.', '..')):
            warnings.append(name + ' 的脚本为空或零件名与其他输出冲突')
            continue
        names.add(name.casefold())
        namespace = {'cq': cq, 'cadquery': cq, 'exporters': exporters, '__name__': '__image_cad__'}
        try:
            exec(compile(script, '<image-cad:%s>' % name, 'exec'), namespace, namespace)
            result = namespace.get('result') or namespace.get('part')
            if result is None:
                warnings.append(name + '：建模没有给出最终模型，请确认建模步骤完整。')
                continue
            if hasattr(result, 'toCompound'):
                shape = result.toCompound()
            elif isinstance(result, cq.Workplane):
                values = result.vals()
                shape = values[0] if len(values) == 1 else cq.Compound.makeCompound(values)
            else:
                shape = result
            if shape is None:
                warnings.append(name + '：没有生成有效几何。')
                continue
            step = os.path.join(out_dir, name + '.step')
            stl = os.path.join(out_dir, name + '.stl')
            verification = checked_export(cq, shape, step)
            try:
                if not shape.exportStl(stl, tolerance=0.02, angularTolerance=0.08, relative=False):
                    raise ValueError('网格模型导出未成功')
            except Exception as error:
                stl = None
                warnings.append(name + '：网格模型未导出。')
            built.append({'name': name, 'step': step, 'stl': stl, 'checks': verification})
            shapes.append(shape)
        except Exception as error:
            warnings.append(name + '：' + str(error))
    assembly = None
    checks = {}
    if shapes and len(shapes) == len(parts):
        try:
            compound = cq.Compound.makeCompound(shapes)
            path = os.path.join(out_dir, '装配体.step')
            checks = checked_export(cq, compound, path)
            assembly = path
        except Exception as error:
            warnings.append('装配模型检查未通过。' + str(error))
    else:
        warnings.append('计划 %d 件，成功 %d 件，已停止不完整装配出图' % (len(parts), len(shapes)))
    emit({'ok': bool(assembly), 'parts': built, 'assembly': assembly, 'warnings': warnings, 'checks': checks})


if __name__ == '__main__':
    main()
