import assert from 'node:assert/strict'
import { checkDfm } from '../../host/dfm-checks.js'

function pad(ref, pin, net, x, y, layer = 'F.Cu') {
  return { t: 'pad', ref, pin, net, x, y, w: 0.8, h: 0.9, shape: 'rect', angle: 0, layer }
}

function footprint(ref, value, libId, x, y, box, layer = 'F.Cu') {
  return {
    ref, value, libId, x, y, layer,
    bbox: { x: x - 1, y: y - 0.5, w: 2, h: 1 },
    courtyardBBox: box,
    silkBBox: box,
  }
}

function label(ref, x, y, text = ref) {
  return { t: 'text', ref, role: 'reference', text, x, y, height: 0.9, layer: 'F.SilkS' }
}

function issueRules(result) {
  return new Set(result.items.map((item) => item.rule))
}

export function verifyDfm() {
  const board = {
    bbox: { x: 0, y: 0, w: 100, h: 80 },
    layers: [
      { name: 'F.Cu', kind: 'copper' },
      { name: 'B.Cu', kind: 'copper' },
    ],
  }
  const moduleBox = { x: 37, y: 31, w: 26, h: 18 }
  const module = footprint('U1', 'ESP32-S3-MINI-1', 'test:ESP32-S3-MINI-1', 50, 40, moduleBox)
  const passive = footprint('R1', '10k', 'test:R0603', 30, 40, { x: 28.5, y: 39.2, w: 3, h: 1.6 })
  const connector = footprint('J1', 'USB-C', 'test:USB-C', 90, 40, { x: 84.5, y: 33.5, w: 11, h: 13 })
  const nearby = footprint('C1', '1uF', 'test:C0603', 82, 42, { x: 80.5, y: 41.2, w: 3, h: 1.6 })
  const crowded = footprint('R3', '1k', 'test:R0603', 40, 60, { x: 38.5, y: 59.2, w: 3, h: 1.6 })
  const items = [
    pad('R1', '1', 'VBUS', 29.2, 40),
    pad('R1', '2', 'SIG', 30.8, 40),
    pad('J1', '1', 'VBUS', 90, 40),
    pad('C1', '1', 'GND', 81.2, 42),
    pad('C1', '2', 'GND', 82.8, 42),
    pad('R3', '1', 'VBUS', 40, 60),
    { t: 'via', x: 30.05, y: 40, size: 0.6, drill: 0.3, net: 'SIG', layers: ['F.Cu', 'B.Cu'] },
    { t: 'line', x1: 35, y1: 40, x2: 65, y2: 40, width: 0.2, layer: 'F.Cu', net: 'VBUS' },
    { t: 'line', x1: 65, y1: 40, x2: 75, y2: 40, width: 0.8, layer: 'F.Cu', net: 'VBUS' },
    { t: 'line', x1: 35, y1: 33, x2: 65, y2: 33, width: 0.2, layer: 'F.Cu', net: 'SIG' },
    { t: 'line', x1: 38, y1: 60.73, x2: 42, y2: 60.73, width: 0.2, layer: 'F.Cu', net: 'SIG' },
    label('U1', 50, 40),
    label('J1', 90, 40),
  ]
  const result = checkDfm({ board, pcb: { items, footprints: [module, passive, connector, nearby, crowded] } })
  const rules = issueRules(result)
  for (const rule of ['module-copper-under-body', 'via-pad-solder-wicking', 'trace-pad-solder-clearance', 'power-trace-width', 'connector-rework-clearance', 'reference-inside-body', 'ground-plane-missing']) {
    assert.ok(rules.has(rule), '应检出 ' + rule + '，实际 ' + [...rules].join(','))
  }
  assert.ok(result.items.some((item) => item.rule === 'via-pad-solder-wicking' && item.refs.includes('R1')))
  const narrow = result.items.find((item) => item.rule === 'power-trace-width' && item.location.net === 'VBUS')
  assert.equal(narrow.count, 1)
  assert.match(narrow.detail, /合计 30 mm/)
  assert.ok(result.items.some((item) => item.rule === 'connector-rework-clearance' && item.refs.includes('J1') && item.refs.includes('C1')))

  const clean = checkDfm({
    board,
    pcb: {
      items: [
        pad('R2', '1', 'SIG', 20, 20),
        pad('R2', '2', 'GND', 22, 20),
        label('R2', 21, 17.5),
      ],
      footprints: [footprint('R2', '10k', 'test:R0603', 21, 20, { x: 19.5, y: 19.2, w: 3, h: 1.6 })],
    },
  })
  assert.equal(clean.items.filter((item) => item.level === 'error').length, 0, '干净样板不应报错误')
  return result.items.length
}
