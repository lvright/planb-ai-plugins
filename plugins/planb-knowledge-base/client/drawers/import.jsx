import React, { useEffect, useState } from 'react'
import { Icon, Button, IconButton, Drawer, Field, Empty, Tag, formatBytes, shortPath } from '../ui.jsx'
import { kb, pickNativeFolders } from '../api.js'

export function ImportDrawer({ open, onClose, dataset, workspace, onDone, onNotify }) {
  const [roots, setRoots] = useState([])
  const [dir, setDir] = useState('')
  const [jump, setJump] = useState('')
  const [listing, setListing] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [manual, setManual] = useState('')
  const [force, setForce] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!open) return
    setRoots(Array.isArray(dataset.roots) ? dataset.roots.slice() : [])
    setDir((dataset.roots && dataset.roots[0]) || workspace || '')
    setJump('')
    setError('')
    setManual('')
    setForce(false)
  }, [open, dataset.id])

  useEffect(() => {
    if (!open || !dir) return
    let alive = true
    setLoading(true)
    setError('')
    kb.browse(dir)
      .then((result) => { if (alive) setListing(result) })
      .catch((browseError) => { if (alive) { setError(browseError.message); setListing(null) } })
      .finally(() => { if (alive) setLoading(false) })
    return () => { alive = false }
  }, [open, dir])

  function addRoot(value) {
    const target = String(value || '').trim()
    if (!target) return
    setRoots((previous) => (previous.includes(target) ? previous : previous.concat([target])))
  }

  async function chooseNativeFolders() {
    try {
      const folders = await pickNativeFolders()
      if (!folders.length) return
      setRoots((previous) => {
        const next = previous.slice()
        for (const folder of folders) if (!next.includes(folder)) next.push(folder)
        return next
      })
      if (folders[0]) setDir(folders[0])
      onNotify('已加入 ' + folders.length + ' 个资料目录')
    } catch (error) {
      onNotify(error.message || String(error), 'error')
    }
  }

  async function train() {
    setBusy(true)
    try {
      await kb.update({ id: dataset.id, roots })
      await kb.scan(dataset.id, force)
      onNotify('已开始训练：' + roots.length + ' 个资料目录')
      onDone()
      onClose()
    } catch (trainError) {
      onNotify(trainError.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title="数据导入"
      subtitle={dataset.name}
      width={600}
      footer={(
        <>
          <label className="fkb-row" style={{ fontSize: 14, color: 'var(--ink-2)', cursor: 'pointer' }}>
            <input className="fkb-check" type="checkbox" checked={force} onChange={(event) => setForce(event.target.checked)} />
            忽略缓存，全量重抽
          </label>
          <div className="fkb-row">
            <Button onClick={onClose}>取消</Button>
            <Button variant="primary" icon="refresh" onClick={train} disabled={busy || !roots.length}>
              {busy ? '提交中…' : '保存范围并训练'}
            </Button>
          </div>
        </>
      )}
    >
      <Field label={'资料范围（' + roots.length + '）'} hint="可以选整个目录，也可以只挑几个文件；训练时按目录递归扫描，跳过隐藏目录与 node_modules 等构建产物。">
        <div style={{ width: '100%' }}>
          {roots.length === 0 ? <div className="fkb-field-hint">还没有添加资料范围。</div> : null}
          {roots.map((root) => (
            <div key={root} className="fkb-rootrow">
              <Icon name="folder" size={14} />
              <span title={root}>{root}</span>
              <IconButton size="sm" tone="danger" icon="close" title="移除" onClick={() => setRoots(roots.filter((item) => item !== root))} />
            </div>
          ))}
        </div>
      </Field>

      <div className="fkb-row" style={{ width: '100%', marginBottom: 16 }}>
        <Button icon="folder" onClick={() => { void chooseNativeFolders() }}>选择文件夹…</Button>
        <span className="fkb-field-hint">从系统窗口选任意本地目录（可多选）</span>
      </div>

      <Field label="目录浏览器" hint={workspace ? '工作区：' + workspace : undefined}>
        <div className="fkb-browser" style={{ width: '100%' }}>
          <div className="fkb-browser-head">
            <IconButton size="sm" icon="chevronLeft" title="上一级" disabled={!listing || !listing.parent} onClick={() => listing && listing.parent && setDir(listing.parent)} />
            <IconButton size="sm" icon="database" title="工作区" onClick={() => workspace && setDir(workspace)} />
            <span className="fkb-browser-path" title={dir}>{dir}</span>
            <Button size="sm" variant="soft" onClick={() => addRoot(dir)} disabled={!dir}>加入此目录</Button>
          </div>
          <div className="fkb-browser-jump">
            <input
              className="fkb-input fkb-input-sm"
              placeholder="输入任意本地目录的绝对路径（支持 ~），回车打开"
              aria-label="输入目录路径"
              value={jump}
              onChange={(event) => setJump(event.target.value)}
              onKeyDown={(event) => { if (event.key === 'Enter' && jump.trim()) setDir(jump.trim()) }}
            />
            <Button size="sm" icon="chevronRight" onClick={() => { if (jump.trim()) setDir(jump.trim()) }}>前往</Button>
          </div>
          <div className="fkb-browser-list">
            {loading ? <div className="fkb-browser-empty">读取中…</div> : null}
            {!loading && error ? <div className="fkb-browser-empty">{error}</div> : null}
            {!loading && !error && listing && listing.items.length === 0 ? (
              <div className="fkb-browser-empty">这个目录里没有可索引的文件。</div>
            ) : null}
            {!loading && !error && listing ? listing.items.map((item) => (
              <div
                key={item.path}
                className={'fkb-browser-row' + (item.type === 'dir' ? ' is-dir' : '')}
                onClick={() => (item.type === 'dir' ? setDir(item.path) : addRoot(item.path))}
              >
                <Icon name={item.type === 'dir' ? 'folder' : item.kind === 'drawing' ? 'drawing' : 'file'} size={14} />
                <span className="fkb-browser-name" title={item.name}>{item.name}</span>
                <span className="fkb-browser-meta">
                  {item.type === 'dir' ? item.items + ' 项' : formatBytes(item.size)}
                </span>
                {item.type === 'dir'
                  ? <Icon name="chevronRight" size={13} />
                  : <Tag tone={item.kind === 'drawing' ? 'drawing' : 'doc'}>{item.ext.toUpperCase()}</Tag>}
              </div>
            )) : null}
          </div>
        </div>
      </Field>

      <Field label="手动添加路径">
        <div className="fkb-row" style={{ width: '100%' }}>
          <input
            className="fkb-input"
            placeholder="绝对路径，或工作区内的相对目录（如 图纸/钣金）"
            value={manual}
            onChange={(event) => setManual(event.target.value)}
            onKeyDown={(event) => { if (event.key === 'Enter') { addRoot(manual); setManual('') } }}
          />
          <Button icon="plus" onClick={() => { addRoot(manual); setManual('') }}>添加</Button>
        </div>
      </Field>

      {roots.length ? (
        <div className="fkb-notice">
          <Icon name="info" size={15} />
          <span>
            训练会重新扫描以上范围：{roots.map((root) => shortPath(root, 34)).join('、')}。未变化的文件走缓存，只重抽新增、改动过的文件，以及上次没做成 OCR 的图片。
          </span>
        </div>
      ) : (
        <Empty icon="folder" title="先添加资料范围" desc="用上面的目录浏览器进入项目目录，点「加入此目录」。" />
      )}
    </Drawer>
  )
}
