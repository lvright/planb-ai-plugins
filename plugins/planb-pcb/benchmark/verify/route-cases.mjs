import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { Readable } from 'node:stream'
import { parseKicadPcb } from '../../host/kicad-pcb.js'
import { checkBoardEdges } from '../../host/edge-checks.js'
import { parseRecordLine } from '../../host/eprj3/records.js'
import { loadProjectModel, resolveProjectTarget } from '../../host/model.js'
import { exportFabrication } from '../../host/fab-export.js'
import { schematicSources } from '../../host/fab-kicad.js'
import { pairStack } from '../../host/impedance.js'
import {
  applyRouting, buildDsn, canAutoRoute, cleanGeneratedRouting, compareRouting, measureRouting, parseSes,
  reviewReplacement, routeProject, verifyBoardModel,
} from '../../host/freerouting.js'

function transition(x, y, layer, size = 0.6, drill = 0.3) {
  return { x, y, via: { layer, size, drill } }
}

async function postRoute(routes, body, edit = true, endpoint = 'route-copy') {
  const req = Readable.from([Buffer.from(JSON.stringify(body))])
  req.method = 'POST'
  req.headers = edit ? { 'content-type': 'application/json', 'x-pcb-edit': '1' } : {}
  req.url = '/pcb/api/' + endpoint
  let data
  await routes.find((r) => r.path === req.url).handler(req, { setHeader() {}, end(s) { data = JSON.parse(s) } })
  return data
}

export async function verifyEprjRouting(routes, source) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pcb-eprj3-'))
  try {
    fs.cpSync(source.project.dir, dir, { recursive: true })
    const file = path.join(dir, 'pcb', path.basename(source.project.boardFile))
    const pads = source.pcb.items.filter((i) => i.t === 'pad')
    const a = pads.find((i) => i.ref === 'R1' && i.pin === '2')
    const b = pads.find((i) => i.ref === 'C1' && i.pin === '1')
    assert.equal(a.net, b.net)
    const text = fs.readFileSync(file, 'utf8').split('\n').filter((line) => {
      const record = parseRecordLine(line)
      return !(record?.type === 'LINE' && record.body.netName === a.net)
    }).join('\n')
    fs.writeFileSync(file, text)
    const load = () => loadProjectModel(resolveProjectTarget(dir, file))
    const open = load()
    assert.ok(open.project.boardRevision)
    assert.equal(open.checks.airwires.length, 1)
    const body = { path: file, revision: open.project.boardRevision, preview: false,
      routes: [{ layer: 'F.Cu', width: 0.15, net: a.net, points: [a, b] }] }
    const data = await postRoute(routes, body)
    assert.equal(data.ok, true, data.error)
    assert.equal(data.model.checks.airwires.length, 0)
    assert.equal(data.model.checks.summary.error, 0)
    assert.equal(data.model.bom.totals.components, 3)
    assert.equal(fs.readFileSync(file, 'utf8'), text)
    assert.notEqual(data.model.project.boardFile, file)
    const between = (f, layer) => transition(a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f, layer)
    const points = [a, between(0.33, 'B.Cu'), between(0.67, 'F.Cu'), b]
    const cross = await postRoute(routes, { ...body, routes: [{ ...body.routes[0], points }] })
    assert.equal(cross.ok, true, cross.error)
    const reopened = loadProjectModel(resolveProjectTarget(dir, cross.model.project.boardFile))
    assert.equal(reopened.checks.airwires.length, 0)
    assert.equal(reopened.checks.summary.error, 0)
    assert.equal(reopened.board.stats.vias, open.board.stats.vias + 2)
    assert.ok(reopened.pcb.items.some((item) => item.t === 'line' && item.layer === 'B.Cu' && item.net === a.net))
    assert.equal(fs.readFileSync(file, 'utf8'), text)
    const index = open.project.proFile
    const unsupported = structuredClone(points)
    unsupported[1].via.type = 'blind'
    assert.match((await postRoute(routes, { ...body, routes: [{ ...body.routes[0], points: unsupported }] })).error, /KiCad 多层板/)
    const original = fs.readFileSync(index, 'utf8')
    const sheet = open.project.schematicFiles[0]
    const copies = () => fs.readdirSync(dir).filter((f) => f.startsWith('routed-')).sort()
    const before = copies()
    async function readOnly() {
      const model = load()
      assert.equal(model.project.boardRevision, undefined)
      assert.equal(model.checks.coverage.complete, false)
      assert.ok(model.checks.items.some((i) => i.id === 'eprj3-partial'))
      assert.equal((await postRoute(routes, body)).ok, false)
      assert.deepEqual(copies(), before)
    }
    fs.renameSync(sheet, sheet + '.bak')
    await readOnly()
    fs.renameSync(sheet + '.bak', sheet)
    for (const key of ['panels', 'simulations', 'blockSymbols', 'pcbs']) {
      const parsed = JSON.parse(original)
      parsed.profile[key].extra = { title: 'Extra' }
      fs.writeFileSync(index, JSON.stringify(parsed))
      await readOnly()
    }
    fs.writeFileSync(index, original)
    fs.writeFileSync(path.join(dir, 'extra.eprj3'), original)
    await readOnly()
    fs.unlinkSync(path.join(dir, 'extra.eprj3'))
    const lines = text.split('\n')
    for (const match of [
      (r) => r.type === 'ATTR' && r.body.key === 'Footprint',
      (r) => r.type === 'PAD_NET',
      (r) => r.type === 'NET',
    ]) {
      const at = lines.findLastIndex((line) => match(parseRecordLine(line) || {}))
      assert.ok(at >= 0)
      fs.writeFileSync(file, lines.toSpliced(at, 1).join('\n'))
      await readOnly()
      fs.writeFileSync(file, lines.toSpliced(at, 0, lines[at]).join('\n'))
      await readOnly()
    }
    fs.writeFileSync(file, text + '\n{"type":"POUR","ticket":1000}||{"layerId":1}|\n')
    await readOnly()
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
}

export async function verifyRoute(routes) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pcb-route-'))
  try {
    const file = path.join(dir, 'route.kicad_pcb')
    const text = fs.readFileSync(new URL('../fixtures/route/route.kicad_pcb', import.meta.url), 'utf8')
    fs.writeFileSync(file, text)
    const pro = path.join(dir, 'route.kicad_pro')
    fs.writeFileSync(pro, '{}')
    async function request(body, edit = true) {
      if (body) return postRoute(routes, body, edit)
      const req = Readable.from([])
      req.method = 'GET'
      const route = '/pcb/api/project'
      req.url = route + '?path=' + encodeURIComponent(pro)
      let payload
      await routes.find((r) => r.path === route).handler(req, { setHeader() {}, end(data) { payload = JSON.parse(data) } })
      return payload
    }
    const { model } = await request()
    assert.equal(model.checks.airwires.length, 1)
    assert.equal(model.checks.summary.error, 1)
    const input = { path: file, revision: model.project.boardRevision, preview: true }
    const draft = (...points) => ({ ...input, routes: [{ net: 'SDA', layer: 'F.Cu', width: 0.25, points: [{ x: 5, y: 10 }, ...points, { x: 35, y: 10 }] }] })
    const direct = await request(draft())
    assert.ok(direct.blockers.length)
    assert.ok(direct.checks.items.some((i) => i.rule === 'copper-short' && i.refs.includes('TP1')))
    assert.equal((await request({ ...draft(), preview: false })).ok, false)
    for (const y of [18, 0.4]) {
      const attempt = await request(draft({ x: 5, y }, { x: 35, y }))
      assert.ok(attempt.checks.items.some((i) => i.rule === 'edge-clearance'))
      assert.ok(attempt.blockers.length)
    }
    for (const invalid of [{ layer: 'B.Cu' }, { layer: 'F.Mask' }, { net: 'GND' }, { width: 0.01 }, { width: '0.25' }]) {
      const body = draft()
      Object.assign(body.routes[0], invalid)
      assert.equal((await request(body)).ok, false)
    }
    const good = draft({ x: 10, y: 5 }, { x: 30, y: 5 })
    assert.equal((await request(good, false)).ok, false)
    assert.ok(!(await request(good)).blockers.length)
    assert.equal(fs.readdirSync(dir).length, 2)
    const up = transition(30, 5, 'F.Cu')
    const down = transition(10, 5, 'B.Cu')
    const through = draft(down, up)
    assert.deepEqual((await request(through)).blockers, [])
    for (const invalid of [
      draft(down), draft(transition(10, 5, 'F.Cu')), draft(transition(10, 5, 'F.Mask'), up),
      draft(transition(10, 5, 'B.Cu', 0.4, 0.3), up), draft(transition(10, 5, 'B.Cu', 0.6, 0.1), up),
      draft(transition(10, 5, 'B.Cu', '0.6'), up), draft(transition(5.5, 10, 'B.Cu'), up),
      draft(down, transition(10.1, 5, 'F.Cu')), draft(transition(20, 10, 'B.Cu'), up),
    ]) assert.equal((await request({ ...invalid, preview: false })).ok, false)
    assert.equal(fs.readdirSync(dir).length, 2)
    const cross = await request({ ...through, preview: false })
    assert.equal(cross.ok, true, cross.error)
    const reopened = loadProjectModel(resolveProjectTarget(dir, cross.model.project.proFile))
    assert.equal(reopened.checks.summary.error, 0)
    assert.equal(reopened.checks.airwires.length, 0)
    assert.equal(reopened.board.stats.vias, 2)
    assert.deepEqual(reopened.pcb.items.filter((i) => i.t === 'line' && i.net === 'SDA').map((i) => i.layer), ['F.Cu', 'B.Cu', 'F.Cu'])
    assert.ok(reopened.pcb.items.filter((i) => i.t === 'via').every((i) => i.net === 'SDA' && i.drill === 0.3 && i.size === 0.6))
    const save = { ...good, preview: false }
    const result = await request(save)
    assert.equal(result.ok, true, result.error)
    assert.equal(result.model.checks.summary.error, 0)
    assert.equal(result.model.checks.airwires.length, 0)
    assert.equal(result.model.board.stats.segments, 6)
    assert.ok(fs.existsSync(result.model.project.proFile))
    assert.equal(fs.readFileSync(file, 'utf8'), text)
    assert.notEqual(result.model.project.boardRevision, input.revision)
    fs.writeFileSync(file, text + '\n')
    assert.match((await request(save)).error, /源板已变化/)
    assert.notEqual((await request()).model.project.boardRevision, input.revision)
    const modern = text.replace(/\(net [012] "[^"]*"\)/g, (r) => r.replace(/net \d /, 'net ')).replaceAll('(net 2)', '(net "GND")').replace('(net "") (net "SDA") (net "GND")', '')
    fs.writeFileSync(file, modern)
    const named = await request({ ...save, revision: (await request()).model.project.boardRevision })
    assert.equal(named.ok, true, named.error)
    assert.equal(named.model.checks.airwires.length, 0)
    const sheet = (name) => '(kicad_sch (version 20240108) (sheet (property "Sheetfile" "' + name + '")))'
    const main = path.join(dir, 'route.kicad_sch')
    const nested = path.join(dir, 'pages', 'power.kicad_sch')
    const child = path.join(dir, 'common', 'input.kicad_sch')
    const unrelated = path.join(dir, 'unrelated.kicad_sch')
    fs.mkdirSync(path.dirname(nested))
    fs.mkdirSync(path.dirname(child))
    fs.writeFileSync(main, sheet('pages/power.kicad_sch'))
    fs.writeFileSync(nested, sheet('../common/input.kicad_sch'))
    fs.writeFileSync(unrelated, '(kicad_sch)')
    const copies = () => fs.readdirSync(dir).filter((entry) => entry.startsWith('routed-')).sort()
    const before = copies()
    const copyWithSheets = async () => request({ ...save, revision: (await request()).model.project.boardRevision })
    assert.match((await copyWithSheets()).error, /原理图缺失/)
    fs.writeFileSync(child, sheet('../route.kicad_sch'))
    assert.match((await copyWithSheets()).error, /循环引用/)
    fs.writeFileSync(child, sheet('../../outside.kicad_sch'))
    assert.match((await copyWithSheets()).error, /超出工程目录/)
    assert.deepEqual(copies(), before)
    fs.writeFileSync(child, '(kicad_sch (version 20240108))')
    const hierarchical = await copyWithSheets()
    assert.equal(hierarchical.ok, true, hierarchical.error)
    const copied = hierarchical.model.project
    const originals = [main, nested, child]
    const sources = schematicSources(copied.boardFile)
    assert.deepEqual(sources.map((file) => path.relative(copied.dir, file)), originals.map((file) => path.relative(dir, file)))
    for (const [index, file] of sources.entries()) assert.deepEqual(fs.readFileSync(file), fs.readFileSync(originals[index]))
    assert.equal(fs.existsSync(path.join(copied.dir, path.basename(unrelated))), false)
    const back = parseKicadPcb(text.replace('(layer "F.Cu") (at 5 10)', '(layer "B.Cu") (at 5 10 90)').replace('(at 0 0) (size 2.5', '(at 0 0 30) (size 2.5'))
    assert.equal(back.pcb.items.find((i) => i.ref === 'J1' && i.pin === '2').x, 9)
    assert.equal(back.pcb.items.find((i) => i.ref === 'J1' && i.pin === '1').angle, -30)
    const concave = parseKicadPcb(text.replace(/\(gr_rect.*\n/, '(gr_poly (pts (xy 0 0)(xy 40 0)(xy 40 24)(xy 0 24)(xy 0 12)(xy 7 12)(xy 7 8)(xy 0 8)) (layer "Edge.Cuts"))\n'))
    assert.ok(checkBoardEdges(concave, 0.3).items.some((i) => i.refs.includes('J1')))
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
}

function verifyRotatedPads(source) {
  const pads = [0, 90, -90, 270, 180, 30].map((angle, i) =>
    '(pad "' + (i + 1) + '" smd roundrect (at ' + (3 * i) + ' 0 ' + angle + ') (size 2 1) (roundrect_rratio 0.2) (layers "B.Cu") (net 1 "USB_P"))')
  const footprint = '(footprint "Test:C" (layer "B.Cu") (at 12 18 90) (property "Reference" "C4") ' + pads.join(' ') + ')'
  const parsed = parseKicadPcb(source.trim().slice(0, -1) + footprint + ')')
  const dsn = buildDsn(parsed).text
  const ids = [...dsn.matchAll(/\(pin (\S+) \d+ /g)].slice(-pads.length).map((m) => m[1])
  assert.equal(ids.length, pads.length)
  const shapes = ids.map((id) => dsn.split('(padstack ' + id + '\n')[1]?.split('\n')[0].trim())
  const horizontal = '(shape (rect B.Cu -1000.000 -500.000 1000.000 500.000))'
  const vertical = '(shape (rect B.Cu -500.000 -1000.000 500.000 1000.000))'
  const diagonal = '(shape (rect B.Cu -1116.100 -933.100 1116.100 933.100))'
  assert.deepEqual(shapes, [horizontal, vertical, vertical, vertical, horizontal, diagonal])
}

function verifyCleanup(dir, source) {
  const file = path.join(dir, 'cleanup.kicad_pcb')
  const load = (text) => {
    fs.writeFileSync(file, text)
    return loadProjectModel(resolveProjectTarget(dir, file))
  }
  const wire = (netName, points, layer = 'F.Cu') => ({ netName, layer, width: 0.25, points: points.map(([x, y]) => ({ x, y })) })
  const pair = [
    wire('USB_P', [[5, 9], [6, 8], [7, 9.2], [11, 5], [31, 5], [37, 9]]),
    wire('USB_N', [[5, 12], [36, 12]]),
  ]
  const paired = applyRouting(source, { wires: pair, vias: [] }).text
  for (const [a, b] of [['USB_P', 'USB_N'], ['D+', 'D-'], ['USB_DP', 'USB_DM'], ['CANH', 'CANL']]) {
    const differential = load(paired.replaceAll('USB_P', a).replaceAll('USB_N', b))
    assert.equal(canAutoRoute(differential), false)
    assert.equal(cleanGeneratedRouting(differential), null, '不裁减成对信号')
  }
  const text = paired.replaceAll('USB_P', 'SDA').replaceAll('USB_N', 'SCL')
  const model = load(text)
  assert.equal(canAutoRoute(model), true)
  for (const item of [{ t: 'zone' }, { t: 'arc', layer: 'F.Cu', net: 'SDA' }, { t: 'via', net: 'SDA', viaType: 'blind' }]) {
    assert.equal(canAutoRoute({ ...model, pcb: { ...model.pcb, items: [...model.pcb.items, item] } }), false)
  }
  const constraints = path.join(dir, 'cleanup.kicad_dru')
  fs.writeFileSync(constraints, '(version 1)')
  assert.equal(canAutoRoute(model), false)
  fs.unlinkSync(constraints)
  const cleaned = cleanGeneratedRouting(model)
  assert.ok(cleaned)
  assert.equal(cleaned.before.segments, 6)
  assert.equal(cleaned.before.oblique, 3)
  assert.equal(cleaned.checked.oblique, 0)
  assert.equal(cleaned.checked.segments, 2)
  assert.equal(cleaned.checked.openPins + cleaned.checked.errors, 0)
  assert.ok(cleaned.checked.totalLength < cleaned.before.totalLength)
  assert.equal(fs.readFileSync(file, 'utf8'), text)
  assert.equal(cleanGeneratedRouting(load(cleaned.text)), null)
  assert.equal(cleanGeneratedRouting(load(text.replace('(segment ', '(segment (locked yes) '))), null)
  assert.equal(cleanGeneratedRouting(load(text.replace('(net 1 "SDA"))\n    (pad "2"', ')\n    (pad "2"'))), null)
  assert.throws(() => cleanGeneratedRouting(model), /源板已变化/)
  const hole = '(footprint "Hole" (layer "F.Cu") (at 20 9) (property "Reference" "H1" (at 0 -3) (layer "F.SilkS")) (pad "" np_thru_hole circle (at 0 0) (size 2 2) (drill 2) (layers "*.Cu" "*.Mask")))'
  const guarded = cleanGeneratedRouting(load(text.trim().slice(0, -1) + hole + ')'))
  assert.ok(guarded && guarded.checked.segments > 2 && guarded.checked.segments < guarded.before.segments)
  assert.equal(guarded.checked.openPins + guarded.checked.errors, 0)
  const power = cleaned.text.replaceAll('SDA', 'VBUS')
  const widened = cleanGeneratedRouting(load(power))
  assert.equal(widened.before.copperWarnings, 1)
  assert.equal(widened.checked.copperWarnings, 0)
  assert.equal(parseKicadPcb(widened.text).pcb.items.find((i) => i.t === 'line' && i.net === 'VBUS').width, 0.8)
  const crowded = power.trim().slice(0, -1) + hole.replace('(at 20 9)', '(at 20 10.5)') + ')'
  assert.equal(cleanGeneratedRouting(load(crowded)), null, '加宽后会违反净距时保留警告和原布线')
  const via = { netName: 'USB_P', x: 20, y: 9, size: 0.8, drill: 0.4 }
  const crossed = applyRouting(source, { vias: [via], wires: [
    wire('USB_P', [[5, 9], [7, 7], [18, 7], [20, 9]]),
    wire('USB_P', [[20, 9], [22, 7], [35, 7], [37, 9]], 'B.Cu'), pair[1],
  ] }).text.replaceAll('USB_P', 'SDA').replaceAll('USB_N', 'SCL')
  const changed = cleanGeneratedRouting(load(crossed))
  assert.ok(changed)
  assert.equal(changed.checked.segments, 3)
  assert.equal(changed.checked.vias, 1)
  assert.equal(changed.checked.openPins + changed.checked.errors, 0)
  const pad = (x, y) => ({ t: 'pad', net: 'A', x, y })
  const track = { t: 'line', net: 'A', width: 0.25, x1: 0, y1: 0, x2: 10, y2: 0 }
  const items = [pad(0, 0), pad(10, 0), track, { ...track, y1: 1 }, { ...track, y1: 2 }]
  const quality = (extra) => measureRouting({ pcb: { items: [...items, ...extra] } })
  assert.equal(quality([]).detours, 1)
  assert.equal(quality([]).worstDetours[0].net, 'A')
  assert.equal(quality(Array(4).fill({ t: 'via', net: 'A' })).excessiveVias, 1)
  for (const extra of [pad(4, 0), { t: 'arc', net: 'A' }, { t: 'zone', net: 'A' }]) assert.equal(quality([extra]).detours, 0)
  const short = Array.from({ length: 28 }, (_, i) => ({ ...track, x1: i / 10, x2: (i + 1) / 10 }))
  assert.equal(quality(short).fragmented, true)
  assert.equal(quality(short).shortSegments, 28)
  const fanout = Array.from({ length: 80 }, (_, i) => [pad(i + 1, 5), { ...track, x1: i, x2: i + 1 }]).flat()
  assert.equal(quality(fanout).needsOptimization, false)
  fs.unlinkSync(file)
}

function verifyReplacement(model, source) {
  verifyRotatedPads(source)
  const protectedBoard = parseKicadPcb(source.replaceAll('USB_P', 'VBUS').trim().slice(0, -1) +
    '(footprint "Hole" (layer "F.Cu") (at 18 4) (property "Reference" "H1") (pad "" np_thru_hole circle (at 0 0) (size 2 2) (drill 2) (layers "*.Cu" "*.Mask"))))')
  const guarded = buildDsn(protectedBoard).text
  assert.ok(guarded.includes('(via_keepout "" (circle F.Cu 1600.000 5000.000 -9000.000))'))
  assert.ok(guarded.includes('(keepout "" (circle In2.Cu 2100.000 18000.000 -4000.000))'))
  assert.ok(guarded.includes('(path pcb 0  100.000 -21900.000  41900.000 -21900.000'))
  assert.ok(guarded.includes('(class width_800\n      N1\n'))
  const strict = buildDsn({ ...protectedBoard, checks: { rules: {
    minTraceWidthMm: 0.35, minTracePadClearanceMm: 0.3, minViaPadClearanceMm: 0.5,
    minDrillMm: 0.5, minAnnularRingMm: 0.25,
  } } }).text
  assert.ok(strict.includes('(via_keepout "" (circle F.Cu 1900.000 5000.000 -9000.000))'))
  assert.ok(strict.includes('(width 350)') && strict.includes('(clearance 300)'))
  assert.ok(strict.includes('(padstack "Via[0-1]_1000:500_um"') && strict.includes('(circle In1.Cu 1000)'))
  const named = source.replace('(net 0 "") (net 1 "USB_P") (net 2 "USB_N")', '')
    .replaceAll('net 1 "USB_P"', 'net "USB/P"').replaceAll('net 2 "USB_N"', 'net "USB:P"')
  const { netMap } = buildDsn(parseKicadPcb(named))
  assert.deepEqual(netMap, { N1: 'USB/P', N2: 'USB:P' })
  const session = '(session "t" (routes (resolution um 1) (network_out (net N1 (wire (path In1.Cu 250 5000 -9000 37000 -9000))) (net N2 (wire (path In2.Cu 250 5000 -12000 36000 -12000))))))'
  const routing = parseSes(session)
  assert.equal(routing.wires[0].points[1].x, 37)
  assert.throws(() => parseSes(session.slice(0, -1)))
  assert.throws(() => parseSes(session.replace('37000', 'bad')), /坐标/)
  const label = '(property "note" "keep (via and bracket (")'
  const original = '\uFEFF' + named.replaceAll('\n', ' ').trim().slice(0, -1) +
    '(segment (net "USB/P") (layer "F.Cu")) ' + label + ')'
  const apply = (text = original, input = routing, map = netMap) => applyRouting(text, input, { map })
  const applied = apply()
  const brokenIntoTracks = parseSes(session.replace('5000 -9000 37000 -9000', '5000 -9000 15000 -9000 20000 -9000)) (wire (path In1.Cu 250 37000 -9000 20000 -9000'))
  assert.equal(apply(original, brokenIntoTracks).segments, 2)
  const joint = { x: 20, y: 9 }
  const branch = { ...brokenIntoTracks.wires[0], points: [joint, { x: 20, y: 6 }] }
  assert.equal(apply(original, { ...brokenIntoTracks, wires: [...brokenIntoTracks.wires, branch] }).segments, 4)
  assert.equal(apply(original, { ...brokenIntoTracks, vias: [{ ...joint, size: 0.8, drill: 0.4, netName: 'N1' }] }).segments, 3)
  for (const change of [{ width: 0.5 }, { layer: 'F.Cu' }, { netName: 'N2' }, { points: [joint, { x: 19, y: 9 }] }]) {
    const copy = structuredClone(brokenIntoTracks)
    Object.assign(copy.wires[1], change)
    assert.equal(apply(original, copy).segments, 3)
  }
  assert.ok(applied.text.startsWith('\uFEFF') && applied.text.includes(label))
  const read = parseKicadPcb(applied.text)
  assert.deepEqual(read.pcb.items.filter((i) => i.t === 'line').map((i) => i.net), ['USB/P', 'USB:P'])
  const connected = verifyBoardModel(read)
  assert.equal(connected.openPins, 0)
  assert.equal(compareRouting(connected, connected), 0)
  assert.ok(compareRouting(connected, { ...connected, shortSegments: 3 }) < 0)
  for (const flaw of [{ openPins: 1 }, { viaPad: 1 }, { copperWarnings: 1 }, { fragmented: true }]) {
    assert.ok(compareRouting({ ...connected, totalLength: 10000 }, { ...connected, ...flaw }) < 0)
  }
  assert.throws(() => apply(original.replace('(segment ', '(segment (locked yes) ')), /锁定/)
  const withVia = (span) => original.slice(0, -1) + '(via ' + span + ' (at 10 9) (size 0.6) (drill 0.3) (net "USB/P")))'
  for (const span of ['blind (layers "F.Cu" "In1.Cu")', 'buried (layers "In1.Cu" "In2.Cu")',
    'micro (layers "F.Cu" "In1.Cu")', '(layers "F.Cu" "In1.Cu")', '(layers "B.Cu" "B.Cu")',
    '(layers "F.Cu" "B.Cu") (padstack)', '(layers "F.Cu" "B.Cu") (remove_unused_layers yes)', '']) {
    assert.throws(() => apply(withVia(span)), /普通贯通孔/)
  }
  assert.equal(apply(withVia('(layers "B.Cu" "F.Cu")')).vias, 0)
  assert.throws(() => apply(original, routing, { N1: 'USB/P' }), /未知网络/)
  assert.throws(() => apply(original, parseSes(session.replace('In1.Cu', 'In8.Cu'))), /未知铜层/)
  const mid = '(footprint "TP" (layer "F.Cu") (at 20 9) (property "Reference" "J3" (at 0 -3) (layer "F.SilkS")) (pad "1" thru_hole circle (at 0 0) (size 1.5 1.5) (drill 0.7) (layers "*.Cu" "*.Mask") (net 1 "USB_P")))'
  const partial = source.trim().slice(0, -1) + mid + ')'
  const segment = (a, b) => applyRouting(partial, {
    wires: [{ netName: 'USB_P', layer: 'F.Cu', width: 0.25, points: [{ x: a, y: 9 }, { x: b, y: 9 }] }], vias: [],
  })
  const from = { ...model, ...parseKicadPcb(segment(5, 20).text) }
  assert.throws(() => reviewReplacement(from, segment(20, 37)), /新增断点/)
  assert.deepEqual(reviewReplacement(from, segment(5, 37)).openNets, ['USB_N'])
}

async function verifyAdvanced(dir, source, plan, preview, save) {
  const impedance = { targetOhm: 100, tolerancePct: 10, heightMm: 0.4, copperMm: 0.035, er: 4.2 }
  const stackup = ['F.Cu', 'In1.Cu', 'In2.Cu', 'B.Cu'].map((name) =>
    '(layer "' + name + '" (type "copper") (thickness 0.035))')
    .join('(layer "dielectric" (type "core") (thickness 0.4) (epsilon_r 4.2))')
  const stackText = source.replace('(layers ', '(setup (stackup ' + stackup + ')) (layers ')
  assert.deepEqual(pairStack(parseKicadPcb(stackText).board, plan.layer), {
    mode: 'stripline', references: ['F.Cu', 'In2.Cu'], copperMm: 0.035, heightMm: 0.4, er: 4.2,
  })
  assert.throws(() => pairStack(parseKicadPcb(stackText.replace('0.4)', '0.3)')).board, plan.layer), /对称/)
  const matched = await preview({ plan: { ...plan, impedance } })
  assert.equal(matched.ok, true, matched.error)
  assert.equal(matched.pairReports[0].impedance.ohm, 98.1419)
  assert.ok(matched.pairReports[0].impedance.longestParallelMm > 8)
  const outer = await preview({ plan: { ...plan, layer: 'F.Cu', impedance: { ...impedance, heightMm: 0.2 } } })
  assert.equal(outer.pairReports[0].impedance.ohm, 105.9411)
  for (const patch of [{ tolerancePct: 1 }, { er: 0 }, { copperMm: -0.035 }, { targetOhm: '100' }]) {
    assert.equal((await preview({ plan: { ...plan, impedance: { ...impedance, ...patch } } })).ok, false)
  }
  const changed = structuredClone(matched.pair)
  changed[0].pair.impedance.tolerancePct = 1
  assert.match((await save(changed)).error, /超出 100 Ω/)
  const copied = await save(matched.pair)
  assert.equal(copied.ok, true, copied.error)
  const via = (x, type, layer) => ({ x, y: 9, via: { type, layer, size: 0.6, drill: 0.3 } })
  const route = [
    { net: 'USB_P', layer: 'F.Cu', width: 0.25, points: [
      { x: 5, y: 9 }, via(10, 'blind', 'In1.Cu'), via(20, 'buried', 'In2.Cu'), via(30, 'blind', 'B.Cu'), { x: 37, y: 9 },
    ] },
    { net: 'USB_N', layer: 'F.Cu', width: 0.25, points: [{ x: 5, y: 12 }, { x: 36, y: 12 }] },
  ]
  for (const patch of [{ type: 'buried' }, { type: 'micro' }, { layer: 'B.Cu' }, { layers: ['F.Cu', 'B.Cu'] }]) {
    const invalid = structuredClone(route)
    Object.assign(invalid[0].points[1].via, patch)
    assert.equal((await save(invalid)).ok, false)
  }
  const result = await save(route)
  assert.equal(result.ok, true, result.error)
  assert.equal(result.model.checks.summary.error, 0)
  assert.deepEqual(result.model.pcb.items.filter((item) => item.t === 'via').map((v) => [v.viaType, ...v.layers]), [
    ['blind', 'F.Cu', 'In1.Cu'], ['buried', 'In1.Cu', 'In2.Cu'], ['blind', 'In2.Cu', 'B.Cu'],
  ])
  const originalBoard = fs.readFileSync(result.model.project.boardFile)
  await assert.rejects(routeProject({ projectDir: result.model.project.dir, model: result.model }), /普通贯通孔/)
  assert.deepEqual(fs.readFileSync(result.model.project.boardFile), originalBoard)
  assert.equal(fs.existsSync(path.join(result.model.project.dir, 'routing')), false)
  if (process.env.PLANB_KICAD_CLI) {
    const fab = await exportFabrication({ workspace: dir, projectDir: result.model.project.dir, engine: 'kicad' })
    assert.equal(fab.drc.errors + fab.drc.unconnected, 0)
    const drills = fs.readdirSync(path.join(result.model.project.dir, 'fab', 'gerber')).filter((file) => file.endsWith('.drl'))
    assert.ok(drills.length >= 4, drills.join(', '))
    console.log('  KiCad ' + fab.version + ' 四层盲埋孔板原生导出', drills, fab.drc)
  }
}

export async function verifyPair(routes) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pcb-pair-'))
  try {
    const file = path.join(dir, 'pair.kicad_pcb')
    const source = fs.readFileSync(new URL('../fixtures/route/pair.kicad_pcb', import.meta.url), 'utf8')
    fs.writeFileSync(file, source)
    const model = loadProjectModel(resolveProjectTarget(dir, file))
    assert.equal(model.board.copperLayerCount, 4)
    verifyCleanup(dir, source)
    verifyReplacement(model, source)
    const dsn = buildDsn(model).text
    assert.ok(dsn.includes(' 2 -1000.000 -3000.000)'))
    assert.ok(dsn.includes('(circle In1.Cu 1500.000)'))
    const plan = { positive: 'USB_P', negative: 'USB_N', width: 0.25, layer: 'In1.Cu', gap: 0.3, target: 35, tolerance: 0.01 }
    const body = { path: file, revision: model.project.boardRevision, preview: true, routes: [], plan }
    const preview = (patch) => postRoute(routes, { ...body, ...patch }, true, 'pair-route')
    for (const invalid of [{ negative: 'USB_P' }, { gap: 0.01 }, { target: 12 }, { layer: 'In4.Cu' }]) {
      assert.equal((await preview({ plan: { ...plan, ...invalid } })).ok, false)
    }
    assert.equal((await preview({ preview: false })).ok, false)
    const result = await preview()
    assert.equal(result.ok, true, result.error)
    assert.equal(result.pair.length, 2)
    assert.equal(result.checks.airwires.length, 0)
    assert.deepEqual(result.blockers, [])
    const [report] = result.pairReports
    assert.ok(report.lengths.every((d) => Math.abs(d - plan.target) <= plan.tolerance))
    assert.ok(report.skew <= plan.tolerance && report.gap >= plan.gap)
    const broken = structuredClone(result.pair)
    broken[0].points.splice(1, broken[0].points.length - 2)
    const save = (draft) => postRoute(routes, { ...body, plan: undefined, preview: false, routes: draft })
    assert.equal((await save(broken)).ok, false)
    const narrowed = structuredClone(result.pair)
    for (const route of narrowed) route.width = 0.24996
    narrowed[0].pair.gap = 0.30002
    assert.match((await save(narrowed)).error, /最小净距/)
    assert.deepEqual(fs.readdirSync(dir), ['pair.kicad_pcb'])
    await verifyAdvanced(dir, source, plan, preview, save)
    const copy = await save(result.pair)
    assert.equal(copy.ok, true, copy.error)
    const saved = loadProjectModel(resolveProjectTarget(dir, copy.model.project.boardFile))
    assert.throws(() => reviewReplacement(saved, { text: source, segments: 0, vias: 0 }), /断点/)
    assert.equal(saved.checks.summary.error, 0)
    assert.equal(saved.checks.airwires.length, 0)
    assert.ok(saved.pcb.items.filter((item) => item.t === 'line' && item.net).every((i) => i.layer === plan.layer))
    assert.equal(fs.readFileSync(file, 'utf8'), source)
    if (process.env.PLANB_KICAD_CLI) {
      const fab = await exportFabrication({ workspace: dir, projectDir: copy.model.project.dir, engine: 'kicad' })
      assert.equal(fab.drc.errors + fab.drc.unconnected, 0)
      assert.ok(fab.layers.includes('In1.Cu') && fab.layers.includes('In2.Cu'))
      console.log('  KiCad ' + fab.version + ' 四层差分板原生导出', fab.counts, fab.drc)
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
}
