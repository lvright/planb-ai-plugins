#!/usr/bin/env node
/* Office 插件自检：生成 → 包结构校验 → 读回断言。
 *
 * 只用插件自身与 Node 标准库，不调用 Office / LibreOffice，
 * 因此可以在无 Office 的机器与 CI 上直接跑。
 *
 * 用法：
 *   node plugins/fabbox/fabbox-office/benchmark/verify/verify-office.mjs
 *   node plugins/fabbox/fabbox-office/benchmark/verify/verify-office.mjs --out /tmp/office-samples
 */
import fs from 'node:fs'
import os from 'node:os'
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
const { validatePackage } = require(path.join(hostRoot, 'validate.js'))
const { readZip } = require(path.join(hostRoot, 'zip.js'))

const outIndex = process.argv.indexOf('--out')
const outDir = outIndex >= 0 ? path.resolve(process.argv[outIndex + 1] || '') : fs.mkdtempSync(path.join(os.tmpdir(), 'fabbox-office-'))
const keep = outIndex >= 0
fs.mkdirSync(outDir, { recursive: true })

const results = []
function check(name, fn) {
  try {
    const detail = fn()
    results.push({ ok: true, name, detail })
  } catch (error) {
    results.push({ ok: false, name, detail: error && error.message ? error.message : String(error) })
  }
}
function assert(condition, message) {
  if (!condition) throw new Error(message)
}

const docxSpec = {
  title: '2U 机架式服务器机箱 工艺说明',
  subtitle: '版本 vB',
  author: 'Fabbox',
  page: { size: 'A4' },
  blocks: [
    { type: 'heading', text: '1 适用范围', level: 1 },
    { type: 'paragraph', text: '适用于钣金件下料、折弯、焊接与表处。' },
    { type: 'bullets', items: ['材料 SGCC 1.0 mm', { text: '折弯半径 R0.5', level: 1 }] },
    { type: 'table', caption: '表 1 关键尺寸', headers: ['工序', '尺寸', '公差'], rows: [['折弯', '90°', '±0.5°']], widths: [1, 1, 1] },
    { type: 'heading', text: '2 表处', level: 2 },
    { type: 'paragraph', text: '喷粉 RAL 7035。' },
  ],
}
const xlsxSpec = {
  title: '2U 机箱 BOM',
  sheets: [
    {
      name: 'BOM',
      title: 'BOM（vB）',
      headers: ['序号', '料号', '数量', '金额', '占比'],
      rows: [[1, 'FB-2U-001', 1, '=C3*86.5', 0.32], [2, 'FB-2U-002', 1, '=C4*92', 0.34]],
      formats: ['0', '@', '0', '#,##0.00', '0.0%'],
      widths: [6, 16, 8, 12, 10],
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

const docxBuffer = buildDocx(docxSpec)
const xlsxBuffer = buildXlsx(xlsxSpec)
const pptxBuffer = await buildPptx(pptxSpec)
fs.writeFileSync(path.join(outDir, '工艺说明.docx'), docxBuffer)
fs.writeFileSync(path.join(outDir, 'BOM.xlsx'), xlsxBuffer)
fs.writeFileSync(path.join(outDir, '评审.pptx'), pptxBuffer)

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
