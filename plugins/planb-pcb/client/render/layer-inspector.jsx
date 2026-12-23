import { useEffect, useMemo, useRef, useState } from 'react'
import { Icon } from '../icons.jsx'
import { layerColor, layerDisplayName } from './layer-style.js'
import { fmtNumber } from '../util.js'

const categories = [
  ['tracks', '走线'], ['parts', '安装器件'], ['pins', '通孔引脚'],
  ['vias', '过孔'], ['zones', '铜区'], ['nets', '网络'],
]

export function LayerStrip({ copper, active, onChange, locked }) {
  const list = useRef(null)
  useEffect(() => {
    list.current?.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [active])
  if (copper.length < 2) return null
  return (
    <div className="fpcb-layer-strip" role="group" aria-label="铜层查看">
      <button className="fpcb-board-tool" type="button" aria-pressed={!active} onClick={() => onChange('')} title="恢复多层视图">
        <Icon name="layers" size={14} />多层
      </button>
      <div ref={list} className="fpcb-layer-list">
        {copper.map((name) => (
          <button key={name} className="fpcb-board-tool" type="button" aria-pressed={active === name}
            disabled={locked && name !== locked}
            title={locked && name !== locked ? '布线中请用过孔换层' : layerDisplayName(name)}
            onClick={() => onChange(name)}>
            <i style={{ background: layerColor(name, 'copper') }} />{name}
          </button>
        ))}
      </div>
      {copper.length > 5 && (
        <select className="fpcb-select" aria-label="跳转铜层" value={active} onChange={(event) => onChange(event.target.value)}>
          <option value="">多层</option>
          {copper.map((name) => <option key={name} disabled={locked && name !== locked} value={name}>{name}</option>)}
        </select>
      )}
    </div>
  )
}

export function LayerInspector({ data, onLocate, selection }) {
  const [kind, setKind] = useState(() => categories.find(([k]) => data[k].length)?.[0] || 'tracks')
  const [query, setQuery] = useState('')
  const [current, setCurrent] = useState(0)
  const rows = useMemo(() => {
    const search = query.trim().toLowerCase()
    if (!search) return data[kind]
    const hits = data[kind].filter((row) => row.label.toLowerCase().includes(search))
    const exact = hits.filter((row) => (row.fp?.ref || row.item?.ref || row.net || '').toLowerCase() === search)
    return exact.length ? exact : hits
  }, [data, kind, query])
  const index = Math.min(current, Math.max(0, rows.length - 1))
  const row = rows[index]
  const position = row?.point
  const locate = (count) => {
    setCurrent(count)
    onLocate(rows[count])
  }
  return (
    <div className="fpcb-layer-inspector" role="group" aria-label={data.name + ' 图层明细'}>
      <div className="fpcb-layer-list">
        {categories.map(([key, title]) => (
          <button className="fpcb-board-tool" type="button" key={key} aria-pressed={kind === key}
            onClick={() => { setKind(key); setCurrent(0); setQuery(''); onLocate(null) }}>
            {title} {data[key].length}
          </button>
        ))}
        <span>{fmtNumber(data.length, 2)} mm</span>
      </div>
      <div className="fpcb-layer-locate">
        <input className="fpcb-input" type="search" aria-label="筛选本层图元" value={query} placeholder="筛选"
          onKeyDown={(event) => { if (row && event.key === 'Enter' && !event.nativeEvent.isComposing) onLocate(row) }}
          onChange={(event) => { setQuery(event.target.value); setCurrent(0); onLocate(null) }} />
        <button type="button" className="fpcb-board-tool fpcb-layer-hit" disabled={!row} onClick={() => onLocate(row)}
          title={row ? '定位 ' + row.label + ' · ' + fmtNumber(position.x, 3) + ', ' + fmtNumber(position.y, 3) + ' mm' : undefined}>
          {row && <Icon name="crosshair" size={14} />}
          <span>{row ? row.label : query ? '无匹配结果' : kind === 'parts' ? '本层无安装器件' : '本层无此类图元'}</span>
        </button>
        <button type="button" aria-label="上一项" title="上一项" className="fpcb-board-tool" disabled={index === 0}
          onClick={() => locate(index - 1)}><Icon name="chevron-right" size={14} /></button>
        <span>{row ? index + 1 : 0}/{rows.length}</span>
        <button type="button" aria-label="下一项" title="下一项" className="fpcb-board-tool" disabled={index >= rows.length - 1}
          onClick={() => locate(index + 1)}><Icon name="chevron-right" size={14} /></button>
        <button type="button" aria-label="清除图层筛选和定位" title="清除图层筛选和定位" className="fpcb-board-tool"
          disabled={!query && !selection && !index} onClick={() => { setQuery(''); setCurrent(0); onLocate(null) }}>
          <Icon name="close" size={14} />
        </button>
      </div>
    </div>
  )
}
