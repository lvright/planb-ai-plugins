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
import { prepareConnections, syncIsolatedPads, verifyPinIntent } from './pin-intent.js'
import { nativeNetlist } from './native-erc.js'
import { alignGeneratedProject } from './generated-parity.js'
import { planCircuitLayout, buildCircuit } from './tscircuit.js'
import { aggregateChecks, loadProjectModel, resolveProjectTarget } from './model.js'
import { parseKicadPcb } from './kicad-pcb.js'
import { bindGeneratedModels } from './assembly-models.js'
import { exportFabrication, fabDeliverables } from './fab-export.js'
import { canAutoRoute, cleanGeneratedRouting, hasLocalRouter, measureRouting, routeProject } from './freerouting.js'
import { getPart, importParts, footprintFromPackage } from './parts.js'
import { packageCode } from './package-identity.js'
import { ensureCopperLayers, writePhysicalStackup } from './layer-stackup.js'
import { runNativeDrc } from './native-drc.js'
import { inspectProject, strictField } from './acceptance.js'
import { prepareGeneratedLibraries } from './generated-libraries.js'
import { upgradeKiCadFormats } from './format-upgrade.js'
import { synthesizePlanes } from './plane-synthesis.js'
import { findKicadCli } from './fab-kicad.js'
import { alignGeneratedProjectRules } from './project-rules.js'
import { checksMarkdown } from './report.js'
import { auditProductIntent, normalizeProductIntent, productIntentMarkdown, productIntentPreflight } from './product-intent.js'

const OUTPUT_ROOT = 'pcb'

function pcbNodeEnd(text, start) {
  let depth = 0
  let quoted = false
  let escaped = false
  for (let index = start; index < text.length; index += 1) {
    const char = text[index]
    if (quoted) {
      if (escaped) escaped = false
      else if (char === '\\') escaped = true
      else if (char === '"') quoted = false
      continue
    }
    if (char === '"') { quoted = true; continue }
    if (char === '(') depth += 1
    else if (char === ')' && --depth === 0) return index + 1
  }
  return -1
}

function removeGeneratedPinSilkscreen(pcbText) {
  // tscircuit 的测试排针会把 pinN 文本逐个放到丝印，密集排针必然触发丝印重叠。
  // 这些文字不是装配标识，删除后保留焊盘编号和原理图信息，避免把可修复的生成噪声带入制造检查。
  let text = String(pcbText)
  const ranges = []
  const pattern = /\(fp_text user "pin\d+"/g
  let match
  while ((match = pattern.exec(text))) {
    const end = pcbNodeEnd(text, match.index)
    if (end > match.index) {
      let start = match.index
      while (start > 0 && (text[start - 1] === ' ' || text[start - 1] === '\t')) start -= 1
      if (start > 0 && text[start - 1] === '\n') start -= 1
      ranges.push([start, end])
    }
    pattern.lastIndex = end > match.index ? end : match.index + 1
  }
  for (let index = ranges.length - 1; index >= 0; index -= 1) {
    const [start, end] = ranges[index]
    text = text.slice(0, start) + text.slice(end)
  }
  return text
}

export const CIRCUIT_DEFINITION = {
  name: 'pcb_circuit_generate',
  description: '从电路描述生成真正连通的 PCB 工程：给器件与连接关系，自动完成器件布局、原理图与 PCB 连线，并写出 KiCad 工程文件（原理图有导线、PCB 有走线），可直接点开右侧预览 PCB/原理图/层叠/BOM/网络/检查/报价。生成后回读最终工程，执行原生 ERC、DRC 和图板核对，未通过只留草稿与检查报告，必须修正后复查。要求消除全部问题时传 strict=true，禁止关闭检查或自动标注悬空来绕过。选型前用 pcb_design_knowledge 查芯片与布局规则。无机械约束时省略板框宽高和器件坐标，自动比较布局与布线。每个物理脚必须有连接或提供明确的留空依据，用户要求“画电路/生成 PCB/做充电器板”时优先用本工具；也可以直接提交电路描述代码做更复杂的设计。',
  parameters: {
    type: 'object',
    properties: {
      name: { type: 'string', description: '工程名（目录名与工程文件名，建议用中文命名），默认 电路板。' },
      title: { type: 'string', description: '工程标题。' },
      product: {
        type: 'object',
        description: '产品形态和机械约束。戒指、手环、耳戴等佩戴产品必须填写 boardShape、envelope、充电方式和传感器窗口，插件会阻止把开发板按键、排针和测试点直接带入成品。未填写时会从标题和说明推断产品类别并进行保守审查。',
        properties: {
          class: { type: 'string', enum: ['generic', 'ring', 'wearable', 'watch', 'earable', 'handheld', 'module', 'development'] },
          formFactor: { type: 'string', description: '产品形态别名，例如 ring、戒指、wearable、手环。' },
          architecture: { type: 'string', description: '结构架构，例如 rigid、rigid-flex、segmented、flex。' },
          boardShape: { type: 'string', description: '板框形态，例如 rectangular、annular、arc-segment、segmented、flex、custom。' },
          charging: { type: 'string', description: '充电方式，例如 magnetic-pogo、wireless、usb-c。' },
          allowButtons: { type: 'boolean' },
          allowHeaders: { type: 'boolean' },
          allowTestpoints: { type: 'boolean' },
          allowThroughHole: { type: 'boolean' },
          requireBattery: { type: 'boolean' },
          requireChargingInterface: { type: 'boolean' },
          requireSensorWindow: { type: 'boolean' },
          requireEnclosure: { type: 'boolean' },
          sensorWindow: { type: 'string', description: '传感器窗口和皮肤接触面说明。' },
          batteryType: { type: 'string', description: '电池实体类型或封装说明。' },
          batteryCapacityMah: { type: 'number', description: '电池标称容量（mAh）。' },
          humanUse: { type: 'string', description: '使用人群，例如老人、儿童或普通成人。' },
          openings: { type: 'array', items: { type: 'string' }, description: '外壳开口或装配接口，例如 optical-sensor-window、magnetic-charging-contact。' },
          envelope: {
            type: 'object',
            properties: { maxWidthMm: { type: 'number' }, maxHeightMm: { type: 'number' }, maxThicknessMm: { type: 'number' } },
            additionalProperties: false,
          },
        },
        additionalProperties: false,
      },
      board: {
        type: 'object',
        description: '可选。给定的尺寸保持不变，省略宽高由实际器件占位自动估算。',
        properties: { width: { type: 'number' }, height: { type: 'number' }, layers: { type: 'number', description: '铜层数：2–32 的整数，默认 2。10 层以上会按 10 层生成后扩展铜层表，建议配合 router=freerouting 使用内层。' } },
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
            noConnect: { type: 'object', description: '仅限已核实允许悬空的引脚。键为物理脚号，值为逐脚留空依据。禁止凭未布线、名称或报错批量推断。', additionalProperties: { type: 'string', minLength: 1 } },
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
      compactLayout: { type: 'boolean', description: '自动布局紧凑模式。密集板默认开启，按封装、铜距和连接就近排列。传 true 可在小板开启，传 false 关闭。保留所有已指定的坐标。' },
      router: { type: 'string', description: '默认自动清理碎段，必要时用已就绪的本地布线器比较方案。builtin 仅使用内置布线，freerouting 显式调用优化布线，首次可能需联网下载组件。' },
      exportStep: { type: 'boolean', description: '可选：额外导出裸板 STEP，有可用本地实体时同时导出装配 STEP；默认不导出。' },
      strict: strictField,
      fabrication: { type: 'boolean', description: '通过验收后导出原生制造文件，默认开启。关闭仅跳过制造导出。' },
      nativeDrc: { type: 'boolean', description: '默认 true：本机找到 KiCad CLI 时，生成后自动跑一次原生 DRC 并与内置检查合并；设为 false 只生成草稿。' },
      formatUpgrade: { type: 'boolean', description: '默认 true：本机找到 KiCad CLI 时，把生成的 KiCad 9 格式升级为当前 KiCad 最新格式，避免打开时提示旧版本文件。' },
      autoPlanes: { type: 'boolean', description: '默认尝试给无特殊约束的新生成矩形板铺铜。双层板在底层铺唯一地网，多层板按叠层铺地和电源。需原生 10 或更高版本重填和复查，不自动补缝合过孔。传 false 关闭。' },
    },
    additionalProperties: false,
  },
}

async function tryGeneratedPlanes(model, workspace, intent) {
  const boardFile = model.project.boardFile
  const original = fs.readFileSync(boardFile, 'utf8')
  const plan = synthesizePlanes(original, model, { stitching: false, twoLayer: model.board.copperLayerCount === 2 })
  if (!plan.added.length) return { reason: plan.reason }
  const baseline = await runNativeDrc({ workspace, boardFile })
  const clean = (result) => result.parityChecked && result.summary && !result.summary.errors &&
    !result.summary.unconnected && !result.summary.parity && !result.report.violations.some((i) => i.excluded)
  if (!clean(baseline) || parseInt(baseline.version, 10) < 10) {
    return { rejected: '未自动铺铜。需原生 10 或更高版本且铺铜前无错误、断线、图板差异和排除项。' }
  }
  const filled = await runNativeDrc({ workspace, boardFile, candidate: plan.text })
  if (!clean(filled) || !filled.filledText || filled.version !== baseline.version ||
      Object.entries(filled.summary.byType).some(([type, n]) => n > (baseline.summary.byType[type] || 0))) {
    return { rejected: '重填铜区后原生检查未通过或新增违规，保留铺铜前的设计。' }
  }
  const parsed = parseKicadPcb(filled.filledText)
  const updated = { ...model, ...parsed }
  const checks = aggregateChecks(updated, model.checks.rules)
  const zones = parsed.pcb.items.filter((i) => i.t === 'zone' && i.fill === true && !i.keepout)
  const matches = plan.added.every((z) => zones.some((i) => i.net === z.net && i.layer === z.layer))
  if (!matches || !checks.coverage.complete || checks.airwires.length || checks.summary.error ||
      checks.items.some((i) => i.level === 'warn' && !model.checks.items.some((prev) => prev.id === i.id))) {
    return { rejected: '未能完整核对填充、间距与连通性，保留铺铜前的设计。' }
  }
  verifyPinIntent(intent, parsed.pcb, true)
  if (fs.readFileSync(boardFile, 'utf8') !== original) throw new Error('检查期间板文件已变化，请重新核对工程。')
  fs.writeFileSync(boardFile, filled.filledText)
  return { applied: true, added: plan.added }
}

function safeName(value, fallback) {
  const text = String(value || '').normalize('NFKC').replace(/[^\p{L}\p{N}._-]+/gu, '-').replace(/^-+|-+$/g, '')
  return (!text || /^\.+$/.test(text) ? fallback : text).slice(0, 64)
}

function createProjectDirectory(workspace, name) {
  const root = path.join(workspace, OUTPUT_ROOT)
  fs.mkdirSync(root, { recursive: true })
  if (!fs.lstatSync(root).isDirectory()) throw new Error('工程输出路径必须是工作区内的普通目录。')
  for (let revision = 1; revision <= 10000; revision++) {
    const dir = path.join(root, revision === 1 ? name : name + '-修订' + revision)
    try {
      fs.mkdirSync(dir)
      return dir
    } catch (error) {
      if (error.code !== 'EEXIST') throw error
    }
  }
  throw new Error('同名工程过多，请更换工程名称。')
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

function readmeFor(design, result, input, productAudit) {
  const lines = [
    '# ' + (design.title || design.name) + ' · 电路工程说明',
    '',
    '- 板框：' + design.board.width + ' × ' + design.board.height + ' mm，' + (design.board.layers || 2) + ' 层铜',
    '- 器件：' + design.components.length + ' 个；连接：' + design.connections.length + ' 条',
    '- 初始连接记录包含 ' + (result.counts.pcb_trace || 0) + ' 条 PCB 路径和 ' + (result.counts.schematic_trace || 0) + ' 条原理图导线，最终布线以检查报告为准。',
    '',
    '## 使用说明',
    '',
    '- 本工程由自动布局布线生成，请查看同目录检查报告。未通过验收的工程仅供排查，禁止直接投板或上电。',
    '- 自动禁布与线宽仍受封装、板框和布线器能力限制；投板前请用「检查」页确认模组天线净空、过孔到焊盘间距、电源载流和连接器插拔空间。',
    '- 可在右侧预览中查看 PCB 布局、原理图、层叠、物料清单、网络、检查与报价。',
    '',
  ]
  if (input.notes) lines.push('## 说明', '', String(input.notes), '')
  if (productAudit) lines.push('', productIntentMarkdown(productAudit).trimEnd(), '')
  return lines.join('\n')
}

/**
 * 执行电路生成并落盘。
 * @param {Record<string, unknown>} args 工具参数
 * @param {{ workspacePath?: string }} [runCtx]
 */
export async function runCircuitGenerate(args, runCtx, settings = {}, review) {
  const started = Date.now()
  const workspace = runCtx && typeof runCtx.workspacePath === 'string' ? path.resolve(runCtx.workspacePath) : ''
  if (!workspace) throw new Error('缺少会话工作区，无法写入生成的工程。')
  const input = args && typeof args === 'object' ? args : {}
  const productIntent = normalizeProductIntent(input)
  const board = input.board && typeof input.board === 'object' ? input.board : {}
  const components = Array.isArray(input.components) ? input.components : []
  const connections = Array.isArray(input.connections) ? input.connections : []
  const productPreflight = productIntentPreflight(input)
  if (productPreflight.issues.length) {
    throw new Error('产品形态约束未满足，未生成 PCB：' + productPreflight.issues.map((item) => item.title + '：' + item.detail).join('；'))
  }
  const spec = {
    board: { width: board.width, height: board.height, layers: Number(board.layers) || 2 },
    components: components.map((component) => ({ ...component })),
    compactLayout: input.compactLayout,
    connections,
    productIntent,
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
    if (String(part.lcsc || '').trim().toUpperCase() !== lcscId) {
      throw new Error(key + ' 所选料号与器件库记录不一致，请核对后重试。')
    }
    lcscParts.set(key, part)
    const selected = packageCode(component.footprint)
    const catalog = packageCode(part.package)
    if (selected && catalog && selected !== catalog) {
      throw new Error(key + ' 所选封装 ' + component.footprint + ' 与料号 ' + lcscId + ' 的封装 ' + part.package + ' 冲突。')
    }
    if (!component.footprint) {
      const footprint = footprintFromPackage(part.package)
      if (footprint) component.footprint = footprint
      else if (['resistor', 'capacitor', 'inductor', 'led', 'diode', 'fuse'].includes(String(component.type).toLowerCase())) {
        throw new Error(key + ' 的料号 ' + lcscId + ' 无法确定封装，请按规格书明确指定器件封装。')
      }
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
  const planned = typeof input.code === 'string' && input.code.trim() ? null : await planCircuitLayout(spec, settings, true)
  const code = planned?.code ?? input.code
  if (planned) Object.assign(spec.board, planned.board)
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
  let missing = []
  if (!builtWithCode) {
    const createdNames = new Set(result.circuitJson.filter((element) => element.type === 'source_component').map((element) => String(element.name || '')))
    missing = spec.components.map((component) => String(component.name || '').trim()).filter((componentName) => componentName && !createdNames.has(componentName))
    if (missing.length && input.allowMissingComponents !== true) {
      throw new Error('以下器件没有被创建：' + missing.join('、') + '。常见原因：器件类型不支持、参数不完整、封装不存在或引脚名不匹配。请修正后重试；如确认忽略，可选择忽略缺失器件。')
    }
  }
  if (!builtWithCode) {
    const aligned = fillGeneratedFootprints(result.kicad)
    Object.assign(result.kicad, alignGeneratedProject(aligned, result.kicad.pcb, spec.components))
    result.kicad.sch = prepareConnections(result.kicad, planned.intent)
  }
  assertGeneratedParity(result.kicad.sch, result.kicad.pcb)
  const requestedLayers = Number(spec.board.layers) || 2
  if (requestedLayers > 10 && requestedLayers <= 32) {
    result.kicad.pcb = ensureCopperLayers(result.kicad.pcb, requestedLayers).text
    result.kicad.pcb = writePhysicalStackup(result.kicad.pcb, requestedLayers, {
      boardThicknessMm: Number(spec.board.thicknessMm) > 0 ? Number(spec.board.thicknessMm) : 3.2,
      er: Number(spec.board.er) > 0 ? Number(spec.board.er) : 4.1,
    }).text
  }
  result.kicad.pcb = removeGeneratedPinSilkscreen(result.kicad.pcb)
  const dir = createProjectDirectory(workspace, name)
  const proPath = writeFile(dir, name + '.kicad_pro', result.kicad.pro)
  alignGeneratedProjectRules(proPath, settings)
  const pcbPath = writeFile(dir, name + '.kicad_pcb', result.kicad.pcb)
  const schPath = writeFile(dir, name + '.kicad_sch', result.kicad.sch)
  const circuitPath = writeFile(dir, 'circuit.json', JSON.stringify(result.circuitJson, null, 2))
  const readmePath = writeFile(dir, '工程说明.md', readmeFor({ name, title, board: spec.board, components: spec.components, connections: spec.connections }, { ...result, code }, {
    ...input,
    notes: input.notes,
  }, null))
  if (planned?.intent.unused.size) {
    const notes = [...planned.intent.unused].map(([pin, reason]) => '- ' + pin + ' · ' + reason)
    fs.appendFileSync(readmePath, ['', '## 设计中明确留空的引脚', '', ...notes, ''].join('\n'))
  }
  let lcscBomPath = null
  if (lcscParts.size) {
    const rows = [['位号', '立创料号', '名称', '封装', '品牌', '单价（元）', '库存']]
    for (const [designator, part] of lcscParts) rows.push([designator, part.lcsc, part.name || '', part.package || '', part.manufacturer || '', part.price === null ? '' : String(part.price), String(part.stock || 0)])
    lcscBomPath = writeFile(dir, '立创物料清单.csv', rows.map((row) => row.map((cell) => '"' + String(cell).replace(/"/g, '""') + '"').join(',')).join('\n'))
    fs.appendFileSync(readmePath, ['', '## 立创元件（本地器件库）', '', '| 位号 | 料号 | 名称 | 封装 | 品牌 | 单价 |', '| --- | --- | --- | --- | --- | --- |', ...[...lcscParts].map(([designator, part]) => '| ' + designator + ' | ' + part.lcsc + ' | ' + (part.name || '-') + ' | ' + (part.package || '-') + ' | ' + (part.manufacturer || '-') + ' | ' + (part.price === null ? '-' : '¥' + part.price) + ' |')].join('\n') + '\n')
  }

  let model = null
  const reasons = []
  if (missing.length || footprintErrors.length || connectionErrors.length) reasons.push('生成时缺失器件、封装或连接，需修正输入后重试')
  let formatUpgrade = null
  if (input.formatUpgrade !== false) {
    formatUpgrade = await upgradeKiCadFormats({ workspace, boardFile: pcbPath, schematicFile: schPath })
  }
  let generatedLibraries = null
  if (!builtWithCode) generatedLibraries = prepareGeneratedLibraries(pcbPath, schPath)
  // 格式升级可能重写封装文本，最后再清理自动生成的 pinN 丝印并回读。
  const cleanedPinSilkscreen = removeGeneratedPinSilkscreen(fs.readFileSync(pcbPath, 'utf8'))
  if (cleanedPinSilkscreen !== fs.readFileSync(pcbPath, 'utf8')) {
    fs.writeFileSync(pcbPath, cleanedPinSilkscreen)
  }
  const readModel = () => loadProjectModel(resolveProjectTarget(dir, proPath), settings)
  model = readModel()
  if (planned?.intent.unused.size && input.nativeDrc !== false && findKicadCli(workspace)) {
    const list = await nativeNetlist({ ...model.project, workspace })
    const updated = syncIsolatedPads(fs.readFileSync(pcbPath, 'utf8'), planned.intent.unused, list)
    fs.writeFileSync(pcbPath, updated)
    model = readModel()
  }
  let routing = null
  let routingNote = ''
  const originalStats = model.board?.stats
  const mode = String(input.router || 'auto').toLowerCase()
  if (planned && model.board && !model.pcb.pins.some((p) => !p.net)) {
    const cleaned = cleanGeneratedRouting(model)
    if (cleaned) {
      fs.writeFileSync(pcbPath, cleaned.text)
      model = readModel()
    }
  }
  const needsRoute = planned && mode === 'auto' && model.board && canAutoRoute(model) && hasLocalRouter() &&
    !model.pcb.pins.some((p) => !p.net) && (measureRouting(model).needsOptimization ||
      model.checks.airwires.length || model.checks.items.some((i) => ['via-in-pad', 'via-pad-solder-wicking',
        'power-trace-width', 'trace-pad-solder-clearance', 'copper-clearance', 'copper-short'].includes(i.rule)))
  if (mode === 'freerouting' || needsRoute) {
    try {
      routing = await routeProject({ projectDir: dir, model, passes: input.routePasses || (needsRoute ? 5 : 10),
        compare: Boolean(needsRoute), logger: runCtx?.logger })
    } catch (error) {
      routingNote = '优化布线未完成。' + error.message
      if (mode === 'freerouting') reasons.push(routingNote)
    }
    model = readModel()
  }
  let planeSynthesis = null
  if (planned && !planned.hasRf && input.autoPlanes !== false && input.nativeDrc !== false &&
      !model.checks.summary.error && !model.checks.airwires.length && canAutoRoute(model) && findKicadCli(workspace)) {
    try {
      planeSynthesis = await tryGeneratedPlanes(model, workspace, planned.intent)
    } catch (error) {
      planeSynthesis = { error: '自动铺铜未完成。' + error.message }
    }
    model = readModel()
  }
  const sourceBoard = fs.readFileSync(pcbPath, 'utf8')
  const boundBoard = bindGeneratedModels(sourceBoard, model, findKicadCli(workspace))
  if (boundBoard !== sourceBoard) {
    fs.writeFileSync(pcbPath, boundBoard)
    model = readModel()
  }
  const box = model.board?.bbox
  const productAudit = auditProductIntent(productIntent, input, model)
  if (productAudit.issues.length) reasons.push(...productAudit.issues.map((item) => item.title + '：' + item.detail))
  const productReportPath = writeFile(dir, '产品形态审查.md', productIntentMarkdown(productAudit))
  writeFile(dir, '产品机械约束.json', JSON.stringify(productAudit, null, 2) + '\n')
  const readmeWithProduct = readmeFor({ name, title, board: spec.board, components: spec.components, connections: spec.connections }, { ...result, code }, {
    ...input,
    notes: input.notes,
  }, productAudit)
  fs.writeFileSync(readmePath, readmeWithProduct, 'utf8')
  if (builtWithCode && box) Object.assign(spec.board, { width: box.w, height: box.h, layers: model.board.copperLayerCount })
  if (!builtWithCode && (!box || Math.abs(box.w - spec.board.width) > 0.05 || Math.abs(box.h - spec.board.height) > 0.05 ||
    model.board.copperLayerCount !== spec.board.layers)) reasons.push('回读的板框或铜层数与输入不一致')
  if (!model.pcb.pins.some((pin) => pin.net)) reasons.push('未发现有效联网焊盘')
  if (planned) {
    try { verifyPinIntent(planned.intent, model.pcb, true) } catch (error) { reasons.push(error.message) }
  }
  const strict = settings.strict === true || input.strict === true
  if (strict && result.warnings.length) reasons.push('生成器报告 ' + result.warnings.length + ' 项警告，需先排查')
  const acceptance = await inspectProject(model, { workspace, dir, strict, enabled: input.nativeDrc !== false, reasons })
  if (review) {
    acceptance.blockers.push(...review(model))
    acceptance.accepted = !acceptance.blockers.length
  }
  const checks = model.checks
  writeFile(dir, 'checks.json', JSON.stringify(checks, null, 2) + '\n')
  const reportPath = writeFile(dir, '检查报告.md', checksMarkdown(model))
  const relative = (file) => path.relative(workspace, file).split(path.sep).join('/')
  const summary = [
    '- 板框 ' + (box ? box.w + ' × ' + box.h + ' mm' : '未知') + '，' + model.board?.copperLayerCount + ' 层铜，' + model.pcb.footprints.length + ' 个器件',
    '- 自动布线共 ' + model.board?.stats?.segments + ' 段，飞线 ' + checks.airwires.length + ' 条',
    '- ' + (checks.erc?.native ? '原生 ERC' : '基础电气检查') + (checks.erc ? ' 错误 ' + checks.erc.error + ' 项，警告 ' + checks.erc.warn + ' 项' : '未完成'),
    '- 原生 DRC ' + (checks.drc ? '错误 ' + checks.drc.errors + ' 项，警告 ' + checks.drc.warnings + ' 项，未连接 ' + checks.drc.unconnected + ' 处，图板差异 ' + checks.drc.parity + ' 处' : '未完成'),
    '- 文件检查合计 ' + checks.summary.error + ' 项错误，' + checks.summary.warn + ' 项警告',
  ]
  if (checks.layout?.routing) {
    const { utilization, largestEmptyAreaMm2, routing: quality } = checks.layout
    summary.push('- 器件外框覆盖约 ' + (utilization * 100).toFixed(1) + '%，最大未放器件矩形约 ' +
      largestEmptyAreaMm2.toFixed(1) + ' mm²。短于线宽 ' + quality.shortSegments + ' 段，偏离水平、垂直或 45° 的直线 ' +
      quality.oblique + ' 段，疑似绕行 ' + quality.detours + ' 个网络')
  }
  if (originalStats && model.board && originalStats !== model.board.stats) {
    const final = model.board.stats
    if (originalStats.segments !== final.segments || originalStats.vias !== final.vias) {
      summary.push('- 优化前后走线 ' + originalStats.segments + ' → ' + final.segments + ' 段，过孔 ' + originalStats.vias +
        ' → ' + final.vias + ' 个，线长 ' + originalStats.trackLengthMm + ' → ' + final.trackLengthMm + ' mm')
    }
  }
  if (routingNote) summary.push('- ' + routingNote)
  if (planeSynthesis?.applied) summary.push('- 已重填铜区 ' + planeSynthesis.added.map((zone) => zone.layer + ' ' + zone.net).join('、'))
  if (planeSynthesis?.rejected || planeSynthesis?.error) summary.push('- ' + (planeSynthesis.rejected || planeSynthesis.error))
  if (input.autoPlanes === true && !planeSynthesis?.applied && !planeSynthesis?.rejected && !planeSynthesis?.error) {
    summary.push('- 已跳过自动铺铜。' + (planeSynthesis?.reason || '请检查板形、网络、禁布区与原生检查条件。'))
  }
  const report = deliverable(reportPath, '设计检查报告')
  const productReport = deliverable(productReportPath, '产品形态审查')
  const resultMeta = { ...acceptance, ...checks.summary, erc: checks.erc, drc: checks.drc, boardPath: pcbPath, layout: checks.layout, placement: planned?.metrics }
  if (!acceptance.accepted) {
    const problems = checks.items.filter((i) => i.level !== 'info').slice(0, 6).map((i) => '- ' + i.title + '。' + i.detail)
    const output = ['## 验收未通过，已保留排查草稿', ...summary, '', ...acceptance.blockers.map((text) => '- ' + text),
      ...problems, '草稿位于 ' + relative(dir) + '。请按检查报告修复并复查，禁止投板或上电。'].join('\n')
    return { ok: false, output, resultMeta, durationMs: Date.now() - started, deliverables: [report, productReport].filter(Boolean), deliverable: report }
  }
  let fab = null
  let fabError = ''
  if (input.fabrication !== false) {
    try {
      fab = await exportFabrication({
        workspace, boardFile: pcbPath, projectDir: dir, circuitJson: result.circuitJson, name, includeStep: input.exportStep === true,
        engine: 'kicad',
      })
    } catch (error) {
      fabError = error && error.message ? error.message : String(error)
    }
  }
  const files = [
    deliverable(pcbPath, routing ? 'PCB 布局（优化布线，点击右侧预览）' : 'PCB 布局（自动布线，点击右侧预览）'),
    deliverable(schPath, '原理图（已连接，点击右侧预览）'),
    deliverable(proPath, '工程文件'),
    ...(routing ? [deliverable(routing.reportPath, '布线优化报告')].filter(Boolean) : []),
    ...(fab ? fabDeliverables(fab) : []),
    report, productReport, deliverable(readmePath, '工程说明'),
    ...(lcscBomPath ? [deliverable(lcscBomPath, '立创物料清单')].filter(Boolean) : []),
  ].filter(Boolean)
  const lines = ['## ' + title + ' · 文件检查通过', ...summary]
  if (productAudit.issues.length) lines.splice(1, 0, '- 产品形态审查未通过：' + productAudit.issues.length + ' 项阻断，已保留草稿并禁止制造导出。')
  if (fab) lines.push('- 原生制造文件已导出，包含 ' + fab.counts.gerberFiles + ' 个制板及钻孔文件。')
  if (fab?.assemblySummary) lines.push('- ' + fab.assemblySummary)
  if (fabError) lines.push('- 制造导出失败。' + fabError)
  if (formatUpgrade?.errors?.length) lines.push('- 格式升级提示。' + formatUpgrade.errors.join('，'))
  if (checks.summary.warn) {
    lines.push('- 仍有警告，请逐项复核检查报告。')
    for (const item of checks.items.filter((i) => i.level === 'warn').slice(0, 4)) lines.push('- ' + item.title + '。' + item.detail)
  }
  lines.push('工程位于 ' + relative(dir) + '。投板前仍需按器件手册、负载与板厂工艺进行工程评审。')
  return { ok: !fabError, resultMeta: { ...resultMeta, accepted: !fabError, fabrication: Boolean(fab) },
    output: lines.join('\n'), durationMs: Date.now() - started, deliverables: fabError ? [report] : files, deliverable: fabError ? report : files[0] }
}
