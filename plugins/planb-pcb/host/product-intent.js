// 把产品形态、佩戴方式和外部接口约束转成 PCB 生成门禁。
// 仅靠电气 ERC/DRC 无法判断一块矩形开发板能否装进戒指、手环或耳戴产品。

const classes = new Set(['generic', 'ring', 'wearable', 'watch', 'earable', 'handheld', 'module', 'development'])
const wearableClasses = new Set(['ring', 'wearable', 'watch', 'earable'])
const shapeAliases = new Map([
  ['rect', 'rectangular'], ['rectangle', 'rectangular'], ['矩形', 'rectangular'],
  ['annular', 'annular'], ['环形', 'annular'], ['arc', 'arc-segment'], ['弧形', 'arc-segment'],
  ['arc-segment', 'arc-segment'], ['segment', 'segmented'], ['segmented', 'segmented'], ['分段', 'segmented'],
  ['flex', 'flex'], ['柔性', 'flex'], ['custom', 'custom'], ['自定义', 'custom'],
])
const classAliases = new Map([
  ['戒指', 'ring'], ['指环', 'ring'], ['ring', 'ring'], ['smart ring', 'ring'], ['健康戒指', 'ring'],
  ['穿戴', 'wearable'], ['可穿戴', 'wearable'], ['wearable', 'wearable'], ['手环', 'wearable'],
  ['watch', 'watch'], ['手表', 'watch'], ['earable', 'earable'], ['耳戴', 'earable'], ['耳机', 'earable'],
  ['手持', 'handheld'], ['开发板', 'development'], ['开发', 'development'], ['模块', 'module'],
])

function textOf(value) {
  return String(value || '').normalize('NFKC').trim()
}

function numberOf(value) {
  const number = Number(value)
  return Number.isFinite(number) && number > 0 ? number : null
}

function objectOf(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {}
}

function boolOf(value, fallback) {
  return typeof value === 'boolean' ? value : fallback
}

function classOf(value) {
  const raw = textOf(value).toLowerCase()
  if (classes.has(raw)) return raw
  return classAliases.get(raw) || ''
}

function inferClass(input) {
  const source = [input?.name, input?.title, input?.notes, input?.description, input?.product?.description]
    .map(textOf).filter(Boolean).join(' ').toLowerCase()
  for (const [alias, value] of classAliases) {
    const needle = alias.toLowerCase()
    if (/^[a-z]/i.test(needle) ? new RegExp('(?:^|[^a-z0-9])' + needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?:$|[^a-z0-9])', 'i').test(source) : source.includes(needle)) return value
  }
  return 'generic'
}

function shapeOf(value, fallback) {
  const raw = textOf(value).toLowerCase()
  return shapeAliases.get(raw) || (raw ? raw : fallback)
}

function componentText(component) {
  return [component?.name, component?.ref, component?.type, component?.value,
    component?.footprint, component?.standard, component?.manufacturerPartNumber]
    .map(textOf).filter(Boolean).join(' ')
}

function componentKind(component) {
  const text = componentText(component).toLowerCase()
  const type = textOf(component?.type).toLowerCase()
  if (type === 'pushbutton' || type === 'button' || type === 'switch' || /按键|轻触|button|switch|sos/.test(text)) return 'button'
  if (type === 'testpoint' || /测试点|test.?point|tp\d/.test(text)) return 'testpoint'
  if (type === 'pinheader' || type === 'header' || /排针|排母|pin.?header|pinrow|header/.test(text)) return 'header'
  if (type === 'connector' || /连接器|端子|connector|jst|usb|pogo|触点/.test(text)) return 'connector'
  if (type === 'battery' || /电池|battery|lipo|li.?ion|纽扣电池|bat\d/.test(text)) return 'battery'
  if (/max3010|afe44|ppg|心率|血氧|光学/.test(text)) return 'optical-sensor'
  if (/pressure|血压|压阻|气压/.test(text)) return 'pressure-sensor'
  if (/antenna|天线|2\.4g|ble/.test(text)) return 'antenna'
  return 'other'
}

function usesText(input, pattern) {
  return pattern.test([input?.name, input?.title, input?.notes, input?.description]
    .map(textOf).filter(Boolean).join(' '))
}

export function normalizeProductIntent(input = {}) {
  const raw = objectOf(input.product || input.productContext)
  const explicitClass = classOf(raw.class || raw.formFactor || raw.type)
  const productClass = explicitClass || inferClass(input)
  const mechanical = objectOf(raw.mechanical)
  const envelope = objectOf(raw.envelope || mechanical.envelope)
  const charging = textOf(raw.charging || mechanical.charging || '').toLowerCase()
  const ringLike = wearableClasses.has(productClass)
  const boardShape = shapeOf(raw.boardShape || mechanical.boardShape, ringLike ? 'rectangular' : 'unspecified')
  const maxWidthMm = numberOf(envelope.maxWidthMm || envelope.widthMm || mechanical.maxWidthMm)
  const maxHeightMm = numberOf(envelope.maxHeightMm || envelope.heightMm || mechanical.maxHeightMm)
  const maxThicknessMm = numberOf(envelope.maxThicknessMm || envelope.thicknessMm || mechanical.maxThicknessMm)
  const openings = Array.isArray(raw.openings || mechanical.openings) ? [...(raw.openings || mechanical.openings)].map(textOf).filter(Boolean) : []
  const componentList = Array.isArray(input.components) ? input.components : []
  const hasOpticalSensor = componentList.some((component) => componentKind(component) === 'optical-sensor')
  const sensorWindow = textOf(raw.sensorWindow || mechanical.sensorWindow)
  return {
    schema: 'planb-pcb/product-intent@1',
    class: productClass,
    source: explicitClass ? 'explicit' : 'inferred',
    boardShape,
    charging,
    envelope: { maxWidthMm, maxHeightMm, maxThicknessMm },
    openings,
    architecture: textOf(raw.architecture || mechanical.architecture),
    allowButtons: boolOf(raw.allowButtons, !ringLike),
    allowHeaders: boolOf(raw.allowHeaders, !ringLike),
    allowTestpoints: boolOf(raw.allowTestpoints, !ringLike),
    allowThroughHole: boolOf(raw.allowThroughHole, !ringLike),
    requireBattery: boolOf(raw.requireBattery, ringLike),
    requireChargingInterface: boolOf(raw.requireChargingInterface, ringLike),
    requireSensorWindow: boolOf(raw.requireSensorWindow, ringLike && hasOpticalSensor),
    requireEnclosure: boolOf(raw.requireEnclosure, ringLike),
    humanUse: textOf(raw.humanUse || raw.userGroup),
    sensorWindow,
    batteryType: textOf(raw.batteryType || raw.battery),
    batteryCapacityMah: numberOf(raw.batteryCapacityMah),
    requirements: textOf(raw.requirements),
  }
}

function issue(code, title, detail, refs = []) {
  return { code, level: 'error', title, detail, refs: [...refs] }
}

export function productIntentPreflight(input = {}) {
  const intent = normalizeProductIntent(input)
  const audit = auditProductIntent(intent, input, null)
  return audit
}

function modelComponents(model, input) {
  const declared = Array.isArray(input?.components) ? input.components : []
  if (declared.length) return declared
  return (model?.pcb?.footprints || []).map((footprint) => ({
    ref: footprint.ref, name: footprint.ref, value: footprint.value, footprint: footprint.libId,
  }))
}

export function auditProductIntent(intent, input = {}, model = null) {
  const normalized = intent?.schema === 'planb-pcb/product-intent@1' ? intent : normalizeProductIntent(input)
  const issues = []
  const warnings = []
  const components = modelComponents(model, input)
  const kinds = components.map((component) => ({ component, kind: componentKind(component) }))
  const ringLike = wearableClasses.has(normalized.class)
  const board = model?.board || {}
  const bbox = board.bbox || {}
  const addForbidden = (kind, allowed, title, detail) => {
    if (allowed) return
    const refs = kinds.filter((item) => item.kind === kind).map((item) => textOf(item.component.ref || item.component.name)).filter(Boolean)
    if (refs.length) issues.push(issue('product-' + kind, title, detail + '（' + refs.join('、') + '）', refs))
  }

  if (!ringLike) return { intent: normalized, issues, warnings, accepted: true, components: kinds }

  if (!['annular', 'arc-segment', 'segmented', 'flex', 'custom'].includes(normalized.boardShape)) {
    issues.push(issue('product-board-shape', '产品形态与板框不匹配',
      '该产品属于' + normalized.class + '形态，但当前板框仍是矩形。请先给出环形、弧段、分段柔性板或自定义外形，不能把普通矩形开发板当作成品主板。'))
  } else {
    issues.push(issue('product-shape-unsupported', '当前生成器不支持该产品板框',
      '当前生成链路只能生成矩形刚性板，尚未实现弧形 Edge.Cuts、分段刚柔结合或环形柔性板。已阻止把非矩形形态伪装成可制造成品。'))
  }
  if (!normalized.envelope.maxWidthMm || !normalized.envelope.maxHeightMm) {
    issues.push(issue('product-envelope-missing', '缺少产品机械包络',
      '请提供外径、内径、环宽、板厚限制或可用弧段尺寸。没有机械包络时不能判断器件能否装入外壳。'))
  } else if (bbox.w > normalized.envelope.maxWidthMm + 0.01 || bbox.h > normalized.envelope.maxHeightMm + 0.01) {
    issues.push(issue('product-envelope-overflow', '板框超出产品包络',
      '当前板框 ' + Number(bbox.w || 0).toFixed(2) + ' × ' + Number(bbox.h || 0).toFixed(2) + ' mm，超过机械包络 ' +
      normalized.envelope.maxWidthMm + ' × ' + normalized.envelope.maxHeightMm + ' mm。'))
  }
  if (normalized.envelope.maxThicknessMm && Number(board.thicknessMm) > normalized.envelope.maxThicknessMm + 0.01) {
    issues.push(issue('product-thickness-overflow', '板厚超出产品包络',
      '当前板厚 ' + Number(board.thicknessMm || 0).toFixed(2) + ' mm，超过限制 ' + normalized.envelope.maxThicknessMm + ' mm。'))
  }
  addForbidden('button', normalized.allowButtons, '存在未授权外露按钮', '佩戴类产品默认不允许把开发板按键直接放进成品。请改为无按钮交互、隐藏触点或在产品意图中明确允许。')
  addForbidden('header', normalized.allowHeaders, '存在排针或排母', '排针属于调试/开发接口，不能默认出现在量产佩戴产品中。请改为测试焊盘、磁吸触点或外部编程治具。')
  addForbidden('testpoint', normalized.allowTestpoints, '存在裸露测试点', '测试点需要放到工装面或隐藏测试区域，不能默认位于皮肤接触或外壳内。')
  const chargingWords = /pogo|magnetic|contact|触点|磁吸|wireless|无线|coil|线圈/i
  const chargingConnectorRefs = kinds
    .filter((item) => item.kind === 'connector' && normalized.charging && chargingWords.test(normalized.charging) && chargingWords.test(componentText(item.component)))
    .map((item) => textOf(item.component.ref || item.component.name)).filter(Boolean)
  const forbiddenConnectors = kinds.filter((item) => item.kind === 'connector' && !chargingConnectorRefs.includes(textOf(item.component.ref || item.component.name)))
  if (!normalized.allowHeaders && forbiddenConnectors.length) {
    const refs = forbiddenConnectors.map((item) => textOf(item.component.ref || item.component.name)).filter(Boolean)
    issues.push(issue('product-connector', '存在未定义的外部连接器', '请明确连接器的插拔方向、外壳开口和返修空间。佩戴类产品默认只接受已声明的充电触点或无线充电结构。（' + refs.join('、') + '）', refs))
  }

  if (!normalized.allowThroughHole && model?.pcb?.items?.some((item) => item.t === 'pad' && Number(item.drill) > 0 && item.plated !== false)) {
    issues.push(issue('product-through-hole', '存在穿板焊盘', '佩戴类产品默认要求贴片化，穿板孔会增加厚度、顶出风险和外壳干涉。'))
  }
  const hasBattery = kinds.some((item) => item.kind === 'battery')
  if (normalized.requireBattery && !hasBattery) issues.push(issue('product-battery-missing', '缺少电池实体', '产品要求可穿戴供电，却没有声明电池封装或电池连接结构。仅有两针排针不能证明存在可装配电池。'))
  if (normalized.requireChargingInterface && !normalized.charging) {
    issues.push(issue('product-charging-missing', '缺少充电接口定义', '请明确磁吸触点、弹簧针、无线充电线圈或其他充电方式，并给出外壳开口与接触面。'))
  }
  if (normalized.requireSensorWindow && !normalized.openings.some((opening) => /光学|ppg|心率|血氧|sensor|window/i.test(opening)) && !normalized.sensorWindow) {
    issues.push(issue('product-sensor-window-missing', '缺少传感器窗口', '光学心率/血氧器件需要皮肤接触面、光学窗口和遮光结构，不能只在 PCB 上摆放芯片。'))
  }
  if (normalized.requireEnclosure && !normalized.openings.length) {
    issues.push(issue('product-enclosure-missing', '缺少外壳装配信息', '请给出外壳、密封、皮肤接触面、传感器窗口和电池仓等机械接口。'))
  }
  if (usesText(input, /血压|blood\s*pressure/i) && !kinds.some((item) => item.kind === 'pressure-sensor')) {
    issues.push(issue('product-medical-claim', '血压功能缺少直接测量器件', 'MAX30102 等光学器件可用于心率/血氧，不能直接证明血压测量。请将功能改为经验证的血压趋势估算，或补充经过验证的压力测量方案。'))
  }
  if (normalized.humanUse && /老人|老年|elder/i.test(normalized.humanUse)) {
    warnings.push({ code: 'elderly-use-review', level: 'warn', title: '老年人使用需要专项评审', detail: '需额外确认佩戴尺寸、充电可操作性、触觉/听觉提示、防误触、皮肤接触材料和医疗宣称。' })
  }
  return { intent: normalized, issues, warnings, accepted: issues.length === 0, components: kinds }
}

export function productIntentMarkdown(audit) {
  const lines = ['## 产品形态审查', '', '- 产品类别：' + audit.intent.class + '（' + audit.intent.source + '）', '- 板框形态：' + audit.intent.boardShape]
  const envelope = audit.intent.envelope
  if (envelope.maxWidthMm && envelope.maxHeightMm) lines.push('- 机械包络：' + envelope.maxWidthMm + ' × ' + envelope.maxHeightMm + ' mm')
  if (audit.intent.charging) lines.push('- 充电方式：' + audit.intent.charging)
  if (audit.intent.architecture) lines.push('- 结构架构：' + audit.intent.architecture)
  if (audit.intent.batteryType) lines.push('- 电池方案：' + audit.intent.batteryType + (audit.intent.batteryCapacityMah ? '，' + audit.intent.batteryCapacityMah + ' mAh' : ''))
  if (audit.intent.sensorWindow) lines.push('- 传感器窗口：' + audit.intent.sensorWindow)
  if (audit.intent.openings.length) lines.push('- 外壳接口：' + audit.intent.openings.join('、'))
  if (audit.issues.length) {
    lines.push('', '### 阻断项', '')
    for (const item of audit.issues) lines.push('- ' + item.title + '：' + item.detail)
  }
  if (audit.warnings.length) {
    lines.push('', '### 复核项', '')
    for (const item of audit.warnings) lines.push('- ' + item.title + '：' + item.detail)
  }
  if (!audit.issues.length) lines.push('', '形态约束已通过当前插件的预检，仍需确认外壳、器件和板厂实测。')
  return lines.join('\n') + '\n'
}
