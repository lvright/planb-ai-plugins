import fs from 'node:fs'
import path from 'node:path'
import { createHash, randomUUID } from 'node:crypto'
import { loadProjectModel, resolveProjectTarget, aggregateChecks } from './model.js'
import { atom, children, parseSexpr } from './sexpr.js'
import { MIL_MM } from './eprj3/records.js'
import { validateProject } from './eprj3/write.js'
import vendor from './eprj3/vendor/scripts/lib/eprj3.js'
import { inspectPairs, planPair } from './pair-routing.js'
import { schematicSources } from './fab-kicad.js'

const MAX_FILE = 32 * 1024 * 1024
const round = (value) => Math.round(value * 10000) / 10000
const same = (a, b) => a.x === b.x && a.y === b.y

function coordinate(p) {
  if (!p || ![p.x, p.y].every((n) => Number.isFinite(n) && Math.abs(n) <= 100000)) {
    throw new Error('走线坐标必须是有效的毫米数值。')
  }
  return { x: round(p.x), y: round(p.y) }
}

function covers(item, layer, layers) {
  if (item.plated === false) return false
  if (!item.through && item.t !== 'via') return item.layer === layer
  if (!item.layers?.length) return true
  const a = layers.indexOf(item.layers[0])
  const b = layers.indexOf(item.layers.at(-1))
  const l = layers.indexOf(layer)
  return a >= 0 && b >= 0 && l >= Math.min(a, b) && l <= Math.max(a, b)
}

function segmentKey(line) {
  const keys = [line.x1 + ',' + line.y1, line.x2 + ',' + line.y2].sort()
  return [line.layer, ...keys].join('/')
}

function routeCopper(routes, model) {
  if (!Array.isArray(routes) || !routes.length || routes.length > 64) throw new Error('一次可保存 1 至 64 条走线。')
  const layers = model.board.layers.filter((l) => l.kind === 'copper').map((l) => l.name)
  const anchors = model.pcb.items.filter((item) => item.net && (item.t === 'pad' || item.t === 'via'))
  const occupied = new Set(model.pcb.items.filter((item) => item.t === 'line').map(segmentKey))
  const segments = [], vias = []
  const { minTraceWidthMm: minimum, minDrillMm, minAnnularRingMm } = model.checks.rules
  function requireAnchor(point, net, layer) {
    if (!anchors.some((item) => same(item, point) && item.net === net && covers(item, layer, layers))) {
      throw new Error('走线端点必须落在 ' + layer + ' 同网络的焊盘或过孔中心。')
    }
  }
  for (const route of routes) {
    const { net, points, width } = route || {}
    let layer = route?.layer
    if (!layers.includes(layer) || typeof net !== 'string' || !net.trim()) throw new Error('请选择有效的铜层和网络。')
    if (!Number.isFinite(width) || width < minimum || round(width) < minimum || width > 5) throw new Error('线宽须为 ' + minimum + ' 至 5 mm。')
    if (!Array.isArray(points) || points.length < 2 || points.length > 256) throw new Error('每条走线需 2 至 256 个点。')
    const coords = points.map(coordinate)
    if (same(coords[0], coords.at(-1))) throw new Error('起点与终点不能重合。')
    if (points[0].via !== undefined || points.at(-1).via !== undefined) throw new Error('新增过孔必须位于走线中间。')
    requireAnchor(coords[0], net, layer)
    for (let i = 1; i < coords.length; i++) {
      if (segments.length >= 2048) throw new Error('走线超过 2048 段，请分批另存。')
      const a = coords[i - 1], b = coords[i]
      if (same(a, b)) throw new Error('相邻折点重合，请撤销重复的点。')
      const line = { t: 'line', cap: 'round', x1: a.x, y1: a.y, x2: b.x, y2: b.y, net, layer, width: round(width) }
      if (occupied.has(segmentKey(line))) throw new Error('已有重合线段，请检查布线路径。')
      occupied.add(segmentKey(line))
      segments.push(line)
      const via = points[i].via
      if (via === undefined) continue
      if (!layers.includes('F.Cu') || !layers.includes('B.Cu') || !layers.includes(via?.layer) || via.layer === layer) {
        throw new Error('需要顶层和底层，请选择与当前层不同的目标铜层。')
      }
      const viaType = via.type === undefined ? 'through' : via.type
      if (!['through', 'blind', 'buried'].includes(viaType)) throw new Error('不支持微孔或未知过孔工艺。')
      let span = ['F.Cu', 'B.Cu']
      if (viaType !== 'through') {
        if (model.project.sourceFormat === 'eprj3' || layers.length < 4 || layers.length > 32 || layers.length % 2 ||
            layers.some((l, i) => l !== (i === 0 ? 'F.Cu' : i === layers.length - 1 ? 'B.Cu' : 'In' + i + '.Cu'))) {
          throw new Error('盲埋孔需要具有连续内层的 KiCad 多层板。')
        }
        span = [layer, via.layer].sort((a, b) => layers.indexOf(a) - layers.indexOf(b))
        const outer = Number(span[0] === 'F.Cu') + Number(span[1] === 'B.Cu')
        if (outer !== (viaType === 'blind' ? 1 : 0)) throw new Error('盲孔须连接外层与内层，埋孔须连接两个不同内层。')
      }
      if (via.layers !== undefined && (!Array.isArray(via.layers) || via.layers.length !== 2 ||
          via.layers.some((name, i) => name !== span[i]))) throw new Error('过孔层对与实际换层不符。')
      if (![via.size, via.drill].every((n) => Number.isFinite(n) && n > 0 && n <= 5)) {
        throw new Error('过孔外径和钻孔须为 0 至 5 mm 之间的有效数值。')
      }
      const drill = round(via.drill), size = round(via.size)
      if (drill < minDrillMm || via.drill < minDrillMm) throw new Error('过孔钻孔不能小于 ' + minDrillMm + ' mm。')
      if ((size - drill) / 2 < minAnnularRingMm - 1e-7) throw new Error('过孔孔环不能小于 ' + minAnnularRingMm + ' mm。')
      vias.push({ t: 'via', layer: 'via', layers: span, viaType, net, ...b, size, drill })
      layer = via.layer
    }
    requireAnchor(coords.at(-1), net, layer)
  }
  return { segments, vias }
}

function withCopper(text, { segments, vias }, version) {
  // 原样保留未识别的属性与图元，按原文件网络表选择编号或名称引用。
  const ids = new Map()
  for (const net of children(parseSexpr(text), 'net')) {
    if (Number.isInteger(atom(net, 0)) && atom(net, 0) > 0) ids.set(atom(net, 1), atom(net, 0))
  }
  const idKey = Number(version) < 20240101 ? 'tstamp' : 'uuid'
  const records = [...segments, ...vias].map((item) => {
    const { net, layer, width, x1, y1, x2, y2 } = item
    if (ids.size && !ids.has(net)) throw new Error('找不到走线对应的网络编号，请在原生工程中更新网表。')
    const ref = ids.get(net) ?? JSON.stringify(net)
    const suffix = ' (net ' + ref + ') (' + idKey + ' ' + randomUUID() + '))'
    if (item.t === 'via') {
      const kind = item.viaType === 'through' ? '' : item.viaType === 'buried' && Number(version) >= 20260000 ? ' buried' : ' blind'
      return '  (via' + kind + ' (at ' + item.x + ' ' + item.y + ') (size ' + item.size +
        ') (drill ' + item.drill + ') (layers ' + item.layers.map((name) => JSON.stringify(name)).join(' ') + ')' + suffix
    }
    return '  (segment (start ' + x1 + ' ' + y1 + ') (end ' + x2 + ' ' + y2 + ') (width ' + width +
      ') (layer ' + JSON.stringify(layer) + ')' + suffix
  })
  const at = text.lastIndexOf(')')
  const result = text.slice(0, at) + '\n' + records.join('\n') + '\n' + text.slice(at)
  if (Buffer.byteLength(result) > MAX_FILE) throw new Error('补线后板文件超过 32 MB，无法回读。')
  return result
}

function writeCopy(board, text, options, verify) {
  const dir = path.dirname(board)
  const name = path.basename(board, path.extname(board))
  const schematics = schematicSources(board)
  const files = fs.readdirSync(dir, { withFileTypes: true }).filter((entry) => {
    const ext = path.extname(entry.name).toLowerCase()
    return ['.kicad_pro', '.kicad_dru'].includes(ext) && entry.name.slice(0, -ext.length).toLowerCase() === name.toLowerCase()
  }).map((entry) => path.join(dir, entry.name)).concat(schematics)
  let total = 0
  for (const file of files) {
    const stat = fs.lstatSync(file)
    if (!stat.isFile() || stat.size > MAX_FILE) throw new Error('关联文件超过 32 MB 或包含链接，请在原生编辑器中另存。')
    total += stat.size
  }
  if (total > 128 * 1024 * 1024) throw new Error('关联文件合计超过 128 MB，请在原生编辑器中另存。')
  const copy = fs.mkdtempSync(path.join(dir, 'routed-'))
  try {
    for (const file of files) {
      const dest = path.join(copy, path.relative(dir, file))
      fs.mkdirSync(path.dirname(dest), { recursive: true })
      fs.copyFileSync(file, dest, fs.constants.COPYFILE_EXCL)
    }
    const target = path.join(copy, path.basename(board))
    fs.writeFileSync(target, text, { flag: 'wx' })
    const copied = schematicSources(target)
    if (copied.length !== schematics.length || copied.some((file, i) => path.relative(copy, file) !== path.relative(dir, schematics[i]))) {
      throw new Error('副本原理图引用与源工程不一致，未保存。')
    }
    const model = loadProjectModel(resolveProjectTarget(copy, target), options)
    if (!model.board || !model.project.boardRevision || !model.checks.coverage.complete) throw new Error('副本回读检查不完整，未保留本次写入。')
    verify(model)
    return model
  } catch (error) {
    fs.rmSync(copy, { recursive: true, force: true })
    throw error
  }
}

function writeEprj3(model, source, copper, options, verify) {
  const { dir, proFile, boardFile, routingOrigin } = model.project
  if (!routingOrigin || path.dirname(boardFile) !== path.join(dir, 'pcb')) throw new Error('板文件不属于当前立创工程。')
  let ticket = vendor.maxTicketOfLines(source.split(/\r?\n/))
  const { minX, maxY } = routingOrigin
  const records = copper.segments.map(({ net, layer, x1, x2, y1, y2, width }) => {
    const layerId = layer === 'F.Cu' ? 1 : layer === 'B.Cu' ? 2 : 14 + Number(layer.match(/^In(\d+)\.Cu$/)?.[1])
    if (!Number.isInteger(layerId) || !Number.isSafeInteger(++ticket)) throw new Error('走线层或记录序号无效。')
    return vendor.pcbTrackLine({
      ticketBase: ticket, netName: net, layerId, width: width / MIL_MM,
      startX: minX + x1 / MIL_MM, startY: maxY - y1 / MIL_MM,
      endX: minX + x2 / MIL_MM, endY: maxY - y2 / MIL_MM,
    })
  })
  for (const { net, x, y, size, drill } of copper.vias) {
    if (!Number.isSafeInteger(++ticket)) throw new Error('过孔记录序号无效。')
    records.push(vendor.pcbViaLine({
      ticketBase: ticket, netName: net, x: minX + x / MIL_MM, y: maxY - y / MIL_MM,
      viaDiameter: size / MIL_MM, holeDiameter: drill / MIL_MM,
    }))
  }
  const text = source + (source.endsWith('\n') ? '' : '\n') + records.join('\n') + '\n'
  if (Buffer.byteLength(text) > MAX_FILE) throw new Error('补线后板文件超过 32 MB。')
  // 只复制原生工程文件，避免把旧制造包、报告和先前副本带入新版本。
  const files = [proFile]
  let total = 0
  function collect(folder, depth) {
    if (depth > 6) throw new Error('工程目录层级过深。')
    for (const entry of fs.readdirSync(folder, { withFileTypes: true })) {
      const file = path.join(folder, entry.name)
      if (entry.isSymbolicLink()) throw new Error('工程包含符号链接，请在原生编辑器中另存。')
      if (entry.isDirectory()) collect(file, depth + 1)
      else if (file !== boardFile && /\.(esch2|ecfg|evar|epan2)$/i.test(file)) {
        if (!entry.isFile() || files.length >= 512) throw new Error('工程文件过多或包含特殊文件。')
        files.push(file)
      }
    }
  }
  for (const folder of ['pcb', 'sch']) {
    const subdir = path.join(dir, folder)
    if (fs.existsSync(subdir)) collect(subdir, 0)
  }
  const copy = fs.mkdtempSync(path.join(dir, 'routed-'))
  try {
    for (const file of files) {
      total += fs.lstatSync(file).size
      if (total > 128 * 1024 * 1024) throw new Error('关联文件合计超过 128 MB。')
      const dest = path.join(copy, path.relative(dir, file))
      fs.mkdirSync(path.dirname(dest), { recursive: true })
      fs.copyFileSync(file, dest, fs.constants.COPYFILE_EXCL)
    }
    fs.mkdirSync(path.join(copy, 'pcb'), { recursive: true })
    fs.writeFileSync(path.join(copy, 'pcb', path.basename(boardFile)), text, { flag: 'wx' })
    const validation = validateProject(copy)
    if (validation.errors.length) throw new Error('立创工程格式校验失败。' + validation.errors.slice(0, 3).join('、'))
    const result = loadProjectModel(resolveProjectTarget(copy, path.basename(proFile)), options)
    if (!result.project.boardRevision || !result.checks.coverage.complete) throw new Error('立创副本回读检查不完整，未保存。')
    verify(result)
    return result
  } catch (error) {
    fs.rmSync(copy, { recursive: true, force: true })
    throw error
  }
}

function verifyCopper(model, result, { segments, vias }, routes) {
  const tolerance = model.project.sourceFormat === 'eprj3' ? 0.00011 : 0
  function matches(expected, list, fields) {
    const offset = list.length - expected.length
    return expected.every((item, i) => {
      const actual = list[offset + i]
      return actual && item.net === actual.net && item.layer === actual.layer &&
        (item.t !== 'via' || (model.project.sourceFormat === 'eprj3' ? item.viaType === 'through' :
          actual.viaType === item.viaType && item.layers.every((layer, index) => actual.layers?.[index] === layer))) &&
        fields.every((field) => Math.abs(actual[field] - item[field]) <= tolerance)
    })
  }
  const lines = result.pcb.items.filter((i) => i.t === 'line' && i.cap === 'round')
  if (result.board.stats.segments !== model.board.stats.segments + segments.length ||
      result.board.stats.vias !== model.board.stats.vias + vias.length ||
      !matches(segments, lines, ['x1', 'y1', 'x2', 'y2', 'width']) ||
      !matches(vias, result.pcb.items.filter((i) => i.t === 'via'), ['x', 'y', 'size', 'drill'])) {
    throw new Error('回读走线、过孔或网络与草稿不一致，未保存。')
  }
  if (routes.some((r) => r.pair)) inspectPairs(routes, { ...model, board: result.board }, lines.slice(-segments.length))
}

export function routeCopy(input, model, options, planning = false) {
  const board = model.project.boardFile
  if (!board || !model.board || !model.project.boardRevision || board !== input.path || !/\.(kicad_pcb|epcb2)$/i.test(board)) {
    throw new Error('请打开可完整读取的板文件。')
  }
  if (typeof input.preview !== 'boolean') throw new Error('请选择预检或另存副本。')
  const stat = fs.lstatSync(board)
  if (!stat.isFile() || stat.size > MAX_FILE) throw new Error('板文件过大或不是普通文件。')
  const text = fs.readFileSync(board, 'utf8')
  if (input.revision !== model.project.boardRevision || createHash('sha256').update(text).digest('hex') !== input.revision) {
    throw new Error('源板已变化，请重新解析后再补线。')
  }
  if (planning) return planPair(input.plan, input.routes, model, (routes) => reviewRoutes(routes, model, options))
  const { copper, ...review } = reviewRoutes(input.routes, model, options)
  if (input.preview) return review
  if (review.blockers.length) throw new Error(review.blockers.join(' '))
  const verify = (result) => verifyCopper(model, result, copper, input.routes)
  if (model.project.sourceFormat === 'eprj3') return { model: writeEprj3(model, text, copper, options, verify) }
  const result = withCopper(text, copper, model.board.formatVersion)
  return { model: writeCopy(board, result, options, verify) }
}

function reviewRoutes(routes, model, options) {
  const copper = routeCopper(routes, model)
  const pairReports = inspectPairs(routes, model, copper.segments)
  const items = [...model.pcb.items, ...copper.segments, ...copper.vias.map((via) => ({ ...via, draftVia: true }))]
  const draft = { ...model, pcb: { ...model.pcb, items } }
  const checks = aggregateChecks(draft, options)
  const blockers = []
  if (!checks.coverage.complete) blockers.push('轮廓或铜层检查不完整，请在原生工程中复核。')
  if (model.project.warnings.some((w) => /^PCB .*跳过|^PCB net：网络记录重复/.test(w))) blockers.push('源板有未解析的记录，请在原生编辑器中核对。')
  for (const item of checks.items) {
    if (item.level === 'error' && item.itemIndices?.some((i) => i >= model.pcb.items.length)) blockers.push(item.detail)
    if (blockers.length >= 3) break
  }
  return { checks, blockers, pairReports, copper }
}
