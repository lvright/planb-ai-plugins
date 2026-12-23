#!/usr/bin/env node
/* Office 插件自检：生成 → 包结构校验 → 读回断言。
 *
 * 只用插件自身与 Node 标准库，不调用 Office / LibreOffice，
 * 因此可以在无 Office 的机器与 CI 上直接跑。
 *
 * 用法：
 *   node plugins/planb/planb-office/benchmark/verify/verify-office.mjs
 *   node plugins/planb/planb-office/benchmark/verify/verify-office.mjs --out /tmp/office-samples
 */
import fs from 'node:fs'
import os from 'node:os'
import { inflateSync } from 'node:zlib'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const pluginRoot = path.resolve(here, '..', '..')
const hostRoot = path.join(pluginRoot, 'host')
const require = createRequire(import.meta.url)
const { buildDocx, readDocx } = require(path.join(hostRoot, 'docx.js'))
const { buildXlsx, readXlsx } = require(path.join(hostRoot, 'xlsx.js'))
const { buildPptx, readPptx } = require(path.join(hostRoot, 'pptx.js'))
const { presentationInfo } = require(path.join(hostRoot, 'pptx-read.js'))
const { buildPdf } = require(path.join(hostRoot, 'pdf.js'))
const { validatePackage } = require(path.join(hostRoot, 'validate.js'))
const { readZip } = require(path.join(hostRoot, 'zip.js'))
const { apply } = require(path.join(hostRoot, 'index.js'))

const outIndex = process.argv.indexOf('--out')
const outDir = outIndex >= 0 ? path.resolve(process.argv[outIndex + 1] || '') : fs.mkdtempSync(path.join(os.tmpdir(), 'planb-office-'))
const keep = outIndex >= 0
fs.mkdirSync(outDir, { recursive: true })

const results = []
const checks = []
function check(name, fn) {
  checks.push(Promise.resolve().then(fn).then((detail) => {
    results.push({ ok: true, name, detail })
  }).catch((error) => {
    results.push({ ok: false, name, detail: error && error.message ? error.message : String(error) })
  }))
}
function assert(condition, message) {
  if (!condition) throw new Error(message)
}

const docxSpec = {
  header: '制造工程部',
  footer: '内部评审',
  title: '2U 机架式服务器机箱 工艺说明',
  subtitle: '版本 vB',
  author: 'iuniva',
  page: { size: 'A4' },
  blocks: [
    { type: 'heading', text: '1 适用范围', level: 1 },
    { type: 'paragraph', text: '适用于钣金件下料、折弯、焊接与表处。' },
    { type: 'bullets', items: ['材料 SGCC 1.0 mm', { text: '折弯半径 R0.5', level: 1 }] },
    { type: 'table', caption: '表 1 关键尺寸', headers: ['工序', '尺寸', '公差'], rows: [['折弯', '90°', '±0.5°']], widths: [1, 1, 1] },
    { type: 'heading', text: '2 表处', level: 2 },
    { type: 'paragraph', text: '喷粉 RAL 7035。' },
    { type: 'callout', title: '放行条件', text: '核对孔位后放行。' },
  ],
}
const xlsxSpec = {
  title: '2U 机箱 BOM',
  sheets: [
    {
      name: 'BOM',
      title: 'BOM（vB）',
      headers: ['序号', '料号', '数量', '金额', '占比'],
      rows: [[1, 'FB-2U-001', 1, { formula: '=C3*86.5', cached: 86.5 }, 0.32], [2, 'FB-2U-002', 1, { formula: '=C4*92', cached: 92 }, 0.34]],
      formats: ['0', '@', '0', '#,##0.00', '0.0%'],
      widths: [6, 16, 8, 12, 10],
      dataBars: [4],
    },
    { name: '工艺路线', headers: ['工序', '设备'], rows: [['折弯', 'AMADA RG100']] },
  ],
}
const pptxSpec = {
  title: '2U 机箱工艺评审',
  subtitle: '结构工艺与量产可行性',
  theme: 'consulting',
  slides: [
    { type: 'cover', title: '2U 机架式服务器机箱', subtitle: '结构工艺与量产可行性评审', notes: '开场：确认评审目标。' },
    { type: 'cards', title: '四个核心钣金件', cards: [{ title: '顶盖', note: '1.0 mm SGCC' }, { title: '底板', note: '加强筋 2 道' }, { title: '侧板 ×2', note: '孔位 ±0.1 mm' }] },
    { type: 'table', title: '关键尺寸', headers: ['工序', '尺寸', '公差'], rows: [['折弯', '90°', '±0.5°'], ['冲孔', 'Ø4.5', '+0.1 / 0']] },
    { type: 'closing', title: '谢谢', subtitle: '欢迎质询' },
  ],
}

const pdfSpec = {
  title: '首件检验报告',
  header: '制造工程部 · 质量记录',
  footer: '内部评审',
  blocks: [
    { type: 'heading', text: '检验结论', level: 1 },
    { type: 'callout', title: '结论', text: '首件检验通过。' },
    { type: 'paragraph', text: '中文文本层可搜索、复制，表格支持自动分页。' },
  ],
}

const docxBuffer = buildDocx(docxSpec)
const xlsxBuffer = buildXlsx(xlsxSpec)
const pptxBuffer = await buildPptx(pptxSpec)
const pdfBuffer = buildPdf(pdfSpec)
fs.writeFileSync(path.join(outDir, '工艺说明.docx'), docxBuffer)
fs.writeFileSync(path.join(outDir, '物料清单.xlsx'), xlsxBuffer)
fs.writeFileSync(path.join(outDir, '评审.pptx'), pptxBuffer)
fs.writeFileSync(path.join(outDir, '首件检验.pdf'), pdfBuffer)

check('docx 包结构自检通过', () => {
  const result = validatePackage(docxBuffer)
  assert(result.ok, result.errors.join('；'))
  assert(result.format === 'docx', '未识别为 docx')
  return result.stats.parts + ' 个部件'
})
check('xlsx 包结构自检通过', () => {
  const result = validatePackage(xlsxBuffer)
  assert(result.ok, result.errors.join('；'))
  assert(result.format === 'xlsx', '未识别为 xlsx')
  return result.stats.parts + ' 个部件'
})
check('pptx 包结构自检通过', () => {
  const result = validatePackage(pptxBuffer)
  assert(result.ok, result.errors.join('；'))
  assert(result.format === 'pptx', '未识别为 pptx')
  return result.stats.parts + ' 个部件'
})

check('docx 读回标题、段落与表格', () => {
  const parsed = readDocx(readZip(docxBuffer))
  assert(parsed.markdown.includes('2U 机架式服务器机箱 工艺说明'), '缺少标题')
  assert(parsed.markdown.includes('1 适用范围'), '缺少一级标题')
  assert(parsed.markdown.includes('| 工序 | 尺寸 | 公差 |'), '缺少表头')
  assert(parsed.markdown.includes('喷粉 RAL 7035'), '缺少正文')
  assert(parsed.summary.tables === 1, '表格数量不符')
  assert(parsed.markdown.includes('核对孔位后放行'), '缺少提示框')
  const parts = readZip(docxBuffer)
  assert(parts.get('word/header1.xml').toString().includes('制造工程部'), '页眉未写入')
  assert(parts.get('word/document.xml').toString().includes('<w:tblHeader/>'), '未设置重复表头')
  const footer = parts.get('word/footer1.xml').toString()
  assert(footer.includes('内部评审') && footer.includes('NUMPAGES') && /\bPAGE\b/.test(footer), '缺少页脚或动态页码')
  return parsed.summary.paragraphs + ' 段 / ' + parsed.summary.tables + ' 表'
})
check('xlsx 读回工作表、公式与数字', () => {
  const parsed = readXlsx(readZip(xlsxBuffer))
  assert(parsed.sheets.length === 2, '工作表数量不符')
  const bom = parsed.sheets[0]
  assert(bom.name === 'BOM', '工作表名不符')
  const formula = bom.rows.flat().find((cell) => typeof cell === 'string' && cell.startsWith('='))
  assert(formula === '=C3*86.5', '公式未保留：' + String(formula))
  assert(bom.rows.some((row) => row.includes('FB-2U-001')), '缺少料号')
  return parsed.summary.sheets + ' 表 / ' + parsed.summary.rows + ' 行'
})
check('pptx 读回封面、卡片与表格', () => {
  const parsed = readPptx(readZip(pptxBuffer))
  assert(parsed.slides.length === 4, '幻灯片数量不符')
  assert(parsed.slides[0].title === '2U 机架式服务器机箱', '封面标题不符')
  assert(parsed.slides[1].bullets.includes('顶盖'), '卡片文本缺失')
  assert(parsed.summary.tables === 1, '表格数量不符')
  assert(parsed.markdown.includes('| 工序 | 尺寸 | 公差 |'), '表格未读回')
  return parsed.summary.slides + ' 页 / ' + parsed.summary.bullets + ' 条文本 / ' + parsed.summary.tables + ' 表'
})
check('pptx 演讲者备注写入', () => {
  const parts = Array.from(readZip(pptxBuffer).keys())
  assert(parts.some((name) => name.startsWith('ppt/notesSlides/')), '缺少备注页部件')
  return 'notesSlide 存在'
})
check('pptx 长内容自动续页与图表读回', async () => {
  const buffer = await buildPptx({ title: '长内容', theme: 'industrial', slides: [
    { type: 'bullets', title: '要点', bullets: Array.from({ length: 7 }, (_, index) => '要点 ' + (index + 1)) },
    { type: 'chart', title: '趋势', chart: { kind: 'line', categories: ['一月', '二月'], series: [{ name: '良率', values: [0.9, 0.95] }] } },
  ] })
  const parsed = readPptx(readZip(buffer))
  assert(parsed.slides.length === 4, '长内容或自动封面页数不符：' + parsed.slides.length)
  assert(parsed.markdown.includes('要点 7'), '续页末项缺失')
  assert(parsed.markdown.includes('良率'), '图表缓存未读回')
  return parsed.slides.length + ' 页'
})
check('xlsx 数据条与公式缓存写入', () => {
  const parts = readZip(xlsxBuffer)
  const xml = parts.get('xl/worksheets/sheet1.xml').toString('utf8')
  assert(xml.includes('type="dataBar"') && xml.includes('sqref="E3:E4"'), '数据条范围不符')
  assert(xml.includes('fitToWidth="1"') && parts.get('xl/workbook.xml').toString().includes('_xlnm.Print_Titles'), '缺少跨页打印设置')
  assert(xml.includes('<f>C3*86.5</f><v>86.5</v>'), '公式缓存未写入')
  return 'dataBar + formula cache'
})
function pdfPages(buffer) {
  const raw = buffer.toString('latin1')
  const offset = Number(/startxref\n(\d+)\n%%EOF/.exec(raw)?.[1])
  assert(raw.startsWith('xref\n', offset), 'PDF 交叉引用表偏移有误')
  const pages = [...raw.matchAll(/\/Type \/Page\b.*?\/Contents (\d+) 0 R/g)]
  assert(pages.length > 0 && pages.length === Number(/\/Count (\d+)/.exec(raw)?.[1]), 'PDF 页数不符')
  return pages.map(([, ref]) => {
    const index = raw.indexOf('\n' + ref + ' 0 obj\n')
    const start = raw.indexOf('stream\n', index) + 7
    const length = Number(/\/Length (\d+)/.exec(raw.slice(index, start))?.[1])
    return inflateSync(buffer.subarray(start, start + length)).toString('ascii')
  })
}
check('pdf 包含中文文本层与页码', () => {
  assert(pdfBuffer.subarray(0, 8).toString('latin1') === '%PDF-1.7', 'PDF 版本不符')
  assert(pdfBuffer.toString('latin1').includes('/ToUnicode'), '缺少 ToUnicode')
  const pages = pdfPages(pdfBuffer)
  assert(pages.length === 1 && pages[0].includes('31202f2031'), '缺少 1 / 1 页码')
  assert(pages[0].includes(Buffer.from('首件检验通过', 'utf16le').swap16().toString('hex')), '缺少中文正文')
  return Math.round(pdfBuffer.length / 1024) + ' KB'
})
function checkHost(name, fn) {
  check(name, async () => {
    const handlers = new Map()
    const dispose = apply({ tools: { register(tool) {
      handlers.set(tool.definition.name, tool)
      return () => handlers.delete(tool.definition.name)
    } } })
    const workspacePath = fs.mkdtempSync(path.join(os.tmpdir(), 'office-workspace-'))
    const run = (name, args, permission = 'workspace-write') => handlers.get(name).run(args, { workspacePath, permission })
    try {
      return await fn({ run, handlers, workspacePath })
    } finally {
      dispose()
      fs.rmSync(workspacePath, { recursive: true, force: true })
      assert(handlers.size === 0, '卸载后仍留有已注册的工具')
    }
  })
}

checkHost('宿主注册、图片、可编辑图表、分页与读回', async ({ run, handlers, workspacePath }) => {
  assert(handlers.size === 7 && handlers.has('office_pptx_edit'), '工具数不符或缺少 PPT 编辑工具')
  const properties = (tool) => handlers.get(tool).definition.parameters.properties
  assert(properties('office_read').inspect && properties('office_read').slide, '未开放 PPT 分页检查参数')
  assert(properties('office_pptx_create').ratio && properties('office_pptx_edit').edits, '未开放画幅或编辑参数')
  const schema = handlers.get('office_pptx_create').definition.parameters.properties.slides.items.properties
  for (const key of ['bullets', 'cards', 'items', 'steps']) assert(!schema[key].maxItems, key + ' 仍在分页前限制总数')
  const image = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64')
  fs.writeFileSync(path.join(workspacePath, 'part.png'), image)
  const charts = ['line', 'column', 'bar', 'area', 'pie', 'doughnut'].map((kind) => ({
    type: 'chart', title: kind,
    chart: { kind, categories: ['首批', '次批'], series: [{ name: '件数', values: [0, 21] }], showValues: true },
  }))
  const spec = { path: '检验.pptx', theme: 'midnight', title: '试制记录', slides: [
    { type: 'image', title: '孔系', image: 'part.png', alt: '定位孔示意', bullets: ['固定基准', '复测中心距'] },
    { type: 'cards', title: '部件', cards: Array.from({ length: 6 }, (_, i) => '部件 ' + (i + 1)) },
    { type: 'process', title: '工序', steps: Array.from({ length: 6 }, (_, i) => '工序 ' + (i + 1)), notes: '整组仅此一条' },
    { type: 'table', title: '测量', headers: ['检查项', '结论'], rows: Array.from({ length: 20 }, (_, i) => ['孔位 ' + (i + 1), '通过']) },
    ...charts,
  ] }
  const result = await run('office_pptx_create', spec)
  assert(result.ok, result.error)
  assert(!/OOXML|XML|ZIP|JSON|schema|部件|包结构/i.test(result.output), 'PPT 输出暴露实现细节')
  assert(!/DOCX|XLSX|PPTX/i.test(String(result.deliverables[0].description || '')), 'PPT 交付描述堆叠格式缩写')
  const parts = readZip(fs.readFileSync(result.deliverables[0].path))
  const { slides, markdown } = readPptx(parts)
  assert(slides.length === 15 && result.output.includes('幻灯片 15 页'), '宿主页数未计续页')
  assert(markdown.includes('定位孔示意') && [...parts.keys()].some((name) => name.startsWith('ppt/media/')), '图片或描述缺失')
  assert(markdown.includes('工序 6') && markdown.includes('部件 6'), '续页丢失内容')
  const tables = slides.filter((s) => s.title === '测量')
  assert(tables.length === 3 && tables.every((s) => s.tables[0][0][0] === '检查项'), '表格续页表头缺失')
  assert(tables.flatMap((s) => s.tables[0].slice(1)).length === 20 && markdown.includes('孔位 20'), '表格数据缺失')
  assert([...parts.keys()].filter((name) => name.startsWith('ppt/embeddings/') && name.endsWith('.xlsx')).length === 6, '图表缺少可编辑工作簿')
  assert(slides.slice(-6).every((s) => s.tables[0][1][1] === '0' && s.tables[0][2][1] === '21'), '图表数据读回失败')
  const report = { path: '检验.pdf', ...pdfSpec, blocks: [{ type: 'table', headers: ['复测项目'], rows: Array.from({ length: 80 }, (_, i) => ['记录 ' + i]) }] }
  assert(!(await run('office_pdf_create', report, 'readonly')).ok, '只读模式写入 PDF')
  const pdf = await run('office_pdf_create', report)
  assert(pdf.ok && pdf.deliverables[0].kind === 'pdf', pdf.error || 'PDF 交付类型有误')
  assert(!/OOXML|XML|ZIP|JSON|schema|文本层|fullCalcOnLoad/i.test(pdf.output), 'PDF 输出暴露实现细节')
  const pages = pdfPages(fs.readFileSync(pdf.deliverables[0].path))
  const header = Buffer.from('复测项目', 'utf16le').swap16().toString('hex')
  assert(pages.length > 1 && pages.every((page) => page.includes(header)), 'PDF 未重复表头')
  assert(!(await run('office_pdf_create', report)).ok, '默认覆盖已有 PDF')
  for (const slide of [{ type: 'image', image: '../outside.png' }, { type: 'image', image: '检验.pdf' },
    { type: 'chart', chart: { categories: ['甲'], series: [{ values: [1, 2] }] } }]) {
    const invalid = await run('office_pptx_create', { path: '无效.pptx', slides: [slide] })
    assert(!invalid.ok && !fs.existsSync(path.join(workspacePath, '无效.pptx')), '错误输入仍生成了文件')
  }
  return slides.length + ' 页 PPT / ' + pages.length + ' 页 PDF'
})
const autoSlide = {
  type: 'auto', title: '产线良率',
  blocks: [
    { type: 'metric', value: '98%', label: '首检合格率' },
    { type: 'chart', chart: { kind: 'column', categories: ['早班', '晚班'], series: [{ name: '合格件数', values: [49, 48] }] } },
  ],
}
const canvasSlide = {
  type: 'canvas', notes: '确认检验记录。',
  elements: [
    { type: 'text', name: '抽检标题', x: 5, y: 5, w: 75, h: 10, text: '待复核', color: '#FF0000' },
    { type: 'shape', name: '定位标志', x: 10, y: 35, w: 20, h: 25, preset: 'ellipse', fill: '#225577' },
    { type: 'text', name: '抽检明细', x: 40, y: 40, w: 50, h: 20, runs: ['样本', { text: '数量', bold: true }, '为 30 件'] },
  ],
}

checkHost('PPT 画幅、指标图表、画布原生对象与百分比定位', async ({ run }) => {
  for (const ratio of ['16:9', '4:3', '9:16']) {
    const slides = ratio === '9:16' ? [canvasSlide, autoSlide] : [autoSlide, canvasSlide]
    const result = await run('office_pptx_create', {
      path: '抽检' + ratio.replace(':', '比') + '.pptx', title: '试制汇报', ratio, slides,
    })
    assert(result.ok, result.error)
    const buffer = fs.readFileSync(result.deliverables[0].path)
    const validation = validatePackage(buffer)
    assert(validation.ok, validation.errors.join('；'))
    const parts = readZip(buffer)
    const info = presentationInfo(parts)
    const [w, h] = ratio.split(':').map(Number)
    assert(Math.abs(info.width / info.height - w / h) < 0.0001, '实际画幅不符：' + ratio)
    const parsed = readPptx(parts, { inspect: true })
    assert(parsed.slides.length === 2, ratio + ' 自动编排或画布页被补入封面')
    const auto = parsed.slides[slides.indexOf(autoSlide)]
    assert(auto.texts.includes('98%') && auto.texts.includes('首检合格率'), '指标值或标签缺失')
    assert(auto.objects.some((item) => item.type === 'chart') && auto.tables[0][2][1] === '48', '混排图表缺失')
    const index = slides.indexOf(canvasSlide)
    const heading = parsed.slides[index].objects.find((item) => item.name === '抽检标题')
    assert(heading?.text === '待复核' && heading.x === 5 && heading.y === 5 && heading.w === 75 && heading.h === 10, '文本框位置或内容有误')
    const xml = parts.get(info.paths[index]).toString()
    assert(xml.includes('prst="ellipse"') && xml.includes('FF0000') && xml.includes('225577'), '画布形状或色彩丢失')
  }
  for (const input of [
    { ratio: '1:0', slides: [autoSlide] },
    { slides: [{ type: 'auto', blocks: [] }] },
    { slides: [{ type: 'canvas', elements: [{ ...canvasSlide.elements[0], w: -1 }] }] },
  ]) {
    const failed = await run('office_pptx_create', { path: '画幅错误.pptx', ...input })
    assert(!failed.ok && !failed.deliverables?.length, '无效画幅或内容仍生成了文件')
  }
  return '16:9、4:3、9:16'
})

checkHost('PPT 按页检查、跨片段替换、样式定位与另存保护', async ({ run, workspacePath }) => {
  const source = '抽检原稿.pptx'
  const target = '抽检修订.pptx'
  const result = await run('office_pptx_create', { path: source, title: '试制汇报', slides: [autoSlide, canvasSlide] })
  assert(result.ok, result.error)
  const sourcePath = path.join(workspacePath, source)
  const original = fs.readFileSync(sourcePath)
  const before = readZip(original)
  const parts = presentationInfo(before).paths
  assert([...before.keys()].some((name) => name.startsWith('ppt/embeddings/') && name.endsWith('.xlsx')), '原稿缺少图表工作簿')
  const inspection = await run('office_read', { path: source, inspect: true, slide: 2 }, 'readonly')
  assert(inspection.ok, inspection.error)
  assert(!inspection.output.includes('首检合格率') && inspection.output.includes('待复核'), '按页读取混入其他页面')
  const objects = inspection.output.split('\n').filter((line) => line.startsWith('- {')).map((line) => JSON.parse(line.slice(2)))
  const id = objects.find((item) => item.name === '抽检标题')?.id
  assert(Number.isInteger(id), '检查结果缺少目标文本框编号')
  const change = { slide: 2, find: '待复核', replace: '已复核 & 放行' }
  const args = { source, path: target, edits: [
    change,
    { slide: 2, id, x: 12, y: 10, w: 68, h: 15, color: '#237654', fontSize: 26, bold: true },
    { slide: 2, find: '样本数量', replace: '抽检数' },
  ] }
  const edited = await run('office_pptx_edit', args)
  assert(edited.ok && edited.deliverables?.[0]?.kind === 'pptx', edited.error || '缺少 PPT 交付物')
  const updated = fs.readFileSync(path.join(workspacePath, target))
  const validation = validatePackage(updated)
  assert(validation.ok, validation.errors.join('；'))
  const after = readZip(updated)
  assert(before.size === after.size, '编辑后部件数量发生变化')
  for (const [name, content] of before) {
    if (name !== parts[1]) assert(after.get(name)?.equals(content), '误改了非目标内容：' + name)
  }
  const slide = readPptx(after, { slide: 2, inspect: true }).slides[0]
  const text = slide.objects.find((item) => item.id === id)
  assert(text?.text === change.replace && text.x === 12 && text.y === 10 && text.w === 68 && text.h === 15, '文本或位置未按要求修改')
  assert(slide.objects.some((item) => item.text === '抽检数为 30 件'), '跨样式文字替换丢失内容')
  const xml = after.get(parts[1]).toString()
  assert(xml.includes('237654') && xml.includes('sz="2600"') && !xml.includes('FF0000') && xml.includes('225577'), '样式修改影响了其他对象')
  assert(!(await run('office_read', { path: source, inspect: true, slide: 3 })).ok, '允许读取不存在的页面')
  const rejected = (input, permission) => run('office_pptx_edit', { ...args, path: '应拒绝.pptx', ...input }, permission)
  assert(!(await rejected({}, 'readonly')).ok, '允许只读编辑')
  assert(!(await rejected({ path: source, overwrite: true })).ok, '允许覆盖原稿')
  assert(!(await rejected({ path: target })).ok, '默认覆盖已存在的修订稿')
  for (const edit of [
    { slide: 2, x: 12 }, { slide: 2, bold: true }, { slide: 2, id, x: 90 },
    { ...change, slide: 3 }, { ...change, id: 999999 }, { ...change, find: '没有出现过的文字' },
  ]) {
    const failure = await rejected({ edits: [change, edit] })
    assert(!failure.ok && !failure.deliverables?.length, '无效修改项仍然交付了文件')
  }
  assert(!fs.existsSync(path.join(workspacePath, '应拒绝.pptx')), '错误修改写出了部分结果')
  assert(fs.readFileSync(sourcePath).equals(original), '原稿发生变化')
  assert(fs.readFileSync(path.join(workspacePath, target)).equals(updated), '失败时误改了修订稿')
  return '原稿、未选页面、备注与图表工作簿保持不变'
})

checkHost('中文主名校验与工具输出文案', async ({ run, handlers, workspacePath }) => {
  const rejected = [
    ['office_docx_create', 'report.docx', { title: '测试', blocks: [{ type: 'paragraph', text: '内容' }] }],
    ['office_xlsx_create', 'quote.xlsx', { title: '报价', sheets: [{ name: '报价', rows: [['项目', '金额'], ['折弯', 10]] }] }],
    ['office_pptx_create', 'slides.pptx', { title: '演示', slides: [{ type: 'bullets', title: '要点', bullets: ['一'] }] }],
    ['office_pdf_create', 'report.pdf', pdfSpec],
  ]
  for (const [tool, file, spec] of rejected) {
    const result = await run(tool, { path: file, ...spec })
    assert(!result.ok, tool + ' 接受了英文主文件名')
    assert(/中文/.test(result.error || ''), tool + ' 错误未提示使用中文文件名')
    assert(/主文件名/.test(result.error || ''), tool + ' 错误未说明主文件名')
    assert(!/OOXML|XML|ZIP|JSON|schema|Buffer|stack/i.test(result.error || ''), tool + ' 错误暴露实现细节')
    assert(!fs.existsSync(path.join(workspacePath, file)), tool + ' 仍写出了英文名文件')
  }
  const accepted = [
    ['office_docx_create', '工艺说明.docx', { title: '工艺说明', blocks: [{ type: 'paragraph', text: '内容' }] }],
    ['office_xlsx_create', '2026年度物料清单.xlsx', { title: '物料清单', sheets: [{ name: '清单', rows: [['项目', '金额'], ['折弯', 10]] }] }],
    ['office_pptx_create', '评审报告.pptx', { title: '评审', slides: [{ type: 'bullets', title: '要点', bullets: ['一'] }] }],
    ['office_pdf_create', '检验报告.pdf', pdfSpec],
  ]
  for (const [tool, file, spec] of accepted) {
    const result = await run(tool, { path: file, ...spec })
    assert(result.ok, result.error)
    assert(result.deliverables && fs.existsSync(result.deliverables[0].path), tool + ' 未生成交付物')
    assert(/[一-鿿]/.test(String(result.deliverables[0].description || '')), tool + ' 交付描述缺少中文业务说明')
    assert(!/OOXML|XML|ZIP|JSON|schema|fullCalcOnLoad|包结构/i.test(result.output), tool + ' 输出暴露实现细节')
  }
  const definitions = [...handlers.values()].map((tool) => tool.definition)
  for (const tool of definitions.filter((item) => item.name.includes('_create'))) {
    assert(/中文/.test(tool.parameters.properties.path.description || ''), tool.name + ' 参数说明未要求中文文件名')
  }
  return '4 类创建工具拒绝英文主名并接受中文主名'
})
check('docx 分页符写入', () => {
  const buffer = buildDocx({ title: '分页', blocks: [{ type: 'paragraph', text: '第一页' }, { type: 'pageBreak' }, { type: 'paragraph', text: '第二页' }] })
  const xml = readZip(buffer).get('word/document.xml').toString('utf8')
  assert(xml.includes('<w:br w:type="page"/>'), '缺少分页符')
  return 'w:br page'
})
check('运行时不需要解析 npm 依赖', () => {
  const files = fs.readdirSync(hostRoot).filter((name) => name.endsWith('.js'))
  const offenders = []
  for (const name of files) {
    const source = fs.readFileSync(path.join(hostRoot, name), 'utf8')
    for (const match of source.matchAll(/require\((['"])([^'"]+)\1\)/g)) {
      const target = match[2]
      if (!target.startsWith('./') && !target.startsWith('node:')) offenders.push(name + ' → ' + target)
    }
  }
  assert(offenders.length === 0, '宿主源码引用了 npm 包：' + offenders.join('、'))
  const bundle = path.join(hostRoot, 'pptx', 'pptx.bundle.cjs')
  assert(fs.existsSync(bundle), '缺少打包后的 PPT 引擎')
  const source = fs.readFileSync(bundle, 'utf8')
  assert(source.includes('@office-kit/pptx'), '引擎 bundle 缺少来源标记')
  return files.length + ' 个宿主模块 + ' + Math.round(fs.statSync(bundle).size / 1024) + ' KB 引擎 bundle'
})
check('生成文件体积在合理范围', () => {
  const sizes = [docxBuffer.length, xlsxBuffer.length, pptxBuffer.length]
  assert(sizes.every((size) => size > 4000 && size < 2 * 1024 * 1024), '体积异常：' + sizes.join(' / '))
  return sizes.map((size) => Math.round(size / 1024) + ' KB').join(' / ')
})

await Promise.all(checks)
const failed = results.filter((item) => !item.ok)
for (const item of results) {
  console.log((item.ok ? '  ok   ' : '  FAIL ') + item.name + (item.detail ? '  —  ' + item.detail : ''))
}
console.log('')
if (keep) console.log('样本保留在：' + outDir)
else fs.rmSync(outDir, { recursive: true, force: true })
if (failed.length) {
  console.error('office 插件自检：' + failed.length + ' 项失败')
  process.exit(1)
}
console.log('office 插件自检：' + results.length + ' 项全部通过')
