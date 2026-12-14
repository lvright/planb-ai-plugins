/**
 * 包装印刷方案报告：方案说明书（Markdown）、自包含 HTML、报价单与 CSV。
 *
 * 报告只消费 PackScene，不重新计算价格；因此 .pack 预览、Markdown、HTML 与 CSV
 * 的数字口径一致。HTML 不引用外部脚本/样式，便于归档与邮件发送。
 */

function number(value, fallback = 0) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function round(value, digits = 2) {
  const factor = 10 ** digits
  return Math.round(number(value) * factor) / factor
}

function money(value) {
  const amount = Number(value)
  if (!Number.isFinite(amount)) return '—'
  return '¥' + amount.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
}

function num(value, digits = 1) {
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) return '—'
  return parsed.toFixed(digits).replace(/\.0+$/, '')
}

function escapeHtml(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function csvCell(value) {
  const text = String(value == null ? '' : value)
  if (/[",\n]/.test(text)) return '"' + text.replace(/"/g, '""') + '"'
  return text
}

function csvRows(headers, rows) {
  return [headers.join(','), ...rows.map((row) => row.map(csvCell).join(','))].join('\n') + '\n'
}

function markdownTable(headers, rows) {
  return [
    '| ' + headers.join(' | ') + ' |',
    '| ' + headers.map(() => '---').join(' | ') + ' |',
    ...rows.map((row) => '| ' + row.map((cell) => String(cell == null ? '' : cell).replace(/\|/g, '\\|')).join(' | ') + ' |'),
  ].join('\n')
}

function bomRows(scene) {
  return (scene.bom || []).map((row) => [
    String(row.id || ''),
    String(row.categoryName || row.category || ''),
    String(row.name || ''),
    String(row.spec || ''),
    String(row.unit || ''),
    num(row.quantity, 3),
    money(row.unitPriceCny),
    money(row.amountCny),
  ])
}

function processRows(scene) {
  return (scene.process || []).map((row) => [
    String(row.seq || ''),
    String(row.name || ''),
    String(row.department || ''),
    num(row.hours, 2),
    String(row.quantity || ''),
    money(row.amountCny),
    String(row.note || row.description || ''),
  ])
}

function quoteRows(scene) {
  return (scene.cost && scene.cost.lines ? scene.cost.lines : []).map((line) => [
    String(line.groupName || line.group || ''),
    String(line.name || ''),
    num(line.quantity, 4),
    String(line.unit || ''),
    money(line.unitPriceCny),
    money(line.amountCny),
  ])
}

function summarize(scene) {
  const spec = scene.spec || {}
  const summary = scene.summary || {}
  const imp = scene.imposition || {}
  const printing = scene.printing || {}
  const cost = scene.cost || {}
  return {
    spec,
    summary,
    imp,
    printing,
    cost,
    style: String(spec.styleName || summary.styleName || '包装盒'),
    dimensions: num(spec.lengthMm) + ' × ' + num(spec.widthMm) + ' × ' + num(spec.depthMm) + ' mm',
    board: String(spec.boardName || summary.boardName || '—'),
    structure: String((scene.box && scene.box.structure && scene.box.structure.standard) || summary.structureStandard || ''),
    dimensionBasis: String((scene.box && scene.box.structure && scene.box.structure.dimensionBasis) || 'outside'),
    quantity: num(spec.quantity, 0),
    colors: String(spec.colorSummary || ''),
    method: String(printing.methodName || summary.printMethodName || ''),
    sheet: String(imp.printSheet && imp.printSheet.name || summary.sheetName || '—'),
    ups: num(imp.ups, 0),
    sheets: num(imp.grossSheets, 0),
    utilization: num(imp.utilizationPct, 1) + '%',
    total: money(cost.totalCny),
    unit: money(cost.unitCny),
    leadTime: num(summary.leadTimeDays, 0) + ' 个工作日',
  }
}

function buildMarkdown(scene) {
  const view = summarize(scene)
  const lines = [
    '# 包装印刷方案 · ' + String(scene.name || view.style),
    '',
    '- 生成时间：' + String(scene.generatedAt || ''),
    '- 盒型：' + view.style + '（' + String(scene.box && scene.box.styleCode || '') + '）',
    '- 尺寸：' + view.dimensions + '（外尺寸）',
    '- 材料：' + view.board + ' / 纸厚 ' + num(scene.spec && scene.spec.boardThicknessMm) + ' mm',
    '- 结构模型：' + (view.structure || '未登记') + '（尺寸基准：' + (view.dimensionBasis === 'inside' ? '内尺寸' : '外尺寸') + '）',
    '- 外廓估算：' + ((scene.box && scene.box.dimensions && scene.box.dimensions.outerEnvelopeMm) ? [scene.box.dimensions.outerEnvelopeMm.lengthMm, scene.box.dimensions.outerEnvelopeMm.widthMm, scene.box.dimensions.outerEnvelopeMm.depthMm].map((item) => num(item)).join(' × ') + ' mm（含纸厚近似）' : '—'),
    '- 数量：' + view.quantity + ' 件',
    '- 印刷：' + view.method + ' · ' + view.colors,
    '- 拼版：' + view.sheet + ' · ' + view.ups + ' ups · 利用率 ' + view.utilization,
    '- 报价：' + view.total + '（含税）· 单件 ' + view.unit,
    '- 交期：约 ' + view.leadTime,
    '',
    '## 1. 盒型与刀模',
    '',
    '- 刀模展开：' + num(scene.box && scene.box.flat && scene.box.flat.widthMm) + ' × ' + num(scene.box && scene.box.flat && scene.box.flat.heightMm) + ' mm，纸板面积 ' + num((scene.box && scene.box.flat && scene.box.flat.metrics && scene.box.flat.metrics.boardAreaMm2) / 100, 1) + ' cm²。',
    '- 结构参数：' + ((scene.box && scene.box.structure && scene.box.structure.params) ? ['粘口 ' + num(scene.box.structure.params.glueWidthMm) + ' mm', '插口深 ' + num(scene.box.structure.params.tuckDepthMm) + ' mm', '插舌宽 ' + num(scene.box.structure.params.lipWidthMm) + ' mm', '防尘翼 ' + num(scene.box.structure.params.dustDepthMm) + ' mm'].join('；') : '—') + '；数据来源 data/structures.json，实际刀模需按压痕/回弹补偿。',
    '- 折叠节点 ' + ((scene.box && scene.box.fold && scene.box.fold.nodes && scene.box.fold.nodes.length) || 0) + ' 个，折叠步骤 ' + ((scene.box && scene.box.fold && scene.box.fold.stages && scene.box.fold.stages.length) || 0) + ' 步。',
    '- 折合外形：' + ((scene.summary && scene.summary.foldedSizeMm) || []).map((item) => num(item)).join(' × ') + ' mm（不含纸厚公差）。',
    '- 刀模图：drawings/dieline.svg / dieline.dxf（1:1 mm，刀线/压痕/出血分图层）；下发刀模厂前需结构工程师复核。',
    '',
    '## 2. 拼版与开纸',
    '',
    '- 开纸：' + String(view.imp.parent && view.imp.parent.name || '—') + ' ' + num(view.imp.parent && view.imp.parent.widthMm) + '×' + num(view.imp.parent && view.imp.parent.heightMm) + ' mm → ' + view.sheet + ' ' + num(view.imp.printSheet && view.imp.printSheet.widthMm) + '×' + num(view.imp.printSheet && view.imp.printSheet.heightMm) + ' mm。',
    '- 拼版：' + view.ups + ' ups（' + num(view.imp.cols, 0) + ' 列 × ' + num(view.imp.rows, 0) + ' 行），纹向/楞向：' + (view.imp.grainOk ? '满足' : '不满足') + '。',
    '- 张数：净 ' + num(view.imp.sheetsRequired, 0) + ' 张，含放数 ' + num(view.imp.grossSheets, 0) + ' 张；全张 ' + num(view.imp.cutPlan && view.imp.cutPlan.parentSheets, 0) + ' 张。',
    '- 切纸：' + ((view.imp.cutPlan && view.imp.cutPlan.instructions) || []).join(' '),
    '',
    '## 3. 印刷工艺与表面整饰',
    '',
    '- 印刷方式：' + view.method + '；' + String(view.printing.reason || ''),
    '- 颜色：' + view.colors + '；印版 ' + num(view.printing.colors && view.printing.colors.plateCount, 0) + ' 块；印刷面数 ' + num(view.printing.printSides, 0) + '。',
    '- 过版纸：' + num(view.printing.makeReady && view.printing.makeReady.sheets, 0) + ' 张；印刷工时约 ' + num((view.printing.makeReady && view.printing.makeReady.hours || 0) + (view.printing.run && view.printing.run.hours || 0), 2) + ' h。',
    '- 油墨：覆盖率 ' + num(view.printing.ink && view.printing.ink.coveragePct, 1) + '%，约 ' + num(view.printing.ink && view.printing.ink.grams, 0) + ' g。',
    '- 表面整饰：' + ((view.printing.finishing || []).map((item) => item.name + '（' + money(item.amountCny) + '）').join('、') || '无') + '。',
    '- 文件要求：出血 ' + num(view.printing.artwork && view.printing.artwork.bleedMm) + ' mm，安全线 ' + num(view.printing.artwork && view.printing.artwork.safeMm) + ' mm，最小线宽 ' + num(view.printing.artwork && view.printing.artwork.minLinePt, 2) + ' pt。',
    '',
    '## 4. BOM',
    '',
    markdownTable(['id', '类别', '名称', '规格', '单位', '数量', '单价', '金额'], bomRows(scene)),
    '',
    '## 5. 工序路线',
    '',
    markdownTable(['#', '工序', '部门', '工时 h', '口径', '金额', '说明'], processRows(scene)),
    '',
    '## 6. 成本与报价',
    '',
    markdownTable(['分组', '项目', '数量', '单位', '单价', '金额'], quoteRows(scene)),
    '',
    '- 合计（含税）：' + view.total + '；单件：' + view.unit + '。',
    '- 估算区间：' + money(view.cost.estimateRange && view.cost.estimateRange.low) + ' – ' + money(view.cost.estimateRange && view.cost.estimateRange.high) + '（置信度 ' + String(view.cost.estimateRange && view.cost.estimateRange.confidence) + '）。',
    '- 报价单号：' + String(view.cost.quoteNo || '—') + '；有效期 ' + num(view.cost.terms && view.cost.terms.validDays, 0) + ' 天。',
    '- 付款：' + String(view.cost.terms && view.cost.terms.payment || '—') + '。',
    '',
    '## 7. 风险与假设',
    '',
    '### 风险',
    '',
    ...((scene.risks || []).length > 0 ? (scene.risks || []).map((item) => '- [' + String(item.severity || 'medium') + '] ' + String(item.title || '') + '：' + String(item.detail || '') + (item.suggestion ? '；建议：' + item.suggestion : '')) : ['- 未发现规则化高风险项；不代表可跳过打样。']),
    '',
    '### 假设',
    '',
    ...((scene.assumptions || []).length > 0 ? (scene.assumptions || []).map((item) => '- ' + String(item)) : ['- 无额外假设。']),
    '',
    '## 8. 能力边界',
    '',
    ...((scene.boundaries || []).map((item) => '- ' + String(item))),
    '',
    '## 9. 产物与验证',
    '',
    ...((scene.artifacts || []).map((item) => '- ' + String(item.label || item.path) + '（' + String(item.path) + '）')),
    '',
    '> 本报告为规则化工程估算与参数化示意图，不是供应商正式报价、不是经审签的刀模图，也不能替代打样、结构强度与运输测试。',
    '',
  ]
  return lines.join('\n')
}

function buildQuoteMarkdown(scene) {
  const view = summarize(scene)
  const lines = [
    '# 包装印刷报价单 · ' + String(scene.name || view.style),
    '',
    '- 报价单号：' + String(view.cost.quoteNo || '—'),
    '- 日期：' + String(scene.generatedAt || ''),
    '- 客户/项目：待填写',
    '- 产品：' + view.style + ' ' + view.dimensions + '，' + view.board,
    '- 数量：' + view.quantity + ' 件',
    '- 印刷：' + view.method + '，' + view.colors,
    '- 拼版：' + view.sheet + '，' + view.ups + ' ups；净 ' + num(view.imp.sheetsRequired, 0) + ' 张 / 含放数 ' + num(view.imp.grossSheets, 0) + ' 张',
    '',
    markdownTable(['分组', '项目', '数量', '单位', '单价', '金额'], quoteRows(scene)),
    '',
    '**含税总价：' + view.total + '；单件：' + view.unit + '**',
    '',
    '估算区间：' + money(view.cost.estimateRange && view.cost.estimateRange.low) + ' – ' + money(view.cost.estimateRange && view.cost.estimateRange.high),
    '',
    '- 交期：约 ' + view.leadTime + '（不含打样与排产等待）',
    '- 付款：' + String(view.cost.terms && view.cost.terms.payment || '—'),
    '- 有效期：' + num(view.cost.terms && view.cost.terms.validDays, 0) + ' 天',
    '- 说明：' + String((scene.cost && scene.cost.assumptions || []).slice(0, 3).join('；')),
    '',
    '> 规则估算，不是供应商正式报价；专色墨、打样、加急、运输保险与刀模修改另计。',
    '',
  ]
  return lines.join('\n')
}

function buildHtml(scene) {
  const view = summarize(scene)
  const riskRows = (scene.risks || []).map((item) => '<tr><td><span class="sev ' + escapeHtml(item.severity) + '">' + escapeHtml(item.severity) + '</span></td><td>' + escapeHtml(item.title) + '</td><td>' + escapeHtml(item.detail) + '</td><td>' + escapeHtml(item.suggestion) + '</td></tr>').join('')
  const bomHtml = (scene.bom || []).map((row) => '<tr><td>' + escapeHtml(row.categoryName || row.category) + '</td><td>' + escapeHtml(row.name) + '</td><td>' + escapeHtml(row.spec) + '</td><td class="r">' + num(row.quantity, 3) + ' ' + escapeHtml(row.unit) + '</td><td class="r">' + money(row.amountCny) + '</td></tr>').join('')
  const processHtml = (scene.process || []).map((row) => '<tr><td class="r">' + escapeHtml(row.seq) + '</td><td>' + escapeHtml(row.name) + '</td><td>' + escapeHtml(row.department) + '</td><td class="r">' + num(row.hours, 2) + ' h</td><td class="r">' + money(row.amountCny) + '</td><td>' + escapeHtml(row.note || row.description) + '</td></tr>').join('')
  const costHtml = (view.cost.lines || []).map((line) => '<tr><td>' + escapeHtml(line.groupName || line.group) + '</td><td>' + escapeHtml(line.name) + '</td><td class="r">' + num(line.quantity, 4) + ' ' + escapeHtml(line.unit) + '</td><td class="r">' + money(line.unitPriceCny) + '</td><td class="r">' + money(line.amountCny) + '</td></tr>').join('')
  const assumptionHtml = (scene.assumptions || []).map((item) => '<li>' + escapeHtml(item) + '</li>').join('')
  const boundaryHtml = (scene.boundaries || []).map((item) => '<li>' + escapeHtml(item) + '</li>').join('')
  const artifactHtml = (scene.artifacts || []).map((item) => '<li><b>' + escapeHtml(item.label) + '</b> <code>' + escapeHtml(item.path) + '</code></li>').join('')
  return '<!doctype html>\n<html lang="zh-CN"><head><meta charset="utf-8"><title>' + escapeHtml(String(scene.name || '包装印刷方案')) + '</title>\n' +
    '<style>body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC",sans-serif;color:#0b1526;background:#f4f6fa;margin:0;padding:28px;line-height:1.65}h1{font-size:24px;margin:0 0 6px}h2{font-size:16px;margin:28px 0 10px;border-left:3px solid #2f6fed;padding-left:9px}p,li,td,th{font-size:12.5px}section{background:#fff;border:1px solid #e4e9f1;border-radius:10px;padding:18px 20px;margin-bottom:14px;box-shadow:0 1px 2px rgba(11,21,38,.04)}.meta{color:#5f6f82;font-size:12px}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px}.stat{border:1px solid #e4e9f1;border-radius:8px;padding:9px 11px}.stat b{display:block;font-size:10.5px;color:#98a6b8}.stat span{font-size:15px;font-weight:650}.accent{color:#1d55c9}table{border-collapse:collapse;width:100%;margin-top:6px}th,td{border-bottom:1px solid #e4e9f1;padding:6px 7px;text-align:left;vertical-align:top}th{background:#f8fafc;color:#5f6f82;font-size:11px}.r{text-align:right;font-variant-numeric:tabular-nums}.sev{padding:1px 6px;border-radius:4px;font-size:10px;font-weight:600}.sev.high{background:#fdecea;color:#c93b2f}.sev.medium{background:#fff6e6;color:#d97706}.sev.low{background:#eaf5ef;color:#1f7a55}.note{border:1px solid #f0d49f;background:#fff8ec;border-radius:8px;padding:9px 12px;color:#6b4b13;font-size:12px}code{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11px;color:#5f6f82}.foot{color:#98a6b8;font-size:11px;margin-top:20px}</style></head><body>\n' +
    '<section><h1>包装印刷方案 · ' + escapeHtml(view.style) + '</h1><div class="meta">' + escapeHtml(String(scene.generatedAt || '')) + ' · ' + escapeHtml(view.dimensions) + ' · ' + escapeHtml(view.board) + ' · ' + escapeHtml(view.quantity) + ' 件</div>' +
    '<div class="grid"><div class="stat"><b>印刷方式</b><span class="accent">' + escapeHtml(view.method) + '</span></div><div class="stat"><b>拼版</b><span>' + view.ups + ' ups</span></div><div class="stat"><b>利用率</b><span>' + view.utilization + '</span></div><div class="stat"><b>含税总价</b><span class="accent">' + view.total + '</span></div><div class="stat"><b>单件</b><span>' + view.unit + '</span></div><div class="stat"><b>交期</b><span>' + escapeHtml(view.leadTime) + '</span></div></div></section>\n' +
    '<section><h2>1. 规格与刀模</h2><p>' + escapeHtml(view.style) + '，' + escapeHtml(view.dimensions) + '，' + escapeHtml(view.board) + '。刀模展开 ' + num(scene.box && scene.box.flat && scene.box.flat.widthMm) + ' × ' + num(scene.box && scene.box.flat && scene.box.flat.heightMm) + ' mm；折合外形 ' + ((scene.summary && scene.summary.foldedSizeMm) || []).map((item) => num(item)).join(' × ') + ' mm。</p><p class="note">2D 刀模是参数化工程示意，需结构工程师复核；3D 为 OBJ/STL 网格与刚体折叠，不含纸张回弹。</p></section>\n' +
    '<section><h2>2. 拼版与开纸</h2><p>全张 ' + escapeHtml(view.imp.parent && view.imp.parent.name) + ' ' + num(view.imp.parent && view.imp.parent.widthMm) + '×' + num(view.imp.parent && view.imp.parent.heightMm) + ' mm → 印刷纸 ' + escapeHtml(view.sheet) + '；' + view.ups + ' ups（' + num(view.imp.cols) + '×' + num(view.imp.rows) + '），利用率 ' + view.utilization + '，纹向 ' + (view.imp.grainOk ? '满足' : '不满足') + '。净 ' + num(view.imp.sheetsRequired, 0) + ' 张，含放数 ' + num(view.imp.grossSheets, 0) + ' 张。</p></section>\n' +
    '<section><h2>3. 印刷工艺</h2><p>' + escapeHtml(view.method) + '，' + escapeHtml(view.colors) + '。' + escapeHtml(view.printing.reason) + '</p><p>整饰：' + escapeHtml((view.printing.finishing || []).map((item) => item.name).join('、') || '无') + '；油墨约 ' + num(view.printing.ink && view.printing.ink.grams, 0) + ' g；过版纸 ' + num(view.printing.makeReady && view.printing.makeReady.sheets, 0) + ' 张。</p></section>\n' +
    '<section><h2>4. BOM</h2><table><thead><tr><th>类别</th><th>名称</th><th>规格</th><th class="r">数量</th><th class="r">金额</th></tr></thead><tbody>' + bomHtml + '</tbody></table></section>\n' +
    '<section><h2>5. 工序与报价</h2><table><thead><tr><th>#</th><th>工序</th><th>部门</th><th class="r">工时</th><th class="r">金额</th><th>说明</th></tr></thead><tbody>' + processHtml + '</tbody></table><table><thead><tr><th>分组</th><th>项目</th><th class="r">数量</th><th class="r">单价</th><th class="r">金额</th></tr></thead><tbody>' + costHtml + '</tbody></table><p><b>含税总价 ' + view.total + '；单件 ' + view.unit + '。</b></p></section>\n' +
    '<section><h2>6. 风险</h2><table><thead><tr><th>级别</th><th>标题</th><th>说明</th><th>建议</th></tr></thead><tbody>' + (riskRows || '<tr><td colspan="4">未发现规则化高风险项。</td></tr>') + '</tbody></table></section>\n' +
    '<section><h2>7. 假设与边界</h2><ul>' + assumptionHtml + '</ul><ul>' + boundaryHtml + '</ul><h2>8. 产物</h2><ul>' + artifactHtml + '</ul></section>\n' +
    '<div class="foot">内容由规则估算与参数化几何生成，不替代打样、结构强度、运输包装测试、色彩管理与供应商正式报价。</div></body></html>\n'
}

/** 生成报告与 CSV。 */
export function buildReport({ scene }) {
  const markdown = buildMarkdown(scene)
  const html = buildHtml(scene)
  const quoteMarkdown = buildQuoteMarkdown(scene)
  const bom = csvRows(['id', 'category', 'categoryName', 'name', 'spec', 'unit', 'quantity', 'unitPriceCny', 'amountCny', 'note'], (scene.bom || []).map((row) => [row.id, row.category, row.categoryName, row.name, row.spec, row.unit, row.quantity, row.unitPriceCny, row.amountCny, row.note]))
  const process = csvRows(['seq', 'name', 'department', 'hours', 'quantity', 'amountCny', 'note'], (scene.process || []).map((row) => [row.seq, row.name, row.department, row.hours, row.quantity, row.amountCny, row.note]))
  const quote = csvRows(['group', 'name', 'quantity', 'unit', 'unitPriceCny', 'amountCny'], (scene.cost && scene.cost.lines || []).map((line) => [line.groupName || line.group, line.name, line.quantity, line.unit, line.unitPriceCny, line.amountCny]))
  return {
    markdown,
    html,
    quoteMarkdown,
    csv: { bom, process, quote },
  }
}

export default { buildReport }
