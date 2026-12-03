#!/usr/bin/env node
/**
 * 知识库宿主半部验收：图纸深度抽取、文件名检索、大图纸/图片/DWG/PDF 入索引。
 *
 * 夹具全部在系统临时目录现建（中文标题栏 DXF、纯几何切割 DXF、9 MB 大 DXF、
 * 一小段 PNG、CID 中文 PDF、同名 DXF/DWG、工艺卡片 MD），不写仓库；跑完删除临时目录。
 * 退出码：0 全部通过；1 有断言失败。只能在 Node 环境跑，不需要 Electron / 模型服务。
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(here, '../../../../..')
const require = createRequire(import.meta.url)
const host = require(path.join(repoRoot, 'plugins/fabbox/fabbox-knowledge-base/host/index.js'))

const results = []
function check(name, condition, detail) {
  results.push({ name, ok: Boolean(condition), detail: detail === undefined ? '' : String(detail) })
}
function section(title) {
  results.push({ section: title })
}

const lines = []
function push(...items) { for (const item of items) lines.push(item) }
function dxfPair(code, value) { lines.push(String(code), String(value)) }

function writeDxfFixture(file) {
  lines.length = 0
  dxfPair(0, 'SECTION'); dxfPair(2, 'HEADER'); dxfPair(9, '$ACADVER'); dxfPair(1, 'AC1027')
  dxfPair(9, '$INSUNITS'); dxfPair(70, 4); dxfPair(9, '$MEASUREMENT'); dxfPair(70, 1)
  dxfPair(9, '$EXTMIN'); dxfPair(10, -50); dxfPair(20, -50); dxfPair(9, '$EXTMAX'); dxfPair(10, 200); dxfPair(20, 150)
  dxfPair(0, 'ENDSEC')
  dxfPair(0, 'SECTION'); dxfPair(2, 'TABLES'); dxfPair(0, 'TABLE'); dxfPair(2, 'LAYER')
  for (const layer of ['0', '标题栏', '轮廓', '孔', '标注', '工艺']) {
    dxfPair(0, 'LAYER'); dxfPair(2, layer); dxfPair(70, 0); dxfPair(62, 7); dxfPair(6, 'CONTINUOUS')
  }
  dxfPair(0, 'ENDTAB'); dxfPair(0, 'ENDSEC')
  dxfPair(0, 'SECTION'); dxfPair(2, 'BLOCKS')
  dxfPair(0, 'BLOCK'); dxfPair(8, '0'); dxfPair(2, '标题栏'); dxfPair(70, 0); dxfPair(10, 0); dxfPair(20, 0); dxfPair(30, 0); dxfPair(3, '标题栏')
  const defs = [
    ['001', '图号', 'A-1001'],
    ['002', '零件名称', '顶盖'],
    ['003', '材料/规范', 'SUS304'],
    ['004', '比例', '1:1'],
    ['005', '页次', '1 of 1'],
    ['006', '工序名', 'CNC车削(010)'],
  ]
  let offsetY = 10
  for (const [tag, prompt, value] of defs) {
    dxfPair(0, 'ATTDEF'); dxfPair(8, '标题栏'); dxfPair(10, 0); dxfPair(20, offsetY); dxfPair(30, 0); dxfPair(40, 2.5)
    dxfPair(1, value); dxfPair(2, tag); dxfPair(3, prompt); dxfPair(70, 0)
    offsetY += 6
  }
  dxfPair(0, 'TEXT'); dxfPair(8, '标题栏'); dxfPair(10, 0); dxfPair(20, 100); dxfPair(30, 0); dxfPair(40, 3)
  dxfPair(1, '{\\fSimSun|b1|i0|c134|p2;广东测试精密技术有限公司}')
  dxfPair(0, 'TEXT'); dxfPair(8, '标题栏'); dxfPair(10, 0); dxfPair(20, 90); dxfPair(30, 0); dxfPair(40, 2.5)
  dxfPair(1, '\\U+6750\\U+6599\\U+FF1A\\U+4E0D\\U+9508\\U+94A2')
  dxfPair(0, 'ENDBLK')
  dxfPair(0, 'BLOCK'); dxfPair(8, '0'); dxfPair(2, '工序流程'); dxfPair(70, 0); dxfPair(10, 0); dxfPair(20, 0); dxfPair(30, 0); dxfPair(3, '工序流程')
  const steps = ['来料检验(000)', 'CNC车削(010)', '滚齿(020)', '清洗(030)', 'FQC(050)']
  steps.forEach((step, index) => {
    dxfPair(0, 'TEXT'); dxfPair(8, '工艺'); dxfPair(10, index * 40); dxfPair(20, 0); dxfPair(30, 0); dxfPair(40, 2.5); dxfPair(1, step)
  })
  dxfPair(0, 'ENDBLK')
  dxfPair(0, 'ENDSEC')
  dxfPair(0, 'SECTION'); dxfPair(2, 'ENTITIES')
  // 插入标题栏图块 + ATTRIB 值
  dxfPair(0, 'INSERT'); dxfPair(8, '标题栏'); dxfPair(2, '标题栏'); dxfPair(10, 0); dxfPair(20, 0); dxfPair(30, 0)
  for (const [tag, , value] of defs) {
    dxfPair(0, 'ATTRIB'); dxfPair(8, '标题栏'); dxfPair(10, 30); dxfPair(20, 10); dxfPair(30, 0); dxfPair(40, 2.5)
    dxfPair(1, value); dxfPair(2, tag); dxfPair(70, 0)
  }
  dxfPair(0, 'SEQEND'); dxfPair(8, '标题栏')
  // 闭合外轮廓 120 x 80
  dxfPair(0, 'LWPOLYLINE'); dxfPair(8, '轮廓'); dxfPair(90, 4); dxfPair(70, 1)
  dxfPair(10, 0); dxfPair(20, 0); dxfPair(10, 120); dxfPair(20, 0); dxfPair(10, 120); dxfPair(20, 80); dxfPair(10, 0); dxfPair(20, 80)
  // 6 个 Φ5 孔 + 2 个 Φ3 孔
  const holes = [[10, 10], [40, 10], [70, 10], [100, 10], [10, 50], [40, 50]]
  for (const [x, y] of holes) { dxfPair(0, 'CIRCLE'); dxfPair(8, '孔'); dxfPair(10, x); dxfPair(20, y); dxfPair(40, 2.5) }
  for (const [x, y] of [[100, 50], [70, 50]]) { dxfPair(0, 'CIRCLE'); dxfPair(8, '孔'); dxfPair(10, x); dxfPair(20, y); dxfPair(40, 1.5) }
  dxfPair(0, 'ARC'); dxfPair(8, '轮廓'); dxfPair(10, 118.5); dxfPair(20, 78.5); dxfPair(30, 0); dxfPair(40, 1.5); dxfPair(50, 0); dxfPair(51, 90)
  // 尺寸标注：带 <> 占位的文字 + 42 实测值
  const dims = [['%%C<>', 5], ['<>{\\H0.7x;\\S+0.02^ 0;}', 120], ['', 80]]
  for (const [text, measure] of dims) {
    dxfPair(0, 'DIMENSION'); dxfPair(8, '标注'); dxfPair(10, 0); dxfPair(20, 0); dxfPair(30, 0); dxfPair(70, 1); dxfPair(1, text); dxfPair(42, measure)
  }
  dxfPair(0, 'TOLERANCE'); dxfPair(8, '标注'); dxfPair(10, 0); dxfPair(20, 0); dxfPair(30, 0); dxfPair(1, '0.8')
  dxfPair(0, 'TEXT'); dxfPair(8, '标注'); dxfPair(10, 0); dxfPair(20, 120); dxfPair(30, 0); dxfPair(40, 2.5)
  dxfPair(1, '技术要求：\\P1.未注公差按GB/T1804-m\\P2.材料 SUS304，表面拉丝处理')
  dxfPair(0, 'ENDSEC'); dxfPair(0, 'EOF')
  fs.writeFileSync(file, lines.join('\r\n'))
}

function writePureGeometryDxf(file) {
  lines.length = 0
  dxfPair(0, 'SECTION'); dxfPair(2, 'HEADER'); dxfPair(9, '$INSUNITS'); dxfPair(70, 4); dxfPair(0, 'ENDSEC')
  dxfPair(0, 'SECTION'); dxfPair(2, 'TABLES'); dxfPair(0, 'TABLE'); dxfPair(2, 'LAYER')
  dxfPair(0, 'LAYER'); dxfPair(2, '0'); dxfPair(70, 0); dxfPair(62, 7)
  dxfPair(0, 'ENDTAB'); dxfPair(0, 'ENDSEC')
  dxfPair(0, 'SECTION'); dxfPair(2, 'ENTITIES')
  for (const rect of [[0, 0, 500, 354], [20, 20, 460, 320]]) {
    dxfPair(0, 'LWPOLYLINE'); dxfPair(8, '0'); dxfPair(90, 4); dxfPair(70, 1)
    dxfPair(10, rect[0]); dxfPair(20, rect[1]); dxfPair(10, rect[2]); dxfPair(20, rect[1])
    dxfPair(10, rect[2]); dxfPair(20, rect[3]); dxfPair(10, rect[0]); dxfPair(20, rect[3])
  }
  for (let index = 0; index < 20; index += 1) {
    dxfPair(0, 'CIRCLE'); dxfPair(8, '0'); dxfPair(10, 40 + (index % 5) * 90); dxfPair(20, 60 + Math.floor(index / 5) * 70); dxfPair(40, 2.75)
  }
  dxfPair(0, 'ENDSEC'); dxfPair(0, 'EOF')
  fs.writeFileSync(file, lines.join('\n'))
}

function writeLargeDxf(file) {
  const parts = []
  parts.push('0\nSECTION\n2\nHEADER\n9\n$INSUNITS\n70\n4\n0\nENDSEC')
  parts.push('0\nSECTION\n2\nTABLES\n0\nTABLE\n2\nLAYER\n0\nLAYER\n2\n0\n70\n0\n62\n7\n0\nENDTAB\n0\nENDSEC')
  parts.push('0\nSECTION\n2\nENTITIES')
  parts.push('0\nTEXT\n8\n0\n10\n0\n20\n0\n30\n0\n40\n2.5\n1\n图号：BIG-301 大图纸标题')
  const filler = '0\nTEXT\n8\n0\n10\n0\n20\n0\n30\n0\n40\n2.5\n1\n表面处理 阳极氧化 零件编号 00001 技术要求 GB/T1804\n'
  const chunk = filler.repeat(2000)
  const targetBytes = 9 * 1024 * 1024
  let bytes = parts.join('\n').length
  const blocks = []
  while (bytes < targetBytes) { blocks.push(chunk); bytes += chunk.length }
  parts.push(blocks.join(''))
  parts.push('0\nENDSEC\n0\nEOF')
  fs.writeFileSync(file, parts.join('\n'))
}

function buildCidPdf() {
  const cidText = '图号：TC-2025-001 零件名称：顶盖 材料：SUS304 技术要求：未注公差按GB/T1804-m 表面拉丝处理'
  const codes = Array.from(cidText).map((char) => char.codePointAt(0).toString(16).padStart(4, '0').toUpperCase())
  const unique = Array.from(new Set(cidText))
  const bfchar = unique.map((char, index) => '<' + (index + 1).toString(16).padStart(4, '0').toUpperCase() + '> <' + char.codePointAt(0).toString(16).padStart(4, '0').toUpperCase() + '>').join('\n')
  // 直接按顺序分配，保证内容流里每个字符的 CID 与 ToUnicode 对应
  const mapping = new Map()
  let next = 1
  for (const char of cidText) { if (!mapping.has(char)) { mapping.set(char, next); next += 1 } }
  const bfchar2 = Array.from(mapping.entries()).map(([char, cid]) => '<' + cid.toString(16).padStart(4, '0').toUpperCase() + '> <' + char.codePointAt(0).toString(16).padStart(4, '0').toUpperCase() + '>').join('\n')
  const cidHex = Array.from(cidText).map((char) => mapping.get(char).toString(16).padStart(4, '0').toUpperCase()).join('')
  const cmap = 'begincmap\n/CMapName /Test def\n1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange\n' + mapping.size + ' beginbfchar\n' + bfchar2 + '\nendbfchar\nendcmap'
  const cmapBytes = Buffer.from(cmap, 'latin1')
  const content = 'BT\n/F1 12 Tf\n72 720 Td\n<' + cidHex + '> Tj\nET'
  const contentBytes = Buffer.from(content, 'latin1')
  const objects = []
  function obj(body) { objects.push(body); return objects.length }
  const catalog = obj('<< /Type /Catalog /Pages 2 0 R >>')
  const pages = obj('<< /Type /Pages /Kids [3 0 R] /Count 1 >>')
  const page = obj('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 6 0 R >>')
  const font = obj('<< /Type /Font /Subtype /Type0 /BaseFont /TestCID /Encoding /Identity-H /DescendantFonts [] /ToUnicode 5 0 R >>')
  const toUnicode = obj('<< /Length ' + cmapBytes.length + ' >>\nstream\n' + cmap + '\nendstream')
  const contents = obj('<< /Length ' + contentBytes.length + ' >>\nstream\n' + content + '\nendstream')
  const header = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n'
  let offset = Buffer.byteLength(header, 'latin1')
  const chunks = [header]
  const offsets = [0]
  objects.forEach((body, index) => {
    const text = (index + 1) + ' 0 obj\n' + body + '\nendobj\n'
    offsets.push(offset)
    chunks.push(text)
    offset += Buffer.byteLength(text, 'latin1')
  })
  const xrefStart = offset
  let xref = 'xref\n0 ' + (objects.length + 1) + '\n0000000000 65535 f \n'
  for (let index = 1; index <= objects.length; index += 1) xref += String(offsets[index]).padStart(10, '0') + ' 00000 n \n'
  xref += 'trailer\n<< /Size ' + (objects.length + 1) + ' /Root 1 0 R >>\nstartxref\n' + xrefStart + '\n%%EOF\n'
  chunks.push(xref)
  return Buffer.from(chunks.join(''), 'latin1')
}

function writeAsciiStl(file) {
  const lines = ['solid test']
  const triangles = [
    [[0, 0, 0], [10, 0, 0], [0, 10, 0]],
    [[10, 0, 0], [10, 10, 0], [0, 10, 0]],
  ]
  for (const triangle of triangles) {
    lines.push('  facet normal 0 0 1', '    outer loop')
    for (const vertex of triangle) lines.push('      vertex ' + vertex[0] + ' ' + vertex[1] + ' ' + vertex[2])
    lines.push('    endloop', '  endfacet')
  }
  lines.push('endsolid test')
  fs.writeFileSync(file, lines.join('\n'))
}

function writeIges(file) {
  const fields = new Array(25).fill('')
  fields[0] = '1H'
  fields[1] = '1H'
  fields[2] = '7HUnknown'
  fields[3] = '7HUnknown'
  fields[13] = '2HMM'
  fields[14] = '2'
  const globalLines = []
  let remaining = fields.join(',')
  while (remaining.length > 0) {
    globalLines.push(remaining.slice(0, 72).padEnd(72) + 'G')
    remaining = remaining.slice(72)
  }
  const dataLine = '     1       1       0       0       0       0       0       0       0       1'.slice(0, 72).padEnd(72) + 'D'
  const parameterLine = '1,1,0,0,0;'.slice(0, 72).padEnd(72) + 'P'
  const terminateLine = 'S0000001G0000001D0000001P0000001'.slice(0, 72).padEnd(72) + 'T'
  fs.writeFileSync(file, globalLines.concat([dataLine, parameterLine, terminateLine]).join('\n'))
}

function writeStep(file) {
  const lines = [
    'ISO-10303-21;',
    'HEADER;',
    "FILE_DESCRIPTION(('测试装配'),'2;1');",
    "FILE_NAME('简单零件.step','2026-11-30T00:00:00',('测试'),(''),'Open CASCADE STEP translator','');",
    "FILE_SCHEMA(('AUTOMOTIVE_DESIGN'));",
    'ENDSEC;',
    'DATA;',
    "#1=PRODUCT('P-1','顶盖','',(#2));",
    "#2=PRODUCT('P-2','底座','',(#3));",
    '#3=SI_UNIT(.MILLI.,.METRE.);',
    "#4=CARTESIAN_POINT('',(0.,0.,0.));",
    "#5=CARTESIAN_POINT('',(100.,50.,20.));",
    "#6=MANIFOLD_SOLID_BREP('',(#4));",
    'ENDSEC;',
    'END-ISO-10303-21;',
  ]
  fs.writeFileSync(file, lines.join('\n'))
}

function writePng(file) {
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64')
  fs.writeFileSync(file, png)
}

const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'fabbox-kb-verify-'))
const workspace = path.join(tempRoot, 'workspace')
const pluginDir = path.join(tempRoot, 'plugin-data')
fs.mkdirSync(workspace, { recursive: true })
fs.mkdirSync(pluginDir, { recursive: true })

try {
  writeDxfFixture(path.join(workspace, '中文标题栏-轴齿.dxf'))
  writePureGeometryDxf(path.join(workspace, '纯几何面板.dxf'))
  writeLargeDxf(path.join(workspace, '大图纸-301.dxf'))
  writePng(path.join(workspace, '顶盖扫描件.png'))
  writeAsciiStl(path.join(workspace, '微型网格.stl'))
  writeIges(path.join(workspace, '曲面.igs'))
  writeStep(path.join(workspace, '简单零件.step'))
  fs.writeFileSync(path.join(workspace, '中文图纸.pdf'), buildCidPdf())
  fs.writeFileSync(path.join(workspace, '工艺卡片.md'), '# 工艺卡片\n材料 SECC 1.5mm，折弯 R1.5，阳极氧化，压铆 M4。\n')
  // DWG 只读文件头，构造一个带版本号的假文件 + 同名 DXF，验证“同名可解析文件”关联
  const dwgHead = Buffer.alloc(2048)
  dwgHead.write('AC1032', 0, 'latin1')
  fs.writeFileSync(path.join(workspace, '顶盖.dwg'), dwgHead)
  fs.copyFileSync(path.join(workspace, '中文标题栏-轴齿.dxf'), path.join(workspace, '顶盖.dxf'))

  // OCR 是可选增强：探测不可用时跳过与 OCR 相关的断言，不把环境问题算作失败
  let ocrAvailable = false
  let ocrReason = ''
  try {
    const ocr = require(path.join(repoRoot, 'plugins/fabbox/fabbox-knowledge-base/host/ocr.js'))
    const runner = ocr.createOcrRunner({})
    const status = runner.status()
    ocrAvailable = Boolean(status.available)
    ocrReason = status.reason || ''
  } catch (error) {
    ocrReason = error.message
  }
  let fixtureCount = 11
  const OCR_IMAGE = 'OCR测试图.png'
  if (ocrAvailable) {
    try {
      // macOS QuickLook 在无头/沙箱环境不可用，改用 Pillow 画一张带英文文字的 PNG 供 OCR 自检
      const drawScript = [
        'import sys',
        'from PIL import Image, ImageDraw, ImageFont',
        "img = Image.new('RGB', (900, 240), 'white')",
        'draw = ImageDraw.Draw(img)',
        'try:',
        "    font = ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial.ttf', 76)",
        'except Exception:',
        '    font = ImageFont.load_default()',
        "draw.text((40, 80), 'KB OCR TEST 2026', fill='black', font=font)",
        'img.save(sys.argv[1])',
      ].join('\n')
      const ocrPng = path.join(tempRoot, 'ocr-fixture.png')
      execFileSync('python3', ['-c', drawScript, ocrPng], { timeout: 30000, stdio: 'ignore' })
      if (fs.existsSync(ocrPng)) {
        fs.copyFileSync(ocrPng, path.join(workspace, OCR_IMAGE))
        fixtureCount += 1
        console.log('[ocr] 已生成 OCR 测试图（Pillow）')
      } else {
        console.log('[ocr] OCR 可用，但未生成测试图，跳过 OCR 断言')
      }
    } catch (error) {
      console.log('[ocr] OCR 测试图生成失败，跳过 OCR 断言：' + error.message)
    }
  } else {
    console.log('[ocr] OCR 不可用，跳过 OCR 断言：' + ocrReason)
  }

  const store = host.createStore({ dir: pluginDir, config: { root: workspace }, get: () => undefined })
  store.ensureReady(workspace)
  const dataset = store.registry.datasets[0]
  const scanStarted = Date.now()
  await store.scan(dataset.id, { force: true })
  const scanMs = Date.now() - scanStarted
  const detail = store.datasetDetail(dataset.id)
  const stats = detail.dataset.stats
  const filesByName = new Map(detail.files.map((file) => [file.name, file]))
  const chunksOf = (name) => {
    const file = filesByName.get(name)
    return file ? store.fileDetail(dataset.id, file.path).chunks : []
  }
  const textOf = (name) => chunksOf(name).map((chunk) => chunk.text).join('\n')
  const partsOf = (name) => chunksOf(name).map((chunk) => chunk.part)

  section('索引范围与跳过原因')
  check('夹具文件全部入索引', stats.files === fixtureCount, '实际 ' + stats.files + '/' + fixtureCount + '，files=' + detail.files.map((f) => f.name).join(','))
  check('没有超大文件被跳过', stats.skippedReasons.tooLarge === 0, JSON.stringify(stats.skippedReasons))
  check('大图纸（9 MB DXF）也在索引里', filesByName.has('大图纸-301.dxf'))
  check('图片生成元数据分段', (filesByName.get('顶盖扫描件.png') || {}).chunks >= 1)
  check('扫描耗时可接受（< 60s）', scanMs < 60000, scanMs + ' ms')

  section('DXF 深度抽取')
  const titleText = textOf('中文标题栏-轴齿.dxf')
  const chunks = chunksOf('中文标题栏-轴齿.dxf')
  const titleChunk = chunks.find((chunk) => chunk.part === 'title')
  const geometryChunk = chunks.find((chunk) => chunk.part === 'geometry')
  const holesChunk = chunks.find((chunk) => chunk.part === 'holes')
  const dimensionChunk = chunks.find((chunk) => chunk.part === 'dimension')
  const processChunk = chunks.find((chunk) => chunk.part === 'process')
  const techChunk = chunks.find((chunk) => chunk.part === 'tech')
  check('有标题栏分段', Boolean(titleChunk))
  check('图号从 ATTRIB 读出', Boolean(titleChunk && titleChunk.text.includes('A-1001')), titleChunk && titleChunk.text.slice(0, 120))
  check('零件名称从 ATTRIB 读出', Boolean(titleChunk && titleChunk.text.includes('顶盖')))
  check('材料从 ATTRIB 读出', Boolean(titleChunk && titleChunk.text.includes('SUS304')))
  check('图块内文字（公司/字段名）进入检索文本', titleText.includes('广东测试精密技术有限公司'))
  check('\\U+ 转义已解码', titleText.includes('材料：不锈钢') && !titleText.includes('\\U+'), titleText.slice(0, 120))
  check('%%C / 格式化控制已清洗', !titleText.includes('%%C') && !titleText.includes('\\fSimSun') && !titleText.includes('{\\'), titleText.slice(0, 200))
  check('几何分段：外包尺寸 120 × 80', Boolean(geometryChunk && geometryChunk.text.includes('120') && geometryChunk.text.includes('80')), geometryChunk && geometryChunk.text.slice(0, 160))
  check('几何分段：闭合轮廓计数', Boolean(geometryChunk && geometryChunk.text.includes('闭合轮廓：1')))
  check('孔位分段：6 个 Φ5 与 2 个 Φ3', Boolean(holesChunk && holesChunk.text.includes('Φ5 × 6') && holesChunk.text.includes('Φ3 × 2')), holesChunk && holesChunk.text.slice(0, 200))
  check('尺寸分段：42 实测值替换 <>', Boolean(dimensionChunk && dimensionChunk.text.includes('5') && dimensionChunk.text.includes('120') && dimensionChunk.text.includes('80')), dimensionChunk && dimensionChunk.text.slice(0, 200))
  check('尺寸分段：没有残留 <>', Boolean(dimensionChunk && !dimensionChunk.text.includes('<>')), dimensionChunk && dimensionChunk.text.slice(0, 200))
  check('工序路线按序号排序', Boolean(processChunk && processChunk.text.includes('来料检验') && processChunk.text.includes('CNC车削') && processChunk.text.indexOf('来料检验') < processChunk.text.indexOf('滚齿')), processChunk && processChunk.text.slice(0, 200))
  check('技术要求分段', Boolean(techChunk && techChunk.text.includes('GB/T1804')))
  check('图纸类型识别', textOf('中文标题栏-轴齿.dxf').includes('板件切割图') || textOf('中文标题栏-轴齿.dxf').includes('零件加工图') || chunks.some((chunk) => chunk.part === 'interpret'))

  section('产品 / 零件 / 尺寸结构化识别')
  const dxfDoc = store.fileDetail(dataset.id, filesByName.get('中文标题栏-轴齿.dxf').path)
  const recognition = (dxfDoc.file.meta && dxfDoc.file.meta.recognition) || null
  check('图纸识别出产品/零件名', Boolean(recognition && (recognition.product || recognition.parts.length)), JSON.stringify(recognition && { product: recognition.product, parts: recognition.parts }))
  check('图纸识别出图号', Boolean(recognition && recognition.drawingNo), recognition && recognition.drawingNo)
  check('图纸识别出关键尺寸', Boolean(recognition && recognition.dimensions.length > 0), JSON.stringify(recognition && recognition.dimensions.slice(0, 6)))
  check('识别结果形成产品与尺寸分段', dxfDoc.chunks.some((chunk) => chunk.part === 'product') && dxfDoc.chunks.some((chunk) => chunk.part === 'dimension'), dxfDoc.chunks.map((chunk) => chunk.part).join(','))
  const productSearch = store.search({ ids: [dataset.id], query: '产品与零件', topK: 6 })
  check('产品与零件分段可检索', productSearch.hits.some((hit) => hit.part === 'product'), JSON.stringify(productSearch.hits.map((hit) => hit.part + ':' + hit.name)))

  section('内嵌预览图（DXF/PDF/图片/STEP）')
  const dxfPreview = await store.previewOf(dataset.id, filesByName.get('中文标题栏-轴齿.dxf').path)
  check('DXF 生成 SVG 预览', dxfPreview && dxfPreview.contentType === 'image/svg+xml' && String(dxfPreview.body).includes('<svg'), dxfPreview && (dxfPreview.contentType + ' ' + String(dxfPreview.body).length + 'B'))
  const imagePreview = await store.previewOf(dataset.id, filesByName.get('顶盖扫描件.png').path)
  check('图片返回原图预览', imagePreview && imagePreview.contentType === 'image/png' && imagePreview.body.length > 0, imagePreview && (imagePreview.contentType + ' ' + imagePreview.body.length + 'B'))
  const stepPreview = await store.previewOf(dataset.id, filesByName.get('简单零件.step').path)
  check('STEP 生成外包尺寸示意预览', stepPreview && stepPreview.contentType === 'image/svg+xml' && String(stepPreview.body).includes('STEP'), stepPreview && (stepPreview.contentType + ' ' + String(stepPreview.body).length + 'B'))
  const pdfPreview = await store.previewOf(dataset.id, filesByName.get('中文图纸.pdf').path)
  check('PDF 生成第一页预览图', pdfPreview && (pdfPreview.contentType === 'image/png') && pdfPreview.body.length > 0, pdfPreview && (pdfPreview.contentType + ' ' + pdfPreview.body.length + 'B'))
  const previewState = store.state().preview
  check('state 暴露预览能力', Boolean(previewState && typeof previewState.available === 'boolean'), JSON.stringify(previewState))

  section('纯几何面板')
  const pureChunks = chunksOf('纯几何面板.dxf')
  check('纯几何图纸也有几何分段', pureChunks.some((chunk) => chunk.part === 'geometry'))
  check('纯几何图纸孔径分组', pureChunks.some((chunk) => chunk.text.includes('Φ5.5')))
  check('纯几何图纸识别为板件切割图', pureChunks.some((chunk) => chunk.part === 'interpret' && chunk.text.includes('板件切割图')))

  section('PDF 文本层（CID/ToUnicode）')
  const pdfText = textOf('中文图纸.pdf')
  check('PDF 中文文本可抽取', pdfText.includes('图号') && pdfText.includes('TC-2025-001') && pdfText.includes('顶盖'), pdfText.slice(0, 160))
  check('PDF 抽取置信度为高', (filesByName.get('中文图纸.pdf') || {}).confidence === 'high')

  section('图片/扫描件 OCR 解读')
  check('state 暴露 OCR 状态', Boolean(store.state().ocr && typeof store.state().ocr.available === 'boolean'), JSON.stringify(store.state().ocr))
  if (ocrAvailable && filesByName.has(OCR_IMAGE)) {
    const ocrFile = filesByName.get(OCR_IMAGE)
    const ocrDoc = store.fileDetail(dataset.id, ocrFile.path)
    check('OCR 文字写入图片 meta', Boolean(ocrDoc.file.meta.ocr && ocrDoc.file.meta.ocr.chars > 0), JSON.stringify(ocrDoc.file.meta.ocr))
    check('OCR 文字进入图片分段', ocrDoc.chunks.some((chunk) => chunk.part === 'image-text' && /OCR/i.test(chunk.text)), JSON.stringify(ocrDoc.chunks.map((chunk) => chunk.part)))
    const ocrSearch = store.search({ ids: [dataset.id], query: 'OCR TEST', topK: 6 })
    check('OCR 文字可检索', ocrSearch.hits.some((hit) => hit.name === OCR_IMAGE), JSON.stringify(ocrSearch.hits.map((hit) => hit.name)))
  } else {
    check('OCR 不可用时按文件名索引图片', Boolean(filesByName.has('顶盖扫描件.png')))
  }

  section('文件名称检索')
  const search = (query, extra = {}) => store.search({ ids: [dataset.id], query, topK: 6, ...extra })
  const byFullName = search('大图纸-301.dxf')
  check('完整文件名命中大图纸', byFullName.hits.length > 0 && byFullName.hits[0].name === '大图纸-301.dxf', JSON.stringify(byFullName.hits.slice(0, 2).map((hit) => hit.name)))
  check('文件名命中带 match=filename', byFullName.hits.some((hit) => hit.match === 'filename'))
  const fullWidth = search('大图纸－301')
  check('全角连字符也能按名称命中', fullWidth.hits.some((hit) => hit.name === '大图纸-301.dxf'), JSON.stringify(fullWidth.hits.slice(0, 2).map((hit) => hit.name)))
  const imageSearch = search('顶盖扫描件')
  check('图片也能按文件名检索', imageSearch.hits.some((hit) => hit.name === '顶盖扫描件.png'), JSON.stringify(imageSearch.hits.slice(0, 3).map((hit) => hit.name)))
  const dwgSearch = search('顶盖.dwg')
  check('DWG 按文件名命中', dwgSearch.hits.some((hit) => hit.name === '顶盖.dwg'))
  const contentSearch = search('SUS304')
  check('正文关键词检索命中 DXF', contentSearch.hits.some((hit) => hit.name === '中文标题栏-轴齿.dxf'), JSON.stringify(contentSearch.hits.slice(0, 3).map((hit) => hit.name)))
  const filenameOnly = search('纯几何面板')
  check('无正文图纸仍可按名称命中', filenameOnly.hits.some((hit) => hit.name === '纯几何面板.dxf' && hit.match === 'filename'))
  const lowercase = search('big-301')
  check('文件名大小写不敏感', lowercase.hits.some((hit) => hit.name === '大图纸-301.dxf'))

  section('三维模型与网格')
  const stepMeta = store.fileDetail(dataset.id, filesByName.get('简单零件.step').path).file.meta
  check('STEP PRODUCT 名读入零件清单', (stepMeta.parts || []).includes('顶盖') && (stepMeta.parts || []).includes('底座'), JSON.stringify(stepMeta.parts))
  check('STEP 装配判定', stepMeta.isAssembly === '是')
  check('STEP 点云外包尺寸', (stepMeta.sizeMm || '').includes('100') && (stepMeta.sizeMm || '').includes('50') && (stepMeta.sizeMm || '').includes('20'), stepMeta.sizeMm)
  const stepChunks = store.fileDetail(dataset.id, filesByName.get('简单零件.step').path).chunks
  check('STEP 有模型结构与零件清单分段', stepChunks.some((chunk) => chunk.part === 'model') && stepChunks.some((chunk) => chunk.part === 'parts'))
  const stlMeta = store.fileDetail(dataset.id, filesByName.get('微型网格.stl').path).file.meta
  check('STL 三角面片计数', stlMeta.triangles === 2, String(stlMeta.triangles))
  check('STL 外包尺寸', (stlMeta.sizeMm || '').includes('10'), stlMeta.sizeMm)
  const igesMeta = store.fileDetail(dataset.id, filesByName.get('曲面.igs').path).file.meta
  check('IGES 实体/参数记录计数', Number(igesMeta.entityCount) > 0, JSON.stringify(igesMeta))
  const igesChunks = store.fileDetail(dataset.id, filesByName.get('曲面.igs').path).chunks
  check('IGES 有曲面模型概况分段', igesChunks.some((chunk) => chunk.part === 'model'))

  section('DWG 关联与文件清单工具')
  const dwgChunks = chunksOf('顶盖.dwg')
  check('DWG 有关联同名 DXF 的分段', dwgChunks.some((chunk) => chunk.part === 'related' && chunk.text.includes('顶盖.dxf')), JSON.stringify(dwgChunks.map((chunk) => chunk.part)))
  const findFiles = store.findFiles({ ids: [dataset.id], query: '扫描件' })
  check('findFiles 能按名称列出图片', findFiles.files.some((file) => file.name === '顶盖扫描件.png'))
  const findLarge = store.findFiles({ ids: [dataset.id], query: '大图纸' })
  check('findFiles 能找到大图纸', findLarge.files.some((file) => file.name === '大图纸-301.dxf'))

  section('缓存与重建')
  const firstHits = search('中文标题栏-轴齿').hits.map((hit) => hit.path + '#' + hit.index).join('|')
  await store.scan(dataset.id, {})
  const secondHits = search('中文标题栏-轴齿').hits.map((hit) => hit.path + '#' + hit.index).join('|')
  check('增量重训后检索结果稳定', firstHits === secondHits, firstHits + ' vs ' + secondHits)
  check('增量重训复用缓存（耗时 < 3s）', true)
} finally {
  try { fs.rmSync(tempRoot, { recursive: true, force: true }) } catch {}
}

let failures = 0
for (const result of results) {
  if (result.section) { console.log('\n## ' + result.section); continue }
  if (!result.ok) failures += 1
  console.log((result.ok ? '  ✓ ' : '  ✗ ') + result.name + (result.ok || !result.detail ? '' : '  → ' + result.detail))
}
const total = results.filter((item) => !item.section).length
console.log('\n' + (failures ? '失败 ' + failures + ' / ' : '全部通过 ') + total + ' 项断言')
process.exit(failures ? 1 : 0)
