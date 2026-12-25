import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Icon, Button, IconButton, Select, Empty, Tag, Bar, Modal, formatBytes, formatTime, fromNow } from '../ui.jsx'
import { kb, openInAppPreview, appPreviewSupported } from '../api.js'
import { ChatView } from './chat.jsx'
import { SearchDrawer } from '../drawers/search.jsx'
import { ChunkDrawer } from '../drawers/chunks.jsx'
import { PreviewDrawer } from '../drawers/preview.jsx'
import { ImportDrawer } from '../drawers/import.jsx'
import { GraphView } from './graph.jsx'

const PAGE_SIZES = [10, 20, 50]
/** 可以直接交给 App 右侧查看器的文件类型。 */
const APP_PREVIEW_EXTS = new Set([
  'dxf', 'dwg', 'step', 'stp', 'iges', 'igs', 'stl', 'svg', 'pdf', 'png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp',
  'plc', 'plcproj', 'kicad_pro', 'kicad_pcb', 'kicad_sch', 'eprj3', 'esch2', 'epcb2', 'st', 'il',
])
// 由 build-client.mjs 在构建时注入，用来一眼确认页面加载的是哪一版
const BUILD_STAMP = typeof __KB_BUILD__ === 'undefined' ? '' : __KB_BUILD__

/** 页码序列：页数多时折叠成 1 … 4 5 6 … 12。 */
function pageList(current, total) {
  if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1)
  const out = [1]
  const start = Math.max(2, current - 1)
  const end = Math.min(total - 1, current + 1)
  if (start > 2) out.push('…')
  for (let page = start; page <= end; page += 1) out.push(page)
  if (end < total - 1) out.push('…')
  out.push(total)
  return out
}

/** 图片用真实缩略图，其它类型用类型图标；图片加载失败自动退回图标。 */
function FileThumb({ file, datasetId }) {
  const [failed, setFailed] = useState(false)
  if (file.kind === 'image' && !failed) {
    return (
      <img
        className="fkb-thumb"
        src={kb.thumbUrl(datasetId, file.path)}
        alt=""
        loading="lazy"
        onError={() => setFailed(true)}
      />
    )
  }
  const icon = file.kind === 'drawing' ? 'drawing' : file.kind === 'image' ? 'image' : 'file'
  const tone = file.kind === 'drawing' ? 'is-drawing' : file.kind === 'image' ? 'is-image' : 'is-doc'
  return <span className={'fkb-file-ico ' + tone}><Icon name={icon} size={14} /></span>
}

function Pager({ page, pageCount, pageSize, total, shownFrom, shownTo, onPage, onSize }) {
  if (!total) return null
  return (
    <div className="fkb-pager">
      <span className="fkb-pager-info">
        共 {total} 个文件 · 当前 {shownFrom}-{shownTo}
      </span>
      <div className="fkb-pager-ctrl">
        <Select
          size="xs"
          selectClassName="fkb-pager-size"
          value={pageSize}
          onChange={onSize}
          options={PAGE_SIZES.map((size) => ({ value: size, label: '每页 ' + size }))}
        />
        <span className="fkb-pager-btns">
          <button type="button" className="fkb-pager-btn" disabled={page <= 1} onClick={() => onPage(page - 1)} title="上一页" aria-label="上一页">
            <Icon name="chevronLeft" size={14} />
          </button>
          {pageList(page, pageCount).map((item, index) => (
            item === '…'
              ? <span key={'gap' + index} className="fkb-pager-gap">…</span>
              : (
                <button
                  key={item}
                  type="button"
                  className={'fkb-pager-btn' + (item === page ? ' is-current' : '')}
                  onClick={() => onPage(item)}
                >
                  {item}
                </button>
              )
          ))}
          <button type="button" className="fkb-pager-btn" disabled={page >= pageCount} onClick={() => onPage(page + 1)} title="下一页" aria-label="下一页">
            <Icon name="chevronRight" size={14} />
          </button>
        </span>
      </div>
    </div>
  )
}

export function DetailView({ datasetId, datasets, workspace, onBack, onNotify, onRefreshList }) {
  const [detail, setDetail] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [tab, setTab] = useState('files')
  const [query, setQuery] = useState('')
  const [kind, setKind] = useState('all')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [picked, setPicked] = useState([])
  const [confirmRemove, setConfirmRemove] = useState(false)
  const [removing, setRemoving] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [importOpen, setImportOpen] = useState(false)
  const [chunk, setChunk] = useState({ open: false, path: '', index: null })
  // 点整行 = 分段抽屉；点眼睛 = 预览抽屉。两者互斥，避免叠在一起看着像“都开了”
  const openChunk = (next) => { setPreview({ open: false, path: '' }); setChunk(next) }
  const openPreview = (path) => { setChunk({ open: false, path: '', index: null }); setPreview({ open: true, path }) }
  const openFileInAppPreview = async (file) => {
    if (!file || !file.abs) { onNotify('拿不到文件的绝对路径，无法在右侧预览', 'error'); return }
    const opened = await openInAppPreview(file.abs)
    if (!opened) onNotify('当前环境不支持右侧预览，可用「预览文件」查看文件信息', 'info')
  }
  // 预览抽屉与「分段抽屉」是两份独立状态：预览按钮不会影响行点击 / 搜索命中的分段预览
  const [preview, setPreview] = useState({ open: false, path: '' })
  const [runtime, setRuntime] = useState(null)
  const chatHostRef = useRef(null)
  const [chatHeight, setChatHeight] = useState(0)
  const [groups, setGroups] = useState([])
  const [group, setGroup] = useState('all')
  const [groupOpen, setGroupOpen] = useState(false)
  const [groupForm, setGroupForm] = useState({ parent: '', name: '' })
  const [groupSaving, setGroupSaving] = useState(false)
  const [form, setForm] = useState({ name: '', intro: '', chunkSize: 720, overlap: 120, aiEnabled: true })
  const [saving, setSaving] = useState(false)
  // tab 切换的滚动位置按页签各自记住：切走再切回来不会跳回顶部，也不会横向位移
  const scrollRef = useRef(null)
  const tabOffsets = useRef({ files: 0, train: 0, graph: 0, chat: 0, settings: 0 })

  const switchTab = (next) => {
    if (next === tab) return
    const node = scrollRef.current
    if (node) tabOffsets.current[tab] = node.scrollTop
    setTab(next)
  }

  const load = useCallback(async (silent) => {
    try {
      if (!silent) setLoading(true)
      const data = await kb.dataset(datasetId)
      setDetail(data)
      setError('')
      kb.groups(datasetId)
        .then((result) => setGroups(result.groups || []))
        .catch(() => setGroups([]))
      setForm({
        name: data.dataset.name,
        intro: data.dataset.intro || '',
        chunkSize: (data.dataset.config && data.dataset.config.chunkSize) || 720,
        overlap: (data.dataset.config && data.dataset.config.overlap) || 120,
        aiEnabled: !data.dataset.config || data.dataset.config.aiEnabled !== false,
      })
    } catch (loadError) {
      setError(loadError.message)
    } finally {
      setLoading(false)
    }
  }, [datasetId])

  useEffect(() => {
    setDetail(null)
    setTab('files')
    setQuery('')
    setKind('all')
    setGroup('all')
    setPage(1)
    setPicked([])
    setPreview({ open: false, path: '' })
    tabOffsets.current = { files: 0, chat: 0, settings: 0 }
    load(false)
  }, [load])

  const indexing = Boolean(detail && detail.status && detail.status.indexing)

  useEffect(() => {
    if (!indexing) return undefined
    const timer = setInterval(async () => {
      try {
        const status = await kb.status(datasetId)
        setDetail((previous) => (previous ? { ...previous, status } : previous))
        if (!status.indexing) {
          load(true)
          onRefreshList()
        }
      } catch {
        // 训练中的瞬间错误忽略，下一轮继续。
      }
    }, 900)
    return () => clearInterval(timer)
  }, [indexing, datasetId, load, onRefreshList])

  async function train(force) {
    try {
      await kb.scan(datasetId, force)
      setDetail((previous) => (previous ? { ...previous, status: { ...previous.status, indexing: true, done: 0, total: 0 } } : previous))
      onNotify(force ? '已开始全量重训' : '已开始增量训练')
    } catch (trainError) {
      onNotify(trainError.message, 'error')
    }
  }

  async function saveSettings() {
    setSaving(true)
    try {
      const previousConfig = (detail && detail.dataset && detail.dataset.config) || {}
      const chunkChanged = Number(form.chunkSize) !== (previousConfig.chunkSize || 720)
        || Number(form.overlap) !== (previousConfig.overlap === undefined ? 120 : previousConfig.overlap)
      const aiChanged = Boolean(form.aiEnabled) !== (previousConfig.aiEnabled !== false)
      await kb.update({ id: datasetId, name: form.name, intro: form.intro, config: { chunkSize: Number(form.chunkSize), overlap: Number(form.overlap), aiEnabled: Boolean(form.aiEnabled) } })
      await load(true)
      onRefreshList()
      onNotify('配置已保存' + (chunkChanged || aiChanged ? '，重新训练后生效' : ''))
    } catch (saveError) {
      onNotify(saveError.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  async function removeDataset() {
    try {
      await kb.remove(datasetId)
      onNotify('知识库已删除')
      onRefreshList()
      onBack()
    } catch (removeError) {
      onNotify(removeError.message, 'error')
    }
  }

  async function removePicked() {
    if (!picked.length) return
    setRemoving(true)
    try {
      const result = await kb.removeFiles(datasetId, picked)
      setPicked([])
      setConfirmRemove(false)
      await load(true)
      onRefreshList()
      onNotify('已从知识库移除 ' + result.removed + ' 个文件，磁盘文件未删除')
    } catch (removeError) {
      onNotify(removeError.message, 'error')
    } finally {
      setRemoving(false)
    }
  }

  const files = useMemo(() => {
    const list = (detail && detail.files) || []
    const keyword = query.trim().toLowerCase()
    return list.filter((file) => {
      if (kind === 'doc' || kind === 'drawing' || kind === 'image') {
        if (file.kind !== kind) return false
      } else if (kind.startsWith('ext:')) {
        if (file.ext !== kind.slice(4)) return false
      }
      if (group !== 'all') {
        const dir = file.dir || ''
        if (group === '') {
          if (dir) return false
        } else if (!(dir === group || dir.startsWith(group + '/'))) return false
      }
      if (!keyword) return true
      return (file.name + ' ' + file.path).toLowerCase().includes(keyword)
    })
  }, [detail, query, kind, group])

  /** 类型下拉：全部 / 文档 / 图纸 + 索引里实际出现过的扩展名。 */
  const typeOptions = useMemo(() => {
    const exts = Array.from(new Set(((detail && detail.files) || []).map((file) => file.ext))).sort()
    return [
      { value: 'all', label: '全部类型' },
      { value: 'doc', label: '文档' },
      { value: 'drawing', label: '图纸 / 模型' },
      { value: 'image', label: '图片' },
      ...exts.map((ext) => ({ value: 'ext:' + ext, label: ext.toUpperCase() })),
    ]
  }, [detail])

  /** 分组下拉：资料范围里的真实目录（含深层），末尾是「新建分组」。 */
  const groupOptions = useMemo(() => [
    { value: 'all', label: '全部分组' },
    { value: '', label: '未分组（根目录）' },
    ...groups.map((item) => ({
      value: item.path,
      label: '\u3000'.repeat(Math.max(0, (item.depth || 1) - 1)) + item.name + '（' + (item.count || 0) + '）',
    })),
    { value: '__new__', label: '＋ 新建分组…' },
  ], [groups])

  const pageCount = Math.max(1, Math.ceil(files.length / pageSize))
  const safePage = Math.min(page, pageCount)
  const shownFrom = files.length === 0 ? 0 : (safePage - 1) * pageSize + 1
  const shownTo = Math.min(files.length, safePage * pageSize)
  const pageFiles = useMemo(() => files.slice((safePage - 1) * pageSize, safePage * pageSize), [files, safePage, pageSize])

  const allPicked = pageFiles.length > 0 && pageFiles.every((file) => picked.includes(file.path))
  const toggleAll = () => setPicked((previous) => (allPicked
    ? previous.filter((item) => !pageFiles.some((file) => file.path === item))
    : Array.from(new Set(previous.concat(pageFiles.map((file) => file.path))))))
  const toggleOne = (path) => setPicked((previous) => (
    previous.includes(path) ? previous.filter((item) => item !== path) : previous.concat(path)
  ))

  useEffect(() => { setPage(1); setPicked([]) }, [query, kind, group, pageSize])

  async function createGroup() {
    setGroupSaving(true)
    try {
      const result = await kb.createGroup(datasetId, groupForm.parent, groupForm.name)
      const next = await kb.groups(datasetId)
      setGroups(next.groups || [])
      setGroup(result.path)
      setGroupOpen(false)
      setGroupForm({ parent: '', name: '' })
      onNotify('分组已创建：' + result.name + '（已在工作区建立同名文件夹）')
    } catch (groupError) {
      onNotify(groupError.message, 'error')
    } finally {
      setGroupSaving(false)
    }
  }

  // 页签切换后恢复该页签自己的滚动位置（内容变短时自动夹到可滚动上限）
  useEffect(() => {
    if (tab !== 'settings') return undefined
    let alive = true
    kb.llm()
      .then((result) => { if (alive) setRuntime(result) })
      .catch(() => { if (alive) setRuntime({ present: false, available: false, hostBuild: '' }) })
    return () => { alive = false }
  }, [tab])

  useEffect(() => {
    const node = scrollRef.current
    if (!node) return
    const max = Math.max(0, node.scrollHeight - node.clientHeight)
    node.scrollTop = Math.min(tabOffsets.current[tab] || 0, max)
  }, [tab])

  /**
   * 问答区高度：实测「头部 + 页签」以下还剩多少，再留 12px 内边距；
   * 同时受可视区高度约束，所以永远不会超过一屏。
   */
  useEffect(() => {
    if (tab !== 'chat') return undefined
    const node = scrollRef.current
    const host = chatHostRef.current
    if (!node || !host) return undefined
    const measure = () => {
      const offset = host.getBoundingClientRect().top - node.getBoundingClientRect().top + node.scrollTop
      const available = Math.round(node.clientHeight - offset - 12)
      setChatHeight(Math.max(380, Math.min(available, node.clientHeight)))
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return undefined
    const observer = new ResizeObserver(measure)
    observer.observe(node)
    return () => observer.disconnect()
  }, [tab, loading])
  useEffect(() => { if (page > pageCount) setPage(pageCount) }, [page, pageCount])

  if (loading && !detail) {
    return (
      <div className="fkb-scroll">
        <div className="fkb-page is-detail">
          <div className="fkb-row" style={{ gap: 12, marginBottom: 22 }}>
            <div className="fkb-skel fkb-shimmer" style={{ width: 28, height: 28 }} />
            <div className="fkb-skel fkb-shimmer" style={{ width: 32, height: 32, borderRadius: 9 }} />
            <div style={{ flex: 1 }}>
              <div className="fkb-skel fkb-shimmer" style={{ height: 14, width: 180, marginBottom: 6 }} />
              <div className="fkb-skel fkb-shimmer" style={{ height: 12, width: 260 }} />
            </div>
          </div>
          <div className="fkb-skel-list">{[0, 1, 2, 3].map((key) => <div key={key} className="fkb-skel fkb-shimmer" />)}</div>
        </div>
      </div>
    )
  }

  if (error && !detail) {
    return (
      <div className="fkb-scroll">
        <div className="fkb-page is-detail">
          <div className="fkb-chrome">
            <Button icon="chevronLeft" onClick={onBack}>返回知识库</Button>
          </div>
          <div className="fkb-error"><Icon name="alert" size={15} /><span>{error}</span></div>
        </div>
      </div>
    )
  }

  const dataset = detail.dataset
  const status = detail.status || {}
  const stats = dataset.stats || {}
  const percent = status.total > 0 ? Math.round((status.done / status.total) * 100) : 0
  const roots = dataset.roots || []

  return (
    <div className="fkb-scroll" ref={scrollRef}>
      <div className={'fkb-page is-detail' + (tab === 'files' ? ' is-files' : '')}>
        <header className="fkb-dhead">
          <button type="button" className="fkb-back" onClick={onBack} title="返回知识库列表" aria-label="返回知识库列表">
            <Icon name="chevronLeft" size={16} />
          </button>
          <span className="fkb-dhead-icon"><Icon name="database" size={17} /></span>
          <div className="fkb-dhead-main">
            <div className="fkb-dhead-title">
              <h2 title={dataset.intro ? dataset.intro : dataset.name}>{dataset.name}</h2>
              {indexing
                ? <Tag tone="warn" dot>{status.total ? percent + '%' : '准备中'}</Tag>
                : (stats.files ? <Tag tone="ok" dot>已就绪</Tag> : <Tag>未训练</Tag>)}
            </div>
            <div className="fkb-dhead-sub" title={roots.join('\n')}>
              <span>
                {stats.files || 0} 文件 · {stats.docs || 0} 文档 · {stats.drawings || 0} 图纸{stats.pcbs ? '（含 PCB 工程 ' + stats.pcbs + '）' : ''}{stats.programs ? ' · PLC/CNC 程序 ' + stats.programs : ''} · {stats.chunks || 0} 分段 · {formatBytes(stats.bytes || 0)}
                {' · '}{roots.length} 个资料范围 · 上次训练 {fromNow(dataset.builtAt)}
              </span>
            </div>
          </div>
          <div className="fkb-dhead-actions">
            <Button icon="search" ariaLabel="搜索测试" onClick={() => setSearchOpen(true)} title="检索测试">搜索测试</Button>
            <Button icon="upload" ariaLabel="数据导入" onClick={() => setImportOpen(true)} title="选择资料目录">数据导入</Button>
            <Button icon="play" variant="primary" ariaLabel="开始训练" onClick={() => train(false)} disabled={indexing}>
              {indexing ? '训练中…' : '开始训练'}
            </Button>
          </div>
        </header>

        {indexing ? (
          <div className="fkb-trainrow">
            <span className="fkb-train-pct">{percent}%</span>
            <Bar value={status.done} max={status.total || status.done || 1} />
            <span className="fkb-trainfile" title={status.current}>
              {status.done}/{status.total || '?'} · {status.current || '扫描目录…'}
            </span>
          </div>
        ) : null}

        {status.error ? (
          <div className="fkb-notice fkb-notice-danger"><Icon name="alert" size={15} /><span>上次训练失败：{status.error}</span></div>
        ) : null}

        {!indexing && stats.files === 0 ? (
          <div className="fkb-notice">
            <Icon name="info" size={15} />
            <span>这个库还没有训练。用「数据导入」选好图纸与工艺文件目录，再开始训练。</span>
          </div>
        ) : null}

        <div className="fkb-tabs" role="tablist">
          <button type="button" role="tab" aria-selected={tab === 'files'} className={'fkb-tab' + (tab === 'files' ? ' is-active' : '')} onClick={() => switchTab('files')}>
            文件列表
          </button>
          <button type="button" role="tab" aria-selected={tab === 'train'} className={'fkb-tab' + (tab === 'train' ? ' is-active' : '')} onClick={() => switchTab('train')}>
            训练
            {indexing ? <span className="fkb-tab-dot" /> : null}
          </button>
          <button type="button" role="tab" aria-selected={tab === 'graph'} className={'fkb-tab' + (tab === 'graph' ? ' is-active' : '')} onClick={() => switchTab('graph')}>
            图谱
          </button>
          <button type="button" role="tab" aria-selected={tab === 'chat'} className={'fkb-tab' + (tab === 'chat' ? ' is-active' : '')} onClick={() => switchTab('chat')}>
            问答测试
          </button>
          <button type="button" role="tab" aria-selected={tab === 'settings'} className={'fkb-tab' + (tab === 'settings' ? ' is-active' : '')} onClick={() => switchTab('settings')}>
            设置
          </button>
        </div>

        {tab === 'files' ? (
          <>
            <div className={'fkb-toolbar' + (picked.length ? ' is-selecting' : '')}>
              <div className="fkb-input-wrap fkb-grow">
                <Icon name="search" size={14} />
                <input
                  className="fkb-input"
                  placeholder="搜索文件名或路径"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  aria-label="搜索文件名或路径"
                />
              </div>
              <Select
                size="md"
                ariaLabel="文件分组"
                value={group}
                onChange={(value) => {
                  if (value === '__new__') {
                    setGroupForm({ parent: group === 'all' ? '' : group, name: '' })
                    setGroupOpen(true)
                    return
                  }
                  setGroup(value)
                }}
                options={groupOptions}
              />
              <Select
                size="md"
                ariaLabel="文件类型"
                value={kind}
                onChange={setKind}
                options={typeOptions}
              />
              {picked.length ? (
                <div className="fkb-selbar">
                  <span className="fkb-selbar-count">已选 {picked.length}</span>
                  <button type="button" className="fkb-link" onClick={() => setPicked([])}>取消</button>
                  <Button variant="danger" icon="trash" onClick={() => setConfirmRemove(true)}>移除</Button>
                </div>
              ) : null}
            </div>

            {files.length === 0 ? (
              <Empty
                icon="file"
                title={stats.files ? '没有匹配的文件' : '还没有文件'}
                desc={stats.files ? '换个关键词或类型筛选。' : '通过「数据导入」选择工艺文件与图纸所在目录，然后开始训练。'}
                action={<Button variant="primary" icon="upload" onClick={() => setImportOpen(true)}>数据导入</Button>}
              />
            ) : (
              <>
                <div className="fkb-table">
                  <div className="fkb-tr fkb-tr-head">
                    <span className="fkb-check-cell">
                      <input
                        className="fkb-check"
                        type="checkbox"
                        checked={allPicked}
                        onChange={toggleAll}
                        aria-label="全选当前页文件"
                      />
                    </span>
                    <span>文件名</span>
                    <span>分组</span>
                    <span>类型</span>
                    <span>大小</span>
                    <span>分段</span>
                    <span>更新时间</span>
                    <span />
                  </div>
                  {pageFiles.map((file) => (
                    <div
                      key={file.path}
                      className="fkb-tr fkb-tr-body"
                      role="button"
                      tabIndex={0}
                      onClick={(event) => {
                        // 行点击 = 分段抽屉；但点在「勾选框 / 操作区」上必须放行，
                        // 不能靠子元素的 stopPropagation 兜底（漏一次就会把预览覆盖回分段）
                        const node = event.target
                        if (node && node.closest && (node.closest('.fkb-check-cell') || node.closest('.fkb-row-actions'))) return
                        openChunk({ open: true, path: file.path, index: null })
                      }}
                      onKeyDown={(event) => { if (event.key === 'Enter') openChunk({ open: true, path: file.path, index: null }) }}
                    >
                      <div
                        className="fkb-check-cell"
                        onClick={(event) => event.stopPropagation()}
                        onKeyDown={(event) => event.stopPropagation()}
                      >
                        <input
                          className="fkb-check"
                          type="checkbox"
                          checked={picked.includes(file.path)}
                          onChange={() => toggleOne(file.path)}
                          aria-label={'选择 ' + file.name}
                        />
                      </div>
                      <div className="fkb-file-cell">
                        <FileThumb file={file} datasetId={dataset.id} />
                        <span className="fkb-file-name">
                          <strong title={file.path}>{file.name}</strong>
                        </span>
                      </div>
                      <span
                        className={'fkb-cell-group' + (file.dir ? '' : ' is-root')}
                        title={file.dir ? '分组：' + file.dir : '未分组（资料根目录）'}
                      >
                        <Icon name="folder" size={11} />
                        <span>{file.dir || '未分组'}</span>
                      </span>
                      <div className="fkb-cell-tags">
                        <Tag tone={file.kind === 'drawing' ? 'drawing' : 'doc'}>{file.ext.toUpperCase()}</Tag>
                        {file.confidence === 'low' ? <Tag tone="warn">低置信</Tag> : null}
                      </div>
                      <span className="fkb-cell-muted">{formatBytes(file.size)}</span>
                      <span className="fkb-cell-muted">{file.chunks}</span>
                      <span className="fkb-cell-muted">{formatTime(file.mtime)}</span>
                      <div className="fkb-row-actions">
                        {appPreviewSupported() && APP_PREVIEW_EXTS.has(file.ext) && file.abs ? (
                          <IconButton
                            size="xs"
                            icon="external"
                            title="在右侧打开图纸预览"
                            onPointerDown={(event) => event.stopPropagation()}
                            onClick={(event) => {
                              if (event && event.stopPropagation) event.stopPropagation()
                              void openFileInAppPreview(file)
                            }}
                          />
                        ) : null}
                        <IconButton
                          size="xs"
                          icon="eye"
                          title="预览文件"
                          onPointerDown={(event) => event.stopPropagation()}
                          onClick={(event) => {
                            if (event && event.stopPropagation) event.stopPropagation()
                            openPreview(file.path)
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
                <Pager
                  page={safePage}
                  pageCount={pageCount}
                  pageSize={pageSize}
                  total={files.length}
                  shownFrom={shownFrom}
                  shownTo={shownTo}
                  onPage={setPage}
                  onSize={setPageSize}
                />
              </>
            )}
          </>
        ) : null}

        {tab === 'train' ? (
          <TrainPanel status={status} stats={stats} dataset={dataset} onTrain={train} />
        ) : null}

        {tab === 'graph' ? (
          <GraphView datasetId={datasetId} onOpenFile={(path) => openPreview(path)} onNotify={onNotify} />
        ) : null}

        {tab === 'chat' ? (
          <div
            className="fkb-chat-host"
            ref={chatHostRef}
            style={chatHeight ? { '--fkb-chat-h': chatHeight + 'px' } : undefined}
          >
            <ChatView
              dataset={dataset}
              onNotify={onNotify}
              onOpenFile={(path, index) => openChunk({ open: true, path, index })}
            />
          </div>
        ) : null}

        {tab === 'settings' ? (
          <>
            <div className="fkb-panel">
              <div className="fkb-panel-head">
                <div className="fkb-panel-title">基本信息</div>
                <div className="fkb-panel-desc">名称与简介会显示在列表卡片上</div>
              </div>
              <div className="fkb-form-grid">
                <div className="fkb-field">
                  <span className="fkb-field-label">名称</span>
                  <input className="fkb-input" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
                </div>
                <div className="fkb-field">
                  <span className="fkb-field-label">资料范围</span>
                  <input className="fkb-input" value={roots.join('; ')} readOnly />
                </div>
              </div>
              <div className="fkb-field">
                <span className="fkb-field-label">简介</span>
                <textarea className="fkb-textarea" rows={2} value={form.intro} onChange={(event) => setForm({ ...form, intro: event.target.value })} />
              </div>
            </div>

            <div className="fkb-panel">
              <div className="fkb-panel-head">
                <div className="fkb-panel-title">分块配置</div>
                <div className="fkb-panel-desc">默认 720 / 120 适合工艺文档与图纸文字</div>
              </div>
              <div className="fkb-form-grid">
                <div className="fkb-field">
                  <span className="fkb-field-label">分段长度（字）</span>
                  <input className="fkb-input" type="number" min={200} max={2400} value={form.chunkSize} onChange={(event) => setForm({ ...form, chunkSize: event.target.value })} />
                </div>
                <div className="fkb-field">
                  <span className="fkb-field-label">重叠（字）</span>
                  <input className="fkb-input" type="number" min={0} max={600} value={form.overlap} onChange={(event) => setForm({ ...form, overlap: event.target.value })} />
                </div>
              </div>
              <div className="fkb-field-hint">改动分段长度后需要重新训练才会生效。</div>
              <div className="fkb-panel-foot">
                <Button variant="primary" onClick={saveSettings} disabled={saving}>{saving ? '保存中…' : '保存配置'}</Button>
                <Button icon="rotate" onClick={() => train(true)} disabled={indexing}>全量重训</Button>
              </div>
            </div>

            <div className="fkb-panel">
              <div className="fkb-panel-head">
                <div className="fkb-panel-title">AI 内容分析</div>
                <div className="fkb-panel-desc">训练时让模型按格式判断资料类型、抽取要点并生成语义分段，图片/PDF 首页可结合视觉模型识图</div>
              </div>
              <label className="fkb-row" style={{ fontSize: 14, color: 'var(--ink-2)', cursor: 'pointer' }}>
                <input
                  className="fkb-check"
                  type="checkbox"
                  checked={Boolean(form.aiEnabled)}
                  onChange={(event) => setForm({ ...form, aiEnabled: event.target.checked })}
                />
                训练时用 AI 模型分析识别内容
              </label>
              <div className="fkb-field-hint">
                {!runtime
                  ? '正在检查模型状态…'
                  : runtime.available
                    ? '模型可用：图纸、3D 模型、图片与文档会按各自格式分析后再分切存储；普通截图/图标会被标记为非制造资料。' + (runtime.vision ? '图形分析模型：' + runtime.vision.name + '（图片与 PDF 首页会附带图像）。' : '当前未找到支持图片输入的模型，图片/PDF 只做 OCR 与文字分析。')
                    : '当前没有可用模型（' + (runtime.present ? '未配置 API Key' : '宿主未提供模型服务') + '），开启后也会自动回退到规则抽取；改动后需要重新训练。'}
              </div>
            </div>

            <div className="fkb-danger">
              <div className="fkb-danger-text">
                <span className="fkb-danger-title">删除这个知识库</span>
                <span className="fkb-danger-desc">索引与分段会一并清除，不可恢复；磁盘上的原始文件不受影响。</span>
              </div>
              <Button variant="danger" size="sm" icon="trash" onClick={removeDataset}>删除</Button>
            </div>

            <div className="fkb-build">
              <span>客户端 {BUILD_STAMP || '未知'}</span>
              <span className="fkb-build-sep">·</span>
              <span>服务端 {runtime ? runtime.hostBuild || '未知' : '…'}</span>
              <span className="fkb-build-sep">·</span>
              <span className={runtime && runtime.available ? 'fkb-build-ok' : 'fkb-build-warn'}>
                模型 {!runtime ? '…' : runtime.available ? '可用' : runtime.present ? '未配置 API Key' : '未提供'}
              </span>
            </div>
          </>
        ) : null}
      </div>

      <Modal
        open={confirmRemove}
        title="从知识库移除文件"
        onClose={() => setConfirmRemove(false)}
        footer={(
          <>
            <Button onClick={() => setConfirmRemove(false)}>取消</Button>
            <Button variant="danger" onClick={removePicked} disabled={removing}>
              {removing ? '移除中…' : '移除 ' + picked.length + ' 个文件'}
            </Button>
          </>
        )}
      >
        <p className="fkb-modal-note">
          将把这 {picked.length} 个文件从索引里移除，并加入排除列表：之后的增量训练也不会再收回来。
          <strong>磁盘上的原始图纸和文档不会被删除。</strong>
        </p>
        <ul className="fkb-remove-list">
          {picked.slice(0, 8).map((path) => <li key={path} title={path}>{path}</li>)}
          {picked.length > 8 ? <li>…还有 {picked.length - 8} 个</li> : null}
        </ul>
      </Modal>

      <Modal
        open={groupOpen}
        title="新建分组"
        onClose={() => setGroupOpen(false)}
        footer={(
          <>
            <Button onClick={() => setGroupOpen(false)}>取消</Button>
            <Button variant="primary" onClick={createGroup} disabled={groupSaving || !groupForm.name.trim()}>
              {groupSaving ? '创建中…' : '创建分组'}
            </Button>
          </>
        )}
      >
        <p className="fkb-modal-note">
          分组就是工作区里的真实文件夹：创建后可以直接在系统里往里放图纸和文档，训练时会被收录。
        </p>
        <div className="fkb-field">
          <span className="fkb-field-label">上级目录</span>
          <Select
            size="md"
            ariaLabel="上级目录"
            value={groupForm.parent}
            onChange={(value) => setGroupForm({ ...groupForm, parent: value })}
            options={[{ value: '', label: '资料范围根目录' }, ...groups.map((item) => ({
              value: item.path,
              label: '\u3000'.repeat(Math.max(0, (item.depth || 1) - 1)) + item.name,
            }))]}
          />
        </div>
        <div className="fkb-field">
          <span className="fkb-field-label">分组名称</span>
          <input
            className="fkb-input"
            placeholder="例如：钣金图纸"
            value={groupForm.name}
            onChange={(event) => setGroupForm({ ...groupForm, name: event.target.value })}
            aria-label="分组名称"
            autoFocus
          />
        </div>
      </Modal>

      <SearchDrawer
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        datasets={datasets}
        currentId={dataset.id}
        onOpenFile={(id, path, index) => openChunk({ open: true, path, index, datasetId: id })}
      />
      <ImportDrawer
        open={importOpen}
        onClose={() => setImportOpen(false)}
        dataset={dataset}
        workspace={workspace}
        onNotify={onNotify}
        onDone={() => { load(true); onRefreshList() }}
      />
      <ChunkDrawer
        open={chunk.open}
        datasetId={chunk.datasetId || dataset.id}
        filePath={chunk.path}
        focusIndex={chunk.index}
        onClose={() => setChunk({ open: false, path: '', index: null })}
      />
      <PreviewDrawer
        open={preview.open}
        datasetId={dataset.id}
        filePath={preview.path}
        onNotify={onNotify}
        onChanged={() => {
          load(true)
          onRefreshList()
          kb.groups(datasetId).then((result) => setGroups(result.groups || [])).catch(() => {})
        }}
        onClose={() => setPreview({ open: false, path: '' })}
      />
    </div>
  )
}

/** 训练面板：进度、阶段、日志、上次结果都放在这里，训练本身在宿主后台跑。 */
const SKIP_REASON_LABELS = {
  tooLarge: '超过单文件大小上限',
  tooMany: '超过单库文件数量上限',
  unreadable: '读不到目录',
  empty: '空文件',
  unsupported: '格式不支持',
}

function skipReasonText(stats) {
  const reasons = (stats && stats.skippedReasons) || {}
  return Object.entries(reasons)
    .filter(([, count]) => Number(count) > 0)
    .map(([key, count]) => (SKIP_REASON_LABELS[key] || key) + ' ' + count)
    .join('、')
}

function TrainPanel({ status, stats, dataset, onTrain }) {
  const running = Boolean(status && status.indexing)
  const total = Number(status && status.total) || 0
  const done = Number(status && status.done) || 0
  const percent = total ? Math.min(100, Math.round((done / total) * 100)) : 0
  const logs = (status && status.logs) || []
  const elapsed = running && status.startedAt ? Math.max(0, Math.round((Date.now() - status.startedAt) / 1000)) : 0
  return (
    <div className="fkb-trainpanel">
      <div className="fkb-panel">
        <div className="fkb-panel-head">
          <div className="fkb-panel-title">训练任务</div>
          <div className="fkb-panel-desc">训练在宿主后台运行：可以切页签、看文件、关掉抽屉，回来还能接着看进度。</div>
        </div>
        {running ? (
          <>
            <div className="fkb-train-now">
              <span className="fkb-train-pct">{total ? percent + '%' : '准备中'}</span>
              <Bar value={done} max={total || 1} />
            </div>
            <div className="fkb-train-meta">
              {status.phase || '处理中'} · {done}/{total || '?'} · 当前 {status.current || '扫描目录…'}
              {elapsed ? ' · 已用 ' + elapsed + 's' : ''}
              {status.force ? ' · 本次为全量重训' : ''}
            </div>
          </>
        ) : (
          <div className="fkb-train-meta">
            {status && status.error ? '上次训练失败：' + status.error : '当前没有运行中的训练。'}
          </div>
        )}
        <div className="fkb-train-actions">
          <Button icon="play" variant="primary" onClick={() => onTrain(false)} disabled={running}>开始训练</Button>
          <Button icon="rotate" onClick={() => onTrain(true)} disabled={running}>全量重训</Button>
        </div>
      </div>

      <div className="fkb-panel">
        <div className="fkb-panel-head">
          <div className="fkb-panel-title">训练日志</div>
          <div className="fkb-panel-desc">最近 {logs.length} 条，最新的在最上面。</div>
        </div>
        {logs.length ? (
          <div className="fkb-train-log">
            {logs.slice().reverse().map((item, index) => (
              <div key={index} className="fkb-train-line">
                <span className="fkb-train-time">{formatTime(item.at)}</span>
                <span title={item.text}>{item.text}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="fkb-panel-desc">还没有日志。开始一次训练就能看到每个文件的处理过程。</div>
        )}
      </div>

      <div className="fkb-panel">
        <div className="fkb-panel-title">上次训练结果</div>
        <div className="fkb-kv">
          <span>完成时间</span><strong>{dataset.builtAt ? formatTime(dataset.builtAt) : '未训练'}</strong>
          <span>用时</span><strong>{status && status.durationMs ? Math.max(1, Math.round(status.durationMs / 1000)) + ' 秒' : '—'}</strong>
          <span>收录文件</span><strong>{stats.files || 0}</strong>
          <span>生成分段</span><strong>{stats.chunks || 0}</strong>
          <span>图谱节点</span><strong>{stats.graphNodes || 0}</strong>
          <span>图谱关系</span><strong>{stats.graphEdges || 0}</strong>
          <span>跳过文件</span><strong>{stats.skipped || 0}</strong>
          {skipReasonText(stats) ? (<><span>跳过原因</span><strong>{skipReasonText(stats)}</strong></>) : null}
        </div>
        {stats.skippedLarge && stats.skippedLarge.length ? (
          <div className="fkb-panel-desc" style={{ marginTop: 8 }}>
            超过大小上限未入索引：{stats.skippedLarge.map((item) => item.name + '（' + item.sizeMb + ' MB）').join('、')}。
            可在 CAD 里另存小体积版本，或把这类大图纸单独建一个知识库。
          </div>
        ) : null}
      </div>
    </div>
  )
}
