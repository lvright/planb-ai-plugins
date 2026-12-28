import assert from 'node:assert/strict'
import { buildReport } from '../../host/report.js'
import { complexPracticeReview } from '../../host/design-review.js'

const design = {
  moldBase: {
    seriesId: 'LKM-ACI',
    seriesName: '大水口 ACI',
    code: 'ACI-3540',
    wMm: 350,
    lMm: 400,
    plateStack: { corePlateMm: 55, cavityPlateMm: 60, supportPlateMm: 80, spacerMm: 90 },
  },
  cavity: { count: 1 },
  gating: { type: 'side' },
  sliders: [{ id: 'SLD-1', kind: 'slider' }, { id: 'LIFT-1', kind: 'lifter' }],
  lifters: [{ id: 'LIFT-1', kind: 'lifter' }],
  ejection: { pins: [{ id: 'EJ-1' }], springs: [{ count: 4 }], koHole: { count: 2 } },
  cooling: { circuits: [{ id: 'C-1' }], baffles: [], bubblers: [] },
  venting: { depthMm: 0.03 },
}

const manufacturing = {
  assembly: {
    detail: 'machining',
    degraded: false,
    interference: { unexpected: [], needsReview: [] },
    machining: { mechanism: { motion: [{ id: 'SLD-1', status: 'clear' }] } },
  },
  mechanismValidation: { checks: [{ label: '滑块行程', status: 'pass' }] },
}

const review = complexPracticeReview(design, manufacturing, [{ id: '01-模具总装图' }])
const byId = Object.fromEntries(review.rows.map((row) => [row.id, row]))
assert.equal(byId['three-plate-two-cavity'].status, '部分记录')
assert.match(byId['three-plate-two-cavity'].evidence, /两板系列/)
assert.match(byId['slider-lifter'].evidence, /滑块 1 组；斜顶 1 组/)
assert.equal(byId['motion-sequence'].status, '部分记录')
assert.equal(byId['hydraulic-rotary-ejection'].status, '待复核')
assert.equal(byId['front-ejection-interlock'].status, '待复核')

manufacturing.assembly.transfer = { review: true }
assert.equal(complexPracticeReview(design, manufacturing, []).rows.find((row) => row.id === 'motion-sequence').status, '阻断')

const report = buildReport({ name: '结构规则测试', design, manufacturing, drawingsMeta: [{ id: '01-模具总装图' }] })
assert.match(report.markdown, /复杂注塑模具参考实践（结构化规则）/)
assert.match(report.markdown, /液压马达链轮传动\/旋退/)
assert.match(report.markdown, /前模顶出与互锁/)
assert.doesNotMatch(report.markdown, /用户资料|小红书|视频|design\.|assembly\.|hotRunner/)
console.log('复杂注塑模具参考实践规则通过：系列识别、滑块/斜顶计数、运动阻断、旋退与前模顶出待复核状态均符合预期')
