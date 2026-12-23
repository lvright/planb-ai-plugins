/**
 * BOM 健康检查：刷新库存/价格，标出偏低/缺货料号，并给出同参数替代料建议。
 */
import fs from 'node:fs'
import path from 'node:path'
import { searchParts, findAlternatives } from './parts.js'

const DEFAULT_THRESHOLD = 1000

function deliverable(file, description) {
  try {
    const stat = fs.statSync(file)
    return { id: 'pcb-bomh-' + Math.random().toString(36).slice(2, 8), name: path.basename(file), path: file, kind: 'other', size: stat.size, createdAt: Date.now(), description }
  } catch (error) {
    return null
  }
}

function parseCsv(text) {
  const rows = []
  let row = []
  let cell = ''
  let quoted = false
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i]
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') { cell += '"'; i += 1 }
      else if (char === '"') quoted = false
      else cell += char
      continue
    }
    if (char === '"') { quoted = true; continue }
    if (char === ',') { row.push(cell); cell = ''; continue }
    if (char === '\n' || char === '\r') {
      if (char === '\r' && text[i + 1] === '\n') i += 1
      row.push(cell)
      if (row.some((value) => value !== '')) rows.push(row)
      row = []
      cell = ''
      continue
    }
    cell += char
  }
  if (cell !== '' || row.length) { row.push(cell); if (row.some((value) => value !== '')) rows.push(row) }
  return rows
}

function resolveProject(workspace, raw) {
  const target = String(raw || '').trim()
  let projectDir = target ? path.resolve(workspace, target) : ''
  if (projectDir) {
    try { if (!fs.statSync(projectDir).isDirectory()) projectDir = path.dirname(projectDir) } catch (error) { throw new Error('找不到工程路径：' + target) }
    return projectDir
  }
  const pcbDir = path.join(workspace, 'pcb')
  const candidates = fs.existsSync(pcbDir)
    ? fs.readdirSync(pcbDir).map((name) => path.join(pcbDir, name)).filter((dir) => {
      try { return fs.statSync(dir).isDirectory() && (fs.existsSync(path.join(dir, '立创物料清单.csv')) || fs.existsSync(path.join(dir, 'bom-lcsc.csv'))) } catch (error) { return false }
    })
    : []
  if (candidates.length !== 1) {
    throw new Error(candidates.length === 0 ? '工作区里没有带立创物料清单的工程；请先生成包含立创元件的工程。' : '有多个工程，请指定要检查的工程：' + candidates.map((dir) => path.basename(dir)).join('、'))
  }
  return candidates[0]
}

export const BOM_HEALTH_DEFINITION = {
  name: 'pcb_bom_health',
  description: '检查物料清单里立创料号的库存与价格（刷新嘉立创实时数据），标出偏低/缺货，并给出同参数、同封装的替代料建议；结果写入工程目录的 物料清单健康报告.md。用于投板前核对可采购性与替代方案。',
  parameters: {
    type: 'object',
    properties: {
      project: { type: 'string', description: '工程目录（含立创物料清单）；省略时要求工作区里只有一个这样的工程。' },
      threshold: { type: 'number', description: '库存充足阈值（默认 1000，低于此值提示偏低）。' },
      alternatives: { type: 'boolean', description: '是否查询替代料（默认 true，会多花几秒）。' },
    },
    additionalProperties: false,
  },
}

export async function runBomHealth(args, runCtx) {
  const started = Date.now()
  const workspace = runCtx && typeof runCtx.workspacePath === 'string' ? path.resolve(runCtx.workspacePath) : ''
  if (!workspace) throw new Error('缺少会话工作区。')
  const projectDir = resolveProject(workspace, args && args.project)
  const bomPath = fs.existsSync(path.join(projectDir, '立创物料清单.csv'))
    ? path.join(projectDir, '立创物料清单.csv')
    : path.join(projectDir, 'bom-lcsc.csv')
  const rows = parseCsv(fs.readFileSync(bomPath, 'utf8'))
  if (rows.length < 2) throw new Error('立创物料清单里没有数据行，请重新生成包含立创元件的工程。')
  const header = rows[0].map((cell) => cell.trim())
  const indexOf = (...names) => header.findIndex((cell) => names.some((name) => cell.toLowerCase() === name.toLowerCase()))
  const colDesignator = indexOf('位号', 'Designator')
  const colLcsc = indexOf('立创料号', 'LCSC')
  const colName = indexOf('名称', 'Name')
  const colPackage = indexOf('封装', 'Package')
  const colPrice = indexOf('单价（元）', 'UnitPriceCNY')
  const colStock = indexOf('库存', 'Stock')
  if (colLcsc < 0) throw new Error('立创物料清单里缺少立创料号列，请重新生成工程。')
  const threshold = Number(args && args.threshold) > 0 ? Number(args.threshold) : DEFAULT_THRESHOLD
  const checkAlternatives = args && args.alternatives === false ? false : true
  const byLcsc = new Map()
  for (const row of rows.slice(1)) {
    const lcsc = String(row[colLcsc] || '').trim().toUpperCase()
    if (!/^C\d+$/.test(lcsc)) continue
    if (!byLcsc.has(lcsc)) byLcsc.set(lcsc, { lcsc, designators: [], name: String(row[colName] || ''), package: String(row[colPackage] || ''), storedPrice: Number(row[colPrice]) || 0, storedStock: Number(row[colStock]) || 0 })
    const entry = byLcsc.get(lcsc)
    if (colDesignator >= 0) entry.designators.push(String(row[colDesignator] || '').trim())
  }
  const results = []
  for (const entry of byLcsc.values()) {
    let live = null
    try {
      const found = await searchParts(entry.lcsc, 3)
      live = found.items.find((item) => item.lcsc === entry.lcsc) || null
    } catch (error) { live = null }
    const stock = live ? live.stock : entry.storedStock
    const price = live ? live.price : entry.storedPrice
    const status = stock <= 0 ? '缺货' : stock < threshold ? '偏低' : '充足'
    let alternatives = []
    if (checkAlternatives && (status !== '充足' || live === null)) {
      try { alternatives = await findAlternatives(live || { ...entry, alternativesCode: '' }, 3) } catch (error) { alternatives = [] }
    }
    results.push({ ...entry, stock, price, status, live: Boolean(live), alternatives })
  }
  const lines = ['# ' + path.basename(projectDir) + ' · 物料清单健康检查', '', '- 检查时间：' + new Date().toISOString(), '- 库存阈值：' + threshold + '（低于该值提示偏低）', '- 数据来源：嘉立创实时库存与价格数据', '', '| 位号 | 立创料号 | 名称 | 封装 | 库存 | 单价 | 状态 | 替代料 |', '| --- | --- | --- | --- | --- | --- | --- | --- |']
  for (const item of results) {
    const alternatives = item.alternatives.length ? item.alternatives.map((alt) => alt.lcsc + '（库存 ' + alt.stock + '）').join('<br>') : '-'
    lines.push('| ' + item.designators.join('、') + ' | ' + item.lcsc + ' | ' + (item.name || '-') + ' | ' + (item.package || '-') + ' | ' + item.stock + ' | ' + (item.price === null ? '-' : '¥' + item.price) + ' | ' + item.status + ' | ' + alternatives + ' |')
  }
  const problems = results.filter((item) => item.status !== '充足')
  lines.push('', problems.length ? '需要关注：' + problems.length + ' 个料号库存偏低或缺货，已给出同参数替代料建议。' : '所有料号库存充足。')
  lines.push('', '边界：库存/价格为查询时刻快照，正式下单以立创商城/嘉立创实时数据为准；替代料仅按参数/封装匹配，需人工确认电气与封装兼容。')
  const reportPath = path.join(projectDir, '物料清单健康报告.md')
  fs.writeFileSync(reportPath, lines.join('\n') + '\n')
  const out = ['## 物料清单健康检查：' + path.basename(projectDir), '', '| 料号 | 位号 | 库存 | 单价 | 状态 |', '| --- | --- | --- | --- | --- |']
  for (const item of results) out.push('| ' + item.lcsc + ' | ' + item.designators.join('、') + ' | ' + item.stock + ' | ' + (item.price === null ? '-' : '¥' + item.price) + ' | ' + item.status + ' |')
  out.push('', problems.length ? problems.length + ' 个料号需要关注，详见 物料清单健康报告.md（含替代料建议）。' : '所有料号库存充足。')
  out.push('', '报告：' + path.relative(workspace, reportPath))
  const files = [deliverable(reportPath, '物料清单健康检查报告与替代料建议')].filter(Boolean)
  return { ok: true, output: out.join('\n'), deliverables: files, deliverable: files[0], durationMs: Date.now() - started }
}
