/**
 * .logo 右侧预览工作台：概览 / 概念 / 品牌系统 / 交付文件 / 检查记录。
 *
 * 只读 document.content 的 JSON，并用 <img> 数据 URI 展示内联 SVG；不执行方案内脚本。
 * 新方案缺少某阶段数据时给出可行动的下一步说明，不用假数据占位。
 */
import React, { useEffect, useMemo, useState } from 'react'
import { Icon } from './icons.jsx'
import { markTypeLabel } from './labels.js'
import { conceptArtworkOf, formatSceneDate, parseLogoScene, svgDataUri } from './scene.js'

const TABS = [
  { id: 'overview', label: '概览', icon: 'book' },
  { id: 'concepts', label: '概念', icon: 'pen' },
  { id: 'system', label: '品牌系统', icon: 'palette' },
  { id: 'deliverables', label: '交付文件', icon: 'folder' },
  { id: 'checks', label: '检查记录', icon: 'shield' },
]

function Artwork({ svg, alt, className = '', style }) {
  const uri = svgDataUri(svg)
  if (!uri) return null
  return <img className={className} style={style} src={uri} alt={alt || ''} loading="lazy" />
}

function EmptyNote({ children, tone = '' }) {
  return <div className={'flogo-note' + (tone ? ' is-' + tone : '')}><Icon name="info" size={13} /><span>{children}</span></div>
}

function ConceptCard({ concept, featured }) {
  const symbol = conceptArtworkOf(concept, 'symbol')
  const lockup = conceptArtworkOf(concept, 'lockup')
  const main = symbol || lockup || conceptArtworkOf(concept, 'avatar')
  const sizes = symbol || ''
  const tags = []
  if (concept.recommended) tags.push('推荐')
  if (concept.selected) tags.push('已选定')
  return (
    <article className={'flogo-pv-concept' + (featured ? ' is-featured' : '')}>
      <div className="flogo-pv-concept-head">
        <span className="flogo-pv-letter">{concept.letter}</span>
        <h3 className="flogo-pv-concept-name">{concept.name}</h3>
        {concept.markType ? <span className="flogo-pv-concept-type">{markTypeLabel(concept.markType)}</span> : null}
        {tags.map((tag) => <span key={tag} className={'flogo-pill ' + (tag === '推荐' ? 'is-accent' : 'is-ok')}>{tag}</span>)}
        {concept.audit && typeof concept.audit.score === 'number' ? <span className="flogo-pill">审查 {concept.audit.score}/100</span> : null}
      </div>
      {main ? (
        <div className={'flogo-pv-stage' + (symbol ? '' : ' is-lockup')}><Artwork svg={main} alt={concept.name + ' 标识'} /></div>
      ) : <div className="flogo-pv-empty">该概念未内联图形；请重新保存方案并包含至少一个 SVG。</div>}
      {symbol && lockup ? (
        <div className="flogo-pv-stage is-lockup"><Artwork svg={lockup} alt={concept.name + ' 组合图'} /></div>
      ) : null}
      {concept.idea ? <p className="flogo-pv-idea">{concept.idea}</p> : null}
      {concept.rationale.length ? <ul className="flogo-pv-rationale">{concept.rationale.map((line, index) => <li key={index}>{line}</li>)}</ul> : null}
      {sizes ? (
        <div className="flogo-pv-sizes" aria-label="真实尺寸 64 / 32 / 16 像素">
          {[64, 32, 16].map((size) => (
            <span className="flogo-pv-size" key={size}>
              <Artwork svg={sizes} alt={concept.name + ' ' + size + ' 像素标识'} className="flogo-pv-size-img" style={{ width: size, height: size }} />
              <span>{size}px</span>
            </span>
          ))}
        </div>
      ) : null}
      {concept.audit && Array.isArray(concept.audit.findings) && concept.audit.findings.length ? (
        <ul className="flogo-pv-findings">
          {concept.audit.findings.slice(0, 4).map((finding, index) => (
            <li key={index}><span className={'flogo-pill ' + (finding.level === 'FAIL' ? 'is-danger' : finding.level === 'WARN' ? 'is-warn' : '')}>{finding.level || '提示'}</span><span>{finding.message || finding.code}</span></li>
          ))}
          {concept.audit.findings.length > 4 ? <li>另有 {concept.audit.findings.length - 4} 项建议，详见方案说明与审查记录。</li> : null}
        </ul>
      ) : null}
    </article>
  )
}

function OverviewPanel({ scene, featured }) {
  const brief = scene.brief
  const rows = []
  if (brief.industry) rows.push(['行业 / 业务', brief.industry])
  if (brief.audience) rows.push(['目标受众', brief.audience])
  if (brief.adjectives.length) rows.push(['品牌形容词', brief.adjectives.join('、')])
  if (brief.constraints.length) rows.push(['约束与偏好', brief.constraints.join('；')])
  if (brief.summary) rows.push(['简报摘要', brief.summary])
  return (
    <>
      {scene.stage === 'concepts' ? (
        <div className="flogo-pv-callout">
          <Icon name="pen" size={15} />
          <span><b>这是概念检查点。</b> 请先确认方向，再制作完整套件（色彩、字体、组合、变体、行业提案与使用规范）；确认前不要直接对外使用或制作完整物料。</span>
        </div>
      ) : (
        <div className="flogo-pv-callout is-warn">
          <Icon name="shield" size={15} />
          <span><b>完整品牌套件。</b> 请核对交付文件、使用规范与检查记录；商用前仍需完成商标检索、字体授权确认与真实物料打样。</span>
        </div>
      )}
      {featured ? (
        <div className="flogo-pv-concept">
          <div className="flogo-pv-concept-head">
            <span className="flogo-pv-letter">{featured.letter}</span>
            <h3 className="flogo-pv-concept-name">{featured.name}</h3>
            {featured.recommended ? <span className="flogo-pill is-accent">推荐方向</span> : null}
            {featured.selected ? <span className="flogo-pill is-ok">已选定</span> : null}
          </div>
          {conceptArtworkOf(featured, 'symbol') || conceptArtworkOf(featured, 'lockup') ? (
            <div className="flogo-pv-stage is-lockup"><Artwork svg={conceptArtworkOf(featured, 'lockup') || conceptArtworkOf(featured, 'symbol')} alt={featured.name + ' 标识'} /></div>
          ) : null}
          {featured.idea ? <p className="flogo-pv-idea">{featured.idea}</p> : null}
        </div>
      ) : null}
      {scene.recommendation ? (
        <section className="flogo-pv-block">
          <h3 className="flogo-pv-block-title"><Icon name="sparkles" size={14} />推荐与下一步</h3>
          <p className="flogo-pv-text">{scene.recommendation}</p>
        </section>
      ) : null}
      <section className="flogo-pv-block">
        <h3 className="flogo-pv-block-title"><Icon name="book" size={14} />项目简报</h3>
        {rows.length ? (
          <div className="flogo-pv-kv">
            {rows.map(([label, value]) => <div key={label}><span>{label}</span><b>{value}</b></div>)}
          </div>
        ) : <EmptyNote>本方案尚未记录简报信息；请在保存方案时补充品牌、行业、受众与关键词。</EmptyNote>}
        {brief.assumptions.length ? (
          <div className="flogo-pv-chips">{brief.assumptions.map((item, index) => <span key={index} className="flogo-pill">假设：{item}</span>)}</div>
        ) : null}
      </section>
      {scene.concepts.length > 1 && scene.stage === 'concepts' ? (
        <EmptyNote>共 {scene.concepts.length} 个概念方向。切换到「概念」页逐一看大图、组合与 64 / 32 / 16px 真实尺寸。</EmptyNote>
      ) : null}
    </>
  )
}

function ConceptsPanel({ scene }) {
  if (!scene.concepts.length) return <div className="flogo-pv-empty">方案里还没有概念。请先用 logo_concept_sheet 生成概念总览，再调用 logo_project_save 保存概念方案。</div>
  return (
    <>
      {scene.concepts.map((concept) => (
        <ConceptCard key={concept.id} concept={concept} featured={concept.id === scene.selectedConceptId || concept.recommended || concept.selected} />
      ))}
    </>
  )
}

function SystemPanel({ scene, featured }) {
  const typography = scene.typography
  const hasTypography = typography.families.length > 0 || Boolean(typography.notes) || Boolean(typography.customLettering)
  const hasPalette = scene.palette.length > 0
  const previews = scene.artifacts.filter((artifact) => artifact.previewSvg)
  const primary = featured ? (featured.svgs.lockup || featured.svgs.symbol || '') : ''
  const stacked = featured ? featured.svgs.stacked : ''
  const avatar = featured ? featured.svgs.avatar : ''
  const hasArtwork = Boolean(primary || stacked || avatar)
  return (
    <>
      {featured && hasArtwork ? (
        <section className="flogo-pv-block">
          <h3 className="flogo-pv-block-title"><Icon name="layers" size={14} />组合与头像</h3>
          <p className="flogo-pv-block-sub">当前方向：{featured.name}。组合之间的相对尺寸与间距应在定稿后锁定。</p>
          <div className="flogo-pv-concept">
            {primary ? <div className="flogo-pv-stage is-lockup"><Artwork svg={primary} alt={featured.svgs.lockup ? '横版组合' : '主标识'} /></div> : null}
            {stacked ? <div className="flogo-pv-stage is-lockup"><Artwork svg={stacked} alt="竖版组合" /></div> : null}
            {avatar ? <div className="flogo-pv-stage is-lockup"><Artwork svg={avatar} alt="头像版本" /></div> : null}
          </div>
        </section>
      ) : null}
      <section className="flogo-pv-block">
        <h3 className="flogo-pv-block-title"><Icon name="palette" size={14} />色彩规范</h3>
        {hasPalette ? (
          <div className="flogo-pv-palette">
            {scene.palette.map((color, index) => (
              <div className="flogo-pv-swatch" key={index}>
                <div className="flogo-pv-swatch-color" style={{ background: color.hex || 'transparent' }} />
                <div className="flogo-pv-swatch-name">{color.name || '未命名'}</div>
                <div className="flogo-pv-swatch-meta">{color.hex || '—'}{color.role ? ' · ' + color.role : ''}</div>
                {color.usage ? <div className="flogo-pv-swatch-meta">用途：{color.usage}</div> : null}
              </div>
            ))}
          </div>
        ) : (
          <EmptyNote>{scene.stage === 'kit' ? '本套件尚未记录色彩规范，请在交付前补充主色、单色与反白版本。' : '概念阶段以黑白呈现；完整套件的色彩规范待方向确认后确定。'}</EmptyNote>
        )}
      </section>
      <section className="flogo-pv-block">
        <h3 className="flogo-pv-block-title"><Icon name="book" size={14} />字体与定制字形</h3>
        {hasTypography ? (
          <>
            {typography.families.length ? (
              <ul className="flogo-pv-font-list">
                {typography.families.map((family, index) => (
                  <li className="flogo-pv-font" key={index}>
                    <b>{family.name}</b>
                    {family.usage ? <span>用途：{family.usage}</span> : null}
                    {family.license ? <span>授权：{family.license}</span> : null}
                  </li>
                ))}
              </ul>
            ) : null}
            {typography.customLettering ? <p className="flogo-pv-text"><b>定制字形：</b>{typography.customLettering}</p> : null}
            {typography.notes ? <p className="flogo-pv-text">{typography.notes}</p> : null}
          </>
        ) : <EmptyNote>{scene.stage === 'kit' ? '尚未记录字体规范；请补充字体家族、用途与授权说明。' : '字体与组合规范待完整套件阶段补充。'}</EmptyNote>}
      </section>
      {previews.length ? (
        <EmptyNote>方案已内联 {previews.length} 个 SVG 变体预览，切换到「交付文件」可查看反白、单色、头像与图标版本。</EmptyNote>
      ) : null}
    </>
  )
}

function DeliverablesPanel({ scene }) {
  const artifacts = scene.artifacts
  const docs = []
  if (scene.files.report) docs.push({ name: scene.files.report, label: '方案说明书', sizeLabel: '' })
  if (scene.files.guidelines) docs.push({ name: scene.files.guidelines, label: '品牌使用规范', sizeLabel: '' })
  if (!artifacts.length && !docs.length) {
    return <div className="flogo-pv-empty">方案里还没有登记交付文件。请先导出主 SVG、变体与提案，再调用 logo_project_save 并把文件路径加入 artifacts。</div>
  }
  return (
    <>
      {artifacts.some((item) => item.previewSvg) ? (
        <section className="flogo-pv-block">
          <h3 className="flogo-pv-block-title"><Icon name="layers" size={14} />SVG 变体预览</h3>
          <p className="flogo-pv-block-sub">反白版本以深底展示；完整交付文件仍需在文件夹中核对。</p>
          <div className="flogo-pv-artifacts">
            {artifacts.filter((item) => item.previewSvg).map((artifact, index) => {
              const dark = /(反白|white|深底|dark)/i.test((artifact.name || '') + ' ' + (artifact.label || ''))
              return (
                <div className="flogo-pv-artifact" key={index}>
                  <div className={'flogo-pv-artifact-tile' + (dark ? ' is-dark' : '')}><Artwork svg={artifact.previewSvg} alt={artifact.label || artifact.name} /></div>
                  <div className="flogo-pv-artifact-name">{artifact.label || artifact.name}</div>
                  <div className="flogo-pv-artifact-meta">{artifact.name}{artifact.sizeLabel ? ' · ' + artifact.sizeLabel : ''}</div>
                </div>
              )
            })}
          </div>
        </section>
      ) : null}
      <section className="flogo-pv-block">
        <h3 className="flogo-pv-block-title"><Icon name="folder" size={14} />全部交付文件</h3>
        <div className="flogo-pv-file-list">
          {artifacts.map((artifact, index) => (
            <div className="flogo-pv-file" key={index}>
              <Icon name={/png|jpe?g|webp|gif/i.test(artifact.format || artifact.name) ? 'eye' : /svg/i.test(artifact.format || artifact.name) ? 'pen' : 'file'} size={13} />
              <span className="flogo-pv-file-name"><b>{artifact.name}</b>{artifact.label && artifact.label !== artifact.name ? ' · ' + artifact.label : ''}{artifact.path && artifact.path !== artifact.name ? ' · ' + artifact.path : ''}</span>
              {artifact.sizeLabel ? <span className="flogo-pv-file-size">{artifact.sizeLabel}</span> : null}
            </div>
          ))}
          {docs.map((doc) => (
            <div className="flogo-pv-file" key={doc.name}>
              <Icon name="file" size={13} />
              <span className="flogo-pv-file-name"><b>{doc.name}</b> · {doc.label}</span>
            </div>
          ))}
        </div>
      </section>
    </>
  )
}

function ChecksPanel({ scene }) {
  const tests = scene.tests
  const hasTests = tests.audits.length || tests.visualReviews.length || tests.conceptSheet || tests.previewSheet || tests.board || tests.slides.length || tests.notes.length
  return (
    <>
      {hasTests ? (
        <>
          {tests.audits.length ? (
            <section className="flogo-pv-block">
              <h3 className="flogo-pv-block-title"><Icon name="shield" size={14} />规则化审查</h3>
              {tests.audits.map((audit, index) => (
                <div className="flogo-pv-audit" key={index}>
                  <div className="flogo-pv-audit-head">
                    <b>{audit.file || '概念文件'}</b>
                    {typeof audit.score === 'number' ? <span className="flogo-pill is-accent">{audit.score}/100</span> : null}
                  </div>
                  {audit.summary ? <div>{audit.summary}</div> : null}
                  {audit.findings.length ? (
                    <ul className="flogo-pv-findings">
                      {audit.findings.map((finding, findingIndex) => (
                        <li key={findingIndex}><span className={'flogo-pill ' + (finding.level === 'FAIL' ? 'is-danger' : finding.level === 'WARN' ? 'is-warn' : '')}>{finding.level || '提示'}</span><span>{finding.message || finding.code}</span></li>
                      ))}
                    </ul>
                  ) : <div className="flogo-pv-block-sub">未记录具体发现。</div>}
                </div>
              ))}
            </section>
          ) : null}
          {tests.visualReviews.length ? (
            <section className="flogo-pv-block">
              <h3 className="flogo-pv-block-title"><Icon name="eye" size={14} />视觉复核</h3>
              <p className="flogo-pv-block-sub">来自宿主视觉模型对渲染图的评审意见，不等同于人工设计评审。</p>
              {tests.visualReviews.map((review, index) => (
                <div className="flogo-pv-review" key={index}>
                  {review.files.length ? <div><b>审阅文件：</b>{review.files.join('、')}</div> : null}
                  {review.review}
                </div>
              ))}
            </section>
          ) : null}
          {tests.conceptSheet || tests.previewSheet || tests.board || tests.slides.length || tests.notes.length ? (
            <section className="flogo-pv-block">
              <h3 className="flogo-pv-block-title"><Icon name="folder" size={14} />测试与提案文件</h3>
              <div className="flogo-pv-file-list">
                {tests.conceptSheet ? <div className="flogo-pv-file"><Icon name="eye" size={13} /><span className="flogo-pv-file-name">概念提案总览 · {tests.conceptSheet}</span></div> : null}
                {tests.previewSheet ? <div className="flogo-pv-file"><Icon name="eye" size={13} /><span className="flogo-pv-file-name">测试页 · {tests.previewSheet}</span></div> : null}
                {tests.board ? <div className="flogo-pv-file"><Icon name="eye" size={13} /><span className="flogo-pv-file-name">客户提案 · {tests.board}</span></div> : null}
                {tests.slides.length ? <div className="flogo-pv-file"><Icon name="eye" size={13} /><span className="flogo-pv-file-name">提案幻灯片 · {tests.slides.length} 页</span></div> : null}
                {tests.notes.map((note, index) => <div className="flogo-pv-file" key={index}><Icon name="info" size={13} /><span className="flogo-pv-file-name">{note}</span></div>)}
              </div>
            </section>
          ) : null}
        </>
      ) : <EmptyNote>方案尚未记录检查结果。交付前应运行规则化审查、渲染测试页与视觉复核，并如实记录；未运行的检查不能写成已通过。</EmptyNote>}
      {scene.assumptions.length ? (
        <section className="flogo-pv-block">
          <h3 className="flogo-pv-block-title"><Icon name="info" size={14} />假设</h3>
          <ul className="flogo-pv-rationale">{scene.assumptions.map((item, index) => <li key={index}>{item}</li>)}</ul>
        </section>
      ) : null}
      {scene.openQuestions.length ? (
        <section className="flogo-pv-block">
          <h3 className="flogo-pv-block-title"><Icon name="info" size={14} />待确认</h3>
          <ul className="flogo-pv-rationale">{scene.openQuestions.map((item, index) => <li key={index}>{item}</li>)}</ul>
        </section>
      ) : null}
      {scene.limitations.length || scene.notices.length ? (
        <section className="flogo-pv-block">
          <h3 className="flogo-pv-block-title"><Icon name="shield" size={14} />限制与声明</h3>
          <ul className="flogo-pv-rationale">
            {scene.limitations.map((item, index) => <li key={'limit-' + index}>{item}</li>)}
            {scene.notices.map((item, index) => <li key={'notice-' + index}>{item}</li>)}
          </ul>
        </section>
      ) : null}
    </>
  )
}

export function LogoPreview({ document }) {
  const parsed = useMemo(() => {
    try {
      return { scene: parseLogoScene(document && document.content), error: '' }
    } catch (error) {
      return { scene: null, error: error && error.message ? error.message : String(error) }
    }
  }, [document && document.content])
  const [tab, setTab] = useState('overview')

  useEffect(() => {
    setTab('overview')
  }, [document && document.path])

  if (parsed.error || !parsed.scene) {
    return (
      <div className="flogo-scope flogo-pv-error-root">
        <div className="flogo-pv-error-card">
          <div className="flogo-error-head"><Icon name="alert" size={16} />Logo 方案无法读取</div>
          <p>{parsed.error || '方案内容为空或格式不完整。'}</p>
          <p>请确认文件来自本插件的 logo_project_save，且未被手动截断；重新生成方案后再打开本文件。预览只读取方案 JSON 与内联 SVG，不执行其中的代码。</p>
          <div className="flogo-pv-chips"><span className="flogo-pill">期望格式：planb-logo/v1</span><span className="flogo-pill">只读预览</span></div>
        </div>
      </div>
    )
  }

  const scene = parsed.scene
  const featured = scene.concepts.find((item) => item.id === scene.selectedConceptId) || scene.concepts.find((item) => item.selected) || scene.concepts.find((item) => item.recommended) || scene.concepts[0] || null
  return (
    <div className="flogo-scope flogo-pv-root">
      <header className="flogo-pv-head">
        <div className="flogo-pv-mark"><Icon name="mark" size={18} strokeWidth={1.8} /></div>
        <div className="flogo-pv-head-main">
          <div className="flogo-pv-title-row">
            <h2 className="flogo-pv-title">{scene.title || scene.name}</h2>
            <span className={'flogo-pill ' + (scene.stage === 'kit' ? 'is-ok' : 'is-accent')}>{scene.stageLabel}</span>
          </div>
          <div className="flogo-pv-meta">
            <span>{scene.concepts.length} 个概念</span>
            {scene.palette.length ? <span>· {scene.palette.length} 个颜色</span> : null}
            {scene.artifacts.length ? <span>· {scene.artifacts.length} 个交付文件</span> : null}
            {scene.generatedAt ? <span>· {formatSceneDate(scene.generatedAt)}</span> : null}
            {scene.recommendation && scene.stage === 'concepts' ? <span>· 等待确认方向</span> : null}
          </div>
        </div>
      </header>
      <div className="flogo-pv-tabs" role="tablist" aria-label="Logo 方案视图">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            id={'flogo-pv-tab-' + item.id}
            aria-selected={tab === item.id}
            aria-controls={'flogo-pv-panel-' + item.id}
            className={'flogo-pv-tab' + (tab === item.id ? ' is-active' : '')}
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>
      <div className="flogo-pv-body" role="tabpanel" id={'flogo-pv-panel-' + tab} aria-labelledby={'flogo-pv-tab-' + tab}>
        {tab === 'overview' ? <OverviewPanel scene={scene} featured={featured} /> : null}
        {tab === 'concepts' ? <ConceptsPanel scene={scene} /> : null}
        {tab === 'system' ? <SystemPanel scene={scene} featured={featured} /> : null}
        {tab === 'deliverables' ? <DeliverablesPanel scene={scene} /> : null}
        {tab === 'checks' ? <ChecksPanel scene={scene} /> : null}
      </div>
    </div>
  )
}

export default LogoPreview
