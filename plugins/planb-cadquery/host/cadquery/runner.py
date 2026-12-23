import json
import os
import sys
import tempfile

request = json.load(open(sys.argv[1], 'r', encoding='utf-8'))
outdir = request['outDir']
name = request['name']
formats = request['formats']

import cadquery as cq
from cadquery import exporters


FORMAT_LABELS = {'step': '三维模型', 'stl': '三维网格', 'dxf': '二维图纸', 'svg': '二维轮廓图', 'png': '预览图'}


namespace = {'cq': cq, 'cadquery': cq, 'exporters': exporters, '__name__': 'planb_cadquery_model'}
try:
    exec(compile(request['script'], '<agent-cadquery-model>', 'exec'), namespace)
except Exception:
    print('PLANB_CADQUERY_RESULT ' + json.dumps({
        'ok': False,
        'error': '模型构建未通过：请核对尺寸、孔位与特征关系后重试。',
        'files': [],
        'errors': [],
        'meta': {},
    }, ensure_ascii=False))
    sys.exit(0)

result = namespace.get('result')
if result is None:
    print('PLANB_CADQUERY_RESULT ' + json.dumps({
        'ok': False,
        'error': '建模没有生成最终模型，请确认建模步骤完整后重试。',
        'files': [],
        'errors': [],
        'meta': {},
    }, ensure_ascii=False))
    sys.exit(0)


sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'drawing')))
from solid_check import bounds, check_step, shape_of, solid_facts


checks = {'kind': 'assembly' if isinstance(result, cq.Assembly) else
          'workplane' if isinstance(result, cq.Workplane) else 'shape',
          'valid': False, 'volume': None, 'solids': 0}
meta = {'checks': checks, 'unit': 'mm'}
needs_solid = any(str(fmt).lower() not in ('dxf', 'svg') for fmt in formats)
try:
    shape = shape_of(result)
    if not shape.isValid() and not isinstance(result, cq.Assembly):
        shape = shape.fix()
        checks['fixed'] = True
    if not shape.isValid():
        raise ValueError('生成的几何体未通过有效性检查，请检查布尔运算与退化面后重试')
    box = bounds(shape)
    meta['bbox'] = {axis: round(box[i + 3] - box[i], 6) for i, axis in enumerate('xyz')}
    if needs_solid or shape.Solids():
        facts = solid_facts(shape)
        checks['solids'] = facts['solids']
        checks['volume'] = meta['volume'] = round(facts['volume'], 6)
    checks['valid'] = True
except Exception as error:
    print('PLANB_CADQUERY_RESULT ' + json.dumps({
        'ok': False, 'error': '模型未能通过几何检查，请核对尺寸、孔位与特征关系后重试。', 'files': [], 'errors': [], 'meta': meta,
    }, ensure_ascii=False))
    sys.exit(0)


def project_top(value):
    from OCP.HLRAlgo import HLRAlgo_Projector
    from OCP.HLRBRep import HLRBRep_Algo, HLRBRep_HLRToShape
    from OCP.gp import gp_Ax2, gp_Dir, gp_Pnt

    algo = HLRBRep_Algo()
    algo.Add(value.wrapped)
    algo.Projector(HLRAlgo_Projector(gp_Ax2(gp_Pnt(0, 0, 0), gp_Dir(0, 0, 1), gp_Dir(1, 0, 0))))
    algo.Update()
    algo.Hide()
    hlr = HLRBRep_HLRToShape(algo)
    pieces = [cq.Shape.cast(part) for part in (hlr.VCompound(), hlr.OutLineVCompound())
              if part is not None and not part.IsNull()]
    if not pieces:
        raise ValueError('俯视投影没有可见边')
    edges = [edge for piece in pieces for edge in piece.Edges()]
    if not edges:
        raise ValueError('俯视投影没有可导出的边')
    return cq.Workplane('XY').newObject(cq.Wire.combine(edges, tol=1e-6))


def export_result(value, extension, target):
    if extension in ('step', 'stp'):
        if isinstance(value, cq.Assembly):
            value.save(target)
        else:
            exporters.export(shape, target, 'STEP')
        checks['stepReadback'] = check_step(target, facts)
    elif extension == 'stl':
        # 使用绝对弦高，避免零件跨度放大后圆柱面的网格过粗。
        if not shape.exportStl(target, tolerance=0.02, angularTolerance=0.08, relative=False):
            raise RuntimeError('STL 网格导出失败')
    elif extension == 'dxf':
        import ezdxf
        model = project_top(shape) if checks['solids'] else (
            value if isinstance(value, cq.Workplane) and not checks.get('fixed') else shape)
        exporters.exportDXF(model, target, doc_units=4)
        doc = ezdxf.readfile(target)
        if doc.units != 4 or not len(doc.modelspace()) or doc.audit().has_errors:
            raise ValueError('DXF 回读异常，单位代码 %d，图元 %d' % (doc.units, len(doc.modelspace())))
        checks['dxf'] = {'entities': len(doc.modelspace()), 'scale': '1:1',
                         'view': 'top' if checks['solids'] else 'sketch'}
    elif extension == 'svg':
        exporters.export(shape, target, 'SVG', opt={'showAxes': False, 'showHidden': False,
                                                   'projectionDir': (0, 0, 1)})
    else:
        raise ValueError('不支持的输出格式 ' + extension)


from solid_preview import render_solid


files = []
errors = []
for fmt in formats:
    extension = str(fmt).lower().strip('.')
    target = os.path.join(outdir, name + '.' + extension)
    try:
        with tempfile.TemporaryDirectory(dir=outdir) as temporary:
            candidate = os.path.join(temporary, os.path.basename(target))
            if extension == 'png':
                render_solid(shape, candidate)
            else:
                export_result(result, extension, candidate)
            if not os.path.isfile(candidate) or os.path.getsize(candidate) == 0:
                raise RuntimeError('导出结果为空')
            os.replace(candidate, target)
        files.append({'format': extension, 'path': target, 'bytes': os.path.getsize(target)})
    except Exception:
        errors.append(FORMAT_LABELS.get(extension, '文件') + '未能生成，请检查几何是否完整后重试')

bbox = meta.get('bbox') if isinstance(meta, dict) else None
is_flat = isinstance(bbox, dict) and abs(float(bbox.get('z', 1))) < 0.01
print('PLANB_CADQUERY_RESULT ' + json.dumps({
    'ok': bool(files) and (not needs_solid or any(f['format'] in ('step', 'stp', 'stl') for f in files)),
    'error': '；'.join(errors),
    'files': files,
    'errors': errors,
    'meta': meta,
    'kind': '2d' if is_flat else '3d',
}, ensure_ascii=False))
