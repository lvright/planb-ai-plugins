/**
 * 注塑模具方案预览页：概览 / 3D / 2D 图纸 / 制造 / BOM / 工艺 / 报价 / 风险。
 *
 * 只读宿主交付的 .mold JSON（document.content 字符串），不请求宿主 HTTP。
 * JSON 解析失败或 schema 不符时给中文错误状态；各页签数据为空时给对应的空状态。
 */
import React, { useMemo, useState } from 'react'
import {
  MoldSceneError,
  PROCESS_FIT_META,
  confidenceLabel,
  decodeScene,
  ejectionTypeLabel,
  formatCny,
  formatDate,
  formatDays,
  formatMm,
  formatNumber,
  formatWeightKg,
  gateTypeLabel,
  shortPath,
  sliderKindLabel,
} from './decode.js'
import { Mold3DView } from './viewer3d.jsx'
import { Drawing2D } from './drawing2d.jsx'
import { ManufacturingPanel } from './manufacturing.jsx'
import { BomTable, ProcessTable, QuotePanel, RiskList } from './tables.jsx'

const TAB_ITEMS = [
  { id: 'overview', label: '概览', icon: 'grid' },
  { id: '3d', label: '3D', icon: 'cube' },
  { id: '2d', label: '2D 图纸', icon: 'sheet' },
  { id: 'manufacturing', label: '制造', icon: 'factory' },
  { id: 'bom', label: 'BOM', icon: 'list' },
  { id: 'process', label: '工艺', icon: 'route' },
  { id: 'quote', label: '报价', icon: 'quote' },
  { id: 'risks', label: '风险', icon: 'alert' },
]

const ICONS = {
  mold: (
    <>
      <path d="M4 7.5 12 3l8 4.5v9L12 21l-8-4.5v-9Z" />
      <path d="M4 7.5 12 12l8-4.5M12 12v9" />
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
  factory: (
    <>
      <path d="M3 20V9l6 3V9l6 3V5h6v15H3Z" />
      <path d="M7 20v-4M12 20v-4M17 20v-4" />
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
    <div className="fmold-section-head">
      <h3 className="fmold-section-title">{title}</h3>
      {sub ? <span className="fmold-section-sub">{sub}</span> : null}
      {side ? <span className="fmold-section-side">{side}</span> : null}
    </div>
  )
}

function KvRow({ label, value }) {
  return (
    <div className="fmold-kv-row">
      <span className="fmold-kv-label">{label}</span>
      <span className="fmold-kv-value">{value}</span>
    </div>
  )
}

/** 工艺可行性判定卡：只展示可验证判定、材料/类型、注意项与替代工艺；缺失时整块不渲染。 */
function ProcessFitCard({ fit }) {
  if (!fit) return null
  const meta = PROCESS_FIT_META[fit.verdict]
  const badgeClass = meta.tone === 'ok' ? 'is-ok' : meta.tone === 'warn' ? 'is-medium' : 'is-bad'
  const items = [
    ...fit.blockers.map((item) => ({ ...item, hard: true })),
    ...fit.cautions.map((item) => ({ ...item, hard: false })),
  ]
  const shown = items.slice(0, 4)
  return (
    <div className={'fmold-fit is-' + meta.tone} data-process-fit={fit.verdict}>
      <div className="fmold-fit-head">
        <span className={'fmold-badge ' + badgeClass}>{meta.label}</span>
        <span className="fmold-fit-title">{fit.summary || '工艺可行性已判定，未提供判定说明。'}</span>
        {fit.confidence ? <span className="fmold-fit-confidence">置信度 {confidenceLabel(fit.confidence) || fit.confidence}</span> : null}
      </div>
      {fit.materialDisplay || fit.productTypeLabel || fit.supportedProcess ? (
        <div className="fmold-fit-meta">
          {fit.materialDisplay ? '材料 ' + fit.materialDisplay : ''}
          {fit.productTypeLabel ? ' · 产品类型 ' + fit.productTypeLabel : ''}
          {fit.supportedProcess ? ' · 适用工艺 ' + fit.supportedProcess : ''}
        </div>
      ) : null}
      {shown.length > 0 ? (
        <ul className="fmold-fit-list">
          {shown.map((item, index) => (
            <li className="fmold-fit-item" key={(item.code || 'fit') + '-' + index}>
              <b>{item.hard ? '硬性限制' : '注意'}：</b>{item.title}{item.detail ? ' — ' + item.detail : ''}
            </li>
          ))}
          {items.length > shown.length ? (
            <li className="fmold-fit-item">另有 {items.length - shown.length} 条注意项，详见报告「工艺可行性」章节。</li>
          ) : null}
        </ul>
      ) : null}
      {fit.alternatives.length > 0 ? <div className="fmold-fit-alt">替代工艺：{fit.alternatives.join('、')}</div> : null}
      {fit.disclaimer ? <div className="fmold-fit-disclaimer">{fit.disclaimer}</div> : null}
    </div>
  )
}

function bboxText(bbox) {
  if (!Array.isArray(bbox) || bbox.length < 3) return '—'
  return formatNumber(bbox[0], 1) + ' × ' + formatNumber(bbox[1], 1) + ' × ' + formatNumber(bbox[2], 1) + ' mm'
}

function statusOf(scene) {
  const stats = scene.stats
  const warnings = scene.warnings.length
  if (stats.riskHigh > 0) return { className: 'is-warn', text: '含 ' + stats.riskHigh + ' 项高风险' }
  if (warnings > 0) return { className: 'is-warn', text: warnings + ' 条注意事项' }
  if (stats.meshErrors > 0) return { className: 'is-warn', text: '部分零件缺网格' }
  return { className: 'is-ready', text: '方案就绪' }
}

function fitStatusClass(tone) {
  return tone === 'ok' ? 'is-ready' : tone === 'warn' ? 'is-warn' : 'is-err'
}

function Head({ scene }) {
  const summary = scene.summary
  const design = scene.design
  const status = statusOf(scene)
  const fit = scene.processFit
  const fitMeta = fit ? PROCESS_FIT_META[fit.verdict] : null
  return (
    <header className="fmold-head">
      <span className="fmold-emblem" aria-hidden="true"><Icon name="mold" size={17} /></span>
      <div className="fmold-head-main">
        <div className="fmold-title-row">
          <h2 className="fmold-name" title={scene.name}>{scene.name}</h2>
          <span className="fmold-head-brand">注塑模具工程</span>
          {scene.version ? <span className="fmold-badge is-accent">v{scene.version}</span> : null}
        </div>
        <div className="fmold-meta">
          <span className="fmold-meta-item"><Icon name="material" size={12} />{summary.material || '材质未知'}</span>
          <span className="fmold-meta-sep" />
          <span className="fmold-meta-item"><Icon name="layers" size={12} />{design.cavity.count || 1} 腔</span>
          <span className="fmold-meta-sep" />
          <span className="fmold-meta-item is-secondary"><Icon name="cube" size={12} />{design.moldBase.code || design.moldBase.seriesName || '模架待定'}</span>
          <span className="fmold-meta-sep is-secondary" />
          <span className="fmold-meta-item is-secondary"><Icon name="clock" size={12} />{formatDate(scene.generatedAt)}</span>
        </div>
      </div>
      <div className="fmold-head-side">
        {fitMeta ? (
          <span
            className={'fmold-status ' + fitStatusClass(fitMeta.tone)}
            title={'工艺可行性：' + fitMeta.label + (fit.summary ? '。' + fit.summary : '')}
            data-process-fit={fit.verdict}
          >
            <span className="fmold-status-dot" />{fitMeta.short}
          </span>
        ) : null}
        <span className="fmold-status is-idle" title="方案 JSON 自带全部数据，不请求宿主服务">离线预览</span>
        <span className={'fmold-status ' + status.className}><span className="fmold-status-dot" />{status.text}</span>
      </div>
    </header>
  )
}

function Tabs({ tab, onChange, scene }) {
  const stats = scene.stats
  const counts = {
    '3d': stats.renderableParts,
    '2d': stats.drawingCount,
    manufacturing: stats.manufacturingAvailable
      ? (stats.manufacturingPairs > 0 ? stats.manufacturingPairs : stats.manufacturingParts)
      : undefined,
    bom: stats.bomCount,
    process: stats.processCount,
    risks: stats.riskCount,
  }
  return (
    <nav className="fmold-tabs">
      <div className="fmold-tabgroup" role="tablist" aria-label="模具方案页签">
        {TAB_ITEMS.map((item) => {
          const count = counts[item.id]
          const isAlert = (item.id === 'risks' && stats.riskHigh > 0)
            || (item.id === 'manufacturing' && stats.manufacturingUnexpected > 0)
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              className={'fmold-tab' + (tab === item.id ? ' is-active' : '') + (isAlert ? ' is-alert' : '')}
              onClick={() => onChange(item.id)}
            >
              <Icon name={item.icon} size={13} />
              <span>{item.label}</span>
              {count !== undefined ? <span className="fmold-tab-count">{count}</span> : null}
            </button>
          )
        })}
      </div>
      <span className="fmold-tabs-note"><Icon name="info" size={11} />只读 .mold 方案 JSON</span>
    </nav>
  )
}

/** 概览：摘要卡 + 产品参数 + 模具规格 + 关键规格 + 假设/边界 + 注意事项 + 交付文件。 */
export function Overview({ scene }) {
  const summary = scene.summary
  const product = scene.product
  const design = scene.design
  const moldBase = design.moldBase
  const cavity = design.cavity
  const gating = design.gating
  const cooling = design.cooling
  const ejection = design.ejection
  const machine = design.machine
  const cost = scene.cost
  const stats = scene.stats
  const leadTime = summary.leadTimeDays || (cost.terms && cost.terms.deliveryDays) || 0
  const totalCny = summary.totalCny || cost.totalCny
  const pinSummary = ejection.pinSummary || {}
  const pinCount = Number(pinSummary.count) || ejection.pins.length
  const gateText = gateTypeLabel(gating.type)
  const gateSub = gating.gate && (gating.gate.kind || gating.gate.location)
    ? String(gating.gate.kind || gating.gate.location)
    : gating.runner && gating.runner.diameterMm > 0
      ? '主流道 Φ' + formatNumber(gating.runner.diameterMm, 1) + ' mm'
      : '浇注系统待定'

  return (
    <div>
      {summary.headline ? (
        <div className="fmold-headline">
          <Icon name="check" size={13} />
          <span>{summary.headline}</span>
        </div>
      ) : null}
      <ProcessFitCard fit={scene.processFit} />
      <div className="fmold-cards" style={{ marginBottom: 12 }}>
        <div className="fmold-stat">
          <span className="fmold-stat-label">型腔数量</span>
          <span className="fmold-stat-value is-accent">{formatNumber(cavity.count || 1, 0)} 腔</span>
          <span className="fmold-stat-sub">排布 {cavity.layout || '1x1'}</span>
        </div>
        <div className="fmold-stat">
          <span className="fmold-stat-label">模架</span>
          <span className="fmold-stat-value">{moldBase.code || moldBase.seriesName || '—'}</span>
          <span className="fmold-stat-sub">
            {moldBase.wMm > 0 ? moldBase.wMm + ' × ' + moldBase.lMm + ' × ' + moldBase.heightMm + ' mm' : moldBase.seriesName || '尺寸待定'}
          </span>
        </div>
        <div className="fmold-stat">
          <span className="fmold-stat-label">浇注系统</span>
          <span className="fmold-stat-value">{gateText}</span>
          <span className="fmold-stat-sub" title={gateSub}>{gateSub}</span>
        </div>
        <div className="fmold-stat">
          <span className="fmold-stat-label">模具交期</span>
          <span className="fmold-stat-value">{formatDays(leadTime)}</span>
          <span className="fmold-stat-sub">自设计启动起算</span>
        </div>
        <div className="fmold-stat">
          <span className="fmold-stat-label">模具总价</span>
          <span className="fmold-stat-value is-accent">{formatCny(totalCny)}</span>
          <span className="fmold-stat-sub">{cost.perCavityCny > 0 ? '单腔 ' + formatCny(cost.perCavityCny) : '参考估算'}</span>
        </div>
        <div className="fmold-stat">
          <span className="fmold-stat-label">DFM 风险</span>
          <span className="fmold-stat-value">{formatNumber(stats.riskCount, 0)} 项</span>
          <span className="fmold-stat-sub">
            高 {stats.riskHigh} · 中 {stats.riskMedium} · 低 {stats.riskLow}
          </span>
        </div>
      </div>

      <div className="fmold-overview-cols" style={{ marginBottom: 12 }}>
        <div className="fmold-section" style={{ marginBottom: 0 }}>
          <SectionHead title="产品参数" sub={product.material || summary.material || ''} />
          <div className="fmold-card fmold-card-pad">
            <div className="fmold-kv">
              <KvRow label="外形尺寸" value={bboxText(product.bboxMm)} />
              <KvRow label="体积" value={product.volumeCm3 > 0 ? formatNumber(product.volumeCm3, 2) + ' cm³' : '—'} />
              <KvRow label="单件重量" value={product.weightG > 0 ? formatNumber(product.weightG, 1) + ' g' : '—'} />
              <KvRow label="投影面积" value={product.projectedAreaCm2 > 0 ? formatNumber(product.projectedAreaCm2, 1) + ' cm²' : '—'} />
              <KvRow label="壁厚" value={product.wallThicknessMm > 0 ? formatMm(product.wallThicknessMm, 2) : '—'} />
              <KvRow label="最小拔模角" value={product.draftMinDeg > 0 ? formatNumber(product.draftMinDeg, 1) + '°' : '—'} />
              <KvRow label="材质" value={product.material || summary.material || '—'} />
            </div>
          </div>
        </div>
        <div className="fmold-section" style={{ marginBottom: 0 }}>
          <SectionHead title="模具规格" />
          <div className="fmold-card fmold-card-pad">
            <div className="fmold-kv">
              <KvRow label="模架型号" value={(moldBase.seriesName || '') + (moldBase.code ? ' ' + moldBase.code : '') || '—'} />
              <KvRow label="模板材料" value={moldBase.material || '—'} />
              <KvRow label="模架重量" value={formatWeightKg(moldBase.weightKg)} />
              <KvRow label="镶件" value={design.inserts.length > 0 ? design.inserts.length + ' 件' : '—'} />
              <KvRow label="顶出方式" value={
                (ejectionTypeLabel(ejection.type) || '—') + (pinCount > 0 ? ' · ' + pinCount + ' 支' : '')
              } />
              <KvRow label="冷却" value={
                cooling.diameterMm > 0
                  ? 'Φ' + formatNumber(cooling.diameterMm, 1) + ' mm · ' + cooling.circuits.length + ' 回路' + (cooling.totalLengthMm > 0 ? ' · ' + formatNumber(cooling.totalLengthMm, 0) + ' mm' : '')
                  : '—'
              } />
              <KvRow label="滑块 / 斜顶" value={
                design.sliders.length > 0
                  ? design.sliders.map((slider) => sliderKindLabel(slider.kind)).join('、')
                  : '无'
              } />
              <KvRow label="注塑机" value={
                machine.tonnageT > 0
                  ? formatNumber(machine.tonnageT, 0) + ' T' + (machine.modelHint ? ' · ' + machine.modelHint : '')
                  : '—'
              } />
            </div>
          </div>
        </div>
      </div>

      <div className="fmold-section">
        <SectionHead title="关键规格" sub={design.keySpecs.length + ' 条'} />
        <div className="fmold-card fmold-card-pad">
          {design.keySpecs.length > 0 ? (
            <ul className="fmold-list">
              {design.keySpecs.map((item, index) => <li className="fmold-list-item" key={index}>{item}</li>)}
            </ul>
          ) : (
            <div className="fmold-muted">方案未提供关键规格。</div>
          )}
        </div>
      </div>

      {scene.assumptions.length > 0 || scene.boundaries.length > 0 ? (
        <div className="fmold-overview-cols">
          <div className="fmold-section" style={{ marginBottom: 0 }}>
            <SectionHead title="假设" sub={scene.assumptions.length + ' 条'} />
            <div className="fmold-card fmold-card-pad">
              {scene.assumptions.length > 0 ? (
                <ul className="fmold-list">
                  {scene.assumptions.map((item, index) => <li className="fmold-list-item is-assume" key={index}>{item}</li>)}
                </ul>
              ) : <div className="fmold-muted">方案未记录假设。</div>}
            </div>
          </div>
          <div className="fmold-section" style={{ marginBottom: 0 }}>
            <SectionHead title="边界" sub={scene.boundaries.length + ' 条'} />
            <div className="fmold-card fmold-card-pad">
              {scene.boundaries.length > 0 ? (
                <ul className="fmold-list">
                  {scene.boundaries.map((item, index) => <li className="fmold-list-item is-bound" key={index}>{item}</li>)}
                </ul>
              ) : <div className="fmold-muted">方案未记录能力边界。</div>}
            </div>
          </div>
        </div>
      ) : null}

      {scene.warnings.length > 0 ? (
        <div className="fmold-section" style={{ marginTop: 12 }}>
          <SectionHead title="注意事项" sub={scene.warnings.length + ' 条'} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {scene.warnings.map((item, index) => (
              <div className="fmold-note" key={index}>
                <Icon name="alert" size={13} />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {scene.artifacts.length > 0 ? (
        <div className="fmold-section">
          <SectionHead title="交付文件" sub={scene.artifacts.length + ' 个'} />
          <div className="fmold-artifacts">
            {scene.artifacts.map((artifact) => (
              <div className="fmold-artifact" key={artifact.id + artifact.path} title={artifact.path}>
                <Icon name="file" size={13} />
                <span className="fmold-artifact-main">
                  <span className="fmold-artifact-label">{artifact.label}</span>
                  <span className="fmold-artifact-path">{shortPath(artifact.path)}</span>
                </span>
                {artifact.format ? <span className="fmold-badge fmold-artifact-format">{artifact.format.toUpperCase()}</span> : null}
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
      return <div className="fmold-panel is-flush"><Mold3DView scene={scene} docPath={docPath} /></div>
    case '2d':
      return <div className="fmold-panel is-flush"><Drawing2D drawings={scene.drawings} /></div>
    case 'manufacturing':
      return <div className="fmold-panel"><ManufacturingPanel scene={scene} /></div>
    case 'bom':
      return <div className="fmold-panel"><BomTable rows={scene.bom} /></div>
    case 'process':
      return (
        <div className="fmold-panel">
          <ProcessTable route={scene.process} leadTimeDays={scene.summary.leadTimeDays || scene.cost.terms.deliveryDays} />
        </div>
      )
    case 'quote':
      return <div className="fmold-panel"><QuotePanel cost={scene.cost} /></div>
    case 'risks':
      return <div className="fmold-panel is-plain"><RiskList risks={scene.risks} /></div>
    default:
      return <div className="fmold-panel"><Overview scene={scene} /></div>
  }
}

function ErrorShell({ title, meta, children }) {
  return (
    <div className="fmold-root">
      <header className="fmold-head">
        <span className="fmold-emblem" aria-hidden="true"><Icon name="mold" size={17} /></span>
        <div className="fmold-head-main">
          <div className="fmold-title-row">
            <h2 className="fmold-name">{title}</h2>
            <span className="fmold-head-brand">注塑模具工程</span>
          </div>
          <div className="fmold-meta">
            <span className="fmold-meta-item"><Icon name="alert" size={12} />{meta}</span>
          </div>
        </div>
      </header>
      <div className="fmold-body"><div className="fmold-error-body">{children}</div></div>
    </div>
  )
}

function SceneErrorCard({ error, filePath, onRetry }) {
  const isSchema = error.code === 'schema'
  const title = isSchema ? '不是 planb-injection-mold 方案文件' : '方案文件无法解析'
  const detail = isSchema ? error.hint || error.message : error.message
  const hint = isSchema ? '' : error.hint
  return (
    <div className="fmold-error-card" role="alert">
      <div className="fmold-error-title"><Icon name="alert" size={15} /><span>{title}</span></div>
      <div className="fmold-error-text">{detail}</div>
      {hint ? <div className="fmold-error-hint">{hint}</div> : null}
      <div className="fmold-error-hint">文件：<code>{shortPath(filePath, '未知路径')}</code></div>
      <div className="fmold-error-actions">
        <button type="button" className="fmold-btn is-primary" onClick={onRetry}>
          <Icon name="refresh" size={12} />重新解析
        </button>
        <span className="fmold-muted" style={{ fontSize: 11 }}>若文件缺失，请在方案目录重新生成 .mold 方案。</span>
      </div>
    </div>
  )
}

function EmptyDocumentCard() {
  return (
    <div className="fmold-empty">
      <div className="fmold-empty-icon" aria-hidden="true"><Icon name="mold" size={18} /></div>
      <div className="fmold-empty-title">未读取到方案内容</div>
      <div className="fmold-empty-desc">宿主没有返回 .mold 文本内容；文件可能已被移动、超出预览大小上限，或不是注塑模具方案。</div>
    </div>
  )
}

/** 预览入口：document.content 是 .mold JSON 字符串。 */
export function MoldPreview({ document: doc, context }) {
  const [tab, setTab] = useState('overview')
  const [attempt, setAttempt] = useState(0)
  const content = doc && typeof doc.content === 'string' ? doc.content : ''
  const filePath = (doc && doc.path) || (context && typeof context.path === 'string' ? context.path : '')
  const parsed = useMemo(() => {
    try {
      return { scene: decodeScene(content) }
    } catch (error) {
      const normalized = error instanceof MoldSceneError
        ? error
        : new MoldSceneError(error instanceof Error ? error.message : String(error), '预览无法解析方案数据，请重新生成 .mold 文件。', 'invalid')
      return { error: normalized }
    }
    // attempt 参与依赖，重新解析按钮会触发一次重新解码。
  }, [content, attempt])

  if (parsed.error) {
    return (
      <ErrorShell title="注塑模具方案" meta="方案无法解析">
        <SceneErrorCard error={parsed.error} filePath={filePath} onRetry={() => setAttempt((value) => value + 1)} />
      </ErrorShell>
    )
  }
  if (!parsed.scene) {
    return (
      <ErrorShell title="注塑模具方案" meta="方案内容为空">
        <EmptyDocumentCard />
      </ErrorShell>
    )
  }

  const scene = parsed.scene
  return (
    <div className="fmold-root" data-planb-plugin="planb-injection-mold">
      <Head scene={scene} />
      <Tabs tab={tab} onChange={setTab} scene={scene} />
      <div className="fmold-body">
        <TabBody tab={tab} scene={scene} docPath={filePath} />
      </div>
    </div>
  )
}

export default MoldPreview
