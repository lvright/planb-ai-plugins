/**
 * eprj3 导出工具：把工作区里的 tscircuit 电路工程（circuit.json）导出为立创EDA专业版
 * 的 .eprj3 文件夹工程；不要求安装桌面客户端，原理图与 PCB 由内置官方构建器写出。
 */
import fs from 'node:fs'
import path from 'node:path'
import { buildEprj3Project } from './write.js'
import { loadProjectModel, resolveProjectTarget } from '../model.js'

const OUTPUT_ROOT = path.join('pcb', 'eprj3')
const MAX_CIRCUIT_BYTES = 32 * 1024 * 1024

function workspaceOf(runCtx) {
  const workspace = runCtx && typeof runCtx.workspacePath === 'string' ? runCtx.workspacePath : ''
  if (!workspace) throw new Error('缺少会话工作区，无法导出工程。')
  return path.resolve(workspace)
}

function inside(workspace, target) {
  const relative = path.relative(workspace, target)
  return relative === '' || (!relative.startsWith('..') && !path.isAbsolute(relative))
}

function listCircuitProjects(workspace) {
  const found = []
  const pending = [{ dir: workspace, depth: 0 }]
  while (pending.length) {
    const current = pending.pop()
    let entries
    try {
      entries = fs.readdirSync(current.dir, { withFileTypes: true })
    } catch {
      continue
    }
    for (const entry of entries) {
      if (entry.name.startsWith('.') || entry.name === 'node_modules') continue
      const full = path.join(current.dir, entry.name)
      if (entry.isDirectory() && current.depth < 5) {
        pending.push({ dir: full, depth: current.depth + 1 })
        continue
      }
      if (entry.isFile() && entry.name === 'circuit.json') {
        found.push({ name: path.basename(current.dir), dir: current.dir, file: full })
      }
    }
  }
  found.sort((left, right) => (left.name < right.name ? -1 : left.name > right.name ? 1 : 0))
  return found
}

function resolveSource(workspace, arg) {
  const candidates = listCircuitProjects(workspace)
  const raw = String(arg || '').trim()
  if (!raw) {
    if (candidates.length === 1) return candidates[0]
    if (!candidates.length) {
      throw new Error('工作区里没有找到可导出的电路工程。请先用电路生成工具生成工程，或把生成好的电路工程放进工作区。')
    }
    throw new Error('工作区里有多个可导出的电路工程，请指定要导出的工程：' + candidates.map((item) => item.name).join('、'))
  }
  const absolute = path.isAbsolute(raw) ? path.resolve(raw) : path.resolve(workspace, raw)
  if (fs.existsSync(absolute) && fs.statSync(absolute).isFile()) {
    if (path.basename(absolute) !== 'circuit.json') {
      throw new Error('只支持由电路生成工具生成的工程；KiCad 原生工程请先用电路生成工具重新生成。')
    }
    return { name: path.basename(path.dirname(absolute)), dir: path.dirname(absolute), file: absolute }
  }
  const direct = path.join(absolute, 'circuit.json')
  if (fs.existsSync(direct)) return { name: path.basename(absolute), dir: absolute, file: direct }
  const byName = candidates.find((item) => item.name === raw || item.dir === absolute)
  if (byName) return byName
  throw new Error('找不到可导出的电路工程：' + raw)
}

/** 从工程目录里的 .kicad_pcb 取回灌后的走线/过孔（pcb_route 的结果只写在这里）。 */
function readKicadRouting(dir) {
  let file = ''
  try {
    file = fs.readdirSync(dir).find((name) => name.toLowerCase().endsWith('.kicad_pcb')) || ''
  } catch {
    return null
  }
  if (!file) return null
  let model
  try {
    model = loadProjectModel(resolveProjectTarget(dir, path.join(dir, file)), {})
  } catch {
    return null
  }
  if (!model || !model.board || !model.board.bbox) return null
  const bbox = model.board.bbox
  if (!(Number(bbox.w) > 0) || !(Number(bbox.h) > 0)) return null
  // KiCad 板框不一定从 (0,0) 起（生成器会放在 80/85 一带），换算到板内坐标。
  const originX = Number(bbox.x) || 0
  const originY = Number(bbox.y) || 0
  const toMil = (value) => value / 0.0254
  const xOf = (value) => (value - originX) / 0.0254
  const yOf = (value) => (originY + Number(bbox.h) - value) / 0.0254
  const layerIdOf = (layer) => {
    if (layer === 'F.Cu') return 1
    if (layer === 'B.Cu') return 2
    const inner = /^In(\d+)\.Cu$/.exec(String(layer || ''))
    return inner ? 14 + Number(inner[1]) : 0
  }
  const tracks = []
  const vias = []
  for (const item of model.pcb.items || []) {
    if (item.t === 'line' && item.cap === 'round' && item.net) {
      const layer = layerIdOf(item.layer)
      if (!layer) continue
      tracks.push({ net: item.net, layer, width: toMil(item.width), points: [[xOf(item.x1), yOf(item.y1)], [xOf(item.x2), yOf(item.y2)]] })
      continue
    }
    if (item.t === 'via' && item.net) {
      vias.push({ net: item.net, at: [xOf(item.x), yOf(item.y)], diameter: toMil(item.size), drill: toMil(item.drill) })
    }
  }
  if (!tracks.length) return null
  return { tracks, vias, pins: model.pcb.pins || [] }
}

function safeName(value, fallback) {
  const text = String(value || '').normalize('NFKC').replace(/[^\p{L}\p{N}._-]+/gu, '-').replace(/^-+|-+$/g, '')
  return (text || fallback).slice(0, 64)
}

function formatReport(result) {
  const report = result.report || {}
  const stats = result.stats || {}
  const validation = result.validation || { errors: [], warnings: [] }
  const errors = Array.isArray(validation.errors) ? validation.errors : []
  const warnings = Array.isArray(validation.warnings) ? validation.warnings : []
  const drc = report.drc || {}
  const lint = report.lint || {}
  const netcheck = report.netcheck || {}
  const lines = [
    '# 立创EDA 专业版工程说明',
    '',
    '- 工程：' + result.name,
    '- 输出目录：' + path.basename(result.outDir),
    '',
    '## 生成结果',
    '',
    '- 器件：' + (stats.parts || 0) + ' 个；PCB 走线 ' + (stats.tracks || 0) + ' 段；过孔 ' + (stats.vias || 0) + ' 个；原理图导线 ' + (stats.wires || 0) + ' 段',
    '',
    '## 检查结果',
    '',
    '- 格式校验：' + (errors.length ? '发现 ' + errors.length + ' 项需要处理的问题' : '通过') + (warnings.length ? '；另有 ' + warnings.length + ' 项提示' : ''),
  ]
  if (Number.isFinite(lint.score)) lines.push('- 布局评分：' + lint.score + ' / 100')
  if (Number.isFinite(drc.score)) lines.push('- 设计规则评分：' + drc.score + ' / 100' + (Number.isFinite(drc.errors) && drc.errors > 0 ? '（存在 ' + drc.errors + ' 项错误，投板前需修正）' : ''))
  if (typeof netcheck.match === 'boolean') lines.push('- 图板网络一致性：' + (netcheck.match ? '一致' : '存在差异，需复核'))
  if (Array.isArray(drc.findings) && drc.findings.length) lines.push('- 设计规则检查共记录 ' + drc.findings.length + ' 项发现，返回工作台可查看明细。')
  lines.push('', '## 使用说明', '', '- 在立创EDA 专业版中打开工程文件即可查看原理图与 PCB。', '- 原理图按网格摆放器件并用网络名短导线连接；PCB 沿用生成时的布局与走线。', '- 投板前请在立创EDA 专业版中复核设计规则检查结果与制造文件。', '')
  return lines.join('\n')
}

export const EPRJ3_DEFINITION = {
  name: 'pcb_eprj3_export',
  description: '把工作区里生成的电路工程导出为立创EDA 专业版工程：原理图（网格摆放器件并用网络名短导线连接）与 PCB（沿用器件布局，走线/过孔优先使用工程里已经优化过的结果）由内置构建器写出，产物写到 <工作区>/pcb/eprj3/<名字>/，并附 <名字>-立创工程说明.md；可在立创EDA 专业版直接打开，不需要安装桌面客户端。需要立创EDA 专业版工程时优先用本工具；只需要 KiCad 工程时用 pcb_circuit_generate。',
  parameters: {
    type: 'object',
    properties: {
      project: { type: 'string', description: '可选：可导出的电路工程目录（相对工作区或工作区内绝对路径）；省略时要求工作区里只有一个可导出工程。' },
      name: { type: 'string', description: '输出工程名（目录名与工程文件名，建议用中文命名），默认沿用源工程名。' },
      strict: { type: 'boolean', description: '可选：严格模式，设计检查不通过就停止导出；默认只把提示写进说明。' },
      preferRouted: { type: 'boolean', description: '可选：默认优先沿用工程里已经优化过的走线；设为 false 则使用生成时的自动布线。' },
      allowDrc: { type: 'boolean', description: '可选：走线有 DRC 问题时仍导出，并把发现写进说明；默认发现问题就停止导出。' },
    },
    additionalProperties: false,
  },
}

export async function runEprj3Export(args, runCtx, settings = {}) {
  const started = Date.now()
  const workspace = workspaceOf(runCtx)
  const input = args && typeof args === 'object' ? args : {}
  const source = resolveSource(workspace, input.project)
  const stat = fs.statSync(source.file)
  if (stat.size > MAX_CIRCUIT_BYTES) throw new Error('工程电路数据超过 ' + (MAX_CIRCUIT_BYTES / 1024 / 1024) + ' MB，已拒绝导出。')
  let circuit
  try {
    circuit = JSON.parse(fs.readFileSync(source.file, 'utf8'))
  } catch (error) {
    throw new Error('工程电路数据无法读取，请重新生成工程后再导出。')
  }
  const name = safeName(input.name || source.name, '电路板工程')
  const outDir = path.join(workspace, OUTPUT_ROOT, name)
  if (!inside(workspace, outDir)) throw new Error('输出目录越出当前工作区，已拒绝写入。')

  const routing = input.preferRouted === false ? null : readKicadRouting(source.dir)
  const result = buildEprj3Project({
    circuit,
    outDir,
    name,
    routing,
    allowErc: true,
    allowDrc: input.allowDrc === true,
    strict: input.strict === true,
  })

  let model = null
  try {
    const target = resolveProjectTarget(workspace, result.indexFile)
    model = loadProjectModel(target, {
      currency: settings.currency || 'CNY',
      qty: settings.defaultQuantity || 10,
      minTraceWidthMm: settings.minTraceWidthMm,
      minDrillMm: settings.minDrillMm,
      maxBoardMm: settings.maxBoardMm,
    })
  } catch {
    model = null
  }

  const reportName = name + '-立创工程说明.md'
  const reportFile = path.join(outDir, reportName)
  fs.writeFileSync(reportFile, formatReport(result), 'utf8')

  const validation = result.validation || { errors: [], warnings: [] }
  const report = result.report || {}
  const lines = ['## 立创EDA 专业版工程已生成：' + (model && model.project.title ? model.project.title : name), '']
  if (model && model.board && model.board.bbox) {
    lines.push('- 板框：' + model.board.bbox.w.toFixed(2) + ' × ' + model.board.bbox.h.toFixed(2) + ' mm，' + model.board.copperLayerCount + ' 层铜')
    lines.push('- 器件：' + model.pcb.footprints.length + ' 个；网络：' + model.pcb.nets.length + ' 个；走线：' + model.board.stats.segments + ' 段；过孔：' + model.board.stats.vias + ' 个')
    if (model.bom && model.bom.totals) lines.push('- BOM：' + model.bom.totals.lines + ' 行 / ' + model.bom.totals.components + ' 件')
  }
  const scores = []
  if (report.lint && Number.isFinite(report.lint.score)) scores.push('布局评分 ' + report.lint.score + '/100')
  if (report.drc && Number.isFinite(report.drc.score)) scores.push('设计规则评分 ' + report.drc.score + '/100')
  if (report.netcheck && typeof report.netcheck.match === 'boolean') scores.push('图板网络' + (report.netcheck.match ? '一致' : '不一致'))
  scores.push('格式校验' + (validation.errors.length ? '发现 ' + validation.errors.length + ' 项问题' : '通过'))
  lines.push('- 校验：' + scores.join('，'))
  const drcErrors = report.drc && Number.isFinite(report.drc.errors) ? report.drc.errors : 0
  if (drcErrors > 0) lines.push('- 注意：DRC 仍有 ' + drcErrors + ' 项错误（已选择带检查提示导出），投板前必须修正或重新布线；明细见立创工程说明。')
  const findings = report.drc && Array.isArray(report.drc.findings) ? report.drc.findings : []
  const floatingPadHits = findings.filter((item) => /pad\s+\S+\s+\(\)/.test(String(item && item.msg)))
  if (floatingPadHits.length) {
    lines.push('- 其中 ' + floatingPadHits.length + ' 处是走线压到「不属于任何网络」的焊盘（连接器机械/外壳焊盘等），属于设计数据问题，需在 EDA 里改网络或移开走线。')
  }
  lines.push('- 产物：' + path.relative(workspace, result.indexFile).split(path.sep).join('/'))
  lines.push('', '原理图按网格摆放器件并用网络名短导线连接（同名网络按标签相连），PCB 沿用生成时的布局与走线；DRC 为本地简化规则，投板前仍需在立创EDA 专业版里复核制造文件。')

  const deliverables = [
    { id: 'pcb-eprj3-' + Math.random().toString(36).slice(2, 8), name: path.basename(result.indexFile), path: result.indexFile, kind: 'other', size: (fs.existsSync(result.indexFile) ? fs.statSync(result.indexFile).size : 0), createdAt: Date.now(), description: '立创EDA 专业版工程文件' },
    { id: 'pcb-eprj3-report-' + Math.random().toString(36).slice(2, 8), name: reportName, path: reportFile, kind: 'markdown', size: fs.statSync(reportFile).size, createdAt: Date.now(), description: '立创工程说明（生成结果与检查结果）' },
  ]
  return {
    ok: true,
    output: lines.join('\n'),
    durationMs: Date.now() - started,
    deliverables,
    deliverable: deliverables[0],
  }
}
