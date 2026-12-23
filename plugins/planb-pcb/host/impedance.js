// 只使用板文件中明确给出的厚度和介电常数。均分板厚得出的默认叠层不能用于控阻。
export function pairStack(board, layer) {
  const copper = board.layers.filter((l) => l.kind === 'copper').map((l) => l.name)
  const i = copper.indexOf(layer)
  if (i < 0 || copper.length < 2) throw new Error('差分层缺少相邻参考层。')
  const references = [copper[i - 1], copper[i + 1]].filter(Boolean)
  const mode = references.length === 1 ? 'microstrip' : 'stripline'
  const rows = board.stackup || []
  const stack = { references, mode }
  if (!rows.some((row) => row.source === 'file')) return stack
  if (rows.length !== 2 * copper.length - 1 || copper.some((name, index) => rows[index * 2]?.name !== name)) {
    throw new Error('叠层与铜层顺序不匹配，无法估算阻抗。')
  }
  const signal = rows[i * 2]
  const dielectric = [rows[i * 2 - 1], rows[i * 2 + 1]].filter(Boolean)
  if (signal.composite || dielectric.some((l) => l.type !== 'dielectric' || l.composite)) {
    throw new Error('复合介质叠层超出阻抗估算范围。')
  }
  const [a, b] = dielectric
  if (b && (a.thicknessMm !== b.thicknessMm || a.er !== b.er)) throw new Error('内层仅支持两侧介质厚度和 Er 一致的对称带状线。')
  return { ...stack, copperMm: signal.thicknessMm, heightMm: a.thicknessMm, er: a.er }
}

const round = (value) => Math.round(value * 10000) / 10000

// 边耦合平行线经验式。内层 b 为两个参考平面之间的距离，h 为单侧介质厚度。
export function estimatePair(board, layer, width, gap, config) {
  const stack = pairStack(board, layer)
  const { targetOhm, tolerancePct, heightMm: h, copperMm: t, er } = config || {}
  if (![targetOhm, tolerancePct, h, t, er, gap, width].every(Number.isFinite) ||
      targetOhm < 10 || targetOhm > 300 || tolerancePct < 0.1 || tolerancePct > 20) {
    throw new Error('请填写完整叠层，目标阻抗 10 至 300 Ω，容差 0.1% 至 20%。')
  }
  for (const key of ['heightMm', 'copperMm', 'er']) {
    if (stack[key] !== undefined && stack[key] !== config[key]) throw new Error('阻抗参数与板文件叠层不一致。')
  }
  if (er < 2 || er > 8 || h < 0.04 || h > 3 || t < 0.005 || t > 0.2 || t / h > 0.3 ||
      width / h < 0.1 || width / h > 2 || gap / h < 0.2 - 1e-7 || gap / h > 3 + 1e-7) {
    throw new Error('超出估算范围。Er 2–8，介厚 0.04–3 mm，铜厚 0.005–0.2 mm，铜厚、线宽、净距与介厚比分别要求 ≤0.3、0.1–2、0.2–3。')
  }
  const b = 2 * h + t
  const outer = stack.mode === 'microstrip'
  const k = outer ? 87 / Math.sqrt(er + 1.41) : 60 / Math.sqrt(er)
  const scale = outer ? 5.98 * h : 4 * b / (0.67 * Math.PI)
  const coupling = outer ? 1 - 0.48 * Math.exp(-0.96 * gap / h) : 1 - 0.347 * Math.exp(-2.9 * gap / b)
  const coefficient = 2 * coupling * k
  const ohm = coefficient * Math.log(scale / (0.8 * width + t))
  const error = Math.abs(ohm / targetOhm - 1) * 100
  const suggested = round((scale * Math.exp(-targetOhm / coefficient) - t) / 0.8)
  return {
    mode: stack.mode, references: stack.references, targetOhm, tolerancePct, er, copperMm: t, heightMm: h,
    width, gap: round(gap), ohm: round(ohm), errorPct: round(error), pass: error <= tolerancePct,
    suggestedWidth: suggested > 0 && suggested / h >= 0.1 && suggested / h <= 2 ? suggested : null,
  }
}

export function inspectImpedance(board, layer, pair, plan) {
  const width = pair[0][0].width
  const pitch = Math.round((width + plan.gap) * 10000) / 10000
  // 只计入实际同向平行主干，不能拿扇出折点之间的一处最小距离代替整段耦合。
  let longest = 0, gap = 0
  for (const a of pair[0]) for (const b of pair[1]) {
    const vertical = a.x1 === a.x2 && b.x1 === b.x2
    if (!vertical && (a.y1 !== a.y2 || b.y1 !== b.y2)) continue
    const spacing = Math.abs(vertical ? a.x1 - b.x1 : a.y1 - b.y1)
    if (Math.abs(spacing - pitch) > 0.00011) continue
    const axis = (l) => (vertical ? [l.y1, l.y2] : [l.x1, l.x2]).sort((u, v) => u - v)
    const [a0, a1] = axis(a), [b0, b1] = axis(b)
    const overlap = Math.min(a1, b1) - Math.max(a0, b0)
    if (overlap > longest) {
      longest = overlap
      gap = round(spacing - width)
    }
  }
  if (longest < pitch) throw new Error('差分主干没有足够长的等距平行段。')
  const report = estimatePair(board, layer, width, gap, plan.impedance)
  if (!report.pass) throw new Error('主干估算 ' + report.ohm + ' Ω，超出 ' + report.targetOhm + ' Ω ±' +
    report.tolerancePct + '%。' + (report.suggestedWidth ? '建议线宽 ' + report.suggestedWidth + ' mm。' : '请调整叠层或净距。'))
  return { ...report, longestParallelMm: round(longest) }
}
