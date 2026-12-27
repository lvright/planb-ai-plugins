import { dcDrop, testNetworks } from './electrical.js'

const EPS = 1e-30
const SI = { f: 1e-15, p: 1e-12, n: 1e-9, u: 1e-6, 'µ': 1e-6, m: 1e-3, k: 1e3, K: 1e3, meg: 1e6, M: 1e6, g: 1e9, G: 1e9 }

export function parseEngineeringValue(raw, unit = '') {
  const rawText = String(raw ?? '').trim()
  const text = rawText && unit && !/[a-zµμΩ]/i.test(rawText) ? rawText + String(unit).trim() : rawText
  const normalized = text.replace(/Ω|ohm/gi, '').replace(/μ/g, 'µ')
  if (!normalized) return null
  const match = normalized.match(/^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)(meg|[fpnumµkKMG])?\s*(?:f|F|h|H|Ω|ohm)?$/i)
  if (!match) return null
  const prefix = match[2]
  const factor = !prefix ? 1 : /^meg$/i.test(prefix) ? 1e6 : prefix === 'M' ? 1e6 : prefix === 'm' ? 1e-3 : SI[prefix] || SI[prefix.toLowerCase()]
  const value = Number(match[1]) * factor
  return Number.isFinite(value) && value > 0 ? value : null
}

function logSpace(start, stop, count) {
  const first = Math.log10(start), last = Math.log10(stop)
  return Array.from({ length: count }, (_, index) => 10 ** (first + (last - first) * index / (count - 1)))
}

function groundNet(name) { return /(?:^|[^A-Z0-9])(?:GND|AGND|DGND|PGND|VSS|GROUND)(?:$|[^A-Z0-9])/i.test(String(name || '')) }

function capacitorValue(model, ref) {
  const fp = (model?.pcb?.footprints || []).find((item) => item.ref === ref)
  const bom = (model?.bom?.rows || []).find((row) => Array.isArray(row.refs) ? row.refs.includes(ref) : String(row.refs || '').split(/[;,\s]+/).includes(ref))
  return fp?.value || bom?.value || ''
}

export function pdnCapacitors(model, netName) {
  const items = model?.pcb?.items || []
  const pads = new Map()
  for (const item of items) {
    if (item.t !== 'pad' || !item.ref || !item.net) continue
    const list = pads.get(item.ref) || []
    list.push(item)
    pads.set(item.ref, list)
  }
  const result = []
  for (const [ref, list] of pads) {
    if (!/^C\d+/i.test(ref) || !list.some((pad) => pad.net === netName)) continue
    const valueText = capacitorValue(model, ref)
    const farad = parseEngineeringValue(valueText)
    const returnPad = list.find((pad) => groundNet(pad.net))
    result.push({ ref, value: valueText, farad, net: netName, returnNet: returnPad?.net || '', x: list[0].x, y: list[0].y })
  }
  return result
}

function blocked(message, details = []) { return { ok: false, message, details } }

export function pdnSweep(model, options = {}) {
  const net = String(options.net || '').trim()
  const currentA = Number(options.currentA)
  const rippleMv = Number(options.rippleMv)
  const tempC = Number(options.tempC)
  const fStart = Number(options.fStart)
  const fStop = Number(options.fStop)
  const points = Math.round(Number(options.points))
  const esrOhm = Number(options.esrOhm)
  const eslH = Number(options.eslNh) * 1e-9
  const copperUm = options.copperUm === '' || options.copperUm === undefined ? undefined : Number(options.copperUm)
  const platingUm = options.platingUm === '' || options.platingUm === undefined ? undefined : Number(options.platingUm)
  if (!model?.checks?.coverage?.complete) return blocked('源文件检查覆盖不完整，不能进行 PDN 估算。')
  if (!net) return blocked('请选择电源网络。')
  if (!(currentA > 0) || !(rippleMv > 0)) return blocked('请填写大于零的负载电流和允许纹波。')
  if (!Number.isFinite(tempC) || tempC < -55 || tempC > 150) return blocked('铜温度必须在 −55 到 150 °C 之间。')
  if (!(fStart > 0) || !(fStop > fStart) || !Number.isInteger(points) || points < 10 || points > 400) return blocked('频率范围或采样点数无效。')
  if (!(esrOhm >= 0) || !(eslH > 0)) return blocked('电容 ESR 和 ESL 必须为有效值，ESL 不能为零。')
  if (copperUm !== undefined && !(copperUm > 0)) return blocked('铜厚必须为正数，或清空以使用层叠值。')
  const networks = testNetworks(model)
  const selected = networks.find((entry) => entry.name === net)
  if (!selected || selected.pads.length < 2) return blocked('所选电源网络少于两个焊盘，无法建立 PDN 路径。')
  const caps = pdnCapacitors(model, net)
  const validCaps = caps.filter((cap) => cap.farad)
  if (!validCaps.length) return blocked('没有识别到接在该网络上的有效去耦电容值。请核对 C 器件值，不能用空值代替。', caps)
  if (validCaps.some((cap) => !cap.returnNet)) return blocked('去耦电容没有识别到 GND、AGND、DGND、PGND、VSS 或 GROUND 回流网络，不能建立有效 PDN 模型。', validCaps)
  const hasHole = selected.holes > 0
  if (hasHole && !(platingUm > 0)) return blocked('该网络含金属化孔，请填写孔壁铜厚后再计算。', validCaps)
  const first = selected.pads[0].index
  const last = selected.pads.at(-1).index
  const drop = dcDrop(model, { net, from: first, to: last, currentA: 1, limitMv: 1e9, tempC, copperUm, platingUm })
  if (!drop.ok) return blocked('无法从当前铜几何建立供电路径：' + drop.message, validCaps)
  const targetOhm = rippleMv / 1000 / currentA
  const frequencies = logSpace(fStart, fStop, points)
  const rows = frequencies.map((frequency) => {
    const omega = 2 * Math.PI * frequency
    const pathZ = drop.resistanceMohm / 1000 + omega * (Number(options.pathLNh || 1) * 1e-9)
    let conductance = 1 / Math.max(pathZ, EPS)
    for (const cap of validCaps) {
      const imaginary = omega * eslH - 1 / (omega * cap.farad)
      const denominator = esrOhm ** 2 + imaginary ** 2
      conductance += esrOhm / Math.max(denominator, EPS)
    }
    const z = 1 / Math.max(conductance, EPS)
    return { frequency, impedanceOhm: z, targetOhm, withinTarget: z <= targetOhm }
  })
  const worst = rows.reduce((a, b) => a.impedanceOhm >= b.impedanceOhm ? a : b)
  const firstFail = rows.find((row) => !row.withinTarget)
  return {
    ok: true, net, currentA, rippleMv, targetOhm, temperatureC: tempC, pathResistanceOhm: drop.resistanceMohm / 1000,
    caps: validCaps, ignoredCaps: caps.filter((cap) => !cap.farad), rows, worst, firstFail: firstFail || null,
    withinTarget: !firstFail, assumptions: { esrOhm, eslNh: Number(options.eslNh), pathLNh: Number(options.pathLNh || 1), copperUm: copperUm ?? null, platingUm: platingUm ?? null },
  }
}

export function pdnCsv(result) {
  if (!result?.ok) return ''
  const rows = [['频率（Hz）', '阻抗（Ω）', '目标阻抗（Ω）', '是否满足'], ...result.rows.map((row) => [row.frequency, row.impedanceOhm, row.targetOhm, row.withinTarget ? '是' : '否'])]
  return '\uFEFF' + rows.map((row) => row.map((value) => '"' + String(value).replace(/"/g, '""') + '"').join(',')).join('\r\n') + '\r\n'
}
