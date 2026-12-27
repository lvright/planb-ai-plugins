import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { findKicadCli, invoke } from '../../host/fab-kicad.js'
import { prepareGeneratedLibraries, generatedLibraryFiles } from '../../host/generated-libraries.js'
import { alignGeneratedProject } from '../../host/generated-parity.js'
import { nativeErc } from '../../host/native-erc.js'
import { runNativeDrc } from '../../host/native-drc.js'

function board() {
  return [
    '(kicad_pcb (version 20240108) (generator "planb-test") (general (thickness 1.6))',
    '  (layers (0 "F.Cu" signal) (31 "B.Cu" signal) (44 "Edge.Cuts" user))',
    '  (net 0 "") (net 1 "USB_P") (net 2 "USB_N")',
    '  (gr_rect (start 0 0) (end 42 22) (stroke (width 0.05) (type solid)) (fill none) (layer "Edge.Cuts"))',
    ...[1, 2].flatMap((n) => [
      '  (footprint "tscircuit:Pair"',
      '    (layer "F.Cu") (at ' + (n === 1 ? 5 : 37) + ' 9)',
      '    (property "Reference" "J' + n + '" (at 0 -3) (layer "F.SilkS") (effects (font (size 0.8 0.8) (thickness 0.15))))',
      '    (fp_line (start -1.5 -2.6) (end 1.5 -2.6) (stroke (width 0.1) (type default)) (layer "F.SilkS"))',
      '    (property "Value" "Test" (at 0 6) (layer "F.Fab"))',
      '    (pad "1" thru_hole circle (at 0 0) (size 1.5 1.5) (drill 0.7) (layers "*.Cu" "*.Mask") (net 1 "USB_P"))',
      '    (pad "2" thru_hole circle (at 0 3) (size 1.5 1.5) (drill 0.7) (layers "*.Cu" "*.Mask") (net 2 "USB_N")))',
    ]),
    '  (segment (start 5 9) (end 37 9) (width 0.25) (layer "F.Cu") (net 1))',
    '  (segment (start 5 12) (end 37 12) (width 0.25) (layer "F.Cu") (net 2)))',
  ].join('\n')
}

function schematic(version) {
  const id = 'a0000000-0000-4000-8000-000000000001'
  return [
    '(kicad_sch (version ' + version + ') (generator "planb-test") (uuid "' + id + '") (paper "A4")',
    '(lib_symbols (symbol "Test:Pair" (in_bom yes) (on_board yes)',
    '  (property "Reference" "J" (at 0 5.08 0)) (property "Value" "Test" (at 0 -5.08 0))',
    '  (symbol "Pair_1_1"',
    '    (pin passive line (at 0 2.54 270) (length 1.27) (name "A") (number "1"))',
    '    (pin passive line (at 0 -2.54 90) (length 1.27) (name "B") (number "2")))))',
    ...[1, 2].flatMap((n) => {
      const x = n * 50.8
      return [
        '(symbol (lib_id "Test:Pair") (at ' + x + ' 50.8 0) (unit 1) (in_bom yes) (on_board yes)',
        '  (uuid "b0000000-0000-4000-8000-00000000000' + n + '")',
        '  (property "Reference" "J' + n + '" (at ' + x + ' 55 0))',
        '  (property "Value" "Test" (at ' + x + ' 45 0))',
        '  (property "Footprint" "tscircuit:Pair" (at ' + x + ' 50 0))',
        '  (instances (project "pair" (path "/' + id + '" (reference "J' + n + '") (unit 1)))))',
        '(global_label "USB_P" (shape bidirectional) (at ' + x + ' 48.26 0) (effects (font (size 1.27 1.27))))',
        '(global_label "USB_N" (shape bidirectional) (at ' + x + ' 53.34 0) (effects (font (size 1.27 1.27))))',
      ]
    }),
    '(sheet_instances (path "/" (page "1"))))',
  ].join('\n')
}

export async function verifyGeneratedLibraries() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'planb-generated-libraries-'))
  try {
    const cli = findKicadCli(root)
    const version = cli ? await invoke(cli, ['version'], root) : ''
    const major = Number(version.split('.')[0])
    const verified = []
    for (const [generation, sch, sym] of [[9, 20250114, 20241209], [10, 20260306, 20251024]]) {
      const dir = path.join(root, String(generation))
      fs.mkdirSync(dir)
      const boardFile = path.join(dir, 'pair.kicad_pcb')
      const schematicRoot = path.join(dir, 'pair.kicad_sch')
      const moved = alignGeneratedProject(schematic(sch), board())
      assert.equal(moved.pcb, board().replaceAll('(at 0 -3)', '(at 0 -3.35)'))
      assert.equal(alignGeneratedProject(moved.sch, moved.pcb).pcb, moved.pcb)
      fs.writeFileSync(boardFile, moved.pcb)
      fs.writeFileSync(schematicRoot, moved.sch)
      // 必须有同名工程文件，原生检查才会加载工程本地库表。
      fs.writeFileSync(path.join(dir, 'pair.kicad_pro'), '{}')
      const prepared = prepareGeneratedLibraries(boardFile, schematicRoot)
      assert.equal(prepared.symbols, 1)
      assert.equal(prepared.footprints, 1)
      assert.deepEqual(generatedLibraryFiles(dir), prepared.files)
      assert.ok(prepared.files.every((file) => path.isAbsolute(file)))
      assert.ok(fs.readFileSync(path.join(dir, '工程符号.kicad_sym'), 'utf8').includes('(version ' + sym + ')'))
      assert.ok(fs.readFileSync(schematicRoot, 'utf8').includes('(version ' + sch + ')'))
      assert.equal(fs.readFileSync(boardFile, 'utf8'), moved.pcb)
      if (!(major >= generation)) continue
      const erc = await nativeErc({ dir, schematicRoot, boardFile })
      assert.ok(!erc.ignored.includes('lib_symbol_issues'))
      assert.deepEqual(erc.issues, [])
      const drc = await runNativeDrc({ workspace: dir, boardFile })
      assert.ok(drc.report, drc.error)
      assert.ok(!drc.report.ignored_checks?.some((rule) => rule.key === 'lib_footprint_issues'))
      assert.deepEqual(drc.report.violations, [])
      assert.equal(drc.summary.parity, 0)
      assert.equal(drc.summary.unconnected, 0)
      verified.push(generation)
    }
    return { formats: [9, 10], native: version || '未检测到原生工具', verified }
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) console.log(await verifyGeneratedLibraries())
