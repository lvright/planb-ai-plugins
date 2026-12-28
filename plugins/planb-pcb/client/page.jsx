/**
 * PCB 工程整页工作台：顶部工具栏（工作区、工程选择、手动路径、视图切换、重载）
 * + 左侧预览画布 + 右侧信息面板；窄容器下面板折到画布下方，由容器查询处理。
 *
 * 工作区优先从当前会话快照取；取不到时保留可编辑输入框，不阻塞手动选工程。
 * 开发期兜底：URL 带 ?mock=1 且宿主握手失败时使用 benchmark 夹具，仅用于界面联调。
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as api from './api.js'
import { Icon } from './icons.jsx'
import { PcbCanvas } from './render/pcb.jsx'
import { useRouting } from './render/route.jsx'
import { SchCanvas } from './render/sch.jsx'
import { ProjectSync } from './render/project-sync.jsx'
import { NativeChecks, useProjectCheck } from './render/native-checks.jsx'
import { SchematicEditor, useSchematicDraft } from './render/schematic-editor.jsx'
import { Pcb3DCanvas } from './render/pcb3d.jsx'
import { SimPanel, SimSide } from './sim.jsx'
import {
  BomPanel,
  ChecksPanel,
  NetsPanel,
  OverviewPanel,
  QuotePanel,
  StackupPanel
} from './panels.jsx'
import {
  baseName,
  dirOfPath,
  fmtBytes,
  fmtNumber,
  isAbsolutePath,
  isPathInside,
  routingStatus
} from './util.js'
import mockModel from '../benchmark/fixtures/model.mock.json'

const EMPTY_PROJECTS = []

const VIEWS = [
  { id: 'pcb', label: 'PCB', icon: 'circuit-board' },
  { id: 'sch', label: '原理图', icon: 'schematic' },
  { id: 'sync', label: '图板核对', icon: 'compare' },
  { id: 'erc', label: 'ERC', icon: 'shield' },
  { id: '3d', label: '3D', icon: 'cube' },
  { id: 'stackup', label: '层叠', icon: 'layers' },
  { id: 'bom', label: 'BOM', icon: 'chip' },
  { id: 'nets', label: '网络', icon: 'waypoints' },
  { id: 'checks', label: '检查', icon: 'shield' },
  { id: 'quote', label: '报价', icon: 'calculator' },
  { id: 'sim', label: '电气测试', icon: 'wave' }
]

const PANEL_TITLES = {
  pcb: '概览',
  sch: '概览',
  '3d': '3D 概览',
  stackup: '层叠',
  bom: 'BOM',
  nets: '网络',
  checks: '检查',
  quote: '报价',
  sim: '电气测试'
}

/** 从 main 槽位 props 里取当前会话工作目录；快照形状缺失时返回空串而不是抛错。 */
export function sessionCwdOf(props) {
  try {
    if (!props || typeof props !== 'object') return ''
    const sessionId = typeof props.sessionId === 'string' ? props.sessionId : ''
    const useSessions = props.useSessions
    if (!sessionId || typeof useSessions !== 'function') return ''
    const snapshot = useSessions((state) => state)
    if (!snapshot || typeof snapshot !== 'object') return ''
    const byId = snapshot.byId
    if (!byId || typeof byId !== 'object') return ''
    const entry = byId[sessionId]
    const cwd = entry && typeof entry.cwd === 'string' ? entry.cwd : ''
    return cwd
  } catch (error) {
    return ''
  }
}

function projectPathOf(project) {
  if (!project || typeof project !== 'object') return ''
  return String(project.proFile || project.boardFile || project.dir || '')
}

function projectOptionLabel(project) {
  const name = String((project && project.name) || baseName(projectPathOf(project)) || '未命名工程')
  const parts = [name]
  if (project && project.hasBoard) parts.push('PCB')
  else if (project && project.hasBoard === false) parts.push('无 PCB')
  if (project && project.hasSchematic) parts.push('原理图')
  if (project && Number(project.sizeBytes) > 0) parts.push(fmtBytes(project.sizeBytes))
  const dir = project && typeof project.dir === 'string' ? project.dir : ''
  const label = parts.join(' · ')
  return dir ? label + ' — ' + dir : label
}

function hasSchematicData(model) {
  const schematic = model && model.schematic
  if (!schematic) return false
  if (Array.isArray(schematic.items) && schematic.items.length > 0) return true
  if (Array.isArray(schematic.symbols) && schematic.symbols.length > 0) return true
  return false
}

function modelSummary(model) {
  const project = (model && model.project) || {}
  const board = model && model.board
  const stats = (board && board.stats) || {}
  const parts = []
  if (project.title || project.name) parts.push(project.title || project.name)
  if (board && board.bbox) parts.push(fmtNumber(board.bbox.w, 2) + ' × ' + fmtNumber(board.bbox.h, 2) + ' mm')
  if (stats.componentCount !== undefined) parts.push(fmtNumber(stats.componentCount, 0) + ' 器件')
  if (stats.nets !== undefined) parts.push(fmtNumber(stats.nets, 0) + ' 网络')
  if (stats.vias !== undefined) parts.push(fmtNumber(stats.vias, 0) + ' 过孔')
  return parts.join(' · ')
}

export function PcbPage(props) {
  const hostProps = props && typeof props === 'object' ? props : {}
  // 预览模式：右侧预览 provider 打开原生工程文件，工程由对话/文件点击决定，页面不再提供工作区与路径输入。
  const previewMode = hostProps.preview === true
  const documentPath = typeof hostProps.documentPath === 'string' ? hostProps.documentPath : ''
  const [workspace, setWorkspace] = useState('')
  const [scan, setScan] = useState({ status: 'idle', projects: EMPTY_PROJECTS, error: '', at: 0 })
  const [activePath, setActivePath] = useState('')
  const [model, setModel] = useState(null)
  const [modelState, setModelState] = useState('idle')
  const [modelError, setModelError] = useState('')
  const [view, setView] = useState('pcb')
  const [highlightNet, setHighlightNet] = useState('')
  const [layerFocus, setLayerFocus] = useState('')
  useEffect(() => setLayerFocus(''), [model])
  const [highlightRefs, setHighlightRefs] = useState([])
  const [issue, setIssue] = useState(null)
  const [level, setLevel] = useState('all')
  const [savedPath, setSavedPath] = useState('')
  const [manualPath, setManualPath] = useState('')
  const [manualError, setManualError] = useState('')
  const [mockActive, setMockActive] = useState(false)

  const workspaceRef = useRef('')
  const activePathRef = useRef('')
  const autoMock = useRef(false)
  const autoPreview = useRef('')
  const lastCwd = useRef('')
  const manualInputRef = useRef(null)
  const requestSeq = useRef(0)
  activePathRef.current = activePath

  const setWorkspaceValue = useCallback((value) => {
    workspaceRef.current = value
    setWorkspace(value)
  }, [])

  const clear = () => {
    setHighlightNet('')
    setHighlightRefs([])
    setIssue(null)
  }
  const route = useRouting(model, (copy) => {
    const file = copy.project.sourceFormat === 'eprj3' ? copy.project.proFile : copy.project.boardFile
    setModel(copy)
    setActivePath(file)
    setWorkspaceValue(dirOfPath(file))
    setSavedPath(baseName(dirOfPath(file)) + '/' + baseName(file))
    setLevel('all')
    clear()
    setView('pcb')
  })
  const checks = route.result?.checks || model?.checks
  const review = () => {
    clear()
    setView('checks')
  }
  const locate = (item) => {
    setLayerFocus('')
    setIssue(item)
    setHighlightNet(item.location.net || '')
    setHighlightRefs([])
    setView('pcb')
  }
  const saveSchematicCopy = useCallback((copy) => {
    const file = copy?.project?.schematicFiles?.[0] || ''
    setModel(copy)
    setActivePath(file)
    activePathRef.current = file
    setWorkspaceValue(dirOfPath(file))
    setSavedPath(baseName(dirOfPath(file)) + '/' + baseName(file) + ' · PCB 未同步')
    setView('sch')
  }, [setWorkspaceValue])
  const schDraft = useSchematicDraft(model, saveSchematicCopy)
  const [ercMarker, setErcMarker] = useState(null)
  useEffect(() => setErcMarker(null), [model])
  const dirty = route.dirty || schDraft.dirty
  const [syncSaving, setSyncSaving] = useState(false)
  const locked = dirty || route.saving || schDraft.saving || syncSaving
  const currentModel = modelState === 'ready' ? model : null
  const project = currentModel?.project
  const erc = useProjectCheck(project, 'erc')
  const nets = useProjectCheck(project, 'network-sync')
  const parts = useProjectCheck(project, 'parts', Boolean(view === 'sync' && !locked && !model?.schematicPages &&
    project?.boardRevision && project.schematicRevision))
  const health = useMemo(() => routingStatus(currentModel, { erc, nets, parts }), [currentModel, erc, nets, parts])
  const canRoute = route.available && !schDraft.dirty && !health.blocked
  const routeLabel = !route.available ? '只读解析' : health.blocked ? '布线暂停' : '可手动布线'
  const saveSync = async (selection) => {
    if (locked) return
    setSyncSaving(true)
    try {
      const { model: copy } = selection ? await api.projectSync(model.project, selection) : await api.nativeCheck(model.project, 'network-sync', false)
      const file = selection?.direction === 'toSchematic' ? copy.project.schematicFiles[0] : copy.project.boardFile
      setModel(copy)
      setActivePath(file)
      activePathRef.current = file
      setWorkspaceValue(dirOfPath(file))
      setSavedPath(baseName(dirOfPath(file)) + '/' + baseName(file) + (selection ? ' · 已同步 ' + selection.refs.length + ' 个器件值，未改动网络' : ' · 已同步网络，请复核 DRC'))
      setLevel('all')
      clear()
    } finally {
      setSyncSaving(false)
    }
  }

  const derivedCwd = sessionCwdOf(hostProps)
  const mockRequested = useMemo(() => {
    try {
      if (typeof window === 'undefined' || !window.location) return false
      const params = new URLSearchParams(window.location.search)
      return params.get('mock') === '1'
    } catch (error) {
      return false
    }
  }, [])

  const activateMock = useCallback(() => {
    const project = (mockModel && mockModel.project) || {}
    const fakeProject = {
      name: project.name || 'demo',
      dir: project.dir || '',
      proFile: project.proFile || '',
      boardFile: project.boardFile || '',
      schematicFiles: Array.isArray(project.schematicFiles) ? project.schematicFiles : [],
      sizeBytes: 0,
      mtimeMs: 0,
      hasBoard: true,
      hasSchematic: true
    }
    setMockActive(true)
    setScan({ status: 'ready', projects: [fakeProject], error: '', at: Date.now() })
    setActivePath(fakeProject.proFile || fakeProject.boardFile || 'mock')
    setModel(mockModel)
    setModelState('ready')
    setModelError('')
    setHighlightNet('')
    setHighlightRefs([])
  }, [])

  const loadProject = useCallback(async (projectPath, workspaceOverride) => {
    const target = String(projectPath || '').trim()
    if (!target) return
    const root = String(workspaceOverride === undefined ? workspaceRef.current : workspaceOverride || '').trim()
    let nextWorkspace = root
    if (!nextWorkspace) nextWorkspace = dirOfPath(target)
    else if (isAbsolutePath(target) && !isPathInside(target, root)) nextWorkspace = dirOfPath(target)
    setActivePath(target)
    activePathRef.current = target
    setSavedPath('')
    setLevel('all')
    setIssue(null)
    setHighlightNet('')
    setHighlightRefs([])
    setModelState('loading')
    setModelError('')
    const seq = requestSeq.current + 1
    requestSeq.current = seq
    try {
      const nextModel = await api.project(target, nextWorkspace)
      if (requestSeq.current !== seq) return
      setMockActive(false)
      setModel(nextModel)
      setModelState('ready')
      setView((current) => {
        if (current !== 'sch') return current
        return hasSchematicData(nextModel) ? current : 'pcb'
      })
    } catch (error) {
      if (requestSeq.current !== seq) return
      if (mockRequested && !mockActive) {
        activateMock()
        return
      }
      setModel(null)
      setModelState('error')
      setModelError(api.describeError(error))
    }
  }, [mockRequested, mockActive, activateMock])

  const runScan = useCallback(async (targetWorkspace) => {
    const root = String(targetWorkspace === undefined ? workspaceRef.current : targetWorkspace || '').trim()
    if (!root) {
      setScan({ status: 'idle', projects: EMPTY_PROJECTS, error: '', at: Date.now() })
      return
    }
    setScan((current) => ({ status: 'loading', projects: current.projects || EMPTY_PROJECTS, error: '', at: current.at }))
    try {
      const data = await api.projects(root)
      const projects = Array.isArray(data.projects) ? data.projects : EMPTY_PROJECTS
      setScan({ status: 'ready', projects, error: '', at: Date.now() })
      if (projects.length === 0) {
        setActivePath('')
        activePathRef.current = ''
        setModel(null)
        setModelState('idle')
        return
      }
      const keep = activePathRef.current
      let target = null
      for (const project of projects) {
        if (projectPathOf(project) === keep) target = project
      }
      if (!target) target = projects[0]
      void loadProject(projectPathOf(target), root)
    } catch (error) {
      if (mockRequested) {
        activateMock()
        return
      }
      setScan({ status: 'error', projects: EMPTY_PROJECTS, error: api.describeError(error), at: Date.now() })
      setModel(null)
      setModelState('idle')
    }
  }, [loadProject, mockRequested, activateMock])

  useEffect(() => {
    if (locked || !derivedCwd || derivedCwd === lastCwd.current) return
    lastCwd.current = derivedCwd
    setWorkspaceValue(derivedCwd)
    void runScan(derivedCwd)
  }, [derivedCwd, runScan, setWorkspaceValue, locked])

  // 预览模式自动加载当前打开的原生文件；换文件（documentPath 变化）时重新解析。
  useEffect(() => {
    if (locked || !previewMode || !documentPath || autoPreview.current === documentPath) return
    autoPreview.current = documentPath
    const dir = dirOfPath(documentPath)
    setWorkspaceValue(dir)
    void loadProject(documentPath, dir)
  }, [previewMode, documentPath, loadProject, setWorkspaceValue, locked])

  useEffect(() => {
    if (!mockRequested || autoMock.current) return
    if (derivedCwd) return
    autoMock.current = true
    activateMock()
  }, [mockRequested, derivedCwd, activateMock])

  const handleRescan = useCallback(() => {
    void runScan(workspaceRef.current)
  }, [runScan])

  const handleReload = useCallback(() => {
    if (mockActive) {
      activateMock()
      return
    }
    if (activePathRef.current) {
      void loadProject(activePathRef.current, workspaceRef.current)
      return
    }
    if (workspaceRef.current.trim()) void runScan(workspaceRef.current)
  }, [loadProject, runScan, mockActive, activateMock])

  const handleSelectProject = useCallback((event) => {
    const value = event.target.value
    if (value) void loadProject(value, workspaceRef.current)
  }, [loadProject])

  const handleWorkspaceChange = useCallback((event) => {
    setWorkspaceValue(event.target.value)
  }, [setWorkspaceValue])

  const focusManualInput = useCallback(() => {
    const input = manualInputRef.current
    if (input && typeof input.focus === 'function') input.focus()
  }, [])

  const handleWorkspaceKeyDown = useCallback((event) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      handleRescan()
    }
  }, [handleRescan])

  const openManual = useCallback(() => {
    const raw = manualPath.trim()
    if (!raw) {
      setManualError('请输入工程路径：.kicad_pro / .kicad_pcb / .kicad_sch / .eprj3，或工程目录。')
      return
    }
    if (!isAbsolutePath(raw) && !workspaceRef.current.trim()) {
      setManualError('请输入绝对路径，或先填写工作区路径后再用相对路径。')
      return
    }
    setManualError('')
    void loadProject(raw, workspaceRef.current)
  }, [manualPath, loadProject])

  const handleManualKeyDown = useCallback((event) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      openManual()
    }
  }, [openManual])

  const toggleRefs = useCallback((refs) => {
    if (!Array.isArray(refs) || refs.length === 0) {
      setHighlightRefs([])
      return
    }
    setHighlightRefs((current) => {
      const same = current.length === refs.length && refs.every((ref) => current.indexOf(ref) >= 0)
      return same ? [] : refs.slice(0, 200)
    })
    setIssue(null)
    setHighlightNet('')
    setView('pcb')
  }, [])

  const toggleNet = useCallback((name) => {
    const next = String(name || '')
    setHighlightNet((current) => (current === next ? '' : next))
    if (next) {
      setIssue(null)
      setHighlightRefs([])
      setView('pcb')
    }
  }, [])

  const handleKeyDown = useCallback((event) => {
    if (event.key !== 'Escape') return
    setIssue(null)
    setHighlightNet('')
    setHighlightRefs([])
  }, [])

  const projectOptions = scan.projects
  const activeKnown = useMemo(() => {
    for (const project of projectOptions) if (projectPathOf(project) === activePath) return true
    return false
  }, [projectOptions, activePath])

  const panelMeta = useMemo(() => {
    if (!model) return ''
    if (view === 'bom') {
      const totals = (model.bom && model.bom.totals) || {}
      return fmtNumber(totals.lines || 0, 0) + ' 行'
    }
    if (view === 'nets') return fmtNumber(Array.isArray(model.nets) ? model.nets.length : 0, 0) + ' 个网络'
    if (view === 'checks') {
      const summary = (model.checks && model.checks.summary) || {}
      return '错误 ' + fmtNumber(summary.error || 0, 0) + ' · 警告 ' + fmtNumber(summary.warn || 0, 0)
    }
    if (view === 'stackup') {
      const layers = model.board && Array.isArray(model.board.layers) ? model.board.layers : []
      return fmtNumber(layers.length, 0) + ' 个图层'
    }
    if (view === 'quote') {
      if (!model.quote) return '暂无报价'
      return '合计 ' + fmtNumber(model.quote.total, 2) + ' ' + String(model.quote.currency || 'CNY')
    }
    return '原生工程'
  }, [model, view])

  const summaryLine = useMemo(() => {
    if (modelState === 'ready' && model) return modelSummary(model)
    if (previewMode) return modelState === 'loading' ? '正在解析工程文件' : ''
    if (scan.status === 'ready') {
      return '工作区 ' + (workspace || '—') + ' · 发现 ' + fmtNumber(scan.projects.length, 0) + ' 个工程'
    }
    if (workspace) return '工作区 ' + workspace
    return '未从会话取得工作区，请手动填写工程目录的绝对路径'
  }, [modelState, model, scan.status, scan.projects.length, workspace])

  const emptyWorkspace = previewMode ? false : !workspace.trim()

  const renderPreview = () => {
    if (previewMode && !documentPath) {
      return (
        <div className="fpcb-state">
          <span className="fpcb-state-icon"><Icon name="alert-circle" size={30} /></span>
          <div className="fpcb-state-title">没有拿到工程文件路径</div>
          <div className="fpcb-state-text">请在工作区文件列表里点击 .kicad_pro / .kicad_pcb / .kicad_sch / .eprj3 文件，或让对话生成后再打开。</div>
        </div>
      )
    }
    if (modelState === 'loading') {
      return (
        <div className="fpcb-state" aria-busy="true">
          <span className="fpcb-spinner" />
          <div className="fpcb-state-title">正在解析工程…</div>
          <div className="fpcb-state-text">{baseName(activePath) || '工程'} 的 PCB、原理图与元数据正在读取。</div>
        </div>
      )
    }
    if (modelState === 'error') {
      return (
        <div className="fpcb-state" role="alert">
          <span className="fpcb-state-icon"><Icon name="alert-circle" size={30} /></span>
          <div className="fpcb-state-title">工程解析失败</div>
          <div className="fpcb-state-text">{modelError}</div>
          <div className="fpcb-state-actions">
            <button type="button" className="fpcb-btn fpcb-btn--primary" onClick={handleReload}>
              <Icon name="refresh" size={14} />
              重试
            </button>
            {previewMode ? null : <button type="button" className="fpcb-btn" onClick={handleRescan}>重新扫描工作区</button>}
          </div>
        </div>
      )
    }
    if (!model) {
      if (scan.status === 'loading') {
        return (
          <div className="fpcb-state" aria-busy="true">
            <span className="fpcb-spinner" />
            <div className="fpcb-state-title">正在扫描工作区…</div>
            <div className="fpcb-state-text">{workspace || '未设置工作区'}</div>
          </div>
        )
      }
      if (scan.status === 'error') {
        return (
          <div className="fpcb-state" role="alert">
            <span className="fpcb-state-icon"><Icon name="alert-circle" size={30} /></span>
            <div className="fpcb-state-title">读取工作区失败</div>
            <div className="fpcb-state-text">{scan.error}</div>
            <div className="fpcb-state-text">确认工作区路径是宿主可访问的绝对路径；插件只读取其中的 .kicad_* 与 .eprj3 工程。</div>
            <div className="fpcb-state-actions">
              <button type="button" className="fpcb-btn fpcb-btn--primary" onClick={handleRescan}>
                <Icon name="refresh" size={14} />
                重新扫描
              </button>
            </div>
          </div>
        )
      }
      if (scan.status === 'ready') {
        return (
          <div className="fpcb-state">
            <span className="fpcb-state-icon"><Icon name="folder" size={30} /></span>
            <div className="fpcb-state-title">工作区里没有发现 PCB 工程</div>
            <div className="fpcb-state-text">把 .kicad_pro（连同同名 .kicad_pcb / .kicad_sch）或 .eprj3 工程放进工作区后点「重新扫描」；也可以在上方直接输入单个工程文件的绝对路径。</div>
            <div className="fpcb-state-actions">
              <button type="button" className="fpcb-btn fpcb-btn--primary" onClick={handleRescan} disabled={emptyWorkspace}>
                <Icon name="refresh" size={14} />
                重新扫描
              </button>
            </div>
          </div>
        )
      }
      return (
        <div className="fpcb-state">
          <span className="fpcb-state-icon"><Icon name="circuit-board" size={30} /></span>
          <div className="fpcb-state-title">选择或载入一个工程</div>
          <div className="fpcb-state-text">
            {emptyWorkspace
              ? '当前会话没有取到工作区路径；先在上方填写工作区绝对路径，或直接输入工程文件绝对路径。'
              : '点上方「重新扫描」扫描工作区里的 .kicad_pro / .eprj3；也可以直接输入单个工程文件的绝对路径。'}
          </div>
          <div className="fpcb-state-actions">
            <button type="button" className="fpcb-btn fpcb-btn--primary" onClick={handleRescan} disabled={emptyWorkspace}>
              <Icon name="refresh" size={14} />
              扫描工作区
            </button>
            <button type="button" className="fpcb-btn" onClick={focusManualInput}>
              输入工程路径
            </button>
          </div>
        </div>
      )
    }
    if (view === 'sch') return (model.project?.schematicRevision || schDraft.page) && !route.dirty
      ? <SchematicEditor key={activePath + ':' + schDraft.pageIndex} model={model} draft={schDraft}
          marker={ercMarker?.page === schDraft.pageIndex ? ercMarker : null} />
      : <SchCanvas model={model} />
    if (view === '3d') return <Pcb3DCanvas model={model} layerFocus={layerFocus} onLayerFocus={setLayerFocus} highlightNet={highlightNet} onHighlightNet={setHighlightNet} />
    if (view === 'sim') return <SimPanel model={model} blocked={Boolean(dirty)} key={activePath + ':' + (model.project?.boardRevision || '')} projectPath={activePath} workspace={workspace} />
    return <PcbCanvas key={activePath} model={model} route={{ ...route, available: canRoute,
      blockReason: route.available && health.blocked ? health.text : '' }} issue={issue}
      layerFocus={layerFocus} onLayerFocus={setLayerFocus} onClear={clear} onReturn={issue?.part ? () => { setIssue(null); setView('bom') } : review} onReview={review} onHighlightNet={setHighlightNet}
      highlightNet={highlightNet} highlightRefs={highlightRefs} />
  }

  const renderPanel = () => {
    if (modelState === 'loading') {
      return (
        <div className="fpcb-panel" aria-busy="true">
          <div className="fpcb-skel-line" style={{ width: '46%' }} />
          <div className="fpcb-skel-line" style={{ width: '82%' }} />
          <div className="fpcb-skel-line" style={{ width: '64%' }} />
          <div className="fpcb-skel-line" style={{ width: '74%' }} />
          <div className="fpcb-skel-line" style={{ width: '52%' }} />
        </div>
      )
    }
    if (!model) {
      return (
        <div className="fpcb-empty-panel">
          <span className="fpcb-empty-panel-icon" aria-hidden="true"><Icon name="info" size={22} /></span>
          <strong>选择工程后显示信息</strong>
          <span>概览、层叠、BOM、网络、检查与报价都在这里展示；当前没有加载中的工程。</span>
        </div>
      )
    }
    if (view === 'stackup') return <StackupPanel model={model} onLayer={(name) => {
      clear()
      setLayerFocus(name)
      setView('pcb')
    }} />
    if (view === 'erc') return <NativeChecks key={activePath} erc check={erc} project={model.project} blocked={locked} onLocate={(item) => {
      const page = Math.max(0, model.schematicPages?.findIndex((entry) => entry.relative === item.file) ?? 0)
      schDraft.choosePage(page)
      setErcMarker({ ...item, page })
      setView('sch')
    }} />
    if (view === 'sync') return <>
      {model.project?.boardRevision && model.project?.nativeRevision && <NativeChecks key={'nets-' + activePath}
        check={nets} project={model.project} blocked={dirty || route.saving || schDraft.saving} saving={syncSaving} onApply={() => saveSync()} />}
      {!model.schematicPages && <ProjectSync key={activePath} check={parts} project={model.project} blocked={dirty || route.saving || schDraft.saving}
      saving={syncSaving} onSave={saveSync} onReload={handleReload} onLocate={(row) => {
        setLayerFocus('')
        setHighlightRefs([row.ref])
        setHighlightNet(row.board)
        setView('pcb')
      }} />}
    </>
    if (view === 'bom') return <BomPanel model={model} highlightRefs={highlightRefs}
      onToggleRefs={(refs) => { setLayerFocus(''); toggleRefs(refs) }}
      onLocate={(ref) => {
        const matches = model.pcb.footprints.filter((part) => part.ref === ref)
        if (!matches.length) return
        clear()
        setLayerFocus('')
        setHighlightRefs([ref])
        if (matches.length === 1) {
          const { x, y, layer, libId } = matches[0]
          setIssue({ title: '物料定位 · ' + ref, detail: libId, location: { x, y, layer }, part: true })
        }
        setView('pcb')
      }} />
    if (view === 'nets') return <NetsPanel model={model} highlightNet={highlightNet} onToggleNet={(net) => { setLayerFocus(''); toggleNet(net) }} />
    if (view === 'checks') return <ChecksPanel model={model} checks={checks} draft={Boolean(route.result?.checks)}
      level={level} setLevel={setLevel} onLocate={locate} />
    if (view === 'quote') return <QuotePanel model={model} projectPath={activePath} workspace={workspace} />
    if (view === 'sim') return <SimSide projectPath={activePath} workspace={workspace} />
    return <OverviewPanel model={model} view={view} />
  }
  // 预览头部：标题 / 文件 / 关键指标 / 检查状态，tab 带计数徽标，和 CNC、注塑模具工作台保持同一视觉语言。
  const modelBoard = model && model.board ? model.board : null
  const modelStats = (modelBoard && modelBoard.stats) || {}
  const modelBbox = modelBoard && modelBoard.bbox ? modelBoard.bbox : null
  const checksSummary = checks?.summary || {}
  const fileTitle = (model && model.project && (model.project.title || model.project.name)) || (model ? '' : baseName(documentPath)) || 'PCB 工程'
  const fileChip = model && model.project ? baseName(model.project.boardFile || model.project.proFile || '') : baseName(documentPath)
  const metaItems = []
  if (modelBbox) metaItems.push({ icon: 'ruler', text: fmtNumber(modelBbox.w, 1) + ' × ' + fmtNumber(modelBbox.h, 1) + ' mm' })
  if (modelBoard) metaItems.push({ icon: 'layers', text: fmtNumber(modelBoard.copperLayerCount, 0) + ' 层 / ' + fmtNumber(modelBoard.thicknessMm, 2) + ' mm' })
  if (modelStats.componentCount !== undefined) metaItems.push({ icon: 'chip', text: fmtNumber(modelStats.componentCount, 0) + ' 器件' })
  if (modelStats.nets !== undefined) metaItems.push({ icon: 'waypoints', text: fmtNumber(modelStats.nets, 0) + ' 网络' })
  if (modelStats.trackLengthMm !== undefined) metaItems.push({ icon: 'route', text: fmtNumber(modelStats.trackLengthMm, 1) + ' mm 走线' })
  const tabCounts = {
    erc: health.ercCount,
    stackup: modelBoard && Array.isArray(modelBoard.layers) ? modelBoard.layers.length : 0,
    bom: (model && model.bom && model.bom.totals && model.bom.totals.lines) || 0,
    nets: model && Array.isArray(model.nets) ? model.nets.length : 0,
    checks: (checksSummary.error || 0) + (checksSummary.warn || 0),
    quote: model && model.quote ? Math.round(Number(model.quote.total) || 0) : 0,
  }
  const tabItems = VIEWS.map((item) => ({ ...item, count: tabCounts[item.id] || 0 }))
  const reportMode = view !== 'pcb' && view !== 'sch' && view !== '3d'
  const checksTone = !currentModel ? 'idle' : route.result?.checks ? checksSummary.error ? 'error' : checksSummary.warn ? 'warn' : 'idle' : health.tone
  const checksText = !currentModel ? modelState === 'loading' ? '解析中' : '等待工程'
    : route.result?.checks ? '草稿 ' + fmtNumber(checksSummary.error, 0) + ' 错误' : health.text
  const openStatus = () => {
    clear()
    setView(dirty ? 'checks' : health.view)
  }

  return (
    <div className="fpcb-root" onKeyDown={handleKeyDown}>
      <header className="fpcb-head">
        <div className="fpcb-emblem" aria-hidden="true"><Icon name="circuit-board" size={18} /></div>
        <div className="fpcb-head-main">
          <div className="fpcb-title-row">
            <h1 className="fpcb-name">{fileTitle}</h1>
            {fileChip ? <span className="fpcb-file-chip">{fileChip}</span> : null}
            {mockActive ? <span className="fpcb-tag is-mock">开发预览 mock</span> : null}
            {currentModel && <span className={'fpcb-tag' + (health.blocked ? ' is-blocked' : '')}>{dirty ? '草稿未保存' : view === 'sch' ? (model.project?.schematicRevision || schDraft.page?.editable) ? '可编辑' : '只读解析' : routeLabel}</span>}
          </div>
          <div className="fpcb-head-meta">
            {metaItems.map((item, index) => (
              <span key={item.icon + index} className="fpcb-head-meta-item">
                {index > 0 ? <span className="fpcb-head-meta-sep" /> : null}
                <Icon name={item.icon} size={12} />
                {item.text}
              </span>
            ))}
            {!metaItems.length ? <span className="fpcb-head-meta-item is-muted">{summaryLine || '等待解析工程文件'}</span> : null}
          </div>
        </div>
        <div className="fpcb-head-side">
          <button type="button" className={'fpcb-status is-' + checksTone} disabled={!currentModel || syncSaving} onClick={openStatus} aria-live="polite">
            <span className="fpcb-status-dot" />
            {checksText}
          </button>
          <button
            type="button"
            className="fpcb-icon-btn"
            onClick={handleReload}
            disabled={locked || modelState === 'loading' || (!activePath && emptyWorkspace)}
            aria-label="重新解析"
            title={dirty ? '请先另存或撤销草稿' : '重新解析'}
          >
            <Icon name="reload" size={14} />
          </button>
        </div>
      </header>

      <nav className="fpcb-tabs" role="tablist" aria-label="工作台视图">
        <div className="fpcb-tabs-rail">
          {tabItems.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              disabled={syncSaving}
              aria-selected={view === item.id}
              className={'fpcb-tab' + (item.id === 'checks' ? ' fpcb-tab-checks' : '') + (view === item.id ? ' is-on' : '')}
              onClick={() => {
                if (item.id !== 'pcb') setIssue(null)
                setView(item.id)
              }}
            >
              <Icon name={item.icon} size={14} />
              <span>{item.label}</span>
              {item.count ? <span className="fpcb-count">{fmtNumber(item.count, 0)}</span> : null}
            </button>
          ))}
        </div>
        <span className="fpcb-tabs-hint">{view === 'sync' ? '图板核对' : view === 'erc' ? '原理图电气检查' : view === 'sim' ? '直流压降估算与 SPICE 分析' : view === 'sch' ? schDraft.page ? model.schematicPages.length + ' 页' : model?.project?.schematicRevision ? '原理图另存副本' : '只读解析' : canRoute ? '布线另存副本' : '只读解析'}</span>
      </nav>
      {savedPath && <div role="status" className="fpcb-board-detail">
        <Icon name="check-circle" size={15} />
        <span>已打开副本 · {savedPath}</span>
        <button className="fpcb-board-tool" type="button" aria-label="关闭保存提示" onClick={() => setSavedPath('')}><Icon name="close" size={14} /></button>
      </div>}

      {reportMode ? (
        <div className="fpcb-report scroll-thin">
          <div className={'fpcb-report-inner' + (view === 'sim' ? ' fpcb-report-inner--wide' : '')}>
            {modelState === 'ready' && model ? (view === 'sim' ? <SimPanel model={model} blocked={Boolean(dirty)} key={activePath + ':' + (model.project?.boardRevision || '')} projectPath={activePath} workspace={workspace} /> : renderPanel()) : renderPreview()}
          </div>
        </div>
      ) : (
        <div className={'fpcb-body' + (view === '3d' ? ' fpcb-body--assembly' : '')}>
          <section className="fpcb-stage" aria-label="工程预览">
            {renderPreview()}
          </section>
          {view !== '3d' && <aside className="fpcb-side" aria-label="信息面板">
            <div className="fpcb-side-head">
              <h2 className="fpcb-side-title">{PANEL_TITLES[view] || '概览'}</h2>
              <span className="fpcb-hint">{panelMeta}</span>
            </div>
            <div className="fpcb-side-body">{renderPanel()}</div>
          </aside>}
        </div>
      )}
    </div>
  )
}

/** 右侧预览 provider 入口：宿主把工程文件路径交进来，工作台只负责解析与展示。 */
export function PcbPreview(props) {
  const source = props && typeof props === 'object' ? props : {}
  const document = source.document && typeof source.document === 'object' ? source.document : null
  const context = source.context && typeof source.context === 'object' ? source.context : null
  // 宿主预览返回的 document.path 是绝对路径；context.path 可能是相对工作区的路径，不能优先用。
  const path = (document && typeof document.path === 'string' ? document.path : '') || (context && typeof context.path === 'string' ? context.path : '')
  return <PcbPage preview documentPath={path} />
}

export default PcbPage
