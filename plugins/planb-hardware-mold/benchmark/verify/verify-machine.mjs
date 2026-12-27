import assert from 'node:assert/strict'
import { equipmentChecks, machineLimits } from '../../host/design-review.js'
import { fitDieBase } from '../../host/base-sizing.js'

assert.equal(machineLimits(), null)
assert.equal(machineLimits({}), null)
for (const invalid of [null, [], { widthMm: '400' }, { strokeMm: 0 }, { lengthMm: Infinity },
  { minHeightMm: 250, maxHeightMm: 249 }, { tonnageT: -1 }, { shotWeightG: 10 }]) {
  assert.throws(() => machineLimits(invalid))
}
const base = { wMm: 300, lMm: 500, closingHeightMm: 240 }
const rotated = fitDieBase([base], 450, 250, () => 0)
assert.deepEqual(rotated.entry, { ...base, wMm: 500, lMm: 300, rotated: true })
const press = {
  requiredWithLoadT: 80, tonnageT: 100, tableWMm: 320, tableLMm: 520, tableClearanceMm: 20,
  shutHeightMinMm: 265, shutHeightMm: 300, padMm: 15, strokeMm: 80, rotateForTable: true,
}
const assembly = { motion: { releaseMm: 6.5, closedHeightMm: 250 } }
function checks(limits, report = assembly) {
  return equipmentChecks({ press, dieBase: rotated.entry, machineLimits: machineLimits(limits) }, report)
}
const catalog = checks()
assert.deepEqual(catalog.map(row => row.status), ['pass', 'pass', 'pass', 'pass', 'pass', 'warn', 'warn'])
assert.deepEqual(catalog.slice(1, 3).map(row => row.demand), [320, 520])
assert.match(catalog[5].detail, /90°/)
assert.match(catalog[6].detail, /15 mm/)

// 现场给的是净值，不能自行转向、补目录数据或套用目录垫板。
const site = { widthMm: 500, lengthMm: 300, minHeightMm: 250, maxHeightMm: 250, tonnageT: 80, strokeMm: 6.51 }
assert.deepEqual(checks(site).map(row => row.status), Array(5).fill('pass'))
assert.deepEqual(checks({ widthMm: 300, lengthMm: 500 }).map(row => row.status), ['warn', 'fail', 'pass', 'warn', 'warn'])
assert.deepEqual(checks({ widthMm: 499, lengthMm: 299, minHeightMm: 251, tonnageT: 79, strokeMm: 6.49 })
  .map(row => row.status), Array(5).fill('fail'))
assert.equal(checks({ maxHeightMm: 249 })[3].status, 'fail')
assert.equal(checks({ maxHeightMm: 250 })[3].status, 'warn')
assert.equal(checks({ strokeMm: 6.5 })[4].status, 'fail')
assert.match(checks({ strokeMm: 6.5 })[4].detail, /无抬升空间/)
assert.equal(checks(site, null)[4].status, 'warn')
console.log('五金机台验收通过，覆盖换向、装夹、现场净值、缺项、闭高、吨位及随动临界行程。')
