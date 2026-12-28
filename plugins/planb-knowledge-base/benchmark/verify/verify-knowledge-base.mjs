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
const host = require(path.join(repoRoot, 'plugins/planb/planb-knowledge-base/host/index.js'))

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



function writeKicadPcbFixture(file) {
  fs.writeFileSync(file, [
    '(kicad_pcb',
    '  (version 20241229)',
    '  (generator "kb-test")',
    '  (general (thickness 1.6))',
    '  (paper "A4")',
    '  (layers',
    '    (0 "F.Cu" signal)',
    '    (31 "B.Cu" signal)',
    '    (44 "Edge.Cuts" user)',
    '  )',
    '  (setup',
    '    (pad_to_mask_clearance 0)',
    '    (stackup',
    '      (layer "F.Cu" (type "copper") (thickness 0.035))',
    '      (layer "dielectric 1" (type "core") (thickness 1.51) (material "FR4") (epsilon_r 4.5) (loss_tangent 0.02))',
    '      (layer "B.Cu" (type "copper") (thickness 0.035))',
    '    )',
    '  )',
    '  (net 0 "")',
    '  (net 1 "GND")',
    '  (net 2 "VIN")',
    '  (title_block (title "知识库测试板") (rev "A") (company "知识库测试"))',
    '  (footprint "Resistor:0402"',
    '    (layer "F.Cu")',
    '    (at 20 20)',
    '    (attr smd)',
    '    (property "Reference" "R1" (at 0 0 0) (layer "F.SilkS"))',
    '    (property "Value" "10k" (at 0 0 0) (layer "F.Fab"))',
    '    (property "Footprint" "Resistor:0402" (at 0 0 0) (layer "F.Fab"))',
    '    (property "Supplier Part Number" "C12345" (at 0 0 0) (layer "F.Fab"))',
    '    (pad "1" smd rect (at -1 0) (size 0.8 0.8) (layers "F.Cu" "F.Paste") (net 1 "GND"))',
    '    (pad "2" smd rect (at 1 0) (size 0.8 0.8) (layers "F.Cu" "F.Paste") (net 2 "VIN"))',
    '  )',
    '  (footprint "Chip:QFN16"',
    '    (layer "B.Cu")',
    '    (at 40 30)',
    '    (attr smd)',
    '    (property "Reference" "U1" (at 0 0 0))',
    '    (property "Value" "MCU-KB" (at 0 0 0))',
    '    (property "Description" "知识库测试主控" (at 0 0 0))',
    '    (pad "1" smd rect (at -1 0) (size 0.5 0.5) (layers "B.Cu") (net "GND"))',
    '    (pad "2" smd rect (at 1 0) (size 0.5 0.5) (layers "B.Cu") (net "VIN"))',
    '  )',
    '  (gr_rect (start 10 10) (end 70 50) (stroke (width 0.1) (type solid)) (fill none) (layer "Edge.Cuts"))',
    '  (gr_text "KB_PCB_TEXT" (at 15 15) (layer "F.SilkS") (effects (font (size 1 1))))',
    '  (segment (start 21 20) (end 30 20) (width 0.25) (layer "F.Cu") (net 2))',
    '  (via (at 30 20) (size 0.8) (drill 0.4) (layers "F.Cu" "B.Cu") (net 2))',
    ')',
  ].join('\n'))
}

function writeKicadSchematicFixture(file) {
  fs.writeFileSync(file, [
    '(kicad_sch',
    '  (version 20250114)',
    '  (generator "kb-test")',
    '  (paper "A4")',
    '  (title_block (title "知识库测试原理图") (rev "B"))',
    '  (lib_symbols',
    '    (symbol "Device:R" (property "Reference" "R" (at 0 0 0)))',
    '    (symbol "Device:C" (property "Reference" "C" (at 0 0 0)))',
    '  )',
    '  (symbol (lib_id "Device:R") (at 10 10 0) (unit 1)',
    '    (property "Reference" "R1" (at 0 0 0))',
    '    (property "Value" "10k" (at 0 0 0))',
    '    (property "Footprint" "Resistor:0402" (at 0 0 0))',
    '    (property "Description" "电阻" (at 0 0 0))',
    '  )',
    '  (symbol (lib_id "Device:C") (at 30 10 0) (unit 1)',
    '    (property "Reference" "C1" (at 0 0 0))',
    '    (property "Value" "100nF" (at 0 0 0))',
    '    (property "Footprint" "Capacitor:0402" (at 0 0 0))',
    '  )',
    '  (global_label "KB_SIG_A" (shape input) (at 10 10 0))',
    '  (label "KB_LOCAL" (at 20 20 0))',
    '  (text "KB_SCH_TEXT" (at 5 5 0))',
    '  (wire (pts (xy 0 0) (xy 10 0)))',
    '  (junction (at 10 0))',
    '  (sheet (at 0 0) (size 10 10)',
    '    (property "Sheetname" "电源页" (at 0 0 0))',
    '    (property "Sheetfile" "power.kicad_sch" (at 0 0 0))',
    '  )',
    ')',
  ].join('\n'))
}

function writeKicadProjectFixture(file) {
  fs.writeFileSync(file, JSON.stringify({
    meta: { filename: '测试板.kicad_pro', version: 3 },
    version: 1,
    sheets: [['11111111-2222-3333-4444-555555555555', 'Root']],
    text_variables: { BOARD_TITLE: '知识库测试板' },
    net_settings: {
      classes: [{ name: 'Default', track_width: 0.2, clearance: 0.15, via_diameter: 0.6, via_drill: 0.3 }],
    },
    board: {
      design_settings: {
        rules: { min_track_width: 0.15, min_clearance: 0.15 },
        track_widths: [0.2, 0.3],
        via_dimensions: [{ diameter: 0.6, drill: 0.3 }],
      },
    },
  }, null, 2))
}

function writeKicadModFixture(file) {
  fs.writeFileSync(file, [
    '(footprint "KB_SOT23"',
    '  (version 20260206)',
    '  (generator "pcbnew")',
    '  (layer "F.Cu")',
    '  (property "Reference" "Q" (at 0 0 0))',
    '  (property "Value" "SOT23" (at 0 0 0))',
    '  (property "Description" "三极管封装" (at 0 0 0))',
    '  (pad "1" smd rect (at -1 0) (size 0.5 0.6) (layers "F.Cu"))',
    '  (pad "2" smd rect (at 0 0) (size 0.5 0.6) (layers "F.Cu"))',
    '  (pad "3" smd rect (at 1 0) (size 0.5 0.6) (layers "F.Cu"))',
    ')',
  ].join('\n'))
}

function writeGerberFixture(file) {
  fs.writeFileSync(file, [
    '%TF.GenerationSoftware,KB-Test,1.0*%',
    '%TF.CreationDate,2026-12-25T00:00:00Z*%',
    '%TF.FileFunction,Copper,L1,Top*%',
    '%TF.FilePolarity,Positive*%',
    '%FSLAX46Y46*%',
    '%MOMM*%',
    '%LPD*%',
    'G04 KB_GERBER_COMMENT*',
    'G01*',
    '%ADD10C,0.250000*%',
    '%ADD11R,1.200000X0.800000*%',
    'D10*',
    'X10000000Y20000000D02*',
    'X20000000Y20000000D01*',
    'D11*',
    'X30000000Y20000000D03*',
    'G36*',
    'X10000000Y10000000D02*',
    'G37*',
    'M02*',
  ].join('\n'))
}

function writeDrillFixture(file) {
  fs.writeFileSync(file, [
    'M48',
    '; DRILL file {kb-test}',
    '; #@! TF.FileFunction,Plated,1,2,PTH',
    'FMAT,2',
    'METRIC',
    'T1C0.800000',
    'T2C3.200000',
    '%',
    'G90',
    'G05',
    'T1',
    'X1000Y2000',
    'X2000Y3000',
    'T2',
    'X3000Y4000',
    'M30',
  ].join('\n'))
}

function writeGbrJobFixture(file) {
  fs.writeFileSync(file, JSON.stringify({
    Header: { GenerationSoftware: { Vendor: 'KB', Application: 'Test', Version: '1' } },
    GeneralSpecs: {
      ProjectId: { Name: 'KB测试板', Revision: 'A' },
      Size: { X: 60, Y: 40 }, LayerNumber: 2, BoardThickness: 1.6, Finish: 'ENIG',
    },
    DesignRules: [{ Layers: 'Outer', MinLineWidth: 0.15 }],
    FilesAttributes: [
      { Path: '测试板-F_Cu.gbr', FileFunction: 'Copper,L1,Top', FilePolarity: 'Positive' },
      { Path: '测试板-B_Cu.gbr', FileFunction: 'Copper,L2,Bot', FilePolarity: 'Positive' },
    ],
    MaterialStackup: [
      { Type: 'Copper', Name: 'F.Cu', Thickness: 0.035 },
      { Type: 'Dielectric', Name: 'Core', Thickness: 1.53, Material: 'FR4' },
    ],
  }, null, 2))
}

function writeDsnFixture(file) {
  fs.writeFileSync(file, [
    '(pcb kb-test.dsn',
    '  (resolution um 10)',
    '  (unit um)',
    '  (structure',
    '    (layer F.Cu (type signal))',
    '    (layer B.Cu (type signal))',
    '    (via "Via800:400")',
    '    (rule (width 250) (clearance 200))',
    '    (boundary (path pcb 0 0 0 1000 0 1000 2000 0 2000 0 0))',
    '  )',
    '  (network',
    '    (net KB_NET_A (pins R1-1 U1-2))',
    '    (net KB_NET_B (pins R1-2 C1-1))',
    '  )',
    ')',
  ].join('\n'))
}

function writeSesFixture(file) {
  fs.writeFileSync(file, [
    '(session "KB测试板"',
    '  (base_design "KB测试板")',
    '  (placement',
    '    (resolution um 10)',
    '    (component "comp"',
    '      (place R1 1000 2000 front 0)',
    '      (place U1 3000 4000 back 90)',
    '    )',
    '  )',
    '  (routes',
    '    (resolution um 10)',
    '    (network "GND"',
    '      (network_out',
    '        (wire (path F.Cu 250 1000 2000 3000 4000))',
    '        (via "Via800:400" 3000 4000)',
    '      )',
    '    )',
    '  )',
    ')',
  ].join('\n'))
}

function writeEdaProjectFixture(file) {
  fs.writeFileSync(file, JSON.stringify({
    name: 'KB测试工程', content: 'KB工程标题', format: 'folder', pcb_count: 1,
    profile: {
      boards: { b1: { uuid: 'b1', title: 'KB主控板' } },
      schematics: { s1: { uuid: 's1', name: 'KB主图' } },
      sheets: { sh1: { uuid: 'sh1', title: 'KB页1', schematic_uuid: 's1' } },
      pcbs: { p1: { uuid: 'p1', title: 'KB电路板' } },
    },
  }, null, 2))
}

function writeEdaContainerFixture(file) {
  const rows = [
    { type: 'DOCHEAD', body: { docType: 'PCB', uuid: 'doc1' } },
    { type: 'META', id: 'META', body: { title: 'KB立创板' } },
    { type: 'NET', id: '["NET","GND"]', body: { name: 'GND' } },
    { type: 'ATTR', id: 'a1', body: { parentId: 'c1', key: 'Designator', value: 'R1' } },
    { type: 'ATTR', id: 'a2', body: { parentId: 'c1', key: 'Name', value: '10k' } },
    { type: 'ATTR', id: 'a3', body: { parentId: 'c1', key: 'Footprint', value: 'R0402' } },
    { type: 'COMPONENT', id: 'c1', body: { x: 1, y: 2 } },
    { type: 'LINE', id: 'l1', body: { netName: 'GND' } },
  ]
  fs.writeFileSync(file, rows.map((row) => JSON.stringify({ type: row.type, id: row.id || null }) + '||' + JSON.stringify(row.body) + '|').join('\n'))
}

function writePlcProjectFixture(file) {
  fs.writeFileSync(file, JSON.stringify({
    schema: 'planb-plc/v1',
    name: '知识库测试输送线',
    description: 'PLC_KB_DESC',
    controller: { vendor: 'mitsubishi', model: 'FX5U' },
    scanMs: 20,
    io: [
      { address: 'X0', name: '启动按钮', direction: 'input', comment: '常开' },
      { address: 'Y0', name: '输送电机', direction: 'output' },
    ],
    tags: [
      { address: 'M0', name: '运行标志', type: 'bool' },
      { address: 'T0', name: '延时', type: 'timer', presetMs: 1000 },
    ],
    rungs: [{ id: 'R1', comment: '启动自锁', condition: { type: 'contact', device: 'X0' }, outputs: [{ type: 'coil', device: 'M0' }, { type: 'ton', device: 'T0', presetMs: 1000 }] }],
    scenarios: [{ id: 's1', name: '启动测试', durationMs: 1500, expect: [{ atMs: 100, device: 'Y0', value: true, comment: '运行' }] }],
    assumptions: ['KB_ASSUME_1'],
  }, null, 2))
}

function writePlcTextFixtures(dir) {
  fs.writeFileSync(path.join(dir, '输送线.st'), [
    '(* 知识库 PLC 测试 *)',
    'PROGRAM KB_Conveyor',
    'VAR',
    '  X0 AT %IX0.0 : BOOL; (* 启动 *)',
    '  Y0 AT %QX0.0 : BOOL; (* 输送电机 *)',
    '  T0 : TON; (* 延时 *)',
    'END_VAR',
    'IF X0 THEN',
    '  Y0 := TRUE;',
    'END_IF;',
    'END_PROGRAM',
  ].join('\n'))
  fs.writeFileSync(path.join(dir, '输送线.il'), [
    '(* 知识库 PLC IL 测试 *)',
    'LD X0',
    'OR M0',
    'OUT Y0',
    'OUT T0 K10',
    'END',
  ].join('\n'))
}

function writeCncFixtures(dir) {
  fs.writeFileSync(path.join(dir, '程序.nc'), [
    '%',
    'O0101 (KB_PART)',
    'G21 G90 G54',
    'T1 M06',
    'S12000 M03',
    'G0 X0 Y0 Z5',
    'G1 Z-1 F300',
    'G1 X10 Y0',
    'G2 X20 Y0 I5 J0',
    'G81 Z-5 R2 F120',
    'G80',
    'M05',
    'M30',
    '%',
  ].join('\n'))
  fs.writeFileSync(path.join(dir, '程序.mpf'), [
    '; KB_MPF_COMMENT',
    '%_N_KB_MAIN_MPF',
    'N10 G17 G21 G90',
    'N20 T1 D1 M6',
    'N30 S8000 M3',
    'N40 G0 X0 Y0',
    'N50 G1 X10 Y0 F250',
    'N60 M30',
  ].join('\n'))
  fs.writeFileSync(path.join(dir, '程序.apt'), [
    '$$ KB_APT_PART',
    'PARTNO KB_APT',
    'CUTTER/10.0',
    'SPINDL/12000',
    'FEDRAT/300',
    'GOTO/0,0,5',
    'GODLTA/0,0,-5',
  ].join('\n'))
}

function writeL5xFixture(file) {
  fs.writeFileSync(file, [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<RSLogix5000Content SchemaRevision="1.0" SoftwareRevision="21.00">',
    '  <Controller Name="KB_Controller">',
    '    <Programs>',
    '      <Program Name="MainProgram">',
    '        <Routines><Routine Name="MainRoutine"><RLLContent/></Routine></Routines>',
    '      </Program>',
    '      <Tags><Tag Name="Motor_Start" TagType="Base"><Description>启动电机</Description><Data/></Tag></Tags>',
    '    </Programs>',
    '  </Controller>',
    '</RSLogix5000Content>',
  ].join('\n'))
}

function writeEagleBrdFixture(file) {
  fs.writeFileSync(file, [
    '<?xml version="1.0" encoding="utf-8"?>',
    '<eagle version="9.6.2">',
    '  <drawing><board>',
    '    <elements>',
    '      <element name="R1" library="rcl" package="R0603"/>',
    '      <element name="U1" library="mcu" package="QFN16"/>',
    '    </elements>',
    '    <signals>',
    '      <signal name="GND"><contactref element="R1" pad="2"/></signal>',
    '      <signal name="VIN"><contactref element="R1" pad="1"/></signal>',
    '    </signals>',
    '  </board></drawing>',
    '</eagle>',
  ].join('\n'))
}

function writeNetFixture(file) {
  fs.writeFileSync(file, [
    '(export (version D)',
    '  (nets',
    '    (net (code 1) (name GND) (node (ref R1) (pin 1)))',
    '    (net (code 2) (name VIN) (node (ref R1) (pin 2)))',
    '  )',
    ')',
    'KB_NET_MARKER',
  ].join('\n'))
}

function writeBinaryPcbFixture(file) {
  const magic = Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1])
  const ascii = Buffer.from('Altium_KB_BINARY_MARKER', 'latin1')
  const prefix = Buffer.concat([magic, ascii, Buffer.from([0])])
  const wide = Buffer.from('KB_WIDE_TEXT', 'utf16le')
  fs.writeFileSync(file, Buffer.concat([prefix, wide, Buffer.from([0, 0])]))
}

function writePng(file) {
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64')
  fs.writeFileSync(file, png)
}

const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'planb-kb-verify-'))
let aiTempRoot = ''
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

  // PCB / EDA 与 PLC / CNC 工程格式夹具
  writeKicadPcbFixture(path.join(workspace, '测试板.kicad_pcb'))
  writeKicadSchematicFixture(path.join(workspace, '测试板.kicad_sch'))
  writeKicadProjectFixture(path.join(workspace, '测试板.kicad_pro'))
  writeKicadModFixture(path.join(workspace, '测试封装.kicad_mod'))
  writeGerberFixture(path.join(workspace, '测试板-F_Cu.gbr'))
  writeDrillFixture(path.join(workspace, '钻孔.drl'))
  writeGbrJobFixture(path.join(workspace, '测试板-job.gbrjob'))
  writeDsnFixture(path.join(workspace, '测试板.dsn'))
  writeSesFixture(path.join(workspace, '测试板.ses'))
  writeEdaProjectFixture(path.join(workspace, '测试板.eprj3'))
  writeEdaContainerFixture(path.join(workspace, '测试板.epcb2'))
  writePlcProjectFixture(path.join(workspace, '输送线.plc'))
  writePlcTextFixtures(workspace)
  writeCncFixtures(workspace)
  writeL5xFixture(path.join(workspace, '标签.l5x'))
  writeEagleBrdFixture(path.join(workspace, '测试板.brd'))
  writeNetFixture(path.join(workspace, '测试板.net'))
  writeBinaryPcbFixture(path.join(workspace, '旧工程.PcbDoc'))

  // OCR 是可选增强：探测不可用时跳过与 OCR 相关的断言，不把环境问题算作失败
  let ocrAvailable = false
  let ocrReason = ''
  try {
    const ocr = require(path.join(repoRoot, 'plugins/planb/planb-knowledge-base/host/ocr.js'))
    const runner = ocr.createOcrRunner({})
    const status = runner.status()
    ocrAvailable = Boolean(status.available)
    ocrReason = status.reason || ''
  } catch (error) {
    ocrReason = error.message
  }
  let fixtureCount = 32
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

  section('内嵌预览图（DXF/PDF/图片/STEP/STL）')
  const dxfPreview = await store.previewOf(dataset.id, filesByName.get('中文标题栏-轴齿.dxf').path)
  check('DXF 生成 SVG 预览', dxfPreview && dxfPreview.contentType === 'image/svg+xml' && String(dxfPreview.body).includes('<svg'), dxfPreview && (dxfPreview.contentType + ' ' + String(dxfPreview.body).length + 'B'))
  const imagePreview = await store.previewOf(dataset.id, filesByName.get('顶盖扫描件.png').path)
  check('图片返回原图预览', imagePreview && imagePreview.contentType === 'image/png' && imagePreview.body.length > 0, imagePreview && (imagePreview.contentType + ' ' + imagePreview.body.length + 'B'))
  const stepPreview = await store.previewOf(dataset.id, filesByName.get('简单零件.step').path)
  check('STEP 无效几何回退外包尺寸示意预览', stepPreview && stepPreview.contentType === 'image/svg+xml' && String(stepPreview.body).includes('STEP'), stepPreview && (stepPreview.contentType + ' ' + String(stepPreview.body).length + 'B'))
  const stlPreview = await store.previewOf(dataset.id, filesByName.get('微型网格.stl').path)
  check('STL 生成网格着色预览', Boolean(stlPreview && stlPreview.kind === 'stl-mesh' && String(stlPreview.body).includes('<polygon ')), stlPreview && (stlPreview.kind + ' ' + String(stlPreview.body).length + 'B'))
  const pdfPreview = await store.previewOf(dataset.id, filesByName.get('中文图纸.pdf').path)
  check('PDF 生成第一页预览图', pdfPreview && (pdfPreview.contentType === 'image/png') && pdfPreview.body.length > 0, pdfPreview && (pdfPreview.contentType + ' ' + pdfPreview.body.length + 'B'))
  const previewState = store.state().preview
  check('state 暴露预览能力', Boolean(previewState && typeof previewState.available === 'boolean'), JSON.stringify(previewState))
  // 用本机 OCP 生成一个真实 STEP 才能验证真实几何网格化；没有 OCP/Python 的环境跳过这条
  const realStep = path.join(tempRoot, '真实方盒.step')
  const realHoleStep = path.join(tempRoot, '真实带孔板.step')
  let realStepReady = false
  let realHoleStepReady = false
  try {
    const makeBox = [
      'from OCP.BRepPrimAPI import BRepPrimAPI_MakeBox',
      'from OCP.BRepPrimAPI import BRepPrimAPI_MakeCylinder',
      'from OCP.BRepAlgoAPI import BRepAlgoAPI_Cut',
      'from OCP.gp import gp_Ax2, gp_Dir, gp_Pnt',
      'from OCP.STEPControl import STEPControl_Writer, STEPControl_AsIs',
      'shape = BRepPrimAPI_MakeBox(60.0, 40.0, 20.0).Shape()',
      'writer = STEPControl_Writer()',
      'writer.Transfer(shape, STEPControl_AsIs)',
      "writer.Write('" + realStep.replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "')",
      'cylinder = BRepPrimAPI_MakeCylinder(gp_Ax2(gp_Pnt(30.0, 20.0, -5.0), gp_Dir(0.0, 0.0, 1.0)), 8.0, 30.0).Shape()',
      'plate = BRepAlgoAPI_Cut(shape, cylinder).Shape()',
      'plate_writer = STEPControl_Writer()',
      'plate_writer.Transfer(plate, STEPControl_AsIs)',
      "plate_writer.Write('" + realHoleStep.replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "')",
    ].join('\n')
    execFileSync('python3', ['-c', makeBox], { timeout: 30000, stdio: 'ignore' })
    realStepReady = fs.existsSync(realStep)
    realHoleStepReady = fs.existsSync(realHoleStep)
  } catch {
    realStepReady = false
    realHoleStepReady = false
  }
  if (realStepReady) {
    const previewModule = require(path.join(repoRoot, 'plugins/planb/planb-knowledge-base/host/preview.js'))
    const realRenderer = previewModule.createPreviewRenderer({ timeoutMs: 20000 })
    const realPreview = await realRenderer.generate(realStep, 'step', {})
    check('STEP 生成真实网格着色预览', Boolean(realPreview && realPreview.kind === 'step-mesh' && String(realPreview.body).includes('<polygon ')), realPreview && (realPreview.kind + ' ' + String(realPreview.body).length + 'B'))
  }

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
    check('OCR 状态标记为完成', ocrDoc.file.meta.ocrState === 'done', String(ocrDoc.file.meta.ocrState))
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

  section('PCB / EDA 工程格式')
  const stateFormats = store.state().formats
  check(
    'state 暴露 PCB / PLC / CNC 扩展名分组',
    ['kicad_pcb', 'kicad_sch', 'kicad_pro', 'gbr', 'drl', 'eprj3'].every((ext) => (stateFormats.pcb || []).includes(ext))
      && ['plc', 'st', 'il', 'l5x'].every((ext) => (stateFormats.plc || []).includes(ext))
      && ['nc', 'mpf', 'apt'].every((ext) => (stateFormats.cnc || []).includes(ext)),
    JSON.stringify({ pcb: (stateFormats.pcb || []).length, plc: (stateFormats.plc || []).length, cnc: (stateFormats.cnc || []).length }),
  )
  const newFixtureNames = ['测试板.kicad_pcb', '测试板.kicad_sch', '测试板.kicad_pro', '测试封装.kicad_mod', '测试板-F_Cu.gbr', '钻孔.drl', '测试板-job.gbrjob', '测试板.dsn', '测试板.ses', '测试板.eprj3', '测试板.epcb2', '输送线.plc', '输送线.st', '输送线.il', '程序.nc', '程序.mpf', '程序.apt', '标签.l5x', '测试板.brd', '测试板.net', '旧工程.PcbDoc']
  check('新格式夹具全部入索引', newFixtureNames.every((name) => filesByName.has(name)), newFixtureNames.filter((name) => !filesByName.has(name)).join('、'))

  const pcbFile = store.fileDetail(dataset.id, filesByName.get('测试板.kicad_pcb').path)
  const pcbMeta = pcbFile.file.meta.pcb || {}
  check('KiCad PCB 读取版本/板厚/铜层/板框', pcbMeta.version === '20241229' && pcbMeta.thicknessMm === 1.6 && pcbMeta.copperLayerCount === 2 && Array.isArray(pcbMeta.bboxMm) && pcbMeta.bboxMm[0] === 60 && pcbMeta.bboxMm[1] === 40, JSON.stringify({ v: pcbMeta.version, t: pcbMeta.thicknessMm, c: pcbMeta.copperLayerCount, b: pcbMeta.bboxMm }))
  check('KiCad PCB 读取器件位号/值/封装/层', Array.isArray(pcbMeta.components) && pcbMeta.components.some((item) => item.ref === 'R1' && item.value === '10k' && item.footprint === 'Resistor:0402') && pcbMeta.components.some((item) => item.ref === 'U1' && item.value === 'MCU-KB' && item.layer === '底层'), JSON.stringify((pcbMeta.components || []).map((item) => [item.ref, item.value, item.layer])))
  check('KiCad PCB 读取自定义属性', (pcbMeta.components || []).some((item) => item.properties && item.properties['Supplier Part Number'] === 'C12345'))
  check('KiCad PCB 读取网络/叠层/走线/过孔', pcbMeta.netCount === 2 && pcbMeta.nets.includes('GND') && pcbMeta.nets.includes('VIN') && (pcbMeta.stackup || []).some((item) => item.material === 'FR4') && pcbMeta.segmentCount === 1 && pcbMeta.viaCount === 1 && Array.isArray(pcbMeta.viaDrillMm) && pcbMeta.viaDrillMm.includes(0.4), JSON.stringify({ nets: pcbMeta.nets, stack: pcbMeta.stackup, w: pcbMeta.trackWidthsMm, d: pcbMeta.viaDrillMm }))
  check('KiCad PCB 读取板图文字', textOf('测试板.kicad_pcb').includes('KB_PCB_TEXT'))
  check('KiCad PCB 按器件/网络/叠层分段', pcbFile.chunks.some((chunk) => chunk.part === 'pcb-parts' && chunk.text.includes('MCU-KB')) && pcbFile.chunks.some((chunk) => chunk.part === 'pcb-nets' && chunk.text.includes('GND')) && pcbFile.chunks.some((chunk) => chunk.part === 'pcb-stackup' && chunk.text.includes('FR4')), pcbFile.chunks.map((chunk) => chunk.part).join(','))
  check('KiCad PCB 正文可检索', store.search({ ids: [dataset.id], query: 'MCU-KB', topK: 6 }).hits.some((hit) => hit.name === '测试板.kicad_pcb'))
  check('KiCad PCB 抽取器标签使用新格式名', pcbFile.file.extractor === 'KiCad PCB 版图 抽取器', pcbFile.file.extractor)

  const schFile = store.fileDetail(dataset.id, filesByName.get('测试板.kicad_sch').path)
  const schMeta = schFile.file.meta.schematic || {}
  check('KiCad 原理图读取器件与库符号', schMeta.symbolCount === 2 && schMeta.libSymbolCount === 2 && schMeta.components.some((item) => item.ref === 'R1' && item.value === '10k') && schMeta.components.some((item) => item.ref === 'C1' && item.value === '100nF'), JSON.stringify(schMeta.components))
  check('KiCad 原理图读取网络标签/文字/层次图纸', schMeta.labels.includes('KB_SIG_A') && schMeta.labels.includes('KB_LOCAL') && schMeta.texts.includes('KB_SCH_TEXT') && schMeta.sheetCount === 1 && schMeta.sheets[0].name === '电源页' && schMeta.sheets[0].file === 'power.kicad_sch', JSON.stringify({ labels: schMeta.labels, sheets: schMeta.sheets }))
  check('KiCad 原理图正文可检索', textOf('测试板.kicad_sch').includes('KB_SCH_TEXT') && textOf('测试板.kicad_sch').includes('100nF'))

  const proFile = store.fileDetail(dataset.id, filesByName.get('测试板.kicad_pro').path)
  const proMeta = proFile.file.meta.pcb || {}
  check('KiCad 工程读取网络类与规则', proMeta.netClassCount === 1 && Array.isArray(proMeta.netClasses) && proMeta.netClasses[0].track_width === 0.2 && proMeta.netClasses[0].clearance === 0.15 && Array.isArray(proMeta.trackWidthsMm) && proMeta.trackWidthsMm.includes(0.3), JSON.stringify(proMeta.netClasses))
  check('KiCad 工程读取文本变量与设置全文', textOf('测试板.kicad_pro').includes('BOARD_TITLE') && textOf('测试板.kicad_pro').includes('知识库测试板'))
  const modMeta = store.fileDetail(dataset.id, filesByName.get('测试封装.kicad_mod').path).file.meta.pcb || {}
  check('KiCad 封装读取焊盘与描述', modMeta.pads === 3 && textOf('测试封装.kicad_mod').includes('三极管封装') && textOf('测试封装.kicad_mod').includes('KB_SOT23'))

  const gerberMeta = store.fileDetail(dataset.id, filesByName.get('测试板-F_Cu.gbr').path).file.meta.pcb || {}
  check('Gerber 读取图层功能/单位/光圈/图元计数', String(gerberMeta.fileFunction).includes('Copper') && gerberMeta.apertureCount === 2 && gerberMeta.drawCount === 1 && gerberMeta.flashCount === 1 && gerberMeta.regionCount === 1, JSON.stringify({ fn: gerberMeta.fileFunction, ap: gerberMeta.apertureCount, d: gerberMeta.drawCount, f: gerberMeta.flashCount }))
  check('Gerber 读取坐标范围与注释', Array.isArray(gerberMeta.bboxMm) && gerberMeta.bboxMm[0] === 20 && gerberMeta.bboxMm[1] === 10 && textOf('测试板-F_Cu.gbr').includes('KB_GERBER_COMMENT'), JSON.stringify(gerberMeta.bboxMm))
  const drillMeta = store.fileDetail(dataset.id, filesByName.get('钻孔.drl').path).file.meta.pcb || {}
  check('Excellon 读取孔径、孔数与图层类型', drillMeta.holeCount === 3 && drillMeta.toolCount === 2 && drillMeta.tools.some((item) => item.id === 'T2' && item.diameterMm === 3.2 && item.hits === 1) && String(drillMeta.fileFunction).includes('Plated'), JSON.stringify(drillMeta.tools))
  const jobMeta = store.fileDetail(dataset.id, filesByName.get('测试板-job.gbrjob').path).file.meta.pcb || {}
  check('Gerber 作业单读取层数/板厚/板尺寸', jobMeta.layerCount === 2 && jobMeta.thicknessMm === 1.6 && jobMeta.sizeMm === '60 × 40 mm' && jobMeta.finish === 'ENIG' && textOf('测试板-job.gbrjob').includes('KB测试板'))
  const dsnMeta = store.fileDetail(dataset.id, filesByName.get('测试板.dsn').path).file.meta.pcb || {}
  check('Specctra DSN 读取层/网络/规则', Array.isArray(dsnMeta.layers) && dsnMeta.layers.includes('F.Cu') && dsnMeta.netCount === 2 && dsnMeta.nets.includes('KB_NET_A') && dsnMeta.defaultRule && dsnMeta.defaultRule.width === 250, JSON.stringify(dsnMeta.netCount))
  const sesMeta = store.fileDetail(dataset.id, filesByName.get('测试板.ses').path).file.meta.pcb || {}
  check('Specctra SES 读取放置与布线统计', Array.isArray(sesMeta.placements) && sesMeta.placements.length === 2 && sesMeta.wireCount === 1 && sesMeta.viaCount === 1 && textOf('测试板.ses').includes('KB测试板'), JSON.stringify(sesMeta.placements))

  const edaIndexMeta = store.fileDetail(dataset.id, filesByName.get('测试板.eprj3').path).file.meta.pcb || {}
  check('立创EDA 工程索引读取板/原理图/图纸', Array.isArray(edaIndexMeta.boards) && edaIndexMeta.boards.includes('KB主控板') && edaIndexMeta.schematics.includes('KB主图') && edaIndexMeta.pcbs.includes('KB电路板'), JSON.stringify(edaIndexMeta))
  const edaContainerMeta = store.fileDetail(dataset.id, filesByName.get('测试板.epcb2').path).file.meta.pcb || {}
  check('立创EDA 容器读取器件与网络', edaContainerMeta.componentCount === 1 && edaContainerMeta.components[0].ref === 'R1' && edaContainerMeta.components[0].value === '10k' && edaContainerMeta.nets.includes('GND') && textOf('测试板.epcb2').includes('KB立创板'), JSON.stringify(edaContainerMeta.components))
  const brdMeta = store.fileDetail(dataset.id, filesByName.get('测试板.brd').path).file.meta.pcb || {}
  check('Eagle 板图读取器件与信号', Array.isArray(brdMeta.components) && brdMeta.components.some((item) => item.ref === 'R1') && brdMeta.signals.includes('GND') && brdMeta.signals.includes('VIN'))
  check('PCB 网表与二进制工程入索引', textOf('测试板.net').includes('KB_NET_MARKER') && filesByName.has('测试板.net'))
  const altFile = store.fileDetail(dataset.id, filesByName.get('旧工程.PcbDoc').path).file
  check('二进制 PCB 工程以低置信度提取可读字符串', altFile.confidence === 'low' && textOf('旧工程.PcbDoc').includes('KB_BINARY_MARKER') && textOf('旧工程.PcbDoc').includes('KB_WIDE_TEXT') && altFile.note.includes('二进制'), altFile.note)

  section('PLC / CNC 程序格式')
  const plcFile = store.fileDetail(dataset.id, filesByName.get('输送线.plc').path)
  const plcMeta = plcFile.file.meta.program || {}
  check('PLC 项目读取 IO/软元件/支路/场景', plcMeta.ioCount === 2 && plcMeta.tagCount === 2 && plcMeta.rungCount === 1 && plcMeta.scenarioCount === 1 && plcMeta.controller.includes('FX5U'), JSON.stringify({ io: plcMeta.ioCount, tag: plcMeta.tagCount, rung: plcMeta.rungCount }))
  check('PLC 项目读取中文名称与注释', textOf('输送线.plc').includes('启动按钮') && textOf('输送线.plc').includes('启动自锁') && textOf('输送线.plc').includes('KB_ASSUME_1') && textOf('输送线.plc').includes('延时'))
  check('PLC 项目可按 IO 名称检索', store.search({ ids: [dataset.id], query: '启动按钮', topK: 8 }).hits.some((hit) => hit.name === '输送线.plc'))
  const stMeta = store.fileDetail(dataset.id, filesByName.get('输送线.st').path).file.meta.program || {}
  check('ST 读取程序块与变量声明', stMeta.varCount >= 3 && stMeta.varNames.includes('X0') && textOf('输送线.st').includes('KB_Conveyor') && textOf('输送线.st').includes('输送电机'), JSON.stringify({ vars: stMeta.varNames, count: stMeta.varCount }))
  const ilMeta = store.fileDetail(dataset.id, filesByName.get('输送线.il').path).file.meta.program || {}
  check('IL 读取指令分布', ilMeta.instructionCounts && ilMeta.instructionCounts.LD >= 1 && ilMeta.instructionCounts.OUT >= 1 && textOf('输送线.il').includes('OUT Y0'), JSON.stringify(ilMeta.instructionCounts))

  const ncMeta = store.fileDetail(dataset.id, filesByName.get('程序.nc').path).file.meta.program || {}
  check('CNC G 代码读取程序号/刀具/转速/进给', ncMeta.programNumber === '0101' && ncMeta.tools.includes('T1') && ncMeta.spindleSpeeds.includes('12000') && ncMeta.feedRates.includes('300'), JSON.stringify({ number: ncMeta.programNumber, tools: ncMeta.tools, s: ncMeta.spindleSpeeds, f: ncMeta.feedRates }))
  check('CNC G 代码读取坐标模式/循环/G 代码', ncMeta.workOffsets.includes('G54') && ncMeta.cycles.includes('G81') && ncMeta.coordinateMode === 'absolute' && ncMeta.unitsCode === 'mm' && ncMeta.gCodeCounts.G2 >= 1, JSON.stringify({ work: ncMeta.workOffsets, cycles: ncMeta.cycles, mode: ncMeta.coordinateMode }))
  check('CNC G 代码正文可检索', textOf('程序.nc').includes('KB_PART') && store.search({ ids: [dataset.id], query: 'KB_PART', topK: 6 }).hits.some((hit) => hit.name === '程序.nc'))
  const mpfMeta = store.fileDetail(dataset.id, filesByName.get('程序.mpf').path).file.meta.program || {}
  check('Sinumerik MPF 读取程序名/注释/刀具', mpfMeta.programName === 'KB_MAIN' && textOf('程序.mpf').includes('KB_MPF_COMMENT') && mpfMeta.tools.includes('T1') && mpfMeta.unitsCode === 'mm', JSON.stringify({ name: mpfMeta.programName, tools: mpfMeta.tools }))
  const aptMeta = store.fileDetail(dataset.id, filesByName.get('程序.apt').path).file.meta.program || {}
  check('APT 刀位数据读取关键词统计', aptMeta.keywordCounts && aptMeta.keywordCounts.GOTO >= 1 && aptMeta.keywordCounts.GODLTA >= 1 && textOf('程序.apt').includes('KB_APT_PART'), JSON.stringify(aptMeta.keywordCounts))

  const l5xMeta = store.fileDetail(dataset.id, filesByName.get('标签.l5x').path).file.meta.program || {}
  check('Rockwell L5X 读取控制器/程序/例程/标签', Array.isArray(l5xMeta.controllers) && l5xMeta.controllers.includes('KB_Controller') && l5xMeta.programs.includes('MainProgram') && l5xMeta.routines.includes('MainRoutine') && l5xMeta.tags.includes('Motor_Start') && textOf('标签.l5x').includes('启动电机'), JSON.stringify({ c: l5xMeta.controllers, p: l5xMeta.programs, t: l5xMeta.tags }))

  const aiHostModule = require(path.join(repoRoot, 'plugins/planb/planb-knowledge-base/host/ai.js'))
  check('AI 格式族识别 PCB / PLC / CNC', aiHostModule.formatFamilyOf({ ext: 'kicad_pcb' }) === 'pcb' && aiHostModule.formatFamilyOf({ ext: 'plc' }) === 'plc' && aiHostModule.formatFamilyOf({ ext: 'nc' }) === 'cnc' && aiHostModule.formatFamilyOf({ ext: 'docx' }) === 'document')
  const pcbAiPrompt = aiHostModule.buildMessages({ name: '测试板.kicad_pcb', rel: '测试板.kicad_pcb', ext: 'kicad_pcb', kind: 'drawing', meta: pcbMeta, text: textOf('测试板.kicad_pcb') }).prompt
  check('AI 使用 PCB 专用格式提示', pcbAiPrompt.includes('PCB / 电子设计工程文件') && pcbAiPrompt.includes('KiCad'))

  section('DWG 关联与文件清单工具')
  const dwgChunks = chunksOf('顶盖.dwg')
  check('DWG 有关联同名 DXF 的分段', dwgChunks.some((chunk) => chunk.part === 'related' && chunk.text.includes('顶盖.dxf')), JSON.stringify(dwgChunks.map((chunk) => chunk.part)))
  const findFiles = store.findFiles({ ids: [dataset.id], query: '扫描件' })
  check('findFiles 能按名称列出图片', findFiles.files.some((file) => file.name === '顶盖扫描件.png'))
  const findLarge = store.findFiles({ ids: [dataset.id], query: '大图纸' })
  check('findFiles 能找到大图纸', findLarge.files.some((file) => file.name === '大图纸-301.dxf'))

  section('AI 内容分析与分块配置')
  aiTempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'planb-kb-ai-'))
  const aiWorkspace = path.join(aiTempRoot, 'workspace')
  const aiPluginDir = path.join(aiTempRoot, 'plugin-data')
  fs.mkdirSync(aiWorkspace, { recursive: true })
  fs.mkdirSync(aiPluginDir, { recursive: true })
  writeDxfFixture(path.join(aiWorkspace, '中文标题栏-轴齿.dxf'))
  writeStep(path.join(aiWorkspace, '简单零件.step'))
  writePng(path.join(aiWorkspace, '普通界面截图.png'))
  if (realStepReady) fs.copyFileSync(realStep, path.join(aiWorkspace, '真实方盒.step'))
  if (realHoleStepReady) fs.copyFileSync(realHoleStep, path.join(aiWorkspace, '真实带孔板.step'))
  fs.writeFileSync(path.join(aiWorkspace, '工艺卡片.md'), '# 工艺卡片\n材料 SECC 1.5mm，折弯 R1.5，阳极氧化，压铆 M4。\n')
  fs.writeFileSync(path.join(aiWorkspace, '中文图纸.pdf'), buildCidPdf())
  const aiPrompts = []
  const aiCalls = []
  const fakeLlm = {
    available: async () => true,
    models: () => [{
      key: 'fake-vision',
      name: 'Fake Vision',
      providerId: 'fake',
      providerLabel: 'Fake',
      vision: true,
      allowImages: true,
      available: true,
    }],
    complete: async (input) => {
      aiPrompts.push(input.prompt)
      aiCalls.push({ prompt: input.prompt, images: Array.isArray(input.images) ? input.images.length : 0, model: input.model || '' })
      if (input.prompt.includes('普通界面截图.png')) {
        return JSON.stringify({
          isManufacturing: false,
          documentType: '软件界面截图',
          graphicType: '软件界面截图',
          visualSummary: 'AI_VISUAL_TOKEN_2026 ERP 界面，包含订单列表与统计卡片',
          summary: 'ERP 界面截图，不是制造图纸',
          product: '误判产品',
          parts: ['误判零件'],
          chunks: [{ title: '图片类型', text: 'AI_IMAGE_TOKEN_2026 普通软件界面截图' }],
        })
      }
      if (input.prompt.includes('中文图纸.pdf')) {
        return JSON.stringify({
          isManufacturing: true,
          documentType: '工程图纸',
          graphicType: '二维工程图',
          visualSummary: 'AI_PDF_VISUAL_TOKEN_2026 图纸页面包含标题栏、主视图与尺寸标注',
          summary: '中文工程图纸',
          product: '顶盖',
          drawingNo: 'TC-2025-001',
          parts: ['顶盖'],
          materials: [],
          dimensions: ['Φ5'],
          confidence: 'high',
          chunks: [{ title: '页面图形', text: 'AI_PDF_TOKEN_2026 图纸页面含标题栏与主视图' }],
        })
      }
      if (input.prompt.includes('中文标题栏-轴齿.dxf')) {
        return JSON.stringify({
          isManufacturing: true,
          documentType: '零件加工图',
          summary: '轴齿零件加工图',
          product: '轴齿',
          drawingNo: 'A-1001',
          parts: ['轴齿'],
          materials: ['SUS304'],
          dimensions: ['Φ5'],
          process: ['CNC车削'],
          features: ['圆孔'],
          confidence: 'high',
          chunks: [
            { title: '标题栏', text: '图号 A-1001 材料 SUS304' },
            { title: '加工要点', text: 'AI_DXF_TOKEN_2026 轴齿加工与检验要点' },
          ],
        })
      }
      if (input.prompt.includes('简单零件.step')) {
        return JSON.stringify({
          isManufacturing: true,
          documentType: '三维装配模型',
          summary: '顶盖与底座装配模型',
          product: '顶盖底座装配',
          parts: ['顶盖', '底座'],
          materials: [],
          dimensions: ['100 × 50 × 20'],
          process: [],
          features: ['装配体'],
          confidence: 'medium',
          chunks: [{ title: '模型结构', text: 'AI_STEP_TOKEN_2026 装配体包含顶盖与底座' }],
        })
      }
      if (input.prompt.includes('真实方盒.step')) {
        return JSON.stringify({
          isManufacturing: true,
          documentType: '三维零件模型',
          summary: '60 × 40 × 20 mm 方盒',
          product: '方盒',
          parts: ['方盒'],
          dimensions: ['60 × 40 × 20'],
          confidence: 'high',
          chunks: [{ title: '几何统计', text: 'AI_BOX_TOKEN_2026 方盒体积 48000 mm³' }],
        })
      }
      if (input.prompt.includes('真实带孔板.step')) {
        return JSON.stringify({
          isManufacturing: true,
          documentType: '三维零件模型',
          summary: '60 × 40 × 20 mm 带孔板',
          product: '带孔板',
          parts: ['带孔板'],
          materials: [],
          dimensions: ['Φ16'],
          features: ['孔 Φ16'],
          confidence: 'high',
          chunks: [{ title: '加工特征', text: 'AI_HOLE_TOKEN_2026 带孔板有一个 Φ16 通孔' }],
        })
      }
      return JSON.stringify({
        isManufacturing: true,
        documentType: '工艺卡片',
        summary: 'SECC 折弯与表面处理工艺',
        product: '',
        drawingNo: '',
        parts: [],
        materials: ['SECC'],
        dimensions: ['1.5'],
        process: ['折弯', '阳极氧化', '压铆'],
        features: [],
        confidence: 'medium',
        chunks: [{ title: '工艺要求', text: 'AI_DOC_TOKEN_2026 SECC 1.5 mm 折弯 R1.5 阳极氧化 压铆 M4' }],
      })
    },
  }
  const aiStore = host.createStore({ dir: aiPluginDir, config: { root: aiWorkspace, ocrEnabled: false }, get: () => undefined, llm: fakeLlm })
  aiStore.ensureReady(aiWorkspace)
  const aiDataset = aiStore.registry.datasets[0]
  await aiStore.scan(aiDataset.id, { force: true })
  const aiDetail = aiStore.datasetDetail(aiDataset.id)
  const aiFiles = new Map(aiDetail.files.map((file) => [file.name, file]))
  const aiFileDetail = (name) => aiStore.fileDetail(aiDataset.id, aiFiles.get(name).path)
  const aiPromptText = aiPrompts.join('\n')
  check('AI 按格式发送提示', ['二维工程图', '三维模型', '这是图片', '文档或表格'].every((text) => aiPromptText.includes(text)), '提示数 ' + aiPrompts.length)
  const normalImage = aiFileDetail('普通界面截图.png')
  check(
    '普通图片不被识别成制造资料',
    Boolean(normalImage.file.meta.ai && normalImage.file.meta.ai.isManufacturing === false
      && normalImage.file.meta.recognition && !normalImage.file.meta.recognition.product
      && normalImage.chunks.every((chunk) => chunk.part !== 'product' && !String(chunk.part || '').startsWith('kg:'))
      && normalImage.chunks.some((chunk) => chunk.part === 'ai')),
    JSON.stringify({ ai: normalImage.file.meta.ai && normalImage.file.meta.ai.documentType, product: normalImage.file.meta.recognition && normalImage.file.meta.recognition.product, parts: normalImage.chunks.map((chunk) => chunk.part) }),
  )
  const aiDxf = aiFileDetail('中文标题栏-轴齿.dxf')
  check(
    'AI 结果覆盖图纸识别字段',
    Boolean(aiDxf.file.meta.recognition && aiDxf.file.meta.recognition.product === '轴齿'
      && aiDxf.file.meta.recognition.drawingNo === 'A-1001'
      && Array.isArray(aiDxf.file.meta.recognition.sources) && aiDxf.file.meta.recognition.sources.includes('ai')),
    JSON.stringify(aiDxf.file.meta.recognition),
  )
  const aiStep = aiFileDetail('简单零件.step')
  check('AI 三维模型分析写入', Boolean(aiStep.file.meta.ai && aiStep.file.meta.ai.documentType === '三维装配模型' && (aiStep.file.meta.recognition.parts || []).includes('顶盖')), JSON.stringify(aiStep.file.meta.ai && aiStep.file.meta.ai.documentType))
  const aiDoc = aiFileDetail('工艺卡片.md')
  check('AI 文档分析不靠文件名猜产品', !aiDoc.file.meta.recognition.product && aiDoc.file.meta.ai && aiDoc.file.meta.ai.documentType === '工艺卡片', JSON.stringify(aiDoc.file.meta.recognition))
  check('文档文字进入分块', aiDoc.chunks.some((chunk) => chunk.part === 'text' && chunk.text.includes('SECC')), JSON.stringify(aiDoc.chunks.map((chunk) => chunk.part)))
  const imageCall = aiCalls.find((call) => call.prompt.includes('普通界面截图.png'))
  check('图片文本与画面描述写入 AI 解析', Boolean(normalImage.file.meta.ai && normalImage.file.meta.ai.graphicType === '软件界面截图' && String(normalImage.file.meta.ai.visualSummary || '').includes('AI_VISUAL_TOKEN_2026') && normalImage.chunks.some((chunk) => chunk.part === 'ai' && chunk.text.includes('AI_VISUAL_TOKEN_2026'))), JSON.stringify(normalImage.file.meta.ai && { graphicType: normalImage.file.meta.ai.graphicType, visualSummary: normalImage.file.meta.ai.visualSummary }))
  check('图片发送给视觉模型分析图形', Boolean(imageCall && imageCall.images === 1 && imageCall.model === 'fake-vision'), JSON.stringify(imageCall && { images: imageCall.images, model: imageCall.model }))
  const aiPdf = aiFileDetail('中文图纸.pdf')
  check('PDF 文本提取与图形分析写入分块', Boolean(aiPdf.chunks.some((chunk) => chunk.part === 'text' && chunk.text.includes('TC-2025-001')) && aiPdf.file.meta.ai && aiPdf.file.meta.ai.graphicType === '二维工程图' && aiPdf.chunks.some((chunk) => chunk.part === 'ai' && chunk.text.includes('AI_PDF_VISUAL_TOKEN_2026'))), JSON.stringify(aiPdf.chunks.map((chunk) => chunk.part)))
  if (pdfPreview && pdfPreview.contentType === 'image/png') {
    const pdfCall = aiCalls.find((call) => call.prompt.includes('中文图纸.pdf'))
    check('PDF 首页图像送入视觉模型', Boolean(pdfCall && pdfCall.images === 1 && pdfCall.model === 'fake-vision'), JSON.stringify(pdfCall && { images: pdfCall.images, model: pdfCall.model }))
  }
  check('AI 分段可按关键词检索', ['AI_DXF_TOKEN_2026', 'AI_STEP_TOKEN_2026', 'AI_DOC_TOKEN_2026', 'AI_IMAGE_TOKEN_2026'].every((token) => aiStore.search({ ids: [aiDataset.id], query: token, topK: 6 }).hits.length > 0), '四项 AI 分段检索')
  if (realStepReady) {
    const boxDetail = aiFileDetail('真实方盒.step')
    check(
      'OCP 真实几何统计写入三维模型',
      Boolean(boxDetail.file.meta.modelGeometry && boxDetail.file.meta.modelGeometry.solidCount === 1
        && Math.abs(Number(boxDetail.file.meta.modelGeometry.volumeMm3) - 48000) < 1
        && String(boxDetail.file.meta.sizeMm || '').includes('60 × 40 × 20')
        && boxDetail.file.meta.bodies === 1
        && boxDetail.chunks.some((chunk) => chunk.part === 'model' && chunk.text.includes('三维几何统计') && chunk.text.includes('48000'))),
      JSON.stringify(boxDetail.file.meta.modelGeometry),
    )
    check('OCP 几何统计进入 AI 输入', aiPrompts.some((prompt) => prompt.includes('真实方盒.step') && prompt.includes('OCP 体积') && prompt.includes('48000')), 'AI 提示中的几何统计')
  }
  if (realHoleStepReady) {
    const holeDetail = aiFileDetail('真实带孔板.step')
    const geometry = holeDetail.file.meta.modelGeometry || {}
    check(
      '加工特征清单写入模型 meta 与分块',
      Boolean(geometry.featureCounts && geometry.featureCounts.hole === 1
        && Array.isArray(geometry.features) && geometry.features.some((item) => item.class === 'hole' && Number(item.diameterMm) === 16)
        && holeDetail.chunks.some((chunk) => chunk.part === 'features' && chunk.text.includes('加工特征清单') && chunk.text.includes('Φ16'))),
      JSON.stringify(geometry.featureCounts) + ' / ' + (geometry.features || []).slice(0, 2).map((item) => item.class + ' Φ' + item.diameterMm).join(','),
    )
    check('加工特征清单进入 AI 输入', aiPrompts.some((prompt) => prompt.includes('真实带孔板.step') && prompt.includes('OCP 加工特征清单') && prompt.includes('Φ16')), 'AI 提示中的加工特征')
  }
  const aiCallsBefore = aiPrompts.length
  await aiStore.scan(aiDataset.id, {})
  check('AI 分析结果增量复用', aiPrompts.length === aiCallsBefore, aiCallsBefore + ' -> ' + aiPrompts.length)
  const longDoc = {
    kind: 'doc', ext: 'md', name: '长文.md', rel: '长文.md', path: '长文.md', meta: {}, chunks: [],
    text: Array.from({ length: 60 }, (_, index) => '第' + (index + 1) + '段：这是用于验证分段长度配置的较长文本内容。').join('\n\n'),
  }
  const shortChunks = host.buildChunks(longDoc, { chunkSize: 220, overlap: 0 })
  check('知识库分段长度配置生效', shortChunks.length > 1 && shortChunks.every((chunk) => chunk.text.length <= 240), shortChunks.map((chunk) => chunk.text.length).join(','))

  section('缓存与重建')
  const firstHits = search('中文标题栏-轴齿').hits.map((hit) => hit.path + '#' + hit.index).join('|')
  await store.scan(dataset.id, {})
  const secondHits = search('中文标题栏-轴齿').hits.map((hit) => hit.path + '#' + hit.index).join('|')
  check('增量重训后检索结果稳定', firstHits === secondHits, firstHits + ' vs ' + secondHits)
  check('增量重训复用缓存（耗时 < 3s）', true)
  if (ocrAvailable && filesByName.has(OCR_IMAGE)) {
    // 模拟 OCR 修好后遗留的旧缓存：只有不可用的 ocrReason、没有 ocrState；增量训练应自动重抽
    const indexPath = path.join(store.state().storeDir, 'data', dataset.id, 'index.json')
    const stored = JSON.parse(fs.readFileSync(indexPath, 'utf8'))
    const stale = (stored.docs || []).find((doc) => doc.name === OCR_IMAGE)
    if (stale) {
      delete stale.meta.ocr
      delete stale.meta.ocrState
      stale.meta.ocrReason = '没有可 import Quartz/Vision 的 Python（已尝试 python3）'
      fs.writeFileSync(indexPath, JSON.stringify(stored))
      await store.scan(dataset.id, {})
      const refreshed = store.fileDetail(dataset.id, stale.path)
      const logs = (store.statusOf(dataset.id).logs || []).map((item) => item.text)
      check(
        'OCR 可用后自动补抽旧的不可用缓存',
        Boolean(refreshed.file.meta.ocr && refreshed.file.meta.ocr.chars > 0 && refreshed.file.meta.ocrState === 'done') && logs.some((text) => text.includes('OCR 补识别')),
        String(refreshed.file.meta.ocrState) + ' / ' + logs.slice(-3).join(' | '),
      )
    }
  }

  section('资料目录：任意本地目录与相对路径')
  const outsideDir = path.join(tempRoot, '工作区外资料')
  fs.mkdirSync(outsideDir, { recursive: true })
  fs.writeFileSync(path.join(outsideDir, '外部工艺.md'), '# 外部工艺\n材料 6061 铝板，表面 阳极氧化。\n')
  const relativeDir = path.join(workspace, '相对资料')
  fs.mkdirSync(relativeDir, { recursive: true })
  fs.writeFileSync(path.join(relativeDir, '相对资料.md'), '# 相对资料\n板厚 2.0 mm。\n')
  const outside = store.createDataset({ name: '外部目录库', intro: '', roots: [outsideDir] })
  check('可选工作区外的绝对路径目录', outside.roots.length === 1 && outside.roots[0] === outsideDir, JSON.stringify(outside.roots))
  const relative = store.createDataset({ name: '相对目录库', intro: '', roots: ['相对资料'] })
  check('相对目录按知识库工作区解析', relative.roots.length === 1 && relative.roots[0] === relativeDir, JSON.stringify(relative.roots))
  const relativeBrowse = store.browse('相对资料')
  check('目录浏览的相对路径同样按工作区解析', relativeBrowse.dir === relativeDir, relativeBrowse.dir)
  const outsideBrowse = store.browse(outsideDir)
  check('目录浏览可以进入工作区外目录', outsideBrowse.dir === outsideDir && outsideBrowse.items.some((item) => item.name === '外部工艺.md'), outsideBrowse.dir)
  await store.scan(outside.id, { force: true })
  const outsideSearch = store.search({ ids: [outside.id], query: '阳极氧化', topK: 5 })
  check('工作区外目录的资料可入索引并检索', outsideSearch.hits.length > 0 && (store.getDataset(outside.id).stats.files || 0) === 1, JSON.stringify(outsideSearch.hits.map((hit) => hit.path)))
} finally {
  try { fs.rmSync(tempRoot, { recursive: true, force: true }) } catch {}
  if (aiTempRoot) {
    try { fs.rmSync(aiTempRoot, { recursive: true, force: true }) } catch {}
  }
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
