import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { prepareGeneratedLibraries, generatedLibraryFiles } from '../../host/generated-libraries.js'

const kicad = '/Applications/KiCad/KiCad.app/Contents/MacOS/kicad-cli'
const sampleRoot = path.join(os.tmpdir(), 'pcb-contract-NcMpK7', 'pcb')
function sampleProject() {
  const entries = fs.readdirSync(sampleRoot, { withFileTypes: true }).filter((entry) => entry.isDirectory())
  assert.ok(entries.length, '缺少板厂样板目录')
  const source = path.join(sampleRoot, entries[0].name)
  const target = fs.mkdtempSync(path.join(os.tmpdir(), 'planb-generated-libraries-'))
  for (const entry of fs.readdirSync(source)) {
    if (!/\.kicad_(?:pcb|sch|pro)$/i.test(entry)) continue
    fs.copyFileSync(path.join(source, entry), path.join(target, entry))
  }
  const board = fs.readdirSync(target).find((entry) => /\.kicad_pcb$/i.test(entry))
  const schematic = fs.readdirSync(target).find((entry) => /\.kicad_sch$/i.test(entry))
  const project = fs.readdirSync(target).find((entry) => /\.kicad_pro$/i.test(entry))
  const settings = JSON.parse(fs.readFileSync(path.join(target, project), 'utf8'))
  delete settings.board?.rule_severities?.lib_footprint_issues
  fs.writeFileSync(path.join(target, project), JSON.stringify(settings, null, 2))
  return { target, board: path.join(target, board), schematic: path.join(target, schematic) }
}
function drc(board) {
  const output = path.join(path.dirname(board), 'drc.json')
  const result = spawnSync(kicad, ['pcb', 'drc', '--format', 'json', '--severity-all', '--schematic-parity', '-o', output, board], { encoding: 'utf8' })
  assert.equal(result.error, undefined, result.error?.message)
  assert.ok(fs.existsSync(output), String(result.stderr || result.stdout))
  return JSON.parse(fs.readFileSync(output, 'utf8'))
}
export function verifyGeneratedLibraries() {
  if (!fs.existsSync(kicad) || !fs.existsSync(sampleRoot)) return { skipped: true }
  const project = sampleProject()
  try {
    const prepared = prepareGeneratedLibraries(project.board, project.schematic)
    assert.equal(prepared.symbols, 4)
    assert.equal(prepared.footprints, 3)
    assert.deepEqual(generatedLibraryFiles(project.target), prepared.files)
    assert.ok(prepared.files.every((file) => path.isAbsolute(file)))
    const report = drc(project.board)
    const libraryIssues = report.violations.filter((item) => /^lib_(?:symbol|footprint)_issues$/.test(item.type))
    assert.equal(libraryIssues.length, 0, libraryIssues.map((item) => item.description).join('\\n'))
    return { files: prepared.files.length, violations: report.violations.length, libraryIssues: 0 }
  } finally {
    fs.rmSync(project.target, { recursive: true, force: true })
  }
}
if (import.meta.url === 'file://' + process.argv[1]) console.log(verifyGeneratedLibraries())
