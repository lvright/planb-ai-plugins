/**
 * 数据表格：BOM、模具工艺、报价与 DFM 风险。
 *
 * 只消费 decode.js 收敛后的结构，字段缺失时降级为破折号或空状态；
 * 金额、工时、占比都用 token 样式排版，不写死品牌色。
 */
import React, { useMemo, useState } from 'react'
import {
  confidenceLabel,
  formatCny,
  formatDays,
  formatHours,
  formatNumber,
  formatPercent,
  groupBomByCategory,
  groupProcessByStage,
  severityLabel,
} from './decode.js'

/** BOM 类别 id → 中文；宿主的 standard-parts 类别 id 或中文名都能显示。 */
const BOM_CATEGORY_LABELS = {
  'mold-base': '模架',
  moldbase: '模架',
  'guide-pin': '导柱',
  'guide-bush': '导套',
  'guide-bushing': '导套',
  'return-pin': '回针',
  'ejector-pin': '顶针',
  spring: '弹簧',
  screw: '螺钉',
  dowel: '销钉',
  'dowel-pin': '销钉',
  'lifting-eye': '吊环',
  'eye-bolt': '吊环',
  'locating-ring': '定位圈',
  'sprue-bushing': '浇口套',
  'water-fitting': '水嘴',
  'water-plug': '堵头',
  'hot-runner': '热流道',
  slider: '滑块',
  lifter: '斜顶',
  cooling: '冷却件',
  'o-ring': '密封圈',
  'ejector-sleeve': '顶管',
  'ejector-guide-pin': '顶针板导柱',
  'stop-pin': '限位钉',
  other: '其他',
}

/** 报价分组 id → 中文。 */
const COST_GROUP_LABELS = {
  material: '材料',
  'standard-parts': '标准件',
  machining: '加工',
  design: '设计',
  trial: '试模',
  surface: '表面处理',
  overhead: '管理费',
  management: '管理费',
  profit: '利润',
  tax: '税金',
  risk: '风险预留',
  other: '其他',
}

function bomCategoryLabel(category) {
  const source = typeof category === 'string' ? category.trim() : ''
  if (!source) return '其他'
  return BOM_CATEGORY_LABELS[source.toLowerCase()] || source
}

function costGroupLabel(group) {
  const id = typeof group.id === 'string' ? group.id : ''
  const name = typeof group.name === 'string' ? group.name.trim() : ''
  if (name && name !== id) return name
  return COST_GROUP_LABELS[id.toLowerCase()] || name || id || '其他'
}

function dash(value) {
  const source = typeof value === 'string' ? value.trim() : ''
  return source === '' ? '—' : source
}

function SectionHead({ title, sub, side }) {
  return (
    <div className="fmold-section-head">
      <h3 className="fmold-section-title">{title}</h3>
      {sub ? <span className="fmold-section-sub">{sub}</span> : null}
      {side ? <span className="fmold-section-side">{side}</span> : null}
    </div>
  )
}

function TableEmpty({ title, desc }) {
  return (
    <div className="fmold-empty">
      <div className="fmold-empty-icon" aria-hidden="true">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 6h16M4 12h16M4 18h10" />
        </svg>
      </div>
      <div className="fmold-empty-title">{title}</div>
      <div className="fmold-empty-desc">{desc}</div>
    </div>
  )
}

/** BOM 表：类别过滤 + 明细 + 合计。 */
export function BomTable({ rows }) {
  const source = Array.isArray(rows) ? rows : []
  const categories = useMemo(() => groupBomByCategory(source), [source])
  const [category, setCategory] = useState('all')
  const visible = category === 'all' ? source : source.filter((row) => (row.category || 'other') === category)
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
    return <TableEmpty title="BOM 为空" desc="方案 JSON 的 bom 字段没有标准件明细；请重新生成方案，或用 mold_scheme_generate 输出完整方案。" />
  }

  return (
    <div className="fmold-bom">
      <div className="fmold-table-toolbar fmold-bom-toolbar">
        <div className="fmold-chips" role="group" aria-label="BOM 类别过滤">
          <button type="button" className={'fmold-chip is-sm' + (category === 'all' ? ' is-on' : '')} onClick={() => setCategory('all')}>
            全部 {source.length}
          </button>
          {categories.map((bucket) => (
            <button
              key={bucket.id}
              type="button"
              className={'fmold-chip is-sm' + (category === bucket.id ? ' is-on' : '')}
              onClick={() => setCategory(bucket.id)}
            >
              {bomCategoryLabel(bucket.id)} {bucket.rows.length}
            </button>
          ))}
        </div>
        <span className="fmold-muted" style={{ marginLeft: 'auto', fontSize: 10.5, whiteSpace: 'nowrap' }}>
          单价与金额为参考估算（CNY）
        </span>
      </div>
      <div className="fmold-card fmold-bom-card">
        <div className="fmold-table-scroll">
        <table className="fmold-table">
          <thead>
            <tr>
              <th className="is-num" style={{ width: 40 }}>序号</th>
              <th>类别</th>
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
                <td><span className="fmold-tag">{bomCategoryLabel(row.category)}</span></td>
                <td className="is-strong">{dash(row.name)}</td>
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
        <div className="fmold-table-foot">
          <span>显示 {visible.length} / {source.length} 项</span>
          <span>数量合计 <strong>{formatNumber(totals.qty, totals.qty % 1 === 0 ? 0 : 1)}</strong></span>
          <span>金额合计 <strong>{formatCny(totals.amount)}</strong></span>
        </div>
      </div>
    </div>
  )
}

/** 工艺卡：按阶段分组，保持设计→验收的顺序。 */
export function ProcessTable({ route, leadTimeDays }) {
  const rows = Array.isArray(route) ? route : []
  const groups = useMemo(() => groupProcessByStage(rows), [rows])
  const totals = useMemo(() => {
    let hours = 0
    let amount = 0
    for (const row of rows) {
      hours += (Number(row.setupHours) || 0) + (Number(row.runHours) || 0)
      amount += Number(row.amountCny) || 0
    }
    return { hours, amount }
  }, [rows])

  if (rows.length === 0) {
    return <TableEmpty title="工艺路线为空" desc="方案 JSON 的 process 字段没有工序；请重新生成方案后查看模具加工工艺。" />
  }

  return (
    <div>
      <div className="fmold-table-toolbar fmold-process-toolbar">
        <span className="fmold-muted" style={{ fontSize: 10.5 }}>
          共 {rows.length} 道工序 · 合计 {formatHours(totals.hours)} · {formatCny(totals.amount)}
        </span>
        <span className="fmold-badge is-accent" style={{ marginLeft: 'auto' }}>交期 {formatDays(leadTimeDays)}</span>
      </div>
      <div>
        {groups.map((group, groupIndex) => (
          <div className="fmold-stage-group" key={group.stage + '-' + groupIndex}>
            <div className="fmold-stage-head">
              <span className="fmold-stage-name">
                <span className="fmold-stage-index">{group.rows.length}</span>
                {group.stage}
              </span>
              <span className="fmold-stage-meta">
                <span>{formatHours(group.hours)}</span>
                <span>{formatCny(group.amountCny)}</span>
              </span>
            </div>
            <div className="fmold-table-scroll">
              <table className="fmold-table">
                <thead>
                  <tr>
                    <th className="is-num" style={{ width: 40 }}>序号</th>
                    <th>工序</th>
                    <th>设备</th>
                    <th>车间</th>
                    <th className="is-num">准备 h</th>
                    <th className="is-num">加工 h</th>
                    <th className="is-num">数量</th>
                    <th className="is-num">费率</th>
                    <th className="is-num">金额</th>
                    <th className="is-num">天</th>
                    <th>备注</th>
                  </tr>
                </thead>
                <tbody>
                  {group.rows.map((row, index) => (
                    <tr key={(row.seq || index + 1) + '-' + row.operation + '-' + index}>
                      <td className="is-num">{formatNumber(row.seq || index + 1, 0)}</td>
                      <td className="is-strong">{dash(row.operation)}</td>
                      <td>{dash(row.equipment)}</td>
                      <td>{dash(row.workshop)}</td>
                      <td className="is-num">{formatNumber(row.setupHours, 1)}</td>
                      <td className="is-num">{formatNumber(row.runHours, 1)}</td>
                      <td className="is-num">{formatNumber(row.qty, 0)}</td>
                      <td className="is-num">{formatCny(row.rateCnyPerHour)}</td>
                      <td className="is-num">{formatCny(row.amountCny)}</td>
                      <td className="is-num">{formatNumber(row.days, 1)}</td>
                      <td className="is-mono">{dash(row.note)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>
      <div className="fmold-table-foot">
        <span>工序 {rows.length} 道</span>
        <span>合计工时 <strong>{formatHours(totals.hours)}</strong></span>
        <span>合计金额 <strong>{formatCny(totals.amount)}</strong></span>
        <span>交期 <strong>{formatDays(leadTimeDays)}</strong></span>
      </div>
    </div>
  )
}

function SensitivityTable({ sensitivity }) {
  const factors = Array.isArray(sensitivity) ? sensitivity : []
  const columns = useMemo(() => {
    const names = []
    for (const factor of factors) {
      for (const option of factor.options) {
        if (!names.includes(option.label)) names.push(option.label)
      }
    }
    return names
  }, [factors])
  if (factors.length === 0 || columns.length === 0) {
    return <div className="fmold-table-empty">方案未提供敏感性分析。</div>
  }
  return (
    <div className="fmold-sensitivity-scroll">
      <table className="fmold-table fmold-sensitivity">
        <thead>
          <tr>
            <th>变化因子</th>
            {columns.map((column, index) => <th key={column + '-' + index} className="is-num">{column}</th>)}
          </tr>
        </thead>
        <tbody>
          {factors.map((factor) => {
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

/** 报价：分组占比条 + 明细 + 敏感性 + 条款。 */
export function QuotePanel({ cost }) {
  const data = cost && typeof cost === 'object' ? cost : {}
  const lines = Array.isArray(data.lines) ? data.lines : []
  const groups = Array.isArray(data.groups) ? data.groups : []
  const totalCny = Number(data.totalCny) || 0
  const terms = data.terms && typeof data.terms === 'object' ? data.terms : {}
  const estimate = data.estimate && typeof data.estimate === 'object' ? data.estimate : null
  const drivers = Array.isArray(data.drivers) ? data.drivers : []
  const assumptions = Array.isArray(data.assumptions) ? data.assumptions : []

  if (lines.length === 0 && groups.length === 0 && totalCny === 0 && !estimate) {
    return <TableEmpty title="报价数据为空" desc="方案 JSON 的 cost 字段没有明细；请重新生成方案后查看模具报价。" />
  }

  const groupTotal = groups.reduce((sum, group) => sum + (Number(group.amountCny) || 0), 0)
  const sensitivity = Array.isArray(data.sensitivity) ? data.sensitivity : []
  const estimateTypical = estimate && estimate.typicalCny !== null ? estimate.typicalCny : totalCny
  const lowShare = estimate && estimate.lowPct !== null ? '-' + formatPercent(estimate.lowPct, 1) : ''
  const highShare = estimate && estimate.highPct !== null ? '+' + formatPercent(estimate.highPct, 1) : ''
  const confidenceClass = !estimate || !estimate.confidence
    ? 'is-medium'
    : estimate.confidence === 'high' ? 'is-ok' : estimate.confidence === 'medium' ? 'is-medium' : 'is-bad'

  return (
    <div>
      {estimate ? (
        <div className="fmold-estimate" data-cost-estimate="1">
          <div className="fmold-estimate-main">
            <span className="fmold-estimate-label">规则估算区间</span>
            <span className="fmold-estimate-typical">{formatCny(estimateTypical)}</span>
            <span className="fmold-estimate-range">
              区间 {estimate.lowCny !== null ? formatCny(estimate.lowCny) : '—'} – {estimate.highCny !== null ? formatCny(estimate.highCny) : '—'}
              {lowShare || highShare ? '（' + lowShare + (lowShare && highShare ? ' / ' : '') + highShare + '）' : ''}
            </span>
            <span className="fmold-estimate-note">{estimate.method || '规则区间'} · 规则估算，非厂商报价</span>
          </div>
          <div className="fmold-estimate-side">
            {estimate.confidence ? (
              <span className={'fmold-badge ' + confidenceClass} title="估算置信度由可解释规则给出">
                置信度 {confidenceLabel(estimate.confidence) || estimate.confidence}
              </span>
            ) : null}
            {estimate.basis.length > 0 ? <span className="fmold-estimate-basis">{estimate.basis.join(' · ')}</span> : null}
            {data.hasRfq ? <span className="fmold-badge is-accent">已生成供应商询价包</span> : null}
          </div>
        </div>
      ) : null}
      <div className="fmold-quote-summary">
        <div className="fmold-quote-total">
          <span className="fmold-quote-total-label">模具总价（参考估算）</span>
          <span className="fmold-quote-total-value">{formatCny(totalCny)}</span>
          <span className="fmold-quote-total-sub">{data.currency || 'CNY'} · {data.regionName || data.region || '未指定地区'}</span>
        </div>
        <div className="fmold-stat">
          <span className="fmold-stat-label">单腔分摊</span>
          <span className="fmold-stat-value">{formatCny(data.perCavityCny)}</span>
          <span className="fmold-stat-sub">按腔数平摊的模具成本</span>
        </div>
        <div className="fmold-stat">
          <span className="fmold-stat-label">报价单号</span>
          <span className="fmold-stat-value fmold-mono" style={{ fontSize: 12.5 }}>{data.quoteNo || '—'}</span>
          <span className="fmold-stat-sub">由输入内容确定性派生</span>
        </div>
        <div className="fmold-stat">
          <span className="fmold-stat-label">报价有效期</span>
          <span className="fmold-stat-value">{formatDays(terms.validDays)}</span>
          <span className="fmold-stat-sub">交付周期 {formatDays(terms.deliveryDays)}</span>
        </div>
      </div>

      <div className="fmold-quote-block">
        <SectionHead title="成本分组" sub={'明细合计 ' + formatCny(groupTotal)} />
        <div className="fmold-card fmold-card-pad">
          {groups.length === 0 ? (
            <div className="fmold-table-empty">没有成本分组数据。</div>
          ) : groups.map((group) => {
            const share = Math.max(0, Math.min(100, Number(group.sharePct) || 0))
            return (
              <div className="fmold-group-row" key={group.id}>
                <span className="fmold-group-name" title={costGroupLabel(group)}>{costGroupLabel(group)}</span>
                <span className="fmold-bar-track" role="presentation">
                  <span className="fmold-bar-fill" style={{ width: share + '%' }} />
                </span>
                <span className="fmold-group-amount">{formatCny(group.amountCny)}</span>
                <span className="fmold-group-share">{formatPercent(share, 1)}</span>
              </div>
            )
          })}
        </div>
      </div>

      {drivers.length > 0 ? (
        <div className="fmold-quote-block">
          <SectionHead title="成本驱动" sub={'共 ' + drivers.length + ' 项 · 规则估算'} />
          <div className="fmold-card fmold-card-pad">
            {drivers.map((driver) => {
              const share = Math.max(0, Math.min(100, Number(driver.sharePct) || 0))
              return (
                <div className="fmold-group-row" key={driver.id}>
                  <span className="fmold-group-name" title={driver.note || driver.name}>{driver.name}</span>
                  <span className="fmold-bar-track" role="presentation">
                    <span className="fmold-bar-fill" style={{ width: share + '%' }} />
                  </span>
                  <span className="fmold-group-amount">{formatCny(driver.amountCny)}</span>
                  <span className="fmold-group-share">{formatPercent(share, 1)}</span>
                </div>
              )
            })}
          </div>
        </div>
      ) : null}

      <div className="fmold-quote-block">
        <SectionHead title="报价明细" sub={'共 ' + lines.length + ' 行'} />
        <div className="fmold-card" style={{ overflow: 'hidden' }}>
          {lines.length === 0 ? (
            <div className="fmold-table-empty">没有报价明细。</div>
          ) : (
            <div className="fmold-table-scroll">
              <table className="fmold-table">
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
                      <td><span className="fmold-tag">{costGroupLabel({ id: line.group, name: '' })}</span></td>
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
          <div className="fmold-table-foot">
            <span>合计 <strong>{formatCny(totalCny)}</strong></span>
            <span>含税口径以条款为准</span>
          </div>
        </div>
      </div>

      <div className="fmold-quote-block">
        <SectionHead title="敏感性分析" sub="其他条件不变时总价随参数变化" />
        <div className="fmold-card" style={{ overflow: 'hidden' }}>
          <SensitivityTable sensitivity={sensitivity} />
          {sensitivity.length > 0 ? (
            <div className="fmold-table-foot">
              <span>蓝色为同因子下最低总价</span>
              <span>仅作报价参考，实际以评审为准</span>
            </div>
          ) : null}
        </div>
      </div>

      <div className="fmold-quote-block">
        <SectionHead title="报价条款" />
        <div className="fmold-card fmold-card-pad">
          <div className="fmold-terms">
            <span className="fmold-terms-label">报价有效期</span>
            <span className="fmold-terms-value">{formatDays(terms.validDays)}</span>
            <span className="fmold-terms-label">交付周期</span>
            <span className="fmold-terms-value">{formatDays(terms.deliveryDays)}</span>
            <span className="fmold-terms-label">付款方式</span>
            <span className="fmold-terms-value">{dash(terms.payment)}</span>
            <span className="fmold-terms-label">质保</span>
            <span className="fmold-terms-value">{dash(terms.warranty)}</span>
          </div>
          {Array.isArray(data.notes) && data.notes.length > 0 ? (
            <ul className="fmold-list" style={{ marginTop: 9 }}>
              {data.notes.map((note, index) => <li className="fmold-list-item" key={index}>{note}</li>)}
            </ul>
          ) : null}
        </div>
      </div>

      {assumptions.length > 0 ? (
        <div className="fmold-quote-block">
          <SectionHead title="估算假设" sub={assumptions.length + ' 条'} />
          <div className="fmold-card fmold-card-pad">
            <ul className="fmold-list">
              {assumptions.map((item, index) => <li className="fmold-list-item is-assume" key={index}>{item}</li>)}
            </ul>
            <div className="fmold-estimate-disclaimer">以上为规则估算口径；实际价格随地区、供应商、精度与交期波动，以厂商报价为准。</div>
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
    return <TableEmpty title="未识别到 DFM 风险" desc="方案的风险清单为空，说明产品分析没有给出拔模、壁厚、倒扣等风险项；仍建议出图前人工复核。" />
  }

  return (
    <div>
      <div className="fmold-table-toolbar">
        <span className="fmold-risk-counts">
          <span className="fmold-badge is-high">高 {counts.high}</span>
          <span className="fmold-badge is-medium">中 {counts.medium}</span>
          <span className="fmold-badge is-low">低 {counts.low}</span>
        </span>
        <span className="fmold-muted" style={{ marginLeft: 'auto', fontSize: 10.5 }}>按严重程度排序</span>
      </div>
      <div className="fmold-panel" style={{ padding: '12px 12px 20px' }}>
        <div className="fmold-risk-list">
          {sorted.map((risk) => (
            <article className={'fmold-risk is-' + risk.severity} key={risk.code + '-' + risk.title}>
              <div className="fmold-risk-head">
                <span className={'fmold-badge is-' + risk.severity}>{severityLabel(risk.severity)}</span>
                <span className="fmold-risk-title">{risk.title}</span>
                <span className="fmold-risk-code">{risk.code}</span>
              </div>
              {risk.detail ? <div className="fmold-risk-detail">{risk.detail}</div> : null}
              {risk.suggestion ? (
                <div className="fmold-risk-suggestion"><b>建议：</b>{risk.suggestion}</div>
              ) : null}
            </article>
          ))}
        </div>
      </div>
    </div>
  )
}
