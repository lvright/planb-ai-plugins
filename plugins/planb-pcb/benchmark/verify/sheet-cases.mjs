import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { Readable } from 'node:stream'
import { ercFixture } from './erc-cases.mjs'
import { loadProjectModel, resolveProjectTarget } from '../../host/model.js'
import { nativeRevision } from '../../host/native-erc.js'

export async function verifySheets(routes) {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'pcb-sheets-')))
  try {
    const { dir, schematicRoot, schematicFiles } = ercFixture(root)
    const leaf = schematicFiles[1]
    const board = path.join(dir, 'top.kicad_pcb')
    const pro = path.join(dir, 'top.kicad_pro')
    const rules = path.join(dir, 'top.kicad_dru')
    fs.copyFileSync(new URL('../fixtures/route/pair.kicad_pcb', import.meta.url), board)
    fs.writeFileSync(pro, '{}')
    fs.writeFileSync(rules, '(version 1)')
    fs.copyFileSync(leaf, path.join(dir, 'unrelated.kicad_sch'))
    const original = new Map([...schematicFiles, board, pro, rules].map((file) => [file, fs.readFileSync(file)]))
    const load = (file) => loadProjectModel(resolveProjectTarget(root, file))
    const model = load(schematicRoot)
    const relative = ['top.kicad_sch', 'sub/leaf.kicad_sch']
    assert.equal(model.project.schematicRoot, schematicRoot)
    assert.equal(model.project.nativeRevision, nativeRevision(model.project))
    assert.equal(model.project.schematicRevision, undefined)
    assert.deepEqual(model.project.schematicFiles, schematicFiles)
    assert.deepEqual(model.schematicPages.map((page) => page.relative), relative)
    assert.ok(model.schematicPages.every((page) => page.editable && !page.shared))
    assert.equal(load(board).project.nativeRevision, model.project.nativeRevision)
    const mainEdit = { relative: relative[0], wires: [], labels: [], values: [{ ref: 'R1', value: '22k' }] }
    const leafEdit = { relative: relative[1], wires: [], labels: [], values: [{ ref: 'R2', value: '47k' }] }
    const body = { path: schematicRoot, nativeRevision: model.project.nativeRevision, pages: [mainEdit, leafEdit] }
    const route = routes.find((entry) => entry.path === '/pcb/api/schematic-copy')
    const post = async (patch = {}, allow = true) => {
      const req = Readable.from([Buffer.from(JSON.stringify({ ...body, ...patch }))])
      req.url = route.path
      req.method = 'POST'
      req.headers = allow ? { 'content-type': 'application/json', 'x-pcb-edit': '1' } : {}
      let response
      await route.handler(req, { setHeader() {}, end(data) { response = JSON.parse(data) } })
      return response
    }
    const saved = await post()
    assert.equal(saved.ok, true, saved.error)
    const copy = load(saved.model.project.schematicRoot)
    const dest = copy.project.dir
    assert.equal(path.dirname(dest), dir)
    assert.match(path.basename(dest), /^schematic-/)
    assert.notEqual(copy.project.nativeRevision, body.nativeRevision)
    assert.equal(copy.project.nativeRevision, saved.model.project.nativeRevision)
    assert.deepEqual(copy.schematicPages.map((p) => p.relative), relative)
    assert.deepEqual(copy.schematicPages.map((p) => p.schematic.symbols.map((s) => [s.ref, s.value])),
      [[['R1', '22k']], [['R2', '47k']]])
    assert.equal(copy.project.boardRevision, model.project.boardRevision)
    for (const file of [board, pro, rules]) assert.deepEqual(fs.readFileSync(path.join(dest, path.basename(file))), original.get(file))
    assert.equal(fs.existsSync(path.join(dest, 'unrelated.kicad_sch')), false)
    const partial = await post({ pages: [{ ...leafEdit, labels: [{ x: 50.8, y: 53.34, text: 'SENSE' }] }] })
    assert.equal(partial.ok, true, partial.error)
    const partialCopy = load(partial.model.project.schematicRoot)
    assert.deepEqual(fs.readFileSync(partialCopy.project.schematicRoot), original.get(schematicRoot))
    assert.ok(partialCopy.schematicPages[1].schematic.items.some((item) => item.t === 'label' && item.text === 'SENSE'))
    assert.equal(partialCopy.schematicPages[1].schematic.symbols[0].value, '47k')
    const before = fs.readdirSync(dir).sort()
    assert.equal((await post({}, false)).ok, false)
    for (const patch of [
      { path: leaf }, { nativeRevision: '0'.repeat(64) }, { pages: [] },
      { pages: [leafEdit, leafEdit] },
      { pages: [mainEdit, { ...leafEdit, relative: 'unrelated.kicad_sch' }] },
      { pages: [{ ...leafEdit, relative: '../leaf.kicad_sch' }] },
      { pages: [mainEdit, { ...leafEdit, values: mainEdit.values }] },
      { pages: [mainEdit, { ...leafEdit, values: [] }] },
      { pages: [mainEdit, { ...leafEdit, wires: [[{ x: 1, y: 1 }, { x: 1, y: 2 }]] }] },
    ]) assert.equal((await post(patch)).ok, false)
    // 即使只改根页，未参与编辑的子图、规则和 PCB 也属于同一工程版本。
    for (const [file, bytes] of original) {
      assert.deepEqual(fs.readFileSync(file), bytes)
      fs.appendFileSync(file, '\n')
      assert.equal((await post({ pages: [mainEdit] })).ok, false)
      fs.writeFileSync(file, bytes)
    }
    const main = original.get(schematicRoot).toString('utf8')
    const sheet = main.slice(main.indexOf('  (sheet '), main.indexOf('  (sheet_instances'))
    const extra = sheet.replace('4000-8000-000000000003', '4000-8000-000000000004').replace('"Child"', '"Other"').replace('(page "2")', '(page "3")')
    fs.writeFileSync(schematicRoot, main.replace('  (sheet_instances', extra + '  (sheet_instances'))
    const reused = load(schematicRoot)
    assert.equal(reused.schematicPages[1].shared, true)
    assert.equal(reused.schematicPages[1].editable, false)
    assert.equal((await post({ nativeRevision: reused.project.nativeRevision, pages: [leafEdit] })).ok, false)
    fs.writeFileSync(schematicRoot, original.get(schematicRoot))
    assert.deepEqual(fs.readdirSync(dir).sort(), before)
    assert.equal(nativeRevision(model.project), body.nativeRevision)
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
}
