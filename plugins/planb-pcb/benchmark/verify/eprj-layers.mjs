import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { Readable } from 'node:stream'
import { loadProjectModel, resolveProjectTarget } from '../../host/model.js'
import { parseRecordLine, MIL_MM } from '../../host/eprj3/records.js'
import vendor from '../../host/eprj3/vendor/scripts/lib/eprj3.js'

function rewrite(record) {
  return JSON.stringify(record.head) + '||' + JSON.stringify(record.body) + '|'
}

async function postRoute(routes, body) {
  const req = Readable.from([Buffer.from(JSON.stringify(body))])
  req.method = 'POST'
  req.headers = { 'content-type': 'application/json', 'x-pcb-edit': '1' }
  req.url = '/pcb/api/route-copy'
  let data
  await routes.find((r) => r.path === req.url).handler(req, { setHeader() {}, end(s) { data = JSON.parse(s) } })
  return data
}

export async function verifyEprjLayers(routes, source) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pcb-eprj-layers-'))
  try {
    fs.cpSync(source.project.dir, dir, { recursive: true })
    const file = path.join(dir, 'pcb', path.basename(source.project.boardFile))
    const pads = source.pcb.items.filter((item) => item.t === 'pad')
    const a = pads.find((p) => p.ref === 'R1' && p.pin === '2')
    const b = pads.find((p) => p.ref === 'C1' && p.pin === '1')
    assert.equal(a.net, b.net)
    const raw = fs.readFileSync(file, 'utf8').trimEnd().split('\n')
    // 三器件样板可能没有换层过孔；补一个同网络过孔，保证后续「特殊过孔只读」回归始终有对象。
    if (!raw.some((line) => parseRecordLine(line)?.type === 'VIA')) {
      const origin = source.project.routingOrigin
      raw.push(vendor.pcbViaLine({
        ticketBase: vendor.maxTicketOfLines(raw) + 1, netName: a.net,
        x: origin.minX + 36 / MIL_MM, y: origin.maxY - 24 / MIL_MM,
        viaDiameter: 0.6 / MIL_MM, holeDiameter: 0.3 / MIL_MM,
      }))
    }
    const load = (name = file) => loadProjectModel(resolveProjectTarget(dir, name))
    const mil = (mm) => mm / 0.0254
    const outer = [0, 0, 'L', 40, 0, 40, 30, 6, 30, 6, 25, 0, 25, 0, 0].map((v) => typeof v === 'number' ? mil(v) : v)
    const slot = ['R', mil(2), mil(16), mil(2), mil(4), 0, 0]
    function board(count, outlines = [outer, slot], change) {
      let main = false
      const lines = []
      for (const line of raw) {
        const record = parseRecordLine(line)
        if (record?.type === 'DOCHEAD') main = record.body.docType === 'PCB'
        if (!main || !record) {
          lines.push(line)
          continue
        }
        const { type, body } = record
        if (type === 'LINE' && body.netName === a.net) continue
        if (type === 'LAYER' && body.layerId >= 15 && body.layerId <= 46) {
          body.use = body.show = body.layerId <= count + 12
        }
        if (type === 'POLY' && body.polyType === 'BOARD_OUTLINE') body.path = outlines
        change?.(type, body)
        lines.push(rewrite(record))
      }
      fs.writeFileSync(file, lines.join('\n') + '\n')
      return load()
    }
    for (const count of [6, 8, 32, 4]) {
      const model = board(count)
      assert.equal(model.board.copperLayerCount, count)
      assert.equal(model.board.areaMm2, 1162)
      assert.ok(model.board.outlineClosed)
      assert.ok(model.project.boardRevision, JSON.stringify(model.project.warnings))
      assert.equal(model.checks.airwires.length, 1)
      const layers = model.board.layers.filter((l) => l.kind === 'copper').map((l) => l.name)
      assert.equal(layers.at(-2), 'In' + (count - 2) + '.Cu')
      assert.equal(layers.at(-1), 'B.Cu')
    }
    const open = load()
    const before = fs.readFileSync(file, 'utf8')
    const transition = (t, layer) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, via: { layer, size: 0.6, drill: 0.3 } })
    const points = [a, transition(0.33, 'In2.Cu'), transition(0.67, 'F.Cu'), b]
    const body = { routes: [{ layer: 'F.Cu', width: 0.15, net: a.net, points }], path: file, revision: open.project.boardRevision, preview: false }
    const data = await postRoute(routes, body)
    assert.ok(data.ok, data.error)
    const saved = load(data.model.project.boardFile)
    assert.equal(saved.board.copperLayerCount, 4)
    assert.equal(saved.board.areaMm2, 1162)
    assert.equal(saved.checks.summary.error, 0)
    assert.equal(saved.checks.airwires.length, 0)
    assert.ok(saved.pcb.items.some((i) => i.t === 'line' && i.net === a.net && i.layer === 'In2.Cu'))
    assert.equal(saved.board.stats.vias, open.board.stats.vias + 2)
    for (const via of saved.pcb.items.filter((i) => i.t === 'via')) assert.deepEqual(via.layers, ['F.Cu', 'B.Cu'])
    assert.equal(fs.readFileSync(file, 'utf8'), before)
    // 开槽放在本次自动布线两端的中点，避免生成布局变化后测试失效。
    const cutX = Math.max(6, Math.min(22, (a.x + b.x) / 2 - 8))
    // EasyEDA 的 y 轴向上，写入 R 时要按板高翻转到页面坐标。
    const cutY = Math.max(11, Math.min(29, 30 - (a.y + b.y) / 2 + 5))
    const blocked = board(4, [outer, ['R', mil(cutX), mil(cutY), mil(16), mil(10)]])
    const denied = await postRoute(routes, { ...body, revision: blocked.project.boardRevision })
    assert.equal(denied.ok, false)
    assert.match(denied.error, /板边|轮廓|板外/)
    for (const contours of [
      [outer.slice(0, -2)], [outer.toSpliced(2, 1, 'T')], [outer.toSpliced(2, 1, 'A')],
      [[0, 0, 'L', 300, 300, 0, 300, 200, 0, 0, 0]], [outer, ['R', 0, 500, 40, 40]],
      [outer, ['R', 2000, 500, 40, 40]], [outer, slot, ['R', mil(3), mil(15), 4, 4]],
      [outer, slot, slot], [['R', 0, 100, 100, 100, 0, 5]],
    ]) {
      const model = board(4, contours)
      assert.equal(model.board.outlineClosed, false)
      assert.equal(model.project.boardRevision, undefined)
    }
    const skipped = board(4, undefined, (type, rec) => { if (type === 'VIA') rec.unusedInnerLayers = [15] })
    assert.equal(skipped.project.boardRevision, undefined)
    assert.equal(skipped.checks.coverage.complete, false)
    assert.equal(board(5).project.boardRevision, undefined)
    const gap = board(4, undefined, (type, rec) => {
      if (type === 'LAYER' && [15, 17].includes(rec.layerId)) rec.use = rec.layerId === 17
    })
    assert.equal(gap.project.boardRevision, undefined)
    const disabled = board(4, undefined, (type, rec) => {
      if (type === 'LINE') rec.layerId = 17
    })
    assert.equal(disabled.project.boardRevision, undefined)
    assert.equal(disabled.board.copperLayerCount, 4)
    assert.ok(disabled.project.warnings.some((message) => message.includes('未启用的铜层')))
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
}
