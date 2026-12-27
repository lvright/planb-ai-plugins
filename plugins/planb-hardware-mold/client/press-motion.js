const GROUPS = new Set(['upper', 'fixed', 'stripper', 'spring'])

function envelope(positions) {
  const box = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]
  for (let index = 0; index < positions.length; index += 3) {
    for (let axis = 0; axis < 3; axis += 1) {
      const value = positions[index + axis]
      box[axis] = Math.min(box[axis], value)
      box[axis + 3] = Math.max(box[axis + 3], value)
    }
  }
  return box
}

// STEP 重排后仍须按名称和六个边界与原零件逐一对应，不能用零件所在的上半区或下半区猜测从属关系。
export function matchStepParts(parts, meshes) {
  const named = new Map()
  for (const part of parts || []) {
    if (!part.positions || !part.motionGroup) continue
    if (!named.has(part.name)) named.set(part.name, [])
    named.get(part.name).push({ part, box: envelope(part.positions) })
  }
  const matched = new Set()
  return meshes.map(mesh => {
    const options = named.get(mesh.name)
    if (!options?.length) return null
    const bounds = envelope(mesh.positions || [])
    // 两种网格化精度不同，允许曲边的离散偏差；同名件仍必须唯一命中。
    const candidates = options.filter(({ box }) => box.every((v, i) => Math.abs(bounds[i] - v) < 0.5))
    if (candidates.length !== 1 || matched.has(candidates[0].part.id)) return null
    matched.add(candidates[0].part.id)
    return candidates[0].part
  })
}

export function pressMotion(scene) {
  const report = scene.manufacturing
  const motion = report?.motion
  if (scene.detail !== 'machining' || !motion?.status) return { reason: '请重建加工级装配以获取行程' }
  if (report.degraded || motion.status === 'fail' || report.interference?.unexpectedPairs) {
    return { reason: '装配或行程校核未通过，请先复核方案' }
  }
  const { strokeMm, releaseMm, stages } = motion
  const last = Array.isArray(stages) ? stages.at(-1) : null
  if (!['pass', 'warn'].includes(motion.status) || !Number.isFinite(strokeMm) || !Number.isFinite(releaseMm)
    || !(strokeMm > releaseMm && releaseMm > 0) || last?.label !== '上止点'
    || !Number.isFinite(last.upperLiftMm) || Math.abs(last.upperLiftMm - strokeMm) > 0.001 || !Number.isFinite(last.stripperLiftMm)
    || Math.abs(last.stripperLiftMm - (strokeMm - releaseMm)) > 0.001) {
    return { reason: '缺少有效行程，请核对压力机与限位' }
  }
  const physical = (scene.parts || []).filter(part => part.id !== 'product-ghost')
  const groups = new Set(physical.map(part => part.motionGroup))
  if (physical.length !== report.partsCount || (scene.expectedParts !== undefined && physical.length !== scene.expectedParts)
    || physical.some(part => !part.positions?.length || !part.indices?.length || !GROUPS.has(part.motionGroup))
    || ![...GROUPS].every(group => groups.has(group))) {
    return { reason: '运动零件未完整匹配，请重建装配' }
  }
  return { strokeMm, releaseMm, warning: motion.status === 'warn' }
}

// 压边圈与卸料板在螺钉头部接触限位面后才随上模抬升。弹簧按两端支承面变距，仅用于几何预览。
export function pressPose(group, lift, release, bounds) {
  const follower = Math.max(0, lift - release)
  if (group === 'spring') {
    const length = bounds.max.z - bounds.min.z
    const stretch = length > 0 ? Math.min(lift, release) / length : 0
    return { scale: 1 + stretch, z: follower - bounds.min.z * stretch }
  }
  return { scale: 1, z: group === 'upper' ? lift : group === 'stripper' ? follower : 0 }
}
