import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { exportFabrication, runFabExport } from '../../host/fab-export.js'
import { findKicadCli, invoke } from '../../host/fab-kicad.js'

// 模拟命令行协议，刻意让不受支持的参数、缺失产物与检查失败走不同路径。
const cliFixture = [
  '#!/usr/bin/env node',
  'const fs = require("node:fs")',
  'const path = require("node:path")',
  'const args = process.argv.slice(2)',
  'const value = (flag) => args[args.indexOf(flag) + 1]',
  'const output = value("--output")',
  'const board = args.at(-1)',
  'const rules = board.replace(/\\.kicad_pcb$/, ".kicad_dru")',
  'const sch = board.replace(/\\.kicad_pcb$/, ".kicad_sch")',
  'const mode = fs.readFileSync(path.join(__dirname, "mode"), "utf8")',
  'if (args[0] === "version") console.log(mode === "v9" ? "9.0.6" : "10.0.0")',
  'else if (args[1] === "erc") {',
  '  if (!args.includes("--severity-all") || value("--format") !== "json" || value("--units") !== "mm") process.exit(9)',
  '  const issue = { severity:mode === "erc-error" ? "error" : "warning", description:"U1.7", items:[],',
  '    type:mode === "erc-excluded" ? "power_pin_not_driven" : "lib_symbol_issues", excluded:mode === "erc-excluded" }',
  '  const sheets = [{path:"/", uuid_path:"/main", violations:[]}]',
  '  if (mode !== "erc-page") sheets.push({path:"/Child/", uuid_path:"/main/instance", violations:[issue]})',
  '  const ignored_checks = [{key:mode === "erc-ignored" ? "pin_not_connected" : "single_global_label"}]',
  '  fs.writeFileSync(output, JSON.stringify({sheets, source:path.basename(board), coordinate_units:"mm", kicad_version:"10.0.0", ignored_checks}))',
  '}',
  'else if (args[1] === "drc") {',
  '  if (fs.readFileSync(rules, "utf8") !== "(version 1)") process.exit(6)',
  '  if (!args.includes("--refill-zones") || !args.includes("--save-board") || value("--format") !== "json" || !args.includes("--severity-all")) process.exit(2)',
  '  const report = { violations: [{severity:mode === "error" ? "error" : "warning"}], unconnected_items: mode === "open" ? [{}] : [] }',
  '  if (args.includes("--schematic-parity") !== fs.existsSync(sch)) process.exit(7)',
  '  if (fs.existsSync(sch)) {',
  '    if (!fs.existsSync(path.join(path.dirname(sch), "sub", "child.kicad_sch"))) process.exit(8)',
  '    if (mode !== "no-parity") report.schematic_parity = mode === "wrong-net" ? [{severity:"warning", type:"net_conflict", description:"J1.1"}] : []',
  '  }',
  '  if (mode === "incomplete") delete report.unconnected_items',
  '  if (mode === "ignored") report.ignored_checks = [{key:"clearance"}]',
  '  if (mode === "ignored-parity") report.ignored_checks = [{key:"net_conflict"}]',
  '  if (mode === "missing-footprint") report.violations[0].type = "missing_footprint"',
  '  if (mode === "warning-short") report.violations[0].type = "shorting_items"',
  '  fs.writeFileSync(output, JSON.stringify(report))',
  '} else if (args[2] === "gerbers") {',
  '  if (!args.includes("--check-zones")) process.exit(3)',
  '  for (const layer of value("--layers").split(",")) fs.writeFileSync(path.join(output, layer + ".gbr"), "M02*")',
  '} else if (args[2] === "drill") {',
  '  if (mode !== "nodrill") fs.writeFileSync(path.join(output, "test.drl"), "M48")',
  '} else if (args[2] === "pos") {',
  '  if (!args.includes("--exclude-dnp") || value("--units") !== "mm") process.exit(4)',
  '  if (mode === "changed") fs.appendFileSync(board, " ")',
  '  if (mode === "rules-changed") fs.appendFileSync(rules, " ")',
  '  if (mode === "schematic-changed") fs.appendFileSync(sch, " ")',
  '  fs.writeFileSync(output, "Ref,X,Y\\nC1,0,0\\n")',
  '} else if (args[2] === "step") {',
  `  const lines = ["ISO-10303-21;", "#1 = MANIFOLD_SOLID_BREP('',#2);"]`,
  '  if (!args.includes("--board-only")) {',
  '    if (!args.includes("--no-dnp") || fs.realpathSync(process.env.HOME) !== fs.realpathSync(process.cwd())) process.exit(12)',
  '    const source = fs.readFileSync(board, "utf8")',
  '    if (source.includes("source.step") || source.includes("https:") || !source.includes("part-0.step")) process.exit(13)',
  `    if (mode !== "bare-only") lines.push("#2 = MANIFOLD_SOLID_BREP('',#3);")`,
  `    if (mode !== "no-ref") lines.push("#3 = NEXT_ASSEMBLY_USAGE_OCCURRENCE('2','U1','',#4,#5,$);")`,
  '  }',
  '  fs.writeFileSync(output, [...lines, "END-ISO-10303-21;"].join("\\n"))',
  '}',
  'else process.exit(5)',
].join('\n')

export async function verifyFab() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'planb-pcb-fab-'))
  const workspacePath = path.join(root, '工作区')
  const projectDir = path.join(workspacePath, 'pcb', 'demo')
  const board = path.join(projectDir, 'test board.kicad_pcb')
  const fab = path.join(projectDir, 'fab')
  const cli = path.join(root, 'kicad-cli')
  const original = process.env.PLANB_KICAD_CLI
  const run = (args = {}) => runFabExport({ project: 'pcb/demo', engine: 'kicad', ...args }, { workspacePath })
  const mode = (value) => fs.writeFileSync(path.join(root, 'mode'), value)
  try {
    fs.mkdirSync(projectDir, { recursive: true })
    const fixture = fs.readFileSync(new URL('../fixtures/demo-buck/demo-buck.kicad_pcb', import.meta.url), 'utf8')
    fs.writeFileSync(board, fixture.replace('(attr smd)', '(attr smd dnp)'))
    process.env.PLANB_KICAD_CLI = cli
    await assert.rejects(run(), /KiCad 命令行工具/)
    await assert.rejects(run({ project: root }), /越出/)
    assert.ok(!fs.existsSync(fab))
    if (process.platform === 'win32') return
    const rules = path.join(projectDir, 'test board.kicad_dru')
    fs.writeFileSync(rules, '(version 1)')
    fs.writeFileSync(cli, cliFixture, { mode: 0o700 })
    mode('ok')
    const result = await run({ step: true, engine: 'auto' })
    assert.match(result.output, /警告 1 处/)
    assert.match(result.output, /缺少同名原理图/)
    assert.ok(result.output.includes(' · ' + path.join('pcb', 'demo', 'fab')))
    const manifestPath = path.join(fab, '制造清单.json')
    const previous = fs.readFileSync(manifestPath, 'utf8')
    const manifest = JSON.parse(previous)
    assert.equal(manifest.drc.schematicParity, 'no-schematic')
    assert.equal(manifest.erc.status, 'no-schematic')
    assert.ok(!fs.existsSync(path.join(fab, '电气规则检查.json')))
    assert.equal(manifest.engine, 'kicad')
    assert.equal(manifest.assembly.status, 'missing')
    assert.equal(manifest.assembly.count, 0)
    assert.match(result.output, /仅导出裸板 STEP/)
    assert.equal(manifest.sources[0].sha256, createHash('sha256').update(fs.readFileSync(board)).digest('hex'))
    assert.equal(manifest.layers.length, 9)
    assert.equal(manifest.checkedBoardSha256, manifest.sources[0].sha256)
    assert.ok(!fs.readdirSync(fab).some((name) => name.includes('.kicad')))
    for (const output of manifest.outputs) {
      const content = fs.readFileSync(path.join(fab, output.path))
      assert.equal(output.sha256, createHash('sha256').update(content).digest('hex'))
      if (output.path.endsWith('-物料清单.csv')) {
        assert.match(content.toString(), /U1/)
        assert.doesNotMatch(content.toString(), /C1/)
      }
    }
    for (const [test, pattern] of [
      ['error', /排除项 1 处/], ['open', /未连接 1 处/], ['incomplete', /DRC 报告/], ['warning-short', /shorting_items/],
      ['ignored', /禁用了关键/], ['nodrill', /钻孔文件/], ['v9', /铺铜/],
      ['changed', /源文件发生变化/], ['rules-changed', /源文件发生变化/],
    ]) {
      mode(test)
      await assert.rejects(run({ engine: 'auto' }), pattern)
      assert.equal(fs.readFileSync(manifestPath, 'utf8'), previous)
      assert.ok(!fs.readdirSync(projectDir).some((name) => name.startsWith('.fab-')))
    }
    mode('ok')
    const initialBoard = fs.readFileSync(board, 'utf8')
    const boundBoard = initialBoard
      .replace('(attr smd)', '(attr smd) (model "source.step")')
      .replace('(attr smd dnp)', '(attr smd dnp) (model "https://invalid.example/ignored.step")')
    fs.writeFileSync(board, boundBoard)
    fs.writeFileSync(path.join(projectDir, 'source.step'), 'ISO-10303-21;\nEND-ISO-10303-21;')
    const assembled = await run({ step: true })
    const assembly = JSON.parse(fs.readFileSync(manifestPath)).assembly
    assert.equal(assembly.status, 'exported')
    assert.equal(assembly.count, 1)
    assert.ok(!assembly.missing.includes('C1'))
    assert.ok(assembled.deliverables.some((item) => item.path.endsWith('-装配模型.step')))
    assert.ok(!fs.readdirSync(fab).some((name) => name.startsWith('.assembly-')))
    for (const test of ['bare-only', 'no-ref']) {
      mode(test)
      const fallback = await run({ step: true })
      assert.equal(JSON.parse(fs.readFileSync(manifestPath)).assembly.status, 'failed')
      assert.ok(fallback.deliverables.some((item) => item.path.endsWith('-板级模型.step')))
      assert.ok(!fallback.deliverables.some((item) => item.path.endsWith('-装配模型.step')))
      assert.match(fallback.output, /未通过核对/)
      assert.equal(fs.readFileSync(board, 'utf8'), boundBoard)
    }
    fs.writeFileSync(board, initialBoard)
    mode('ok')
    await run({ project: board })
    assert.ok(!fs.readdirSync(fab).some((name) => name.endsWith('.step')))
    assert.ok(fs.readdirSync(projectDir).some((name) => name.startsWith('fab-previous-')))
    const main = path.join(projectDir, 'test board.kicad_sch')
    const sheet = path.join(projectDir, 'sub', 'child.kicad_sch')
    const hierarchical = (ref) => '(kicad_sch (uuid "main") (sheet (uuid "instance") (property "Sheetfile" "' + ref + '")))'
    fs.writeFileSync(main, hierarchical('../outside.kicad_sch'))
    await assert.rejects(run(), /超出工程目录/)
    fs.writeFileSync(main, hierarchical('$' + '{KIPRJMOD}/child.kicad_sch'))
    await assert.rejects(run(), /工程内的相对子图路径/)
    fs.writeFileSync(main, hierarchical('sub/child.kicad_sch'))
    await assert.rejects(run(), /原理图缺失/)
    fs.symlinkSync(root, path.dirname(sheet))
    await assert.rejects(run(), /符号链接/)
    fs.unlinkSync(path.dirname(sheet))
    fs.mkdirSync(path.dirname(sheet))
    fs.symlinkSync(main, sheet)
    await assert.rejects(run(), /符号链接/)
    fs.unlinkSync(sheet)
    fs.writeFileSync(sheet, hierarchical('../test board.kicad_sch'))
    await assert.rejects(run(), /循环引用/)
    fs.writeFileSync(sheet, '(kicad_sch (uuid "child"))')
    const matched = await run()
    assert.match(matched.output, /原理图与 PCB 一致性检查未报告差异/)
    const passed = fs.readFileSync(manifestPath, 'utf8')
    assert.equal(JSON.parse(passed).drc.schematicParity, 'checked')
    assert.match(matched.output, /ERC 检查 2 页，错误 0 处，警告 1 处/)
    const ercFile = path.join(fab, '电气规则检查.json')
    const ercData = fs.readFileSync(ercFile)
    assert.ok(matched.deliverables.some((item) => item.path === ercFile))
    assert.deepEqual(JSON.parse(passed).erc, { status: 'checked', sheets: 2, errors: 0, warnings: 1,
      excluded: 0, ignored: ['single_global_label'] })
    assert.equal(JSON.parse(ercData).issues[0].file, 'sub/child.kicad_sch')
    assert.equal(JSON.parse(passed).outputs.find((item) => item.path === '电气规则检查.json').sha256, createHash('sha256').update(ercData).digest('hex'))
    assert.ok(JSON.parse(passed).sources.some((item) => item.path === 'sub/child.kicad_sch' && item.sha256 === createHash('sha256').update(fs.readFileSync(sheet)).digest('hex')))
    for (const [test, pattern] of [
      ['wrong-net', /原理图与 PCB 不一致.*J1\.1/], ['no-parity', /缺少原理图一致性/], ['schematic-changed', /源文件发生变化/],
      ['ignored-parity', /禁用了关键 DRC 规则 net_conflict/], ['missing-footprint', /原理图与 PCB 不一致.*missing_footprint/],
      ['erc-error', /ERC 阻止导出.*child.kicad_sch.*U1\.7/], ['erc-page', /ERC 报告缺少原理图页/],
      ['erc-ignored', /禁用了关键 ERC 规则 pin_not_connected/], ['erc-excluded', /ERC 阻止导出.*power_pin_not_driven/],
    ]) {
      mode(test)
      await assert.rejects(run(), pattern)
      assert.equal(fs.readFileSync(manifestPath, 'utf8'), passed)
      assert.deepEqual(fs.readFileSync(ercFile), ercData)
      assert.ok(!fs.readdirSync(projectDir).some((name) => name.startsWith('.fab-')))
    }
    mode('ok')
    fs.writeFileSync(sheet, [
      '(kicad_sch (uuid "child")',
      '  (lib_symbols (symbol "Device:U" (symbol "U_1_1"',
      '    (pin bidirectional line (at 0 2.54 270) (length 1.27) (name "CANH") (number "5")))))',
      '  (symbol (lib_id "Device:U") (at 50.8 50.8 0) (unit 1)',
      '    (property "Reference" "U2" (at 50 55 0)) (property "Value" "TJA1050" (at 50 45 0))))',
    ].join('\n'))
    await assert.rejects(run(), /引脚检查阻止制造导出.*U2.*CANH/)
    assert.equal(fs.readFileSync(manifestPath, 'utf8'), passed)
    fs.writeFileSync(sheet, '(kicad_sch (uuid "child"))')
    fs.writeFileSync(path.join(projectDir, 'test board.kicad_pro'), JSON.stringify({ erc: { rule_severities: { pin_to_pin: 'ignore' } } }))
    await assert.rejects(run(), /禁用了关键 ERC 规则 pin_to_pin/)
    fs.writeFileSync(path.join(projectDir, 'test board.kicad_pro'), JSON.stringify({ board: { design_settings: { rule_severities: { unconnected_items: 'ignore' } } } }))
    await assert.rejects(run(), /禁用了关键 DRC 规则 unconnected_items/)
    fs.unlinkSync(rules)
    fs.symlinkSync(root, rules)
    await assert.rejects(run(), /不是普通文件/)
  } finally {
    if (original === undefined) delete process.env.PLANB_KICAD_CLI
    else process.env.PLANB_KICAD_CLI = original
    fs.rmSync(root, { recursive: true, force: true })
  }
}
