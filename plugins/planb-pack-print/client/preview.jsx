/**
 * .pack 右侧预览工作台：概览 / 3D 折叠 / 2D 刀模 / 拼版开纸 / 印刷工艺 / BOM / 报价 / 风险。
 *
 * 只读 document.content 的 JSON，不请求宿主 HTTP；解析、schema 与空状态由 decodeScene
 * 处理。各页签只在有数据时渲染真实内容，缺数据时给可行动的降级说明。
 */
import React, { useMemo, useState } from 'react'
import {
  PackSceneError, decodeScene, familyLabel, formatAreaMm2, formatCny, formatDate, formatMm, formatNumber,
  formatPercent, formatSheets, productDimensions,
} from './decode.js'
import { Viewer3D } from './viewer3d.jsx'
import { Drawing2D } from './drawing2d.jsx'
import { ImpositionView } from './imposition.jsx'
import { Icon } from './icons.jsx'
import {
  ArtifactsPanel, BOM_CATEGORY_LABELS, BomTable, KeyValue, Pill, Preflight, PrintingPanel, QuotePanel, RiskPanel, RollSummary, Section, SpecSummary,
  Stat,
} from './tables.jsx'

const TABS = [
  { id: 'overview', label: '概览', icon: 'grid' },
  { id: '3d', label: '3D 折叠', icon: 'cube' },
  { id: '2d', label: '2D 刀模', icon: 'sheet' },
  { id: 'imposition', label: '拼版开纸', icon: 'grid' },
  { id: 'printing', label: '印刷工艺', icon: 'palette' },
  { id: 'bom', label: 'BOM', icon: 'list' },
  { id: 'quote', label: '报价', icon: 'quote' },
  { id: 'risks', label: '风险', icon: 'alert' },
]

function PackError({ error }) {
  const message = error instanceof PackSceneError ? error.message : String(error && error.message || error)
  const hint = error instanceof PackSceneError ? error.hint : '请重新生成方案文件；如果仍无法打开，请确认包装印刷插件已启用。'
  return (
    <div className="fpack-root fpack-error-root">
      <div className="fpack-error-card">
        <div className="fpack-error-icon"><Icon name="alert" size={20} /></div>
        <h2>包装印刷方案无法读取</h2>
        <p>{message}</p>
        <div className="fpack-note is-warn"><Icon name="info" size={13} /><span>{hint}</span></div>
        <div className="fpack-error-actions">
          <span className="fpack-muted">可重新生成方案后再打开预览</span>
        </div>
      </div>
    </div>
  )
}

function EmptyTab({ title, desc }) {
  return (
    <div className="fpack-empty">
      <div className="fpack-empty-icon"><Icon name="package" size={18} /></div>
      <div className="fpack-empty-title">{title}</div>
      <div className="fpack-empty-desc">{desc}</div>
    </div>
  )
}

function Overview({ scene }) {
  const summary = scene.summary || {}
  const imp = scene.imposition || {}
  const cost = scene.cost || {}
  const box = scene.box || {}
  const flat = box.flat || {}
  const pouch = scene.spec.family === 'flexible'
  const carton = ['folding-carton', 'corrugated'].includes(scene.spec.family)
  const risks = (scene.risks || []).slice(0, 4)
  const stats = scene.stats || {}
  return (
    <div className="fpack-overview">
      <div className="fpack-headline">
        <Icon name="package" size={16} />
        <div>
          <b>{summary.headline || summary.styleName || '包装印刷方案'}</b>
          <span>{summary.methodReason || '参数化盒型、拼版与印刷工艺已经生成；数值为依据当前材料与地区费率的规则估算。'}</span>
        </div>
      </div>
      <Preflight gate={scene.preflight} compact />
      {scene.svgAnalysis ? (
        <Section title="SVG 刀版预检" sub={scene.svgAnalysis.bbox.widthMm + ' × ' + scene.svgAnalysis.bbox.heightMm + ' mm'} side={<Pill tone={scene.svgAnalysis.verdict === 'ok' ? 'is-ok' : scene.svgAnalysis.verdict === 'conditional' ? 'is-warn' : 'is-danger'}>{scene.svgAnalysis.verdict === 'ok' ? '通过' : scene.svgAnalysis.verdict === 'conditional' ? '有条件通过' : '不通过'}</Pill>}>
          <div className="fpack-stat-grid is-compact">
            <Stat label="刀线长度" value={formatNumber(scene.svgAnalysis.cutLengthMm, 0) + ' mm'} sub={scene.svgAnalysis.outerClosed ? '外轮廓闭合' : '外轮廓未闭合'} />
            <Stat label="压痕长度" value={formatNumber(scene.svgAnalysis.creaseLengthMm, 0) + ' mm'} sub={'孔洞 ' + formatNumber(scene.svgAnalysis.holes, 0)} />
            <Stat label="特殊工艺" value={String((scene.svgAnalysis.processes || []).length) + ' 层'} sub={(scene.svgAnalysis.processes || []).map((item) => item.kind).join(' / ') || '无'} />
            <Stat label="材料面积" value={formatAreaMm2(scene.svgAnalysis.materialAreaMm2)} sub={'路径 ' + formatNumber(scene.svgAnalysis.pathCount, 0)} />
          </div>
          {(scene.svgAnalysis.findings || []).length > 0 ? <ul className="fpack-list is-compact" style={{ marginTop: 8 }}>{scene.svgAnalysis.findings.map((item, index) => <li key={index}><Icon name="alert" size={11} /><b>{item.title}</b>：{item.detail}{item.suggestion ? '；' + item.suggestion : ''}</li>)}</ul> : <div className="fpack-inline-empty">SVG 预检未发现规则化问题；仍需印前与结构复核。</div>}
        </Section>
      ) : null}
      <div className="fpack-stat-grid">
        <Stat label={pouch ? '袋宽 × 袋高' : '成品尺寸'} value={productDimensions(box)} sub={box.styleName} />
        <Stat label={pouch ? '膜材展开' : '刀模展开'} value={flat.widthMm + ' × ' + flat.heightMm + ' mm'} sub={formatNumber(flat.metrics && flat.metrics.boardAreaMm2 / 100, 1) + ' cm² 材料'} />
        <Stat label="拼版" value={formatNumber(imp.ups, 0) + ' ups'} accent sub={imp.printSheet && imp.printSheet.name} />
        <Stat label="印刷" value={summary.printMethodName || '—'} sub={summary.colorSummary} />
        <Stat label="单件成本" value={formatCny(cost.unitCny)} accent sub={'含税 · ' + formatNumber(summary.quantity, 0) + ' 件'} />
        <Stat label="交期" value={formatNumber(summary.leadTimeDays, 0) + ' 天'} sub={cost.regionName || summary.regionName} />
      </div>
      {box.structure && carton ? (
        <Section title="结构数据模型" sub={box.structure.standard || box.structure.id} side={<Pill tone="is-ok">{box.structure.dimensionBasis === 'inside' ? '内尺寸基准' : '外尺寸基准'}</Pill>}>
          <div className="fpack-stat-grid is-compact">
            <Stat label="结构来源" value={box.structure.source || '结构数据模型库'} sub={'v' + (box.structure.version || '1')} />
            <Stat label="粘口宽" value={formatMm(box.structure.params && box.structure.params.glueWidthMm || 0)} sub={'斜切 ' + formatMm(box.structure.params && box.structure.params.glueCornerCutMm || 0)} />
            {box.structure.params.tuckDepthMm > 0 && <Stat label="插口深" value={formatMm(box.structure.params.tuckDepthMm)} sub={'插舌 ' + formatMm(box.structure.params.lipDepthMm)} />}
            {box.structure.params.dustDepthMm > 0 && <Stat label="防尘翼" value={formatMm(box.structure.params.dustDepthMm)} sub={'内缩 ' + formatMm(box.structure.params.dustInsetMm)} />}
          </div>
          <ul className="fpack-list is-compact" style={{ marginTop: 8 }}>
            {box.structure.params.lipWidthMm > 0 && <li><Icon name="info" size={11} />插舌宽度 {formatMm(box.structure.params.lipWidthMm)}，折入角度 {formatNumber(box.structure.params.lipFoldDeg, 0)}°。实际刀模需按纸板回弹与压痕补偿复核。</li>}
            {(box.structure.notes || []).map((note, index) => <li key={index}><Icon name="info" size={11} />{note}</li>)}
          </ul>
        </Section>
      ) : null}
      <div className="fpack-overview-cols">
        <Section title="产品规格" sub={scene.spec.styleCode} side={<Pill>{familyLabel(scene.spec.family)}</Pill>}>
          <SpecSummary scene={scene} />
        </Section>
        {imp.roll ? <Section title="卷材拼版" side={<Pill>{'利用率 ' + formatPercent(imp.utilizationPct)}</Pill>}>
          <RollSummary roll={imp.roll} />
        </Section> : <Section title="拼版与开纸" side={<span className={'fpack-tag ' + (imp.grainOk ? 'is-ok' : 'is-warn')}>{imp.grainOk ? '纹向满足' : '纹向不满足'}</span>}>
          <KeyValue rows={[
            ['开纸', imp.parent && imp.parent.name],
            ['印刷纸', imp.printSheet && (imp.printSheet.name + ' / ' + formatNumber(imp.printSheet.widthMm, 0) + '×' + formatNumber(imp.printSheet.heightMm, 0) + ' mm')],
            ['排版', imp.layout === 'nest' ? '异形排样 · ' + formatNumber(imp.ups, 0) + ' 件/张' : formatNumber(imp.cols, 0) + ' 列 × ' + formatNumber(imp.rows, 0) + ' 行 · ' + (imp.rotated ? '旋转 90°' : '不旋转')],
            ['利用率', formatPercent(imp.utilizationPct)],
            ['净张数 / 含放数', formatSheets(imp.sheetsRequired) + ' / ' + formatSheets(imp.grossSheets)],
            ['全张需求', formatSheets(imp.cutPlan && imp.cutPlan.parentSheets)],
            ['几何自检', imp.layoutValidation && imp.layoutValidation.ok ? '无重叠 / 无越界' : '发现重叠或越界，需重新排样'],
          ]} />
          <div className="fpack-chips is-wrap" style={{ marginTop: 8 }}>
            <Pill>{imp.grainNote || '纹向已校验'}</Pill>
            <Pill>{imp.marks && imp.marks.note ? '含规矩线/色标' : '标记按工厂标准'}</Pill>
          </div>
        </Section>}
      </div>
      <div className="fpack-overview-cols">
        <Section title="工艺摘要" sub={scene.printing.methodName} side={<Pill>{formatNumber(scene.printing.colors && scene.printing.colors.plateCount, 0)} 块版</Pill>}>
          <KeyValue rows={[
            ['印刷方式', summary.printMethodName],
            ['颜色', scene.spec.colorSummary],
            ['表面整饰', (scene.printing.finishing || []).map((item) => item.name).join('、') || '无'],
            ['工序', (scene.printing.steps || []).length + ' 道'],
            imp.roll ? ['印刷方向', scene.spec.printSurface === 'reverse' ? '里印' : '表印'] : ['过版纸', formatSheets(scene.printing.makeReady?.sheets)],
            ['报价单号', cost.quoteNo],
          ]} />
        </Section>
        <Section title="风险提示" sub={scene.risks.length + ' 项'} side={<Pill tone={stats.riskHigh ? 'is-warn' : 'is-soft'}>{'高风险 ' + stats.riskHigh}</Pill>}>
          {risks.length > 0 ? (
            <ul className="fpack-risk-mini">
              {risks.map((risk, index) => (
                <li key={risk.code + index} className={'is-' + risk.severity}>
                  <span className={'fpack-badge ' + (risk.severity === 'high' ? 'is-high' : risk.severity === 'low' ? 'is-low' : 'is-medium')}>{risk.severity === 'high' ? '高' : risk.severity === 'low' ? '低' : '中'}</span>
                  <div><b>{risk.title}</b><span>{risk.suggestion || risk.detail}</span></div>
                </li>
              ))}
            </ul>
          ) : <div className="fpack-inline-empty">未发现规则化风险；仍需打样与结构工程师复核。</div>}
        </Section>
      </div>
      <Section title="产物" sub={scene.artifacts.length + ' 个文件'} side={<Pill>点击左侧文件在预览打开</Pill>}>
        <ArtifactsPanel scene={scene} />
      </Section>
      <Section title="估算假设">
        <ul className="fpack-list is-compact">{(scene.assumptions || []).slice(0, 5).map((text, index) => <li key={index}><Icon name="info" size={11} />{text}</li>)}</ul>
      </Section>
    </div>
  )
}

function BomTab({ scene }) {
  const ids = new Set((scene.bom || []).map((row) => row.category))
  const total = (scene.bom || []).reduce((sum, row) => sum + (Number(row.amountCny) || 0), 0)
  return (
    <div className="fpack-stack">
      <div className="fpack-toolbar-line">
        <div className="fpack-chips is-wrap">{Array.from(ids).map((id) => <Pill key={id}>{BOM_CATEGORY_LABELS[id] || id}</Pill>)}</div>
        <div className="fpack-toolbar-total">BOM 物料/工装小计 <b>{formatCny(total)}</b></div>
      </div>
      <BomTable scene={scene} />
      <div className="fpack-note"><Icon name="info" size={13} /><span>BOM 金额为物料/工装清单口径，与报价分组存在口径差异（整饰运行费同时出现在 BOM 与报价整饰行）。</span></div>
    </div>
  )
}

function BomTabSection({ scene }) {
  return <BomTab scene={scene} />
}

export function PackPreview({ document: previewDocument }) {
  const content = previewDocument && typeof previewDocument.content === 'string' ? previewDocument.content : ''
  const result = useMemo(() => {
    try {
      return { scene: decodeScene(content), error: null }
    } catch (error) {
      return { scene: null, error }
    }
  }, [content])
  const [selectedTab, setTab] = useState('overview')
  if (result.error) return <PackError error={result.error} />
  const scene = result.scene
  const summary = scene.summary
  const stats = scene.stats || {}
  const tabs = TABS.filter((item) => item.id !== '3d' || stats.hasFold || stats.hasMesh)
  const tab = tabs.some((item) => item.id === selectedTab) ? selectedTab : 'overview'
  const titles = {
    '3d': scene.spec.family === 'flexible' ? '3D 成型' : '3D 折叠',
    imposition: scene.imposition.roll ? '卷材拼版' : '拼版开纸',
    risks: scene.preflight ? '预检与风险' : '风险',
  }
  const riskBadge = scene.preflight?.blocked ? 'is-danger' : scene.preflight || stats.riskHigh || stats.riskMedium ? 'is-warn' : 'is-ok'
  const tabCounts = {
    bom: (scene.bom || []).length,
    risks: (scene.risks || []).length,
    printing: (scene.printing.steps || []).length,
  }
  return (
    <div className="fpack-root">
      <header className="fpack-head">
        <div className="fpack-emblem"><Icon name="package" size={17} /></div>
        <div className="fpack-head-main">
          <div className="fpack-title-row">
            <h2 className="fpack-name">{scene.name || summary.styleName + ' 包装方案'}</h2>
            <span className="fpack-code">{summary.styleCode || scene.box.styleCode || 'PACK'}</span>
            <span className="fpack-head-brand">包装印刷工程</span>
          </div>
          <div className="fpack-meta">
            <span className="fpack-meta-item"><Icon name="ruler" size={11} />{productDimensions(scene.box)}</span>
            <span className="fpack-meta-sep" />
            <span className="fpack-meta-item"><Icon name="layers" size={11} />{scene.spec.boardName}</span>
            <span className="fpack-meta-sep" />
            <span className="fpack-meta-item"><Icon name="list" size={11} />{formatNumber(summary.quantity, 0)} 件</span>
            <span className="fpack-meta-sep" />
            <span className="fpack-meta-item"><Icon name="palette" size={11} />{summary.printMethodName} · {summary.colorSummary}</span>
            <span className="fpack-meta-sep" />
            <span className="fpack-meta-item"><Icon name="clock" size={11} />{formatDate(scene.generatedAt)}</span>
          </div>
        </div>
        <div className="fpack-head-side">
          <span className={'fpack-status ' + riskBadge}>{scene.preflight?.label || (stats.riskHigh > 0 ? '需复核' : '已生成')}</span>
          <span className="fpack-head-price">{formatCny(scene.cost.totalCny)}<small> / {formatNumber(summary.quantity, 0)} 件</small></span>
        </div>
      </header>
      <nav className="fpack-tabs" aria-label="方案页签">
        <div className="fpack-tabgroup">
          {tabs.map((item) => {
            const count = tabCounts[item.id]
            return (
              <button key={item.id} type="button" className={'fpack-tab' + (tab === item.id ? ' is-active' : '') + (item.id === 'risks' && stats.riskHigh > 0 ? ' is-alert' : '')} onClick={() => setTab(item.id)} aria-current={tab === item.id ? 'page' : undefined}>
                <Icon name={item.icon} size={12} />{titles[item.id] || item.label}
                {typeof count === 'number' && count > 0 ? <span className="fpack-tab-count">{count}</span> : null}
              </button>
            )
          })}
        </div>
        <span className="fpack-tabs-note"><Icon name="info" size={11} />规则估算 · 需打样复核</span>
      </nav>
      <main className="fpack-body">
        {tab === 'overview' ? <div className="fpack-panel scroll-thin"><Overview scene={scene} /></div> : null}
        {tab === '3d' ? <div className="fpack-panel is-flush"><Viewer3D scene={scene} /></div> : null}
        {tab === '2d' ? <div className="fpack-panel is-flush"><Drawing2D flat={scene.box.flat} spec={scene.spec} /></div> : null}
        {tab === 'imposition' ? <div className="fpack-panel is-flush"><ImpositionView scene={scene} /></div> : null}
        {tab === 'printing' ? <div className="fpack-panel scroll-thin"><PrintingPanel scene={scene} /></div> : null}
        {tab === 'bom' ? <div className="fpack-panel scroll-thin"><BomTabSection scene={scene} /></div> : null}
        {tab === 'quote' ? <div className="fpack-panel scroll-thin"><QuotePanel scene={scene} /></div> : null}
        {tab === 'risks' ? <div className="fpack-panel scroll-thin"><RiskPanel scene={scene} /></div> : null}
        {!TABS.some((item) => item.id === tab) ? <div className="fpack-panel"><EmptyTab title="未知页签" desc="请刷新或重新打开方案。" /></div> : null}
      </main>
    </div>
  )
}

export default PackPreview
