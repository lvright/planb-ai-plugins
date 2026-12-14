/**
 * AI 电路生成工具：tscircuit 代码 / 结构化电路 spec → circuit-json → 自动布线 → 原生 KiCad 三件套。
 *
 * 与 pcb_project_generate（占位骨架）不同，这里由 tscircuit 做真实电气连接、封装与自动布线，
 * 生成的原理图有导线、PCB 有走线；预览仍走本插件的解析与工作台。
 */
import fs from 'node:fs'
import path from 'node:path'
import { specToTscircuitCode, buildCircuit, ENGINE_NOTES } from './tscircuit.js'
import { loadProjectModel, resolveProjectTarget } from './model.js'
import { exportFabrication, fabDeliverables } from './fab-export.js'
import { routeProject } from './freerouting.js'
import { getPart, importParts, footprintFromPackage } from './parts.js'

const OUTPUT_ROOT = 'pcb'

export const CIRCUIT_DEFINITION = {
  name: 'pcb_circuit_generate',
  description: '用 tscircuit 引擎从电路描述生成真正连通的原生 PCB 工程：给器件与连接关系，自动布线并写出 .kicad_pro / .kicad_pcb / .kicad_sch（原理图有导线、PCB 有走线），可直接点开右侧预览 PCB/原理图/层叠/BOM/网络/检查/报价。器件没给坐标时会按网表关系自动布局（相连器件相邻），用户要求“画电路/生成 PCB/做充电器板”时优先用本工具；也可以直接传 tscircuit TSX 代码（code 参数）做更复杂的设计。',
  parameters: {
    type: 'object',
    properties: {
      name: { type: 'string', description: '工程名（目录/文件名），默认 circuit-board。' },
      title: { type: 'string', description: '工程标题。' },
      board: {
        type: 'object',
        description: '板框尺寸（mm）与层数（2/4/6/8/10）。',
        properties: { width: { type: 'number' }, height: { type: 'number' }, layers: { type: 'number', description: '铜层数：2/4/6/8/10，默认 2。' } },
        required: ['width', 'height'],
        additionalProperties: false,
      },
      components: {
        type: 'array',
        description: '器件列表。type 支持：resistor/capacitor/inductor/led/diode/fuse/pinheader/pushbutton/switch/battery/crystal/resonator/potentiometer/transistor/mosfet/opamp/testpoint/chip(ic/mcu)/connector(usb/terminal)。复杂板请把电源、USB、端子、按键、IC、电容都列全。',
        items: {
          type: 'object',
          properties: {
            name: { type: 'string', description: '位号，如 R1 / C1 / D1 / U1。' },
            type: { type: 'string', description: '器件类型：resistor/capacitor/inductor/led/diode/fuse/pinheader/pushbutton。' },
            value: { type: 'string', description: '值/参数：电阻 10k、电容 1uF、LED red、排针 4 等。' },
            footprint: { type: 'string', description: '封装，如 0402 / 0603 / 0805 / soic8 / pinrow4。' },
            pcbX: { type: 'number', description: '可选，PCB 上 X 坐标 mm；不给则由 tscircuit 自动布局。' },
            pcbY: { type: 'number', description: '可选，PCB 上 Y 坐标 mm。' },
            rotation: { type: 'number', description: '可选，旋转角度。' },
            lcscId: { type: 'string', description: '可选：立创商城 LCSC 料号（如 C25744），用本地器件库的封装/料号信息生成 BOM。' },
            pins: { type: 'array', description: '可选：芯片/连接器引脚名数组（按引脚号顺序），如 ["VIN","GND","EN","FB","SW","VOUT"]；用于 chip 连线。', items: { type: 'string' } },
            pinLabels: { type: 'object', description: '可选：引脚号→引脚名的映射（chip 高级用法），与 pins 二选一。', additionalProperties: { type: 'string' } },
            standard: { type: 'string', description: '连接器标准：usb_c / m2 / jst_sh / jst_gh / jst_zh / jst_ph / jst_xh / jst_vh；type=usb 时自动 usb_c。' },
            manufacturerPartNumber: { type: 'string', description: '可选：芯片厂商料号。' },
          },
          required: ['name', 'type'],
          additionalProperties: false,
        },
      },
      connections: {
        type: 'array',
        description: '电气连接：R1.pin1 ↔ C1.pin1 这种。由 tscircuit 自动布线（自动 added trace）。',
        items: {
          type: 'object',
          properties: { from: { type: 'string' }, to: { type: 'string' } },
          required: ['from', 'to'],
          additionalProperties: false,
        },
      },
      code: { type: 'string', description: '可选：直接给 tscircuit TSX 代码（高级用法，与 board/components/connections 二选一）。' },
      notes: { type: 'string', description: '设计说明，会写进 README。' },
      allowMissingComponents: { type: 'boolean', description: '默认 false：如果有器件未被创建会直接报错；确认要忽略时才传 true。' },
      allowMissingFootprints: { type: 'boolean', description: '默认 false：如果有器件没有封装/焊盘（无法上板布线）会直接报错；只要原理图时才传 true。' },
      allowConnectionErrors: { type: 'boolean', description: '默认 false：引脚选择器不存在、端口不通或自动布线被跳过时会报错；确认忽略时才传 true。' },
      compactLayout: { type: 'boolean', description: '紧凑布局：忽略各器件给定的 pcbX/pcbY，按连接关系重新居中紧凑排列（板面更满、走线更短）。' },
      router: { type: 'string', description: '布线方式：tscircuit（默认，内置自动布线）或 freerouting（优化布线，走线更规整；首次使用需联网下载约 23MB 组件）。' },
      exportStep: { type: 'boolean', description: '可选：额外导出板级 STEP（CAD/结构用，简化几何，和预览 3D 页签不同）；默认不导出。' },
    },
    required: ['board'],
    additionalProperties: false,
  },
}

function safeName(value, fallback) {
  const text = String(value || '').normalize('NFKC').replace(/[^\p{L}\p{N}._-]+/gu, '-').replace(/^-+|-+$/g, '')
  return (text || fallback).slice(0, 64)
}

function writeFile(dir, file, content) {
  const target = path.join(dir, file)
  fs.writeFileSync(target, content, 'utf8')
  return target
}

function deliverable(file, description) {
  try {
    const stat = fs.statSync(file)
    return {
      id: 'pcb-' + Math.random().toString(36).slice(2, 10),
      name: path.basename(file),
      path: file,
      kind: 'other',
      size: stat.size,
      createdAt: Date.now(),
      description,
    }
  } catch {
    return null
  }
}

function readmeFor(design, result, input) {
  const lines = [
    '# ' + (design.title || design.name) + ' · 电路工程（tscircuit 引擎）',
    '',
    '- 板框：' + design.board.width + ' × ' + design.board.height + ' mm，' + (design.board.layers || 2) + ' 层铜',
    '- 器件：' + design.components.length + ' 个；连接：' + design.connections.length + ' 条',
    '- circuit-json 元素：' + result.circuitJson.length + ' 个；自动布线 pcb_trace：' + (result.counts.pcb_trace || 0) + ' 条；原理图导线 schematic_trace：' + (result.counts.schematic_trace || 0) + ' 条',
    '',
    '## 引擎与许可',
    '',
    '- ' + ENGINE_NOTES,
    '- 原理图与 PCB 均为真实连接/走线（tscircuit 自动布线）；布局与布线是自动结果，投板前请在 EDA 中做 DRC/ERC 与工程评审。',
    '',
  ]
  if (input.notes) lines.push('## 说明', '', String(input.notes), '')
  lines.push('## 生成用的 tscircuit 代码', '', '~~~tsx', result.code, '~~~', '')
  return lines.join('\n')
}

/**
 * 执行电路生成并落盘。
 * @param {Record<string, unknown>} args 工具参数
 * @param {{ workspacePath?: string }} [runCtx]
 */
export async function runCircuitGenerate(args, runCtx) {
  const started = Date.now()
  const workspace = runCtx && typeof runCtx.workspacePath === 'string' ? path.resolve(runCtx.workspacePath) : ''
  if (!workspace) throw new Error('缺少会话工作区，无法写入生成的工程。')
  const input = args && typeof args === 'object' ? args : {}
  const board = input.board && typeof input.board === 'object' ? input.board : {}
  const components = Array.isArray(input.components) ? input.components : []
  const spec = {
    board: { width: Number(board.width), height: Number(board.height), layers: Number(board.layers) || 2 },
    components: input.compactLayout === true ? components.map((component) => ({ ...component, pcbX: undefined, pcbY: undefined })) : components,
    connections: Array.isArray(input.connections) ? input.connections : [],
  }
  // 带 lcscId 的器件：本地库优先，缺失时尝试联网导入；用库里的封装补全 footprint，并准备 BOM 料号表。
  const lcscParts = new Map()
  for (const component of spec.components) {
    const lcscId = String(component.lcscId || '').trim().toUpperCase()
    if (!/^C\d+$/.test(lcscId)) continue
    let part = getPart(lcscId)
    if (!part) {
      try {
        const imported = await importParts([lcscId])
        part = imported.imported[0] || null
      } catch (error) {
        part = null
      }
    }
    if (!part) continue
    const key = String(component.name || lcscId).trim() || lcscId
    lcscParts.set(key, part)
    if (!component.footprint) {
      const footprint = footprintFromPackage(part.package, part.type)
      if (footprint) component.footprint = footprint
    }
  }
  if (!(typeof input.code === 'string' && input.code.trim())) {
    // 标准连接器（USB-C 等）在 tscircuit 里不会自动生成端口；不先拦住，会在评估 10–20 秒后才报 "has no ports"。
    const connectedRefs = new Set()
    for (const connection of spec.connections) {
      for (const endpoint of [connection && connection.from, connection && connection.to]) {
        const ref = String(endpoint || '').split('.')[0].trim()
        if (ref) connectedRefs.add(ref)
      }
    }
    for (const component of spec.components) {
      const type = String(component.type || '').toLowerCase()
      if (type !== 'connector' && type !== 'usb') continue
      const ref = String(component.name || '').trim()
      if (!ref || !connectedRefs.has(ref)) continue
      const hasPins = (Array.isArray(component.pins) && component.pins.length > 0)
        || (component.pinLabels && typeof component.pinLabels === 'object' && Object.keys(component.pinLabels).length > 0)
      if (hasPins) continue
      throw new Error('连接器 ' + ref + ' 没有声明引脚：标准连接器在 tscircuit 里不会自动生成端口。请在 components 里给 pins（例如 ["VBUS","GND","CC1","CC2"]）或 pinLabels（例如 {"1":"VBUS","2":"GND"}），再用 ' + ref + '.VBUS 这类名字连线。')
    }
  }
  const code = typeof input.code === 'string' && input.code.trim() ? input.code : specToTscircuitCode(spec)
  const name = safeName(input.name, 'circuit-board')
  const title = String(input.title || name)
  const result = await buildCircuit({ code, name })
  const builtWithCode = Boolean(input.code && String(input.code).trim())
  const footprintErrors = result.circuitJson.filter((element) => String(element.type || '').includes('missing_footprint'))
  if (footprintErrors.length && input.allowMissingFootprints !== true) {
    const refs = [...new Set(footprintErrors.map((element) => {
      const match = String(element.message || '').match(/name="([^"]+)"/)
      return match ? match[1] : ''
    }).filter(Boolean))]
    throw new Error('以下器件没有可用的封装/焊盘，无法真正上板布线：' + (refs.length ? refs.join('、') : footprintErrors.length + ' 个器件') + '。请给这些器件补 footprint（或 lcscId 让器件库套封装）；如只要原理图，可传 allowMissingFootprints:true。')
  }
  const connectionErrors = result.circuitJson.filter((element) => {
    const type = String(element.type || '')
    return type === 'source_trace_not_connected_error' || type === 'pcb_port_not_connected_error' || type === 'pcb_autorouting_error'
  })
  if (connectionErrors.length && input.allowConnectionErrors !== true) {
    const messages = [...new Set(connectionErrors.map((element) => String(element.message || element.type || '').slice(0, 180)))]
    throw new Error('连接/布线没有真正成立：' + messages.slice(0, 3).join('；') + (messages.length > 3 ? '…' : '') + '。请检查引脚名（连接器/芯片需用 pinN 或提供 pinLabels）与自动布线错误；如确认忽略，可传 allowConnectionErrors:true。')
  }
  if (!builtWithCode) {
    const createdNames = new Set(result.circuitJson.filter((element) => element.type === 'source_component').map((element) => String(element.name || '')))
    const missing = spec.components.map((component) => String(component.name || '').trim()).filter((componentName) => componentName && !createdNames.has(componentName))
    if (missing.length && input.allowMissingComponents !== true) {
      const hints = (result.warnings || []).filter((warning) => /failed|error|invalid|not found/i.test(String(warning))).slice(0, 3)
      throw new Error('以下器件没有被创建：' + missing.join('、') + '。常见原因：类型不支持、参数不合法、封装不存在、引脚名不匹配。' + (hints.length ? ' tscircuit 提示：' + hints.join('；') : '') + '（如确认忽略，可传 allowMissingComponents:true）')
    }
  }
  const dir = path.join(workspace, OUTPUT_ROOT, name)
  fs.mkdirSync(dir, { recursive: true })
  const proPath = writeFile(dir, name + '.kicad_pro', result.kicad.pro)
  const pcbPath = writeFile(dir, name + '.kicad_pcb', result.kicad.pcb)
  const schPath = writeFile(dir, name + '.kicad_sch', result.kicad.sch)
  const circuitPath = writeFile(dir, 'circuit.json', JSON.stringify(result.circuitJson, null, 2))
  const readmePath = writeFile(dir, 'README.md', readmeFor({ name, title, board: spec.board, components: spec.components, connections: spec.connections }, { ...result, code }, input))
  let lcscBomPath = null
  if (lcscParts.size) {
    const rows = [['Designator', 'LCSC', 'Name', 'Package', 'Manufacturer', 'UnitPriceCNY', 'Stock']]
    for (const [designator, part] of lcscParts) rows.push([designator, part.lcsc, part.name || '', part.package || '', part.manufacturer || '', part.price === null ? '' : String(part.price), String(part.stock || 0)])
    lcscBomPath = writeFile(dir, 'bom-lcsc.csv', rows.map((row) => row.map((cell) => '"' + String(cell).replace(/"/g, '""') + '"').join(',')).join('\n'))
    fs.appendFileSync(readmePath, ['', '## 立创元件（本地器件库）', '', '| 位号 | 料号 | 名称 | 封装 | 品牌 | 单价 |', '| --- | --- | --- | --- | --- | --- |', ...[...lcscParts].map(([designator, part]) => '| ' + designator + ' | ' + part.lcsc + ' | ' + (part.name || '-') + ' | ' + (part.package || '-') + ' | ' + (part.manufacturer || '-') + ' | ' + (part.price === null ? '-' : '¥' + part.price) + ' |')].join('\n') + '\n')
  }

  let model = null
  let parseError = ''
  try {
    model = loadProjectModel(resolveProjectTarget(dir, proPath), {})
  } catch (error) {
    parseError = error && error.message ? error.message : String(error)
  }
  let routing = null
  let routingError = ''
  if (String(input.router || '').toLowerCase() === 'freerouting') {
    try {
      routing = await routeProject({ projectDir: dir, model, passes: input.routePasses, logger: runCtx && runCtx.logger })
      // 布线回灌后重新解析，让摘要里的走线/检查数据反映最终结果。
      try { model = loadProjectModel(resolveProjectTarget(dir, proPath), {}) } catch (error) { /* 保留旧模型 */ }
    } catch (error) {
      routingError = error && error.message ? error.message : String(error)
    }
  }
  let fab = null
  let fabError = ''
  if (input.fabrication !== false) {
    try {
      fab = await exportFabrication({ projectDir: dir, circuitJson: result.circuitJson, name, includeStep: input.exportStep === true })
    } catch (error) {
      fabError = error && error.message ? error.message : String(error)
    }
  }
  const relative = (file) => path.relative(workspace, file).split(path.sep).join('/')
  const files = [
    deliverable(pcbPath, routing ? 'PCB 布局（优化布线，点击右侧预览）' : 'PCB 布局（自动布线，点击右侧预览）'),
    deliverable(schPath, '原理图（已连接，点击右侧预览）'),
    deliverable(proPath, '工程文件'),
    deliverable(circuitPath, 'circuit-json（tscircuit 原始数据）'),
    ...(routing ? [deliverable(routing.reportPath, '布线优化报告')].filter(Boolean) : []),
    ...(fab ? fabDeliverables(fab) : []),
    deliverable(readmePath, '生成说明与 tscircuit 代码'),
    ...(lcscBomPath ? [deliverable(lcscBomPath, 'BOM 料号表（立创商城）')].filter(Boolean) : []),
  ].filter(Boolean)
  const overflowRefs = []
  let actualLayers = Number(spec.board.layers) || 2
  if (model) {
    const boardBox = model.board && model.board.bbox
    actualLayers = Number(model.board.copperLayerCount) || actualLayers
    if (boardBox) {
      for (const footprint of model.pcb.footprints || []) {
        const box = footprint.bbox
        if (!box) continue
        if (box.x < boardBox.x - 0.02 || box.y < boardBox.y - 0.02 || box.x + box.w > boardBox.x + boardBox.w + 0.02 || box.y + box.h > boardBox.y + boardBox.h + 0.02) overflowRefs.push(footprint.ref)
      }
    }
  }
  const sourceTraceCount = result.circuitJson.filter((element) => element.type === 'source_trace').length
  const routedTraceCount = Number(result.counts.pcb_trace) || 0
  const componentCount = spec.components.length || 1
  const areaPerComponent = Math.round((Number(spec.board.width) * Number(spec.board.height)) / componentCount)
  const lines = [
    '## 电路工程已生成：' + title,
    '',
    '- 板框：' + spec.board.width + ' × ' + spec.board.height + ' mm，' + actualLayers + ' 层铜',
    '- 自动布线覆盖：pcb_trace ' + routedTraceCount + ' / 连接 ' + sourceTraceCount + (routedTraceCount < sourceTraceCount ? '（有未布线连接，建议用 pcb_route 重新布线后再检查连通性）' : ''),
    ...(areaPerComponent > 140 && componentCount >= 8 ? ['- 板面偏空：平均每个器件 ' + areaPerComponent + ' mm²；可缩小板框或传 compactLayout:true 自动紧凑布局。'] : []),
    '- 器件：' + spec.components.length + ' 个；连接：' + spec.connections.length + ' 条',
    '- 自动布线：pcb_trace ' + (result.counts.pcb_trace || 0) + ' 条；原理图导线 ' + (result.counts.schematic_trace || 0) + ' 条；tscircuit 评估耗时 ' + result.evalMs + ' ms',
  ]
  if (model) {
    const stats = model.board ? model.board.stats : {}
    lines.push('- 解析结果：走线 ' + (stats.segments || 0) + ' 段 / 网络 ' + (stats.nets || 0) + ' 个 / 器件 ' + (stats.footprints || 0) + ' 个；原理图导线 ' + model.schematic.items.filter((item) => item.layer === 'sch-wire').length + ' 段；检查 ' + ((model.checks && model.checks.summary && model.checks.summary.error) || 0) + ' error')
  }
  if (overflowRefs.length) lines.push('- 警告：' + overflowRefs.join('、') + ' 的封装超出板框，请调大板框或挪动器件位置。')
  if (lcscParts.size) lines.push('- 立创元件：' + lcscParts.size + ' 个（已导入本地器件库，BOM 料号表见 ' + relative(lcscBomPath) + '）')
  if (routing) {
    lines.push('- 优化布线：走线 ' + routing.segments + ' 段、过孔 ' + routing.vias + ' 个，耗时 ' + (routing.durationMs / 1000).toFixed(1) + ' 秒；报告 ' + relative(routing.reportPath))
  } else if (routingError) {
    lines.push('- 优化布线失败（已保留当前走线）：' + routingError)
  }
  if (fab) {
    lines.push('- 制造文件：Gerber/Excellon ' + (fab.counts.gerberFiles || 0) + ' 个、BOM ' + (fab.counts.bomRows || 0) + ' 行、坐标文件 ' + (fab.counts.pnpRows || 0) + ' 个' + (fab.files.step ? '、板级 STEP（CAD 用简化几何）' : '（未导出 STEP；需要 CAD 文件可加 exportStep=true）'))
  } else if (fabError) {
    lines.push('- 制造文件导出失败：' + fabError)
  }
  if (result.warnings && result.warnings.length) {
    lines.push('', 'tscircuit 警告（前 4 条）：')
    for (const warning of result.warnings.slice(0, 4)) lines.push('- ' + warning)
    if (result.warnings.length > 4) lines.push('- ……其余 ' + (result.warnings.length - 4) + ' 条见 circuit.json')
  }
  if (parseError) lines.push('- 自检警告：回读失败：' + parseError)
  lines.push('', '目录：' + relative(dir) + '/', '  - ' + relative(pcbPath) + ' — PCB，点击右侧预览', '  - ' + relative(schPath) + ' — 原理图，点击右侧预览', '', '边界：自动布线结果需在 EDA 工具里做 DRC/ERC 与工程评审后才能投板；这不是 OpenPE，也不是厂商级 DFM 认证。')
  return { ok: true, output: lines.join('\n'), durationMs: Date.now() - started, deliverables: files, deliverable: files[0] }
}