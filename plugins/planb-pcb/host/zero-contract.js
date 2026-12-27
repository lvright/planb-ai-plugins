import { isolatedPads } from './schematic-nets.js'

// 从 0 生成的合同模型：需求/接口/预期网络先写清楚，再让生成器执行，最后逐网核对。
export const ZERO_CONTRACT_SCHEMA = 'planb-pcb/zero-contract@1'
export const ZERO_SOURCE_POLICY = 'from-scratch-public-specs-only'

const COMPONENT_TYPES = new Set(['resistor', 'capacitor', 'inductor', 'led', 'diode', 'fuse', 'pinheader', 'pushbutton', 'switch', 'battery', 'crystal', 'resonator', 'potentiometer', 'transistor', 'mosfet', 'opamp', 'testpoint', 'chip', 'connector'])

function text(value) {
  return typeof value === 'string' ? value.trim() : ''
}

export function validateZeroContract(contract) {
  const errors = []
  const warnings = []
  if (!contract || typeof contract !== 'object' || Array.isArray(contract)) return { ok: false, errors: ['合同必须是 JSON 对象'], warnings }
  if (contract.schema !== ZERO_CONTRACT_SCHEMA) errors.push('schema 必须是 ' + ZERO_CONTRACT_SCHEMA)
  if (contract.sourcePolicy !== ZERO_SOURCE_POLICY) errors.push('sourcePolicy 必须是 ' + ZERO_SOURCE_POLICY + '（从 0 生成，不读取原版工程数据）')
  if (!text(contract.name)) errors.push('缺少 name')
  if (!text(contract.stage)) errors.push('缺少 stage')
  if (!text(contract.goal)) errors.push('缺少 goal')

  const board = contract.board || {}
  if (!(Number(board.width) > 0) || !(Number(board.height) > 0)) errors.push('board.width / board.height 必须为正数')
  if (!Number.isInteger(Number(board.layers)) || Number(board.layers) < 2 || Number(board.layers) > 32) errors.push('board.layers 必须是 2–32 的整数')

  const components = Array.isArray(contract.components) ? contract.components : []
  if (!components.length) errors.push('components 不能为空')
  const names = new Set()
  for (const component of components) {
    const name = text(component && component.name)
    if (!name) { errors.push('component 缺少 name'); continue }
    if (names.has(name)) errors.push('器件位号重复：' + name)
    names.add(name)
    if (!COMPONENT_TYPES.has(String(component.type || '').toLowerCase())) errors.push(name + ' 的 type 不受支持：' + component.type)
  }

  const connections = Array.isArray(contract.connections) ? contract.connections : []
  if (!connections.length) errors.push('connections 不能为空')
  for (const connection of connections) {
    if (!connection || !text(connection.from) || !text(connection.to)) errors.push('connection 需要 from / to')
    else {
      for (const endpoint of [connection.from, connection.to]) {
        const ref = text(endpoint).split('.')[0]
        if (!names.has(ref)) errors.push('connection 引用了不存在的器件：' + endpoint)
      }
    }
  }

  const expectedNets = contract.expectedNets
  if (!expectedNets || typeof expectedNets !== 'object' || Array.isArray(expectedNets)) errors.push('缺少 expectedNets（预期网络分组，用于逐网核对）')
  else {
    const seen = new Map()
    for (const [net, pads] of Object.entries(expectedNets)) {
      if (!Array.isArray(pads) || pads.length < 2) { errors.push('expectedNets.' + net + ' 至少需要 2 个焊盘'); continue }
      for (const pad of pads) {
        const key = text(pad)
        if (!/^[^.]+\.\d+$/.test(key)) { errors.push('expectedNets.' + net + ' 的焊盘格式应为 REF.PIN：' + key); continue }
        if (seen.has(key)) errors.push('焊盘 ' + key + ' 同时属于 ' + seen.get(key) + ' 与 ' + net)
        seen.set(key, net)
      }
    }
    if (Object.keys(expectedNets).length < 2) errors.push('expectedNets 至少需要 2 个网络')
  }

  if (contract.sources && !Array.isArray(contract.sources)) errors.push('sources 必须是数组')
  if (!Array.isArray(contract.sources) || !contract.sources.length) warnings.push('没有 sources（公开 datasheet / 标准）清单')
  return { ok: errors.length === 0, errors, warnings }
}

export function contractToCircuitSpec(contract, nameOverride) {
  return {
    name: text(nameOverride) || text(contract.name),
    board: { width: Number(contract.board.width), height: Number(contract.board.height), layers: Number(contract.board.layers) },
    components: (contract.components || []).map((component) => ({ ...component })),
    connections: (contract.connections || []).map((connection) => ({ ...connection })),
    notes: contract.notes || contract.goal,
    ...(typeof contract.compactLayout === 'boolean' ? { compactLayout: contract.compactLayout } : {}),
    ...(contract.router ? { router: contract.router } : {}),
  }
}

function padKey(pad) {
  return String(pad.ref || '') + '.' + String(pad.pin === undefined || pad.pin === null ? '' : pad.pin)
}

export function verifyContractResult(model, contract) {
  const errors = []
  const netChecks = []
  const expected = contract.expectedNets || {}
  const pads = (model.pcb && model.pcb.items || []).filter((item) => item && item.t === 'pad' && item.ref && item.pin !== undefined && item.pin !== null && String(item.pin) !== '')
  const actualByKey = new Map(pads.map((pad) => [padKey(pad), String(pad.net || '').trim()]))
  const byNet = new Map()
  for (const pad of pads) {
    const net = String(pad.net || '').trim()
    if (!net) continue
    const list = byNet.get(net) || []
    list.push(padKey(pad))
    byNet.set(net, list)
  }
  const expectedKeys = new Set()
  for (const [netName, list] of Object.entries(expected)) {
    const keys = list.map(String)
    for (const key of keys) expectedKeys.add(key)
    const missing = keys.filter((key) => !actualByKey.has(key))
    const actualNets = [...new Set(keys.map((key) => actualByKey.get(key)).filter(Boolean))]
    let actualSet = []
    if (actualNets.length === 1) actualSet = (byNet.get(actualNets[0]) || []).slice().sort()
    const expectedSet = keys.slice().sort()
    const equal = missing.length === 0 && actualNets.length === 1 && JSON.stringify(actualSet) === JSON.stringify(expectedSet)
    netChecks.push({ expectedNet: netName, expectedPads: expectedSet, actualNet: actualNets.length === 1 ? actualNets[0] : actualNets.join(' | '), actualPads: actualSet, ok: equal })
    if (!equal) {
      if (missing.length) errors.push(netName + ' 缺少焊盘：' + missing.join('、'))
      if (actualNets.length !== 1) errors.push(netName + ' 的焊盘没有落在同一网络（实际：' + (actualNets.join('、') || '无') + '）')
      else if (actualSet.length !== expectedSet.length) errors.push(netName + ' 实际网络多出/缺少焊盘：' + actualSet.filter((key) => !expectedSet.includes(key)).join('、'))
    }
  }
  const { confirmed } = isolatedPads(model)
  const declared = new Set()
  for (const part of contract.components || []) {
    for (const [pin, reason] of Object.entries(part.noConnect || {})) {
      if (text(reason)) declared.add(part.name + '.' + pin)
    }
  }
  for (const pad of pads) {
    const key = padKey(pad)
    const net = String(pad.net || '').trim()
    if (declared.has(key) && confirmed.get(net) === key) continue
    if (net && !expectedKeys.has(key)) errors.push('合同外焊盘被接入网络：' + key + ' → ' + net)
  }
  const actualComponents = (model.pcb && model.pcb.footprints || []).map((fp) => String(fp.ref || ''))
  const expectedComponents = (contract.components || []).map((component) => String(component.name || ''))
  const missingComponents = expectedComponents.filter((ref) => !actualComponents.includes(ref))
  const extraComponents = actualComponents.filter((ref) => !expectedComponents.includes(ref))
  if (missingComponents.length) errors.push('缺少合同器件：' + missingComponents.join('、'))
  if (extraComponents.length) errors.push('合同外多出器件：' + extraComponents.join('、'))

  const bbox = model.board && model.board.bbox
  const boardCheck = bbox ? {
    width: Number(bbox.w), height: Number(bbox.h), expectedWidth: Number(contract.board.width), expectedHeight: Number(contract.board.height),
    ok: Math.abs(Number(bbox.w) - Number(contract.board.width)) <= 0.25 && Math.abs(Number(bbox.h) - Number(contract.board.height)) <= 0.25,
  } : { ok: false }
  if (!boardCheck.ok) errors.push('板框与合同不一致：' + (bbox ? bbox.w + '×' + bbox.h : '无板框') + '，期望 ' + contract.board.width + '×' + contract.board.height)

  const acceptance = contract.acceptance || {}
  const maxErrors = Number.isFinite(Number(acceptance.maxErrors)) ? Number(acceptance.maxErrors) : 0
  const maxUnconnected = Number.isFinite(Number(acceptance.maxUnconnected)) ? Number(acceptance.maxUnconnected) : 0
  const maxParity = Number.isFinite(Number(acceptance.maxParity)) ? Number(acceptance.maxParity) : 0
  const maxWarnings = Number.isFinite(Number(acceptance.maxWarnings)) ? Number(acceptance.maxWarnings) : 20
  const summary = model.checks && model.checks.summary ? model.checks.summary : { error: 0, warn: 0, info: 0 }
  const unconnected = (model.checks && model.checks.airwires ? model.checks.airwires.length : 0) || 0
  const drc = model.checks && model.checks.drc ? model.checks.drc : null
  const parity = drc && Number.isFinite(Number(drc.parity)) ? Number(drc.parity) : 0
  if (summary.error > maxErrors) errors.push('检查错误 ' + summary.error + ' > ' + maxErrors)
  if (unconnected > maxUnconnected) errors.push('飞线 ' + unconnected + ' > ' + maxUnconnected)
  if (parity > maxParity) errors.push('图板一致性差异 ' + parity + ' > ' + maxParity)
  if (summary.warn > maxWarnings) errors.push('警告 ' + summary.warn + ' > ' + maxWarnings)

  return {
    ok: errors.length === 0,
    errors,
    netChecks,
    boardCheck,
    actualComponents,
    expectedComponents,
    summary,
    unconnected,
    parity,
    drcViolations: drc ? Number(drc.violations || 0) : null,
    drcByType: drc ? drc.byType || {} : null,
  }
}
