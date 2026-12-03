import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Icon, Button, Empty } from '../ui.jsx'
import { kb } from '../api.js'

const WIDTH = 1280
const HEIGHT = 760

/** 插件文案跟随宿主品牌；宿主尚未注入时回退默认名称。 */
function productName() {
  try {
    return window.__FABBOX__.useApp.getState().settings.brand.name || 'Fabbox'
  } catch (error) {
    return 'Fabbox'
  }
}
const MAX_VISIBLE = 240
const MIN_ZOOM = 0.45
const MAX_ZOOM = 2.6
const ZOOM_FACTOR = 1.16
const POP_GAP = 14
const POP_MARGIN = 10
const MAX_POP_PROPS = 14
const MAX_POP_DOCS = 5
const MAX_POP_LINKS = 18

const TYPES = [
  { id: 'product', label: '产品' },
  { id: 'part', label: '零件' },
  { id: 'bom', label: 'BOM' },
  { id: 'drawing', label: '图纸' },
  { id: 'material', label: '材料' },
  { id: 'process', label: '工艺' },
  { id: 'feature', label: '特征' },
  { id: 'doc', label: '文档' },
]

const TYPE_LABEL = Object.fromEntries(TYPES.map((item) => [item.id, item.label]))
const TYPE_CLASS = Object.fromEntries(TYPES.map((item) => [item.id, 'is-' + item.id]))
const TYPE_ORDER = new Map(TYPES.map((item, index) => [item.id, index]))

// 默认只画构成关系的主干，工艺/特征/文档留在类型 chip 里按需打开。
const DEFAULT_TYPE_IDS = ['product', 'part', 'drawing', 'material', 'bom']
const DEFAULT_TYPES = new Set(DEFAULT_TYPE_IDS)

// 半径系数同时作用于宽高两个方向，宽画布里才不会挤成一条窄柱。
const RING = {
  product: 0.16,
  part: 0.42,
  bom: 0.5,
  material: 0.62,
  drawing: 0.82,
  process: 0.7,
  feature: 0.9,
  doc: 0.55,
}

const RADIUS = {
  product: 14,
  bom: 10,
  part: 9,
  drawing: 9,
  material: 9,
  process: 7,
  feature: 6,
  doc: 6,
}

const ALWAYS_LABEL = new Set(['product', 'part', 'drawing', 'material'])

// 这些关系描述的是流程先后或同义归并，默认状态画出来会盖住主线，选中节点时仍需全部可见。
const NOISE_EDGE_TYPES = new Set(['next', 'requires', 'same_as', 'has_feature'])

const PROP_LABELS = {
  partNo: '图号',
  material: '材料',
  qty: '数量',
  unit: '单位',
  equipment: '设备',
  note: '备注',
  source: '来源',
  count: '数量',
  detail: '详情',
  role: '角色',
  scale: '比例',
  sheet: '图幅',
  drawing: '图纸',
  format: '格式',
  extra: '规格/表面',
  kind: '类别',
  seq: '工序号',
  time: '工时',
  params: '参数',
  process: '工艺',
  version: '版本',
  supplier: '供应商',
  name: '名称',
  partName: '零件名',
  supply: '供应类型',
  rows: '行数',
  header: '表头',
  entities: '图元',
  size: '尺寸',
  units: '单位',
  confidence: '置信度',
}

const EMPTY_GRAPH = { nodes: [], edges: [], stats: { nodes: 0, edges: 0, types: {} } }

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value))
}

function truncateLabel(value, max = 12) {
  const chars = Array.from(String(value || ''))
  return chars.length > max ? chars.slice(0, max).join('') + '…' : chars.join('')
}

function nodeText(node) {
  return [node.label, node.id].concat(
    node.props && typeof node.props === 'object'
      ? Object.values(node.props).filter((item) => typeof item === 'string' || typeof item === 'number').map(String)
      : [],
  ).join(' ').toLowerCase()
}

function formatPropValue(value) {
  if (Array.isArray(value)) {
    return value.map((item) => {
      if (Array.isArray(item)) return item.filter((part) => part !== '' && part !== null && part !== undefined).join(' ')
      if (item && typeof item === 'object') return JSON.stringify(item)
      return String(item)
    }).filter(Boolean).join('、')
  }
  if (value && typeof value === 'object') return JSON.stringify(value)
  return String(value)
}

function propEntries(props) {
  if (!props || typeof props !== 'object') return []
  const entries = []
  for (const [key, value] of Object.entries(props)) {
    if (value === '' || value === null || value === undefined) continue
    if (Array.isArray(value) && value.length === 0) continue
    entries.push([key, PROP_LABELS[key] || key, formatPropValue(value)])
    if (entries.length >= MAX_POP_PROPS) break
  }
  return entries
}

function degreeMap(edges) {
  const map = new Map()
  for (const edge of edges) {
    map.set(edge.source, (map.get(edge.source) || 0) + 1)
    map.set(edge.target, (map.get(edge.target) || 0) + 1)
  }
  return map
}

/** 按类型分环铺开，再用斥力/弹簧做局部舒展；节点少时放大环半径，避免几个点缩在画布中央。 */
function layoutGraph(nodes, edges) {
  const positions = new Map()
  if (!nodes.length) return positions
  const centerX = WIDTH / 2
  const centerY = HEIGHT / 2
  const spread = nodes.length <= 24 ? 1.45 : nodes.length <= 60 ? 1.22 : nodes.length <= 120 ? 1.08 : nodes.length <= 180 ? 1 : 0.9
  const radiusX = WIDTH * 0.38
  const radiusY = HEIGHT * 0.38
  const byType = new Map()
  for (const node of nodes) {
    const list = byType.get(node.type) || []
    list.push(node)
    byType.set(node.type, list)
  }
  // 每个节点记住自己的环位锚点：纯弹簧会把 product/part 拉离中心环，锚点让类型分环不被迭代抹平。
  const anchors = new Map()
  for (const [type, list] of byType) {
    const coefficient = RING[type] === undefined ? 0.78 : RING[type]
    // 黄金角错开各类型环的起始角，少量节点时不会全挤在同一侧。
    const offset = (TYPE_ORDER.get(type) || 0) * 2.399
    list.forEach((node, index) => {
      const angle = (index / Math.max(1, list.length)) * Math.PI * 2 + offset
      const spot = {
        x: centerX + Math.cos(angle) * radiusX * coefficient * spread,
        y: centerY + Math.sin(angle) * radiusY * coefficient * spread,
      }
      positions.set(node.id, { ...spot, vx: 0, vy: 0 })
      anchors.set(node.id, spot)
    })
  }
  const visible = new Set(nodes.map((node) => node.id))
  const links = edges.filter((edge) => visible.has(edge.source) && visible.has(edge.target))
  const iterations = 80
  const repulsion = nodes.length > 160 ? 3200 : 1500
  const natural = 100
  const boundary = 52
  for (let step = 0; step < iterations; step += 1) {
    for (const node of nodes) {
      const point = positions.get(node.id)
      point.vx *= 0.82
      point.vy *= 0.82
    }
    for (let i = 0; i < nodes.length; i += 1) {
      const a = positions.get(nodes[i].id)
      for (let j = i + 1; j < nodes.length; j += 1) {
        const b = positions.get(nodes[j].id)
        let dx = a.x - b.x
        let dy = a.y - b.y
        let distance2 = dx * dx + dy * dy
        if (distance2 < 1) {
          dx = (i % 2 === 0 ? 1 : -1) * 0.5
          dy = (j % 2 === 0 ? 1 : -1) * 0.5
          distance2 = 0.25
        }
        if (distance2 > 320 * 320) continue
        const force = repulsion / distance2
        const distance = Math.sqrt(distance2)
        a.vx += (dx / distance) * force
        a.vy += (dy / distance) * force
        b.vx -= (dx / distance) * force
        b.vy -= (dy / distance) * force
      }
    }
    for (const edge of links) {
      const a = positions.get(edge.source)
      const b = positions.get(edge.target)
      const dx = b.x - a.x
      const dy = b.y - a.y
      const distance = Math.sqrt(dx * dx + dy * dy) || 1
      const force = (distance - natural) * 0.002
      a.vx += (dx / distance) * force
      a.vy += (dy / distance) * force
      b.vx -= (dx / distance) * force
      b.vy -= (dy / distance) * force
    }
    for (const node of nodes) {
      const point = positions.get(node.id)
      const anchor = anchors.get(node.id)
      point.vx += (anchor.x - point.x) * 0.05
      point.vy += (anchor.y - point.y) * 0.05
      // 软边界比硬 clamp 更稳：硬 clamp 会把一簇节点堆到同一个角上。
      if (point.x < boundary) point.vx += (boundary - point.x) * 0.08
      if (point.x > WIDTH - boundary) point.vx -= (point.x - (WIDTH - boundary)) * 0.08
      if (point.y < boundary) point.vy += (boundary - point.y) * 0.08
      if (point.y > HEIGHT - boundary) point.vy -= (point.y - (HEIGHT - boundary)) * 0.08
      point.vx = clamp(point.vx, -8, 8)
      point.vy = clamp(point.vy, -8, 8)
      point.x = clamp(point.x + point.vx, 20, WIDTH - 20)
      point.y = clamp(point.y + point.vy, 20, HEIGHT - 20)
    }
  }
  return positions
}

export function GraphView({ datasetId, onOpenFile, onNotify }) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [activeTypes, setActiveTypes] = useState(() => new Set(DEFAULT_TYPE_IDS))
  const [relationMode, setRelationMode] = useState('key')
  const [selectedId, setSelectedId] = useState(null)
  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 })
  const [popupSize, setPopupSize] = useState({ width: 0, height: 0 })

  const canvasRef = useRef(null)
  const popupRef = useRef(null)
  const dragRef = useRef(null)
  const movedRef = useRef(false)
  const loadSeq = useRef(0)

  const load = useCallback(async () => {
    const seq = loadSeq.current + 1
    loadSeq.current = seq
    setLoading(true)
    setError('')
    try {
      const result = await kb.graph(datasetId)
      if (seq !== loadSeq.current) return
      const next = result.graph || {}
      setData({
        nodes: Array.isArray(next.nodes) ? next.nodes : [],
        edges: Array.isArray(next.edges) ? next.edges : [],
        stats: next.stats || { nodes: 0, edges: 0, types: {} },
      })
    } catch (loadError) {
      if (seq !== loadSeq.current) return
      const message = loadError instanceof Error ? loadError.message : String(loadError)
      setError(message.includes('404')
        ? '宿主半部还是旧版本：没有 /kb/api/graph 路由。请彻底退出 ' + productName() + '（不是只关窗口）后重新启动；如果用的是已打包应用，需要重新打包插件资源。'
        : message)
    } finally {
      if (seq === loadSeq.current) setLoading(false)
    }
  }, [datasetId])

  useEffect(() => { void load() }, [load])

  // 切换知识库时把视图状态归位，否则旧数据集的选中节点和缩放会带到新图上。
  useEffect(() => {
    setSelectedId(null)
    setQuery('')
    setRelationMode('key')
    setActiveTypes(new Set(DEFAULT_TYPE_IDS))
    setZoom(1)
    setPan({ x: 0, y: 0 })
  }, [datasetId])

  const graph = data || EMPTY_GRAPH
  const nodeCount = graph.nodes.length

  useEffect(() => {
    const node = canvasRef.current
    if (!node) return undefined
    const sync = () => {
      const width = node.clientWidth
      const height = node.clientHeight
      setCanvasSize((previous) => (previous.width === width && previous.height === height ? previous : { width, height }))
    }
    sync()
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', sync)
      return () => window.removeEventListener('resize', sync)
    }
    const observer = new ResizeObserver(sync)
    observer.observe(node)
    return () => observer.disconnect()
  }, [loading, error, nodeCount])

  const degrees = useMemo(() => degreeMap(graph.edges || []), [graph.edges])
  const nodeById = useMemo(() => new Map((graph.nodes || []).map((node) => [node.id, node])), [graph.nodes])
  const typeStats = (graph.stats && graph.stats.types) || {}
  const existingTypes = useMemo(() => TYPES.filter((type) => typeStats[type.id]), [typeStats])
  const totalNodes = (graph.stats && graph.stats.nodes) || nodeCount
  const totalEdges = (graph.stats && graph.stats.edges) || (graph.edges || []).length

  const visibleNodes = useMemo(() => {
    const keyword = query.trim().toLowerCase()
    let nodes = (graph.nodes || []).filter((node) => activeTypes.has(node.type))
    if (keyword) {
      const matched = new Set(nodes.filter((node) => nodeText(node).includes(keyword)).map((node) => node.id))
      const expanded = new Set(matched)
      for (const edge of graph.edges || []) {
        if (matched.has(edge.source)) expanded.add(edge.target)
        if (matched.has(edge.target)) expanded.add(edge.source)
      }
      nodes = nodes.filter((node) => expanded.has(node.id))
    }
    if (nodes.length > MAX_VISIBLE) {
      nodes = nodes
        .slice()
        .sort((a, b) => {
          const priority = (node) => (node.type === 'product' ? 2 : node.type === 'bom' ? 1 : 0)
          return (priority(b) - priority(a)) || ((degrees.get(b.id) || 0) - (degrees.get(a.id) || 0))
        })
        .slice(0, MAX_VISIBLE)
    }
    return nodes
  }, [graph.nodes, graph.edges, activeTypes, query, degrees])

  const visibleIds = useMemo(() => new Set(visibleNodes.map((node) => node.id)), [visibleNodes])
  const structuralEdges = useMemo(
    () => (graph.edges || []).filter((edge) => visibleIds.has(edge.source) && visibleIds.has(edge.target)),
    [graph.edges, visibleIds],
  )
  const positions = useMemo(() => layoutGraph(visibleNodes, structuralEdges), [visibleNodes, structuralEdges])

  const renderedEdges = useMemo(() => structuralEdges.filter((edge) => {
    const related = selectedId && (edge.source === selectedId || edge.target === selectedId)
    if (related) return true
    return relationMode === 'all' || !NOISE_EDGE_TYPES.has(edge.type)
  }), [structuralEdges, relationMode, selectedId])

  const selectedNode = selectedId ? nodeById.get(selectedId) || null : null
  const selectedPoint = selectedNode ? positions.get(selectedNode.id) : null
  const selectedProps = useMemo(() => (selectedNode ? propEntries(selectedNode.props) : []), [selectedNode])
  const selectedDocs = selectedNode && Array.isArray(selectedNode.docPaths) ? selectedNode.docPaths : []

  const neighbors = useMemo(() => {
    if (!selectedNode) return []
    const seen = new Set([selectedNode.id])
    const list = []
    for (const edge of graph.edges || []) {
      if (edge.source !== selectedNode.id && edge.target !== selectedNode.id) continue
      const otherId = edge.source === selectedNode.id ? edge.target : edge.source
      if (seen.has(otherId)) continue
      const node = nodeById.get(otherId)
      if (!node) continue
      seen.add(otherId)
      list.push({ node, edge })
    }
    return list
  }, [selectedNode, graph.edges, nodeById])

  const drawNodes = useMemo(() => {
    if (!selectedId) return visibleNodes
    const focus = visibleNodes.find((node) => node.id === selectedId)
    if (!focus) return visibleNodes
    return visibleNodes.filter((node) => node.id !== selectedId).concat([focus])
  }, [visibleNodes, selectedId])

  const compactActive = existingTypes.length > 0 && existingTypes.every((type) => activeTypes.has(type.id) === DEFAULT_TYPES.has(type.id))
  const allActive = existingTypes.length > 0 && existingTypes.every((type) => activeTypes.has(type.id))

  // 选中节点一旦被类型筛选或搜索排除，弹层就没有锚点可依附，直接收起更干净。
  useEffect(() => {
    if (selectedId && !visibleIds.has(selectedId)) setSelectedId(null)
  }, [selectedId, visibleIds])

  useLayoutEffect(() => {
    const node = popupRef.current
    if (!node) return
    const width = node.offsetWidth
    const height = node.offsetHeight
    setPopupSize((previous) => (previous.width === width && previous.height === height ? previous : { width, height }))
  }, [selectedId, canvasSize])

  // 滚轮缩放要挡住页面滚动，React 的合成 wheel 是 passive，只能挂原生监听。
  useEffect(() => {
    const node = canvasRef.current
    if (!node) return undefined
    const onWheel = (event) => {
      if (popupRef.current && event.target && popupRef.current.contains(event.target)) return
      event.preventDefault()
      const factor = event.deltaY > 0 ? 1 / ZOOM_FACTOR : ZOOM_FACTOR
      const next = clamp(zoom * factor, MIN_ZOOM, MAX_ZOOM)
      if (next === zoom) return
      const ratio = next / zoom
      setPan((previous) => ({
        x: WIDTH / 2 - (WIDTH / 2 - previous.x) * ratio,
        y: HEIGHT / 2 - (HEIGHT / 2 - previous.y) * ratio,
      }))
      setZoom(next)
    }
    node.addEventListener('wheel', onWheel, { passive: false })
    return () => node.removeEventListener('wheel', onWheel)
  }, [zoom, loading, nodeCount])

  useEffect(() => {
    if (!selectedId) return undefined
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setSelectedId(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [selectedId])

  const applyZoom = (factor) => {
    const next = clamp(zoom * factor, MIN_ZOOM, MAX_ZOOM)
    if (next === zoom) return
    const ratio = next / zoom
    setPan((previous) => ({
      x: WIDTH / 2 - (WIDTH / 2 - previous.x) * ratio,
      y: HEIGHT / 2 - (HEIGHT / 2 - previous.y) * ratio,
    }))
    setZoom(next)
  }

  const resetView = () => {
    setZoom(1)
    setPan({ x: 0, y: 0 })
  }

  const focusNode = useCallback((nodeId) => {
    const node = nodeById.get(nodeId)
    if (!node) return
    if (!activeTypes.has(node.type)) {
      setActiveTypes((previous) => {
        const next = new Set(previous)
        next.add(node.type)
        return next
      })
    }
    if (query.trim() && !visibleIds.has(nodeId)) setQuery('')
    setSelectedId(nodeId)
  }, [nodeById, activeTypes, query, visibleIds])

  const toggleType = (type) => {
    setActiveTypes((previous) => {
      const next = new Set(previous)
      if (next.has(type)) next.delete(type)
      else next.add(type)
      if (!next.size) return previous
      return next
    })
  }

  const applyCompact = () => setActiveTypes(new Set(DEFAULT_TYPE_IDS))
  const applyAll = () => setActiveTypes(new Set(existingTypes.map((type) => type.id)))

  const openDoc = (docPath) => {
    if (typeof onOpenFile === 'function') {
      onOpenFile(docPath)
      return
    }
    if (typeof onNotify === 'function') onNotify('当前环境无法打开文件：' + docPath, 'error')
  }

  const onPointerDown = (event) => {
    if (event.button !== 0) return
    movedRef.current = false
    dragRef.current = { x: event.clientX, y: event.clientY, pan }
  }

  const onPointerMove = (event) => {
    const drag = dragRef.current
    if (!drag) return
    const dx = event.clientX - drag.x
    const dy = event.clientY - drag.y
    if (Math.abs(dx) + Math.abs(dy) > 4) movedRef.current = true
    setPan({ x: drag.pan.x + dx, y: drag.pan.y + dy })
  }

  const onPointerUp = () => { dragRef.current = null }

  const onCanvasClick = () => {
    if (movedRef.current) {
      movedRef.current = false
      return
    }
    setSelectedId(null)
  }

  const edgeTitle = (edge) => {
    const from = nodeById.get(edge.source)
    const to = nodeById.get(edge.target)
    return (edge.label || edge.type) + '：' + (from ? from.label : edge.source) + ' → ' + (to ? to.label : edge.target)
  }

  const popup = useMemo(() => {
    if (!selectedNode || !selectedPoint) return null
    if (!canvasSize.width || !canvasSize.height) return null
    // 视图按 preserveAspectRatio=meet 等比缩放，non-square 画布会有上下或左右留白，锚点要加上这段 letterbox 偏移。
    const scale = Math.min(canvasSize.width / WIDTH, canvasSize.height / HEIGHT)
    if (!scale) return null
    const offsetX = (canvasSize.width - WIDTH * scale) / 2
    const offsetY = (canvasSize.height - HEIGHT * scale) / 2
    const anchorX = offsetX + (selectedPoint.x * zoom + pan.x) * scale
    const anchorY = offsetY + (selectedPoint.y * zoom + pan.y) * scale
    const width = Math.min(popupSize.width || 304, Math.max(180, canvasSize.width - POP_MARGIN * 2))
    const height = Math.min(popupSize.height || 300, Math.max(140, canvasSize.height - POP_MARGIN * 2))
    let left = anchorX + POP_GAP
    if (left + width > canvasSize.width - POP_MARGIN) left = anchorX - POP_GAP - width
    left = clamp(left, POP_MARGIN, Math.max(POP_MARGIN, canvasSize.width - POP_MARGIN - width))
    let top = anchorY - height / 2
    if (top + height > canvasSize.height - POP_MARGIN) top = anchorY - POP_GAP - height
    top = clamp(top, POP_MARGIN, Math.max(POP_MARGIN, canvasSize.height - POP_MARGIN - height))
    return { left: Math.round(left), top: Math.round(top), width: Math.round(width) }
  }, [selectedNode, selectedPoint, zoom, pan, canvasSize, popupSize])

  if (loading) {
    return <div className="fkb-graph-empty">正在读取图谱…</div>
  }
  if (error) {
    return <div className="fkb-graph-empty is-error">读取图谱失败：{error}<Button size="sm" onClick={() => void load()}>重试</Button></div>
  }
  if (!graph.nodes || !graph.nodes.length) {
    return (
      <Empty
        title="还没有图谱数据"
        desc="先在「训练」里重建索引，插件会把 BOM、图纸特征、材料与工艺路线抽成节点。"
      />
    )
  }

  return (
    <div className="fkb-graph">
      <div className="fkb-graph-toolbar">
        <div className="fkb-input-wrap fkb-graph-search">
          <Icon name="search" size={14} />
          <input
            className="fkb-input"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="搜索产品、零件、工序或特征"
            aria-label="搜索图谱节点"
          />
        </div>
        <span className="fkb-graph-count">{visibleNodes.length} / {totalNodes} 节点 · {renderedEdges.length} / {totalEdges} 关系</span>
        <div className="fkb-graph-actions">
          <span className="fkb-graph-zoom">
            <Button size="sm" variant="ghost" title="缩小" ariaLabel="缩小" onClick={() => applyZoom(1 / ZOOM_FACTOR)}>−</Button>
            <Button size="sm" variant="ghost" title="放大" ariaLabel="放大" onClick={() => applyZoom(ZOOM_FACTOR)}>+</Button>
          </span>
          <Button size="sm" variant="ghost" onClick={resetView}>重置视图</Button>
          <Button size="sm" variant="ghost" onClick={() => { setSelectedId(null); void load() }}>刷新</Button>
        </div>
      </div>
      <div className="fkb-graph-tools">
        <div className="fkb-graph-mode" role="group" aria-label="节点范围">
          <button type="button" className={compactActive ? 'is-on' : ''} aria-pressed={compactActive} onClick={applyCompact}>精简视图</button>
          <button type="button" className={allActive ? 'is-on' : ''} aria-pressed={allActive} onClick={applyAll}>全部类型</button>
        </div>
        <div className="fkb-graph-mode" role="group" aria-label="关系范围">
          <button type="button" className={relationMode === 'key' ? 'is-on' : ''} aria-pressed={relationMode === 'key'} onClick={() => setRelationMode('key')}>关键关系</button>
          <button type="button" className={relationMode === 'all' ? 'is-on' : ''} aria-pressed={relationMode === 'all'} onClick={() => setRelationMode('all')}>全部关系</button>
        </div>
        <span className="fkb-graph-sep" />
        <div className="fkb-graph-types">
          {existingTypes.map((type) => {
            const active = activeTypes.has(type.id)
            const count = typeStats[type.id] || 0
            return (
              <button
                key={type.id}
                type="button"
                className={'fkb-graph-type ' + TYPE_CLASS[type.id] + (active ? ' is-on' : '')}
                aria-pressed={active}
                title={(active ? '隐藏' : '显示') + type.label + '节点（' + count + '）'}
                onClick={() => toggleType(type.id)}
              >
                <span className="fkb-graph-dot" />
                {type.label}
                <em>{count}</em>
              </button>
            )
          })}
        </div>
      </div>
      <div className="fkb-graph-canvas" ref={canvasRef}>
        <svg
          className="fkb-graph-svg"
          viewBox={'0 0 ' + WIDTH + ' ' + HEIGHT}
          preserveAspectRatio="xMidYMid meet"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onPointerLeave={onPointerUp}
          onClick={onCanvasClick}
          role="group"
          aria-label="知识图谱"
        >
          <rect x="0" y="0" width="100%" height="100%" fill="transparent" />
          <g transform={'translate(' + pan.x + ' ' + pan.y + ') scale(' + zoom + ')'}>
            {renderedEdges.map((edge) => {
              const a = positions.get(edge.source)
              const b = positions.get(edge.target)
              if (!a || !b) return null
              const related = Boolean(selectedId) && (edge.source === selectedId || edge.target === selectedId)
              const className = 'fkb-graph-edge'
                + (related ? ' is-active' : '')
                + (!related && selectedId ? ' is-dim' : '')
                + (!related && !selectedId && relationMode === 'all' ? ' is-faint' : '')
              return (
                <line
                  key={edge.source + '|' + edge.type + '|' + edge.target}
                  className={className}
                  x1={a.x} y1={a.y} x2={b.x} y2={b.y}
                >
                  <title>{edgeTitle(edge)}</title>
                </line>
              )
            })}
            {drawNodes.map((node) => {
              const point = positions.get(node.id)
              if (!point) return null
              const radius = RADIUS[node.type] || 8
              const degree = degrees.get(node.id) || 0
              const isSelected = selectedId === node.id
              const quiet = !ALWAYS_LABEL.has(node.type) && !isSelected && degree < 4
              const dim = Boolean(selectedId) && !isSelected
              return (
                <g
                  key={node.id}
                  className={'fkb-graph-node ' + (TYPE_CLASS[node.type] || '') + (isSelected ? ' is-selected' : '') + (dim ? ' is-dim' : '') + (quiet ? ' is-quiet' : '')}
                  transform={'translate(' + point.x + ' ' + point.y + ')'}
                  onClick={(event) => {
                    event.stopPropagation()
                    if (movedRef.current) return
                    focusNode(node.id)
                  }}
                  onKeyDown={(event) => {
                    if (event.key !== 'Enter' && event.key !== ' ') return
                    event.preventDefault()
                    event.stopPropagation()
                    focusNode(node.id)
                  }}
                  role="button"
                  tabIndex={0}
                  aria-label={node.label + '（' + (TYPE_LABEL[node.type] || node.type) + '）'}
                  aria-pressed={isSelected}
                >
                  <title>{node.label + ' · ' + (TYPE_LABEL[node.type] || node.type) + ' · ' + degree + ' 条关系'}</title>
                  <circle className="fkb-graph-halo" r={radius + 5} />
                  <g className="fkb-graph-core">
                    <circle className="fkb-graph-pin" r={radius} />
                  </g>
                  <text className="fkb-graph-label" y={radius + 12}>{truncateLabel(node.label)}</text>
                </g>
              )
            })}
          </g>
        </svg>
        <div className="fkb-graph-legend">滚轮缩放 · 拖拽平移 · 点击节点看详情 · Esc 关闭弹层</div>
        {!visibleNodes.length ? (
          <div className="fkb-graph-void">当前筛选下没有节点 · 试试「全部类型」或清空搜索</div>
        ) : null}
        {popup && selectedNode ? (
          <div
            ref={popupRef}
            className="fkb-graph-pop"
            style={{ left: popup.left, top: popup.top, width: popup.width }}
            role="dialog"
            aria-label={'节点详情：' + selectedNode.label}
          >
            <div className="fkb-graph-pop-head">
              <div className="fkb-graph-pop-heading">
                <span className={'fkb-graph-badge ' + (TYPE_CLASS[selectedNode.type] || '')}>{TYPE_LABEL[selectedNode.type] || selectedNode.type}</span>
                <strong title={selectedNode.label}>{selectedNode.label}</strong>
              </div>
              <button type="button" className="fkb-graph-pop-close" aria-label="关闭节点详情" title="关闭（Esc）" onClick={() => setSelectedId(null)}>
                <Icon name="close" size={13} />
              </button>
            </div>
            <div className="fkb-graph-pop-body">
              {selectedProps.length ? (
                <div className="fkb-graph-pop-props">
                  {selectedProps.map(([key, label, value]) => (
                    <React.Fragment key={key}>
                      <span title={key}>{label}</span>
                      <b title={value}>{value}</b>
                    </React.Fragment>
                  ))}
                </div>
              ) : <p className="fkb-graph-pop-empty">没有额外属性。</p>}
              {selectedDocs.length ? (
                <>
                  <div className="fkb-graph-pop-section">来源文件</div>
                  <div className="fkb-graph-pop-docs">
                    {selectedDocs.slice(0, MAX_POP_DOCS).map((docPath) => (
                      <button key={docPath} type="button" className="fkb-graph-pop-doc" title={docPath} onClick={() => openDoc(docPath)}>
                        <Icon name="file" size={12} />
                        <span>{docPath}</span>
                      </button>
                    ))}
                  </div>
                </>
              ) : null}
              <div className="fkb-graph-pop-section">关联（{neighbors.length}）</div>
              {neighbors.length ? (
                <div className="fkb-graph-pop-links">
                  {neighbors.slice(0, MAX_POP_LINKS).map(({ node, edge }) => (
                    <button
                      key={node.id + '|' + edge.type}
                      type="button"
                      className="fkb-graph-pop-link"
                      title={'跳到 ' + node.label}
                      onClick={() => focusNode(node.id)}
                    >
                      <span className={'fkb-graph-dot ' + (TYPE_CLASS[node.type] || '')} />
                      <span className="fkb-graph-pop-link-label">{node.label}</span>
                      <em>{edge.label || edge.type}</em>
                    </button>
                  ))}
                </div>
              ) : <p className="fkb-graph-pop-empty">这个节点还没有关联。</p>}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  )
}
