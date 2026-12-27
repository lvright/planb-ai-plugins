import assert from 'node:assert/strict'
import { equipmentChecks, machineLimits } from '../../host/design-review.js'

assert.equal(machineLimits(), null)
assert.equal(machineLimits({}), null)
for (const invalid of [null, [], { widthMm: '400' }, { shotWeightG: 0 }, { strokeMm: NaN },
  { minHeightMm: 230, maxHeightMm: 225 }, { tonnageT: -1 }, { pressure: 10 }]) {
  assert.throws(() => machineLimits(invalid))
}
const design = {
  machine: { clampForceT: 80, tonnageT: 100, shotWeightG: 50 },
  product: { heightMm: 40 }, moldBase: { heightMm: 250 },
  sliders: [{ kind: 'slider', id: 'S1' }, { kind: 'lifter', id: 'L1' }],
}
const assembly = {
  bbox: { xMm: 500, yMm: 300 },
  machining: { mechanism: { motion: [{ id: 'L1' }, { id: 'S1', releaseMm: 60 }] } },
}
function checks(limits, change = {}, report = assembly) {
  return equipmentChecks({ ...design, ...change, machineLimits: machineLimits(limits) }, report)
}
const site = { widthMm: 500, lengthMm: 300, minHeightMm: 250, maxHeightMm: 250, tonnageT: 80, shotWeightG: 50, strokeMm: 80 }
assert.deepEqual(checks(site).map(row => row.status), Array(7).fill('pass'))
assert.deepEqual(checks().map(row => row.status), ['pass', ...Array(6).fill('warn')])
assert.deepEqual(checks({ widthMm: 300, lengthMm: 500 }).map(row => row.status),
  ['warn', 'warn', 'fail', 'pass', 'warn', 'warn', 'warn'])
assert.deepEqual(checks({ widthMm: 499, lengthMm: 299, minHeightMm: 251, tonnageT: 79, shotWeightG: 49, strokeMm: 39 })
  .map(row => row.status), Array(7).fill('fail'))
assert.equal(checks({ maxHeightMm: 249 })[4].status, 'fail')
assert.equal(checks({ maxHeightMm: 250 })[4].status, 'warn')
assert.deepEqual(checks(site, {}, null).map(row => row.status), ['pass', 'pass', 'warn', 'warn', 'pass', 'pass', 'warn'])
assert.equal(checks({ shotWeightG: 49.5 })[1].margin, -0.5)
assert.deepEqual(checks({ strokeMm: 55 }).slice(5).map(row => row.status), ['pass', 'fail'])
assert.equal(checks({ strokeMm: 39 }, { sliders: [] })[5].status, 'fail')
const shell = { parting: { rim: true, bossHeightMm: 35 } }
assert.equal(checks({ strokeMm: 70 }, shell)[5].demand, 75)
assert.deepEqual(checks({ strokeMm: 70 }, shell).slice(5).map(row => row.status), ['fail', 'pass'])
assert.equal(checks(site, { parting: { rim: true } })[5].status, 'warn')
assert.equal(checks(site, { product: {} })[5].status, 'warn')
console.log('注塑机台验收通过，覆盖锁模力、单次射胶、拉杆方向、容模高度、缺项、脱件及斜导柱开距。')
