#!/usr/bin/env node
/**
 * 二维图纸排版审计与内核自检：P0 审计规则 + P1 布局内核
 *
 * 审计用合成 SVG 覆盖六类规则：文本互压、文字压线、越出图框、字号过小、
 * 无图框页面边界、像素坐标图表；内核自检覆盖文本度量、TextBox、容器、标题栏、
 * 表格、注释框与保留区（benchmark/scripts/layout_kernel_selftest.py）；
 * 极端夹具覆盖长文本、100 行 BOM、A4/A0 图幅、多腔视图、密集引线与确定性。
 * 真实产物的审计由各插件 verify-* 接入，见 layout_audit.py 与 layout-audit.mjs。
 *
 * 输出写 /tmp/planb-drawing-layout-verify，不写仓库；缺 Python 3 时退出码 2。
 */
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { layoutMetricsInfo as hardwareMetricsInfo, textWidth as hardwareTextWidth } from '../../../planb-hardware-mold/host/layout-metrics.js'
import { layoutMetricsInfo as injectionMetricsInfo, textWidth as injectionTextWidth } from '../../../planb-injection-mold/host/layout-metrics.js'
import { createLayoutKernel } from '../../host/drawing/layout-js/index.js'
import { formatLayoutAudit, resolveAuditPython, runLayoutAudit } from './layout-audit.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
const outRoot = path.join('/tmp', 'planb-drawing-layout-verify')
const fixtureDir = path.join(outRoot, 'fixtures')

const results = []
let passed = 0

function pass(name, detail = '') {
  passed += 1
  results.push({ name, ok: true, detail })
  console.log('  ✓ ' + name + (detail ? '  —  ' + detail : ''))
}

function fail(name, error) {
  results.push({ name, ok: false, detail: String(error && error.message ? error.message : error) })
  console.error('  ✗ ' + name + '  —  ' + String(error && error.message ? error.message : error))
}

function check(name, fn) {
  try {
    const detail = fn()
    pass(name, detail === undefined ? '' : String(detail))
  } catch (error) {
    fail(name, error)
  }
}

function svgDocument(width, height, body, options = {}) {
  const units = options.pixel ? '' : 'mm'
  const viewBox = options.viewBox || '0 0 ' + width + ' ' + height
  const style = options.style ? '<style><![CDATA[\n' + options.style + '\n]]></style>\n' : ''
  return '<?xml version="1.0" encoding="UTF-8"?>\n'
    + '<svg xmlns="http://www.w3.org/2000/svg" width="' + width + units + '" height="' + height + units
    + '" viewBox="' + viewBox + '" font-family="Noto Sans SC, sans-serif">\n'
    + style + body + '\n</svg>\n'
}

function titleLines() {
  return '<g data-layer="TITLE" fill="none" stroke="#111827">'
    + '<rect x="230" y="231" width="180" height="56"/>'
    + '<line x1="230" y1="245" x2="410" y2="245"/>'
    + '<line x1="230" y1="259" x2="410" y2="259"/>'
    + '<line x1="230" y1="273" x2="410" y2="273"/>'
    + '<line x1="330" y1="231" x2="330" y2="287"/>'
    + '</g>'
}

function titleTexts(overrides = {}) {
  const entries = [
    ['名称 / TITLE', 231.4, 234.4],
    ['图样代号 / DWG NO', 331.4, 234.4],
    ['材料 / MATERIAL', 231.4, 248.4],
    ['设计 / DESIGN', 231.4, 262.4],
    ['单位名称 / COMPANY', 231.4, 276.4],
  ]
  return entries.map(([text, x, y]) => {
    const target = overrides[text] || {}
    return '<text x="' + (target.x == null ? x : target.x) + '" y="' + (target.y == null ? y : target.y)
      + '" font-size="2.1">' + text + '</text>'
  }).join('')
}

function frameGroup() {
  return '<g data-layer="FRAME" fill="none" stroke="#111827"><rect x="25" y="10" width="385" height="277"/></g>'
}

function cleanBody() {
  return frameGroup()
    + '<g data-layer="TEXT" fill="#111827">'
    + '<text x="40" y="60" font-size="2.5">技术要求</text>'
    + '<text x="40" y="70" font-size="2.5">1. 未注圆角 R0.5</text>'
    + '</g>'
    + '<g data-layer="DIM" fill="none" stroke="#1d4ed8">'
    + '<line x1="50" y1="180" x2="110" y2="180"/>'
    + '<line x1="150" y1="180" x2="250" y2="180"/>'
    + '<line x1="50" y1="170" x2="50" y2="185"/>'
    + '<line x1="250" y1="170" x2="250" y2="185"/>'
    + '</g>'
    + '<text x="130" y="178.8" font-size="3.2" text-anchor="middle" fill="#1d4ed8">120</text>'
    + titleLines()
    + titleTexts()
}

function writeFixture(name, content) {
  const file = path.join(fixtureDir, name)
  fs.writeFileSync(file, content, 'utf8')
  return file
}

function countsOf(audit) {
  return audit.counts || {}
}

function expectCounts(name, audit, expected) {
  const counts = countsOf(audit)
  for (const [kind, value] of Object.entries(expected)) {
    assert.equal(counts[kind] || 0, value, name + ' ' + kind + '=' + (counts[kind] || 0) + '，期望 ' + value)
  }
}

fs.rmSync(outRoot, { recursive: true, force: true })
fs.mkdirSync(fixtureDir, { recursive: true })
const python = resolveAuditPython()
if (!python) {
  console.error('缺少 Python 3，无法运行排版审计')
  process.exit(2)
}
console.log('二维图纸排版审计自检 · 输出目录 ' + outRoot + ' · Python ' + python)

const fixtures = {
  clean: writeFixture('clean.svg', svgDocument(420, 297, cleanBody())),
  titleBlockPress: writeFixture('title-block-press.svg', svgDocument(420, 297, cleanBody().replace('y="234.4" font-size="2.1">名称 / TITLE', 'y="246" font-size="2.1">名称 / TITLE'))),
  dimThroughText: (() => {
    const body = cleanBody()
      .replace('<line x1="50" y1="180" x2="110" y2="180"/>', '<line x1="50" y1="180" x2="250" y2="180"/>')
      .replace('<line x1="150" y1="180" x2="250" y2="180"/>', '')
      .replace('y="178.8" font-size="3.2"', 'y="181.6" font-size="3.2"')
    return writeFixture('dim-through-text.svg', svgDocument(420, 297, body))
  })(),
  zonePress: writeFixture('zone-press.svg', svgDocument(420, 297, cleanBody() + '<text x="240" y="236" font-size="2.6">7</text>')),
  outsideFrame: writeFixture('outside-frame.svg', svgDocument(420, 297, cleanBody() + '<text x="10" y="150" font-size="2.5">越界说明</text>')),
  smallFont: writeFixture('small-font.svg', svgDocument(420, 297, cleanBody() + '<text x="40" y="100" font-size="1.5">1.5 mm 小字</text>')),
  frameless: writeFixture('frameless.svg', svgDocument(200, 120, '<text x="12" y="20" font-size="2.6">无图框工艺图标题</text><text x="12" y="30" font-size="2.6">页边留白 12 mm</text>')),
  cssClasses: writeFixture('css-classes.svg', svgDocument(200, 120,
    '<rect class="frame" x="6" y="6" width="188" height="108"/>'
    + '<text class="sub" x="12" y="20">工艺图标题</text>'
    + '<line class="dim" x1="40" y1="60" x2="160" y2="60"/>'
    + '<text class="dimtext" x="100" y="61.6" text-anchor="middle">120</text>'
    + '<text class="tiny" x="12" y="40">小字</text>',
    { style: '.frame{fill:none;stroke:#000}.dim{stroke:#00f;fill:none}.dimtext{font-size:3.2px}.sub{font-size:2.6px}.tiny{font-size:1.5px}' })),
  pixelChart: writeFixture('pixel-chart.svg', svgDocument(1000, 800,
    '<text x="10" y="40" font-size="17">毛坯</text>'
    + '<text x="10" y="40" font-size="17">余料</text>'
    + '<text x="900" y="700" font-size="17">图例</text>',
    { pixel: true })),
}

const audits = {}
for (const [name, file] of Object.entries(fixtures)) {
  audits[name] = runLayoutAudit(python, [file])
  console.log('  · ' + name + '：' + formatLayoutAudit(audits[name]))
}

check('解析与单位：毫米图纸帧、帧缺失、像素图表', () => {
  assert.ok(audits.clean.raw.files[0].units === 'mm', 'clean units 应为 mm')
  assert.ok(Array.isArray(audits.clean.raw.files[0].frame), 'clean 应识别到图框')
  assert.ok(audits.frameless.raw.files[0].frame === null, 'frameless 不应虚构图框')
  assert.equal(audits.pixelChart.raw.files[0].units, 'px', 'pixel chart units 应为 px')
  return 'clean 图框 ' + JSON.stringify(audits.clean.raw.files[0].frame) + ' · frameless 无图框 · chart px'
})

check('干净图纸零问题（无图框也不误报越界）', () => {
  expectCounts('clean', audits.clean, { 'text-overlap': 0, 'text-line': 0, 'outside-frame': 0, 'small-font': 0 })
  expectCounts('frameless', audits.frameless, { 'outside-frame': 0 })
  assert.equal(audits.clean.errors, 0)
  assert.equal(audits.frameless.errors, 0)
  return 'clean error 0 · frameless error 0'
})

check('标题栏标签基线过高 → 文字压线 error', () => {
  const counts = countsOf(audits.titleBlockPress)
  assert.ok((counts['text-line'] || 0) >= 1, '应报 text-line')
  assert.ok(audits.titleBlockPress.errors >= 1, '应为 error')
  return 'text-line=' + counts['text-line'] + ' · error ' + audits.titleBlockPress.errors
})

check('尺寸线穿过自身文字 → 文字压线 error', () => {
  const counts = countsOf(audits.dimThroughText)
  assert.ok((counts['text-line'] || 0) >= 1, '应报 text-line')
  return 'text-line=' + counts['text-line'] + ' · error ' + audits.dimThroughText.errors
})

check('图框分区号压标题栏 → 文本互压 error', () => {
  const counts = countsOf(audits.zonePress)
  assert.ok((counts['text-overlap'] || 0) >= 1, '应报 text-overlap')
  return 'text-overlap=' + counts['text-overlap'] + ' · error ' + audits.zonePress.errors
})

check('文字越出图框与字号过小 → 对应规则命中', () => {
  assert.ok((countsOf(audits.outsideFrame)['outside-frame'] || 0) >= 1, '应报 outside-frame')
  assert.ok((countsOf(audits.smallFont)['small-font'] || 0) >= 1, '应报 small-font')
  return 'outside-frame=' + countsOf(audits.outsideFrame)['outside-frame']
    + ' · small-font=' + countsOf(audits.smallFont)['small-font']
})

check('CSS class 风格：从样式表取字号与图层', () => {
  const counts = countsOf(audits.cssClasses)
  assert.ok((counts['text-line'] || 0) >= 1, 'dim class 线应被判为尺寸线并命中文字压线')
  assert.ok((counts['small-font'] || 0) >= 1, 'tiny class 1.5 mm 应判字号过小')
  assert.equal(counts['outside-frame'] || 0, 0, 'class=frame 应被识别为图框，不得误报越界')
  return 'text-line=' + counts['text-line'] + ' · small-font=' + counts['small-font'] + ' · outside-frame=0'
})

check('像素坐标图表：只查重叠，不误报字号与越界', () => {
  const counts = countsOf(audits.pixelChart)
  assert.ok((counts['text-overlap'] || 0) >= 1, '重叠文字应命中 text-overlap')
  assert.equal(counts['small-font'] || 0, 0, '像素图不应套用毫米字号下限')
  assert.equal(counts['outside-frame'] || 0, 0, '像素图不应套用图框/页面毫米边界')
  return 'text-overlap=' + counts['text-overlap'] + ' · small-font=0 · outside-frame=0'
})

check('strict 模式：无 --warn-only 时 error 退出码为 1', () => {
  const auditScript = path.resolve(here, '../../host/drawing/layout_audit.py')
  const result = spawnSync(python, [auditScript, fixtures.titleBlockPress], { encoding: 'utf8', timeout: 60000 })
  assert.equal(result.status, 1, '退出码应为 1')
  assert.match(String(result.stdout), /text-line|text-overlap/, '输出应包含命中规则')
  return 'exit 1'
})

check('共享字宽表：JS 与 Python 同源、两个插件一致', () => {
  const widthsPath = path.resolve(here, '../../host/drawing/layout/widths.json')
  assert.ok(fs.existsSync(widthsPath), '缺少共享字宽表 ' + widthsPath)
  const table = JSON.parse(fs.readFileSync(widthsPath, 'utf8'))
  assert.equal(table.schema, 'planb.layout-widths/1', '字宽表 schema')
  assert.equal(Object.keys(table.ascii || {}).length, 95, 'ASCII 宽度应覆盖 95 个可打印字符')
  const infoA = hardwareMetricsInfo()
  const infoB = injectionMetricsInfo()
  for (const info of [infoA, infoB]) {
    assert.equal(info.estimated, false, '应加载共享字宽表而不是估算')
    assert.equal(path.resolve(info.file), widthsPath, '两个插件应指向同一份字宽表')
    assert.equal(info.font, table.font, '字体名应与字宽表一致')
    assert.equal(info.asciiChars, 95, 'ASCII 字符数')
  }
  const cjk = hardwareTextWidth('中文', 2.5)
  assert.ok(Math.abs(cjk - 5.0) < 1e-6, 'CJK 宽度应为 2 字 × 2.5 mm')
  const expectedAscii = (Number(table.ascii['65']) + Number(table.ascii['66'])) * 2.5
  assert.ok(Math.abs(hardwareTextWidth('AB', 2.5) - expectedAscii) < 1e-6, 'ASCII 宽度应与字宽表一致')
  assert.ok(Math.abs(hardwareTextWidth('AB', 2.5) - injectionTextWidth('AB', 2.5)) < 1e-9, '两个插件宽度应一致')
  return '95 ASCII · 字体 ' + table.font
})

check('字宽表未漂移：export_layout_widths.py --check', () => {
  const exportScript = path.resolve(here, '../scripts/export_layout_widths.py')
  assert.ok(fs.existsSync(exportScript), '缺少字宽表导出脚本')
  const result = spawnSync(python, [exportScript, '--check'], { encoding: 'utf8', timeout: 60000 })
  assert.equal(result.status, 0, '字宽表漂移：\n' + String(result.stderr || result.stdout || '').slice(-800))
  return String(result.stdout || '').trim()
})

check('共享模板：JS 内核几何与副本同步', () => {
  const kernel = createLayoutKernel({ textWidth: hardwareTextWidth })
  const notes = ['1. 尺寸单位为毫米（mm），未注公差按 GB/T 1804-m。', '2. 未注圆角 R1，未注倒角 C0.5。']
  const sheet = kernel.sheetTemplate({ paper: 'A3', orientation: 'landscape', notes, notesBaseSize: 2.6 })
  assert.ok(sheet.frame && sheet.title && sheet.notes && sheet.content, '模板几何字段缺失')
  assert.ok(sheet.title.y >= sheet.content.y + sheet.content.h - 0.01, '内容区不得侵入标题栏')
  assert.ok(sheet.notes.y >= sheet.content.y + sheet.content.h - 0.01, '内容区不得侵入说明栏')
  assert.ok(sheet.title.x >= sheet.notes.x + sheet.notes.w, '说明栏不得与标题栏重叠')
  const frame = kernel.frameLayout(sheet)
  assert.ok(frame.lines.length > 10 && frame.texts.length > 10, '图框分区未生成')
  const title = kernel.titleBlockLayout({ x: sheet.title.x, y: sheet.title.y, width: sheet.title.w, height: sheet.title.h, meta: { title: '测试', drawingNo: 'T-1', company: 'iuniva' } })
  assert.ok(title.texts.length >= 10 && title.lines.length >= 10, '标题栏未生成')
  const noteLayout = kernel.notesLayout({ x: sheet.notes.x, yTop: sheet.notes.y, width: sheet.notes.w, height: sheet.notes.h, heading: '技术要求 / NOTES', notes, baseSize: 2.6 })
  assert.ok(noteLayout.texts.length >= 3, '说明栏未生成')
  const source = fs.readFileSync(path.resolve(here, '../../host/drawing/layout-js/index.js'), 'utf8')
  const copies = [
    '../../../planb-injection-mold/host/layout-kernel.js',
    '../../../planb-hardware-mold/host/layout-kernel.js',
    '../../../planb-pack-print/host/layout-kernel.js',
  ]
  for (const relative of copies) {
    const copyPath = path.resolve(here, relative)
    assert.ok(fs.existsSync(copyPath), '缺少同步内核副本：' + relative)
    const body = fs.readFileSync(copyPath, 'utf8').replace(/^\/\/[^\n]*\n/, '')
    assert.equal(body, source, '内核副本未同步：' + relative)
  }
  return 'A3 内容区 ' + Math.round(sheet.content.w) + 'x' + Math.round(sheet.content.h) + ' · ' + copies.length + ' 个副本已同步'
})

check('排版内核自检：度量/TextBox/容器/标题栏/表格/注释框/保留区/标注求解/尺寸降级', () => {
  const selftest = path.resolve(here, '../scripts/layout_kernel_selftest.py')
  assert.ok(fs.existsSync(selftest), '缺少内核自检脚本 ' + selftest)
  const result = spawnSync(python, [selftest], { encoding: 'utf8', timeout: 180000 })
  const stdout = String(result.stdout || '')
  assert.equal(result.status, 0, '内核自检失败：\n' + stdout.slice(-1600) + '\n' + String(result.stderr || '').slice(-600))
  assert.match(stdout, /排版内核自检：\d+ 通过 \/ 0 失败/, '内核自检输出缺少通过汇总')
  const summary = stdout.trim().split('\n').pop()
  return summary.replace('排版内核自检：', '')
})

check('极端夹具：长文本/大表格/大小图幅/密集标注 20 组', () => {
  const script = path.resolve(here, '../scripts/layout_extreme_cases.py')
  assert.ok(fs.existsSync(script), '缺少极端夹具脚本 ' + script)
  const result = spawnSync(python, [script], { encoding: 'utf8', timeout: 180000 })
  const stdout = String(result.stdout || '')
  assert.equal(result.status, 0, '极端夹具失败：\n' + stdout.slice(-1600) + '\n' + String(result.stderr || '').slice(-600))
  assert.match(stdout, /极端夹具：\d+ 通过 \/ 0 失败/, '极端夹具输出缺少通过汇总')
  return '20 组极端夹具通过'
})

const failed = results.filter((item) => !item.ok)
console.log('')
console.log('二维图纸排版审计自检：' + passed + ' 通过 / ' + failed.length + ' 失败')
if (failed.length) {
  process.exit(1)
}
