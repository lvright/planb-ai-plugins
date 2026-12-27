/**
 * .mold 方案预览解码：把宿主交付的 scene/v1 JSON 收敛成界面可直接消费的结构。
 *
 * 预览只读 `document.content` 文本，不请求宿主 HTTP；JSON 解析失败或 schema 不符时抛出
 * MoldSceneError，由页面渲染中文错误状态。网格是量化后的 base64：positions 为
 * 小端 int16 三连（mm × scale），indices 为 uint16（宽网格用 uint32）。
 */

import { inflateSync } from 'three/addons/libs/fflate.module.js'

export const SCENE_SCHEMA = 'planb-mold/scene/v1'

/** 3D 零件类别中文名；契约固定这 8 类。 */
export const CATEGORY_LABELS = {
  plate: '模板',
  insert: '镶件',
  product: '产品',
  pin: '顶针',
  screw: '螺钉',
  cooling: '冷却',
  slider: '滑块',
  sprue: '浇口套',
  other: '其他',
}

/** 无网格颜色时的类别兜底色，与宿主 meshes.js 的配色一致。 */
const CATEGORY_COLORS = {
  plate: '#7f8c9b',
  insert: '#5a7d8c',
  product: '#d9a441',
  pin: '#b9c2cc',
  screw: '#9aa6b2',
  cooling: '#3f9ed8',
  slider: '#b06a3b',
  sprue: '#8d7cc0',
}

/** 零件角色中文名；比 category 更细，用于 3D 图例与零件列表。 */
export const ROLE_LABELS = {
  'bottom-clamp': '动模座板',
  'top-clamp': '定模座板',
  'cavity-plate': '定模板（A 板）',
  'core-plate': '动模板（B 板）',
  'support-plate': '支承板',
  spacer: '方铁',
  'ejector-retainer': '顶针固定板',
  'ejector-plate': '顶针推板',
  'cavity-insert': '型腔镶件',
  'core-insert': '型芯镶件',
  product: '产品',
  'guide-pin': '导柱',
  'guide-bushing': '导套',
  'return-pin': '回针',
  'ejector-pin': '顶针',
  spring: '复位弹簧',
  'support-pillar': '支撑柱',
  'dowel-pin': '圆柱销',
  'locating-ring': '定位圈',
  'sprue-bushing': '浇口套',
  'water-fitting': '水嘴',
  'water-plug': '水路堵头',
  screw: '螺钉',
  'eye-bolt': '吊环',
  slider: '滑块',
  lifter: '斜顶',
  baffle: '隔水片',
  'hot-nozzle': '热喷嘴',
  other: '其他',
}

/** 按角色配色：定模/动模、镶件/产品、导向/顶出/冷却/浇注各自可辨。 */
export const ROLE_COLORS = {
  'bottom-clamp': '#5b6f8c',
  'top-clamp': '#6f8fb8',
  'cavity-plate': '#3f6fa8',
  'core-plate': '#4e6a8a',
  'support-plate': '#64748b',
  spacer: '#7c8794',
  'ejector-retainer': '#8a93a3',
  'ejector-plate': '#9aa3b2',
  'cavity-insert': '#2f9e8f',
  'core-insert': '#2f7f9e',
  product: '#f59e0b',
  'guide-pin': '#c2cedb',
  'guide-bushing': '#a3b8cc',
  'return-pin': '#7c9bb5',
  'ejector-pin': '#6f9fc4',
  spring: '#8ab06a',
  'support-pillar': '#8b95a3',
  'dowel-pin': '#a8b6c2',
  'locating-ring': '#9a7fd1',
  'sprue-bushing': '#b98fd9',
  'water-fitting': '#2b9fd8',
  'water-plug': '#4fc3f7',
  screw: '#8f9aa6',
  'eye-bolt': '#a3a3a3',
  slider: '#c2703b',
  lifter: '#c9a03f',
  baffle: '#26a69a',
  'hot-nozzle': '#d45b5b',
  other: '#7f8c9b',
}

/**
 * 零件角色对应的展示名与颜色；老方案没有 role 时退回 category。
 */
export function roleLabel(role, category = '') {
  return ROLE_LABELS[role] || CATEGORY_LABELS[category] || CATEGORY_LABELS.other
}

/**
 * 零件角色对应的颜色；显式传入的 fallback 优先用于老方案。
 */
export function roleColor(role, category = '', fallback = '') {
  return ROLE_COLORS[role] || fallback || CATEGORY_COLORS[category] || CATEGORY_COLORS.other
}

/** 工艺阶段的展示顺序；未知阶段排在末尾，不丢工序。 */
export const STAGE_ORDER = ['设计', '备料', '加工', '热处理', '表面', '装配', '试模', '验收']

export const SEVERITY_ORDER = ['high', 'medium', 'low']

export const SEVERITY_LABELS = { high: '高', medium: '中', low: '低' }

/** 工艺可行性判定 → 徽标文案与色调；verdict 与宿主 process-fit.js 对齐。 */
export const PROCESS_FIT_META = {
  suitable: { label: '常规适合', short: '工艺可行', tone: 'ok' },
  conditional: { label: '有条件通过', short: '有条件可行', tone: 'warn' },
  'not-recommended': { label: '不建议开模', short: '不建议开模', tone: 'bad' },
}

/** detail 取值的中文名；缺失时按示意级展示，不夸大精细度。 */
export const DETAIL_LABELS = { machining: '加工级（L3-A）', schematic: '示意级' }

/** 工艺路线行里可能出现的分组字段；宿主写入 `group`，兼容 stage 缺失的旧数据。 */
const PROCESS_STAGE_FALLBACK = '加工'

/** 方案级错误：message 给用户，hint 给下一步动作。 */
export class MoldSceneError extends Error {
  constructor(message, hint = '', code = 'invalid') {
    super(message)
    this.name = 'MoldSceneError'
    this.hint = hint
    this.code = code
  }
}

function number(value, fallback = 0) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value
}

function array(value) {
  return Array.isArray(value) ? value : []
}

function object(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {}
}

function text(value, fallback = '') {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback
}

function textList(value) {
  return array(value)
    .map((item) => (typeof item === 'string' ? item.trim() : ''))
    .filter((item) => item !== '')
}

function round(value, digits = 2) {
  const factor = 10 ** digits
  return Math.round(number(value) * factor) / factor
}

/** 校验 `#rgb` / `#rrggbb`；不合法时返回空串，交给类别兜底色。 */
function color(value) {
  const source = text(value)
  return /^#[0-9a-fA-F]{3}$|^#[0-9a-fA-F]{6}$/.test(source) ? source.toLowerCase() : ''
}

function base64ToBytes(source) {
  const encoded = typeof source === 'string' ? source.trim() : ''
  if (!encoded) return new Uint8Array(0)
  if (typeof atob === 'function') {
    const binary = atob(encoded)
    const bytes = new Uint8Array(binary.length)
    for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index)
    return bytes
  }
  // 构建期与无头自检没有 atob，用 Node 的 Buffer 兜底。
  const buffer = globalThis.Buffer
  if (buffer) {
    const decoded = buffer.from(encoded, 'base64')
    return new Uint8Array(decoded.buffer, decoded.byteOffset, decoded.byteLength)
  }
  throw new MoldSceneError('当前环境无法解码网格数据', '请在浏览器或 Node 环境中打开方案文件。', 'decode')
}

/** base64 → 小端 int16 序列；奇数长度会截断一个字节。 */
export function decodeInt16(source) {
  const bytes = base64ToBytes(source)
  const count = Math.floor(bytes.byteLength / 2)
  const values = new Int16Array(count)
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  for (let index = 0; index < count; index += 1) values[index] = view.getInt16(index * 2, true)
  return values
}

/** base64 → 小端 uint16 序列。 */
export function decodeUint16(source) {
  const bytes = base64ToBytes(source)
  const count = Math.floor(bytes.byteLength / 2)
  const values = new Uint16Array(count)
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  for (let index = 0; index < count; index += 1) values[index] = view.getUint16(index * 2, true)
  return values
}

/** base64 → 小端 uint32 序列；宽网格（顶点数 ≥ 65536）使用。 */
export function decodeUint32(source) {
  const bytes = base64ToBytes(source)
  const count = Math.floor(bytes.byteLength / 4)
  const values = new Uint32Array(count)
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  for (let index = 0; index < count; index += 1) values[index] = view.getUint32(index * 4, true)
  return values
}

/**
 * 把零件的量化网格还原成毫米坐标：返回 { ok, positions, indices, reason }。
 * 顶点数不足或索引越界时不抛异常，交给调用方降级为空网格并在界面提示。
 */
export function decodePartGeometry(part) {
  const mesh = object(part && part.mesh)
  if (!mesh.positions) return { ok: false, reason: '网格缺少顶点数据' }
  const scale = number(mesh.scale, 0)
  if (!(scale > 0)) return { ok: false, reason: '网格缩放比例无效' }
  try {
    const raw = decodeInt16(mesh.positions)
    if (raw.length < 9 || raw.length % 3 !== 0) return { ok: false, reason: '顶点数量不合法' }
    const vertexCount = raw.length / 3
    const positions = new Float32Array(raw.length)
    for (let index = 0; index < raw.length; index += 1) positions[index] = raw[index] / scale
    const source = mesh.wide ? decodeUint32(mesh.indices) : decodeUint16(mesh.indices)
    if (source.length < 3) return { ok: false, reason: '三角面索引缺失' }
    const indices = new Uint32Array(source.length)
    let used = 0
    for (let index = 0; index + 2 < source.length; index += 3) {
      const a = source[index]
      const b = source[index + 1]
      const c = source[index + 2]
      if (a >= vertexCount || b >= vertexCount || c >= vertexCount) continue
      indices[used] = a
      indices[used + 1] = b
      indices[used + 2] = c
      used += 3
    }
    if (used === 0) return { ok: false, reason: '三角面索引全部越界' }
    return { ok: true, positions, indices: indices.subarray(0, used), vertexCount }
  } catch (error) {
    return { ok: false, reason: error instanceof Error ? error.message : String(error) }
  }
}

function normalizePart(rawPart, index) {
  const part = object(rawPart)
  const category = text(part.category, 'plate')
  const role = text(part.role)
  const geometry = decodePartGeometry(part)
  const explode = object(part.explode)
  return {
    id: text(part.id, 'part-' + (index + 1)),
    name: text(part.name, CATEGORY_LABELS[category] || '零件') + (text(part.id) ? '' : ' ' + (index + 1)),
    category,
    role,
    color: roleColor(role, category, color(part.color)),
    visible: part.visible !== false,
    opacity: clamp(number(part.opacity, 1), 0.05, 1),
    explode: { xMm: number(explode.xMm), yMm: number(explode.yMm), zMm: number(explode.zMm) },
    positions: geometry.ok ? geometry.positions : null,
    indices: geometry.ok ? geometry.indices : null,
    meshError: geometry.ok ? '' : geometry.reason,
  }
}

function optionalNumber(value) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

/** 干涉明细里的 A/B 可能是字符串，也可能是 { id, name } 对象。 */
function pairLabel(value) {
  if (typeof value === 'string') return value.trim()
  const item = object(value)
  return text(item.name, text(item.id, ''))
}

/** 把数字或字符串统一成可展示文本；tolerance 既可能是 `0.15` 也可能是 `0–0.15 mm`。 */
function scalarText(value) {
  if (typeof value === 'string') return value.trim()
  const parsed = optionalNumber(value)
  return parsed === null ? '' : String(parsed)
}

function normalizeFitItem(rawItem, index) {
  const item = object(rawItem)
  return {
    code: text(item.code, 'fit-' + (index + 1)),
    title: text(item.title, '工艺可行性注意'),
    detail: text(item.detail),
    severity: SEVERITY_ORDER.includes(text(item.severity)) ? text(item.severity) : 'medium',
    alternatives: textList(item.alternatives),
  }
}

/** 工艺可行性：只保留可验证判定与注意项；verdict 不合法时返回 null，界面不展示。 */
function normalizeProcessFit(rawFit) {
  const fit = object(rawFit)
  const verdict = text(fit.verdict)
  if (!PROCESS_FIT_META[verdict]) return null
  const material = object(fit.material)
  return {
    verdict,
    label: PROCESS_FIT_META[verdict].label,
    confidence: text(fit.confidence),
    summary: text(fit.summary),
    process: text(fit.process),
    supportedProcess: text(fit.supportedProcess),
    productTypeLabel: text(fit.productTypeLabel, text(fit.productType)),
    materialDisplay: text(material.display, text(material.input)),
    blockers: array(fit.blockers).map(normalizeFitItem).filter((item) => item.title !== ''),
    cautions: array(fit.cautions).map(normalizeFitItem).filter((item) => item.title !== ''),
    alternatives: textList(fit.alternatives),
    disclaimer: text(fit.disclaimer),
  }
}

/** 逐对干涉明细：缺失字段保留 null / 空串，界面显示破折号而不是编造数值。 */
function normalizeInterferencePair(rawPair, withOverlap) {
  const pair = object(rawPair)
  const normalized = {
    a: pairLabel(pair.a),
    b: pairLabel(pair.b),
    aName: text(pair.aName),
    bName: text(pair.bName),
    kind: text(pair.kind),
    kindLabel: text(pair.kindLabel, text(pair.kind)),
    reason: text(pair.reason),
    reasonText: text(pair.reasonText, text(pair.reason)),
    minDistMm: optionalNumber(pair.minDistMm),
  }
  if (withOverlap) {
    normalized.overlapMm3 = optionalNumber(pair.overlapMm3)
    normalized.tolerance = scalarText(pair.tolerance)
  }
  return normalized
}

/**
 * 干涉检查：宿主在 manufacturing.interference 内联 checkedPairs + 逐对明细。
 * 旧 .mold 只有扁平计数（interferencePairs / unexpectedInterference），此时返回 null，
 * 由界面转成「旧方案未包含 pair 明细」的降级说明，而不是造列表。
 */
function normalizeInterference(rawInterference) {
  const interference = object(rawInterference)
  if (Object.keys(interference).length === 0) return null
  const summary = object(interference.summary)
  const expectedContacts = array(interference.expectedContacts)
    .map((item) => normalizeInterferencePair(item, false))
    .filter((item) => item.a !== '' || item.b !== '')
  const rawUnexpected = array(interference.unexpected)
  const unexpected = rawUnexpected
    .map((item) => normalizeInterferencePair(item, true))
    .filter((item) => item.a !== '' || item.b !== '' || item.reason !== '')
  const checkedPairs = optionalNumber(interference.checkedPairs)
  const summaryChecked = optionalNumber(summary.checkedPairs)
  return {
    checkedPairs: checkedPairs !== null ? checkedPairs : (summaryChecked !== null ? summaryChecked : expectedContacts.length + unexpected.length),
    criterion: text(interference.criterion, text(summary.criterion)),
    expectedContacts,
    unexpected,
    skippedUnexpected: rawUnexpected.length - unexpected.length,
    status: text(summary.status, text(interference.status)),
    elapsedMs: optionalNumber(summary.elapsedMs) !== null ? optionalNumber(summary.elapsedMs) : optionalNumber(interference.elapsedMs),
    limitedDistancePairs: optionalNumber(summary.limitedDistancePairs) !== null ? optionalNumber(summary.limitedDistancePairs) : optionalNumber(interference.limitedDistancePairs),
    overlapProbedPairs: optionalNumber(summary.overlapProbedPairs) !== null ? optionalNumber(summary.overlapProbedPairs) : optionalNumber(interference.overlapProbedPairs),
    clearPairs: optionalNumber(summary.clearPairs) !== null ? optionalNumber(summary.clearPairs) : optionalNumber(interference.clearPairs),
  }
}

/** 装配/出图耗时：兼容 { assemblyMs, drawingsMs }、{ assembly: { totalMs }, drawings: { totalMs } } 与扁平 timings。 */
function normalizeTimings(rawTimings) {
  const timings = object(rawTimings)
  if (Object.keys(timings).length === 0) return null
  const assembly = object(timings.assembly)
  const drawings = object(timings.drawings)
  const pick = (...values) => {
    for (const value of values) {
      const parsed = optionalNumber(value)
      if (parsed !== null) return parsed
    }
    return null
  }
  const assemblyMs = pick(timings.assemblyMs, assembly.totalMs, timings.assemblyTotalMs)
  const drawingsMs = pick(timings.drawingsMs, drawings.totalMs, timings.drawingsTotalMs)
  const totalMs = pick(timings.totalMs, timings.total, assemblyMs !== null && drawingsMs !== null ? assemblyMs + drawingsMs : null)
  const assemblyItems = [
    { key: 'plan', label: '加工计划', ms: pick(assembly.planMs, timings.planMs) },
    { key: 'parts', label: '零件建模', ms: pick(assembly.partsMs, timings.partsMs) },
    { key: 'booleans', label: '布尔切除', ms: pick(assembly.booleansMs, timings.booleansMs) },
    { key: 'hlr', label: 'HLR 投影', ms: pick(assembly.hlrMs, timings.hlrMs) },
  ].filter((item) => item.ms !== null && item.ms > 0)
  const drawingItems = [
    { key: 'load', label: '加载模型', ms: pick(drawings.loadMs, timings.loadMs) },
    { key: 'build', label: '构建图纸', ms: pick(drawings.buildMs, timings.buildMs) },
    { key: 'write', label: '写出文件', ms: pick(drawings.writeMs, timings.writeMs) },
  ].filter((item) => item.ms !== null && item.ms > 0)
  if (assemblyMs === null && drawingsMs === null && totalMs === null && assemblyItems.length === 0 && drawingItems.length === 0) return null
  return { assemblyMs, drawingsMs, totalMs, assemblyItems, drawingItems }
}

/**
 * 制造摘要：扁平字段来自宿主 summarizeMachining（零件/孔/水路/浇口计数），
 * 明细来自 manufacturing.interference 与 manufacturing.timings；两者都缺时返回 null 走空状态。
 */
/** P0 结构校核：只保留 checks/summary/note，缺失返回 null。 */
function normalizeValidation(rawValidation) {
  const validation = object(rawValidation)
  const checks = array(validation.checks)
    .map((rawCheck) => {
      const check = object(rawCheck)
      return {
        id: text(check.id),
        label: text(check.label, text(check.id, '校核项')),
        status: text(check.status, 'warn'),
        detail: text(check.detail),
        value: optionalNumber(check.value),
        limit: scalarText(check.limit),
      }
    })
    .filter((check) => check.label !== '')
  if (checks.length === 0) return null
  const summary = object(validation.summary)
  return {
    checks,
    summary: {
      pass: number(summary.pass),
      warn: number(summary.warn),
      fail: number(summary.fail),
    },
    note: text(validation.note),
  }
}

/** P1 机构校核：checks/summary/note + mechanism 汇总，缺失返回 null。 */
function normalizeMechanismValidation(rawValidation) {
  const validation = object(rawValidation)
  const checks = array(validation.checks)
    .map((rawCheck) => {
      const check = object(rawCheck)
      return {
        id: text(check.id),
        label: text(check.label, text(check.id, '校核项')),
        status: text(check.status, 'warn'),
        detail: text(check.detail),
        value: optionalNumber(check.value),
        limit: scalarText(check.limit),
      }
    })
    .filter((check) => check.label !== '')
  if (checks.length === 0) return null
  const summary = object(validation.summary)
  const mechanism = object(validation.mechanism)
  return {
    checks,
    summary: {
      pass: number(summary.pass),
      warn: number(summary.warn),
      fail: number(summary.fail),
    },
    mechanism: {
      sliderCount: number(mechanism.sliderCount),
      lifterCount: number(mechanism.lifterCount),
      anglePinCount: number(mechanism.anglePinCount),
      sliderStrokeMm: array(mechanism.sliderStrokeMm).map((value) => number(value)).filter((value) => value > 0),
      lifterStrokeMm: array(mechanism.lifterStrokeMm).map((value) => number(value)).filter((value) => value > 0),
      hotRunner: mechanism.hotRunner === true,
      nozzleCount: number(mechanism.nozzleCount),
      valvePinCount: number(mechanism.valvePinCount),
      circuitCount: number(mechanism.circuitCount),
      baffleCount: number(mechanism.baffleCount),
      bubblerCount: number(mechanism.bubblerCount),
      junctionBlockCount: number(mechanism.junctionBlockCount),
      minSliderClearanceMm: optionalNumber(mechanism.minSliderClearanceMm),
      minNozzleCoaxialMm: optionalNumber(mechanism.minNozzleCoaxialMm),
      ejectorTravelMm: optionalNumber(mechanism.ejectorTravelMm),
      undercutCount: number(mechanism.undercutCount),
    },
    note: text(validation.note),
  }
}

/** CAE 摘要：scene.manufacturing.cae 由 mold_cae 写入；缺失返回 null，制造页不显示 CAE 卡。 */
function normalizeCae(rawCae) {
  const cae = object(rawCae)
  if (Object.keys(cae).length === 0) return null
  const material = object(cae.material)
  const process = object(cae.process)
  const temperature = object(cae.temperatureRangeC)
  const files = textList(cae.files)
  const status = text(cae.status)
  const calculixStatus = text(cae.calculixStatus, status)
  const openfoamStatus = text(cae.openfoamStatus)
  if (!status && !calculixStatus && !openfoamStatus && files.length === 0) return null
  return {
    schema: text(cae.schema, 'planb-mold/cae/v1'),
    status,
    calculixStatus,
    openfoamStatus,
    solverFound: cae.solverFound === true,
    solverPath: text(cae.solverPath),
    solverVersion: text(cae.solverVersion),
    runExecuted: cae.runExecuted === true,
    durationMs: number(cae.durationMs),
    maxDisplacementMm: optionalNumber(cae.maxDisplacementMm),
    maxVonMisesMPa: optionalNumber(cae.maxVonMisesMPa),
    nodeCount: number(cae.nodeCount),
    elementCount: number(cae.elementCount),
    elementType: text(cae.elementType),
    meshSizeMm: optionalNumber(cae.meshSizeMm),
    temperatureRangeC: { min: optionalNumber(temperature.min), max: optionalNumber(temperature.max) },
    openfoamSolverFound: cae.openfoamSolverFound === true,
    caseDir: text(cae.caseDir),
    materialId: text(cae.materialId, text(material.id, 'ABS')),
    material: {
      materialId: text(material.id, text(material.materialId, text(cae.materialId, 'ABS'))),
      youngMPa: optionalNumber(material.youngMPa),
      poisson: optionalNumber(material.poisson),
      alphaPerK: optionalNumber(material.alphaPerK),
      densityTPerMm3: optionalNumber(material.densityTPerMm3),
    },
    process: {
      meltTempC: optionalNumber(process.meltTempC),
      moldTempC: optionalNumber(process.moldTempC),
      gradientK: optionalNumber(process.gradientK),
      temperatureDropK: optionalNumber(process.temperatureDropK),
      injectionTimeS: optionalNumber(process.injectionTimeS),
      packingPressureMPa: optionalNumber(process.packingPressureMPa),
      coolingTimeS: optionalNumber(process.coolingTimeS),
      shotWeightG: optionalNumber(process.shotWeightG),
    },
    resultsSource: text(cae.resultsSource, 'none'),
    files: files.slice(0, 24),
    warnings: textList(cae.warnings).slice(0, 8),
    limits: textList(cae.limits).slice(0, 6),
  }
}

function normalizeAlignment(rawAlignment) {
  const alignment = object(rawAlignment)
  const checks = array(alignment.checks)
    .map((rawCheck) => {
      const check = object(rawCheck)
      return {
        id: text(check.id),
        label: text(check.label, text(check.id, '对齐项')),
        status: text(check.status, 'warn'),
        detail: text(check.detail),
      }
    })
    .filter((check) => check.label !== '')
  if (checks.length === 0) return null
  const summary = object(alignment.summary)
  return {
    ok: alignment.ok !== false && number(summary.warn) === 0 && number(summary.fail) === 0,
    summary: {
      pass: number(summary.pass),
      warn: number(summary.warn),
      fail: number(summary.fail),
    },
    checks,
    toleranceMm: optionalNumber(alignment.toleranceMm),
  }
}

function normalizeAnimation(rawAnimation) {
  const animation = object(rawAnimation)
  if (Object.keys(animation).length === 0) return null
  const mode = text(animation.mode, 'open-close')
  return {
    mode,
    durationMs: clamp(number(animation.durationMs, 5200), 1200, 20000),
    holdMs: clamp(number(animation.holdMs, 600), 0, 4000),
    label: text(animation.label, '开合模动画'),
    explodeMax: clamp(number(animation.explodeMax, 1), 0.2, 1),
  }
}

function normalizeManufacturing(rawManufacturing, sceneDetail) {
  const manufacturing = object(rawManufacturing)
  if (Object.keys(manufacturing).length === 0) return null
  const interference = normalizeInterference(manufacturing.interference)
  const validation = normalizeValidation(manufacturing.validation)
  const alignment = normalizeAlignment(manufacturing.alignment)
  const mechanismValidation = normalizeMechanismValidation(manufacturing.mechanismValidation)
  const cae = normalizeCae(manufacturing.cae)
  const timings = normalizeTimings(manufacturing.timings)
  const drawingsReport = object(manufacturing.drawings)
  const drawingsTotals = object(drawingsReport.totals)
  const partsCount = number(manufacturing.partsCount)
  const solidCount = number(manufacturing.solidCount)
  const holes = number(manufacturing.holes)
  const pockets = number(manufacturing.pockets)
  const counterbores = number(manufacturing.counterbores)
  const coolingBores = number(manufacturing.coolingBores)
  const gates = number(manufacturing.gates)
  const expectedContacts = interference
    ? interference.expectedContacts.length
    : number(manufacturing.expectedContacts)
  const unexpectedInterference = interference
    ? interference.unexpected.length
    : number(manufacturing.unexpectedInterference)
  const interferencePairs = interference && interference.checkedPairs > 0
    ? interference.checkedPairs
    : number(manufacturing.interferencePairs)
  const drawings = {
    sheets: number(drawingsTotals.sheets),
    dimensionEntities: number(drawingsTotals.dimensionEntities),
  }
  const hasData = partsCount > 0 || solidCount > 0 || holes > 0 || pockets > 0 || counterbores > 0
    || coolingBores > 0 || gates > 0 || interference !== null || validation !== null || alignment !== null
    || mechanismValidation !== null || cae !== null || timings !== null || drawings.sheets > 0
    || drawings.dimensionEntities > 0
  if (!hasData) return null
  return {
    detail: text(manufacturing.detail, sceneDetail),
    opening: manufacturing.opening || null,
    degraded: Boolean(manufacturing.degraded),
    partsCount,
    solidCount,
    holes,
    pockets,
    counterbores,
    coolingBores,
    gates,
    interferencePairs,
    expectedContacts,
    unexpectedInterference,
    summary: text(manufacturing.summary),
    interference,
    validation,
    alignment,
    mechanismValidation,
    cae,
    timings,
    detailCheck: Object.keys(object(manufacturing.detailCheck)).length > 0 ? object(manufacturing.detailCheck) : null,
    detailFeatureSummary: Object.keys(object(manufacturing.detailFeatureSummary)).length > 0 ? object(manufacturing.detailFeatureSummary) : null,
    drawings: drawings.sheets > 0 || drawings.dimensionEntities > 0 ? drawings : null,
  }
}

/** 报价估算区间；缺失或没有有效数值时返回 null，报价页保持旧展示。 */
function normalizeEstimateRange(rawRange) {
  const range = object(rawRange)
  if (Object.keys(range).length === 0) return null
  const lowCny = optionalNumber(range.lowCny) !== null ? optionalNumber(range.lowCny) : optionalNumber(range.low)
  const typicalCny = optionalNumber(range.typicalCny) !== null
    ? optionalNumber(range.typicalCny)
    : (optionalNumber(range.typical) !== null ? optionalNumber(range.typical) : optionalNumber(range.totalCny))
  const highCny = optionalNumber(range.highCny) !== null ? optionalNumber(range.highCny) : optionalNumber(range.high)
  if (lowCny === null && typicalCny === null && highCny === null) return null
  return {
    lowCny: lowCny === null ? null : round(lowCny),
    typicalCny: typicalCny === null ? null : round(typicalCny),
    highCny: highCny === null ? null : round(highCny),
    lowPct: optionalNumber(range.lowPct),
    highPct: optionalNumber(range.highPct),
    confidence: text(range.confidence),
    method: text(range.method),
    basis: textList(range.basis),
    factors: array(range.factors)
      .map((rawFactor) => {
        const factor = object(rawFactor)
        return {
          id: text(factor.id, 'factor'),
          name: text(factor.name, text(factor.id, '规则因子')),
          lowPct: optionalNumber(factor.lowPct),
          highPct: optionalNumber(factor.highPct),
          note: text(factor.note),
        }
      })
      .filter((factor) => factor.name !== ''),
  }
}

function normalizeCostDrivers(rawDrivers) {
  const drivers = array(rawDrivers)
    .map((rawDriver, index) => {
      const driver = object(rawDriver)
      return {
        id: text(driver.id, 'driver-' + (index + 1)),
        name: text(driver.name, text(driver.label, text(driver.id, '成本项'))),
        amountCny: round(number(driver.amountCny)),
        sharePct: number(driver.sharePct),
        note: text(driver.note),
      }
    })
    .filter((driver) => driver.name !== '')
  // sharePct 可能是 0–100 的百分数，也可能是 0–1 的比例；与成本分组同样归一。
  const shareSum = drivers.reduce((sum, driver) => sum + driver.sharePct, 0)
  const fractional = shareSum > 0 && shareSum <= 1.5 && drivers.every((driver) => driver.sharePct <= 1.0001)
  if (fractional) {
    for (const driver of drivers) driver.sharePct = round(driver.sharePct * 100, 1)
  }
  return drivers
}

/** 假设既可能是字符串，也可能是 { text/note/title }；统一成字符串列表。 */
function normalizeTextItems(value) {
  return array(value)
    .map((item) => {
      if (typeof item === 'string') return item.trim()
      const entry = object(item)
      return text(entry.text, text(entry.note, text(entry.title)))
    })
    .filter((item) => item !== '')
}

function normalizeCost(rawCost) {
  const cost = object(rawCost)
  const lines = array(cost.lines)
    .map((rawLine, index) => {
      const line = object(rawLine)
      const amount = Number.isFinite(Number(line.amountCny))
        ? round(number(line.amountCny))
        : round(number(line.qty) * number(line.unitPriceCny))
      return {
        no: number(line.no, index + 1),
        group: text(line.group, 'other'),
        item: text(line.item, '明细 ' + (index + 1)),
        spec: text(line.spec),
        qty: number(line.qty),
        unit: text(line.unit, '项'),
        unitPriceCny: round(number(line.unitPriceCny)),
        amountCny: amount,
        note: text(line.note),
      }
    })
  const totalCny = round(number(cost.totalCny, lines.reduce((sum, line) => sum + line.amountCny, 0)))
  let groups = array(cost.groups)
    .map((rawGroup) => {
      const group = object(rawGroup)
      return {
        id: text(group.id, 'other'),
        name: text(group.name, text(group.id, '其他')),
        amountCny: round(number(group.amountCny)),
        sharePct: number(group.sharePct),
      }
    })
    .filter((group) => group.amountCny !== 0 || group.sharePct !== 0)
  if (groups.length === 0 && lines.length > 0) {
    // 宿主没给分组时按明细的 group 字段聚合，仍能画占比条。
    const buckets = new Map()
    for (const line of lines) {
      const current = buckets.get(line.group) || { id: line.group, name: line.group, amountCny: 0, sharePct: 0 }
      current.amountCny = round(current.amountCny + line.amountCny)
      buckets.set(line.group, current)
    }
    groups = Array.from(buckets.values())
  }
  // sharePct 可能是 0–100 的百分数，也可能是 0–1 的比例；统一成百分数。
  const shareSum = groups.reduce((sum, group) => sum + group.sharePct, 0)
  const fractional = shareSum > 0 && shareSum <= 1.5 && groups.every((group) => group.sharePct <= 1.0001)
  for (const group of groups) {
    if (fractional) group.sharePct = round(group.sharePct * 100, 1)
    if (group.sharePct === 0 && totalCny > 0) group.sharePct = round((group.amountCny / totalCny) * 100, 1)
  }
  const sensitivity = array(cost.sensitivity)
    .map((rawItem) => {
      const item = object(rawItem)
      return {
        factor: text(item.factor, 'factor'),
        label: text(item.label, text(item.factor, '敏感性')),
        options: array(item.options).map((rawOption) => {
          const option = object(rawOption)
          return { label: text(option.label, '方案'), totalCny: round(number(option.totalCny)) }
        }),
      }
    })
    .filter((item) => item.options.length > 0)
  const terms = object(cost.terms)
  const rfq = object(cost.rfq)
  return {
    currency: text(cost.currency, 'CNY'),
    region: text(cost.region),
    regionName: text(cost.regionName),
    lines,
    groups,
    totalCny,
    perCavityCny: round(number(cost.perCavityCny, 0)),
    sensitivity,
    terms: {
      validDays: number(terms.validDays, 30),
      payment: text(terms.payment),
      deliveryDays: number(terms.deliveryDays),
      warranty: text(terms.warranty),
    },
    quoteNo: text(cost.quoteNo),
    notes: textList(cost.notes),
    // 规则估算区间与驱动项来自报价模块；字段缺失时保持旧报价展示。
    estimate: normalizeEstimateRange(cost.estimateRange),
    drivers: normalizeCostDrivers(cost.drivers),
    assumptions: normalizeTextItems(cost.assumptions),
    disclaimer: text(cost.disclaimer),
    hasRfq: Object.keys(rfq).length > 0,
  }
}

function normalizeSummary(rawSummary, scene) {
  const summary = object(rawSummary)
  return {
    productName: text(summary.productName, scene.name),
    material: text(summary.material, text(object(scene.product).material)),
    cavityCount: number(summary.cavityCount),
    moldBase: text(summary.moldBase),
    gateType: text(summary.gateType),
    leadTimeDays: number(summary.leadTimeDays),
    totalCny: round(number(summary.totalCny)),
    headline: text(summary.headline),
  }
}

function normalizeDrawings(rawDrawings) {
  let remaining = 24 * 1024 * 1024
  function restore(sheet) {
    if (!sheet.svgDeflate) return typeof sheet.svg === 'string' ? sheet.svg : ''
    const length = sheet.svgBytes
    if (!Number.isSafeInteger(length) || length < 1 || length > Math.min(remaining, 6 * 1024 * 1024)) {
      throw new MoldSceneError('内嵌图纸大小异常', '请打开单独导出的图纸。', 'drawing')
    }
    remaining -= length
    try {
      const bytes = inflateSync(base64ToBytes(sheet.svgDeflate), { out: new Uint8Array(length + 1) })
      if (bytes.length === length) return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
    } catch {
      // 破损文件不能绕过图纸安全过滤器或显示不完整的图形。
    }
    throw new MoldSceneError('内嵌图纸数据损坏', '请重新生成图纸。', 'drawing')
  }
  return array(rawDrawings)
    .map((rawSheet, index) => {
      const sheet = object(rawSheet)
      return {
        id: text(sheet.id, 'sheet-' + (index + 1)),
        title: text(sheet.title, '图纸 ' + (index + 1)),
        sheetSize: text(sheet.sheetSize),
        widthMm: number(sheet.widthMm),
        heightMm: number(sheet.heightMm),
        svg: restore(sheet),
      }
    })
    .filter((sheet) => sheet.id !== '')
}

function normalizeRisks(rawRisks) {
  return array(rawRisks)
    .map((rawRisk, index) => {
      const risk = object(rawRisk)
      const severity = text(risk.severity, 'medium')
      return {
        severity: SEVERITY_ORDER.includes(severity) ? severity : 'medium',
        code: text(risk.code, 'risk-' + (index + 1)),
        title: text(risk.title, '未命名风险'),
        detail: text(risk.detail),
        suggestion: text(risk.suggestion),
      }
    })
    .filter((risk) => risk.title !== '')
}

function normalizeProcess(rawRoute) {
  return array(rawRoute)
    .map((rawRow, index) => {
      const row = object(rawRow)
      return {
        seq: number(row.seq, index + 1),
        stage: text(row.stage, PROCESS_STAGE_FALLBACK),
        operation: text(row.operation, '工序 ' + (index + 1)),
        equipment: text(row.equipment),
        workshop: text(row.workshop),
        setupHours: number(row.setupHours),
        runHours: number(row.runHours),
        qty: number(row.qty, 1),
        rateCnyPerHour: number(row.rateCnyPerHour),
        amountCny: round(number(row.amountCny)),
        days: number(row.days),
        note: text(row.note),
      }
    })
    .sort((left, right) => left.seq - right.seq)
}

function normalizeBom(rawBom) {
  return array(rawBom)
    .map((rawRow) => {
      const row = object(rawRow)
      const qty = number(row.qty)
      const unitPriceCny = round(number(row.unitPriceCny))
      return {
        no: number(row.no),
        category: text(row.category, 'other'),
        name: text(row.name, '标准件'),
        spec: text(row.spec),
        standard: text(row.standard),
        material: text(row.material),
        qty,
        unit: text(row.unit, '件'),
        unitPriceCny,
        amountCny: round(number(row.amountCny), 2) || round(qty * unitPriceCny),
      }
    })
    .filter((row) => row.name !== '')
}

function normalizeDesign(rawDesign) {
  const design = object(rawDesign)
  const cavity = object(design.cavity)
  const moldBase = object(design.moldBase)
  const gating = object(design.gating)
  const cooling = object(design.cooling)
  const ejection = object(design.ejection)
  const machine = object(design.machine)
  // 宿主 assemble 的 design 把 oneLiner/keySpecs 放在 design.summary，契约 §8 放在 design.keySpecs；两处都读。
  const keySpecs = textList(design.keySpecs)
  const summarySpecs = textList(object(design.summary).keySpecs)
  return {
    design,
    parting: object(design.parting),
    summary: object(design.summary),
    inserts: array(design.inserts).map((rawInsert) => {
      const insert = object(rawInsert)
      return {
        id: text(insert.id),
        kind: text(insert.kind, 'cavity'),
        name: text(insert.name, '镶件'),
        materialName: text(insert.materialName, text(insert.materialId)),
        hardnessHRC: text(insert.hardnessHRC),
        priceCny: round(number(insert.priceCny)),
      }
    }),
    cavity: {
      count: number(cavity.count, 1),
      layout: text(cavity.layout, '1x1'),
      pitchXMm: number(cavity.pitchXMm),
      pitchYMm: number(cavity.pitchYMm),
      instances: array(cavity.instances).map((rawInstance) => {
        const instance = object(rawInstance)
        return {
          index: number(instance.index),
          label: text(instance.label),
          cxMm: number(instance.cxMm),
          cyMm: number(instance.cyMm),
          rotationDeg: number(instance.rotationDeg),
        }
      }),
    },
    moldBase: {
      seriesId: text(moldBase.seriesId),
      seriesName: text(moldBase.seriesName, '模架'),
      brand: text(moldBase.brand),
      code: text(moldBase.code),
      wMm: number(moldBase.wMm),
      lMm: number(moldBase.lMm),
      heightMm: number(moldBase.heightMm),
      material: text(moldBase.material),
      weightKg: number(moldBase.weightKg),
      priceCny: round(number(moldBase.priceCny)),
      plates: array(moldBase.plates).map((rawPlate) => {
        const plate = object(rawPlate)
        return {
          id: text(plate.id),
          name: text(plate.name, '模板'),
          thicknessMm: number(plate.thicknessMm),
          wMm: number(plate.wMm),
          lMm: number(plate.lMm),
          material: text(plate.material),
          role: text(plate.role),
        }
      }),
      plateStack: object(moldBase.plateStack),
      guide: object(moldBase.guide),
      machineMinT: number(moldBase.machineMinT),
      machineMaxT: number(moldBase.machineMaxT),
    },
    gating: {
      type: text(gating.type),
      gate: object(gating.gate),
      runner: object(gating.runner),
      sprue: object(gating.sprue),
      hotRunner: gating.hotRunner && typeof gating.hotRunner === 'object' ? gating.hotRunner : null,
    },
    cooling: {
      medium: text(cooling.medium),
      diameterMm: number(cooling.diameterMm),
      distanceToSurfaceMm: number(cooling.distanceToSurfaceMm),
      pitchMm: number(cooling.pitchMm),
      circuits: array(cooling.circuits),
      totalLengthMm: number(cooling.totalLengthMm),
      fittings: array(cooling.fittings),
    },
    ejection: {
      type: text(ejection.type),
      pins: array(ejection.pins),
      pinSummary: object(ejection.pinSummary),
      springs: array(ejection.springs),
      koHole: object(ejection.koHole),
    },
    sliders: array(design.sliders).map((rawSlider) => {
      const slider = object(rawSlider)
      return {
        id: text(slider.id),
        kind: text(slider.kind, 'slider'),
        direction: text(slider.direction),
        strokeMm: number(slider.strokeMm),
        materialId: text(slider.materialId),
        priceCny: round(number(slider.priceCny)),
        note: text(slider.note),
      }
    }),
    machine: {
      tonnageT: number(machine.tonnageT),
      modelHint: text(machine.modelHint),
      shotWeightG: number(machine.shotWeightG),
      clampForceT: number(machine.clampForceT),
      projectedAreaCm2: number(machine.projectedAreaCm2),
      safetyFactor: number(machine.safetyFactor),
    },
    keySpecs: keySpecs.length > 0 ? keySpecs : summarySpecs,
  }
}

function normalizeProduct(rawProduct) {
  const product = object(rawProduct)
  const bbox = array(product.bboxMm).map((value) => number(value))
  while (bbox.length < 3) bbox.push(0)
  return {
    bboxMm: bbox.slice(0, 3),
    volumeCm3: number(product.volumeCm3),
    weightG: number(product.weightG),
    projectedAreaCm2: number(product.projectedAreaCm2),
    wallThicknessMm: number(product.wallThicknessMm),
    draftMinDeg: number(product.draftMinDeg),
    material: text(product.material),
  }
}

/**
 * 解析 .mold 文本（或已解析对象）→ 预览场景。
 * 失败抛 MoldSceneError：code 为 empty / not-json / not-object / schema。
 */
export function decodeScene(input) {
  if (input === null || input === undefined) {
    throw new MoldSceneError('方案文件内容为空', '请确认模具方案文件已生成并重新打开。', 'empty')
  }
  let data = input
  if (typeof input === 'string') {
    const source = input.trim()
    if (!source) throw new MoldSceneError('方案文件内容为空', '请重新生成模具方案后再打开。', 'empty')
    try {
      data = JSON.parse(source)
    } catch (error) {
      throw new MoldSceneError(
        '方案文件内容无法识别',
        '文件可能在传输或保存时被截断；请重新生成模具方案后再打开。',
        'not-json',
      )
    }
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new MoldSceneError('方案文件结构不正确', '请重新生成模具方案后再打开。', 'not-object')
  }
  if (data.schema !== SCENE_SCHEMA) {
    throw new MoldSceneError(
      '方案文件版本不兼容',
      '当前文件不是可用的注塑模具方案（文件版本不匹配）；请重新生成模具方案后再打开。',
      'schema',
    )
  }
  const rawDetail = text(data.detail)
  const detail = rawDetail === 'machining' || rawDetail === 'schematic'
    ? rawDetail
    : (text(object(data.manufacturing).detail) === 'machining' ? 'machining' : 'schematic')
  const scene = {
    schema: SCENE_SCHEMA,
    version: text(data.version, '1.0.0'),
    id: text(data.id),
    detail,
    detailLabel: DETAIL_LABELS[detail] || DETAIL_LABELS.schematic,
    name: text(data.name, text(object(data.summary).productName, '模具方案')),
    generatedAt: text(data.generatedAt),
    schemaVersion: text(data.schemaVersion),
    title: text(data.title),
    product: normalizeProduct(data.product),
    design: normalizeDesign(data.design),
    animation: normalizeAnimation(data.animation),
    parts: array(data.parts).map(normalizePart),
    drawings: normalizeDrawings(data.drawings),
    bom: normalizeBom(data.bom),
    process: normalizeProcess(data.process),
    cost: normalizeCost(data.cost),
    manufacturing: normalizeManufacturing(data.manufacturing, detail),
    processFit: normalizeProcessFit(data.processFit),
    risks: normalizeRisks(data.risks),
    assumptions: textList(data.assumptions),
    boundaries: textList(data.boundaries),
    warnings: textList(data.warnings),
    artifacts: array(data.artifacts)
      .map((rawArtifact, index) => {
        const artifact = object(rawArtifact)
        return {
          id: text(artifact.id, 'artifact-' + (index + 1)),
          label: text(artifact.label, '交付文件'),
          path: text(artifact.path),
          format: text(artifact.format),
        }
      })
      .filter((artifact) => artifact.path !== ''),
  }
  scene.summary = normalizeSummary(data.summary, scene)
  scene.stats = sceneStats(scene)
  return scene
}

/** 概览卡与页签角标使用的派生统计。 */
export function sceneStats(scene) {
  const high = scene.risks.filter((risk) => risk.severity === 'high').length
  const medium = scene.risks.filter((risk) => risk.severity === 'medium').length
  const low = scene.risks.filter((risk) => risk.severity === 'low').length
  const renderableParts = scene.parts.filter((part) => part.positions && part.indices)
  const bounds = boundsFromParts(renderableParts)
  return {
    riskCount: scene.risks.length,
    riskHigh: high,
    riskMedium: medium,
    riskLow: low,
    renderableParts: renderableParts.length,
    meshErrors: scene.parts.length - renderableParts.length,
    bomCount: scene.bom.length,
    processCount: scene.process.length,
    drawingCount: scene.drawings.length,
    totalHours: round(scene.process.reduce((sum, row) => sum + row.setupHours + row.runHours, 0), 1),
    detail: scene.detail,
    manufacturingAvailable: Boolean(scene.manufacturing),
    manufacturingParts: scene.manufacturing ? scene.manufacturing.partsCount : 0,
    manufacturingPairs: scene.manufacturing ? scene.manufacturing.interferencePairs : 0,
    manufacturingUnexpected: scene.manufacturing
      ? (scene.manufacturing.interference
        ? scene.manufacturing.interference.unexpected.length
        : scene.manufacturing.unexpectedInterference)
      : 0,
    processFitVerdict: scene.processFit ? scene.processFit.verdict : '',
    bounds,
  }
}

/** 从零件毫米坐标算包围盒；没有可渲染零件时返回 null。 */
export function boundsFromParts(parts) {
  let minX = Infinity
  let minY = Infinity
  let minZ = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  let maxZ = -Infinity
  let found = false
  for (const part of parts) {
    const positions = part && part.positions
    if (!positions || positions.length < 3) continue
    for (let index = 0; index + 2 < positions.length; index += 3) {
      found = true
      const x = positions[index]
      const y = positions[index + 1]
      const z = positions[index + 2]
      if (x < minX) minX = x
      if (y < minY) minY = y
      if (z < minZ) minZ = z
      if (x > maxX) maxX = x
      if (y > maxY) maxY = y
      if (z > maxZ) maxZ = z
    }
  }
  if (!found) return null
  const size = { x: maxX - minX, y: maxY - minY, z: maxZ - minZ }
  return {
    min: { x: minX, y: minY, z: minZ },
    max: { x: maxX, y: maxY, z: maxZ },
    center: { x: (minX + maxX) / 2, y: (minY + maxY) / 2, z: (minZ + maxZ) / 2 },
    size,
    radius: Math.max(1, Math.hypot(size.x, size.y, size.z) / 2),
  }
}

/** 工艺按阶段分组，保持 STAGE_ORDER 顺序；未知阶段按出现顺序排在末尾。 */
export function groupProcessByStage(route) {
  const buckets = new Map()
  for (const row of array(route)) {
    const stage = text(row.stage, PROCESS_STAGE_FALLBACK)
    const bucket = buckets.get(stage) || { stage, rows: [], hours: 0, amountCny: 0 }
    bucket.rows.push(row)
    bucket.hours += number(row.setupHours) + number(row.runHours)
    bucket.amountCny += number(row.amountCny)
    buckets.set(stage, bucket)
  }
  const ordered = []
  for (const stage of STAGE_ORDER) {
    const bucket = buckets.get(stage)
    if (bucket) {
      ordered.push(bucket)
      buckets.delete(stage)
    }
  }
  for (const bucket of buckets.values()) ordered.push(bucket)
  return ordered
}

/** BOM 类别过滤项：按类别聚合数量与金额；类别可能是 id，也可能是中文名。 */
export function groupBomByCategory(rows) {
  const buckets = new Map()
  for (const row of array(rows)) {
    const category = text(row.category, 'other')
    const bucket = buckets.get(category) || { id: category, rows: [], amountCny: 0, qty: 0 }
    bucket.rows.push(row)
    bucket.amountCny += number(row.amountCny)
    bucket.qty += number(row.qty)
    buckets.set(category, bucket)
  }
  return Array.from(buckets.values())
}

/** 3D 零件列表展示顺序：模板 → 镶件 → 产品 → 滑块 → 冷却 → 顶针/螺钉 → 浇口套。 */
export const PART_ORDER = ['plate', 'insert', 'product', 'slider', 'cooling', 'pin', 'screw', 'sprue', 'other']

export function sortParts(parts) {
  return [...array(parts)].sort((left, right) => {
    const leftIndex = PART_ORDER.indexOf(left.category)
    const rightIndex = PART_ORDER.indexOf(right.category)
    const leftRank = leftIndex === -1 ? PART_ORDER.length : leftIndex
    const rightRank = rightIndex === -1 ? PART_ORDER.length : rightIndex
    return leftRank - rightRank
  })
}

export function categoryLabel(category) {
  return CATEGORY_LABELS[category] || text(category, '零件')
}

export function severityLabel(severity) {
  return SEVERITY_LABELS[severity] || '中'
}

export function gateTypeLabel(type) {
  const labels = { side: '侧浇口', 'pin-point': '点浇口', 'hot-runner': '热流道' }
  return labels[type] || text(type, '—')
}

export function ejectionTypeLabel(type) {
  const labels = { 'ejector-pins': '顶针顶出', stripper: '推板顶出', sleeve: '推管顶出' }
  return labels[type] || text(type, '—')
}

export function sliderKindLabel(kind) {
  return kind === 'lifter' ? '斜顶' : '滑块'
}

/** 金额 / 尺寸 / 时间统一格式化；非数字统一显示破折号，避免界面出现 NaN。 */
export function formatNumber(value, digits = 0) {
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) return '—'
  return parsed.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })
}

export function formatMm(value, digits = 1) {
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) return '—'
  return formatNumber(parsed, digits) + ' mm'
}

export function formatCny(value, digits = 2) {
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) return '—'
  return '¥ ' + formatNumber(parsed, digits)
}

export function formatPercent(value, digits = 1) {
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) return '—'
  return formatNumber(parsed, digits) + '%'
}

export function formatDays(value) {
  const parsed = Number(value)
  if (!Number.isFinite(parsed) || parsed <= 0) return '—'
  return formatNumber(parsed, 0) + ' 天'
}

export function formatHours(value) {
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) return '—'
  return formatNumber(parsed, 1) + ' h'
}

export function formatWeightKg(value) {
  const parsed = Number(value)
  if (!Number.isFinite(parsed) || parsed <= 0) return '—'
  return formatNumber(parsed, 1) + ' kg'
}

/** 毫秒耗时：<1 s 用 ms，<60 s 用 s，再长用 min；界面不显示裸毫秒长串。 */
export function formatDurationMs(value) {
  const parsed = Number(value)
  if (!Number.isFinite(parsed) || parsed < 0) return '—'
  if (parsed < 1000) return formatNumber(parsed, 0) + ' ms'
  if (parsed < 60000) return formatNumber(parsed / 1000, 1) + ' s'
  return formatNumber(parsed / 60000, 1) + ' min'
}

/** 重叠体积：小于 1 mm³ 时保留 3 位小数，避免干涉判据显示成 0。 */
export function formatVolumeMm3(value) {
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) return '—'
  return formatNumber(parsed, parsed !== 0 && Math.abs(parsed) < 1 ? 3 : 2) + ' mm³'
}

export const CONFIDENCE_LABELS = { high: '高', medium: '中', low: '低' }

/** 置信度既可能是 high/medium/low，也可能是 0–1 或 0–100 的数字。 */
export function confidenceLabel(value) {
  const source = text(value).toLowerCase()
  if (CONFIDENCE_LABELS[source]) return CONFIDENCE_LABELS[source]
  const parsed = Number(value)
  if (Number.isFinite(parsed)) return formatPercent(parsed <= 1 ? parsed * 100 : parsed, 0)
  return ''
}

/** 生成时间显示到分钟；解析失败原样返回，不伪造时间。 */
export function formatDate(value) {
  const source = text(value)
  if (!source) return '—'
  const parsed = new Date(source)
  if (Number.isNaN(parsed.getTime())) return source
  const pad = (item) => String(item).padStart(2, '0')
  return parsed.getFullYear() + '-' + pad(parsed.getMonth() + 1) + '-' + pad(parsed.getDate()) + ' ' + pad(parsed.getHours()) + ':' + pad(parsed.getMinutes())
}

/** 交付文件路径只展示末两级，完整路径放 title 属性。 */
export function shortPath(value, fallback = '—') {
  const source = typeof value === 'string' ? value.replace(/\\/g, '/') : ''
  if (!source) return fallback
  const parts = source.split('/').filter(Boolean)
  return parts.slice(-2).join('/') || source
}
