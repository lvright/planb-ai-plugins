/**
 * 工作台右侧信息面板：概览、层叠、BOM、网络、检查与报价。
 *
 * 所有面板只读工程模型；BOM 与网络的高亮通过回调交回页面，由画布统一渲染。
 * 报价用 /pcb/api/quote 重新估算，结果必须标注「规则化估算」。
 */
import { useEffect, useMemo, useState } from 'react'
import { bomTable } from '../host/bom.js'
import * as api from './api.js'
import { Icon } from './icons.jsx'
import {
  downloadCsv,
  fmtArea,
  fmtDateTime,
  fmtMm,
  fmtMoney,
  fmtNumber,
  safeFileName
} from './util.js'

const LEVELS = [
  { id: 'error', label: '错误', icon: 'alert-circle' },
  { id: 'warn', label: '警告', icon: 'warning' },
  { id: 'info', label: '提示', icon: 'info' }
]

const LAYER_KIND_LABELS = {
  copper: '铜层',
  silkscreen: '丝印',
  edge: '板框',
  soldermask: '阻焊',
  mask: '阻焊',
  paste: '钢网',
  fab: '装配',
  courtyard: '外框',
  user: '用户',
  dielectric: '介质',
  core: '芯板',
  other: '其它',
  via: '过孔'
}

const SURFACE_OPTIONS = [
  { value: 'HASL', label: '有铅喷锡（HASL）' },
  { value: 'LeadFree-HASL', label: '无铅喷锡' },
  { value: 'ENIG', label: '沉金（ENIG）' },
  { value: 'OSP', label: 'OSP' },
  { value: 'Immersion-Silver', label: '沉银' }
]

const THICKNESS_OPTIONS = ['0.8', '1.0', '1.2', '1.6', '2.0', '2.5', '3.0']
const COPPER_OPTIONS = ['1', '2', '3']
const LEAD_TIME_OPTIONS = ['2', '3', '5', '7', '10']

function clip(text, max) {
  const value = String(text === undefined || text === null ? '' : text)
  return value.length > max ? value.slice(0, max - 1) + '…' : value
}

function kindLabel(kind) {
  return LAYER_KIND_LABELS[kind] || LAYER_KIND_LABELS.other
}

/** 预览面板只显示文件名：工程路径与工作区不在页面上暴露。 */
function fileNameOf(value) {
  const text = String(value || '')
  if (!text) return ''
  const parts = text.split(/[\\/]/)
  return parts[parts.length - 1] || text
}

function SectionTitle(props) {
  return (
    <div className="fpcb-section-head">
      <h3 className="fpcb-section-title">{props.title}</h3>
      {props.extra ? <span className="fpcb-section-extra">{props.extra}</span> : null}
    </div>
  )
}

function EmptyPanel(props) {
  return (
    <div className="fpcb-empty-panel">
      <span className="fpcb-empty-panel-icon" aria-hidden="true">
        <Icon name={props.icon || 'info'} size={22} />
      </span>
      <strong>{props.title}</strong>
      {props.text ? <span>{props.text}</span> : null}
      {props.children || null}
    </div>
  )
}

function StatGrid(props) {
  const stats = Array.isArray(props.items) ? props.items : []
  return (
    <div className="fpcb-stat-grid">
      {stats.map((stat) => (
        <div key={stat.label} className="fpcb-stat">
          <span className="fpcb-stat-label">{stat.label}</span>
          <span className="fpcb-stat-value">
            {stat.value}
            {stat.unit ? <em className="fpcb-stat-unit">{stat.unit}</em> : null}
          </span>
        </div>
      ))}
    </div>
  )
}

function MetaList(props) {
  const rows = Array.isArray(props.rows) ? props.rows : []
  return (
    <dl className="fpcb-meta">
      {rows.map((row) => (
        <div key={row.key} className="fpcb-meta-row">
          <dt className="fpcb-meta-key">{row.key}</dt>
          <dd className={'fpcb-meta-value' + (row.mono ? ' fpcb-mono' : '')} title={typeof row.value === 'string' ? row.value : undefined}>
            {row.value}
          </dd>
        </div>
      ))}
    </dl>
  )
}

export function OverviewPanel(props) {
  const model = props.model || {}
  const project = model.project || {}
  const board = model.board || null
  const pcb = model.pcb || {}
  const schematic = model.schematic || {}
  const stats = (board && board.stats) || {}
  const checks = model.checks || { items: [], summary: {} }
  const summary = checks.summary || {}
  const warnings = Array.isArray(project.warnings) ? project.warnings : []
  const schematicFiles = Array.isArray(project.schematicFiles) ? project.schematicFiles : []
  const sheets = Array.isArray(schematic.sheets) ? schematic.sheets : []
  const symbols = Array.isArray(schematic.symbols) ? schematic.symbols : []
  const schematicItems = Array.isArray(schematic.items) ? schematic.items : []
  const bbox = board && board.bbox ? board.bbox : null

  const statItems = board
    ? [
        { label: '板框', value: bbox ? fmtNumber(bbox.w, 2) + ' × ' + fmtNumber(bbox.h, 2) : '—', unit: 'mm' },
        { label: '面积', value: fmtArea(board.areaMm2) },
        { label: '板厚', value: fmtNumber(board.thicknessMm, 2), unit: 'mm' },
        { label: '铜层', value: fmtNumber(board.copperLayerCount, 0), unit: '层' },
        { label: '器件', value: fmtNumber(stats.componentCount ?? stats.footprints, 0) },
        { label: '焊盘', value: fmtNumber(stats.pads, 0) },
        { label: '网络', value: fmtNumber(stats.nets, 0) },
        { label: '走线总长', value: fmtNumber(stats.trackLengthMm, 1), unit: 'mm' },
        { label: '过孔', value: fmtNumber(stats.vias, 0) },
        { label: '铺铜区', value: fmtNumber(stats.zones, 0) },
        ...(stats.keepouts ? [{ label: '禁布区', value: fmtNumber(stats.keepouts, 0) }] : []),
        { label: '钻孔', value: fmtNumber(stats.drillCount, 0) },
        { label: '板框闭合', value: board.outlineClosed === false ? '未闭合' : board.outlineClosed === true ? '已闭合' : '—' }
      ]
    : []

  return (
    <div className="fpcb-panel">
      {board ? (
        <>
          <SectionTitle title="板级统计" extra={board.layers ? fmtNumber((board.layers || []).length, 0) + ' 个图层' : ''} />
          <StatGrid items={statItems} />
        </>
      ) : (
        <EmptyPanel
          icon="circuit-board"
          title="工程里没有可解析的 PCB"
          text="没有找到 .kicad_pcb / .epcb2 或 PCB 文件为空；仍可查看原理图与 BOM。"
        />
      )}

      <SectionTitle title="源文件检查" />
      <div className="fpcb-chip-row">
        {LEVELS.map((level) => (
          <span key={level.id} className={'fpcb-badge fpcb-badge--' + level.id}>
            <Icon name={level.icon} size={12} />
            {level.label} {fmtNumber(summary[level.id] || 0, 0)}
          </span>
        ))}
        <span className="fpcb-hint">在「检查」视图查看明细</span>
      </div>

      {props.view === 'sch' ? (
        <>
          <SectionTitle title="原理图" extra={schematicFiles.length ? fmtNumber(schematicFiles.length, 0) + ' 张图纸文件' : ''} />
          {schematicItems.length > 0 || symbols.length > 0 ? (
            <>
              <StatGrid
                items={[
                  { label: '图纸尺寸', value: schematic.bbox ? fmtNumber(schematic.bbox.w, 1) + ' × ' + fmtNumber(schematic.bbox.h, 1) : '—', unit: 'mm' },
                  { label: '符号', value: fmtNumber(symbols.length, 0) },
                  { label: '图元', value: fmtNumber(schematicItems.length, 0) },
                  { label: '图纸页', value: fmtNumber(sheets.length, 0) }
                ]}
              />
              {sheets.length > 0 ? (
                <div className="fpcb-chip-row">
                  {sheets.map((sheet, index) => (
                    <span key={(sheet && sheet.name ? sheet.name : 'sheet') + index} className="fpcb-chip">
                      {sheet && sheet.name ? sheet.name : '图纸 ' + (index + 1)}
                      {sheet && sheet.page ? ' · 第 ' + sheet.page + ' 页' : ''}
                    </span>
                  ))}
                </div>
              ) : null}
            </>
          ) : (
            <EmptyPanel icon="schematic" title="没有可解析的原理图" text="工程没有 .kicad_sch / .esch2，或原理图文件为空。" />
          )}
        </>
      ) : null}

      <SectionTitle title="解析警告" extra={warnings.length ? fmtNumber(warnings.length, 0) + ' 条' : ''} />
      {warnings.length > 0 ? (
        <ul className="fpcb-warning-list">
          {warnings.map((warning, index) => (
            <li key={index} className="fpcb-warning-item">
              <Icon name="warning" size={13} />
              <span>{String(warning)}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="fpcb-muted">源文件解析无警告。</p>
      )}

      <details>
        <summary className="fpcb-section-title">工程信息</summary>
        <MetaList rows={[
          { key: '工程文件', value: fileNameOf(project.proFile) || '—', mono: true },
          { key: 'PCB 文件', value: fileNameOf(project.boardFile) || '—', mono: true },
          { key: '原理图', value: schematicFiles.map((file) => fileNameOf(file)).join('、') || '—', mono: true },
          { key: '生成器', value: project.generator || '—' },
          { key: '格式版本', value: project.formatVersion || '—' },
          { key: '解析时间', value: fmtDateTime(model.generatedAt) }
        ]} />
      </details>
    </div>
  )
}

export function StackupPanel(props) {
  const layerLink = (name) => props.onLayer && /^(F|B|In\d+)\.Cu$/.test(name)
    ? <button type="button" className="fpcb-sync-link" onClick={() => props.onLayer(name)} title={'查看 ' + name}>
      <Icon name="layers" size={14} />{name}</button> : name || '—'
  const model = props.model || {}
  const board = model.board || null
  const pcb = model.pcb || {}
  const items = Array.isArray(pcb.items) ? pcb.items : []
  const layers = Array.isArray(board && board.layers) ? board.layers : []
  const stackup = Array.isArray(board && board.stackup) ? board.stackup : []

  const layerCounts = useMemo(() => {
    const counts = new Map()
    for (const item of items) {
      const name = String((item && item.layer) || '')
      if (!name) continue
      counts.set(name, (counts.get(name) || 0) + 1)
    }
    return counts
  }, [items])

  const totalThickness = useMemo(() => {
    let total = 0
    for (const layer of stackup) total += Number(layer && layer.thicknessMm) || 0
    return total
  }, [stackup])

  if (!board && stackup.length === 0) {
    return <EmptyPanel icon="layers" title="没有层叠信息" text="工程里没有可解析的 .kicad_pcb / .epcb2 或 .kicad_pro 叠层数据。" />
  }

  return (
    <div className="fpcb-panel">
      <SectionTitle title="图层" extra={fmtNumber(layers.length, 0) + ' 层'} />
      {layers.length > 0 ? (
        <div className="fpcb-table-wrap">
          <table className="fpcb-table">
            <thead>
              <tr>
                <th>层名</th>
                <th>类型</th>
                <th>默认可见</th>
                <th className="fpcb-cell-num">图元</th>
              </tr>
            </thead>
            <tbody>
              {layers.map((layer) => (
                <tr key={String(layer.name || '')}>
                  <td className="fpcb-mono">{layerLink(layer.name)}</td>
                  <td>{kindLabel(layer.kind)}</td>
                  <td>{layer.visible === false ? '否' : '是'}</td>
                  <td className="fpcb-cell-num">{fmtNumber(layerCounts.get(String(layer.name || '')) || 0, 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="fpcb-muted">工程没有图层清单。</p>
      )}

      <SectionTitle title="叠层" extra={totalThickness > 0 ? '合计 ' + fmtMm(totalThickness, 3) : ''} />
      {stackup.length > 0 ? (
        <div className="fpcb-table-wrap">
          <table className="fpcb-table">
            <thead>
              <tr>
                <th>层名</th>
                <th>类型</th>
                <th className="fpcb-cell-num">厚度</th>
              </tr>
            </thead>
            <tbody>
              {stackup.map((layer, index) => (
                <tr key={(layer && layer.name ? layer.name : 'layer') + index}>
                  <td className="fpcb-mono">{layerLink(layer.name)}</td>
                  <td>{kindLabel(layer.type || layer.kind)}</td>
                  <td className="fpcb-cell-num">{layer.thicknessMm === undefined ? '—' : fmtMm(layer.thicknessMm, 3)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="fpcb-muted">工程没有提供叠层厚度；板厚以板级统计为准。</p>
      )}

      <p className="fpcb-note">叠层与铜层数来自工程文件记录，不反推厂商工艺。</p>
    </div>
  )
}

const packageSources = { schematic: '原理图', library: '符号库', board: 'PCB' }

function auditTable(rows) {
  return [
    ['位号', '器件类型', '识别依据', '器件值', '制造商', '制造商料号', '供应商料号', '公差', '额定电压', '额定功率', '板上补充字段',
      '封装', '封装来源', '板层', '装配', '不贴装', '计入 BOM', '核对提示'],
    ...rows.map((row) => [
      row.ref, row.label, row.confidence === 'package' ? '封装' : row.confidence === 'inferred' ? '推断' : '待识别',
      row.value, row.manufacturer, row.mpn, row.supplierCode, row.tolerance, row.voltage, row.power, row.boardFields?.join('、'),
      row.footprint, packageSources[row.footprintSource], row.layer, row.status, row.dnp ? '是' : '否', row.included ? '是' : '否', row.issues.join('；'),
    ]),
  ]
}

function BomIdentity({ row }) {
  const spec = [row.tolerance, row.voltage, row.power].filter(Boolean).join(' · ')
  const part = [row.manufacturer, row.mpn].filter(Boolean).join(' ')
  return <>
    <div>{row.value && row.value !== '?' ? row.value : '未填值'}</div>
    {spec && <div className="fpcb-hint">{spec}</div>}
    {part && <div>{part}</div>}
    {row.supplierCode && <div className="fpcb-hint">供应商料号 {row.supplierCode}</div>}
    {row.boardFields?.length > 0 && <div className="fpcb-hint">{row.boardFields.join('、')}来自 PCB</div>}
  </>
}

function BomPackage({ row }) {
  const name = row.footprint || ''
  const split = name.lastIndexOf(':')
  const library = split >= 0 ? name.slice(0, split) : ''
  const source = [packageSources[row.footprintSource], row.layer].filter(Boolean).join(' · ')
  return <>
    <div title={name}>{name.slice(split + 1) || '—'}</div>
    {library && <div className="fpcb-hint">{library}</div>}
    {source && <div className="fpcb-hint">{source}</div>}
  </>
}

export function BomPanel({ model, highlightRefs = [], onLocate, onToggleRefs }) {
  const bom = model?.bom || {}
  const rows = bom.rows || []
  const audit = bom.audit || []
  const totals = bom.totals || {}
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const [grouped, setGrouped] = useState(false)
  const [failed, setFailed] = useState(false)
  const list = grouped || !audit.length
  const records = list ? rows : audit
  const pending = audit.filter((item) => item.issues.length).length
  const filtered = useMemo(() => {
    const keyword = query.trim().toLowerCase()
    return records.filter((row) => {
      if (filter === 'review' && !(row.review || row.issues?.length)) return false
      if (filter === 'dnp' && !row.dnp) return false
      if (filter === 'excluded' && row.included !== false) return false
      if (filter === 'uncertain' && row.confidence === 'package') return false
      return !keyword || [row.ref, row.refs?.join(' '), row.value, row.footprint, row.label, row.mpn, row.manufacturer,
        row.supplierCode, row.libId, row.layer, row.tolerance, row.voltage, row.power, row.status, row.review, row.issues?.join(' ')]
        .join(' ').toLowerCase().includes(keyword)
    })
  }, [records, query, filter])

  function switchView(next) {
    setGrouped(next)
    setFilter('all')
    setFailed(false)
  }

  function download() {
    const file = list ? '物料清单' : '元器件核对表'
    const table = list ? bomTable(filtered) : auditTable(filtered)
    setFailed(!downloadCsv(file + '-' + safeFileName(model?.project?.name || '电路板', '电路板') + '.csv', table))
  }

  return (
    <div className="fpcb-panel fpcb-bom">
      <div className="fpcb-panel-tools">
        {!!audit.length && <>
          <button type="button" className="fpcb-btn" aria-pressed={!list} onClick={() => switchView(false)}>
            元器件核对 {audit.length}
          </button>
          <button type="button" className="fpcb-btn" aria-pressed={list} onClick={() => switchView(true)}>
            分组清单 {rows.length}
          </button>
        </>}
        <button type="button" className="fpcb-btn fpcb-bom-export" onClick={download} disabled={!filtered.length} title="导出当前筛选结果">
          <Icon name="download" size={14} />
          导出 CSV
        </button>
      </div>
      {failed && <p className="fpcb-warning-item" role="alert">未能保存表格，请检查下载权限后重试。</p>}
      <div className="fpcb-panel-tools">
        <label className="fpcb-search">
          <Icon name="search" size={14} />
          <input type="search" value={query} placeholder="搜索位号、器件值、料号或封装" aria-label="搜索元器件"
            onChange={(event) => setQuery(event.target.value)} />
        </label>
        <select className="fpcb-select" value={filter} onChange={(event) => setFilter(event.target.value)} aria-label="筛选元器件">
          <option value="all">全部</option>
          <option value="review">待核对</option>
          <option value="dnp">不贴装</option>
          {!list && <option value="excluded">未计入 BOM</option>}
          {!list && <option value="uncertain">类型待确认</option>}
        </select>
      </div>

      <div className="fpcb-hint" role="status">
        {list ? '清单共 ' + fmtNumber(totals.components, 0) + ' 件，含不贴装 ' + fmtNumber(totals.dnp || 0, 0) + ' 件' :
          '共 ' + audit.length + ' 个位号，' + pending + ' 个待核对'}
        {filtered.length !== records.length && ' · 显示 ' + filtered.length + ' 行'}
        {highlightRefs.length > 0 && ' · 已高亮 ' + highlightRefs.join('、')}
      </div>
      {model?.schematicPages?.some((page) => page.shared) && (
        <div className="fpcb-warning-item">复用子图按文件统计，请按原生实例网表复核位号与数量。</div>
      )}
      {!list && !rows.length && <div className="fpcb-note">暂无可计入 BOM 的原理图器件。板上位号可用于定位和核对。</div>}
      {!list && !model?.board && <div className="fpcb-note">未读取到 PCB，当前仅核对原理图属性。</div>}
      {!records.length ? (
        <EmptyPanel icon="chip" title="没有可统计的物料" text="请打开关联的原理图，确认位号和是否计入 BOM。" />
      ) : !filtered.length ? (
        <EmptyPanel icon="search" title="没有匹配的元器件" text="请调整关键词或筛选条件。" />
      ) : (
        <div className="fpcb-table-wrap">
          <table className="fpcb-table fpcb-table--bom">
            <thead><tr>
              <th>{list ? '位号与数量' : '位号'}</th><th>值与料号</th><th>封装</th><th>装配与核对</th>
            </tr></thead>
            <tbody>
              {filtered.map((row) => {
                const refs = list ? row.refs : [row.ref]
                const selected = highlightRefs.length > 0 && refs.some((ref) => highlightRefs.includes(ref))
                const name = refs.join('、')
                const locate = list ? model?.board && onToggleRefs && (() => onToggleRefs(refs)) : row.canLocate && onLocate && (() => onLocate(row.ref))
                const status = list ? (row.dnp ? '不贴装' : row.onBoard === false ? '不上板' : '贴装') : row.status
                const issue = list ? row.review : row.issues.join('；')
                return (
                  <tr key={refs[0]} className={selected ? 'is-selected' : undefined}>
                    <td>
                      {locate ? <button type="button" className="fpcb-sync-link" onClick={locate}
                        aria-label={'在 PCB 定位 ' + name} title={'在 PCB 定位 ' + name}>{name}</button> : name}
                      {list ? <div>{row.qty} 件</div> : <>
                        <div className="fpcb-hint">{row.label}{row.confidence === 'inferred' && '（推断）'}</div>
                        {row.units > 1 && <div className="fpcb-hint">{row.units} 个单元</div>}
                      </>}
                    </td>
                    <td><BomIdentity row={row} /></td>
                    <td><BomPackage row={row} /></td>
                    <td>
                      {status}{row.dnp && status !== '不贴装' && ' · 不贴装'}
                      {issue && <div className="fpcb-bom-issue">{issue}</div>}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
      <p className="fpcb-note">{list ? '按原理图统计，料号、规格和装配状态不同的物料分列。重复位号请在核对表中确认。' :
        '点击位号可在 PCB 上定位。类型按封装或位号推断，实际选型请核对数据手册与引脚。'}</p>
    </div>
  )
}

export function NetsPanel(props) {
  const model = props.model || {}
  const nets = Array.isArray(model.nets) ? model.nets : []
  const highlightNet = props.highlightNet || ''
  const [query, setQuery] = useState('')
  const [expanded, setExpanded] = useState('')

  const filtered = useMemo(() => {
    const keyword = query.trim().toLowerCase()
    if (!keyword) return nets
    return nets.filter((net) => String(net && net.name || '').toLowerCase().indexOf(keyword) >= 0)
  }, [nets, query])

  const toggleExpand = (name) => {
    setExpanded((current) => (current === name ? '' : name))
  }

  return (
    <div className="fpcb-panel">
      <div className="fpcb-panel-tools">
        <label className="fpcb-search">
          <Icon name="search" size={14} />
          <input
            type="search"
            value={query}
            placeholder="搜索网络名"
            aria-label="搜索网络"
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        {highlightNet ? (
          <button type="button" className="fpcb-btn" onClick={() => props.onToggleNet && props.onToggleNet('')}>
            <Icon name="close" size={13} />
            清除高亮
          </button>
        ) : null}
      </div>

      <p className="fpcb-hint">
        共 {fmtNumber(nets.length, 0)} 个网络{highlightNet ? ' · 画布高亮 ' + highlightNet : ''}
      </p>

      {nets.length === 0 ? (
        <EmptyPanel icon="waypoints" title="没有网络数据" text="PCB 没有网络或未布线；网络表从 PCB 焊盘归属导出。" />
      ) : filtered.length === 0 ? (
        <EmptyPanel icon="search" title="没有匹配的网络" text="换个网络名关键词试试。" />
      ) : (
        <ul className="fpcb-net-list">
          {filtered.map((net, index) => {
            const name = String(net && net.name || '')
            const pins = Array.isArray(net && net.pins) ? net.pins : []
            const count = Number(net && (net.pinCount ?? net.padCount)) || pins.length
            const open = expanded === name
            const active = highlightNet === name
            return (
              <li key={name + index} className={'fpcb-net-row' + (active ? ' is-active' : '')}>
                <div className="fpcb-net-head">
                  <button
                    type="button"
                    className="fpcb-net-toggle"
                    aria-expanded={open}
                    aria-label={open ? '收起焊盘' : '展开焊盘'}
                    onClick={() => toggleExpand(name)}
                  >
                    <Icon name={open ? 'chevron-down' : 'chevron-right'} size={14} />
                  </button>
                  <button
                    type="button"
                    className="fpcb-net-name"
                    title={props.onToggleNet ? '点击在画布上高亮该网络' : name}
                    aria-pressed={active}
                    onClick={() => props.onToggleNet && props.onToggleNet(active ? '' : name)}
                  >
                    {name || '（未命名网络）'}
                  </button>
                  <span className="fpcb-badge fpcb-badge--muted">{fmtNumber(count, 0)} 焊盘</span>
                </div>
                {open ? (
                  pins.length > 0 ? (
                    <div className="fpcb-pin-list">
                      {pins.slice(0, 60).map((pin, pinIndex) => (
                        <span key={pinIndex} className="fpcb-chip fpcb-chip--mono">
                          {String(pin && pin.ref || '')}
                          {pin && pin.pin !== undefined ? '.' + String(pin.pin) : ''}
                        </span>
                      ))}
                      {pins.length > 60 ? <span className="fpcb-hint">其余 {fmtNumber(pins.length - 60, 0)} 个焊盘略</span> : null}
                    </div>
                  ) : (
                    <p className="fpcb-muted">模型没有逐焊盘明细。</p>
                  )
                ) : null}
              </li>
            )
          })}
        </ul>
      )}

      <p className="fpcb-note">高亮只影响画布绘制，不修改工程数据。</p>
    </div>
  )
}

export function ChecksPanel(props) {
  const model = props.model || {}
  const checks = props.checks || model.checks || { items: [], summary: {} }
  const items = Array.isArray(checks.items) ? checks.items : []
  const summary = checks.summary || {}

  const groups = useMemo(() => {
    const result = { error: [], warn: [], info: [] }
    for (const item of items) {
      const level = item && result[item.level] ? item.level : 'info'
      result[level].push(item)
    }
    return result
  }, [items])

  return (
    <div className="fpcb-panel">
      <SectionTitle title={props.draft ? '布线草稿预检' : '源文件检查'} extra={checks.airwires ? '飞线 ' + checks.airwires.length + ' 条' : ''} />
      <div className="fpcb-chip-row" role="group" aria-label="检查等级">
        {[{ id: 'all', icon: 'shield', label: '全部' }, ...LEVELS].map((level) => (
          <button type="button" key={level.id} aria-pressed={props.level === level.id}
            className={'fpcb-btn fpcb-btn--tiny' + (props.level === level.id ? ' fpcb-btn--soft' : '')}
            onClick={() => props.setLevel(level.id)}>
            <Icon name={level.icon} size={13} />
            {level.label} {fmtNumber(level.id === 'all' ? items.length : summary[level.id] ?? groups[level.id].length, 0)}
          </button>
        ))}
      </div>
      {checks.rules && <div className="fpcb-hint">
        {Object.entries({ minTraceWidthMm: '线宽', minClearanceMm: '间距', minDrillMm: '孔径', minAnnularRingMm: '孔环', minEdgeClearanceMm: '板边间距' })
          .filter(([key]) => Number.isFinite(checks.rules[key])).map(([key, title]) => title + ' ≥ ' + fmtMm(checks.rules[key], 3)).join(' · ')}
      </div>}

      {items.length === 0 ? (
        <EmptyPanel icon="shield" title="没有检查项" text="工程数据不足或检查未运行；检查由 PCB 与原理图解析结果生成。" />
      ) : props.level !== 'all' && !groups[props.level]?.length ? (
        <EmptyPanel icon="shield" title="该等级没有检查项" text="选择其他等级或查看全部检查项。" />
      ) : (
        LEVELS.map((level) => {
          if (props.level !== 'all' && props.level !== level.id) return null
          const list = groups[level.id]
          if (!list || list.length === 0) return null
          return (
            <section key={level.id} className="fpcb-check-group">
              <SectionTitle title={level.label} extra={fmtNumber(list.length, 0) + ' 条'} />
              <ul className="fpcb-check-list">
                {list.map((item, index) => (
                  <li key={(item && item.id ? item.id : level.id) + index} className={'fpcb-check-item fpcb-check-item--' + level.id}>
                    <span className="fpcb-check-icon" aria-hidden="true">
                      <Icon name={level.icon} size={14} />
                    </span>
                    <div className="fpcb-check-body">
                      <div className="fpcb-check-title">{item && item.title ? item.title : '检查项'}</div>
                      {item && item.detail ? <div className="fpcb-check-detail">{String(item.detail)}</div> : null}
                      {Number.isFinite(item?.location?.x) && Number.isFinite(item.location.y) && (
                        <div className="fpcb-chip-row">
                          <button type="button" className="fpcb-btn fpcb-btn--tiny fpcb-btn--soft" onClick={() => props.onLocate(item)}>
                            <Icon name="crosshair" size={13} />定位 PCB
                          </button>
                          <span className="fpcb-hint">{[item.location.layer, item.location.net, fmtNumber(item.location.x, 3) + ', ' + fmtNumber(item.location.y, 3) + ' mm'].filter(Boolean).join(' · ')}</span>
                        </div>
                      )}
                      {item && Array.isArray(item.refs) && item.refs.length > 0 ? (
                        <div className="fpcb-chip-row">
                          {item.refs.slice(0, 12).map((ref, refIndex) => (
                            <span key={refIndex} className="fpcb-chip fpcb-chip--mono">{String(ref)}</span>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )
        })
      )}

      <p className="fpcb-note">检查按规则实现，不等价于厂商 DRC/ERC 全量校验。</p>
    </div>
  )
}

function initialQuoteForm(model) {
  const quote = model && model.quote ? model.quote : null
  const board = model && model.board ? model.board : null
  const inputs = (quote && quote.inputs) || {}
  const bbox = board && board.bbox ? board.bbox : {}
  return {
    qty: String(inputs.qty || 10),
    layers: String(inputs.layers || (board && board.copperLayerCount) || 2),
    thicknessMm: String(inputs.thicknessMm || (board && board.thicknessMm) || 1.6),
    copperOz: String(inputs.copperOz || 1),
    surface: inputs.surface || 'HASL',
    leadTimeDays: String(inputs.leadTimeDays || 5)
  }
}

export function QuotePanel(props) {
  const model = props.model || {}
  const board = model.board || null
  const stats = (board && board.stats) || {}
  const [form, setForm] = useState(() => initialQuoteForm(model))
  const [quote, setQuote] = useState(() => (model.quote ? model.quote : null))
  const [status, setStatus] = useState('idle')
  const [error, setError] = useState('')

  useEffect(() => {
    setForm(initialQuoteForm(model))
    setQuote(model && model.quote ? model.quote : null)
    setStatus('idle')
    setError('')
  }, [model])

  const patch = (key, value) => {
    setForm((current) => ({ ...current, [key]: value }))
  }

  const estimate = async () => {
    if (status === 'loading') return
    setStatus('loading')
    setError('')
    try {
      const inputs = {
        qty: Number(form.qty) || 1,
        layers: Number(form.layers) || 2,
        thicknessMm: Number(form.thicknessMm) || 1.6,
        copperOz: Number(form.copperOz) || 1,
        surface: form.surface,
        leadTimeDays: Number(form.leadTimeDays) || 5
      }
      const next = await api.quote(props.projectPath, inputs, props.workspace)
      setQuote(next)
      setForm(initialQuoteForm({ quote: next, board }))
      setStatus('idle')
    } catch (requestError) {
      setStatus('idle')
      setError(api.describeError(requestError))
    }
  }

  const assumptions = quote && Array.isArray(quote.assumptions) ? quote.assumptions : []
  const notes = quote && Array.isArray(quote.notes) ? quote.notes : []
  const warnings = quote && Array.isArray(quote.warnings) ? quote.warnings : []
  const lines = quote && Array.isArray(quote.lines) ? quote.lines : []
  const currency = quote && quote.currency ? quote.currency : 'CNY'

  return (
    <div className="fpcb-panel">
      <SectionTitle title="报价参数" extra={board && board.bbox ? fmtNumber(board.bbox.w, 1) + ' × ' + fmtNumber(board.bbox.h, 1) + ' mm' : ''} />
      <div className="fpcb-form-grid">
        <label className="fpcb-form-field">
          <span className="fpcb-form-label">数量（片）</span>
          <input
            className="fpcb-input"
            type="number"
            min="1"
            max="100000"
            value={form.qty}
            onChange={(event) => patch('qty', event.target.value)}
          />
        </label>
        <label className="fpcb-form-field">
          <span className="fpcb-form-label">层数</span>
          <input
            className="fpcb-input"
            type="number"
            min="1"
            max="32"
            value={form.layers}
            onChange={(event) => patch('layers', event.target.value)}
          />
        </label>
        <label className="fpcb-form-field">
          <span className="fpcb-form-label">板厚</span>
          <select className="fpcb-select" value={form.thicknessMm} onChange={(event) => patch('thicknessMm', event.target.value)}>
            {THICKNESS_OPTIONS.map((value) => (
              <option key={value} value={value}>{value} mm</option>
            ))}
          </select>
        </label>
        <label className="fpcb-form-field">
          <span className="fpcb-form-label">铜厚</span>
          <select className="fpcb-select" value={form.copperOz} onChange={(event) => patch('copperOz', event.target.value)}>
            {COPPER_OPTIONS.map((value) => (
              <option key={value} value={value}>{value} oz</option>
            ))}
          </select>
        </label>
        <label className="fpcb-form-field fpcb-form-field--wide">
          <span className="fpcb-form-label">表面处理</span>
          <select className="fpcb-select" value={form.surface} onChange={(event) => patch('surface', event.target.value)}>
            {SURFACE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
        </label>
        <label className="fpcb-form-field">
          <span className="fpcb-form-label">交期</span>
          <select className="fpcb-select" value={form.leadTimeDays} onChange={(event) => patch('leadTimeDays', event.target.value)}>
            {LEAD_TIME_OPTIONS.map((value) => (
              <option key={value} value={value}>{value} 天</option>
            ))}
          </select>
        </label>
      </div>

      <div className="fpcb-panel-tools">
        <button type="button" className="fpcb-btn fpcb-btn--primary" onClick={estimate} disabled={status === 'loading'}>
          <Icon name={status === 'loading' ? 'refresh' : 'calculator'} size={14} />
          {status === 'loading' ? '估算中…' : '重新估算'}
        </button>
        <span className="fpcb-hint">
          参考孔数 {fmtNumber(stats.drillCount, 0)}，贴片焊盘 {fmtNumber(stats.pads, 0)}
        </span>
      </div>

      <p className="fpcb-note fpcb-note--strong">规则化估算，正式报价以厂商询价为准；不构成合同或下单依据。</p>

      {error ? (
        <div className="fpcb-error-box" role="alert">
          <Icon name="alert-circle" size={15} />
          <div>
            <strong>估算失败</strong>
            <span>{error}</span>
            <button type="button" className="fpcb-btn fpcb-btn--tiny" onClick={estimate}>重试</button>
          </div>
        </div>
      ) : null}

      {!quote ? (
        <EmptyPanel icon="calculator" title="还没有报价数据" text="工程缺少板框尺寸，或宿主未返回报价；填写参数后点「重新估算」。">
          <button type="button" className="fpcb-btn fpcb-btn--soft" onClick={estimate} disabled={status === 'loading'}>按当前参数估算</button>
        </EmptyPanel>
      ) : (
        <>
          <SectionTitle title="分项" extra={quote.schema || ''} />
          <div className="fpcb-table-wrap">
            <table className="fpcb-table fpcb-quote-table">
              <thead>
                <tr>
                  <th>项目</th>
                  <th>说明</th>
                  <th className="fpcb-cell-num">金额</th>
                </tr>
              </thead>
              <tbody>
                {lines.map((line, index) => (
                  <tr key={(line && line.key ? line.key : 'line') + index}>
                    <td>{line && line.label ? line.label : '—'}</td>
                    <td className="fpcb-muted">{line && line.detail ? String(line.detail) : '—'}</td>
                    <td className="fpcb-cell-num">{fmtMoney(line && line.amount, currency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="fpcb-quote-total">
            <div>
              <span className="fpcb-quote-total-label">合计</span>
              <strong>{fmtMoney(quote.total, currency)}</strong>
            </div>
            <div>
              <span className="fpcb-quote-total-label">单片</span>
              <strong>{fmtMoney(quote.unitPrice, currency)}</strong>
            </div>
            <span className="fpcb-badge fpcb-badge--muted">{currency}</span>
          </div>

          {assumptions.length > 0 ? (
            <>
              <SectionTitle title="估算假设" />
              <ul className="fpcb-assume-list">
                {assumptions.map((text, index) => <li key={index}>{String(text)}</li>)}
              </ul>
            </>
          ) : null}

          {notes.length > 0 ? (
            <>
              <SectionTitle title="说明" />
              <ul className="fpcb-assume-list">
                {notes.map((text, index) => <li key={index}>{String(text)}</li>)}
              </ul>
            </>
          ) : null}

          {warnings.length > 0 ? (
            <ul className="fpcb-warning-list">
              {warnings.map((text, index) => (
                <li key={index} className="fpcb-warning-item">
                  <Icon name="warning" size={13} />
                  <span>{String(text)}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </>
      )}
    </div>
  )
}
