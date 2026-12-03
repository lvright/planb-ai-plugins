/**
 * 数据表格：BOM、制造工艺、报价与 DFM 风险。
 *
 * 只消费 decode.js 收敛后的结构，字段缺失时降级为破折号或空状态；
 * 金额、工时、占比都用 token 样式排版，不写死品牌色。
 */
import React, { useMemo, useState } from 'react'
import {
  BOM_GROUP_LABELS,
  confidenceLabel,
  formatCny,
  formatDays,
  formatHours,
  formatNumber,
  formatPercent,
  groupBomByGroup,
  groupProcessByStage,
  severityLabel,
} from './decode.js'

/** 报价分组 id → 中文；宿主给 name 时优先用 name。 */
const COST_GROUP_LABELS = {
  design: '设计',
  material: '材料',
  'standard-parts': '标准件',
  standardParts: '标准件',
  machining: '加工',
  'heat-treatment': '热处理',
  heatTreatment: '热处理',
  tryout: '试模',
  management: '管理费',
  'risk-reserve': '风险储备',
  risk: '风险储备',
  profit: '利润',
  tax: '税金',
  other: '其他',
}

function costGroupLabel(group) {
  const id = typeof group.id === 'string' ? group.id : ''
  const name = typeof group.name === 'string' ? group.name.trim() : ''
  if (name && name !== id) return name
  return COST_GROUP_LABELS[id] || COST_GROUP_LABELS[id.toLowerCase()] || name || id || '其他'
}

function dash(value) {
  const source = typeof value === 'string' ? value.trim() : ''
  return source === '' ? '—' : source
}

/** 成本驱动影响等级：宿主给 high/medium/low 时映射中文，已是中文或未知值原样保留。 */
const IMPACT_LABELS = { high: '高', medium: '中', low: '低' }

function impactLabel(value) {
  const source = typeof value === 'string' ? value.trim() : ''
  if (!source) return ''
  return IMPACT_LABELS[source.toLowerCase()] || source
}

function SectionHead({ title, sub, side }) {
  return (
    <div className="fhmold-section-head">
      <h3 className="fhmold-section-title">{title}</h3>
      {sub ? <span className="fhmold-section-sub">{sub}</span> : null}
      {side ? <span className="fhmold-section-side">{side}</span> : null}
    </div>
  )
}

function TableEmpty({ title, desc }) {
  return (
    <div className="fhmold-empty">
      <div className="fhmold-empty-icon" aria-hidden="true">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 6h16M4 12h16M4 18h10" />
        </svg>
      </div>
      <div className="fhmold-empty-title">{title}</div>
      <div className="fhmold-empty-desc">{desc}</div>
    </div>
  )
}

/** BOM 表：先按自制件 / 冲头 / 外购件给分组摘要，再给类别过滤与明细。 */
export function BomTable({ rows }) {
  const source = Array.isArray(rows) ? rows : []
  const groups = useMemo(() => groupBomByGroup(source), [source])
  const profilePunchRows = useMemo(() => source.filter((row) => row.group === 'punch' && row.profile), [source])
  const [group, setGroup] = useState('all')
  const visible = group === 'all' ? source : source.filter((row) => (row.group || 'other') === group)
  const totals = useMemo(() => {
    let qty = 0
    let amount = 0
    for (const row of visible) {
      qty += Number(row.qty) || 0
      amount += Number(row.amountCny) || 0
    }
    return { qty, amount }
  }, [visible])

  if (source.length === 0) {
    return <TableEmpty title="BOM 为空" desc="方案 JSON 的 bom 与 design.plates/punches/standardParts 都没有明细；请重新生成方案，或用 hardware_scheme_generate 输出完整方案。" />
  }

  return (
    <div className="fhmold-bom">
      <div className="fhmold-bom-summary">
        {groups.map((bucket) => (
          <div className="fhmold-bom-group" key={bucket.id}>
            <span className="fhmold-bom-group-head">
              <span className={'fhmold-tag is-' + bucket.id}>{BOM_GROUP_LABELS[bucket.id]}</span>
              <span className="fhmold-bom-group-count">{bucket.count} 项</span>
            </span>
            <span className="fhmold-bom-group-amount">{formatCny(bucket.amountCny)}</span>
            <span className="fhmold-bom-group-sub">
              数量 {formatNumber(bucket.qty, bucket.qty % 1 === 0 ? 0 : 1)}
              {bucket.id === 'punch' && profilePunchRows.length > 0 ? ' · 异形 ' + profilePunchRows.length + ' 项' : ''}
            </span>
          </div>
        ))}
      </div>
      <div className="fhmold-table-toolbar is-card">
        <div className="fhmold-chips" role="group" aria-label="BOM 分组过滤">
          <button type="button" className={'fhmold-chip is-sm' + (group === 'all' ? ' is-on' : '')} onClick={() => setGroup('all')}>
            全部 {source.length}
          </button>
          {groups.map((bucket) => (
            <button
              key={bucket.id}
              type="button"
              className={'fhmold-chip is-sm' + (group === bucket.id ? ' is-on' : '')}
              onClick={() => setGroup(bucket.id)}
            >
              {BOM_GROUP_LABELS[bucket.id]} {bucket.count}
            </button>
          ))}
        </div>
        <span className="fhmold-muted" style={{ marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 10.5, whiteSpace: 'nowrap' }}>
          {profilePunchRows.length > 0 ? <span className="fhmold-tag is-punch" title="矩形/长槽/端子口等异形冲头单独保留在冲头分组">异形冲头 {profilePunchRows.length} 项</span> : null}
          单价与金额为参考估算（CNY）
        </span>
      </div>
      <div className="fhmold-card fhmold-bom-card">
        <div className="fhmold-table-scroll">
          <table className="fhmold-table">
            <thead>
              <tr>
                <th className="is-num" style={{ width: 40 }}>序号</th>
                <th>分组</th>
                <th>名称</th>
                <th>规格</th>
                <th>标准</th>
                <th>材质</th>
                <th className="is-num">数量</th>
                <th>单位</th>
                <th className="is-num">单价</th>
                <th className="is-num">金额</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((row, index) => (
                <tr key={(row.no || index + 1) + '-' + row.name + '-' + index}>
                  <td className="is-num">{formatNumber(row.no || index + 1, 0)}</td>
                  <td><span className={'fhmold-tag is-' + row.group}>{BOM_GROUP_LABELS[row.group] || '其他'}</span></td>
                  <td className="is-strong">
                    {dash(row.name)}
                    {row.profile ? <span className="fhmold-tag is-punch" style={{ marginLeft: 6 }} title={row.kindLabel + (row.shapeLabel ? ' · ' + row.shapeLabel : '')}>异形冲头</span> : null}
                  </td>
                  <td>{dash(row.spec)}</td>
                  <td className="is-mono">{dash(row.standard)}</td>
                  <td>{dash(row.material)}</td>
                  <td className="is-num">{formatNumber(row.qty, row.qty % 1 === 0 ? 0 : 1)}</td>
                  <td>{dash(row.unit)}</td>
                  <td className="is-num">{formatCny(row.unitPriceCny)}</td>
                  <td className="is-num">{formatCny(row.amountCny)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="fhmold-table-foot">
          <span className="is-left">显示 {visible.length} / {source.length} 项</span>
          <span>数量合计 <strong>{formatNumber(totals.qty, totals.qty % 1 === 0 ? 0 : 1)}</strong></span>
          <span>金额合计 <strong>{formatCny(totals.amount)}</strong></span>
        </div>
      </div>
    </div>
  )
}

/** 工艺卡：按阶段分组，保持路线顺序；工时合计与交期同屏。 */
export function ProcessTable({ route, leadTimeDays, fallbackPlan }) {
  const rows = Array.isArray(route) ? route : []
  const groups = useMemo(() => groupProcessByStage(rows), [rows])
  const totals = useMemo(() => {
    let hours = 0
    let amount = 0
    for (const row of rows) {
      hours += Number(row.hours) || 0
      amount += Number(row.amountCny) || 0
    }
    return { hours, amount }
  }, [rows])

  if (rows.length === 0) {
    return <TableEmpty title="工艺路线为空" desc="方案 JSON 的 process 与 design.processPlan 都没有工序；请重新生成方案后查看模具加工工艺。" />
  }

  return (
    <div>
      <div className="fhmold-table-toolbar is-card">
        <span className="fhmold-muted" style={{ fontSize: 10.5 }}>
          共 {rows.length} 道工序 · {groups.length} 个阶段 · 合计 {formatHours(totals.hours)} · {formatCny(totals.amount)}
        </span>
        <span className="fhmold-badge is-accent" style={{ marginLeft: 'auto' }}>交期 {formatDays(leadTimeDays)}</span>
      </div>
      {fallbackPlan ? (
        <div className="fhmold-mfg-banner">
          <b>工序计划来自设计方案</b>
          <span>方案未内联制造工时与费率，下表只展示设计工序顺序；工时与金额以方案制造工艺章节为准。</span>
        </div>
      ) : null}
      <div>
        {groups.map((bucket, groupIndex) => (
          <div className="fhmold-stage-group" key={bucket.stage + '-' + groupIndex}>
            <div className="fhmold-stage-head">
              <span className="fhmold-stage-name">
                <span className="fhmold-stage-index">{bucket.rows.length}</span>
                {bucket.stage}
              </span>
              <span className="fhmold-stage-meta">
                <span>{formatHours(bucket.hours)}</span>
                <span>{formatCny(bucket.amountCny)}</span>
              </span>
            </div>
            <div className="fhmold-table-scroll">
              <table className="fhmold-table">
                <thead>
                  <tr>
                    <th className="is-num" style={{ width: 40 }}>序号</th>
                    <th>工序</th>
                    <th>车间</th>
                    <th className="is-num">工时 h</th>
                    <th className="is-num">费率</th>
                    <th className="is-num">金额</th>
                    <th>备注</th>
                  </tr>
                </thead>
                <tbody>
                  {bucket.rows.map((row, index) => (
                    <tr key={(row.seq || index + 1) + '-' + row.name + '-' + index}>
                      <td className="is-num">{formatNumber(row.seq || index + 1, 0)}</td>
                      <td className="is-strong">{dash(row.name)}</td>
                      <td>{dash(row.workshop)}</td>
                      <td className="is-num">{row.hours > 0 ? formatNumber(row.hours, 1) : '—'}</td>
                      <td className="is-num">{row.rateCnyPerHour > 0 ? formatCny(row.rateCnyPerHour) : '—'}</td>
                      <td className="is-num">{row.amountCny > 0 ? formatCny(row.amountCny) : '—'}</td>
                      <td className="is-mono">{dash(row.note)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>
      <div className="fhmold-table-foot">
        <span>工序 {rows.length} 道</span>
        <span>合计工时 <strong>{formatHours(totals.hours)}</strong></span>
        <span>合计金额 <strong>{formatCny(totals.amount)}</strong></span>
        <span>交期 <strong>{formatDays(leadTimeDays)}</strong></span>
      </div>
    </div>
  )
}

/** 矩阵式敏感性：行是变化因子，列是可比方案，同因子下最低总价高亮。 */
function SensitivityMatrix({ matrix }) {
  const columns = useMemo(() => {
    const names = []
    for (const factor of matrix) {
      for (const option of factor.options) {
        if (!names.includes(option.label)) names.push(option.label)
      }
    }
    return names
  }, [matrix])
  if (matrix.length === 0 || columns.length === 0) return null
  return (
    <div className="fhmold-sensitivity-scroll">
      <table className="fhmold-table">
        <thead>
          <tr>
            <th>变化因子</th>
            {columns.map((column, index) => <th key={column + '-' + index} className="is-num">{column}</th>)}
          </tr>
        </thead>
        <tbody>
          {matrix.map((factor) => {
            const values = factor.options.map((option) => option.totalCny)
            const best = Math.min(...values)
            return (
              <tr key={factor.factor}>
                <td className="is-strong">{factor.label}</td>
                {columns.map((column, index) => {
                  const option = factor.options.find((item) => item.label === column)
                  if (!option) return <td key={column + '-' + index} className="is-num">—</td>
                  return (
                    <td key={column + '-' + index} className={'is-num' + (option.totalCny === best ? ' is-best' : '')}>
                      {formatCny(option.totalCny)}
                    </td>
                  )
                })}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

/** 扁平敏感性：契约 §6 的 deltaPct 行，总价与变化幅度同屏，涨跌用语义色区分。 */
function SensitivityRows({ rows }) {
  if (rows.length === 0) return null
  const values = rows.map((row) => row.totalCny).filter((value) => typeof value === 'number')
  const best = values.length > 0 ? Math.min(...values) : null
  return (
    <div className="fhmold-sensitivity-scroll">
      <table className="fhmold-table">
        <thead>
          <tr>
            <th>变化因子</th>
            <th className="is-num">总价</th>
            <th className="is-num">变化幅度</th>
            <th>说明</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const deltaClass = row.deltaPct === null
              ? ''
              : row.deltaPct > 0 ? ' fhmold-delta is-up' : row.deltaPct < 0 ? ' fhmold-delta is-down' : ' fhmold-delta'
            return (
              <tr key={row.id}>
                <td className="is-strong">{row.label}</td>
                <td className={'is-num' + (best !== null && row.totalCny === best ? ' is-best' : '')}>
                  {row.totalCny !== null ? formatCny(row.totalCny) : '—'}
                </td>
                <td className={'is-num' + deltaClass}>
                  {row.deltaPct === null ? '—' : (row.deltaPct > 0 ? '+' : '') + formatPercent(row.deltaPct, 1)}
                </td>
                <td className="is-mono">{dash(row.note)}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

/** 报价：估算区间 + 总价卡 + 分组占比 + 明细 + 敏感性 + 条款。 */
export function QuotePanel({ cost }) {
  const data = cost && typeof cost === 'object' ? cost : {}
  const lines = Array.isArray(data.lines) ? data.lines : []
  const groups = Array.isArray(data.groups) ? data.groups : []
  const totalCny = Number(data.totalCny) || 0
  const terms = data.terms && typeof data.terms === 'object' ? data.terms : {}
  const estimate = data.estimate && typeof data.estimate === 'object' ? data.estimate : null
  const drivers = Array.isArray(data.drivers) ? data.drivers : []
  const assumptions = Array.isArray(data.assumptions) ? data.assumptions : []
  const sensitivity = Array.isArray(data.sensitivity) ? data.sensitivity : []
  const sensitivityMatrix = Array.isArray(data.sensitivityMatrix) ? data.sensitivityMatrix : []

  if (lines.length === 0 && groups.length === 0 && totalCny === 0 && !estimate) {
    return <TableEmpty title="报价数据为空" desc="方案 JSON 的 cost 字段没有明细；请重新生成方案，或用 hardware_quote 重算报价后查看。" />
  }

  const groupTotal = groups.reduce((sum, group) => sum + (Number(group.amountCny) || 0), 0)
  const estimateTypical = estimate && estimate.typicalCny !== null && estimate.typicalCny !== undefined ? estimate.typicalCny : totalCny
  const lowShare = estimate && typeof estimate.lowPct === 'number' ? '-' + formatPercent(estimate.lowPct, 1) : ''
  const highShare = estimate && typeof estimate.highPct === 'number' ? '+' + formatPercent(estimate.highPct, 1) : ''
  const confidenceClass = !estimate || !estimate.confidence
    ? 'is-medium'
    : estimate.confidence === 'high' ? 'is-ok' : estimate.confidence === 'medium' ? 'is-medium' : 'is-bad'
  const hasSensitivity = sensitivity.length > 0 || sensitivityMatrix.length > 0

  return (
    <div>
      {estimate ? (
        <div className="fhmold-estimate" data-cost-estimate="1">
          <div className="fhmold-estimate-main">
            <span className="fhmold-estimate-label">规则估算区间</span>
            <span className="fhmold-estimate-typical">{formatCny(estimateTypical)}</span>
            <span className="fhmold-estimate-range">
              区间 {typeof estimate.lowCny === 'number' ? formatCny(estimate.lowCny) : '—'} – {typeof estimate.highCny === 'number' ? formatCny(estimate.highCny) : '—'}
              {lowShare || highShare ? '（' + lowShare + (lowShare && highShare ? ' / ' : '') + highShare + '）' : ''}
            </span>
            <span className="fhmold-estimate-note">{estimate.method || '规则区间'} · 规则估算，非厂商报价</span>
          </div>
          <div className="fhmold-estimate-side">
            {estimate.confidence ? (
              <span className={'fhmold-badge ' + confidenceClass} title="估算置信度由可解释规则给出">
                置信度 {confidenceLabel(estimate.confidence) || estimate.confidence}
              </span>
            ) : null}
            {estimate.basis.length > 0 ? <span className="fhmold-estimate-basis">{estimate.basis.join(' · ')}</span> : null}
            {data.hasRfq ? <span className="fhmold-badge is-accent">已生成供应商询价包</span> : null}
          </div>
        </div>
      ) : null}
      <div className="fhmold-quote-summary">
        <div className="fhmold-quote-total">
          <span className="fhmold-quote-total-label">模具总价（参考估算）</span>
          <span className="fhmold-quote-total-value">{formatCny(totalCny)}</span>
          <span className="fhmold-quote-total-sub">{data.currency || 'CNY'} · {data.regionName || data.region || '未指定地区'}</span>
        </div>
        <div className="fhmold-stat">
          <span className="fhmold-stat-label">单件分摊</span>
          <span className="fhmold-stat-value">{data.perPartCny > 0 ? formatCny(data.perPartCny) : '—'}</span>
          <span className="fhmold-stat-sub">模具总价按订单量摊销</span>
        </div>
        <div className="fhmold-stat">
          <span className="fhmold-stat-label">报价单号</span>
          <span className="fhmold-stat-value fhmold-mono" style={{ fontSize: 12.5 }}>{data.quoteNo || '—'}</span>
          <span className="fhmold-stat-sub">由输入内容确定性派生</span>
        </div>
        <div className="fhmold-stat">
          <span className="fhmold-stat-label">报价有效期</span>
          <span className="fhmold-stat-value">{formatDays(terms.validityDays)}</span>
          <span className="fhmold-stat-sub">交付周期 {formatDays(terms.leadTimeDays)}</span>
        </div>
      </div>

      <div className="fhmold-quote-block">
        <SectionHead title="成本分组" sub={'分组合计 ' + formatCny(groupTotal)} />
        <div className="fhmold-card fhmold-card-pad">
          {groups.length === 0 ? (
            <div className="fhmold-table-empty">没有成本分组数据。</div>
          ) : groups.map((group) => {
            const share = Math.max(0, Math.min(100, Number(group.sharePct) || 0))
            return (
              <div className="fhmold-group-row" key={group.id}>
                <span className="fhmold-group-name" title={costGroupLabel(group)}>{costGroupLabel(group)}</span>
                <span className="fhmold-bar-track" role="presentation">
                  <span className="fhmold-bar-fill" style={{ width: share + '%' }} />
                </span>
                <span className="fhmold-group-amount">{formatCny(group.amountCny)}</span>
                <span className="fhmold-group-share">{formatPercent(share, 1)}</span>
              </div>
            )
          })}
        </div>
      </div>

      {data.breakdown.length > 0 ? (
        <div className="fhmold-quote-block">
          <SectionHead title="成本构成" sub="材料 / 标准件 / 加工 / 热处理 / 试模 / 管理 / 风险 / 利润 / 税" />
          <div className="fhmold-card fhmold-card-pad">
            {data.breakdown.map((item) => {
              const share = totalCny > 0 ? Math.max(0, Math.min(100, (item.amountCny / totalCny) * 100)) : 0
              return (
                <div className="fhmold-group-row" key={item.id}>
                  <span className="fhmold-group-name">{item.label}</span>
                  <span className="fhmold-bar-track" role="presentation">
                    <span className="fhmold-bar-fill" style={{ width: share + '%' }} />
                  </span>
                  <span className="fhmold-group-amount">{formatCny(item.amountCny)}</span>
                  <span className="fhmold-group-share">{formatPercent(share, 1)}</span>
                </div>
              )
            })}
          </div>
        </div>
      ) : null}

      {drivers.length > 0 ? (
        <div className="fhmold-quote-block">
          <SectionHead title="成本驱动" sub={'共 ' + drivers.length + ' 项 · 规则估算'} />
          <div className="fhmold-card fhmold-card-pad">
            <ul className="fhmold-list">
              {drivers.map((driver) => (
                <li className="fhmold-list-item" key={driver.id}>
                  {driver.name}{driver.impact ? ' · 影响 ' + impactLabel(driver.impact) : ''}{driver.note ? '：' + driver.note : ''}
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}

      <div className="fhmold-quote-block">
        <SectionHead title="报价明细" sub={'共 ' + lines.length + ' 行'} />
        <div className="fhmold-card" style={{ overflow: 'hidden' }}>
          {lines.length === 0 ? (
            <div className="fhmold-table-empty">没有报价明细。</div>
          ) : (
            <div className="fhmold-table-scroll">
              <table className="fhmold-table">
                <thead>
                  <tr>
                    <th className="is-num" style={{ width: 40 }}>序号</th>
                    <th>分组</th>
                    <th>项目</th>
                    <th>规格</th>
                    <th className="is-num">数量</th>
                    <th>单位</th>
                    <th className="is-num">单价</th>
                    <th className="is-num">金额</th>
                    <th>备注</th>
                  </tr>
                </thead>
                <tbody>
                  {lines.map((line, index) => (
                    <tr key={(line.no || index + 1) + '-' + line.item + '-' + index}>
                      <td className="is-num">{formatNumber(line.no || index + 1, 0)}</td>
                      <td><span className="fhmold-tag">{costGroupLabel({ id: line.group, name: '' })}</span></td>
                      <td className="is-strong">{dash(line.item)}</td>
                      <td>{dash(line.spec)}</td>
                      <td className="is-num">{formatNumber(line.qty, line.qty % 1 === 0 ? 0 : 1)}</td>
                      <td>{dash(line.unit)}</td>
                      <td className="is-num">{formatCny(line.unitPriceCny)}</td>
                      <td className="is-num">{formatCny(line.amountCny)}</td>
                      <td className="is-mono">{dash(line.note)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="fhmold-table-foot">
            <span className="is-left">合计 <strong>{formatCny(totalCny)}</strong></span>
            <span>{data.exTaxCny > 0 ? '不含税 ' + formatCny(data.exTaxCny) : '含税口径以条款为准'}</span>
          </div>
        </div>
      </div>

      <div className="fhmold-quote-block">
        <SectionHead title="敏感性分析" sub="其他条件不变时总价随参数变化" />
        <div className="fhmold-card" style={{ overflow: 'hidden' }}>
          {hasSensitivity ? (
            <>
              <SensitivityMatrix matrix={sensitivityMatrix} />
              <SensitivityRows rows={sensitivity} />
            </>
          ) : (
            <div className="fhmold-table-empty">方案未提供敏感性分析。</div>
          )}
          {hasSensitivity ? (
            <div className="fhmold-table-foot">
              <span className="is-left">高亮为同因子下最低总价</span>
              <span>仅作报价参考，实际以评审为准</span>
            </div>
          ) : null}
        </div>
      </div>

      <div className="fhmold-quote-block">
        <SectionHead title="报价条款" />
        <div className="fhmold-card fhmold-card-pad">
          <div className="fhmold-terms">
            <span className="fhmold-terms-label">报价有效期</span>
            <span className="fhmold-terms-value">{formatDays(terms.validityDays)}</span>
            <span className="fhmold-terms-label">交付周期</span>
            <span className="fhmold-terms-value">{formatDays(terms.leadTimeDays)}</span>
            <span className="fhmold-terms-label">付款方式</span>
            <span className="fhmold-terms-value">{dash(terms.payment)}</span>
            <span className="fhmold-terms-label">条款说明</span>
            <span className="fhmold-terms-value">{dash(terms.note)}</span>
          </div>
          {Array.isArray(data.notes) && data.notes.length > 0 ? (
            <ul className="fhmold-list" style={{ marginTop: 9 }}>
              {data.notes.map((note, index) => <li className="fhmold-list-item" key={index}>{note}</li>)}
            </ul>
          ) : null}
        </div>
      </div>

      {assumptions.length > 0 ? (
        <div className="fhmold-quote-block">
          <SectionHead title="估算假设" sub={assumptions.length + ' 条'} />
          <div className="fhmold-card fhmold-card-pad">
            <ul className="fhmold-list">
              {assumptions.map((item, index) => <li className="fhmold-list-item is-assume" key={index}>{item}</li>)}
            </ul>
            <div className="fhmold-estimate-disclaimer">以上为规则估算口径；实际价格随地区、供应商、精度与交期波动，以厂商报价为准。</div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

/** DFM 风险清单：high / medium / low 用宿主语义 token 配色。 */
export function RiskList({ risks }) {
  const source = Array.isArray(risks) ? risks : []
  const order = { high: 0, medium: 1, low: 2 }
  const sorted = useMemo(() => [...source].sort((left, right) => (order[left.severity] ?? 3) - (order[right.severity] ?? 3)), [source])
  const counts = useMemo(() => {
    const result = { high: 0, medium: 0, low: 0 }
    for (const risk of source) {
      if (result[risk.severity] !== undefined) result[risk.severity] += 1
    }
    return result
  }, [source])

  if (source.length === 0) {
    return <TableEmpty title="未识别到工艺风险" desc="方案的风险清单为空，说明输入分析没有给出孔边距、折弯半径、毛刺方向等风险项；仍建议出图前人工复核。" />
  }

  return (
    <div>
      <div className="fhmold-table-toolbar is-card">
        <span className="fhmold-risk-counts">
          <span className="fhmold-badge is-high">高 {counts.high}</span>
          <span className="fhmold-badge is-medium">中 {counts.medium}</span>
          <span className="fhmold-badge is-low">低 {counts.low}</span>
        </span>
        <span className="fhmold-muted" style={{ marginLeft: 'auto', fontSize: 10.5 }}>按严重程度排序</span>
      </div>
      <div className="fhmold-risk-list">
        {sorted.map((risk) => (
          <article className={'fhmold-risk is-' + risk.severity} key={risk.code + '-' + risk.title}>
            <div className="fhmold-risk-head">
              <span className={'fhmold-badge is-' + risk.severity}>{severityLabel(risk.severity)}</span>
              <span className="fhmold-risk-title">{risk.title}</span>
              <span className="fhmold-risk-code">{risk.code}</span>
            </div>
            {risk.detail ? <div className="fhmold-risk-detail">{risk.detail}</div> : null}
            {risk.suggestion ? (
              <div className="fhmold-risk-suggestion"><b>建议：</b>{risk.suggestion}</div>
            ) : null}
          </article>
        ))}
      </div>
    </div>
  )
}
