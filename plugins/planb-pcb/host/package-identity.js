// 预览与源文件检查共用封装判据。位号只参与外观推断，不能据此判定选型错误。
const labels = {
  mounting: '安装孔', testpoint: '测试点', usb: 'USB 连接器', terminal: '接线端子',
  pinheader: '排针', pinsocket: '排母', connector: '连接器', fuse: '保险丝', relay: '继电器',
  crystal: '晶振', switch: '开关', electrolytic: '电解电容', tantalum: '钽电容', inductor: '电感',
  led: '发光二极管', 'led-tht': '插件发光二极管', diode: '二极管', capacitor: '电容', resistor: '电阻',
  qfn: '无引脚封装', bga: '球栅阵列封装', dip: '双列直插封装', ic: '半导体器件',
  axial: '轴向插件', radial: '径向插件', unknown: '待识别',
}

const chipPattern = /(?:^| )(TSSOP|SSOP|MSOP|SOIC|SOP|SO|[LTP]?QFP|[LVUW]?QFN|DFN|[VW]?SON|[A-Z]{0,4}BGA|LGA|[PS]?DIP) ?(\d{1,4})(?:W|N)?(?: |$)/
const usbPattern = /(?:^| )(?:USB ?(?:TYPE ?)?[ABC]|TYPE ?C|USB (?:MICRO|MINI|RECEPTACLE|PLUG)|(?:MICRO|MINI) USB)(?: |$)/
const headerPattern = /(?:^| )(?:PIN ?ROW|PIN ?HEADER|HEADER|PIN ?SOCKET) ?(\d+)(?:X(\d+))?(?: |$)/
const clean = (text) => String(text || '').toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim()

// 封装族与引脚数必须一起比较。通用尺寸、厂商后缀和库前缀都不作部分字符串匹配。
export function packageCode(text) {
  const name = String(text || '').split(':').pop().trim().toUpperCase()
  const body = /^(?:[RCLD]_?)?(01005|0201|0402|0603|0805|1206|1210|2010|2512)(?=$|[_,\s(])/.exec(name)
  if (body) return body[1]
  const sot = /^SOT[-_ ]?(23|223)(?:[-_ ](\d+))?(?=$|[_,\s(])/.exec(name)
  if (sot) return 'sot' + sot[1] + (sot[2] && !(sot[1] === '23' && sot[2] === '3') ? '_' + sot[2] : '')
  const chip = chipPattern.exec(clean(name))
  if (chip && chip.index === 0) return (chip[1] === 'SO' ? 'soic' : chip[1].toLowerCase()) + chip[2]
  return ''
}

function packageKind(lib, through, chip) {
  if (/(?:^| )(?:MOUNTING ?HOLE|HOLE CIRCLE)(?: |$)/.test(lib)) return 'mounting'
  if (/(?:^| )TEST ?POINT(?: |$)/.test(lib)) return 'testpoint'
  if (/\b(?:PUSH ?BUTTON|BUTTON|SWITCH|SW (?:PUSH|PB|DIP)|TACTILE)\b/.test(lib)) return 'switch'
  if (/\b(?:TERMINAL ?BLOCK|SCREW ?TERMINAL)\b/.test(lib)) return 'terminal'
  if (/\b(?:PIN ?SOCKET|FEMALE ?HEADER|HEADER FEMALE|PIN ?HEADER FEMALE)(?:\d+)?\b/.test(lib)) return 'pinsocket'
  if (/\bPIN ?HEADER\b/.test(lib) || headerPattern.test(lib)) return 'pinheader'
  if (/\b(?:RELAY|RELAIS)\b/.test(lib)) return 'relay'
  if (/\b(?:CRYSTAL|OSCILLATOR|RESONATOR|HC ?49)\b/.test(lib)) return 'crystal'
  if (chip) {
    if (chip[1].endsWith('BGA')) return 'bga'
    if (chip[1].endsWith('DIP')) return 'dip'
    return /(?:FN|SON|LGA)$/.test(chip[1]) ? 'qfn' : 'ic'
  }
  if (/\b(?:SOT|TO) ?\d+\b|\b(?:SOIC|TSSOP|SSOP|SOP|QFP)\b/.test(lib)) return 'ic'
  if (/\b(?:[LVUW]?QFN|DFN|[VW]?SON|LGA)\b/.test(lib)) return 'qfn'
  if (/\b[A-Z]{0,4}BGA\b/.test(lib)) return 'bga'
  if (/\bDIP\b/.test(lib)) return 'dip'
  if (usbPattern.test(lib) || /\bCONNECTOR USB\b/.test(lib)) return 'usb'
  if (/\b(?:CONNECTOR|JST|MOLEX|RJ45|JACK|SOCKET|PLUG|WAFER)\b/.test(lib)) return 'connector'
  if (/\b(?:FUSE|PPTC)\b/.test(lib)) return 'fuse'
  if (/\bAXIAL\b/.test(lib)) return 'axial'
  if (/\b(?:TANTALUM|TANTAL)\b/.test(lib)) return 'tantalum'
  if (/\b(?:ELECTROLYTIC|ALUMINUM|CP (?:E|ELEC|RADIAL))\b/.test(lib)) return 'electrolytic'
  if (/\bRADIAL\b/.test(lib)) return 'radial'
  if (/\b(?:INDUCTOR|FERRITE|CHOKE|COIL|L ?\d+)\b/.test(lib)) return 'inductor'
  if (/\bLED\b/.test(lib) && !/\b(?:DRIVER|CONTROLLER)\b/.test(lib)) return through || /\bLED THT\b/.test(lib) ? 'led-tht' : 'led'
  if (/\b(?:DIODE|SOD ?\d+|SMA|SMB|SMC|RECTIFIER|SCHOTTKY|ZENER)\b/.test(lib)) return 'diode'
  if (/\b(?:CAPACITOR|CAP|C ?\d+)\b/.test(lib)) return 'capacitor'
  if (/\b(?:RESISTOR|RES|R ?\d+)\b/.test(lib)) return 'resistor'
  return 'unknown'
}

function inferredKind(ref, value, count, through) {
  if (/^TP\d+$/.test(ref)) return 'testpoint'
  if (/^(?:SW|S)\d+$/.test(ref)) return 'switch'
  if (/^[XY]\d+$/.test(ref)) return 'crystal'
  if (/^(?:J|P|CN)\d+$/.test(ref)) {
    if (usbPattern.test(clean(value))) return 'usb'
    if (/接线端子|SCREW|TERMINAL/i.test(value)) return 'terminal'
    return 'connector'
  }
  if (/^(?:U|IC|Q)\d+$/.test(ref) && count >= 3) return 'ic'
  if (/^LED\d+$/.test(ref) || /^D\d+$/.test(ref) && /\bLED\b/.test(clean(value))) return through ? 'led-tht' : 'led'
  if (count > 2) return 'unknown'
  if (/^D\d+$/.test(ref)) return through ? 'axial' : 'diode'
  if (/^R\d+$/.test(ref)) return through ? 'axial' : 'resistor'
  if (/^C\d+$/.test(ref)) return through ? 'radial' : 'capacitor'
  if (/^(?:L|FB)\d+$/.test(ref)) return 'inductor'
  if (/^F\d+$/.test(ref)) return 'fuse'
  return 'unknown'
}

function hasUsbSignals(pads) {
  const signals = pads.filter((pad) => !pad.through).map((pad) => clean(pad.net))
  if (signals.length < 6 || !signals.some((net) => /\bVBUS\b/.test(net))) return false
  const cc = signals.filter((net) => /\bCC[12]\b/.test(net))
  if (cc.length < 2) return false
  // 原图可能共用 CC 网络。此时还需两组数据对佐证，识别结果不等于接口电路已核验。
  if (cc.some((net) => /\bCC1\b/.test(net)) && cc.some((net) => /\bCC2\b/.test(net))) return true
  return ['DP1', 'DM1', 'DP2', 'DM2'].every((name) => signals.some((net) => net.split(' ').includes(name)))
}

// 双列封装的两排引脚绕本体反向编号。按相邻脚的方向核实，不依赖朝向、贴装面或原点。
function dualRowIssues(pads, count, pitch) {
  if (count < 6 || count % 2 || pads.length !== count) return []
  const byPin = new Map(pads.map(p => [Number(p.pin), p]))
  const xy = Array.from({ length: count }, (_, i) => byPin.get(i + 1))
  if (xy.some(p => !Number.isFinite(p?.x) || !Number.isFinite(p?.y))) return []
  const half = count / 2
  const dx = xy[1].x - xy[0].x, dy = xy[1].y - xy[0].y
  const gap = Math.hypot(dx, dy)
  if (gap < 0.15 || Math.abs(dx * (xy[half].y - xy[0].y) - dy * (xy[half].x - xy[0].x)) / gap < 0.8) return []
  const direction = (offset, sign) => xy.slice(offset, offset + half).every((p, i) =>
    Math.hypot(p.x - xy[offset].x - sign * i * dx, p.y - xy[offset].y - sign * i * dy) < 0.025)
  if (!direction(0, 1)) return []
  const same = direction(half, 1)
  if (!same && !direction(half, -1)) return []
  const issues = []
  if (same) issues.push('双列封装两排脚号同向递增，请核对第 ' + (half + 1) + ' 至 ' + count + ' 脚。')
  if (pitch && Math.abs(gap - pitch) > 0.025) issues.push('相邻脚距为 ' + Number(gap.toFixed(3)) + ' mm，型号要求 ' + pitch + ' mm。')
  return issues
}

function packageIssues(lib, chip, pads, value) {
  const issues = []
  const header = headerPattern.exec(lib)
  const sot = /\bSOT ?23 ?([3-8])\b/.exec(lib)
  const declared = Number(chip?.[2] || sot?.[1] || (header && Number(header[1]) * Number(header[2] || 1)))
  const known = /^CH32V003F4P6$/i.test(value) ? 20 : /^TJA1050(?:T(?:,11[28]|,51[58])?)?$/i.test(value) ? 8 : 0
  const required = known === 20 ? 'TSSOP-20' : known === 8 ? 'SOIC-8' : /^AMS1117-5\.0$/i.test(value) ? 'SOT-223' : ''
  const actual = packageCode(lib)
  if (required && actual && actual !== packageCode(required) && !(known === 8 && actual === 'sop8') && !(required === 'SOT-223' && actual === 'sot223_3')) {
    issues.push(value + ' 需要 ' + required + ' 封装，请核对当前封装。')
  }
  const ina = /^INA226(?:A?IDGS(?:R|T)?)?$/i.test(value)
  const expected = known || (ina ? 10 : declared)
  if (known || ina || /^(?:TSSOP|SSOP|MSOP|SOIC|SOP|SO|[PS]?DIP)$/.test(chip?.[1])) {
    issues.push(...dualRowIssues(pads, expected, known === 20 ? 0.65 : known === 8 ? 1.27 : ina ? 0.5 : 0))
  }
  if (!issues.length && known && declared && known !== declared) issues.push(value + ' 需要 ' + known + ' 脚，封装标注 ' + declared + ' 脚。')
  if (!expected || !pads.length) return issues
  // 通用封装可能有重复编号的地焊盘、散热片或故意空出的引脚。已知器件才检查逻辑脚号。
  const pins = new Set(pads.map((pad) => String(pad.pin ?? '').trim()).filter(Boolean))
  if (pins.size && (known ? pins.size : pads.length) < expected && !/\b(?:MISSING|OMITTED|DEPOPULATED)\b/.test(lib)) {
    issues.push('需要 ' + expected + ' 个引脚，实际仅有 ' + (known ? pins.size + ' 个不同编号的焊盘。' : pads.length + ' 个焊盘。'))
  }
  return issues
}

export function identifyComponent(footprint, pads) {
  const ref = String(footprint?.ref || '').trim().toUpperCase()
  const value = String(footprint?.value || '').trim()
  const lib = clean(footprint?.libId)
  const name = clean(String(footprint?.libId || '').split(':').pop())
  const electrical = (pads || []).filter((pad) => pad && pad.plated !== false)
  const through = electrical.some((pad) => pad.through || Number(pad.drill) > 0)
  const chip = chipPattern.exec(name)
  const specific = footprint?.mechanicalOnly ? 'mounting' : packageKind(lib, through, chip)
  const inferred = inferredKind(ref, value, electrical.length, through)
  let kind = specific === 'unknown' ? inferred : specific
  if (specific === 'connector' && /(?:^| )CONNECTOR$/.test(lib)) {
    if (inferred === 'usb' || inferred === 'terminal') kind = inferred
    else if (hasUsbSignals(electrical)) kind = 'usb'
  }
  const confidence = kind === 'unknown' ? 'unknown' : kind === specific ? 'package' : 'inferred'
  const part = String(footprint?.mpn || footprint?.manufacturerPartNumber || value).trim()
  return { kind, label: labels[kind], confidence, issues: packageIssues(name, chip, electrical, part) }
}

export function classifyComponent(footprint, pads) {
  return identifyComponent(footprint, pads).kind
}

// 同一脚可能包含多个铜焊盘。只对不同脚号共享的 CC 网络提示复核，不据此改动网络。
function sharedCcNet(pads) {
  const first = new Map()
  for (const pad of pads) {
    if (!pad.pin || pad.plated === false || !/\bCC[12]\b/.test(clean(pad.net))) continue
    const other = first.get(pad.net)
    if (other && other !== pad.pin) return other + '、' + pad.pin + ' 脚共用 ' + pad.net
    first.set(pad.net, pad.pin)
  }
  return ''
}

export function checkComponentPackages(pcb) {
  const items = []
  const byRef = new Map()
  for (const pad of pcb?.items || []) {
    if (pad?.t !== 'pad' || !pad.ref) continue
    if (!byRef.has(pad.ref)) byRef.set(pad.ref, [])
    byRef.get(pad.ref).push(pad)
  }
  for (const part of pcb?.footprints || []) {
    if (!part?.ref || part.mechanicalOnly || part.dnp || part.schematicDnp) continue
    const { ref, x, y, layer } = part
    const pads = byRef.get(ref) || []
    const { kind, issues } = identifyComponent(part, pads)
    const location = { x, y, layer }
    if (issues.length) items.push({
      id: 'package-conflict-' + ref, rule: 'package-conflict', level: 'error',
      title: ref + ' 器件与封装不符', detail: issues.join('') + '请按规格书核对封装及脚号。', refs: [ref], location,
    })
    const shared = kind === 'usb' && sharedCcNet(pads)
    if (shared) items.push({
      id: 'usb-cc-shared-' + ref, rule: 'usb-cc-shared', level: 'warn',
      title: ref + ' 需核对 USB-C 配置通道',
      detail: shared + '。若为 USB-C 母座，请对照原理图和接口角色核实 CC1、CC2 是否需要独立连接。', refs: [ref], location,
    })
  }
  return items
}
