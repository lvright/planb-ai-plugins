import React, { useEffect, useMemo, useState } from 'react'
import { Icon, Button, IconButton, Empty, Modal, Field, Tag, Select, fromNow } from '../ui.jsx'
import { kb, pickNativeFolders } from '../api.js'

function DatasetCard({ dataset, onOpen, onEdit, onDelete }) {
  const [menu, setMenu] = useState(false)
  const stats = dataset.stats || {}
  const status = dataset.status || {}
  const percent = status.total > 0 ? Math.round((status.done / status.total) * 100) : 0
  const indexing = Boolean(status.indexing)
  return (
    <div
      className="fkb-card"
      role="button"
      tabIndex={0}
      onClick={() => onOpen(dataset.id)}
      onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onOpen(dataset.id) } }}
    >
      <div className="fkb-card-top">
        <span className="fkb-card-icon"><Icon name="database" size={17} /></span>
        <IconButton
          size="sm"
          icon="more"
          title="更多操作"
          onClick={(event) => { event.stopPropagation(); setMenu((value) => !value) }}
        />
      </div>

      <div className="fkb-card-name">
        <span className="fkb-card-title" title={dataset.name}>{dataset.name}</span>
        {indexing
          ? <Tag tone="warn" dot>{percent ? percent + '%' : '准备中'}</Tag>
          : stats.files
            ? <Tag tone="ok" dot>已就绪</Tag>
            : <Tag>未训练</Tag>}
      </div>

      <div className="fkb-card-intro">{dataset.intro || '还没有简介。点进来导入图纸与工艺文件，就能检索和问答了。'}</div>

      {indexing ? (
        <div className="fkb-bar"><i className="fkb-bar-fill" style={{ width: percent + '%' }} /></div>
      ) : null}

      <div className="fkb-card-foot">
        <span>{stats.files || 0} 文件 · {stats.chunks || 0} 分段</span>
        <span>{fromNow(dataset.builtAt)}</span>
      </div>

      {menu ? (
        <>
          <div
            style={{ position: 'fixed', inset: 0, zIndex: 15 }}
            onClick={(event) => { event.stopPropagation(); setMenu(false) }}
          />
          <div className="fkb-card-menu" onClick={(event) => event.stopPropagation()}>
            <button type="button" className="fkb-pop" onClick={() => { setMenu(false); onEdit(dataset) }}>
              <Icon name="pencil" size={14} />编辑信息
            </button>
            <button type="button" className="fkb-pop is-danger" onClick={() => { setMenu(false); onDelete(dataset) }}>
              <Icon name="trash" size={14} />删除知识库
            </button>
          </div>
        </>
      ) : null}
    </div>
  )
}

/** 目录选择弹窗：只列目录，用于给知识库选择资料目录。可输入任意本地绝对路径。 */
function DirPicker({ open, start, home, onClose, onPick }) {
  const [dir, setDir] = useState('')
  const [jump, setJump] = useState('')
  const [listing, setListing] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    setDir(start || home || '')
    setJump('')
    setListing(null)
    setError('')
  }, [open, start, home])

  useEffect(() => {
    if (!open || !dir) return undefined
    let alive = true
    setLoading(true)
    setError('')
    kb.browse(dir)
      .then((result) => { if (alive) setListing(result) })
      .catch((browseError) => { if (alive) { setError(browseError.message); setListing(null) } })
      .finally(() => { if (alive) setLoading(false) })
    return () => { alive = false }
  }, [open, dir])

  const dirs = listing ? listing.items.filter((item) => item.type === 'dir') : []
  return (
    <Modal
      open={open}
      title="选择资料目录"
      onClose={onClose}
      footer={(
        <>
          <Button onClick={onClose}>取消</Button>
          <Button variant="primary" icon="check" onClick={() => onPick(listing ? listing.dir : dir)} disabled={!listing}>
            关联此目录
          </Button>
        </>
      )}
    >
      <div className="fkb-row" style={{ marginBottom: 8 }}>
        <input
          className="fkb-input"
          placeholder="输入任意本地目录的绝对路径（支持 ~），回车打开"
          aria-label="输入目录路径"
          value={jump}
          onChange={(event) => setJump(event.target.value)}
          onKeyDown={(event) => { if (event.key === 'Enter' && jump.trim()) setDir(jump.trim()) }}
        />
        <Button size="sm" icon="chevronRight" onClick={() => { if (jump.trim()) setDir(jump.trim()) }}>打开</Button>
      </div>
      <div className="fkb-browser">
        <div className="fkb-browser-head">
          <IconButton
            size="sm"
            icon="chevronLeft"
            title="上一级"
            disabled={!listing || !listing.parent}
            onClick={() => { if (listing && listing.parent) setDir(listing.parent) }}
          />
          <span className="fkb-browser-path" title={dir}>{dir}</span>
          <Button size="sm" variant="ghost" icon="database" onClick={() => home && setDir(home)} disabled={!home}>工作区</Button>
        </div>
        <div className="fkb-browser-list">
          {loading ? <div className="fkb-browser-empty">读取中…</div> : null}
          {!loading && error ? <div className="fkb-browser-empty">{error}</div> : null}
          {!loading && !error && listing && dirs.length === 0 ? (
            <div className="fkb-browser-empty">这个目录下没有子目录，直接点「关联此目录」即可。</div>
          ) : null}
          {!loading && !error ? dirs.map((item) => (
            <div key={item.path} className="fkb-browser-row is-dir" onClick={() => setDir(item.path)}>
              <Icon name="folder" size={14} />
              <span className="fkb-browser-name" title={item.name}>{item.name}</span>
              <span className="fkb-browser-meta">{item.items} 项</span>
              <Icon name="chevronRight" size={13} />
            </div>
          )) : null}
        </div>
      </div>
    </Modal>
  )
}

function shortRoot(workspace) {
  const text = String(workspace || '')
  if (!text) return ''
  const parts = text.split('/').filter(Boolean)
  return parts.length <= 2 ? text : '…/' + parts.slice(-2).join('/')
}

export function ListView({ state, loading, error, onOpen, onRefresh, onNotify }) {
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState(null) // 正在编辑的库：{id?, name, intro, root}
  const [removing, setRemoving] = useState(null)
  const [picker, setPicker] = useState(false)
  const [busy, setBusy] = useState(false)

  /** 「资料目录」候选：当前工作区 + 已有知识库用过的资料范围。 */
  const workspaceOptions = useMemo(() => {
    const out = []
    const push = (value, label) => {
      if (value && !out.some((item) => item.value === value)) out.push({ value, label })
    }
    const ws = state && state.workspace
    if (ws) push(ws, '当前工作区 · ' + shortRoot(ws))
    for (const item of (state && state.datasets) || []) {
      for (const root of item.roots || []) push(root, shortRoot(root))
    }
    return out
  }, [state])

  // 选了工作区外的新目录后，<select> 里必须补上这个选项，否则显示会退回「当前工作区」。
  const editingRootOptions = useMemo(() => {
    const current = editing && editing.root
    if (current && !workspaceOptions.some((item) => item.value === current)) {
      return [{ value: current, label: shortRoot(current) + ' · 自定义目录' }, ...workspaceOptions]
    }
    return workspaceOptions.length ? workspaceOptions : [{ value: '', label: '当前工作区' }]
  }, [editing, workspaceOptions])

  const openCreate = () => setEditing({ name: '', intro: '', root: (state && state.workspace) || '' })

  async function pickNativeFolder() {
    try {
      const folders = await pickNativeFolders()
      if (!folders.length) return
      setEditing((previous) => (previous ? { ...previous, root: folders[0] } : previous))
      if (folders.length > 1) onNotify('已选 ' + folders.length + ' 个目录，这里使用第一个：' + folders[0])
    } catch (error) {
      onNotify(error.message || String(error), 'error')
    }
  }

  const datasets = useMemo(() => {
    const list = (state && state.datasets) || []
    const keyword = query.trim().toLowerCase()
    if (!keyword) return list
    return list.filter((item) => (item.name + ' ' + (item.intro || '')).toLowerCase().includes(keyword))
  }, [state, query])

  const all = (state && state.datasets) || []
  const indexing = all.filter((item) => item.status && item.status.indexing).length

  async function submitEdit() {
    const name = (editing.name || '').trim()
    if (!name) { onNotify('请填写知识库名称', 'error'); return }
    setBusy(true)
    try {
      if (editing.id) {
        await kb.update({ id: editing.id, name, intro: editing.intro })
        onNotify('已保存知识库信息')
      } else {
        const created = await kb.create({ name, intro: editing.intro, roots: editing.root ? [editing.root] : undefined })
        kb.scan(created.dataset.id, false).catch(() => {})
        onNotify('已创建知识库，正在后台训练')
        onRefresh()
        setEditing(null)
        setBusy(false)
        onOpen(created.dataset.id)
        return
      }
      setEditing(null)
      onRefresh()
    } catch (submitError) {
      onNotify(submitError.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  async function submitRemove() {
    if (!removing) return
    setBusy(true)
    try {
      await kb.remove(removing.id)
      onNotify('已删除知识库「' + removing.name + '」')
      setRemoving(null)
      onRefresh()
    } catch (removeError) {
      onNotify(removeError.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="fkb-scroll">
      <div className="fkb-page">
        {/** 宿主 TopBar 已显示页面名，这里只保留一行上下文说明 + 操作。 */}
        <div className="fkb-chrome">
          <div className="fkb-chrome-main">
            <Icon name="database" size={16} />
            <span className="fkb-chrome-title">本地索引</span>
            <span className="fkb-chrome-note" title={state && state.workspace ? state.workspace : ''}>
              {all.length ? all.length + ' 个知识库' : '还没有知识库'}
              {indexing ? '，' + indexing + ' 个训练中' : ''}
              {state && state.workspace ? ' · ' + shortRoot(state.workspace) : ''}
            </span>
          </div>
          <div className="fkb-chrome-tools">
            <div className="fkb-input-wrap fkb-list-search">
              <Icon name="search" size={14} />
              <input
                className="fkb-input"
                placeholder="筛选知识库"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                aria-label="筛选知识库"
              />
            </div>
          </div>
        </div>

        {error ? <div className="fkb-error"><Icon name="alert" size={15} /><span>{error}</span></div> : null}

        {loading && !state ? (
          <div className="fkb-grid">
            {[0, 1, 2].map((key) => <div key={key} className="fkb-skel fkb-shimmer" style={{ height: 150, borderRadius: 12 }} />)}
          </div>
        ) : datasets.length === 0 ? (
          <Empty
            icon="database"
            title={query ? '没有匹配的知识库' : '还没有知识库'}
            desc={query
              ? '换个关键词试试，或清空筛选查看全部知识库。'
              : '新建一个知识库，把工作区里的工艺文档、STEP/DXF 等图纸导进去，就能在页面里检索和问答。'}
            action={<Button variant="primary" icon="plus" onClick={openCreate}>新建知识库</Button>}
          />
        ) : (
          <div className="fkb-grid">
            {datasets.map((dataset) => (
              <DatasetCard
                key={dataset.id}
                dataset={dataset}
                onOpen={onOpen}
                onEdit={(item) => setEditing({ id: item.id, name: item.name, intro: item.intro || '' })}
                onDelete={(item) => setRemoving(item)}
              />
            ))}
            <button type="button" className="fkb-card fkb-card-new" onClick={openCreate}>
              <span className="fkb-card-plus"><Icon name="plus" size={15} /></span>
              <span>新建知识库</span>
            </button>
          </div>
        )}
      </div>

      <Modal
        open={Boolean(editing)}
        title={editing && editing.id ? '编辑知识库' : '新建知识库'}
        onClose={() => setEditing(null)}
        footer={(
          <>
            <Button onClick={() => setEditing(null)}>取消</Button>
            <Button variant="primary" onClick={submitEdit} disabled={busy}>{busy ? '保存中…' : '保存'}</Button>
          </>
        )}
      >
        {editing ? (
          <>
            <Field label="名称">
              <input
                className="fkb-input"
                placeholder="例如：钣金工艺库 / 抽屉滑轨项目"
                value={editing.name}
                autoFocus
                onChange={(event) => setEditing({ ...editing, name: event.target.value })}
              />
            </Field>
            <Field label="简介" hint="写清楚这个库收什么资料，检索时更容易判断范围。">
              <textarea
                className="fkb-textarea"
                rows={3}
                placeholder="例如：底板、侧板类零件的折弯与压铆工艺，含 DXF 二维图纸"
                value={editing.intro}
                onChange={(event) => setEditing({ ...editing, intro: event.target.value })}
              />
            </Field>
            {!editing.id ? (
              <Field label="资料目录" hint="知识库只索引这个目录下的工艺文档与图纸；可选任意本地目录，创建后还能在「数据导入」里追加更多范围。">
                <Select
                  size="md"
                  ariaLabel="资料目录"
                  value={editing.root || ''}
                  onChange={(value) => setEditing({ ...editing, root: value })}
                  options={editingRootOptions}
                />
                <Button icon="folder" onClick={() => { void pickNativeFolder() }}>选择文件夹…</Button>
                <Button onClick={() => setPicker(true)}>浏览…</Button>
              </Field>
            ) : null}
          </>
        ) : null}
      </Modal>

      <DirPicker
        open={picker}
        start={editing ? editing.root : ''}
        home={state && state.workspace}
        onClose={() => setPicker(false)}
        onPick={(dir) => {
          setEditing((previous) => (previous ? { ...previous, root: dir } : previous))
          setPicker(false)
        }}
      />

      <Modal
        open={Boolean(removing)}
        title="删除知识库"
        onClose={() => setRemoving(null)}
        footer={(
          <>
            <Button onClick={() => setRemoving(null)}>取消</Button>
            <Button variant="danger" onClick={submitRemove} disabled={busy}>{busy ? '删除中…' : '确认删除'}</Button>
          </>
        )}
      >
        <p style={{ margin: 0, color: 'var(--ink-2)', fontSize: 14, lineHeight: 1.7 }}>
          将删除「{removing ? removing.name : ''}」及其索引（{(removing && removing.stats ? removing.stats.chunks : 0) || 0} 个分段）。
          原始图纸和文档不会被删除。
        </p>
      </Modal>
    </div>
  )
}
