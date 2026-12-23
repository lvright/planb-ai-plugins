/**
 * 预览表格与信息卡：BOM、工序、印刷工艺、报价与风险。
 *
 * 只消费 decode.js 规范化后的 scene；数值缺失显示破折号，不用假数据填充。
 */
import React from 'react'
import { Icon } from './icons.jsx'
import {
  formatAreaM2, formatCny, formatDays, formatHours, formatMm, formatNumber, formatPercent, formatSheets,
  productDimensions, riskTone, severityLabel,
} from './decode.js'

export function Section({ title, sub, side, children, className = '' }) {
  return (
    <section className={'fpack-section ' + className}>
      <div className="fpack-section-head">
        <h3 className="fpack-section-title">{title}</h3>
        {sub ? <span className="fpack-section-sub">{sub}</span> : null}
        {side ? <div className="fpack-section-side">{side}</div> : null}
      </div>
      {children}
    </section>
  )
}

export function Stat({ label, value, sub, accent = false, tone = '' }) {
  return (
    <div className={'fpack-stat ' + tone}>
      <span className="fpack-stat-label">{label}</span>
      <b className={'fpack-stat-value' + (accent ? ' is-accent' : '')}>{value}</b>
      {sub ? <small className="fpack-stat-sub">{sub}</small> : null}
    </div>
  )
}

export function KeyValue({ rows }) {
  return (
    <div className="fpack-kv">
      {(rows || []).map(([label, value], index) => <div key={index}><span>{label}</span><b>{value || '—'}</b></div>)}
    </div>
  )
}

export function Pill({ children, tone = '' }) {
  return <span className={'fpack-tag ' + tone}>{children}</span>
}

export function Table({ columns, rows, empty = '暂无数据', compact = false }) {
  if (!rows || rows.length === 0) return <div className="fpack-inline-empty">{empty}</div>
  return (
    <div className="fpack-table-wrap">
      <table className={'fpack-table' + (compact ? ' is-compact' : '')}>
        <thead><tr>{columns.map((column) => <th key={column.key} className={column.align === 'right' ? 'is-num' : ''}>{column.label}</th>)}</tr></thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={row.id || index}>
              {columns.map((column) => (
                <td key={column.key} className={column.align === 'right' ? 'is-num' : ''}>
                  {column.render ? column.render(row, index) : row[column.key] == null ? '—' : String(row[column.key])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export const BOM_CATEGORY_LABELS = { board: '承印材料', film: '薄膜', substrate: '承印材料', ink: '油墨', plate: '印版', die: '刀模', finishing: '整饰', packaging: '包装', consumable: '辅料' }

export function BomTable({ scene }) {
  const rows = scene.bom || []
  return (
    <Table
      columns={[
        { key: 'category', label: '类别', render: (row) => <span className="fpack-tag is-soft">{BOM_CATEGORY_LABELS[row.category] || row.category || '其他'}</span> },
        { key: 'name', label: '名称', render: (row) => <b>{row.name}</b> },
        { key: 'spec', label: '规格', render: (row) => <span className="fpack-muted">{row.spec || '—'}</span> },
        { key: 'quantity', label: '数量', align: 'right', render: (row) => formatNumber(row.quantity, row.quantity < 10 ? 3 : 1) + ' ' + (row.unit || '') },
        { key: 'unitPriceCny', label: '单价', align: 'right', render: (row) => formatCny(row.unitPriceCny) },
        { key: 'amountCny', label: '金额', align: 'right', render: (row) => <b>{formatCny(row.amountCny)}</b> },
      ]}
      rows={rows}
      empty="方案没有 BOM 行，请检查印刷工艺是否生成。"
    />
  )
}

export function ProcessTable({ scene }) {
  return (
    <Table
      columns={[
        { key: 'seq', label: '#', align: 'right' },
        { key: 'name', label: '工序', render: (row) => <b>{row.name}</b> },
        { key: 'department', label: '部门' },
        { key: 'hours', label: '工时', align: 'right', render: (row) => formatHours(row.hours) },
        { key: 'quantity', label: '口径' },
        { key: 'note', label: '说明', render: (row) => <span className="fpack-muted">{row.note || row.description || '—'}</span> },
      ]}
      rows={scene.process || []}
      empty="方案没有工序路线。"
      compact
    />
  )
}

export function PrintingPanel({ scene }) {
  const printing = scene.printing || {}
  const colors = printing.colors || {}
  const finishing = printing.finishing || []
  const steps = printing.steps || []
  const qc = printing.qc || []
  const roll = scene.imposition.roll
  return (
    <div className="fpack-stack">
      <div className="fpack-print-hero">
        <div className="fpack-print-method">
          <span className="fpack-print-icon"><Icon name="palette" size={18} /></span>
          <div>
            <div className="fpack-print-name">{printing.methodName || '未选择印刷方式'}</div>
            <div className="fpack-print-reason">{printing.reason || '—'}</div>
          </div>
        </div>
        <div className="fpack-print-facts">
          <div><span>颜色</span><b>{colors.description || scene.spec.colorSummary || '—'}</b></div>
          <div><span>印版</span><b>{formatNumber(colors.plateCount || 0)} 块</b></div>
          <div><span>印刷面</span><b>{formatNumber(printing.printSides || 1)} 面{roll ? (scene.spec.printSurface === 'reverse' ? ' · 里印' : ' · 表印') : ''}</b></div>
          <div><span>{roll ? '调机用料' : '过版纸'}</span><b>{roll ? formatNumber(roll.setupLengthM, 2) + ' m' : formatSheets(printing.makeReady?.sheets)}</b></div>
        </div>
      </div>
      <div className="fpack-stat-grid">
        <Stat label="印刷速度" value={roll ? formatNumber(printing.press.speedMPerMinute, 1) + ' m/min' : (printing.press.speedSheetsPerHour ? formatNumber(printing.press.speedSheetsPerHour) + ' 张/h' : '—')} sub={printing.press.name} />
        <Stat label="印刷工时" value={formatHours((printing.makeReady?.hours || 0) + (printing.run?.hours || 0))} sub={roll ? '总用料 ' + formatNumber(roll.grossLengthM, 2) + ' m' : '运行 ' + formatNumber(printing.run?.sheets, 0) + ' 张'} />
        <Stat label="油墨" value={formatNumber(printing.ink && printing.ink.grams, 0) + ' g'} sub={'覆盖 ' + formatPercent(printing.ink && printing.ink.coveragePct)} />
        <Stat label="损耗" value={formatPercent(printing.spoilagePct)} sub="含调机与专色放数" />
      </div>
      <Section title="表面整饰" sub={finishing.length ? finishing.length + ' 道' : '未选择'} className="is-flush-section">
        {finishing.length > 0 ? (
          <Table compact columns={[
            { key: 'name', label: '工艺', render: (row) => <b>{row.name}</b> },
            { key: 'unit', label: '计价', render: (row) => row.unit || '—' },
            { key: 'quantity', label: '数量', align: 'right', render: (row) => formatNumber(row.quantity, 2) },
            { key: 'amountCny', label: '金额', align: 'right', render: (row) => formatCny(row.amountCny) },
            { key: 'note', label: '说明', render: (row) => <span className="fpack-muted">{row.note || '—'}</span> },
          ]} rows={finishing} />
        ) : <div className="fpack-inline-empty">未选择覆膜/上光/烫金/击凸/贴窗；如需要质感与保护，可在生成时传入 finishings。</div>}
      </Section>
      <Section title="工序路线" sub={steps.length + ' 道'}>
        {steps.length > 0 ? <ProcessTable scene={{ process: steps }} /> : <div className="fpack-inline-empty">印刷工艺未生成工序路线。</div>}
      </Section>
      <Section title="QC 检查点" sub={qc.length + ' 项'}>
        {qc.length > 0 ? <Table compact columns={[
          { key: 'name', label: '检查项', render: (row) => <b>{row.name}</b> },
          { key: 'criterion', label: '判定口径', render: (row) => row.criterion || '—' },
          { key: 'method', label: '方法' },
          { key: 'stage', label: '阶段' },
        ]} rows={qc} /> : <div className="fpack-inline-empty">方案没有 QC 检查点。</div>}
      </Section>
      <Section title="印前文件要求">
        <div className="fpack-chips is-wrap">
          <Pill>出血 {formatMm(printing.artwork && printing.artwork.bleedMm)}</Pill>
          <Pill>安全线 {formatMm(printing.artwork && printing.artwork.safeMm)}</Pill>
          <Pill>最小线宽 {formatNumber(printing.artwork && printing.artwork.minLinePt, 2)} pt</Pill>
          <Pill>条码留白 {formatMm(printing.artwork && printing.artwork.barcodeQuietZoneMm)}</Pill>
        </div>
        <ul className="fpack-list">
          {(printing.artwork && printing.artwork.guidelines || []).map((text, index) => <li key={index}><Icon name="check" size={11} />{text}</li>)}
        </ul>
      </Section>
      {printing.warnings && printing.warnings.length ? <div className="fpack-note is-warn"><Icon name="alert" size={13} /><span>{printing.warnings.join('；')}</span></div> : null}
    </div>
  )
}

export function QuotePanel({ scene }) {
  const cost = scene.cost || {}
  const groups = cost.groups || []
  const lines = cost.lines || []
  const maxGroup = Math.max(1, ...groups.map((group) => Number(group.amountCny) || 0))
  return (
    <div className="fpack-stack">
      <div className="fpack-quote-hero">
        <div>
          <div className="fpack-quote-label">含税总价</div>
          <div className="fpack-quote-total">{formatCny(cost.totalCny)}</div>
          <div className="fpack-quote-sub">单件 {formatCny(cost.unitCny)} · 不含税单件 {formatCny(cost.unitExTaxCny)} · 工装摊销 {formatCny(cost.toolingPerUnitCny)}/件</div>
        </div>
        <div className="fpack-quote-side">
          <div><span>报价单号</span><b>{cost.quoteNo || '—'}</b></div>
          <div><span>数量</span><b>{formatNumber(cost.quantity, 0)} 件</b></div>
          <div><span>地区</span><b>{cost.regionName || '—'}</b></div>
          <div><span>交期</span><b>{formatDays(cost.terms && cost.terms.deliveryDays)}</b></div>
        </div>
      </div>
      <div className="fpack-quote-range">
        <span>估算区间</span>
        <b>{formatCny(cost.estimateRange && cost.estimateRange.low)} – {formatCny(cost.estimateRange && cost.estimateRange.high)}</b>
        <Pill>{cost.estimateRange && cost.estimateRange.confidence ? '置信度 ' + cost.estimateRange.confidence : '规则估算'}</Pill>
      </div>
      <Section title="成本分组">
        {groups.length > 0 ? (
          <div className="fpack-bars">
            {groups.map((group) => (
              <div className="fpack-bar-row" key={group.id}>
                <span className="fpack-bar-label">{group.name}</span>
                <span className="fpack-bar-track"><span className="fpack-bar-fill" style={{ width: Math.max(2, Math.round((Number(group.amountCny) || 0) / maxGroup * 100)) + '%' }} /></span>
                <b className="fpack-bar-value">{formatCny(group.amountCny)}</b>
                <span className="fpack-bar-pct">{formatPercent(group.pct)}</span>
              </div>
            ))}
          </div>
        ) : <div className="fpack-inline-empty">没有成本分组。</div>}
      </Section>
      <Section title="报价明细" sub={lines.length + ' 行'}>
        <Table compact columns={[
          { key: 'group', label: '分组', render: (row) => <span className="fpack-tag is-soft">{({ material: '材料费', printing: '印刷费', finishing: '表面整饰', tooling: '刀模与版费', labor: '后道工时', packaging: '包装材料', freight: '运费', management: '管理费', profit: '利润', tax: '增值税' })[row.group] || row.group}</span> },
          { key: 'name', label: '项目', render: (row) => <b>{row.name}</b> },
          { key: 'quantity', label: '数量', align: 'right', render: (row) => formatNumber(row.quantity, 3) + ' ' + (row.unit || '') },
          { key: 'unitPriceCny', label: '单价', align: 'right', render: (row) => formatCny(row.unitPriceCny) },
          { key: 'amountCny', label: '金额', align: 'right', render: (row) => formatCny(row.amountCny) },
        ]} rows={lines} />
      </Section>
      <div className="fpack-two-col">
        <Section title="条款">
          <KeyValue rows={[
            ['付款', cost.terms && cost.terms.payment],
            ['有效期', formatDays(cost.terms && cost.terms.validDays)],
            ['价格口径', cost.terms && cost.terms.incoterm],
            ['税率', cost.terms && cost.terms.taxNote],
          ]} />
        </Section>
        <Section title="成本驱动">
          <ul className="fpack-list is-compact">
            {(cost.drivers || []).map((text, index) => <li key={index}><Icon name="info" size={11} />{text}</li>)}
            {!(cost.drivers || []).length ? <li>暂无成本驱动项。</li> : null}
          </ul>
        </Section>
      </div>
      <Section title="估算假设">
        <ul className="fpack-list is-compact">{(cost.assumptions || []).map((text, index) => <li key={index}><Icon name="info" size={11} />{text}</li>)}</ul>
      </Section>
      <div className="fpack-note is-warn"><Icon name="alert" size={13} /><span>报价为规则估算，不是供应商正式报价；专色墨、打样、加急、运输保险与刀模修改另计。</span></div>
    </div>
  )
}

export function Preflight({ gate, compact = false }) {
  if (!gate) return null
  const { checks, label, blocked } = gate
  const pending = checks.filter((item) => item.level !== 'pass')
  const blocks = pending.filter((item) => item.level === 'block')
  const rows = compact ? (blocks.length ? blocks : pending).slice(0, 2) : checks
  return (
    <Section title="生产预检" sub={blocks.length + ' 项阻断 · ' + (pending.length - blocks.length) + ' 项待复核'} side={<Pill tone={blocked ? 'is-danger' : 'is-warn'}>{label}</Pill>}>
      <ul className="fpack-list">
        {rows.map(({ code, level, title, detail }, index) => (
          <li key={code + index}>
            <Pill tone={level === 'block' ? 'is-danger' : level === 'pass' ? 'is-ok' : 'is-warn'}>{level === 'block' ? '阻断' : level === 'pass' ? '通过' : '复核'}</Pill>
            <span><b>{title}</b>　{detail}</span>
          </li>
        ))}
      </ul>
    </Section>
  )
}

export function RollSummary({ roll }) {
  return <KeyValue rows={[
    ['幅宽 × 版周', roll.webWidthMm + ' × ' + roll.repeatMm + ' mm'],
    ['横向排数 × 纵向重复', roll.lanes + ' × ' + roll.rows],
    ['道宽 / 节距', roll.laneWidthMm + ' / ' + Number(roll.pitchMm.toFixed(5)) + ' mm'],
    ['单边修边', roll.trimEachMm + ' mm'],
    ['净用量', formatNumber(roll.netLengthM, 2) + ' m'],
    ['调机用料', formatNumber(roll.setupLengthM, 2) + ' m'],
    ['含损耗总用量', formatNumber(roll.grossLengthM, 2) + ' m'],
  ]} />
}

export function RiskPanel({ scene }) {
  const risks = scene.risks || []
  const counts = scene.stats || { riskHigh: 0, riskMedium: 0, riskLow: 0 }
  return (
    <div className="fpack-stack">
      <Preflight gate={scene.preflight} />
      <div className="fpack-risk-summary">
        <Stat label="高风险" value={String(counts.riskHigh || 0)} tone="is-danger" />
        <Stat label="中风险" value={String(counts.riskMedium || 0)} tone="is-warn" />
        <Stat label="低风险" value={String(counts.riskLow || 0)} tone="is-ok" />
        <Stat label="假设" value={String((scene.assumptions || []).length)} />
      </div>
      {risks.length > 0 ? (
        <div className="fpack-risk-list">
          {risks.map((risk, index) => (
            <div className={'fpack-risk ' + riskTone(risk.severity)} key={risk.code + index}>
              <div className="fpack-risk-head">
                <span className={'fpack-badge ' + riskTone(risk.severity)}>{severityLabel(risk.severity)}</span>
                <b>{risk.title}</b>
                <span className="fpack-risk-code">{risk.code}</span>
              </div>
              <p>{risk.detail}</p>
              {risk.suggestion ? <div className="fpack-risk-suggest"><Icon name="info" size={11} />{risk.suggestion}</div> : null}
            </div>
          ))}
        </div>
      ) : <div className="fpack-inline-empty">未发现规则化风险项；这不代表可以跳过打样与结构复核。</div>}
      <Section title="估算假设">
        <ul className="fpack-list">{(scene.assumptions || []).map((text, index) => <li key={index}><Icon name="info" size={11} />{text}</li>)}</ul>
      </Section>
      <Section title="能力边界">
        <ul className="fpack-list">{(scene.boundaries || []).map((text, index) => <li key={index}><Icon name="alert" size={11} />{text}</li>)}</ul>
      </Section>
      {(scene.warnings || []).length ? <div className="fpack-note is-warn"><Icon name="alert" size={13} /><span>{scene.warnings.join('；')}</span></div> : null}
    </div>
  )
}

export function ArtifactsPanel({ scene }) {
  const artifacts = scene.artifacts || []
  if (artifacts.length === 0) return <div className="fpack-inline-empty">方案没有登记产物。</div>
  return (
    <div className="fpack-artifacts">
      {artifacts.map((item) => (
        <div className="fpack-artifact" key={item.id || item.path}>
          <span className="fpack-artifact-icon"><Icon name={item.format === 'pack' ? 'package' : item.format === 'dxf' || item.format === 'svg' ? 'ruler' : item.format === 'obj' || item.format === 'stl' ? 'cube' : 'file'} size={14} /></span>
          <div className="fpack-artifact-main"><b>{item.label}</b><span>{item.path}</span></div>
          <span className="fpack-tag is-soft">{String(item.format || '').toUpperCase()}</span>
        </div>
      ))}
    </div>
  )
}

export function SpecSummary({ scene }) {
  const spec = scene.spec || {}
  const box = scene.box || {}
  const dims = box.dimensions || {}
  const flexible = spec.family === 'flexible'
  const flat = spec.family === 'label' || spec.family === 'commercial'
  const sealBack = spec.style === 'pillow' || spec.style === 'side-gusset'
  const sizes = flexible ? [
    ['袋宽 × 袋高', productDimensions(box)],
    [sealBack ? '背封宽度' : '侧封宽度', spec.sealMm + ' mm'],
    ['端封宽度', spec.endSealMm + ' mm'],
    ...(spec.zipperOffsetMm ? [['拉链距袋口', spec.zipperOffsetMm + ' mm']] : []),
    ...(spec.tearNotchMm ? [['易撕口距袋口', spec.tearNotchMm + ' mm']] : []),
  ] : flat ? [
    ['成品尺寸', productDimensions(box)],
    ['出血 / 安全区', spec.bleedMm + ' / ' + spec.safeMm + ' mm'],
  ] : [
    ['尺寸基准', dims.sizeBasis === 'inside' ? '内尺寸输入 → 外尺寸刀模' : '外尺寸'],
    ...(dims.sizeBasis === 'inside' ? [['输入内尺寸', formatMm(dims.inputLengthMm) + ' × ' + formatMm(dims.inputWidthMm) + ' × ' + formatMm(dims.inputDepthMm)]] : []),
    ['外尺寸', productDimensions(box)],
    ['内尺寸', formatMm(dims.innerLengthMm) + ' × ' + formatMm(dims.innerWidthMm) + ' × ' + formatMm(dims.innerDepthMm)],
    ['外廓估算', dims.outerEnvelopeMm?.lengthMm ? formatMm(dims.outerEnvelopeMm.lengthMm) + ' × ' + formatMm(dims.outerEnvelopeMm.widthMm) + ' × ' + formatMm(dims.outerEnvelopeMm.depthMm) : '—'],
  ]
  return (
    <KeyValue rows={[
      ['品类', spec.styleName + ' / ' + spec.styleCode],
      ...sizes,
      ['材料', spec.boardName + ' / ' + spec.boardThicknessMm + ' mm'],
      ['克重', formatNumber(spec.boardGsm, 0) + ' g/m²'],
      ['订单量', formatNumber(spec.quantity, 0) + ' 件'],
      ['颜色', spec.colorSummary || '—'],
      ['表面整饰', (scene.printing.finishing || []).map((item) => item.name).join('、') || '无'],
      ['区域', spec.regionName || '—'],
    ]} />
  )
}

export default {}
