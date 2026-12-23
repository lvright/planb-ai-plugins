import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { Readable } from 'node:stream'
import { createHash } from 'node:crypto'
import { loadProjectModel, resolveProjectTarget } from '../../host/model.js'

export async function verifySchematic(routes, source) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pcb-schematic-'))
  try {
    fs.cpSync(source.project.dir, dir, { recursive: true })
    const file = path.join(dir, path.basename(source.project.schematicFiles[0]))
    const text = fs.readFileSync(file, 'utf8')
    const model = loadProjectModel(resolveProjectTarget(dir, file))
    const symbol = model.schematic.symbols.find((item) => item.ref && !item.ref.startsWith('#') && item.valueEditable)
    assert.ok(symbol?.ref)
    const body = {
      path: file,
      revision: createHash('sha256').update(text).digest('hex'),
      wires: [],
      labels: [],
      values: [{ ref: symbol.ref, value: String(symbol.value || 'edited') + '-edited' }],
    }
    const post = async (edits, edit = true) => {
      const req = Readable.from([Buffer.from(JSON.stringify({ ...body, ...edits }))])
      req.method = 'POST'
      req.headers = edit ? { 'content-type': 'application/json', 'x-pcb-edit': '1' } : {}
      req.url = '/pcb/api/schematic-copy'
      let result
      await routes.find((route) => route.path === req.url).handler(req, { setHeader() {}, end(data) { result = JSON.parse(data) } })
      return result
    }
    const payload = await post({})
    assert.equal(payload.ok, true, payload.error)
    assert.notEqual(payload.model.project.schematicFiles[0], file)
    assert.equal(fs.readFileSync(file, 'utf8'), text)
    assert.ok(payload.model.schematic.symbols.some((item) => item.ref === symbol.ref && item.value === body.values[0].value))
    assert.equal(fs.readFileSync(payload.model.project.boardFile, 'utf8'), fs.readFileSync(model.project.boardFile, 'utf8'))
    const pin = (ref) => model.schematic.items.find((p) => p.t === 'pin' && p.ref === ref && p.pin === '2')
    const r = pin('R1'), c = pin('C1')
    assert.ok(r && c)
    const mid = { x: (r.x + c.x) / 2, y: r.y }
    const combined = await post({ wires: [[r, mid, c]], labels: [{ ...mid, text: 'GND' }], values: [{ ref: 'R1', value: '新值 "118k"' }] })
    assert.equal(combined.ok, true, combined.error)
    const reopened = loadProjectModel(resolveProjectTarget(dir, combined.model.project.schematicFiles[0]))
    assert.notEqual(reopened.project.schematicRevision, body.revision)
    assert.equal(reopened.project.boardRevision, model.project.boardRevision)
    const count = (s) => s.items.filter((i) => i.layer === 'sch-wire').length
    assert.equal(count(reopened.schematic), count(model.schematic) + 2)
    assert.equal(reopened.schematic.symbols.find((s) => s.ref === 'R1').value, '新值 "118k"')
    assert.ok(reopened.schematic.items.some((i) => i.t === 'label' && i.x === mid.x && i.y === mid.y && i.text === 'GND'))
    const before = fs.readdirSync(dir).sort()
    assert.equal((await post({}, false)).ok, false)
    for (const invalid of [
      { values: [{ ref: '#PWR01', value: '3V3' }] },
      { values: [], wires: [], labels: [] },
      { wires: [[r, { x: 101, y: 90 }]] },
      { wires: [[r, { x: 110, y: 51 }, c]] },
      { wires: [[r, c]], labels: [{ x: r.x, y: r.y, text: 'VCC' }] },
      { labels: [{ x: 100, y: 50, text: 'VIN' }] }
    ]) assert.equal((await post(invalid)).ok, false)
    assert.equal(fs.readFileSync(file, 'utf8'), text)
    fs.writeFileSync(file, text + '\n')
    assert.match((await post({})).error, /源原理图已变化/)
    fs.writeFileSync(file, text.replace(/\)\s*$/, '(no_connect (at 100 63.81)))'))
    const blocked = loadProjectModel(resolveProjectTarget(dir, file))
    assert.match((await post({ revision: blocked.project.schematicRevision, wires: [[r, c]] })).error, /未连接/)
    assert.deepEqual(fs.readdirSync(dir).sort(), before)
    fs.writeFileSync(path.join(dir, 'second.kicad_sch'), text)
    assert.equal(loadProjectModel(resolveProjectTarget(dir, file)).project.schematicRevision, undefined)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
}
