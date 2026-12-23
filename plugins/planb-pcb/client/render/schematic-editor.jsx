import { useEffect, useMemo, useRef, useState } from 'react'
import * as api from '../api.js'
import { Icon } from '../icons.jsx'
import { fmtNumber } from '../util.js'
import { SCH_COLORS, renderSchItem } from './sch.jsx'
import { HIGHLIGHT_COLOR } from './layer-style.js'
import { fontSizeFor, mmAt, strokeWidthFor, usePanZoom, zoomPercent } from './viewport.js'

const EMPTY = []
const round = (v) => Math.round(Number(v) * 1000000) / 1000000
const point = (p) => ({ x: round(p.x), y: round(p.y) })
const same = (a, b) => Math.abs(a.x - b.x) < 0.0001 && Math.abs(a.y - b.y) < 0.0001

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

function snap(pointMm, anchors, scale) {
  let picked = null
  let best = Infinity
  for (const anchor of anchors) {
    const threshold = Math.min(1, 8 / scale)
    const d = distance(pointMm, anchor.point)
    if (d <= threshold && d < best) {
      picked = anchor
      best = d
    }
  }
  return picked
}

function orthogonal(a, b, bend) {
  const end = point(b)
  if (a.x === end.x || a.y === end.y) return [end]
  const corner = bend === 'vertical' ? { x: a.x, y: end.y } : { x: end.x, y: a.y }
  return [point(corner), end]
}

function draftLine(points, index, scale) {
  if (!points || points.length < 2) return null
  return (
    <polyline key={index} points={points.map((p) => p.x + ',' + p.y).join(' ')}
      fill="none" stroke={SCH_COLORS.wire} strokeWidth={strokeWidthFor(0.22, scale)} strokeDasharray={strokeWidthFor(1.6, scale) + ' ' + strokeWidthFor(1, scale)}
      strokeLinecap="round" strokeLinejoin="round" />
  )
}


const emptyHistory = { past: [], present: { wires: [], labels: [], values: [] }, future: [] }
const changed = (page) => page.wires.length || page.labels.length || page.values.length

export function useSchematicDraft(model, onSaved) {
  const [pageIndex, setPage] = useState(0)
  const [histories, setHistories] = useState({})
  const page = model?.schematicPages?.[pageIndex]
  const schematic = page?.schematic || model?.schematic
  const history = histories[pageIndex] || emptyHistory
  const setHistory = (update) => setHistories((prev) => ({ ...prev, [pageIndex]: update(prev[pageIndex] || emptyHistory) }))
  const [mode, setMode] = useState('select')
  const [current, setCurrent] = useState(null)
  const [bend, setBend] = useState('horizontal')
  const [labelText, setLabelText] = useState('')
  const [selectedRef, setSelectedRef] = useState('')
  const [value, setValue] = useState('')
  const [status, setStatus] = useState('')
  const [saving, setSaving] = useState(false)
  const present = history.present
  const source = useRef(model)
  const modified = Object.keys(histories).filter((id) => changed(histories[id].present))
  const dirty = Boolean(modified.length || current)
  const choosePage = (index) => {
    if (current || saving) return
    setPage(index)
    setSelectedRef('')
    setValue('')
    setMode('select')
    setStatus('')
    setLabelText('')
  }
  useEffect(() => {
    source.current = model
    setHistories({})
    setPage(0)
    setSelectedRef('')
    setValue('')
    setSaving(false)
    setLabelText('')
    setCurrent(null)
    setMode('select')
    setStatus('')
    return () => { source.current = null }
  }, [model])
  useEffect(() => {
    const change = present.values.find((item) => item.ref === selectedRef)
    setValue(change?.value ?? schematic?.symbols?.find((item) => item.ref === selectedRef)?.value ?? '')
  }, [present.values, selectedRef, schematic])
  const record = (next) => {
    setHistory((state) => ({ past: [...state.past.slice(-99), state.present], present: next, future: [] }))
  }
  const undo = () => setHistory((state) => state.past.length ? { past: state.past.slice(0, -1), present: state.past.at(-1), future: [...state.future, state.present] } : state)
  const redo = () => setHistory((state) => state.future.length ? { past: [...state.past, state.present], present: state.future.at(-1), future: state.future.slice(0, -1) } : state)
  const startWire = (anchor) => {
    if (anchor) {
      setCurrent({ points: [point(anchor.point)] })
      setStatus('连线中')
    }
    else setStatus('连线起点须吸附到引脚或已有导线端点。')
  }
  const place = (p, anchor) => {
    if (saving) return
    if (mode === 'wire') {
      if (!current) return startWire(anchor)
      const end = anchor ? point(anchor.point) : point(p)
      const tail = orthogonal(current.points.at(-1), end, bend)
      if (tail.some((item) => same(item, current.points.at(-1))) || current.points.length + tail.length > 128) return setStatus('折点无效或导线点数超过 128。')
      const points = [...current.points, ...tail]
      if (anchor) {
        record({ ...present, wires: [...present.wires, points] })
        setCurrent(null)
        setStatus('导线已加入草稿。')
      } else {
        setCurrent({ ...current, points })
      }
      return
    }
    if (mode === 'label') {
      if (!anchor) return setStatus('网络标签须放在引脚或导线端点。')
      if (!labelText.trim()) return setStatus('请输入网络标签。')
      record({ ...present, labels: [...present.labels, { ...point(anchor.point), text: labelText.trim() }] })
      setStatus('标签已加入草稿。')
      setMode('select')
    }
  }
  const select = (item) => {
    const ref = item?.ref || ''
    setSelectedRef(ref)
    setStatus(ref)
  }
  const applyValue = () => {
    const text = value.trim()
    if (!selectedRef || !text) return setStatus('请选择可编辑器件并填写数值。')
    if (text.length > 128) return setStatus('器件数值最多 128 字。')
    const currentValue = schematic.symbols.find((entry) => entry.ref === selectedRef)?.value
    const values = present.values.filter((entry) => entry.ref !== selectedRef)
    if (text !== currentValue) values.push({ ref: selectedRef, value: text })
    record({ ...present, values })
    setStatus('数值已加入草稿。')
  }
  const save = async () => {
    if (saving || current || !modified.length) return
    setSaving(true)
    setStatus('正在另存原理图副本…')
    try {
      const payload = page ? { pages: modified.map((i) => ({ relative: model.schematicPages[i].relative, ...histories[i].present })) } : present
      const copy = await api.schematicCopy(model.project, payload)
      if (source.current !== model) return
      onSaved(copy)
    } catch (error) {
      if (source.current === model) setStatus(api.describeError(error))
    } finally {
      if (source.current === model) setSaving(false)
    }
  }
  return { pageIndex, page, choosePage, modified, schematic, present, current, setCurrent, mode, setMode, bend, setBend, labelText, setLabelText, selectedRef, value, setValue, place, select, applyValue, undo, redo, dirty, canUndo: history.past.length > 0, canRedo: history.future.length > 0, save, saving, status }
}

export function SchematicEditor({ model, draft, marker }) {
  const schematic = draft.schematic || {}
  const editable = draft.page ? draft.page.editable : Boolean(model?.project?.schematicRevision)
  const items = Array.isArray(schematic.items) ? schematic.items : EMPTY
  const symbols = Array.isArray(schematic.symbols) ? schematic.symbols : EMPTY
  const [pointer, setPointer] = useState(null)
  const [selectedItem, setSelectedItem] = useState(null)
  const bbox = schematic.bbox || { x: 0, y: 0, w: 297, h: 210 }
  const containerRef = useRef(null)
  const handleHover = (px, py) => setPointer(px == null ? null : { px, py })
  const anchors = useMemo(() => {
    const result = []
    for (const item of items) {
      if (item.t === 'pin') result.push({ point: { x: item.x, y: item.y }, ref: item.ref, pin: item.pin })
      else if (item.t === 'junction') result.push({ point: { x: item.x, y: item.y } })
      else if (item.t === 'line' && item.layer === 'sch-wire') {
        result.push({ point: { x: item.x1, y: item.y1 } }, { point: { x: item.x2, y: item.y2 } })
      }
    }
    for (const wire of draft.present.wires) for (const p of wire) result.push({ point: p })
    return result
  }, [items, draft.present.wires])
  const canvas = usePanZoom({ containerRef, bbox, padding: 30, onHover: handleHover, disableDoubleClick: draft.mode !== 'select', onTap: (pointMm, target) => {
    const index = Number(target.closest?.('[data-sch-item]')?.dataset.schItem)
    const item = Number.isInteger(index) ? items[index] : null
    const anchor = snap(pointMm, anchors, canvas.view.scale)
    if (draft.mode === 'select' || !editable) {
      setSelectedItem(item)
      draft.select(item)
    } else draft.place(pointMm, anchor)
  } })
  const scale = Math.max(canvas.view.scale, 0.001)
  const cursor = pointer ? mmAt(canvas.view, pointer.px, pointer.py) : null
  const snapped = cursor ? snap(cursor, anchors, scale) : null
  const preview = draft.current?.points?.length ? [...draft.current.points, ...(cursor ? orthogonal(draft.current.points.at(-1), snapped?.point || cursor, draft.bend) : [])] : []
  const elems = useMemo(() => items.map((item, index) => {
    const edit = item.property === 'Value' && draft.present.values.find((entry) => entry.ref === item.ref)
    const node = renderSchItem(edit ? { ...item, text: edit.value } : item, index, { scale })
    return node ? <g key={'edit-item-' + index} data-sch-item={index}>{node}</g> : null
  }), [items, scale, draft.present.values])
  const selectedSymbol = symbols.find((item) => item.ref === draft.selectedRef)
  return (
    <div className="fpcb-sch-editor" onKeyDown={(event) => {
      if (draft.saving || event.target.closest('input,select,textarea')) return
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z') { event.preventDefault(); event.shiftKey ? draft.redo() : draft.undo() }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'y') { event.preventDefault(); draft.redo() }
      if (event.key === 'Escape') { event.stopPropagation(); draft.setCurrent(null); draft.setMode('select') }
    }}>
      <div className="fpcb-sch-tools" role="toolbar" aria-label="原理图编辑" inert={draft.saving}>
        {draft.page && <select aria-label="原理图页面" className="fpcb-select" value={draft.pageIndex}
          disabled={Boolean(draft.current)} title={draft.page.relative} onChange={(event) => draft.choosePage(Number(event.target.value))}>
          {model.schematicPages.map((p, i) => <option key={p.relative} value={i}>
            {draft.modified.includes(String(i)) ? '● ' : ''}{i + 1} · {p.relative}{p.editable ? '' : '（只读）'}
          </option>)}
        </select>}
        <button type="button" className="fpcb-board-tool" aria-pressed={draft.mode === 'select'} aria-label="选择" onClick={() => { draft.setCurrent(null); draft.setMode('select') }}><Icon name="select" size={15} />选择</button>
        <button type="button" disabled={!editable} className="fpcb-board-tool" aria-pressed={draft.mode === 'wire'} aria-label="连线" onClick={() => draft.setMode('wire')}><Icon name="route" size={15} />连线</button>
        <button type="button" disabled={!editable || Boolean(draft.current)} className="fpcb-board-tool" aria-pressed={draft.mode === 'label'} aria-label="网络标签" onClick={() => draft.setMode('label')}><Icon name="tag" size={15} />标签</button>
        <select disabled={!editable} className="fpcb-select" aria-label="折线方向" value={draft.bend} onChange={(event) => draft.setBend(event.target.value)}><option value="horizontal">先横后竖</option><option value="vertical">先竖后横</option></select>
        <button type="button" className="fpcb-board-tool" aria-label="撤销" title="撤销" disabled={!draft.canUndo} onClick={draft.undo}><Icon name="undo" size={15} /></button>
        <button type="button" className="fpcb-board-tool" aria-label="重做" title="重做" disabled={!draft.canRedo} onClick={draft.redo}><Icon name="redo" size={15} /></button>
        {draft.current ? <button type="button" className="fpcb-board-tool" aria-label="取消连线" onClick={() => { draft.setCurrent(null); draft.setMode('select') }}><Icon name="close" size={15} />取消</button> : null}
        <button type="button" className="fpcb-btn fpcb-btn--primary" aria-label="另存原理图副本" disabled={draft.saving || draft.current || !draft.dirty} onClick={draft.save}><Icon name="save" size={14} />另存副本</button>
      </div>
      <div className="fpcb-sch-edit-row">
        <label className="fpcb-field">标签
          <input disabled={!editable || draft.saving} className="fpcb-input" aria-label="网络标签文字" value={draft.labelText} onChange={(event) => draft.setLabelText(event.target.value)} placeholder="例如 VIN" maxLength={128} />
        </label>
        {selectedSymbol?.valueEditable && editable ? <div className="fpcb-field fpcb-sch-value" inert={draft.saving}>值
          <span className="fpcb-chip fpcb-chip--mono">{draft.selectedRef}</span>
          <input className="fpcb-input" aria-label="器件数值" value={draft.value} onChange={(event) => draft.setValue(event.target.value)} maxLength={128} />
          <button type="button" className="fpcb-btn fpcb-btn--tiny" aria-label="应用器件数值" onClick={draft.applyValue}>应用</button>
        </div> : null}
        <span className="fpcb-hint" role="status" title={draft.status}>{draft.status || (draft.page?.shared ? '多个实例复用此图，当前只读' : !editable ? '当前图纸只读' : draft.current ? '连线中' : draft.dirty ? 'PCB 未同步' : marker ? marker.title : '原理图')}</span>
      </div>
      <div className={'fpcb-canvas' + (canvas.dragging ? ' is-dragging' : draft.mode !== 'select' ? ' is-drawing' : '')} ref={containerRef} tabIndex={0} {...canvas.handlers}>
        <svg className="fpcb-svg" width="100%" height="100%" viewBox={'0 0 ' + Math.max(canvas.size.width, 1) + ' ' + Math.max(canvas.size.height, 1)} preserveAspectRatio="xMidYMid meet" role="img" aria-label="原理图编辑画布">
          <g transform={'translate(' + canvas.view.tx + ' ' + canvas.view.ty + ') scale(' + canvas.view.scale + ')'}>
            {elems}
            {Number.isFinite(marker?.x) && Number.isFinite(marker?.y) && <g pointerEvents="none" stroke="var(--destructive)" fill="none" strokeWidth={2 / scale} transform={'translate(' + marker.x + ' ' + marker.y + ')'}>
              <circle r={10 / scale} /><path d={'M-' + 16 / scale + ' 0H' + 16 / scale + ' M0 -' + 16 / scale + 'V' + 16 / scale} />
            </g>}
            {draft.present.wires.map((line, index) => draftLine(line, 'draft-' + index, scale))}
            {draft.current ? draftLine(preview, 'current', scale) : null}
            {draft.present.labels.map((label, index) => <g key={'draft-label' + index}><circle cx={label.x} cy={label.y} r={Math.max(.4, 2 / scale)} fill={SCH_COLORS.label} /><text x={label.x + 1} y={label.y - 1} fill={SCH_COLORS.label} fontSize={fontSizeFor(1.1, scale)}>{label.text}</text></g>)}
            {snapped ? <circle pointerEvents="none" cx={snapped.point.x} cy={snapped.point.y} r={Math.max(.5, 3 / scale)} fill="none" stroke={HIGHLIGHT_COLOR} strokeWidth={strokeWidthFor(.18, scale)} /> : null}
            {selectedItem?.t === 'pin' ? <circle pointerEvents="none" cx={selectedItem.x} cy={selectedItem.y} r={Math.max(.6, 4 / scale)} fill="none" stroke={HIGHLIGHT_COLOR} strokeWidth={strokeWidthFor(.18, scale)} /> : null}
          </g>
        </svg>
        <div className="fpcb-canvas-tools" role="group" aria-label="视图操作">
          <button type="button" className="fpcb-tool" aria-label="适配画布" onClick={canvas.fit}><Icon name="fit" size={15} /></button>
          <button type="button" className="fpcb-tool" aria-label="放大" onClick={canvas.zoomIn}><Icon name="zoom-in" size={15} /></button>
          <button type="button" className="fpcb-tool" aria-label="缩小" onClick={canvas.zoomOut}><Icon name="zoom-out" size={15} /></button>
        </div>
        <div className="fpcb-canvas-foot"><span className="fpcb-foot-item fpcb-mono">{cursor ? fmtNumber(cursor.x, 2) + ', ' + fmtNumber(cursor.y, 2) + ' mm' : '— , — mm'}</span><span className="fpcb-foot-item">同名标签即相连</span><span className="fpcb-foot-item">缩放 {fmtNumber(zoomPercent(canvas.view.scale), 0)}%</span></div>
      </div>
    </div>
  )
}
