// 接口合同 → 网表预检：在生成/布线之前，用并查集把 connections 解析成焊盘网络，逐组对照 expectedNets。
// 这里不依赖 PCB 或 EDA 后端，任何后端都必须先过这一关。
function norm(value) {
  return String(value === undefined || value === null ? '' : value).trim()
}

function endpoint(value) {
  const raw = norm(value)
  const dot = raw.indexOf('.')
  if (dot < 1 || dot === raw.length - 1) throw new Error('连接端点缺少位号或引脚：' + raw)
  return { ref: raw.slice(0, dot), label: raw.slice(dot + 1) }
}

export function resolveContractPin(component, label) {
  const raw = norm(label)
  if (!raw) throw new Error((component.name || '器件') + ' 的引脚名称为空')
  const numeric = raw.replace(/^pin/i, '')
  if (/^[1-9]\d*$/.test(numeric)) return Number(numeric)

  const pinLabels = component.pinLabels && typeof component.pinLabels === 'object' ? component.pinLabels : {}
  const labelMatches = Object.entries(pinLabels).filter(([, value]) => norm(value).toLowerCase() === raw.toLowerCase()).map(([key]) => Number(key))
  if (labelMatches.length === 1) return labelMatches[0]
  if (labelMatches.length > 1) throw new Error(component.name + '.' + raw + ' 对应多个引脚：' + labelMatches.join('、'))

  if (Array.isArray(component.pins)) {
    const index = component.pins.findIndex((value) => norm(value).toLowerCase() === raw.toLowerCase())
    if (index >= 0) return index + 1
  }
  const lower = raw.toLowerCase()
  if (['anode', 'pos', 'left'].includes(lower)) return 1
  if (['cathode', 'neg', 'right'].includes(lower)) return 2
  throw new Error(component.name + '.' + raw + ' 找不到对应引脚（请提供 pinLabels 或 pins）')
}

function keyOf(ref, pin) {
  return ref + '.' + pin
}

export function buildContractNetlist(contract) {
  const components = Array.isArray(contract.components) ? contract.components : []
  const byName = new Map(components.map((component) => [String(component.name || ''), component]))
  const parent = new Map()
  const find = (key) => {
    if (!parent.has(key)) parent.set(key, key)
    let root = key
    while (parent.get(root) !== root) root = parent.get(root)
    let cursor = key
    while (parent.get(cursor) !== cursor) { const next = parent.get(cursor); parent.set(cursor, root); cursor = next }
    return root
  }
  const union = (a, b) => {
    const ra = find(a); const rb = find(b)
    if (ra !== rb) parent.set(rb, ra)
  }
  const errors = []
  const warnings = []
  const connections = []
  for (const connection of Array.isArray(contract.connections) ? contract.connections : []) {
    try {
      const from = endpoint(connection && connection.from)
      const to = endpoint(connection && connection.to)
      const a = byName.get(from.ref); const b = byName.get(to.ref)
      if (!a || !b) throw new Error('连接引用了不存在的器件')
      const pinA = resolveContractPin(a, from.label)
      const pinB = resolveContractPin(b, from.ref === to.ref && from.label === to.label ? to.label : to.label)
      const keyA = keyOf(from.ref, pinA); const keyB = keyOf(to.ref, pinB)
      union(keyA, keyB)
      connections.push({ from: keyA, to: keyB })
    } catch (error) {
      errors.push(error && error.message ? error.message : String(error))
    }
  }

  const groups = new Map()
  for (const key of parent.keys()) {
    const root = find(key)
    if (!groups.has(root)) groups.set(root, [])
    groups.get(root).push(key)
  }
  const expected = contract.expectedNets && typeof contract.expectedNets === 'object' ? contract.expectedNets : {}
  const expectedKeys = new Set()
  const nets = []
  for (const [name, list] of Object.entries(expected)) {
    const pads = (Array.isArray(list) ? list : []).map(norm).filter(Boolean).sort()
    for (const pad of pads) {
      if (expectedKeys.has(pad)) errors.push('焊盘 ' + pad + ' 同时出现在多个 expectedNet 中')
      expectedKeys.add(pad)
      const found = byName.get(pad.slice(0, pad.lastIndexOf('.')))
      if (!found) errors.push('expectedNets.' + name + ' 引用了不存在的器件：' + pad)
      if (!parent.has(pad)) errors.push('expectedNets.' + name + ' 的 ' + pad + ' 不在任何连接里')
    }
    const roots = new Set(pads.filter((pad) => parent.has(pad)).map((pad) => find(pad)))
    if (roots.size !== 1) errors.push('expectedNets.' + name + ' 在连接表里不是同一网络（命中 ' + roots.size + ' 个连接组）')
    else {
      const actual = [...groups.get([...roots][0])].sort()
      if (JSON.stringify(actual) !== JSON.stringify(pads)) {
        errors.push('expectedNets.' + name + ' 与连接表不一致：期望 ' + pads.join(', ') + '，实际 ' + actual.join(', '))
      }
    }
    nets.push({ name, pads })
  }
  for (const [root, keys] of groups) {
    if (!keys.every((key) => expectedKeys.has(key))) {
      const unknown = keys.filter((key) => !expectedKeys.has(key))
      errors.push('连接表里有合同外网络：' + unknown.join(', '))
    }
  }
  if (!connections.length) errors.push('connections 为空，无法形成网表')
  return { ok: errors.length === 0, errors, warnings, connections, nets }
}
