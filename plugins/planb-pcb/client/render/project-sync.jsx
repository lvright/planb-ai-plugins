import { useEffect, useState } from 'react'
import { describeError, projectSync } from '../api.js'
import { Icon } from '../icons.jsx'

function DiffTable({ rows, pins, selected, onToggle, saving, onLocate }) {
  const [limit, setLimit] = useState(100)
  if (!rows.length) return null
  return <>
    <div className="fpcb-table-wrap">
      <table className="fpcb-table fpcb-sync-table" aria-label={pins ? '引脚差异' : '器件核对'}>
        <thead><tr><th>{pins ? '引脚' : '位号'}</th><th>原理图</th><th>PCB</th><th>核对结果</th></tr></thead>
        <tbody>{rows.slice(0, limit).map((row, index) => {
          const checked = selected?.includes(row.ref)
          const mismatch = !pins && row.schematicFootprint !== row.boardFootprint
          const label = (row.ref || '?') + (row.pin ? '.' + row.pin : '')
          return <tr key={index} className={checked ? 'is-selected' : ''}>
            <td>{pins && row.board ? <button className="fpcb-sync-link" type="button" disabled={saving}
              onClick={() => onLocate(row)} title={'在 PCB 中查看 ' + label}>{label}<Icon name="crosshair" size={12} /></button>
              : row.editable ? <label><input type="checkbox" disabled={saving || (!checked && selected.length >= 128)}
                checked={checked} onChange={() => onToggle(row.ref)} />{label}</label> : label}</td>
            <td>{row.schematic || '—'}{mismatch && <div className="fpcb-hint">{row.schematicFootprint}</div>}</td>
            <td>{row.board || '—'}{mismatch && <div className="fpcb-hint">{row.boardFootprint}</div>}</td>
            <td><span className={row.issue ? 'fpcb-sync-warning' : row.editable ? 'fpcb-sync-change' : ''}>
              {row.issue || (row.editable ? '器件值不同' : '器件值相同')}</span></td>
          </tr>
        })}</tbody>
      </table>
    </div>
    {rows.length > limit && <div><button type="button" className="fpcb-btn" onClick={() => setLimit(limit + 100)}>
      <Icon name="chevron-down" size={14} />继续显示（余 {rows.length - limit} 项）</button></div>}
  </>
}

export function ProjectSync({ project, blocked, saving, onSave, onReload, onLocate }) {
  const [report, setReport] = useState(null)
  const [selected, select] = useState([])
  const [direction, setDirection] = useState('toBoard')
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const available = project.boardRevision && project.schematicRevision
  useEffect(() => {
    if (!available || blocked) return
    let active = true
    projectSync(project).then((data) => {
      if (active) setReport(data.report)
    }).catch((e) => { if (active) setError(describeError(e)) })
    return () => { active = false }
  }, [project, available, blocked])
  if (blocked || !available) return <div className="fpcb-empty-panel">
    <Icon name="compare" size={22} /><strong>{blocked ? '当前工程有草稿或正在保存' : '无法核对当前工程'}</strong>
    <span>{blocked ? '请先保存或撤销草稿。' : '请打开包含同名 PCB 与单页原理图的 KiCad 工程。'}</span>
  </div>
  const failure = error && <div role="alert" className="fpcb-panel-tools">
    <span className="fpcb-warning-item"><Icon name="warning" size={14} />{error}</span>
    <button type="button" className="fpcb-btn" onClick={onReload} disabled={saving}><Icon name="reload" size={14} />重新解析工程</button>
  </div>
  if (!report) return failure || <div className="fpcb-panel" aria-busy="true">
    <span className="fpcb-hint">正在核对器件和引脚…</span><div className="fpcb-skel-line" /><div className="fpcb-skel-line" />
  </div>
  const editable = report.rows.filter((r) => r.editable)
  const matches = (row) => !search.trim() || [row.ref, row.board, row.schematic, row.issue].some((s) => String(s || '').toLowerCase().includes(search.trim().toLowerCase()))
  const rows = report.rows.filter(matches), pins = report.pins.filter(matches)
  const toggle = (ref) => select((prev) => prev.includes(ref) ? prev.filter((r) => r !== ref) : [...prev, ref])
  const save = async () => {
    setError('')
    try { await onSave({ direction, refs: selected }) } catch (e) { setError(describeError(e)) }
  }
  return <div className="fpcb-panel fpcb-sync">
    <div className="fpcb-panel-tools">
      <h2>器件核对</h2>
      <span className="fpcb-hint">{editable.length} 项可同步 · {report.rows.filter((r) => r.issue).length} 项待复核</span>
      <input type="search" className="fpcb-input" aria-label="筛选核对结果" placeholder="位号、器件值或网络" value={search} onChange={(e) => setSearch(e.target.value)} />
    </div>
    {editable.length > 0 && <div className="fpcb-panel-tools">
      <select className="fpcb-select" aria-label="同步方向" value={direction} disabled={saving}
        onChange={(e) => { setDirection(e.target.value); select([]) }}>
        <option value="toBoard">原理图 → PCB</option><option value="toSchematic">PCB → 原理图</option>
      </select>
      <button type="button" className="fpcb-btn fpcb-btn--primary" disabled={saving || !selected.length} onClick={save}>
        <Icon name="save" size={14} />{saving ? '正在另存…' : '另存同步副本（' + selected.length + '）'}</button>
      <span className="fpcb-hint">仅更新器件值，网络、走线和采购料号不变。请复核选型。</span>
    </div>}
    {failure}
    <DiffTable rows={rows} selected={selected} onToggle={toggle} saving={saving} />
    {!rows.length && <span className="fpcb-hint">没有匹配的器件。</span>}
    <div className="fpcb-panel-tools"><h2>引脚与网络</h2><span className="fpcb-hint">{report.checked} 个已核对 · {report.pins.length} 个待复核</span></div>
    <DiffTable rows={pins} pins saving={saving} onLocate={onLocate} />
    <div className="fpcb-hint">{report.note}</div>
  </div>
}
