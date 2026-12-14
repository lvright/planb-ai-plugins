/**
 * 五金模具方案预览工作台：概览 / 3D / 2D 图纸 / BOM / 工艺 / 报价 / 风险。
 *
 * 只读宿主交付的 .hmold JSON（document.content 字符串），不请求宿主服务，也不执行方案里的代码。
 * JSON 解析失败、schema 不符、内容为空分别给中文错误/空状态；各页签数据缺失时给对应空状态，
 * 3D 首次挂载与 WebGL 初始化失败另有加载/降级状态。
 */
import React, { useMemo, useState } from 'react'
import {
  DETAIL_LABELS,
  HardwareSceneError,
  PROCESS_FIT_META,
  confidenceLabel,
  decodeScene,
  dieTypeLabel,
  formatCny,
  formatDate,
  formatDays,
  formatHours,
  formatKn,
  formatMm,
  formatNumber,
  formatTonnage,
  formatWeightG,
  formatWeightKg,
  openingSummaryText,
  shortPath,
  stripModeLabel,
} from './decode.js'
import { Mold3DView } from './viewer3d.jsx'
import { Drawing2D } from './drawing2d.jsx'
import { BomTable, ProcessTable, QuotePanel, RiskList } from './tables.jsx'

const TAB_ITEMS = [
  { id: 'overview', label: '概览', icon: 'grid' },
  { id: '3d', label: '3D', icon: 'cube' },
  { id: '2d', label: '2D 图纸', icon: 'sheet' },
  { id: 'bom', label: 'BOM', icon: 'list' },
  { id: 'process', label: '工艺', icon: 'route' },
  { id: 'quote', label: '报价', icon: 'quote' },
  { id: 'risks', label: '风险', icon: 'alert' },
]

const ICONS = {
  die: (
    <>
      <path d="M5 4h14v5H5zM3 13h18v7H3z" />
      <path d="M9 4v5M15 4v5M8 13v7M12 13v7M16 13v7" />
    </>
  ),
  grid: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
    </>
  ),
  cube: (
    <>
      <path d="M12 3 4 7v10l8 4 8-4V7l-8-4Z" />
      <path d="M4 7l8 4 8-4M12 11v10" />
    </>
  ),
  sheet: (
    <>
      <rect x="4" y="3" width="16" height="18" rx="2" />
      <path d="M8 8h8M8 12h8M8 16h5" />
    </>
  ),
  list: (
    <>
      <path d="M8 6h13M8 12h13M8 18h13" />
      <path d="M3.5 6h.01M3.5 12h.01M3.5 18h.01" />
    </>
  ),
  route: (
    <>
      <circle cx="6" cy="6" r="2.5" />
      <circle cx="18" cy="18" r="2.5" />
      <path d="M8.5 6H14a4 4 0 0 1 4 4v5.5" />
    </>
  ),
  quote: (
    <>
      <path d="M6 3h12a1 1 0 0 1 1 1v17l-3-2-2 2-2-2-2 2-2-2-3 2V4a1 1 0 0 1 1-1Z" />
      <path d="M9 8h6M9 12h6" />
    </>
  ),
  alert: (
    <>
      <path d="M12 3 2.8 20h18.4L12 3Z" />
      <path d="M12 9v5M12 17v.4" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v6M12 7.5v.4" />
    </>
  ),
  refresh: (
    <>
      <path d="M20 11a8 8 0 1 0-2.3 6" />
      <path d="M20 5v6h-6" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3.5 2" />
    </>
  ),
  layers: (
    <>
      <path d="M12 3 3 8l9 5 9-5-9-5Z" />
      <path d="m3 13 9 5 9-5" />
    </>
  ),
  material: (
    <>
      <circle cx="12" cy="12" r="7.5" />
      <path d="M12 4.5v15M4.5 12h15" />
    </>
  ),
  file: (
    <>
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z" />
      <path d="M14 3v5h5" />
    </>
  ),
  press: (
    <>
      <path d="M4 4h16v5H4zM7 9v4h10V9M5 20h14M12 13v7" />
    </>
  ),
  gauge: (
    <>
      <path d="M4 18a8 8 0 1 1 16 0" />
      <path d="M12 18l4-5" />
      <path d="M4 18h2M18 18h2" />
    </>
  ),
  check: <path d="M20 6 9 17l-5-5" />,
}

function Icon({ name, size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICONS[name] || ICONS.info}
    </svg>
  )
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

function KvRow({ label, value }) {
  return (
    <div className="fhmold-kv-row">
      <span className="fhmold-kv-label">{label}</span>
      <span className="fhmold-kv-value">{value}</span>
    </div>
  )
}

function bboxText(bbox) {
  if (!Array.isArray(bbox) || bbox.length < 3) return '—'
  return formatNumber(bbox[0], 1) + ' × ' + formatNumber(bbox[1], 1) + ' × ' + formatNumber(bbox[2], 2) + ' mm'
}

/** 工艺可行性判定卡：只展示可验证判定、证据、注意项与替代工艺；判定缺失时不渲染。 */
function ProcessFitCard({ fit, fallback }) {
  if (!fit) return null
  const meta = PROCESS_FIT_META[fit.verdict]
  const badgeClass = meta.tone === 'ok' ? 'is-ok' : meta.tone === 'warn' ? 'is-medium' : 'is-bad'
  const items = [
    ...fit.blockers.map((item) => ({ ...item, hard: true })),
    ...fit.cautions.map((item) => ({ ...item, hard: false })),
  ]
  const shown = items.slice(0, 4)
  const evidence = []
  if (fit.evidence.thicknessMm !== null) evidence.push('板厚 ' + formatMm(fit.evidence.thicknessMm, 2))
  if (fit.evidence.blankAreaCm2 !== null) evidence.push('展开面积 ' + formatNumber(fit.evidence.blankAreaCm2, 1) + ' cm²')
  if (fit.evidence.holeCount !== null) evidence.push('孔数 ' + formatNumber(fit.evidence.holeCount, 0))
  const openingCount = fit.evidence.openingCount !== null
    ? fit.evidence.openingCount
    : (fallback && fallback.total > 0 ? fallback.total : null)
  if (openingCount !== null) {
    const suffix = fallback && fallback.total > 0 ? '（异形 ' + formatNumber(fallback.profile, 0) + '）' : ''
    evidence.push('开口 ' + formatNumber(openingCount, 0) + suffix)
  }
  if (fit.evidence.minHoleDiameterMm !== null) evidence.push('最小孔径 ' + formatMm(fit.evidence.minHoleDiameterMm, 1))
  if (fit.evidence.minHoleToEdgeMm !== null) evidence.push('最小孔边距 ' + formatMm(fit.evidence.minHoleToEdgeMm, 1))
  if (fit.evidence.bendCount !== null) evidence.push('折弯 ' + formatNumber(fit.evidence.bendCount, 0) + ' 处')
  if (fit.evidence.quantity !== null) evidence.push('订单 ' + formatNumber(fit.evidence.quantity, 0) + ' 件')
  if (fit.evidence.precision) evidence.push('精度 ' + fit.evidence.precision)
  return (
    <div className={'fhmold-fit is-' + meta.tone} data-process-fit={fit.verdict}>
      <div className="fhmold-fit-head">
        <span className={'fhmold-badge ' + badgeClass}>{meta.label}</span>
        <span className="fhmold-fit-title">{fit.summary || '工艺可行性已判定，未提供判定说明。'}</span>
        {fit.confidence ? <span className="fhmold-fit-confidence">置信度 {confidenceLabel(fit.confidence) || fit.confidence}</span> : null}
      </div>
      {fit.materialDisplay || fit.productTypeLabel || fit.supportedProcess ? (
        <div className="fhmold-fit-meta">
          {fit.materialDisplay ? '材料 ' + fit.materialDisplay : ''}
          {fit.productTypeLabel ? ' · 产品类型 ' + fit.productTypeLabel : ''}
          {fit.supportedProcess ? ' · 适用工艺 ' + fit.supportedProcess : ''}
        </div>
      ) : null}
      {evidence.length > 0 ? (
        <div className="fhmold-fit-evidence">
          {evidence.map((entry) => <span className="fhmold-tag" key={entry}>{entry}</span>)}
        </div>
      ) : null}
      {shown.length > 0 ? (
        <ul className="fhmold-fit-list">
          {shown.map((item, index) => (
            <li className="fhmold-fit-item" key={(item.code || 'fit') + '-' + index}>
              <b>{item.hard ? '硬性限制' : '注意'}：</b>{item.title}{item.detail ? ' — ' + item.detail : ''}
            </li>
          ))}
          {items.length > shown.length ? (
            <li className="fhmold-fit-item">另有 {items.length - shown.length} 条注意项，详见报告「工艺可行性」章节。</li>
          ) : null}
        </ul>
      ) : null}
      {fit.alternatives.length > 0 ? <div className="fhmold-fit-alt">替代工艺：{fit.alternatives.join('、')}</div> : null}
    </div>
  )
}

function statusOf(scene) {
  const stats = scene.stats
  const warnings = scene.warnings.length
  if (stats.riskHigh > 0) return { className: 'is-warn', text: '含 ' + stats.riskHigh + ' 项高风险' }
  if (stats.meshErrors > 0) return { className: 'is-warn', text: '部分零件缺网格' }
  if (warnings > 0) return { className: 'is-warn', text: warnings + ' 条注意事项' }
  return { className: 'is-ready', text: '方案就绪' }
}

function fitStatusClass(tone) {
  return tone === 'ok' ? 'is-ready' : tone === 'warn' ? 'is-warn' : 'is-err'
}

function Head({ scene }) {
  const summary = scene.summary
  const fit = scene.processFit
  const fitMeta = fit ? PROCESS_FIT_META[fit.verdict] : null
  const status = statusOf(scene)
  return (
    <header className="fhmold-head">
      <span className="fhmold-emblem" aria-hidden="true"><Icon name="die" size={17} /></span>
      <div className="fhmold-head-main">
        <div className="fhmold-title-row">
          <h2 className="fhmold-name" title={scene.name}>{scene.name}</h2>
          <span className="fhmold-head-brand">五金模具工程</span>
          {scene.version ? <span className="fhmold-badge is-accent">v{scene.version}</span> : null}
          <span className="fhmold-badge">{scene.detailLabel}</span>
        </div>
        <div className="fhmold-meta">
          <span className="fhmold-meta-item"><Icon name="material" size={12} />{summary.material || '材质未知'} · {formatMm(summary.thicknessMm, 2)}</span>
          <span className="fhmold-meta-sep" />
          <span className="fhmold-meta-item"><Icon name="layers" size={12} />{summary.dieType || '模具类型待定'}</span>
          <span className="fhmold-meta-sep is-secondary" />
          <span className="fhmold-meta-item is-secondary"><Icon name="cube" size={12} />{summary.dieBase || '模架待定'}</span>
          <span className="fhmold-meta-sep is-secondary" />
          <span className="fhmold-meta-item is-secondary"><Icon name="clock" size={12} />{formatDate(scene.generatedAt)}</span>
        </div>
      </div>
      <div className="fhmold-head-side">
        {fitMeta ? (
          <span
            className={'fhmold-status ' + fitStatusClass(fitMeta.tone)}
            title={'工艺可行性：' + fitMeta.label + (fit.summary ? '。' + fit.summary : '')}
            data-process-fit={fit.verdict}
          >
            <span className="fhmold-status-dot" />{fitMeta.short}
          </span>
        ) : null}
        <span className={'fhmold-status ' + status.className}><span className="fhmold-status-dot" />{status.text}</span>
      </div>
    </header>
  )
}

function Tabs({ tab, onChange, scene }) {
  const stats = scene.stats
  const counts = {
    '3d': stats.renderableParts,
    '2d': stats.drawingCount,
    bom: stats.bomCount,
    process: stats.processCount,
    risks: stats.riskCount,
  }
  return (
    <nav className="fhmold-tabs">
      <div className="fhmold-tabgroup" role="tablist" aria-label="五金模具方案页签">
        {TAB_ITEMS.map((item) => {
          const count = counts[item.id]
          const isAlert = (item.id === 'risks' && stats.riskHigh > 0)
            || (item.id === '3d' && stats.meshErrors > 0)
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              className={'fhmold-tab' + (tab === item.id ? ' is-active' : '') + (isAlert ? ' is-alert' : '')}
              onClick={() => onChange(item.id)}
            >
              <Icon name={item.icon} size={13} />
              <span>{item.label}</span>
              {count !== undefined ? <span className="fhmold-tab-count">{count}</span> : null}
            </button>
          )
        })}
      </div>
      <span className="fhmold-tabs-note"><Icon name="info" size={11} />只读 .hmold 方案 JSON</span>
    </nav>
  )
}

/** 概览：判定 + 摘要卡 + 板件/模具参数 + 关键规格 + 加工摘要 + 假设/边界 + 注意事项 + 交付文件。 */
export function Overview({ scene }) {
  const summary = scene.summary
  const product = scene.product
  const design = scene.design
  const dieBase = design.dieBase
  const dieType = design.dieType
  const strip = design.strip
  const clearance = design.clearance
  const force = design.force
  const press = design.press
  const cost = scene.cost
  const stats = scene.stats
  const manufacturing = scene.manufacturing
  const leadTime = summary.leadTimeDays || cost.terms.leadTimeDays
  const totalCny = summary.totalCny || cost.totalCny
  const dieBaseText = (dieBase.seriesName || '') + (dieBase.code ? ' ' + dieBase.code : '')
  const dieBaseSize = dieBase.wMm > 0 && dieBase.lMm > 0
    ? dieBase.wMm + ' × ' + dieBase.lMm + (dieBase.hMm > 0 ? ' × ' + dieBase.hMm : '') + ' mm'
    : ''
  const stripText = strip.mode === 'none' ? '无排样' : stripModeLabel(strip.mode) + (strip.rowCount > 1 ? ' · ' + strip.rowCount + ' 排' : '')
  const flatPattern = product.flatPattern || {}
  const openingStats = product.openingStats || { total: 0, circle: 0, profile: 0 }
  const flatPatternSize = flatPattern.lengthMm > 0 && flatPattern.widthMm > 0
    ? formatNumber(flatPattern.lengthMm, 1) + ' × ' + formatNumber(flatPattern.widthMm, 1) + ' mm'
    : '—'
  const flatPatternMode = (flatPattern.modeLabel || '未标注') + (flatPattern.inferred ? '（推定）' : '')
  const flatPatternTitle = flatPattern.note || flatPatternMode
  const openingText = openingSummaryText(openingStats)
  const profilePunchCount = design.punches.filter((punch) => punch.kind === 'profile').length
  const pressText = press.tonnageT > 0 ? formatTonnage(press.tonnageT) : force.pressTonnageT > 0 ? formatTonnage(force.pressTonnageT) : '—'
  const pressSub = press.model
    ? press.model + (press.shutHeightMm > 0 ? ' · 装模高 ' + formatMm(press.shutHeightMm, 0) : '')
    : (force.totalKn > 0 ? '总冲压力 ' + formatKn(force.totalKn) : '压力机待定')
  // 摘要卡副标题在窄卡片里会被 ellipsis 截断，完整文本同时放进 title 供悬停查看。
  const dieTypeSub = (dieType.stationCount > 1 ? dieType.stationCount + ' 工位 · ' : '') + (dieType.reason || '按订单与工序选择')
  const dieBaseSub = dieBaseSize || dieBase.brand || '模架尺寸待定'
  const plateSub = (summary.material || product.material || '材料待定') + ' · ' + bboxText(product.bboxMm)

  return (
    <div>
      {summary.headline ? (
        <div className="fhmold-headline">
          <Icon name="check" size={13} />
          <span>{summary.headline}</span>
        </div>
      ) : null}
      <ProcessFitCard fit={scene.processFit} fallback={openingStats} />
      <div className="fhmold-cards" style={{ marginBottom: 12 }}>
        <div className="fhmold-stat">
          <span className="fhmold-stat-label">模具类型</span>
          <span className="fhmold-stat-value is-accent">{dieTypeLabel(summary.dieType) || dieType.name}</span>
          <span className="fhmold-stat-sub" title={dieTypeSub}>{dieTypeSub}</span>
        </div>
        <div className="fhmold-stat">
          <span className="fhmold-stat-label">模架</span>
          <span className="fhmold-stat-value">{dieBase.code || dieBase.seriesName || '—'}</span>
          <span className="fhmold-stat-sub" title={dieBaseSub}>{dieBaseSub}</span>
        </div>
        <div className="fhmold-stat">
          <span className="fhmold-stat-label">压力机</span>
          <span className="fhmold-stat-value">{pressText}</span>
          <span className="fhmold-stat-sub" title={pressSub}>{pressSub}</span>
        </div>
        <div className="fhmold-stat">
          <span className="fhmold-stat-label">板件</span>
          <span className="fhmold-stat-value">{formatMm(product.thicknessMm, 2)}</span>
          <span className="fhmold-stat-sub" title={plateSub}>{plateSub}</span>
        </div>
        <div className="fhmold-stat">
          <span className="fhmold-stat-label">开口 / 展开毛坯</span>
          <span className="fhmold-stat-value">{formatNumber(openingStats.total, 0)} 个</span>
          <span className="fhmold-stat-sub" title={openingText + ' · 展开 ' + flatPatternSize}>圆孔 {formatNumber(openingStats.circle, 0)} · 异形 {formatNumber(openingStats.profile, 0)} · {flatPatternSize}</span>
        </div>
        <div className="fhmold-stat">
          <span className="fhmold-stat-label">模具交期</span>
          <span className="fhmold-stat-value">{formatDays(leadTime)}</span>
          <span className="fhmold-stat-sub">{formatHours(stats.totalHours)} 制造工时</span>
        </div>
        <div className="fhmold-stat">
          <span className="fhmold-stat-label">模具总价</span>
          <span className="fhmold-stat-value is-accent">{formatCny(totalCny)}</span>
          <span className="fhmold-stat-sub">{cost.perPartCny > 0 ? '单件 ' + formatCny(cost.perPartCny) : '参考估算'}</span>
        </div>
        <div className="fhmold-stat">
          <span className="fhmold-stat-label">工艺风险</span>
          <span className={'fhmold-stat-value' + (stats.riskHigh > 0 ? ' is-bad' : '')}>{formatNumber(stats.riskCount, 0)} 项</span>
          <span className="fhmold-stat-sub">高 {stats.riskHigh} · 中 {stats.riskMedium} · 低 {stats.riskLow}</span>
        </div>
      </div>

      <div className="fhmold-overview-cols" style={{ marginBottom: 12 }}>
        <div className="fhmold-section" style={{ marginBottom: 0 }}>
          <SectionHead title="板件参数" sub={product.material || summary.material || ''} />
          <div className="fhmold-card fhmold-card-pad">
            <div className="fhmold-kv">
              <KvRow label="外形尺寸" value={bboxText(product.bboxMm)} />
              <KvRow label="板厚" value={formatMm(product.thicknessMm, 2)} />
              <KvRow label="展开毛坯" value={<span title={flatPatternTitle}>{flatPatternSize}{flatPattern.inferred ? '（推定）' : ''}</span>} />
              <KvRow label="展开模式" value={flatPatternMode} />
              <KvRow label="展开面积" value={product.flatAreaCm2 > 0 ? formatNumber(product.flatAreaCm2, 1) + ' cm²' : '—'} />
              <KvRow label="单件重量" value={formatWeightG(product.weightG)} />
              <KvRow label="圆孔" value={formatNumber(product.holeCount, 0) + ' 个'} />
              <KvRow label="开口" value={<span title={'圆孔 ' + formatNumber(openingStats.circle, 0) + ' / 异形 ' + formatNumber(openingStats.profile, 0)}>{openingText}</span>} />
              <KvRow label="开口周长" value={product.openingPerimeterMm > 0 ? formatMm(product.openingPerimeterMm, 1) : '—'} />
              <KvRow label="折弯" value={formatNumber(product.bendCount, 0) + ' 处'} />
              <KvRow label="材质" value={product.material || summary.material || '—'} />
            </div>
          </div>
        </div>
        <div className="fhmold-section" style={{ marginBottom: 0 }}>
          <SectionHead title="模具规格" />
          <div className="fhmold-card fhmold-card-pad">
            <div className="fhmold-kv">
              <KvRow label="模架" value={dieBaseText || '—'} />
              <KvRow label="模架尺寸" value={dieBaseSize || '—'} />
              <KvRow label="模板材料" value={dieBase.material || '—'} />
              <KvRow label="模架重量" value={formatWeightKg(dieBase.weightKg)} />
              <KvRow label="排样" value={stripText + (strip.widthMm > 0 ? ' · 条宽 ' + formatMm(strip.widthMm, 1) : '')} />
              <KvRow label="冲裁间隙" value={clearance.punchingMm > 0 ? formatMm(clearance.punchingMm, 3) + '（' + formatNumber(clearance.factorPct, 1) + '%t）' : '—'} />
              <KvRow label="折弯间隙" value={clearance.bendingMm > 0 ? formatMm(clearance.bendingMm, 2) : '—'} />
              <KvRow label="冲裁力 / 总力" value={force.shearingKn > 0 ? formatKn(force.shearingKn) + ' / ' + formatKn(force.totalKn) : '—'} />
              <KvRow label="模板 / 冲头 / 外购件" value={design.plates.length + ' / ' + design.punches.length + ' / ' + design.standardParts.length + ' 类'} />
              <KvRow label="异形冲头" value={profilePunchCount > 0 ? profilePunchCount + ' 项（矩形/长槽/端子口）' : '无'} />
            </div>
          </div>
        </div>
      </div>

      <div className="fhmold-section">
        <SectionHead title="关键规格" sub={design.keySpecs.length + ' 条'} />
        <div className="fhmold-card fhmold-card-pad">
          {design.keySpecs.length > 0 ? (
            <ul className="fhmold-list">
              {design.keySpecs.map((item, index) => <li className="fhmold-list-item" key={index}>{item}</li>)}
            </ul>
          ) : (
            <div className="fhmold-muted">方案未提供关键规格。</div>
          )}
        </div>
      </div>

      {manufacturing ? (
        <div className="fhmold-section">
          <SectionHead title="加工级摘要" sub={DETAIL_LABELS[manufacturing.detail] || '加工级'} />
          <div className="fhmold-card fhmold-card-pad">
            <div className="fhmold-mfg-summary">
              <div className="fhmold-mfg-item">
                <span className="fhmold-mfg-item-label">加工板件</span>
                <span className="fhmold-mfg-item-value">{formatNumber(manufacturing.platesCount, 0)} 件</span>
              </div>
              <div className="fhmold-mfg-item">
                <span className="fhmold-mfg-item-label">板件孔数</span>
                <span className="fhmold-mfg-item-value">{formatNumber(manufacturing.holes, 0)}</span>
              </div>
              <div className="fhmold-mfg-item">
                <span className="fhmold-mfg-item-label">冲头 / 凹模</span>
                <span className="fhmold-mfg-item-value">{formatNumber(manufacturing.punches, 0)}</span>
              </div>
              <div className="fhmold-mfg-item">
                <span className="fhmold-mfg-item-label">装配零件</span>
                <span className="fhmold-mfg-item-value">{formatNumber(manufacturing.partsCount, 0)} / {formatNumber(manufacturing.solidCount, 0)} solid</span>
              </div>
              {manufacturing.interference ? (
                <div className="fhmold-mfg-item">
                  <span className="fhmold-mfg-item-label">干涉检查</span>
                  <span className={'fhmold-mfg-item-value' + (manufacturing.interference.unexpectedPairs > 0 ? ' is-bad' : '')}>
                    {manufacturing.interference.checkedPairs} 对 · 非预期 {manufacturing.interference.unexpectedPairs}
                  </span>
                </div>
              ) : null}
            </div>
            {manufacturing.interference && manufacturing.interference.summary ? (
              <div className="fhmold-muted" style={{ marginTop: 8, fontSize: 11 }}>{manufacturing.interference.summary}</div>
            ) : null}
          </div>
        </div>
      ) : null}

      {scene.assumptions.length > 0 || scene.boundaries.length > 0 ? (
        <div className="fhmold-overview-cols">
          <div className="fhmold-section" style={{ marginBottom: 0 }}>
            <SectionHead title="假设" sub={scene.assumptions.length + ' 条'} />
            <div className="fhmold-card fhmold-card-pad">
              {scene.assumptions.length > 0 ? (
                <ul className="fhmold-list">
                  {scene.assumptions.map((item, index) => <li className="fhmold-list-item is-assume" key={index}>{item}</li>)}
                </ul>
              ) : <div className="fhmold-muted">方案未记录假设。</div>}
            </div>
          </div>
          <div className="fhmold-section" style={{ marginBottom: 0 }}>
            <SectionHead title="边界" sub={scene.boundaries.length + ' 条'} />
            <div className="fhmold-card fhmold-card-pad">
              {scene.boundaries.length > 0 ? (
                <ul className="fhmold-list">
                  {scene.boundaries.map((item, index) => <li className="fhmold-list-item is-bound" key={index}>{item}</li>)}
                </ul>
              ) : <div className="fhmold-muted">方案未记录能力边界。</div>}
            </div>
          </div>
        </div>
      ) : null}

      {scene.warnings.length > 0 ? (
        <div className="fhmold-section" style={{ marginTop: 12 }}>
          <SectionHead title="注意事项" sub={scene.warnings.length + ' 条'} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {scene.warnings.map((item, index) => (
              <div className="fhmold-note" key={index}>
                <Icon name="alert" size={13} />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {scene.artifacts.length > 0 ? (
        <div className="fhmold-section">
          <SectionHead title="交付文件" sub={scene.artifacts.length + ' 个'} />
          <div className="fhmold-artifacts">
            {scene.artifacts.map((artifact) => (
              <div className="fhmold-artifact" key={artifact.id + artifact.path} title={artifact.path}>
                <Icon name="file" size={13} />
                <span className="fhmold-artifact-main">
                  <span className="fhmold-artifact-label">{artifact.label}</span>
                  <span className="fhmold-artifact-path">{shortPath(artifact.path)}</span>
                </span>
                {artifact.format ? <span className="fhmold-badge fhmold-artifact-format">{artifact.format.toUpperCase()}</span> : null}
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  )
}

function TabBody({ tab, scene, docPath = '' }) {
  switch (tab) {
    case '3d':
      return <div className="fhmold-panel is-flush"><Mold3DView scene={scene} docPath={docPath} /></div>
    case '2d':
      return <div className="fhmold-panel is-flush"><Drawing2D drawings={scene.drawings} /></div>
    case 'bom':
      return <div className="fhmold-panel"><BomTable rows={scene.bom} /></div>
    case 'process':
      return (
        <div className="fhmold-panel">
          <ProcessTable
            route={scene.process}
            leadTimeDays={scene.summary.leadTimeDays || scene.cost.terms.leadTimeDays}
            fallbackPlan={scene.processFromPlan}
          />
        </div>
      )
    case 'quote':
      return <div className="fhmold-panel"><QuotePanel cost={scene.cost} /></div>
    case 'risks':
      return <div className="fhmold-panel"><RiskList risks={scene.risks} /></div>
    default:
      return <div className="fhmold-panel"><Overview scene={scene} /></div>
  }
}

function ErrorShell({ title, meta, children }) {
  return (
    <div className="fhmold-root">
      <header className="fhmold-head">
        <span className="fhmold-emblem" aria-hidden="true"><Icon name="die" size={17} /></span>
        <div className="fhmold-head-main">
          <div className="fhmold-title-row">
            <h2 className="fhmold-name">{title}</h2>
            <span className="fhmold-head-brand">五金模具工程</span>
          </div>
          <div className="fhmold-meta">
            <span className="fhmold-meta-item"><Icon name="alert" size={12} />{meta}</span>
          </div>
        </div>
      </header>
      <div className="fhmold-body"><div className="fhmold-error-body">{children}</div></div>
    </div>
  )
}

function SceneErrorCard({ error, filePath, onRetry }) {
  const isSchema = error.code === 'schema'
  const title = isSchema ? '不是 planb-hardware-mold 方案文件' : '方案文件无法解析'
  const detail = isSchema ? error.hint || error.message : error.message
  const hint = isSchema ? '' : error.hint
  return (
    <div className="fhmold-error-card" role="alert">
      <div className="fhmold-error-title"><Icon name="alert" size={15} /><span>{title}</span></div>
      <div className="fhmold-error-text">{detail}</div>
      {hint ? <div className="fhmold-error-hint">{hint}</div> : null}
      <div className="fhmold-error-hint">文件：<code>{shortPath(filePath, '未知路径')}</code></div>
      <div className="fhmold-error-actions">
        <button type="button" className="fhmold-btn is-primary" onClick={onRetry}>
          <Icon name="refresh" size={12} />重新解析
        </button>
        <span className="fhmold-muted" style={{ fontSize: 11 }}>若文件缺失，请在方案目录重新生成 .hmold 方案。</span>
      </div>
    </div>
  )
}

function EmptyDocumentCard() {
  return (
    <div className="fhmold-empty">
      <div className="fhmold-empty-icon" aria-hidden="true"><Icon name="die" size={18} /></div>
      <div className="fhmold-empty-title">未读取到方案内容</div>
      <div className="fhmold-empty-desc">宿主没有返回 .hmold 文本内容；文件可能已被移动、超出预览大小上限，或不是五金模具方案。请用 hardware_scheme_generate 重新生成。</div>
    </div>
  )
}

function LoadingCard() {
  return (
    <div className="fhmold-body">
      <div className="fhmold-loading" role="status">
        <div className="fhmold-spinner" aria-hidden="true" />
        <div className="fhmold-empty-title">正在读取五金模具方案…</div>
        <div className="fhmold-empty-desc">预览等待宿主返回 .hmold 内容；若长时间没有响应，请确认文件路径是否在工作区内。</div>
      </div>
    </div>
  )
}

/** 预览入口：document.content 是 .hmold JSON 字符串；document 缺失属于加载中状态。 */
export function HardwareMoldPreview({ document: doc, context }) {
  const [tab, setTab] = useState('overview')
  const [attempt, setAttempt] = useState(0)
  const content = doc && typeof doc.content === 'string' ? doc.content : ''
  const filePath = (doc && doc.path) || (context && typeof context.path === 'string' ? context.path : '')
  const parsed = useMemo(() => {
    try {
      return { scene: decodeScene(content) }
    } catch (error) {
      const normalized = error instanceof HardwareSceneError
        ? error
        : new HardwareSceneError(error instanceof Error ? error.message : String(error), '预览无法解析方案数据，请重新生成 .hmold 文件。', 'invalid')
      return { error: normalized }
    }
    // attempt 参与依赖，重新解析按钮会触发一次重新解码。
  }, [content, attempt])

  if (!doc) {
    return (
      <div className="fhmold-root" data-planb-plugin="planb-hardware-mold">
        <header className="fhmold-head">
          <span className="fhmold-emblem" aria-hidden="true"><Icon name="die" size={17} /></span>
          <div className="fhmold-head-main">
            <div className="fhmold-title-row">
              <h2 className="fhmold-name">五金模具方案</h2>
              <span className="fhmold-head-brand">五金模具工程</span>
            </div>
            <div className="fhmold-meta">
              <span className="fhmold-meta-item"><Icon name="clock" size={12} />等待宿主内容</span>
            </div>
          </div>
        </header>
        <LoadingCard />
      </div>
    )
  }

  if (parsed.error) {
    return (
      <ErrorShell title="五金模具方案" meta="方案无法解析">
        <SceneErrorCard error={parsed.error} filePath={filePath} onRetry={() => setAttempt((value) => value + 1)} />
      </ErrorShell>
    )
  }
  if (!parsed.scene) {
    return (
      <ErrorShell title="五金模具方案" meta="方案内容为空">
        <EmptyDocumentCard />
      </ErrorShell>
    )
  }

  const scene = parsed.scene
  return (
    <div className="fhmold-root" data-planb-plugin="planb-hardware-mold">
      <Head scene={scene} />
      <Tabs tab={tab} onChange={setTab} scene={scene} />
      <div className="fhmold-body">
        <TabBody tab={tab} scene={scene} docPath={filePath} />
      </div>
    </div>
  )
}

export default HardwareMoldPreview
