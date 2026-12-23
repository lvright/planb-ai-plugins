import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { nativeErc, nativeNetlist, nativeRevision } from '../../host/native-erc.js'
import { findKicadCli } from '../../host/fab-kicad.js'

const rootId = 'a0000000-0000-4000-8000-000000000001'
const childId = 'a0000000-0000-4000-8000-000000000002'
const instance = 'a0000000-0000-4000-8000-000000000003'

function page(main) {
  const id = main ? '1' : '2'
  const sheetPath = '/' + rootId + (main ? '' : '/' + instance)
  return [
    '(kicad_sch (version 20231120) (generator "planb-verify") (uuid "' + (main ? rootId : childId) + '") (paper "A4")',
    '  (lib_symbols (symbol "Device:R" (in_bom yes) (on_board yes)',
    '    (property "Reference" "R" (at 0 0 0)) (property "Value" "R" (at 0 0 0))',
    '    (symbol "R_1_1"',
    '      (pin passive line (at 0 2.54 270) (length 1.27) (name "~") (number "1"))',
    '      (pin passive line (at 0 -2.54 90) (length 1.27) (name "~") (number "2")))))',
    '  (symbol (lib_id "Device:R") (at 50.8 50.8 0) (unit 1) (in_bom yes) (on_board yes)',
    '    (uuid "b0000000-0000-4000-8000-00000000000' + id + '")',
    '    (property "Reference" "R' + id + '" (at 50 55 0))',
    '    (property "Value" "10k" (at 50 45 0))',
    '    (property "Footprint" "Resistor_SMD:R_0603" (at 50 50 0))',
    '    (instances (project "top" (path "' + sheetPath + '" (reference "R' + id + '") (unit 1)))))',
    '  (global_label "SHARED" (shape bidirectional) (at 50.8 48.26 0) (effects (font (size 1.27 1.27))))',
    ...(main ? [
      '  (sheet (at 80 80) (size 25 25) (stroke (width 0) (type default)) (fill (color 0 0 0 0))',
      '    (uuid "' + instance + '") (property "Sheetname" "Child" (at 80 75 0))',
      '    (property "Sheetfile" "sub/leaf.kicad_sch" (at 80 107 0))',
      '    (instances (project "top" (path "/' + rootId + '" (page "2")))))',
      '  (sheet_instances (path "/" (page "1")))',
    ] : []),
    ')',
  ].join('\n')
}

export function ercFixture(root) {
  const dir = path.join(root, '项目')
  fs.mkdirSync(path.join(dir, 'sub'), { recursive: true })
  const schematicRoot = path.join(dir, 'top.kicad_sch')
  const leaf = path.join(dir, 'sub', 'leaf.kicad_sch')
  fs.writeFileSync(schematicRoot, page(true))
  fs.writeFileSync(leaf, page(false))
  const project = { dir, schematicRoot, schematicFiles: [schematicRoot, leaf] }
  return { ...project, nativeRevision: nativeRevision(project) }
}

export async function verifyErc() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'planb-erc-cases-'))
  const previous = process.env.PLANB_KICAD_CLI
  const previousRuntime = process.env.PLANB_KICAD_RUNTIME
  const cli = path.join(root, 'kicad-cli')
  const mode = (value) => fs.writeFileSync(path.join(root, 'mode'), value)
  try {
    const project = ercFixture(root)
    const leaf = project.schematicFiles[1]
    delete process.env.PLANB_KICAD_CLI
    process.env.PLANB_KICAD_RUNTIME = path.join(root, 'missing-runtime')
    assert.throws(() => findKicadCli(project.dir), /PLANB_KICAD_RUNTIME/)
    process.env.PLANB_KICAD_CLI = cli
    await assert.rejects(nativeErc(project), /KiCad 命令行工具/)
    fs.appendFileSync(leaf, ' ')
    assert.notEqual(nativeRevision(project), project.nativeRevision)
    fs.writeFileSync(leaf, page(false))
    for (const [ext, data] of [['pro', '{}'], ['pcb', '(kicad_pcb)'], ['dru', '(version 1)']]) {
      const file = path.join(project.dir, 'top.kicad_' + ext)
      fs.writeFileSync(file, data)
      assert.notEqual(nativeRevision(project), project.nativeRevision)
      fs.unlinkSync(file)
    }
    assert.equal(nativeRevision(project), project.nativeRevision)
    if (process.platform === 'win32') return
    fs.writeFileSync(cli, [
      '#!/usr/bin/env node',
      'const fs = require("node:fs"), path = require("node:path")',
      'const args = process.argv.slice(2), mode = fs.readFileSync(path.join(__dirname, "mode"), "utf8")',
      'if (process.env.KICAD_CONFIG_HOME !== process.env.HOME || fs.realpathSync(path.dirname(process.env.HOME)) !== process.cwd()) process.exit(5)',
      'if (args[0] === "version") { console.log(mode === "old" ? "8.0.0" : "10.0.9"); process.exit(0) }',
      'const main = args.at(-1), leaf = path.join(path.dirname(main), "sub", "leaf.kicad_sch")',
      'if (!fs.existsSync(leaf) || fs.realpathSync(path.dirname(path.dirname(main))) !== process.cwd()) process.exit(6)',
      'if (mode === "mutate") fs.appendFileSync(leaf, " ")',
      'if (mode === "external") fs.appendFileSync(path.join(__dirname, "项目/sub/leaf.kicad_sch"), " ")',
      'const output = args[args.indexOf("--output") + 1]',
      'if (args[1] === "erc") {',
      '  if (!args.includes("--severity-all") || !args.includes("json") || !args.includes("mm")) process.exit(7)',
      '  const issue = { type:"test", description:"test", severity:"error", items:[{pos:{x:10,y:20}}] }',
      '  const sheets = [{path:"/", uuid_path:"/' + rootId + '", violations:[issue]}]',
      '  if (mode !== "missing") sheets.push({path:"/Child/", uuid_path:"/' + rootId + '/' + instance + '", violations:[{...issue,severity:"warning"},{...issue,excluded:true}]})',
      '  fs.writeFileSync(output, JSON.stringify({sheets, source:path.basename(main), coordinate_units:"mm", kicad_version:"10.0.9", ignored_checks:[{key:"single_global_label"}]}))',
      '} else {',
      '  const ref = mode === "unknown" ? "R2" : "R1"',
      '  fs.writeFileSync(output, "(export (design (source \\"top.kicad_sch\\") (sheet) (sheet)) (components (comp (ref R1))) (nets (net (name GND) (node (ref " + ref + ") (pin 42)))))")',
      '}',
    ].join('\n'), { mode: 0o700 })
    mode('ok')
    const result = await nativeErc(project)
    assert.deepEqual(result.summary, { error: 1, warn: 1, info: 1 })
    assert.deepEqual(result.ignored, ['single_global_label'])
    assert.equal(result.issues[1].file, 'sub/leaf.kicad_sch')
    assert.equal(result.issues[2].excluded, true)
    assert.deepEqual((await nativeNetlist(project)).nets[0].pins, [{ ref: 'R1', pin: '42' }])
    mode('unknown')
    await assert.rejects(nativeNetlist(project), /未关联器件/)
    for (const [value, pattern] of [['old', /KiCad 9/], ['missing', /缺少原理图页/], ['mutate', /临时副本发生变化/], ['external', /发生变化/]]) {
      mode(value)
      await assert.rejects(nativeErc(project), pattern)
    }
    await assert.rejects(nativeNetlist(project), /版本已变化/)
  } finally {
    if (previous === undefined) delete process.env.PLANB_KICAD_CLI
    else process.env.PLANB_KICAD_CLI = previous
    if (previousRuntime === undefined) delete process.env.PLANB_KICAD_RUNTIME
    else process.env.PLANB_KICAD_RUNTIME = previousRuntime
    fs.rmSync(root, { recursive: true, force: true })
  }
}

export async function verifyNativeErc() {
  assert.ok(process.env.PLANB_KICAD_CLI, '请设置真实 KiCad 命令行程序路径。')
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'planb-real-erc-'))
  try {
    const project = ercFixture(root)
    const report = await nativeErc(project)
    assert.equal(report.sheets, 2)
    assert.equal(report.revision, project.nativeRevision)
    for (const file of ['top.kicad_sch', 'sub/leaf.kicad_sch']) {
      const error = report.issues.find((issue) => issue.file === file && issue.type === 'pin_not_connected')
      assert.equal(error?.level, 'error')
      assert.equal(error.x, 50.8)
      assert.equal(error.y, 53.34)
    }
    const list = await nativeNetlist(project)
    assert.equal(list.sheets, 2)
    assert.equal(list.revision, report.revision)
    assert.deepEqual(list.components.map((part) => part.ref).sort(), ['R1', 'R2'])
    assert.ok(list.components.every((part) => part.value === '10k' && part.footprint === 'Resistor_SMD:R_0603'))
    assert.deepEqual(list.nets.find((net) => net.name === 'SHARED')?.pins.slice().sort((a, b) => a.ref.localeCompare(b.ref)),
      [{ ref: 'R1', pin: '1' }, { ref: 'R2', pin: '1' }])
    assert.deepEqual(fs.readdirSync(project.dir).sort(), ['sub', 'top.kicad_sch'])
    assert.equal(nativeRevision(project), project.nativeRevision)
    return { version: report.version, summary: report.summary, sheets: report.sheets, nets: list.nets.length }
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
}
