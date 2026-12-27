/**
 * 报告与表格输出：把 PcbProjectModel 变成 Markdown / CSV 文本。
 *
 * 纯函数，不碰文件系统；文件名与目录由宿主入口决定。所有数字统一保留合理位数，
 * 报告里必须带数据来源、口径与能力边界，便于在对话里直接交付。
 */

function round(value, digits = 2) {
  const factor = 10 ** digits
  return Math.round((Number(value) || 0) * factor) / factor
}

function fmt(value, digits = 2) {
  return String(round(value, digits))
}

function fmtBytes(bytes) {
  const size = Number(bytes) || 0
  if (size < 1024) return size + ' B'
  if (size < 1024 * 1024) return (size / 1024).toFixed(1) + ' KB'
  return (size / (1024 * 1024)).toFixed(1) + ' MB'
}

function csvCell(value) {
  const text = value === null || value === undefined ? '' : String(value)
  return /[",\n\r]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text
}

/** 行列数据转 CSV 文本（UTF-8 带 BOM，便于 Excel 直接打开中文）。 */
export function toCsv(headers, rows) {
  const lines = [headers.map(csvCell).join(',')]
  for (const row of rows || []) lines.push((row || []).map(csvCell).join(','))
  return '\uFEFF' + lines.join('\r\n') + '\r\n'
}

/** 工程摘要（对话里直接给人看的一段 Markdown）。 */
export function summaryText(model) {
  if (!model || !model.project) return '没有可用的工程数据。'
  const project = model.project
  const board = model.board || {}
  const stats = board.stats || {}
  const bbox = board.bbox || {}
  const bom = model.bom || { totals: {} }
  const checks = (model.checks && model.checks.summary) || {}
  const lines = [
    '## ' + (project.title || project.name),
    '',
    '- 板框：' + fmt(bbox.w) + ' × ' + fmt(bbox.h) + ' mm，面积约 ' + fmt(board.areaMm2, 0) + ' mm²，闭合' + (board.outlineClosed ? '通过' : '未通过'),
    '- 层数：' + (board.copperLayerCount || 0) + ' 层铜，板厚 ' + fmt(board.thicknessMm) + ' mm',
    '- 器件：' + (stats.componentCount || 0) + ' 个 / 焊盘 ' + (stats.pads || 0) + ' 个 / 网络 ' + (stats.nets || 0) + ' 个',
    '- 走线：' + (stats.segments || 0) + ' 段，总长约 ' + fmt(stats.trackLengthMm, 1) + ' mm；过孔 ' + (stats.vias || 0) + ' 个',
    '- 物料清单：' + ((bom.totals && bom.totals.lines) || 0) + ' 行 / ' + ((bom.totals && bom.totals.components) || 0) + ' 件（不贴装 ' + ((bom.totals && bom.totals.dnp) || 0) + ' 件）',
    '- 检查：错误 ' + (checks.error || 0) + ' 项 / 警告 ' + (checks.warn || 0) + ' 项 / 提示 ' + (checks.info || 0) + ' 项',
  ]
  if (model.quote && typeof model.quote.total === 'number') {
    lines.push('- 报价估算：' + model.quote.currency + ' ' + fmt(model.quote.total) + '（单片 ' + fmt(model.quote.unitPrice) + '，' + (model.quote.inputs ? model.quote.inputs.qty : '?') + ' 片）')
  }
  const warnings = project.warnings || []
  if (warnings.length) {
    lines.push('', '解析提示：')
    for (const warning of warnings.slice(0, 8)) lines.push('- ' + warning)
    if (warnings.length > 8) lines.push('- 其余 ' + (warnings.length - 8) + ' 条请在检查结果中查看')
  }
  return lines.filter(Boolean).join('\n')
}

/** 完整工程报告（report.md）。 */
export function projectReport(model) {
  const project = (model && model.project) || {}
  const board = (model && model.board) || {}
  const stats = board.stats || {}
  const bbox = board.bbox || {}
  const pcb = (model && model.pcb) || {}
  const checks = (model && model.checks) || { items: [] }
  const quote = model && model.quote
  const lines = [
    '# ' + (project.title || project.name || 'PCB 工程') + ' · 工程报告',
    '',
    '> 由 iuniva PCB 工程插件生成；数据来自原生工程文件解析，只读，不修改设计。',
    '',
    '## 1. 工程信息',
    '',
    '| 项 | 值 |',
    '| --- | --- |',
    '| 工程名 | ' + (project.name || '-') + ' |',
    '| 标题 | ' + (project.title || '-') + ' |',
    '',
    '## 2. 板级参数',
    '',
    '| 项 | 值 |',
    '| --- | --- |',
    '| 板框尺寸 | ' + fmt(bbox.w) + ' × ' + fmt(bbox.h) + ' mm |',
    '| 板框面积（外接矩形） | ' + fmt(board.areaMm2, 0) + ' mm² |',
    '| 板框闭合 | ' + (board.outlineClosed ? '是' : '否') + ' |',
    '| 铜层数 | ' + (board.copperLayerCount || 0) + ' |',
    '| 板厚 | ' + fmt(board.thicknessMm) + ' mm |',
    '| 器件 / 焊盘 / 网络 | ' + (stats.componentCount || 0) + ' / ' + (stats.pads || 0) + ' / ' + (stats.nets || 0) + ' |',
    '| 走线段数 / 总长 | ' + (stats.segments || 0) + ' / ' + fmt(stats.trackLengthMm, 1) + ' mm |',
    '| 过孔 / 钻孔 | ' + (stats.vias || 0) + ' / ' + (stats.drillCount || 0) + ' |',
    '',
    '## 3. 设计检查',
    '',
  ]
  const items = Array.isArray(checks.items) ? checks.items : []
  if (!items.length) lines.push('未发现问题。')
  else {
    const levels = [['error', '错误'], ['warn', '警告'], ['info', '提示']]
    for (const [level, label] of levels) {
      const subset = items.filter((item) => item.level === level)
      lines.push('### ' + label + '（' + subset.length + '）', '')
      if (!subset.length) lines.push('无。', '')
      else {
        for (const item of subset) lines.push('- **' + item.title + '**：' + item.detail + (item.refs && item.refs.length ? '（' + item.refs.join('、') + '）' : ''))
        lines.push('')
      }
    }
  }
  if (quote && typeof quote.total === 'number') {
    lines.push('## 4. 报价估算', '', '合计 ' + quote.currency + ' ' + fmt(quote.total) + '，单片 ' + fmt(quote.unitPrice) + '。', '')
    lines.push('规则化工程估算，正式报价以厂商询价为准。', '')
  }
  const warnings = (project.warnings || []).concat(board.warnings || [])
  if (warnings.length) {
    lines.push('## 解析提示', '')
    for (const warning of warnings) lines.push('- ' + warning)
    lines.push('')
  }
  lines.push('## 能力边界', '', '- 只读分析：不修改原生工程文件，不做编辑、自动布线或 Gerber 输出。', '- 检查项是规则化核查，不等价于完整 DRC/ERC。', '- 铺铜按轮廓或已保存填充多边形渲染，不重算孤岛与热焊盘。', '')
  return lines.join('\n')
}

/** 网络表 Markdown。 */
export function netlistMarkdown(model) {
  const nets = (model && model.nets) || []
  const project = (model && model.project) || {}
  const lines = ['# ' + (project.title || project.name || 'PCB 工程') + ' · 网络表', '', '共 ' + nets.length + ' 个网络（来自 PCB 网络与焊盘归属）。', '']
  if (!nets.length) return lines.join('\n')
  const sorted = nets.slice().sort((a, b) => (b.pinCount || 0) - (a.pinCount || 0))
  for (const net of sorted) {
    lines.push('## ' + net.name + '（' + (net.pinCount || 0) + ' 个焊盘）', '')
    const pins = (net.pins || []).slice(0, 200)
    for (const pin of pins) lines.push('- ' + (pin.ref || '?') + '.' + (pin.pin || '?'))
    if ((net.pins || []).length > pins.length) lines.push('- ……其余 ' + ((net.pins || []).length - pins.length) + ' 个焊盘省略')
    lines.push('')
  }
  return lines.join('\n')
}

/** 检查报告 Markdown。 */
export function checksMarkdown(model) {
  const project = (model && model.project) || {}
  const checks = (model && model.checks) || { items: [], summary: {} }
  const items = checks.items || []
  const lines = ['# ' + (project.title || project.name || 'PCB 工程') + ' · 设计检查报告', '', '错误 ' + ((checks.summary && checks.summary.error) || 0) + ' 项 · 警告 ' + ((checks.summary && checks.summary.warn) || 0) + ' 项 · 提示 ' + ((checks.summary && checks.summary.info) || 0) + ' 项', '']
  if (checks.acceptance) {
    const { accepted, strict, blockers } = checks.acceptance
    lines.push('**' + (accepted ? '通过文件检查' : '未通过，暂缓交付') + '** · ' + (strict ? '零警告验收' : '常规验收') + '。', '')
    for (const blocker of blockers) lines.push('- ' + blocker)
    lines.push('')
  }
  if (checks.erc) {
    const e = checks.erc
    lines.push((e.native ? '原生 ERC' : '基础电气检查（原生 ERC 未运行）') + ' · ' + e.sheets + ' 页，错误 ' + e.error + ' 项，警告 ' + e.warn + ' 项，排除 ' + e.excluded + ' 项。', '')
  }
  if (checks.layout?.routing) {
    const { utilization, largestEmptyAreaMm2, routing } = checks.layout
    const stats = model.board.stats
    lines.push('器件外框约覆盖 ' + fmt(utilization * 100, 1) + '%，最大未放器件的矩形约 ' +
      fmt(largestEmptyAreaMm2, 1) + ' mm²。按板框外接矩形与封装外框估算，仍需核对开槽和机械净空。', '')
    lines.push('实铜总长约 ' + fmt(stats.trackLengthMm, 3) + ' mm，过孔 ' + stats.vias + ' 个。联网直线共 ' +
      routing.segments + ' 段，其中短于自身线宽 ' + routing.shortSegments + ' 段，偏离水平、垂直或 45° 方向 ' +
      routing.oblique + ' 段。', '')
    if (routing.detours) {
      lines.push('有 ' + routing.detours + ' 个两端网络的线路长度超过两倍直线距离且多出 8 mm 以上，请结合避障和等长要求复核。', '')
      for (const row of routing.worstDetours) {
        lines.push('- ' + row.net + ' 走线 ' + row.lengthMm + ' mm，焊盘直距 ' + row.directMm + ' mm，过孔 ' + row.viaCount + ' 个')
      }
      lines.push('')
    }
  }
  if (checks.rules) {
    const r = checks.rules
    lines.push('装配 profile：' + (r.assemblyProfile === 'machine' ? '机器贴装 / 高密度' : '手焊 / 返修'), '')
    lines.push('最小值（mm） · 线宽 ' + r.minTraceWidthMm + ' · 孔径 ' + r.minDrillMm + ' · 异网间距 ' + r.minClearanceMm + ' · 孔环 ' + r.minAnnularRingMm + ' · 板边间距 ' + r.minEdgeClearanceMm, '')
    lines.push('装配建议（mm） · 过孔到焊盘 ' + r.minViaPadClearanceMm + ' · 走线到焊盘 ' + r.minTracePadClearanceMm + ' · 连接器返修 ' + r.connectorReworkClearanceMm, '')
  }
  if (checks.stackup && Array.isArray(checks.stackup.layers) && checks.stackup.layers.length >= 2) {
    const s = checks.stackup
    lines.push('叠层角色：' + s.layers.map((layer) => layer.name + ' ' + layer.role).join(' / ') + '；盲孔 ' + (s.blind || 0) + ' / 埋孔 ' + (s.buried || 0) + ' / 微孔 ' + (s.micro || 0) + ' / 通孔 ' + (s.through || 0) + '。', '')
  }
  if (checks.coverage) {
    const c = checks.coverage
    lines.push('铜图元已检查 ' + (c.checked || 0) + ' 个，跳过 ' + (c.skipped || 0) + ' 个，飞线 ' + (checks.airwires?.length || 0) + ' 条。' + (c.complete ? '' : '部分检查未完成，需在原生工程中复核。'), '')
  }
  if (checks.drc) {
    const d = checks.drc
    const types = Object.entries(d.byType || {}).map(([type, count]) => type + ' ' + count).join('、')
    lines.push('KiCad 原生 DRC 共 ' + (d.violations || 0) + ' 个违规（错误 ' + (d.errors || 0) + ' / 警告 ' + (d.warnings || 0) + '）、' + (d.unconnected || 0) + ' 个未连接，图板差异 ' + d.parity + ' 处' + (d.kicadVersion ? '（KiCad ' + d.kicadVersion + '）' : '') + (types ? '。违规分类为 ' + types : '') + '。', '')
  }
  for (const item of items) {
    const badge = item.level === 'error' ? '错误' : item.level === 'warn' ? '警告' : '提示'
    const p = item.location
    const location = p ? ' · ' + p.layer + ' (' + p.x.toFixed(3) + ', ' + p.y.toFixed(3) + ') mm' : ''
    lines.push('- [' + badge + '] **' + item.title + '** ' + item.detail + (item.refs && item.refs.length ? '（' + item.refs.slice(0, 12).join('、') + (item.refs.length > 12 ? ' 等' : '') + '）' : '') + location)
  }
  lines.push('', '说明：内置检查为规则化核查，不等价于完整 DRC/ERC；如合并了 KiCad 原生 DRC，两者可能对同一问题重复计数。未覆盖项见插件文档的能力边界。', '')
  return lines.join('\n')
}

/** BOM Markdown。 */
export function bomMarkdown(model) {
  const project = (model && model.project) || {}
  const bom = (model && model.bom) || { rows: [], totals: {} }
  const lines = ['# ' + (project.title || project.name || 'PCB 工程') + ' · 物料清单', '', '共 ' + ((bom.totals && bom.totals.lines) || 0) + ' 行 / ' + ((bom.totals && bom.totals.components) || 0) + ' 件（不贴装 ' + ((bom.totals && bom.totals.dnp) || 0) + ' 件）。', '', '| 值 | 封装 | 数量 | 位号 | 备注 |', '| --- | --- | --- | --- | --- |']
  for (const row of bom.rows || []) {
    lines.push('| ' + (row.value || '-') + ' | ' + (row.footprint || '-') + ' | ' + (row.qty || 0) + ' | ' + (row.refs || []).join('、') + ' | ' + (row.dnp ? 'DNP' : '') + ' |')
  }
  lines.push('')
  return lines.join('\n')
}

/** BOM CSV 文本。 */
export function bomCsv(model) {
  const rows = ((model && model.bom && model.bom.rows) || []).map((row) => [row.value, row.footprint, row.qty, (row.refs || []).join(' '), row.dnp ? 'DNP' : '', row.libId || ''])
  return toCsv(['值', '封装', '数量', '位号', '备注', '封装库'], rows)
}

/** 报价 Markdown。 */
export function quoteMarkdown(quote) {
  if (!quote) return '# 报价\n\n没有可用的报价数据。\n'
  const lines = ['# PCB 报价估算', '', '| 项 | 值 |', '| --- | --- |', '| 尺寸 | ' + fmt(quote.inputs.widthMm) + ' × ' + fmt(quote.inputs.heightMm) + ' mm |', '| 层数 / 板厚 | ' + quote.inputs.layers + ' 层 / ' + fmt(quote.inputs.thicknessMm) + ' mm |', '| 数量 | ' + quote.inputs.qty + ' 片 |', '| 铜厚 / 表面处理 | ' + quote.inputs.copperOz + ' oz / ' + (quote.inputs.surfaceLabel || quote.inputs.surface) + ' |', '| 交期 | ' + quote.inputs.leadTimeDays + ' 天 |', '', '| 分项 | 金额（' + quote.currency + '） | 说明 |', '| --- | --- | --- |']
  for (const line of quote.lines || []) lines.push('| ' + line.label + ' | ' + fmt(line.amount) + ' | ' + (line.detail || '') + ' |')
  lines.push('', '**合计：' + quote.currency + ' ' + fmt(quote.total) + '；单片：' + quote.currency + ' ' + fmt(quote.unitPrice) + '**', '', '假设：')
  for (const item of quote.assumptions || []) lines.push('- ' + item)
  lines.push('')
  for (const note of quote.notes || []) lines.push('> ' + note)
  lines.push('')
  return lines.join('\n')
}

/** 报价 CSV 文本。 */
export function quoteCsv(quote) {
  if (!quote) return ''
  const rows = (quote.lines || []).map((line) => [line.label, line.amount, line.detail || ''])
  rows.push(['合计', quote.total, quote.currency])
  rows.push(['单片', quote.unitPrice, quote.currency])
  return toCsv(['分项', '金额', '说明'], rows)
}

/** 通用文件大小格式化。 */
export { fmtBytes }
