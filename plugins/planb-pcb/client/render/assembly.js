// 焊盘先按源文件实例归属，旧工程仅接受唯一的位号匹配。
export function groupAssemblyPads(footprints, pads) {
  const refs = new Map()
  for (const fp of footprints) {
    if (fp.ref) refs.set(fp.ref, refs.has(fp.ref) ? null : fp)
  }
  const groups = new Map()
  for (const pad of pads) {
    if (pad.plated === false) continue
    const fp = Number.isInteger(pad.footprintIndex) ? footprints[pad.footprintIndex] : refs.get(pad.ref)
    if (!fp || (pad.ref && fp.ref !== pad.ref)) continue
    if (!groups.has(fp)) groups.set(fp, [])
    groups.get(fp).push(pad)
  }
  return groups
}

// 底面分组已绕 X 翻转，局部坐标和封装角同时反向。焊盘角在页面坐标中为绝对顺时针角。
export function assemblyFrame(fp, pads) {
  const sign = fp.layer === 'B.Cu' ? -1 : 1
  const angle = Number(fp.angle) || 0
  const yaw = sign * angle * Math.PI / 180
  const cos = Math.cos(yaw), sin = Math.sin(yaw)
  const x = Number(fp.x) || 0, y = Number(fp.y) || 0
  let left = Infinity, right = -Infinity, back = Infinity, front = -Infinity
  const local = []
  for (const pad of pads) {
    const dx = pad.x - x, dz = (pad.y - y) * sign
    if (!Number.isFinite(dx) || !Number.isFinite(dz)) continue
    const u = dx * cos - dz * sin, v = dx * sin + dz * cos
    const turn = sign * ((Number(pad.angle) || 0) + angle)
    const a = Math.abs(Math.cos(turn * Math.PI / 180)), b = Math.abs(Math.sin(turn * Math.PI / 180))
    const w = Number(pad.w) || 0.4, h = Number(pad.h) || 0.4
    const width = pad.shape === 'circle' ? w : a * w + b * h
    const depth = pad.shape === 'circle' ? h : a * h + b * w
    left = Math.min(left, u - width / 2)
    right = Math.max(right, u + width / 2)
    back = Math.min(back, v - depth / 2)
    front = Math.max(front, v + depth / 2)
    local.push({ ...pad, x: u, z: v, angle: turn, w: width, h: depth })
  }
  if (!local.length) return null
  const u = (left + right) / 2, v = (back + front) / 2
  for (const pad of local) {
    pad.x -= u
    pad.z -= v
  }
  return {
    x: x + u * cos + v * sin, y: y + sign * (v * cos - u * sin),
    yaw, sign, pads: local, size: { w: right - left, d: front - back },
  }
}
