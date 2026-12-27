// 仅核对单页可见引脚。没有节点的交叉线互不连接，标签与电源按作用域合并。
export function comparePins({ schematic, pcb }, refs, onIsolated) {
  const key = (p) => p.x + ',' + p.y
  const parent = new Map()
  const root = (id) => {
    let top = id
    while (parent.has(top)) top = parent.get(top)
    while (parent.has(id)) {
      const next = parent.get(id)
      parent.set(id, top)
      id = next
    }
    return top
  }
  const join = (a, b) => {
    const first = root(a), second = root(b)
    if (first !== second) parent.set(second, first)
  }
  const points = new Map(), wires = [], labels = []
  const pins = new Map(), pads = new Map()
  const power = new Map(schematic.symbols.filter((s) => s.ref.startsWith('#PWR')).map((s) => [s.ref, s.value]))
  const add = (map, item, value) => {
    if (!refs.has(item.ref) || !item.pin) return
    if (!map.has(item.ref)) map.set(item.ref, new Map())
    const byNumber = map.get(item.ref)
    if (!byNumber.has(item.pin)) byNumber.set(item.pin, new Set())
    byNumber.get(item.pin).add(value)
  }
  for (const item of schematic.items) {
    if (item.layer === 'sch-wire' && item.t === 'line') {
      const a = { x: item.x1, y: item.y1 }, b = { x: item.x2, y: item.y2 }
      join(key(a), key(b))
      wires.push([a, b])
      continue
    }
    if (!['label', 'junction', 'pin'].includes(item.t)) continue
    points.set(key(item), item)
    if (item.t === 'pin') {
      add(pins, item, key(item))
      if (power.has(item.ref)) labels.push([key(item), power.get(item.ref)])
    }
    if (item.t === 'label') labels.push([key(item), item.kind === 'local' ? '/' + item.text : item.text])
  }
  if (wires.length * points.size > 5e6) return { pins: [], checked: 0, note: '图纸过大，网络未核对，请使用原生 DRC。' }
  for (const [a, b] of wires) {
    for (const [id, p] of points) {
      if (p.x < Math.min(a.x, b.x) || p.x > Math.max(a.x, b.x) || p.y < Math.min(a.y, b.y) || p.y > Math.max(a.y, b.y)) continue
      if (Math.abs((p.y - a.y) * (b.x - a.x) - (p.x - a.x) * (b.y - a.y)) < 1e-9) join(id, key(a))
    }
  }
  const names = new Map()
  for (const [id, name] of labels) join(id, 'net:' + name)
  for (const [id, name] of labels) {
    const node = root(id)
    if (!names.has(node)) names.set(node, new Set())
    names.get(node).add(name)
  }
  const named = new Map()
  for (const [node, labels] of names) {
    // 同名局部标签与电源符号在同一导线上时，采用全局网络名。
    for (const label of labels) if (label.startsWith('/') && labels.has(label.slice(1))) labels.delete(label)
    const list = [...labels]
    named.set(node, list.length === 1 ? list[0] : list.slice(0, 4).join('、').slice(0, 180) + (list.length > 4 ? '…' : ''))
  }
  const padCounts = new Map(), pinCounts = new Map()
  const wired = new Set(wires.map(([a]) => root(key(a))))
  for (const pad of pcb.pins) {
    add(pads, pad, pad.net || '')
    if (pad.net) padCounts.set(pad.net, (padCounts.get(pad.net) || 0) + 1)
  }
  for (const pin of schematic.items) {
    if (pin.t !== 'pin') continue
    const node = root(key(pin))
    pinCounts.set(node, (pinCounts.get(node) || 0) + 1)
  }
  const rows = [], groups = new Map(), assigned = new Map()
  const isolated = new Set(schematic.noConnects.map(key))
  let checked = 0
  for (const ref of refs) {
    const sch = pins.get(ref) || new Map(), pcbPins = pads.get(ref) || new Map()
    if (!sch.size && !pcbPins.size) rows.push({ ref, pin: '', issue: '无可核对引脚' })
    for (const pin of new Set([...sch.keys(), ...pcbPins.keys()])) {
      const ids = [...(sch.get(pin) || [])], nets = [...(pcbPins.get(pin) || [])]
      const node = root(ids[0])
      const row = { ref, pin, schematic: named.get(node) || '', board: nets.join('、') }
      if (!ids.length) row.issue = '原理图无可见引脚'
      else if (!nets.length) row.issue = '缺少焊盘'
      else if (ids.some((id) => root(id) !== node) || nets.length > 1) row.issue = '同号引脚归属不唯一'
      else if (names.get(node)?.size > 1) row.issue = '导线标签冲突'
      else if (ids.some((id) => isolated.has(id))) {
        if (names.has(node) || wired.has(node) || pinCounts.get(node) > 1 ||
            (nets[0] && (!nets[0].startsWith('unconnected-(') || padCounts.get(nets[0]) > 1))) row.issue = '未连接标记与网络冲突'
        else {
          checked++
          if (nets[0] && ids.length === 1) onIsolated?.(row)
        }
      } else {
        if (!groups.has(node)) groups.set(node, [])
        groups.get(node).push(row)
        if (nets[0]) {
          if (!assigned.has(nets[0])) assigned.set(nets[0], new Set())
          assigned.get(nets[0]).add(node)
        }
        continue
      }
      if (row.issue) rows.push(row)
    }
  }
  for (const group of groups.values()) {
    const split = new Set(group.map((r) => r.board)).size > 1
    for (const row of group) {
      if (split) row.issue = '同一导线分属多个 PCB 网络'
      else if (row.schematic && row.schematic !== row.board) row.issue = '网络名不一致'
      else if (!row.schematic && group.length === 1) row.issue = '无标签且无对端，待复核'
      else if (!row.board) row.issue = '焊盘未分配网络'
      else if (assigned.get(row.board)?.size > 1) row.issue = 'PCB 网络对应多组导线'
      if (row.issue) rows.push(row)
      else checked++
    }
  }
  return { pins: rows, checked, note: '仅核对匹配器件的可见引脚，隐藏引脚与完整网络请用原生 DRC 复核。' }
}

// 不能仅凭网络名前缀认定可以留空。逐脚核对原理图标记，并分开记录仍有铜线、过孔或铺铜的冲突。
export function isolatedPads(model) {
  const { schematic, pcb, project } = model
  const confirmed = new Map(), routed = new Map()
  if (!schematic?.noConnects?.length || schematic.hasBus || schematic.sheets?.some((sheet) => 'file' in sheet) ||
      project?.schematicFiles?.length !== 1 || model.schematicPages?.length > 1 || pcb?.truncated ||
      !pcb?.pins?.length || !schematic.symbols?.length || !schematic.items?.length) return { confirmed, routed }
  const attached = new Set()
  for (const item of pcb.items || []) {
    if (item.net && ['line', 'arc', 'via', 'zone'].includes(item.t)) attached.add(item.net)
  }
  const refs = new Set(schematic.symbols.map((s) => s.ref).filter((ref) => ref && !ref.startsWith('#')))
  comparePins(model, refs, ({ ref, pin, board }) => {
    if (!board.startsWith('unconnected-(' + ref + '-') || !board.endsWith('-Pad' + pin + ')')) return
    const target = attached.has(board) ? routed : confirmed
    target.set(board, ref + '.' + pin)
  })
  return { confirmed, routed }
}
