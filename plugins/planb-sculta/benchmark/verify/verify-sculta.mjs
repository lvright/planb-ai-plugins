#!/usr/bin/env node
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'
import { apply } from '../../host/index.js'

const plugin = fileURLToPath(new URL('../../', import.meta.url))
const root = path.resolve(plugin, '../../..')
const build = path.join(root, 'build/verify-sculta')
const plate = 'plate = box(60,40,10) | cut(cyl(10,20))'
const assembly = 'base = box(60,40,10)\ncap = box(10,10,6) | move(0,0,8)'
const near = (a, b) => Math.abs(Number(a) - Number(b)) < 0.0001
let passed = 0

function check(label, ok, detail = '') {
  assert.ok(ok, label + (detail ? '，' + detail : ''))
  passed++
  console.log('  ✓ ' + label)
}

function verifyClient() {
  let command
  let entry
  const window = { __ModuleLoader__: { load(value) { entry = value } } }
  vm.runInNewContext(fs.readFileSync(path.join(plugin, 'client/index.js'), 'utf8'), { window })
  const dispose = entry.factory().apply({
    commands: { register(value) { command = value; return () => { command = undefined } } },
  })
  let template = ''
  command.run({ insertText(value) { template = value }, toast() {} })
  check('客户端注册 /sculta 并插入结构建模指令', entry.id === 'planb-sculta' && command.id === 'sculta' && /sculta/i.test(template))
  dispose()
  check('卸载时移除指令', !command)
}

async function main() {
  verifyClient()
  fs.mkdirSync(build, { recursive: true })
  const run = fs.mkdtempSync(path.join(build, 'run-'))
  const workspace = path.join(run, 'ws')
  fs.mkdirSync(workspace)
  const tools = new Map()
  const binary = process.env.PLANB_SCULTA_BIN || ''
  if (!binary || !fs.existsSync(binary)) {
    console.error('SKIP：未找到 Sculta/ Forma 可执行文件，请设置 PLANB_SCULTA_BIN。')
    process.exitCode = 2
    return
  }
  const ctx = {
    workspacePath: workspace,
    config: { scultaPath: binary, timeoutSec: 60, unit: 'mm' },
    logger: { info() {}, warn() {}, error() {} },
    tools: { register(tool) { tools.set(tool.name, tool); return () => tools.delete(tool.name) } },
  }
  const dispose = apply(ctx)
  const call = (name, args, context = ctx) => tools.get('sculta_' + name).execute(args, context)
  const rel = file => path.relative(workspace, path.resolve(workspace, file))
  const reject = async (label, promise) => {
    const result = await promise
    check(label, result.ok === false && Boolean(result.error) && !result.deliverables?.length)
  }
  async function model(label, args, expected) {
    const result = await call('model', args)
    check(label, result.ok && result.deliverables?.length === expected.length, result.error)
    const files = {}
    for (const item of result.deliverables) {
      const ext = path.extname(item.path).slice(1)
      assert.equal(path.basename(item.path), item.name)
      assert.match(item.name, /[\p{Script=Han}]/u)
      assert.ok(fs.realpathSync(item.path).startsWith(fs.realpathSync(workspace) + path.sep))
      assert.ok(fs.statSync(item.path).size > 100)
      files[ext] = item.path
    }
    assert.deepEqual(Object.keys(files).sort(), [...expected].sort())
    assert.equal(result.payload.unit, args.unit ?? 'mm')
    assert.equal(result.payload.produced.length, expected.length)
    assert.equal(path.extname(result.payload.scriptPath), '.sculta')
    return { ...files, script: result.payload.scriptPath }
  }
  try {
    check('注册四个宿主工具', tools.size === 4 && ['model', 'spec', 'lint', 'inspect'].every(name => tools.has('sculta_' + name)))
    const spec = await call('spec', {})
    check('建模语法参考可用', spec.ok && /(sculta|forma)-pipe/i.test(spec.output), spec.error)
    const curves = await call('spec', { topic: 'curves' })
    check('曲线专题包含样条曲线', curves.ok && /nurbs/i.test(curves.output), curves.error)

    const first = await model('默认按毫米生成开孔板、三维预览和图片', { name: '开孔板', script: plate }, ['step', 'glb', 'png'])
    const step = fs.readFileSync(first.step, 'utf8')
    check('STEP 含 6 个平面与 1 个圆柱面', step.startsWith('ISO-10303-21;')
      && step.includes('MANIFOLD_SOLID_BREP(') && step.includes('SI_UNIT(.MILLI.,.METRE.)')
      && step.match(/=PLANE\(/g)?.length === 6 && step.match(/=CYLINDRICAL_SURFACE\(/g)?.length === 1)
    check('识别 GLB、PNG 文件头', fs.readFileSync(first.glb).toString('ascii', 0, 4) === 'glTF'
      && fs.readFileSync(first.png).toString('hex', 0, 8) === '89504e470d0a1a0a')
    console.log('    预览图 ' + first.png)

    const formats = ['stl', 'obj', '3mf', 'svg']
    const extra = await model('可选导出 STL、OBJ、3MF 和 SVG', { name: '多格式开孔板', script: plate, formats }, formats)
    check('识别 3MF 压缩包与 SVG 视图', fs.readFileSync(extra['3mf']).toString('hex', 0, 4) === '504b0304'
      && /<svg\b/.test(fs.readFileSync(extra.svg, 'utf8')))
    const repeat = await model('再次导出 STL', { name: '复测开孔板', script: plate, formats: ['stl'] }, ['stl'])
    check('同一脚本两次导出的 STL 字节一致', fs.readFileSync(extra.stl).equals(fs.readFileSync(repeat.stl)))
    for (const file of [first.glb, extra.stl, extra.obj]) {
      const inspected = await call('inspect', { file: rel(file), unit: 'mm' })
      const { features, invariants } = inspected.payload || {}
      check(path.extname(file) + ' 还原尺寸、通孔与壁厚', inspected.ok && /[\u4e00-\u9fff]/.test(inspected.output)
        && invariants.watertight && invariants.genus === 1 && inspected.payload.unit === 'mm'
        && [60, 40, 10].every((size, index) => near(size, features.size[index]))
        && features.planes.length === 6 && features.cylinders.some(c => c.kind === 'bore' && near(c.diameter, 20))
        && near(features.wall_thickness.min, 10), inspected.error)
    }
    const scene = await model('生成两件装配', { name: '装配', script: assembly, scene: true, formats: ['glb'] }, ['glb'])
    const inspectedScene = await call('inspect', { file: rel(scene.glb), unit: 'mm' })
    check('场景导出保留两个零件', inspectedScene.ok && inspectedScene.payload.invariants.components === 2
      && near(inspectedScene.payload.features.size[2], 16), inspectedScene.error)
    const contact = await call('lint', { file: rel(scene.script) })
    check('识别贴合接触', contact.ok && contact.payload.clean
      && contact.payload.contacts.some(item => item.kind === 'FlushContact'), contact.error)
    fs.writeFileSync(path.join(workspace, '干涉.sculta'), 'base = box(60,40,10)\ncap = box(10,10,6) | move(0,0,6)\n')
    const interference = await call('lint', { file: '干涉.sculta' })
    check('识别实体干涉', interference.ok && !interference.payload.clean
      && interference.payload.contacts.some(item => item.kind === 'Intersecting')
      && interference.payload.findings.some(item => item.code === 'PART_INTERSECTION'), interference.error)

    await reject('拒绝空脚本', call('model', { script: ' ' }))
    await reject('语法错误不返回交付物', call('model', { name: '错误脚本', script: 'plate = box(', formats: ['stl'] }))
    await reject('拒绝混入未知格式', call('model', { script: plate, formats: ['stl', 'unknown'] }))
    await reject('拒绝将 STEP 当作网格检查', call('inspect', { file: rel(first.step) }))
    const outside = path.join(run, 'ws-external')
    fs.mkdirSync(outside)
    fs.copyFileSync(extra.stl, path.join(outside, '模型.stl'))
    fs.writeFileSync(path.join(outside, '模型.sculta'), plate)
    await reject('拒绝跨工作区读取脚本', call('lint', { file: '../ws-external/模型.sculta' }))
    await reject('拒绝跨工作区检查网格', call('inspect', { file: '../ws-external/模型.stl' }))
    const externalMesh = path.join(outside, '模型.stl').replaceAll('\\', '/')
    await reject('建模脚本不能加载外部网格', call('model', { script: 'part = load("' + externalMesh + '")', formats: ['stl'] }))
    const linkType = process.platform === 'win32' ? 'junction' : 'dir'
    fs.symlinkSync(outside, path.join(workspace, 'link'), linkType)
    await reject('拒绝符号链接指向外部脚本', call('lint', { file: 'link/模型.sculta' }))
    await reject('拒绝符号链接指向外部网格', call('inspect', { file: 'link/模型.stl' }))
    const redirected = path.join(run, 'redirected')
    fs.mkdirSync(redirected)
    fs.symlinkSync(outside, path.join(redirected, 'sculta'), linkType)
    await reject('拒绝通过符号链接写到工作区外', call('model', { script: plate }, { ...ctx, workspacePath: redirected }))
    check('工作区外没有新增文件', fs.readdirSync(outside).length === 2)
  } finally {
    dispose()
    check('卸载时移除所有宿主工具', tools.size === 0)
  }
  console.log('Sculta 验收通过，共 ' + passed + ' 项')
}

main().catch(error => {
  console.error('Sculta 验收失败', error)
  process.exitCode = 1
})
