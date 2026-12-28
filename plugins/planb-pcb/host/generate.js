/**
 * PCB 工程生成工具：把对话里的参数化方案写成原生 .kicad_pro / .kicad_pcb / .kicad_sch，
 * 并在生成后立刻回读一遍做自检。写盘位置限定在当前会话工作区的 pcb/<名字>/。
 *
 * 参数与规则在 design.js（规范化与自动布局）、kicad-write.js（序列化）里，这里只负责
 * 工具定义、占位器件兜底、文件写出与交付描述。
 */
import fs from 'node:fs'
import path from 'node:path'
import { normalizeDesign } from './design.js'
import { serializePcb, serializeSch, serializePro } from './kicad-write.js'
import { loadProjectModel, resolveProjectTarget } from './model.js'
import { upgradeKiCadFormats } from './format-upgrade.js'
import { alignGeneratedProjectRules } from './project-rules.js'
import { productIntentMarkdown, productIntentPreflight } from './product-intent.js'

const OUTPUT_ROOT = 'pcb'

export const GENERATE_DEFINITION = {
  name: 'pcb_project_generate',
  description: '生成可预览的 PCB 工程骨架：按参数写出 KiCad 工程（板框、铜层数、板厚、占位器件、安装孔、分区框图、网络），产物写到工作区 pcb/<名字>/。文件点击后可在右侧预览 PCB 布局、原理图、层叠、BOM、网络、检查与报价。生成的是骨架（占位封装、未布线、原理图未连网络），正式设计需在 EDA 工具里补全。仅在用户明确要求板框或占位骨架时使用。需要真实连线和自动布局布线时请用 pcb_circuit_generate。',
  parameters: {
    type: 'object',
    properties: {
      name: { type: 'string', description: '工程名（用作目录名与工程文件名，建议用中文命名），默认 电路板工程。' },
      title: { type: 'string', description: '工程标题。' },
      product: {
        type: 'object',
        description: '产品形态和机械约束。佩戴类产品必须声明真实外形、机械包络、电池、充电和外壳接口；当前骨架生成器不支持非矩形板框，会在生成前阻断。',
        properties: {
          class: { type: 'string', enum: ['generic', 'ring', 'wearable', 'watch', 'earable', 'handheld', 'module', 'development'] },
          formFactor: { type: 'string' },
          architecture: { type: 'string' },
          boardShape: { type: 'string' },
          charging: { type: 'string' },
          humanUse: { type: 'string' },
          allowButtons: { type: 'boolean' },
          allowHeaders: { type: 'boolean' },
          allowTestpoints: { type: 'boolean' },
          allowThroughHole: { type: 'boolean' },
          requireBattery: { type: 'boolean' },
          requireChargingInterface: { type: 'boolean' },
          requireSensorWindow: { type: 'boolean' },
          requireEnclosure: { type: 'boolean' },
          sensorWindow: { type: 'string' },
          batteryType: { type: 'string' },
          batteryCapacityMah: { type: 'number' },
          openings: { type: 'array', items: { type: 'string' } },
          envelope: { type: 'object', properties: { maxWidthMm: { type: 'number' }, maxHeightMm: { type: 'number' }, maxThicknessMm: { type: 'number' } }, additionalProperties: false },
        },
        additionalProperties: false,
      },
      width: { type: 'number', description: '板宽 mm（10–1200）。' },
      height: { type: 'number', description: '板高 mm（10–1200）。' },
      layers: { type: 'number', description: '铜层数 2/4/6，默认 2。' },
      thickness: { type: 'number', description: '板厚 mm（0.4–3.2），默认 1.6。' },
      components: {
        type: 'array',
        description: '器件清单；省略且提供 blocks 时自动生成占位器件。',
        items: {
          type: 'object',
          properties: {
            ref: { type: 'string', description: '位号，如 U1 / C1。' },
            value: { type: 'string', description: '值，如 10uF。' },
            package: { type: 'string', enum: ['passive', 'ic', 'hole'], description: '占位封装：passive（2 焊盘）/ ic（pins 个焊盘）/ hole。' },
            pins: { type: 'number', description: 'ic 引脚数，默认 8，上限 64。' },
            footprint: { type: 'string', description: '封装库标识，默认 planb:Passive / planb:ICn。' },
            side: { type: 'string', enum: ['top', 'bottom'], description: '器件面，默认 top。' },
            x: { type: 'number', description: '中心 X mm；省略时自动布局。' },
            y: { type: 'number', description: '中心 Y mm；省略时自动布局。' },
            rotation: { type: 'number', description: '旋转角度，默认 0。' },
            block: { type: 'string', description: '所属功能分区名。' },
          },
          additionalProperties: false,
        },
      },
      blocks: {
        type: 'array',
        description: '功能分区框（丝印虚线 + 名称），如 POWER / CONTROL / IO；省略 components 时按分区生成占位器件。',
        items: {
          type: 'object',
          properties: { name: { type: 'string' }, x: { type: 'number' }, y: { type: 'number' }, w: { type: 'number' }, h: { type: 'number' } },
          additionalProperties: false,
        },
      },
      mountingHoles: {
        type: 'array',
        description: '安装孔。',
        items: {
          type: 'object',
          properties: { ref: { type: 'string' }, x: { type: 'number' }, y: { type: 'number' }, drill: { type: 'number' } },
          additionalProperties: false,
        },
      },
      nets: {
        type: 'array',
        description: '显式网络连接（可选，pins 用 REF.PIN 表示）；不给时每个焊盘自动生成单端网络，便于预览与检查。',
        items: {
          type: 'object',
          properties: { name: { type: 'string' }, pins: { type: 'array', items: { type: 'string' } } },
          additionalProperties: false,
        },
      },
      notes: { type: 'string', description: '设计说明，会写进生成目录的工程说明。' },
      formatUpgrade: { type: 'boolean', description: '默认 true：本机找到 KiCad CLI 时，把生成文件升级为当前 KiCad 最新格式。' },
    },
    required: ['width', 'height'],
    additionalProperties: false,
  },
}

function placeholderComponents(blocks) {
  const list = []
  blocks.forEach((block, index) => {
    const n = index + 1
    const name = String(block.name || 'BLOCK ' + n)
    list.push({ ref: 'U' + n, value: name + ' 主芯片（占位）', package: 'ic', pins: 8, block: name })
    list.push({ ref: 'C' + n, value: '10uF（占位）', package: 'passive', block: name })
    list.push({ ref: 'R' + n, value: '10k（占位）', package: 'passive', block: name })
  })
  return list
}

function safeName(value, fallback) {
  const text = String(value || '').normalize('NFKC').replace(/[^\p{L}\p{N}._-]+/gu, '-').replace(/^-+|-+$/g, '')
  return (text || fallback).slice(0, 64)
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

function generatedReadme(design, input) {
  const lines = [
    '# ' + design.title + ' · PCB 工程骨架',
    '',
    '由 iuniva PCB 工程插件生成（' + new Date().toISOString() + '）。',
    '',
    '- 板框：' + design.board.width + ' × ' + design.board.height + ' mm，' + design.board.layers + ' 层铜，板厚 ' + design.board.thickness + ' mm',
    '- 器件：' + design.components.length + ' 个；网络：' + design.nets.length + ' 个；分区：' + (design.blocks.length ? design.blocks.map((block) => block.name).join(' / ') : '无'),
    '- 占位模式：' + (input.placeholder ? '是（按分区自动生成占位器件）' : '否'),
    '',
    '## 能力边界',
    '',
    '- 这是工程骨架：封装为占位几何，走线未布，原理图未连网络；不能直接投板制造。',
    '- 请在 EDA 工具里补全真实封装、连线、设计规则与 ERC/DRC，再交给制造环节。',
    '- 预览与报告数据来自插件对原生文件的只读解析。',
    '',
  ]
  if (design.notes) lines.push('## 说明', '', design.notes, '')
  if (Array.isArray(design.warnings) && design.warnings.length) {
    lines.push('## 生成提示', '')
    for (const warning of design.warnings) lines.push('- ' + warning)
    lines.push('')
  }
  return lines.join('\n')
}

/**
 * 执行生成：返回工具输出与交付物。
 * @param {Record<string, unknown>} args 工具参数
 * @param {{ workspacePath?: string }} [runCtx]
 * @param {Record<string, unknown>} [settings] 插件配置
 */
export async function runGenerate(args, runCtx, settings = {}) {
  const started = Date.now()
  const workspace = runCtx && typeof runCtx.workspacePath === 'string' ? path.resolve(runCtx.workspacePath) : ''
  if (!workspace) throw new Error('缺少会话工作区，无法写入生成的工程。')
  const input = { ...(args && typeof args === 'object' ? args : {}) }
  const blocks = Array.isArray(input.blocks) ? input.blocks.filter((block) => block && Number(block.w) > 0 && Number(block.h) > 0) : []
  const hasComponents = Array.isArray(input.components) && input.components.length > 0
  if (!hasComponents) {
    if (!blocks.length) {
      throw new Error('生成 PCB 需要 components（器件清单），或者给 blocks（功能分区）让工具生成占位器件；至少提供板框尺寸与其中之一。')
    }
    input.components = placeholderComponents(blocks)
    input.placeholder = true
    if (!input.title) input.title = 'PCB 骨架（' + blocks.map((block) => String(block.name || '')).filter(Boolean).join(' / ') + '）'
  }
  const productAudit = productIntentPreflight(input)
  if (productAudit.issues.length) {
    throw new Error('产品形态约束未满足，未生成 PCB：' + productAudit.issues.map((item) => item.title + '：' + item.detail).join('；'))
  }
  const design = normalizeDesign(input)
  const name = safeName(design.name, '电路板工程')
  const dir = path.join(workspace, OUTPUT_ROOT, name)
  fs.mkdirSync(dir, { recursive: true })
  const proPath = path.join(dir, name + '.kicad_pro')
  const pcbPath = path.join(dir, name + '.kicad_pcb')
  const schPath = path.join(dir, name + '.kicad_sch')
  fs.writeFileSync(proPath, serializePro(design), 'utf8')
  alignGeneratedProjectRules(proPath, settings)
  fs.writeFileSync(pcbPath, serializePcb(design), 'utf8')
  fs.writeFileSync(schPath, serializeSch(design), 'utf8')
  const readmePath = path.join(dir, '工程说明.md')
  fs.writeFileSync(readmePath, generatedReadme(design, input), 'utf8')
  const productReportPath = path.join(dir, '产品形态审查.md')
  fs.writeFileSync(productReportPath, productIntentMarkdown(productAudit), 'utf8')

  let formatUpgrade = null
  if (input.formatUpgrade !== false) formatUpgrade = await upgradeKiCadFormats({ workspace, boardFile: pcbPath, schematicFile: schPath })

  let roundTrip = null
  let roundTripError = ''
  try {
    roundTrip = loadProjectModel(resolveProjectTarget(dir, proPath), {
      currency: settings.currency,
      qty: settings.defaultQuantity,
      layers: settings.defaultLayers,
      minTraceWidthMm: settings.minTraceWidthMm,
      minDrillMm: settings.minDrillMm,
      minClearanceMm: settings.minClearanceMm,
      minViaPadClearanceMm: settings.minViaPadClearanceMm,
      minTracePadClearanceMm: settings.minTracePadClearanceMm,
      connectorReworkClearanceMm: settings.connectorReworkClearanceMm,
      minAnnularRingMm: settings.minAnnularRingMm,
      minEdgeClearanceMm: settings.minEdgeClearanceMm,
      assemblyProfile: settings.assemblyProfile,
      maxBoardMm: settings.maxBoardMm,
    })
  } catch (error) {
    roundTripError = error && error.message ? error.message : String(error)
  }

  const relative = (file) => path.relative(workspace, file).split(path.sep).join('/')
  const files = [
    deliverable(pcbPath, 'PCB 布局（点击右侧预览）'),
    deliverable(schPath, '原理图（点击右侧预览）'),
    deliverable(proPath, '工程文件'),
    deliverable(productReportPath, '产品形态审查'),
    deliverable(readmePath, '工程说明与假设'),
  ].filter(Boolean)
  const lines = [
    '## PCB 工程已生成：' + design.title,
    '',
    '- 板框：' + design.board.width + ' × ' + design.board.height + ' mm，' + design.board.layers + ' 层铜，板厚 ' + design.board.thickness + ' mm',
    '- 器件：' + design.components.length + ' 个' + (input.placeholder ? '（占位）' : '') + '；网络：' + design.nets.length + ' 个；分区：' + (design.blocks.length ? design.blocks.map((block) => block.name).join(' / ') : '无'),
    '- 目录：' + relative(dir) + '/',
    '  - ' + relative(pcbPath) + ' — PCB 布局，点击在右侧预览',
    '  - ' + relative(schPath) + ' — 原理图，点击在右侧预览',
    '  - ' + relative(proPath) + ' — 工程文件',
    '  - ' + relative(productReportPath) + ' — 产品形态审查',
    '',
    '口径：生成的是工程骨架——占位封装、未布线、原理图未连网络；正式设计需在 EDA 工具里补全封装、连线与规则检查后再制造。',
  ]
  if (roundTrip) {
    const bbox = (roundTrip.board && roundTrip.board.bbox) || { w: 0, h: 0 }
    lines.push('自检：重新解析成功（板框 ' + bbox.w + ' × ' + bbox.h + ' mm，器件 ' + (roundTrip.board ? roundTrip.board.stats.footprints : 0) + '，物料清单 ' + ((roundTrip.bom && roundTrip.bom.totals.lines) || 0) + ' 行）。')
  } else if (roundTripError) {
    lines.push('自检警告：生成后的工程回读未通过，请在预览中确认文件是否完整。')
  }
  if (formatUpgrade && formatUpgrade.upgraded && formatUpgrade.upgraded.length) lines.push('KiCad 文件格式：已升级到本机最新格式，打开时不再提示旧版本。')
  else if (formatUpgrade && formatUpgrade.errors && formatUpgrade.errors.length) lines.push('KiCad 文件格式升级未完成：' + formatUpgrade.errors.join('；'))
  return {
    ok: true,
    output: lines.join('\n'),
    durationMs: Date.now() - started,
    deliverables: files,
    deliverable: files[0],
  }
}
