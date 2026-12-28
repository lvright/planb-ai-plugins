// 依据加工级开模数据驱动动模与侧向滑块，禁止用模具中心位置猜运动归属。

function finite(value) {
  return Number.isFinite(Number(value))
}

function envelope(part) {
  const positions = part && part.positions
  if (!positions || positions.length < 3) return null
  const box = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]
  for (let index = 0; index + 2 < positions.length; index += 3) {
    for (let axis = 0; axis < 3; axis += 1) {
      const value = Number(positions[index + axis])
      if (!Number.isFinite(value)) continue
      box[axis] = Math.min(box[axis], value)
      box[axis + 3] = Math.max(box[axis + 3], value)
    }
  }
  return box.every(Number.isFinite) ? box : null
}

function sameBounds(actual, expected) {
  if (!Array.isArray(expected) || expected.length < 6 || !actual) return false
  // STEP 网格离散化存在小误差，仍要求六个边界同时命中，避免靠模具中心错配。
  return actual.every((value, index) => Math.abs(value - Number(expected[index])) <= 0.75)
}

function interpolate(samples, openingMm) {
  const rows = (Array.isArray(samples) ? samples : [])
    .filter((row) => Array.isArray(row) && row.length >= 3 && row.every(finite))
    .map((row) => [Number(row[0]), Number(row[1]), Number(row[2])])
    .sort((a, b) => a[0] - b[0])
  if (!rows.length) return [0, 0]
  if (openingMm <= rows[0][0]) return [rows[0][1], rows[0][2]]
  const last = rows[rows.length - 1]
  if (openingMm >= last[0]) return [last[1], last[2]]
  for (let index = 1; index < rows.length; index += 1) {
    const right = rows[index]
    const left = rows[index - 1]
    if (openingMm > right[0]) continue
    const span = Math.max(1e-9, right[0] - left[0])
    const ratio = (openingMm - left[0]) / span
    return [left[1] + (right[1] - left[1]) * ratio, left[2] + (right[2] - left[2]) * ratio]
  }
  return [last[1], last[2]]
}

/** 把 opening.parts 的 [id, name, [动模, 滑块序号], 六界] 绑定到网格零件。 */
export function applyOpeningAttachments(parts, opening) {
  const rows = Array.isArray(opening && opening.parts) ? opening.parts : []
  const byId = new Map(rows.filter((row) => Array.isArray(row) && row[0]).map((row) => [String(row[0]), row]))
  const byName = new Map()
  for (const row of rows) {
    if (!Array.isArray(row) || !row[1]) continue
    const key = String(row[1])
    if (!byName.has(key)) byName.set(key, [])
    byName.get(key).push(row)
  }
  const used = new Set()
  let matched = 0
  for (const part of parts || []) {
    const box = envelope(part)
    let row = byId.get(String(part.id)) || null
    if (!row && part.name && byName.get(String(part.name))?.length === 1) row = byName.get(String(part.name))[0]
    if (!row && box) {
      const candidates = rows.filter((item) => Array.isArray(item) && !used.has(item) && sameBounds(box, item[3]))
      if (candidates.length === 1) row = candidates[0]
    }
    if (!row || used.has(row)) continue
    used.add(row)
    const attachment = Array.isArray(row[2]) ? row[2].map(Number).filter(Number.isFinite) : []
    if (attachment.length < 1 || (attachment[0] !== 0 && attachment[0] !== 1)) continue
    part.motionAttachment = [attachment[0], attachment.length > 1 ? attachment[1] : null]
    matched += 1
  }
  return { matched, total: rows.length, complete: rows.length > 0 && matched === rows.length }
}

/** 返回可复核的开模控制器状态。缺少完整逐件映射时不允许拖动。 */
export function buildOpeningMotion(scene, opening) {
  const parts = Array.isArray(scene && scene.parts) ? scene.parts : []
  const source = opening && typeof opening === 'object' ? opening : null
  const attachments = applyOpeningAttachments(parts, source)
  const travel = Number(source && source.travel)
  const validTravel = Number.isFinite(travel) && travel > 0
  const warning = Boolean(source && (source.review || Number(source.trapped) > 0 || source.profiled || source.sequenceReview))
  let reason = ''
  if (!source) reason = '该装配没有加工级开模行程，请重新生成加工级模具。'
  else if (source.sequenceReview) reason = source.sequenceReview
  else if (!validTravel) reason = '开模行程数据无效，请重新生成加工级模具。'
  else if (!attachments.complete) reason = `逐件模型未完整匹配开模归属（${attachments.matched}/${attachments.total}），已停用运动复核。`
  return {
    available: !reason,
    travel: validTravel ? travel : 0,
    warning,
    review: Boolean(source && source.review),
    trapped: Number(source && source.trapped) || 0,
    profiled: Boolean(source && source.profiled),
    reason,
    attachments,
  }
}

export function openingPosition(attachment, openingMm, sliders) {
  if (!Array.isArray(attachment) || attachment.length === 0) return { x: 0, y: 0, z: 0 }
  const moving = Number(attachment[0]) === 1
  const sliderIndex = Number.isInteger(attachment[1]) ? attachment[1] : -1
  const xy = sliderIndex >= 0 ? interpolate(sliders && sliders[sliderIndex]?.samples, openingMm) : [0, 0]
  return { x: xy[0], y: xy[1], z: moving ? -openingMm : 0 }
}

