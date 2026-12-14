#!/usr/bin/env node
/**
 * PCB 工程插件验收：解析自造夹具、断言模型与渲染图元，并通过宿主入口跑一遍工具链。
 *
 * 运行：node plugins/planb/planb-pcb/benchmark/verify/verify-pcb.mjs
 * 退出码：0 通过；1 断言失败；2 环境/依赖缺失。
 */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { Readable } from 'node:stream'
import { fileURLToPath } from 'node:url'
import { scanWorkspace, loadProjectModel, resolveProjectTarget } from '../../host/model.js'
import { buildQuote, quoteInputsFromModel } from '../../host/quote.js'
import { apply } from '../../host/index.js'
import { buildSpiceNetlist, ngspiceInfo, runSimulation, parseSubckts, importModelFile } from '../../host/simulation.js'
import { buildDsn, parseSes } from '../../host/freerouting.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const pluginRoot = path.resolve(here, '..', '..')
const fixtureRoot = path.join(pluginRoot, 'benchmark', 'fixtures', 'demo-buck')

function fail(message) {
  console.error('FAIL ' + message)
  process.exitCode = 1
  throw new Error(message)
}

function pass(message) {
  console.log('  ✓ ' + message)
}

function makeWorkspace() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'planb-pcb-verify-'))
  const target = path.join(dir, 'boards', 'demo-buck')
  fs.mkdirSync(target, { recursive: true })
  for (const file of fs.readdirSync(fixtureRoot)) {
    fs.copyFileSync(path.join(fixtureRoot, file), path.join(target, file))
  }
  return dir
}

async function main() {
  if (!fs.existsSync(path.join(fixtureRoot, 'demo-buck.kicad_pcb'))) fail('缺少夹具：benchmark/fixtures/demo-buck')
  const workspace = makeWorkspace()
  console.log('PCB 工程插件验收（夹具：' + fixtureRoot + '）')

  // 1. 扫描
  const projects = scanWorkspace(workspace)
  assert.equal(projects.length, 1, '扫描应只找到一个工程')
  assert.equal(projects[0].name, 'demo-buck')
  assert.equal(projects[0].hasBoard, true)
  assert.equal(projects[0].hasSchematic, true)
  pass('工作区扫描：1 个工程，含 PCB 与原理图')

  // 2. 解析整机模型
  const target = resolveProjectTarget(workspace, path.join(workspace, 'boards', 'demo-buck', 'demo-buck.kicad_pro'))
  const model = loadProjectModel(target, { currency: 'CNY', qty: 10, minTraceWidthMm: 0.15, minDrillMm: 0.2, maxBoardMm: 600 })
  assert.equal(model.schema, 'planb-pcb/project@1')
  const board = model.board
  assert.ok(board, '应解析出 board')
  assert.ok(Math.abs(board.bbox.w - 80) < 0.5, '板框宽应约 80mm，实际 ' + board.bbox.w)
  assert.ok(Math.abs(board.bbox.h - 70) < 0.5, '板框高应约 70mm，实际 ' + board.bbox.h)
  assert.equal(board.copperLayerCount, 2, '铜层数应为 2')
  assert.equal(board.outlineClosed, true, '板框应闭合')
  assert.ok(board.thicknessMm > 1 && board.thicknessMm < 2, '板厚应在 1–2mm')
  assert.equal(model.pcb.footprints.length, 4, '器件应为 4 个，实际 ' + model.pcb.footprints.length)
  assert.equal(model.pcb.nets.length, 5, '网络应为 5 个，实际 ' + model.pcb.nets.length)
  assert.ok(model.pcb.items.length >= 30, 'PCB 图元应 >= 30，实际 ' + model.pcb.items.length)
  const layers = new Set(model.pcb.items.map((item) => item.layer))
  for (const layer of ['F.Cu', 'B.Cu', 'Edge.Cuts']) assert.ok(layers.has(layer), '图元应包含层 ' + layer)
  const pads = model.pcb.items.filter((item) => item.t === 'pad')
  assert.equal(pads.length, 12, '焊盘应为 12 个，实际 ' + pads.length)
  const vias = model.pcb.items.filter((item) => item.t === 'via')
  assert.equal(vias.length, 2, '过孔应为 2 个')
  pass('PCB 解析：板框 ' + board.bbox.w.toFixed(1) + '×' + board.bbox.h.toFixed(1) + 'mm，4 器件 / 5 网络 / 12 焊盘 / ' + model.pcb.items.length + ' 图元')

  // 3. 原理图与 BOM
  assert.ok(model.schematic.items.length >= 8, '原理图图元应 >= 8，实际 ' + model.schematic.items.length)
  const symbols = model.schematic.symbols.filter((symbol) => symbol.ref && !symbol.ref.startsWith('#'))
  assert.equal(symbols.length, 2, '原理图应识别 R1/C1 两个器件，实际 ' + symbols.length)
  assert.equal(model.bom.rows.length, 2, 'BOM 应为 2 行，实际 ' + model.bom.rows.length)
  assert.equal(model.bom.totals.components, 2, 'BOM 件数应为 2')
  const refs = model.bom.rows.flatMap((row) => row.refs).sort()
  assert.deepEqual(refs, ['C1', 'R1'], 'BOM 位号应为 C1/R1')
  pass('原理图与 BOM：' + model.schematic.items.length + ' 图元，2 行 BOM')

  // 4. 检查与报价
  assert.ok(model.checks && Array.isArray(model.checks.items), '应有 checks')
  assert.equal(model.checks.summary.error, 0, '夹具不应有 error 检查项：' + JSON.stringify(model.checks.items.filter((item) => item.level === 'error')))
  assert.ok(model.nets.length === 5, '网络表应为 5 个网络')
  assert.ok(model.nets.every((net) => Array.isArray(net.pins)), '每个网络都要带 pins')
  assert.ok(model.quote && model.quote.total > 0, '报价合计应大于 0')
  assert.ok(model.quote.unitPrice > 0 && model.quote.unitPrice < model.quote.total, '单片价应小于合计')
  assert.equal(model.quote.currency, 'CNY')
  const quote = buildQuote({ ...quoteInputsFromModel(model), qty: 100, leadTimeDays: 3 }, { currency: 'CNY' })
  assert.ok(quote.total > model.quote.total, '100 片总价应高于 10 片')
  assert.ok(!model.checks.items.some((item) => item.id === 'copper-outside-board'), '夹具不应有铜越出板框')
  pass('检查与报价：error 0 / warn ' + model.checks.summary.warn + '，报价 ' + model.quote.currency + ' ' + model.quote.total)

  // 4.1 布线 DSN/SES 单位：DSN 规则用 0.1 µm 单位，过孔铜环必须是真实 0.8 mm
  {
    const dsn = buildDsn(model)
    assert.match(dsn.text, /\(clearance 200\)/, 'DSN 应写 0.2 mm 间距')
    assert.match(dsn.text, /\(width 250\)/, 'DSN 应写 0.25 mm 线宽')
    assert.match(dsn.text, /shape \(circle F\.Cu 800\)/, 'DSN 过孔铜环直径应为 0.8 mm')
    const ses = parseSes('(session "t" (routes (network_out (net N1 (wire (path F.Cu 2500 1000000 -1000000 2000000 -2000000))))))')
    assert.ok(Math.abs(ses.wires[0].width - 0.25) < 1e-6, 'SES 线宽应换算为 0.25 mm，实际 ' + ses.wires[0].width)
    assert.ok(Math.abs(ses.wires[0].points[0].x - 100) < 1e-6, 'SES 坐标应换算为 100 mm，实际 ' + ses.wires[0].points[0].x)
    pass('布线单位：DSN 规则 0.25/0.2 mm、过孔 0.8 mm，SES 换算正确')
  }

  // 5. 宿主入口：工具链端到端
  const registered = []
  const routes = []
  const ctx = {
    tools: { register: (tool) => { registered.push(tool); return () => undefined } },
    webServer: { register: (route) => { routes.push(route); return () => undefined } },
    logger: { info: () => undefined, warn: () => undefined, error: () => undefined },
  }
  const dispose = apply(ctx, { currency: 'CNY', defaultQuantity: 10 })
  const names = registered.map((tool) => tool.definition.name).sort()
  assert.deepEqual(names, ['pcb_bom', 'pcb_bom_health', 'pcb_check', 'pcb_circuit_generate', 'pcb_eprj3_export', 'pcb_fab_export', 'pcb_netlist', 'pcb_part_export', 'pcb_part_import', 'pcb_part_search', 'pcb_project_generate', 'pcb_project_inspect', 'pcb_project_scan', 'pcb_quote', 'pcb_route', 'pcb_sim_model_import', 'pcb_simulate'])
  assert.equal(routes.length, 9, '应注册 9 条页面接口（含 ping.js 回环前缀脚本、仿真与模型库）')
  pass('宿主注册：17 个工具 + 9 条 /pcb/api 路由')
  // 仿真接口处理器必须可执行：防止 import 遗漏导致访问时 ReferenceError。
  {
    const simulateRoute = routes.find((route) => route.path === '/pcb/api/simulate')
    assert.ok(simulateRoute, '应注册 /pcb/api/simulate')
    const req = new Readable({ read() {} })
    req.url = '/pcb/api/simulate'
    req.method = 'POST'
    req.push(JSON.stringify({ path: path.join(fixtureRoot, 'demo-buck') }))
    req.push(null)
    const res = { statusCode: 0, headers: {}, body: '', setHeader(name, value) { this.headers[name] = value }, end(chunk) { this.body += chunk || '' } }
    await simulateRoute.handler(req, res)
    const payload = JSON.parse(res.body || '{}')
    assert.ok(!/is not defined/.test(String(payload.error || '')), '仿真接口不应出现未定义引用：' + payload.error)
    pass('仿真接口：处理器可执行（错误返回为工程缺 circuit.json，而非 ReferenceError）')
  }

  // 客户端 bundle：只注册 pcb 预览 provider，不再注册左侧菜单/整页槽位。
  const bundle = fs.readFileSync(path.join(pluginRoot, 'client', 'index.js'), 'utf8')
  assert.ok(bundle.startsWith('window.__ModuleLoader__.load({'), '客户端 bundle 必须走 __ModuleLoader__')
  assert.ok(bundle.includes('pcb-workbench'), '客户端 bundle 应注册 pcb-workbench 预览 provider')
  assert.ok(/kinds:\s*\[\s*['"]pcb['"]\s*\]/.test(bundle), "预览 provider 的 kinds 应为 ['pcb']")
  assert.ok(!bundle.includes('sidebar.panellist'), '预览模式不应再注册左侧菜单')
  assert.ok(/kind:s*["']pulse["']/.test(bundle), '仿真默认激励源应为脉冲')
  assert.ok(bundle.includes('瞬态分析里直流源是恒定值'), '仿真页应提示直流源 + 瞬态的平直波形')
  pass('客户端 bundle：pcb 预览 provider 注册正确，仿真默认脉冲源与提示已打包')
  {
    const manifest = JSON.parse(fs.readFileSync(path.join(pluginRoot, 'plugin.json'), 'utf8'))
    assert.equal(manifest.permissions.shell, true, '权限清单应声明 shell（会调用 ngspice/布线器/内置构建器）')
    assert.equal(manifest.permissions.network, true, '权限清单应声明 network（立创元件接口）')
    pass('权限清单：shell / network 与实际能力一致')
  }

  const runCtx = { workspacePath: workspace, permission: 'workspace-write' }
  const byName = new Map(registered.map((tool) => [tool.definition.name, tool]))
  const runTool = async (name, args) => byName.get(name).run(args || {}, runCtx)
  {
    const guardStarted = Date.now()
    let guardError = ''
    try {
      await runTool('pcb_circuit_generate', {
        name: 'connector-guard',
        board: { width: 20, height: 20 },
        components: [{ name: 'J9', type: 'connector', standard: 'usb_c' }],
        connections: [{ from: 'J9.VBUS', to: 'J9.GND' }],
      })
    } catch (error) {
      guardError = String(error && error.message ? error.message : error)
    }
    assert.match(guardError, /没有声明引脚/, '连接器缺引脚应给出可行动报错')
    assert.ok(Date.now() - guardStarted < 2000, '连接器缺引脚应在 2 秒内失败，实际 ' + (Date.now() - guardStarted) + ' ms')
    pass('生成前置校验：连接器缺引脚毫秒级报错')
  }
  const scan = await runTool('pcb_project_scan')
  assert.ok(scan.ok !== false && String(scan.output).includes('demo-buck'), '扫描工具应列出工程')
  const inspect = await runTool('pcb_project_inspect')
  assert.ok(inspect.output.includes('板框'), '解析工具输出应含板框摘要')
  assert.ok(Array.isArray(inspect.deliverables) && inspect.deliverables.length === 2, '解析工具应交付 2 个文件')
  const projectJson = path.join(workspace, 'pcb', 'demo-buck', 'project.json')
  assert.ok(fs.existsSync(projectJson), '应写 project.json')
  const saved = JSON.parse(fs.readFileSync(projectJson, 'utf8'))
  assert.equal(saved.schema, 'planb-pcb/project@1')
  assert.ok(saved.pcb.items.length >= 30)
  const bom = await runTool('pcb_bom')
  assert.ok(bom.output.includes('BOM'))
  assert.ok(fs.existsSync(path.join(workspace, 'pcb', 'demo-buck', 'bom.csv')), '应写 bom.csv')
  const checks = await runTool('pcb_check')
  assert.ok(checks.output.includes('设计检查'))
  assert.ok(fs.existsSync(path.join(workspace, 'pcb', 'demo-buck', 'checks.json')), '应写 checks.json')
  const netlist = await runTool('pcb_netlist')
  assert.ok(netlist.output.includes('网络表'))
  const quoteResult = await runTool('pcb_quote', { quantity: 50, layers: 2, leadTimeDays: 7 })
  assert.ok(quoteResult.output.includes('报价'))
  assert.ok(fs.existsSync(path.join(workspace, 'pcb', 'demo-buck', 'quote.csv')), '应写 quote.csv')
  const deliverableCount = [inspect, bom, checks, netlist, quoteResult].reduce((sum, item) => sum + (item.deliverables || []).length, 0)
  assert.ok(deliverableCount >= 9, '工具应一共交付 >= 9 个文件，实际 ' + deliverableCount)
  if (typeof dispose === 'function') dispose()
  pass('工具链：扫描/解析/BOM/检查/网络表/报价全部通过，产物写入 pcb/demo-buck/')

  // 6. 生成工具：写到工作区 pcb/generated-demo/，并回读校验
  const generated = await runTool('pcb_project_generate', {
    name: 'generated-demo',
    title: 'Generated Demo',
    width: 90,
    height: 60,
    layers: 4,
    blocks: [
      { name: 'POWER', x: 5, y: 5, w: 40, h: 50 },
      { name: 'CONTROL', x: 48, y: 5, w: 37, h: 50 },
    ],
    mountingHoles: [{ ref: 'H1', x: 4, y: 4, drill: 3.2 }, { ref: 'H2', x: 86, y: 56, drill: 3.2 }],
  })
  const generatedDir = path.join(workspace, 'pcb', 'generated-demo')
  for (const file of ['generated-demo.kicad_pro', 'generated-demo.kicad_pcb', 'generated-demo.kicad_sch', 'README.md']) {
    assert.ok(fs.existsSync(path.join(generatedDir, file)), '生成工具应写出 ' + file)
  }
  assert.ok(String(generated.output).includes('kicad_pcb'), '生成输出应提示 PCB 文件')
  const generatedModel = loadProjectModel(resolveProjectTarget(generatedDir, path.join(generatedDir, 'generated-demo.kicad_pro')), {})
  assert.ok(Math.abs(generatedModel.board.bbox.w - 90) < 0.5 && Math.abs(generatedModel.board.bbox.h - 60) < 0.5, '生成板框应为 90×60')
  assert.equal(generatedModel.board.copperLayerCount, 4, '生成工程应为 4 层铜')
  assert.ok(generatedModel.pcb.footprints.length >= 8, '生成工程应含占位器件与安装孔，实际 ' + generatedModel.pcb.footprints.length)
  assert.ok(generatedModel.bom.rows.length >= 2, '生成工程 BOM 应有行')
  assert.ok(generatedModel.checks.items.length > 0, '生成工程应产出检查项')
  pass('生成工具：三件套 + README 写入并回读通过（' + generatedModel.pcb.footprints.length + ' footprint / ' + generatedModel.bom.rows.length + ' BOM 行）')

  // 7. tscircuit AI 电路生成：真实连接 + 自动布线
  const circuit = await runTool('pcb_circuit_generate', {
    name: 'tscircuit-demo',
    title: 'tscircuit demo',
    exportStep: true,
    board: { width: 40, height: 30, layers: 2 },
    components: [
      { name: 'R1', type: 'resistor', value: '10k', footprint: '0402' },
      { name: 'C1', type: 'capacitor', value: '1uF', footprint: '0603' },
      { name: 'J1', type: 'pinheader', value: '2', footprint: 'pinrow2' },
    ],
    connections: [
      { from: 'J1.pin1', to: 'R1.pin1' },
      { from: 'R1.pin2', to: 'C1.pin1' },
      { from: 'C1.pin2', to: 'J1.pin2' },
    ],
  })
  assert.ok(String(circuit.output).includes('自动布线'), '输出应说明自动布线结果')
  const circuitDir = path.join(workspace, 'pcb', 'tscircuit-demo')
  for (const file of ['tscircuit-demo.kicad_pro', 'tscircuit-demo.kicad_pcb', 'tscircuit-demo.kicad_sch', 'circuit.json', 'README.md']) {
    assert.ok(fs.existsSync(path.join(circuitDir, file)), 'tscircuit 生成应写出 ' + file)
  }
  assert.ok(Number(circuit.durationMs) < 180000, 'tscircuit 生成应在 180 秒内完成，实际 ' + circuit.durationMs + ' ms')
  pass('生成耗时：' + Math.round(Number(circuit.durationMs) / 1000) + ' 秒（3 器件板，阈值 180 秒）')
  const circuitJson = JSON.parse(fs.readFileSync(path.join(circuitDir, 'circuit.json'), 'utf8'))
  const pcbTraces = circuitJson.filter((element) => element.type === 'pcb_trace').length
  assert.ok(pcbTraces > 0, 'circuit-json 应包含自动布线 pcb_trace')
  const circuitModel = loadProjectModel(resolveProjectTarget(circuitDir, path.join(circuitDir, 'tscircuit-demo.kicad_pro')), {})
  assert.ok(circuitModel.board.stats.segments > 0, '生成的 PCB 应有真实走线')
  assert.ok(circuitModel.board.stats.nets >= 2, '生成的 PCB 应有网络')
  const schWires = circuitModel.schematic.items.filter((item) => item.layer === 'sch-wire').length
  assert.ok(schWires > 0, '生成的原理图应有连接导线')
  const fabDir = path.join(circuitDir, 'fab')
  assert.ok(fs.existsSync(path.join(fabDir, 'gerber')), '制造包应有 gerber 目录')
  assert.ok(fs.readdirSync(path.join(fabDir, 'gerber')).length >= 4, 'Gerber/Excellon 文件数不足')
  assert.ok(fs.existsSync(path.join(fabDir, 'tscircuit-demo-bom.csv')), '制造包应有 BOM CSV')
  assert.ok(fs.existsSync(path.join(fabDir, 'tscircuit-demo-pnp.csv')), '制造包应有坐标 CSV')
  const stepPath = path.join(fabDir, 'tscircuit-demo-board.step')
  assert.ok(fs.existsSync(stepPath), '制造包应有板级 STEP')
  assert.ok(fs.readFileSync(stepPath, 'utf8').startsWith('ISO-10303-21;'), 'STEP 文件头应合法')
  const fabTool = await runTool('pcb_fab_export', { project: 'pcb/tscircuit-demo', step: true })
  assert.ok(String(fabTool.output).includes('Gerber'), '制造导出工具应返回 Gerber 摘要')
  const bomCsvHead = fs.readFileSync(path.join(fabDir, 'tscircuit-demo-bom.csv'), 'utf8').split('\n')[0]
  assert.ok(/Designator/i.test(bomCsvHead), 'BOM CSV 表头应为 Designator')
  pass('制造导出：Gerber ' + fs.readdirSync(path.join(fabDir, 'gerber')).length + ' 个 / BOM 行 / PnP / 板级 STEP 均生成')
  pass('tscircuit 生成：pcb_trace ' + pcbTraces + ' 条 / 走线 ' + circuitModel.board.stats.segments + ' 段 / 原理图导线 ' + schWires + ' 段')

  // 8. eprj3：circuit.json → 立创EDA 专业版工程，回读与格式校验
  const eprj3Export = await runTool('pcb_eprj3_export', { project: 'pcb/tscircuit-demo' })
  assert.ok(String(eprj3Export.output).includes('eprj3 工程已生成'), 'eprj3 导出应给出摘要')
  const eprj3Dir = path.join(workspace, 'pcb', 'eprj3', 'tscircuit-demo')
  const eprj3Index = path.join(eprj3Dir, 'tscircuit-demo.eprj3')
  assert.ok(fs.existsSync(eprj3Index), '应写 .eprj3 索引文件')
  assert.ok(fs.existsSync(path.join(eprj3Dir, 'pcb', 'PCB1.epcb2')), '应写 PCB 源文件')
  assert.ok(fs.existsSync(path.join(eprj3Dir, 'sch', 'Schematic1', 'P1.esch2')), '应写原理图源文件')
  const eprj3Report = fs.readFileSync(path.join(eprj3Dir, 'tscircuit-demo-eprj3.md'), 'utf8')
  assert.match(eprj3Report, /"errors": \[\]/, '官方格式校验应为 0 error')
  const eprj3Target = resolveProjectTarget(workspace, eprj3Index)
  assert.equal(eprj3Target.kind, 'eprj3', '.eprj3 应解析为 eprj3 工程')
  const eprj3Model = loadProjectModel(eprj3Target, { currency: 'CNY' })
  assert.ok(Math.abs(eprj3Model.board.bbox.w - 40) < 0.5 && Math.abs(eprj3Model.board.bbox.h - 30) < 0.5, 'eprj3 板框应为 40×30mm，实际 ' + eprj3Model.board.bbox.w + '×' + eprj3Model.board.bbox.h)
  assert.equal(eprj3Model.board.copperLayerCount, 2, 'eprj3 应为 2 层铜')
  assert.equal(eprj3Model.pcb.footprints.length, 3, 'eprj3 应有 3 个器件，实际 ' + eprj3Model.pcb.footprints.length)
  assert.ok(eprj3Model.board.stats.segments > 0, 'eprj3 应带 tscircuit 走线')
  assert.ok(eprj3Model.pcb.nets.length >= 2, 'eprj3 应有网络')
  assert.equal(eprj3Model.bom.totals.components, 3, 'eprj3 BOM 件数应为 3')
  const eprj3Symbols = eprj3Model.schematic.symbols.filter((symbol) => symbol.ref)
  assert.equal(eprj3Symbols.length, 3, 'eprj3 原理图应识别 3 个位号')
  const eprj3Values = new Map(eprj3Symbols.map((symbol) => [symbol.ref, symbol.value]))
  assert.equal(eprj3Values.get('R1'), '10kΩ', 'R1 值应写回原理图，实际 ' + eprj3Values.get('R1'))
  assert.equal(eprj3Values.get('C1'), '1uF', 'C1 值应写回原理图，实际 ' + eprj3Values.get('C1'))
  assert.ok(eprj3Values.has('J1'), '原理图应识别连接器 J1')
  assert.equal(eprj3Model.checks.summary.error, 0, 'eprj3 检查不应有 error：' + JSON.stringify(eprj3Model.checks.items.filter((item) => item.level === 'error')))
  const scanWithEprj3 = await runTool('pcb_project_scan')
  assert.ok(String(scanWithEprj3.output).includes('eprj3'), '扫描应列出 eprj3 工程')
  {
    // 预览走 /pcb/api/project：路径是 .eprj3 索引文件，宿主必须把它解析成 eprj3 工程。
    const projectRoute = routes.find((route) => route.path === '/pcb/api/project')
    assert.ok(projectRoute, '应注册 /pcb/api/project')
    const req = new Readable({ read() {} })
    req.url = '/pcb/api/project?path=' + encodeURIComponent(eprj3Index)
    req.method = 'GET'
    req.push(null)
    const res = { statusCode: 0, headers: {}, body: '', setHeader(name, value) { this.headers[name] = value }, end(chunk) { this.body += chunk || '' } }
    await projectRoute.handler(req, res)
    const payload = JSON.parse(res.body || '{}')
    assert.equal(payload.ok, true, '预览接口应返回 ok：' + (payload.error || ''))
    assert.equal(payload.model.project.sourceFormat, 'eprj3', '预览接口应识别 eprj3 来源')
  }
  pass('eprj3：导出 → 官方格式校验 0 error → 回读 40×30mm / 3 器件 / ' + eprj3Model.board.stats.segments + ' 段走线 / ' + eprj3Model.pcb.nets.length + ' 网络')

  // 9. 工程目录整体交给解析器（目录形态）
  const dirTarget = resolveProjectTarget(workspace, path.join(workspace, 'boards', 'demo-buck'))
  const modelFromDir = loadProjectModel(dirTarget, {})
  assert.equal(modelFromDir.project.name, 'demo-buck')
  assert.ok(modelFromDir.pcb.items.length >= 30)
  pass('目录形态解析：' + modelFromDir.project.name)

  fs.rmSync(workspace, { recursive: true, force: true })
  if (process.exitCode) fail('存在失败项')
  // 电路仿真：网表生成 + 内置 ngspice 跑一次工作点（没有 ngspice 的平台跳过）
  {
    const circuit = [
      { type: 'source_component', source_component_id: 'sc-r', name: 'R1', ftype: 'simple_resistor', resistance: 1000 },
      { type: 'source_component', source_component_id: 'sc-c', name: 'C1', ftype: 'simple_capacitor', capacitance: 0.000001 },
      { type: 'source_port', source_port_id: 'p1', name: 'pin1', pin_number: 1, source_component_id: 'sc-r', subcircuit_connectivity_map_key: 'net-a' },
      { type: 'source_port', source_port_id: 'p2', name: 'pin2', pin_number: 2, source_component_id: 'sc-r', subcircuit_connectivity_map_key: 'net-b' },
      { type: 'source_port', source_port_id: 'p3', name: 'pin1', pin_number: 1, source_component_id: 'sc-c', subcircuit_connectivity_map_key: 'net-b' },
      { type: 'source_port', source_port_id: 'p4', name: 'pin2', pin_number: 2, source_component_id: 'sc-c', subcircuit_connectivity_map_key: 'net-0' },
      { type: 'source_trace', source_trace_id: 't1', connected_source_port_ids: ['p1'] },
    ]
    const netlist = buildSpiceNetlist(circuit, { analysis: 'op', sources: [] })
    const vendor = '.subckt DEMO A B\nR1 A B 1k\n.ends DEMO\n'
    assert.equal(parseSubckts(vendor)[0].name, 'DEMO')
    const modelDir = fs.mkdtempSync(path.join(os.tmpdir(), 'planb-pcb-model-'))
    importModelFile(modelDir, 'demo.lib', vendor)
    assert.ok(fs.existsSync(path.join(modelDir, 'sim', 'models.json')))
    pass('仿真模型库：解析 .subckt 并写入 sim/models.json')
    assert.match(netlist.netlist, /^R1 /m, '网表应包含 R1')
    assert.match(netlist.netlist, /^C1 /m, '网表应包含 C1')
    assert.match(netlist.netlist, /\.control/)
    assert.equal(netlist.unsupported.length, 0)
    pass('仿真网表：R/C 器件与 .control 段生成正确，节点 ' + netlist.nodes.length + ' 个')
    const dcTran = buildSpiceNetlist(circuit, { analysis: 'tran', sources: [{ name: 'V1', kind: 'dc', positive: 'R1.pin1', negative: 'R1.pin2', dc: 5 }] })
    assert.ok(dcTran.warnings.some((item) => item.includes('恒定值')), '直流源 + 瞬态应提示波形平直')
    const pulseTran = buildSpiceNetlist(circuit, { analysis: 'tran', sources: [{ name: 'V1', kind: 'pulse', positive: 'R1.pin1', negative: 'R1.pin2', v1: 0, v2: 5 }] })
    assert.ok(!pulseTran.warnings.some((item) => item.includes('恒定值')), '脉冲源不应提示波形平直')
    pass('仿真激励：直流源 + 瞬态给出平直波形提示，脉冲源不提示')
    const info = ngspiceInfo()
    if (!info.available) {
      console.log('  · 跳过 ngspice 运行：当前平台没有可执行文件（可用 PLANB_NGSPICE 指定）')
    } else {
      const simDir = fs.mkdtempSync(path.join(os.tmpdir(), 'planb-pcb-sim-'))
      fs.writeFileSync(path.join(simDir, 'circuit.json'), JSON.stringify(circuit))
      const result = runSimulation(simDir, { analysis: 'op', sources: [{ name: 'V1', kind: 'dc', positive: 'R1.pin1', negative: 'R1.pin2', dc: 5 }], maxPoints: 20 })
      assert.ok(result.plot.points >= 1)
      assert.ok(result.plot.traces.length >= 1)
      pass('仿真运行：ngspice ' + (info.version || '') + ' 工作点出图 ' + result.plot.points + ' 点 / ' + result.plot.traces.length + ' 变量')
    }
  }
  console.log('\n全部通过：' + (process.exitCode ? '有失败' : '夹具解析 / 工具链 / 产物写入 / eprj3 读写 / 目录形态 / 电路仿真 / 模型库'))
}

main().catch((error) => {
  console.error('ERROR ' + (error && error.stack ? error.stack : error))
  process.exitCode = 1
})