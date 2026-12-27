import assert from 'node:assert/strict'
import { matchStepParts, pressMotion, pressPose } from '../../client/press-motion.js'

export function checkMotionPreview(scene, assembly) {
  const { motion } = assembly
  const report = scene.manufacturing
  assert.deepEqual(report.motion, motion)
  assert.equal(report.degraded, false)
  assert.equal(motion.summary.fail, 0)
  const { strokeMm, releaseMm, stages } = motion
  assert.deepEqual(pressMotion(scene), { strokeMm, releaseMm, warning: motion.status === 'warn' })
  assert.deepEqual(stages.map(stage => stage.label), ['闭模', '退出一半', '工作面脱离', '开始随动', '上止点'])
  assert.equal(stages[0].upperLiftMm, 0)
  assert.equal(stages[3].upperLiftMm, releaseMm)
  assert.equal(stages[4].upperLiftMm, strokeMm)
  const parts = scene.parts.filter(part => part.id !== 'product-ghost')
  const groups = new Map(parts.map(part => [part.id, part.motionGroup]))
  assert.equal(groups.size, assembly.partsCount)
  assert.equal(groups.get('plate-upper-shoe'), 'upper')
  assert.equal(groups.get('plate-lower-shoe'), 'fixed')
  assert.equal(groups.get(groups.has('punch-draw') ? 'blank-holder' : 'plate-stripper'), 'stripper')
  assert.equal(groups.get('spring-1'), 'spring')
  const reversed = parts.toReversed()
  assert.deepEqual(matchStepParts(parts, reversed).map(part => part?.id), reversed.map(part => part.id))
  assert.equal(matchStepParts(parts, [parts[0], parts[0]])[1], null)
  for (const { upperLiftMm: lift, stripperLiftMm: follower } of stages) {
    assert.equal(pressPose('fixed', lift, releaseMm).z, 0)
    assert.equal(pressPose('upper', lift, releaseMm).z, lift)
    assert.ok(Math.abs(pressPose('stripper', lift, releaseMm).z - follower) < 0.001)
    const spring = pressPose('spring', lift, releaseMm, { min: { z: 30 }, max: { z: 65 } })
    assert.ok(Math.abs(30 * spring.scale + spring.z - 30 - follower) < 0.001)
    assert.ok(Math.abs(65 * spring.scale + spring.z - 65 - lift) < 0.001)
  }
  assert.ok(pressMotion({ ...scene, parts: parts.slice(1) }).reason)
  assert.ok(pressMotion({ ...scene, manufacturing: { ...report, degraded: true } }).reason)
  for (const change of [{ status: 'fail' }, { strokeMm: releaseMm }, { stages: stages.slice(0, -1) }]) {
    assert.ok(pressMotion({ ...scene, manufacturing: { ...report, motion: { ...motion, ...change } } }).reason)
  }
}
