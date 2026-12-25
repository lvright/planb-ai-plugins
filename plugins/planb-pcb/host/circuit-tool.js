/**
 * AI 电路生成工具：tscircuit 代码 / 结构化电路 spec → circuit-json → 自动布线 → 原生 KiCad 三件套。
 *
 * 与 pcb_project_generate（占位骨架）不同，这里由 tscircuit 做真实电气连接、封装与自动布线，
 * 生成的原理图有导线、PCB 有走线；预览仍走本插件的解析与工作台。
 */
import fs from 'node:fs'
import path from 'node:path'
import { isDeepStrictEqual } from 'node:util'
import { atom, children, parseSexpr } from './sexpr.js'
import { alignGeneratedProject } from './generated-parity.js'
import { specToTscircuitCode, buildCircuit } from './tscircuit.js'
import { loadProjectModel, resolveProjectTarget } from './model.js'
import { exportFabrication, fabDeliverables } from './fab-export.js'
import { routeProject } from './freerouting.js'
import { getPart, importParts, footprintFromPackage } from './parts.js'
import { ensureCopperLayers } from './layer-stackup.js'
import { runNativeDrc } from './native-drc.js'
import { mergeKiCadDrc } from './drc-report.js'
import { upgradeKiCadFormats } from './format-upgrade.js'
import { synthesizePlanes } from './plane-synthesis.js'
import { findKicadCli } from './fab-kicad.js'
import { alignGeneratedProjectRules } from './project-rules.js'
import { checksMarkdown } from './report.js'

const OUTPUT_ROOT = 'pcb'

export const CIRCUIT_DEFINITION = {
  name: 'pcb_circuit_generate',
  description: '从电路描述生成真正连通的 PCB 工程：给器件与连接关系，自动完成器件布局、原理图与 PCB 连线，并写出 KiCad 工程文件（原理图有导线、PCB 有走线），可直接点开右侧预览 PCB/原理图/层叠/BOM/网络/检查/报价。生成后先跑内置检查，本机有 KiCad CLI 时再自动跑一次原生 DRC（含原理图一致性）；结果未通过会明确提示。器件没给坐标时会按网表关系自动布局（相连器件相邻），用户要求“画电路/生成 PCB/做充电器板”时优先用本工具；也可以直接提交电路描述代码做更复杂的设计。',
  parameters: {
    type: 'object',
    properties: {
      name: { type: 'string', description: '工程名（目录名与工程文件名，建议用中文命名），默认 电路板。' },
      title: { type: 'string', description: '工程标题。' },
      board: {
        type: 'object',
        description: '板框尺寸（mm）与层数（2/4/6/8/10）。',
        properties: { width: { type: 'number' }, height: { type: 'number' }, layers: { type: 'number', description: '铜层数：2–32 的整数，默认 2。10 层以上会按 10 层生成后扩展铜层表，建议配合 router=freerouting 使用内层。' } },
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
            value: { type: 'string', description: '值或参数，例如电阻 10k、电容 1uF、LED red、排针 4。芯片请填准确型号，优先使用 manufacturerPartNumber。' },
            footprint: { type: 'string', description: '封装，如 0402 / 0603 / 0805 / soic8 / pinrow4。' },
            pcbX: { type: 'number', description: '可选，PCB 上 X 坐标 mm；不给则自动布局。' },
            pcbY: { type: 'number', description: '可选，PCB 上 Y 坐标 mm。' },
            rotation: { type: 'number', description: '可选，旋转角度。' },
            lcscId: { type: 'string', description: '可选：立创商城料号（如 C25744），用本地器件库的封装/料号信息生成物料清单。' },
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
        description: '电气连接：R1.pin1 ↔ C1.pin1 这种，由工具自动布线。',
        items: {
          type: 'object',
          properties: { from: { type: 'string' }, to: { type: 'string' } },
          required: ['from', 'to'],
          additionalProperties: false,
        },
      },
      code: { type: 'string', description: '可选：直接提交电路描述代码（高级用法，与板框、器件、连接参数二选一）。' },
      notes: { type: 'string', description: '设计说明，会写进工程说明。' },
      allowMissingComponents: { type: 'boolean', description: '默认 false：如果有器件未被创建会直接报错；确认要忽略时才传 true。' },
      allowMissingFootprints: { type: 'boolean', description: '默认 false：如果有器件没有封装/焊盘（无法上板布线）会直接报错；只要原理图时才传 true。' },
      allowConnectionErrors: { type: 'boolean', description: '默认 false：引脚选择器不存在、端口不通或自动布线被跳过时会报错；确认忽略时才传 true。' },
      compactLayout: { type: 'boolean', description: '减小自动布局的器件间距，按封装和连接就近排列。保留所有已指定的坐标。' },
      router: { type: 'string', description: '布线方式：内置自动布线（默认）或优化布线（走线更规整；首次使用需联网下载约 23MB 组件）。' },
      exportStep: { type: 'boolean', description: '可选：额外导出板级 STEP（CAD/结构用，简化几何，和预览 3D 页签不同）；默认不导出。' },
      nativeDrc: { type: 'boolean', description: '默认 true：本机找到 KiCad CLI 时，生成后自动跑一次原生 DRC 并与内置检查合并；设为 false 可跳过。' },
      formatUpgrade: { type: 'boolean', description: '默认 true：本机找到 KiCad CLI 时，把生成的 KiCad 9 格式升级为当前 KiCad 最新格式，避免打开时提示旧版本文件。' },
      autoPlanes: { type: 'boolean', description: '默认 true：4 层以上且存在 GND 网络时，自动在 In1/内层铺 GND/PWR 平面并补 GND 缝合过孔，再用 KiCad 重新填铜。' },
    },
    required: ['board'],
    additionalProperties: false,
  },
}

function safeName(value, fallback) {
  const text = String(value || '').normalize('NFKC').replace(/[^\p{L}\p{N}._-]+/gu, '-').replace(/^-+|-+$/g, '')
  return (text || fallback).slice(0, 64)
}

// 生成器可能只给符号库写入封装，实例仍为空。相同库符号可以选用不同封装，必须按位号核对板上实体。
export function fillGeneratedFootprints({ pcb, sch }) {
  const property = (node, key) => children(node, 'property').find((p) => atom(p, 0) === key)
  const reference = (node, board = false) => {
    const fromProperty = atom(property(node, 'Reference'), 1)
    if (fromProperty) return String(fromProperty).trim()
    if (!board) return ''
    const text = children(node, 'fp_text').find((item) => String(atom(item, 0) || '').toLowerCase() === 'reference')
    return String(atom(text, 1) || '').trim()
  }
  const ids = new Map()
  for (const fp of children(parseSexpr(pcb), 'footprint')) {
    const ref = reference(fp, true)
    if (!ref) continue
    const libId = String(atom(fp, 0) || '').trim()
    ids.set(ref, ids.has(ref) || !children(fp, 'pad').length || !libId ? null : libId)
  }
  const spans = new WeakMap()
  const expected = parseSexpr(sch, undefined, (node, start, end, depth) => {
    if (node.name === 'property' && depth >= 2) spans.set(node, [start, end])
  })
  const symbols = children(expected, 'symbol')
  const seen = new Set()
  for (const symbol of symbols) {
    const ref = reference(symbol)
    if (ref.startsWith('#')) continue
    if (seen.has(ref)) ids.delete(ref)
    seen.add(ref)
  }
  const replacements = []
  for (const symbol of symbols) {
    if (reference(symbol).startsWith('#')) continue
    const field = property(symbol, 'Footprint')
    if (!field || atom(field, 1) !== '') continue
    const id = ids.get(reference(symbol))
    if (typeof id === 'string' && id.trim()) field.items[1] = id
    replacements.push({ ref: reference(symbol), value: field.items[1] })
  }
  if (!replacements.length) return sch

  // 转换器生成的实例属性缩进并不固定，不能按行首空格替换。用解析器暴露的
  // 节点区间定位每一个顶层 symbol 的 Footprint 属性，避免误改 lib_symbols。
  const edits = []
  for (const symbol of symbols) {
    const field = property(symbol, 'Footprint')
    if (!field || atom(field, 1) === '') continue
    const span = spans.get(field)
    if (!span) continue
    const raw = sch.slice(span[0], span[1])
    const match = /^(\s*\(property\s+"Footprint"\s+)""([\s\S]*?)\s*\)$/.exec(raw)
    if (!match) continue
    edits.push({ start: span[0] + match[1].length, end: span[0] + match[1].length + 2, value: JSON.stringify(field.items[1]) })
  }
  let cursor = 0
  const chunks = []
  for (const edit of edits.sort((left, right) => left.start - right.start)) {
    chunks.push(sch.slice(cursor, edit.start), edit.value)
    cursor = edit.end
  }
  const updated = edits.length ? chunks.join('') + sch.slice(cursor) : sch
  return edits.length === replacements.length && isDeepStrictEqual(parseSexpr(updated), expected) ? updated : sch
}

function assertGeneratedParity(sch, pcb) {
  const property = (node, key) => children(node, 'property').find((p) => atom(p, 0) === key)
  const normalizeFootprint = (value) => String(value || '').trim().replace(/\s+/g, '')
  const refsInSch = new Map()
  for (const symbol of children(parseSexpr(sch), 'symbol')) {
    const ref = String(atom(property(symbol, 'Reference'), 1) || '').trim()
    if (!ref || ref.startsWith('#')) continue
    refsInSch.set(ref, String(atom(property(symbol, 'Footprint'), 1) || '').trim())
  }
  const refsInPcb = new Map()
  for (const fp of children(parseSexpr(pcb), 'footprint')) {
    const reference = children(fp, 'fp_text').find((item) => String(atom(item, 0) || '').toLowerCase() === 'reference')
    const propertyRef = children(fp, 'property').find((item) => String(atom(item, 0) || '').toLowerCase() === 'reference')
    const ref = String(atom(reference || propertyRef, 1) || '').trim()
    if (!ref || ref.startsWith('#')) continue
    refsInPcb.set(ref, { libId: String(atom(fp, 0) || '').trim(), pads: children(fp, 'pad').length })
  }
  const missingOnBoard = [...refsInSch.keys()].filter((ref) => !refsInPcb.has(ref))
  const missingInSch = [...refsInPcb.keys()].filter((ref) => !refsInSch.has(ref))
  const missingFootprints = [...refsInSch.entries()].filter(([, footprint]) => !footprint)
  const noPads = [...refsInPcb.entries()].filter(([, item]) => !item.pads)
  const mismatchedFootprints = [...refsInSch.entries()].filter(([ref, footprint]) => {
    const board = refsInPcb.get(ref)
    return board && normalizeFootprint(footprint) !== normalizeFootprint(board.libId)
  }).map(([ref]) => ref)
  if (missingOnBoard.length || missingInSch.length || missingFootprints.length || noPads.length || mismatchedFootprints.length) {
    const parts = []
    if (missingOnBoard.length) parts.push('PCB 缺少 ' + missingOnBoard.join('、'))
    if (missingInSch.length) parts.push('原理图缺少 ' + missingInSch.join('、'))
    if (missingFootprints.length) parts.push('原理图封装为空：' + missingFootprints.map(([ref]) => ref).join('、'))
    if (noPads.length) parts.push('PCB 无焊盘：' + noPads.map(([ref]) => ref).join('、'))
    if (mismatchedFootprints.length) parts.push('原理图与 PCB 封装不一致：' + mismatchedFootprints.join('、'))
    throw new Error('生成工程器件核对未通过，已阻止写盘。' + parts.join('；'))
  }
  return { schematic: refsInSch.size, pcb: refsInPcb.size }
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
    '# ' + (design.title || design.name) + ' · 电路工程说明',
    '',
    '- 板框：' + design.board.width + ' × ' + design.board.height + ' mm，' + (design.board.layers || 2) + ' 层铜',
    '- 器件：' + design.components.length + ' 个；连接：' + design.connections.length + ' 条',
    '- 自动布线：PCB 走线 ' + (result.counts.pcb_trace || 0) + ' 条；原理图导线 ' + (result.counts.schematic_trace || 0) + ' 条',
    '',
    '## 使用说明',
    '',
    '- 原理图与 PCB 均已按连接关系连线；布局与走线是自动生成的结果，投板前请在 EDA 工具中完成 DRC/ERC 与工程评审。',
    '- 生成时对射频模组自动加顶层禁布区、过孔默认盖油，并按 VBUS/5V、3.3V 等网络加宽电源走线；连接器与阻容之间预留返修间距。',
    '- 自动禁布与线宽仍受封装、板框和布线器能力限制；投板前请用「检查」页确认模组天线净空、过孔到焊盘间距、电源载流和连接器插拔空间。',
    '- 可在右侧预览中查看 PCB 布局、原理图、层叠、物料清单、网络、检查与报价。',
    '',
  ]
  if (input.notes) lines.push('## 说明', '', String(input.notes), '')
  return lines.join('\n')
}

/**
 * 执行电路生成并落盘。
 * @param {Record<string, unknown>} args 工具参数
 * @param {{ workspacePath?: string }} [runCtx]
 */
export async function runCircuitGenerate(args, runCtx, settings = {}) {
  const started = Date.now()
  const workspace = runCtx && typeof runCtx.workspacePath === 'string' ? path.resolve(runCtx.workspacePath) : ''
  if (!workspace) throw new Error('缺少会话工作区，无法写入生成的工程。')
  const input = args && typeof args === 'object' ? args : {}
  const board = input.board && typeof input.board === 'object' ? input.board : {}
  const components = Array.isArray(input.components) ? input.components : []
  const connections = Array.isArray(input.connections) ? input.connections : []
  const spec = {
    board: { width: Number(board.width), height: Number(board.height), layers: Number(board.layers) || 2 },
    components: components.map((component) => ({ ...component })),
    compactLayout: input.compactLayout === true,
    connections,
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
      throw new Error('连接器 ' + ref + ' 没有声明引脚。请为连接器补充引脚名称（例如 VBUS、GND、CC1、CC2），再用 ' + ref + '.VBUS 这类名字连线。')
    }
  }
  const code = typeof input.code === 'string' && input.code.trim() ? input.code : specToTscircuitCode(spec, settings)
  const name = safeName(input.name, '电路板')
  const title = String(input.title || name)
  const result = await buildCircuit({ code, name })
  const builtWithCode = Boolean(input.code && String(input.code).trim())
  const footprintErrors = result.circuitJson.filter((element) => String(element.type || '').includes('missing_footprint'))
  if (footprintErrors.length && input.allowMissingFootprints !== true) {
    const refs = [...new Set(footprintErrors.map((element) => {
      const match = String(element.message || '').match(/name="([^"]+)"/)
      return match ? match[1] : ''
    }).filter(Boolean))]
    throw new Error('以下器件没有可用的封装/焊盘，无法真正上板布线：' + (refs.length ? refs.join('、') : footprintErrors.length + ' 个器件') + '。请为这些器件补充封装（或选择立创料号，让器件库自动套用封装）；如只需原理图，可选择忽略缺失封装。')
  }
  const connectionErrors = result.circuitJson.filter((element) => {
    const type = String(element.type || '')
    return type === 'source_trace_not_connected_error' || type === 'pcb_port_not_connected_error' || type === 'pcb_autorouting_error'
  })
  if (connectionErrors.length && input.allowConnectionErrors !== true) {
    throw new Error('部分连接或布线没有真正成立。请检查引脚名称（连接器、芯片需使用 pinN 或补充引脚名称）与连接关系；如确认忽略，可选择忽略连接错误后重试。')
  }
  if (!builtWithCode) {
    const createdNames = new Set(result.circuitJson.filter((element) => element.type === 'source_component').map((element) => String(element.name || '')))
    const missing = spec.components.map((component) => String(component.name || '').trim()).filter((componentName) => componentName && !createdNames.has(componentName))
    if (missing.length && input.allowMissingComponents !== true) {
      throw new Error('以下器件没有被创建：' + missing.join('、') + '。常见原因：器件类型不支持、参数不完整、封装不存在或引脚名不匹配。请修正后重试；如确认忽略，可选择忽略缺失器件。')
    }
  }
  const dir = path.join(workspace, OUTPUT_ROOT, name)
  if (!builtWithCode) {
    const aligned = fillGeneratedFootprints(result.kicad)
    Object.assign(result.kicad, alignGeneratedProject(aligned, result.kicad.pcb))
  }
  assertGeneratedParity(result.kicad.sch, result.kicad.pcb)
  const requestedLayers = Number(spec.board.layers) || 2
  if (requestedLayers > 10 && requestedLayers <= 32) {
    result.kicad.pcb = ensureCopperLayers(result.kicad.pcb, requestedLayers).text
  }
  fs.mkdirSync(dir, { recursive: true })
  const proPath = writeFile(dir, name + '.kicad_pro', result.kicad.pro)
  alignGeneratedProjectRules(proPath, settings)
  const pcbPath = writeFile(dir, name + '.kicad_pcb', result.kicad.pcb)
  const schPath = writeFile(dir, name + '.kicad_sch', result.kicad.sch)
  const circuitPath = writeFile(dir, 'circuit.json', JSON.stringify(result.circuitJson, null, 2))
  const readmePath = writeFile(dir, '工程说明.md', readmeFor({ name, title, board: spec.board, components: spec.components, connections: spec.connections }, { ...result, code }, {
    ...input,
    notes: input.notes,
  }))
  let lcscBomPath = null
  if (lcscParts.size) {
    const rows = [['位号', '立创料号', '名称', '封装', '品牌', '单价（元）', '库存']]
    for (const [designator, part] of lcscParts) rows.push([designator, part.lcsc, part.name || '', part.package || '', part.manufacturer || '', part.price === null ? '' : String(part.price), String(part.stock || 0)])
    lcscBomPath = writeFile(dir, '立创物料清单.csv', rows.map((row) => row.map((cell) => '"' + String(cell).replace(/"/g, '""') + '"').join(',')).join('\n'))
    fs.appendFileSync(readmePath, ['', '## 立创元件（本地器件库）', '', '| 位号 | 料号 | 名称 | 封装 | 品牌 | 单价 |', '| --- | --- | --- | --- | --- | --- |', ...[...lcscParts].map(([designator, part]) => '| ' + designator + ' | ' + part.lcsc + ' | ' + (part.name || '-') + ' | ' + (part.package || '-') + ' | ' + (part.manufacturer || '-') + ' | ' + (part.price === null ? '-' : '¥' + part.price) + ' |')].join('\n') + '\n')
  }

  let model = null
  let parseError = ''
  let formatUpgrade = null
  if (input.formatUpgrade !== false) {
    formatUpgrade = await upgradeKiCadFormats({ workspace, boardFile: pcbPath, schematicFile: schPath })
  }
  try {
    model = loadProjectModel(resolveProjectTarget(dir, proPath), settings)
  } catch (error) {
    parseError = error && error.message ? error.message : String(error)
  }
  let routing = null
  let routingError = ''
  if (String(input.router || '').toLowerCase() === 'freerouting') {
    try {
      routing = await routeProject({ projectDir: dir, model, passes: input.routePasses, logger: runCtx && runCtx.logger })
      // 布线回灌后重新解析，让摘要里的走线/检查数据反映最终结果。
      try { model = loadProjectModel(resolveProjectTarget(dir, proPath), settings) } catch (error) { /* 保留旧模型 */ }
    } catch (error) {
      routingError = error && error.message ? error.message : String(error)
    }
  }
  let planeSynthesis = null
  let beforePlaneText = null
  let baselineDrc = null
  const canSynthesizePlanes = model && model.board && model.board.copperLayerCount >= 4 && input.autoPlanes !== false && input.nativeDrc !== false && findKicadCli(workspace)
  if (canSynthesizePlanes) {
    baselineDrc = await runNativeDrc({ workspace, boardFile: pcbPath })
    if (baselineDrc.available && baselineDrc.summary) {
      try {
        beforePlaneText = fs.readFileSync(pcbPath, 'utf8')
        const plan = synthesizePlanes(beforePlaneText, model, { stitching: false })
        planeSynthesis = plan
        if (plan.added.length) fs.writeFileSync(pcbPath, plan.text)
      } catch (error) {
        planeSynthesis = { added: [], stitching: [], error: error && error.message ? error.message : String(error) }
      }
    }
  }
  let nativeDrc = null
  if (input.nativeDrc !== false && model && model.project && model.project.boardFile) {
    nativeDrc = await runNativeDrc({ workspace, boardFile: pcbPath, refillBoard: Boolean(planeSynthesis && planeSynthesis.added && planeSynthesis.added.length) })
    if (planeSynthesis && planeSynthesis.added && planeSynthesis.added.length) {
      const before = baselineDrc && baselineDrc.summary ? baselineDrc.summary : null
      const after = nativeDrc && nativeDrc.summary ? nativeDrc.summary : null
      const worse = !before || !after || !nativeDrc.refilled || (after.errors + after.unconnected) > (before.errors + before.unconnected)
      if (worse) {
        if (beforePlaneText) fs.writeFileSync(pcbPath, beforePlaneText)
        planeSynthesis = {
          ...planeSynthesis,
          applied: false,
          rejected: '原生 DRC 未改善（' + (before ? before.errors + ' 错误 / ' + before.unconnected + ' 未连接' : '无基线') + ' → ' + (after ? after.errors + ' 错误 / ' + after.unconnected + ' 未连接' : '未完成') + '）',
        }
        if (baselineDrc) nativeDrc = baselineDrc
        try { model = loadProjectModel(resolveProjectTarget(dir, proPath), settings) } catch (error) { /* 保留旧模型 */ }
      } else {
        planeSynthesis.applied = true
        try { model = loadProjectModel(resolveProjectTarget(dir, proPath), settings) } catch (error) { /* 保留旧模型 */ }
      }
    } else if (nativeDrc.refilled) {
      try { model = loadProjectModel(resolveProjectTarget(dir, proPath), settings) } catch (error) { /* 保留旧模型 */ }
    }
    if (nativeDrc.available && nativeDrc.report) {
      writeFile(dir, '原生DRC.json', nativeDrc.reportText)
      try { mergeKiCadDrc(model, nativeDrc.report) } catch (error) { nativeDrc.mergeError = error && error.message ? error.message : String(error) }
    }
  }
  if (model && model.checks) {
    writeFile(dir, 'checks.json', JSON.stringify(model.checks, null, 2) + '\n')
    writeFile(dir, '检查报告.md', checksMarkdown(model))
  }
  let fab = null
  let fabError = ''
  if (input.fabrication !== false) {
    try {
      fab = await exportFabrication({
        workspace, boardFile: pcbPath, projectDir: dir, circuitJson: result.circuitJson, name, includeStep: input.exportStep === true,
        ...(formatUpgrade && formatUpgrade.upgraded && formatUpgrade.upgraded.length ? { engine: 'kicad' } : {}),
      })
    } catch (error) {
      fabError = error && error.message ? error.message : String(error)
    }
  }
  const relative = (file) => path.relative(workspace, file).split(path.sep).join('/')
  const files = [
    deliverable(pcbPath, routing ? 'PCB 布局（优化布线，点击右侧预览）' : 'PCB 布局（自动布线，点击右侧预览）'),
    deliverable(schPath, '原理图（已连接，点击右侧预览）'),
    deliverable(proPath, '工程文件'),
    ...(routing ? [deliverable(routing.reportPath, '布线优化报告')].filter(Boolean) : []),
    ...(fab ? fabDeliverables(fab) : []),
    deliverable(readmePath, '工程说明'),
    ...(lcscBomPath ? [deliverable(lcscBomPath, '立创物料清单')].filter(Boolean) : []),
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
    '- 自动布线覆盖：已布通 ' + routedTraceCount + ' 条 / 连接 ' + sourceTraceCount + ' 条' + (routedTraceCount < sourceTraceCount ? '（存在未布通连接，建议先优化布线，再检查连通性）' : ''),
    ...(areaPerComponent > 140 && componentCount >= 8 ? ['- 板面偏空：平均每个器件 ' + areaPerComponent + ' mm²；可缩小板框或传 compactLayout:true 自动紧凑布局。'] : []),
    '- 器件：' + spec.components.length + ' 个；连接：' + spec.connections.length + ' 条',
    '- 自动布线：PCB 走线 ' + (result.counts.pcb_trace || 0) + ' 条；原理图导线 ' + (result.counts.schematic_trace || 0) + ' 条；耗时 ' + (Number(result.evalMs) / 1000).toFixed(1) + ' 秒',
  ]
  if (model) {
    const stats = model.board ? model.board.stats : {}
    lines.push('- 解析结果：走线 ' + (stats.segments || 0) + ' 段 / 网络 ' + (stats.nets || 0) + ' 个 / 器件 ' + (stats.footprints || 0) + ' 个；原理图导线 ' + model.schematic.items.filter((item) => item.layer === 'sch-wire').length + ' 段；检查错误 ' + ((model.checks && model.checks.summary && model.checks.summary.error) || 0) + ' 项')
    if (model.checks && model.checks.stackup && Array.isArray(model.checks.stackup.layers) && model.checks.stackup.layers.length >= 2) {
      const s = model.checks.stackup
      lines.push('- 叠层角色：' + s.layers.map((layer) => layer.name + ' ' + layer.role).join(' / ') + '；盲孔 ' + (s.blind || 0) + ' / 埋孔 ' + (s.buried || 0) + ' / 微孔 ' + (s.micro || 0) + ' / 通孔 ' + (s.through || 0))
    }
  }
  if (overflowRefs.length) lines.push('- 警告：' + overflowRefs.join('、') + ' 的封装超出板框，请调大板框或挪动器件位置。')
  if (lcscParts.size) lines.push('- 立创元件：' + lcscParts.size + ' 个（已导入本地器件库，立创物料清单见 ' + relative(lcscBomPath) + '）')
  if (routing) {
    lines.push('- 优化布线：走线 ' + routing.segments + ' 段、过孔 ' + routing.vias + ' 个，耗时 ' + (routing.durationMs / 1000).toFixed(1) + ' 秒；报告 ' + relative(routing.reportPath))
  } else if (routingError) {
    lines.push('- 优化布线未完成（已保留当前走线）。请稍后重试，或在 EDA 工具中手工优化走线。')
  }
  if (nativeDrc) {
    if (nativeDrc.summary) {
      const drc = nativeDrc.summary
      lines.push('- KiCad 原生 DRC（第二层检查）：' + drc.violations + ' 个违规（错误 ' + (drc.errors || 0) + ' / 警告 ' + (drc.warnings || 0) + '）、' + drc.unconnected + ' 个未连接、' + drc.parity + ' 个原理图一致性差异；报告 pcb/' + safeName(name) + '/原生DRC.json')
      if (drc.errors || drc.unconnected || drc.parity) lines.push('- **原生 DRC 未通过**：请先按原生 DRC 报告处理，再投板；不要只看上面的内置检查错误数。')
    } else if (nativeDrc.available === false) {
      lines.push('- 未找到 KiCad 命令行工具，本次未执行原生 DRC；内置检查不能替代原生 DRC。')
    } else if (nativeDrc.error) {
      lines.push('- 原生 DRC 未完成：' + nativeDrc.error)
    }
  }
  if (planeSynthesis) {
    if (planeSynthesis.rejected) {
      lines.push('- 内电层未采用：' + planeSynthesis.rejected + '，已恢复原板；不会把铺铜弄坏后交付。')
    } else if (planeSynthesis.added && planeSynthesis.added.length) {
      lines.push('- 内电层：' + planeSynthesis.added.map((zone) => zone.layer + ' ' + zone.role + ' · ' + zone.net).join('、') + '；GND 缝合过孔 ' + (planeSynthesis.stitching?.length || 0) + ' 个' + (nativeDrc && nativeDrc.refilled ? '；已由 KiCad 重新铺铜。' : '；尚未填铜，请在 KiCad 中重填。'))
    } else if (planeSynthesis.error) {
      lines.push('- 内电层未生成：' + planeSynthesis.error)
    } else if (planeSynthesis.reason) {
      lines.push('- 内电层未生成：' + planeSynthesis.reason)
    }
  }
  if (fab) {
    const fabLabel = fab.engine === 'kicad' ? '原生制造文件（KiCad DRC 已通过）' : '原型制造文件（未通过原生 DRC）'
    lines.push('- ' + fabLabel + '含 Gerber 与钻孔文件 ' + (fab.counts.gerberFiles || 0) + ' 个、物料清单 ' + (fab.counts.bomRows || 0) + ' 行、贴装坐标 ' + (fab.counts.pnpRows || 0) + ' 行' + (fab.files.step ? '、板级模型（结构核对用简化几何）' : '（未导出板级模型）'))
  } else if (fabError) {
    lines.push('- 制造文件未导出。请确认工程文件完整后重试导出。')
  }
  if (result.warnings && result.warnings.length) {
    lines.push('', '生成提示：共有 ' + result.warnings.length + ' 条器件或布线提示，建议在 EDA 工具中核对器件引脚与网络连接后再投板。')
  }
  if (parseError) lines.push('- 自检警告：生成后的工程回读未通过，请在预览中确认文件是否完整。')
  if (formatUpgrade && formatUpgrade.upgraded && formatUpgrade.upgraded.length) {
    lines.push('- KiCad 文件格式：已升级到本机最新格式（' + formatUpgrade.upgraded.join(' / ') + '），打开时不再提示旧版本。')
  } else if (formatUpgrade && formatUpgrade.errors && formatUpgrade.errors.length) {
    lines.push('- KiCad 文件格式升级未完成：' + formatUpgrade.errors.join('；'))
  }
  lines.push('', '目录：' + relative(dir) + '/', '  - ' + relative(pcbPath) + ' — PCB，点击右侧预览', '  - ' + relative(schPath) + ' — 原理图，点击右侧预览', '', '边界：自动布线结果需在 EDA 工具里做 DRC/ERC 与工程评审后才能投板；这不是 OpenPE，也不是厂商级 DFM 认证。')
  return { ok: true, output: lines.join('\n'), durationMs: Date.now() - started, deliverables: files, deliverable: files[0] }
}
