/**
 * Logo 设计工作台页面：设计简报、运行环境、最近方案、参考库与流程说明。
 *
 * 页面不自行实现聊天或模型调用；提交简报时打开宿主侧 AI 助手并把任务指令预填进输入框。
 * 数据通过 /logo/api/* 回环接口读取；加载、空数据、失败重试与成功状态都有真实呈现。
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Icon } from './icons.jsx'
import {
  DESIGN_MODES, colorLabel, industryLabel, markTypeLabel,
} from './labels.js'
import { buildDesignPrompt, buildSlashPrompt } from './prompt.js'
import * as api from './api.js'
import { formatTimestamp, svgDataUri } from './scene.js'

const PLUGIN_VERSION = '0.1.0'
const ADJECTIVE_SUGGESTIONS = ['温暖', '专业', '克制', '自然', '科技', '亲和', '可靠', '前卫']
const PAGE_SIZE = 24

const STEPS = [
  { title: '发现与简报', desc: '一次问清品牌名称、业务、受众、3–5 个形容词与约束；信息少时可列出假设走快速通道。' },
  { title: '品类研究与避免同质化', desc: '用参考库看品类惯例与常见套路，研究 3–5 个优秀样例的构造，只学习、不复制。' },
  { title: '概念发散', desc: '先写 8–12 条一句话概念，覆盖至少两种标识类型，再挑出三个最不同、最值得做的方向。' },
  { title: '黑白构建与打磨', desc: '以几何构造路径与真镂空，不用活文字、位图、滤镜；至少两轮审查与迭代，修正小尺寸、光学与交叉处问题。' },
  { title: '测试与检查', desc: '运行规则化审查、渲染与测试页；需要看图时调用视觉复核，并如实记录结果与未做事项。' },
  { title: '概念检查点', desc: '生成概念提案图和 .logo 方案，给出推荐与风险，停下来等你选择方向；确认前不制作完整套件。' },
  { title: '完整套件与交付', desc: '方向确认后完成色彩、字体、组合、反白与单色、站点图标、行业提案与使用规范，一次交付并列出全部文件。' },
]

const TOOL_HELP = [
  ['logo_guide', '加载技能正文、参考章节与模板'],
  ['logo_library', '检索 1,432 个参考标识、品类统计与 SVG 源码'],
  ['logo_status', '检查 Python、渲染后端、参考库与视觉模型'],
  ['logo_audit', '审查活文字、颜色、细节、角度、留白与对比度'],
  ['logo_render', '把 SVG / HTML 渲染为 PNG'],
  ['logo_preview_sheet', '生成尺寸阶梯、单色、场景与货架对比测试页'],
  ['logo_concept_sheet', '生成一页概念提案（含真实 64/32/16px）'],
  ['logo_presentation_board', '生成含行业 mockup 的客户提案与幻灯片'],
  ['logo_export_variants', '导出反白、单色、方形头像、站点与应用图标'],
  ['logo_visual_review', '调用视觉模型复核渲染图并给出修改建议'],
  ['logo_project_save', '保存 .logo 方案、设计说明与品牌使用规范'],
]

function Spinner({ large = false }) {
  return <span className={'flogo-spinner' + (large ? ' is-lg' : '')} aria-hidden="true" />
}

function ErrorBlock({ title, message, onRetry }) {
  return (
    <div className="flogo-error" role="alert">
      <div className="flogo-error-head"><Icon name="alert" size={15} />{title}</div>
      <div>{message}</div>
      {onRetry ? (
        <div className="flogo-error-actions">
          <button type="button" className="flogo-btn is-sm" onClick={onRetry}><Icon name="refresh" size={13} />重试</button>
        </div>
      ) : null}
    </div>
  )
}

function EmptyBlock({ icon = 'sparkles', title, desc, action }) {
  return (
    <div className="flogo-empty">
      <div className="flogo-empty-icon"><Icon name={icon} size={18} /></div>
      <p className="flogo-empty-title">{title}</p>
      <p className="flogo-empty-desc">{desc}</p>
      {action || null}
    </div>
  )
}

function SkeletonProject() {
  return (
    <div className="flogo-project" aria-hidden="true">
      <span className="flogo-skeleton" style={{ width: 44, height: 44, borderRadius: 8 }} />
      <div className="flogo-project-main">
        <span className="flogo-skeleton is-title" style={{ width: '46%' }} />
        <span className="flogo-skeleton is-short" style={{ width: '72%' }} />
      </div>
    </div>
  )
}

function EnvBadge({ tone = '', children }) {
  return <span className={'flogo-pill' + (tone ? ' is-' + tone : '')}>{children}</span>
}

function EnvCard({ hostState, onRetry, onRefresh, refreshing }) {
  if (hostState.status === 'loading') {
    return (
      <section className="flogo-card" aria-label="运行环境">
        <div className="flogo-card-head">
          <h2 className="flogo-card-title"><Icon name="shield" size={15} />运行环境</h2>
          <Spinner />
        </div>
        <div className="flogo-env-list" aria-hidden="true">
          <span className="flogo-skeleton is-line" />
          <span className="flogo-skeleton is-short" />
          <span className="flogo-skeleton is-line" />
          <span className="flogo-skeleton is-short" />
        </div>
        <p className="flogo-card-sub" role="status">正在连接 Logo 设计宿主接口…</p>
      </section>
    )
  }
  if (hostState.status === 'error') {
    return (
      <section className="flogo-card" aria-label="运行环境">
        <div className="flogo-card-head">
          <h2 className="flogo-card-title"><Icon name="shield" size={15} />运行环境</h2>
        </div>
        <ErrorBlock title="宿主接口尚未就绪" message={hostState.error || '无法读取运行环境。'} onRetry={onRetry} />
        <p className="flogo-card-sub">页面通过宿主的回环接口读取参考库与工作区；若刚安装或重新启用插件，请稍等片刻后重试。</p>
      </section>
    )
  }
  const status = hostState.statusInfo || {}
  const python = status.python || {}
  const vision = status.vision || {}
  const backends = Array.isArray(status.backends) ? status.backends : []
  const libraryCount = status.library && typeof status.library.count === 'number' ? status.library.count : 0
  return (
    <section className="flogo-card" aria-label="运行环境">
      <div className="flogo-card-head">
        <h2 className="flogo-card-title"><Icon name="shield" size={15} />运行环境</h2>
        <button type="button" className="flogo-btn is-ghost is-xs" onClick={onRefresh} disabled={refreshing} aria-label="重新检查运行环境">
          {refreshing ? <Spinner /> : <Icon name="refresh" size={13} />}重新检查
        </button>
      </div>
      <ul className="flogo-env-list">
        <li className="flogo-env-row">
          <span className="flogo-env-key">Python</span>
          <span className="flogo-env-val" style={python.available ? undefined : { color: 'var(--flogo-warn)' }}>
            {python.available ? <EnvBadge tone="ok"><Icon name="check" size={11} />{python.version ? 'Python ' + python.version : '已就绪'}</EnvBadge> : <EnvBadge tone="warn"><Icon name="alert" size={11} />未找到 Python 3.8+</EnvBadge>}
            {python.available && python.path ? <span className="flogo-mono" style={{ fontSize: 12 }}>{python.path.split(/[\\/]/).slice(-2).join('/')}</span> : null}
          </span>
        </li>
        <li className="flogo-env-row">
          <span className="flogo-env-key">PNG 渲染后端</span>
          <span className="flogo-env-val">
            {backends.length ? (
              <span className="flogo-backend-chips">{backends.map((item) => <EnvBadge key={item} tone="accent">{item}</EnvBadge>)}</span>
            ) : (
              <EnvBadge tone="warn"><Icon name="alert" size={11} />未探测到</EnvBadge>
            )}
          </span>
        </li>
        <li className="flogo-env-row">
          <span className="flogo-env-key">视觉评审</span>
          <span className="flogo-env-val" style={vision.available ? undefined : { color: 'var(--flogo-warn)' }}>
            {vision.available ? <EnvBadge tone="ok"><Icon name="check" size={11} />可用</EnvBadge> : <EnvBadge tone="warn"><Icon name="alert" size={11} />未配置视觉模型</EnvBadge>}
            {vision.available && Array.isArray(vision.models) && vision.models.length ? <span>{vision.models.map((item) => item.name || item.key).filter(Boolean).slice(0, 2).join('、')}</span> : null}
          </span>
        </li>
        <li className="flogo-env-row">
          <span className="flogo-env-key">参考库</span>
          <span className="flogo-env-val"><EnvBadge tone="ok">{libraryCount} 个真实标识</EnvBadge></span>
        </li>
      </ul>
      {!python.available ? (
        <div className="flogo-note is-warn"><Icon name="alert" size={13} /><span>缺少 Python 时，审查、渲染、参考库检索与导出脚本不可用；请在「设置 → 插件 → Logo 设计」填写本机 Python 路径后重新检查。</span></div>
      ) : null}
      {python.available && !vision.available ? (
        <div className="flogo-note"><Icon name="info" size={13} /><span>当前没有可用的视觉模型：仍可完成概念与规则化审查，但模型无法看图复核；交付说明中会如实标注未做视觉复核。</span></div>
      ) : null}
      <p className="flogo-card-sub">当前工作区：<span className="flogo-mono">{status.workspace || '未识别'}</span></p>
    </section>
  )
}

function ProjectsCard({ hostState, onRetry, onOpen }) {
  const projects = hostState.projects || []
  return (
    <section className="flogo-card" aria-label="最近方案">
      <div className="flogo-card-head">
        <h2 className="flogo-card-title"><Icon name="folder" size={15} />最近方案</h2>
        {hostState.status === 'ready' && projects.length ? <span className="flogo-card-sub">{projects.length} 个</span> : null}
      </div>
      {hostState.status === 'loading' ? (
        <div className="flogo-projects" aria-hidden="true"><SkeletonProject /><SkeletonProject /></div>
      ) : hostState.status === 'error' ? (
        <ErrorBlock title="读取方案失败" message={hostState.error || '无法读取工作区内的 .logo 方案。'} onRetry={onRetry} />
      ) : projects.length === 0 ? (
        <EmptyBlock
          icon="pen"
          title="还没有 Logo 方案"
          desc="填写左侧设计简报，AI 助手完成概念后会把 .logo 方案保存到工作区，并出现在这里。"
        />
      ) : (
        <div className="flogo-projects">
          {projects.map((project) => (
            <div className="flogo-project" key={project.path}>
              <div className="flogo-project-thumb">
                {project.thumbSvg ? <img src={svgDataUri(project.thumbSvg)} alt="" /> : <Icon name="pen" size={18} />}
              </div>
              <div className="flogo-project-main">
                <div className="flogo-project-name">
                  <b title={project.title || project.name}>{project.title || project.name}</b>
                  <EnvBadge tone={project.stage === 'kit' ? 'ok' : 'accent'}>{project.stage === 'kit' ? '完整套件' : '概念提案'}</EnvBadge>
                </div>
                <div className="flogo-project-meta">
                  <span>{project.conceptCount} 个概念</span>
                  {project.artifactCount ? <span>· {project.artifactCount} 个文件</span> : null}
                  {project.updatedAt ? <span>· {formatTimestamp(project.updatedAt)}</span> : null}
                  {project.palette && project.palette.length ? (
                    <span className="flogo-project-dots" aria-hidden="true">
                      {project.palette.slice(0, 5).map((color, index) => <span key={index} className="flogo-project-dot" style={color.hex ? { background: color.hex } : undefined} />)}
                    </span>
                  ) : null}
                </div>
                <div className="flogo-project-meta" style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }} title={project.relativePath}>
                  {project.fileName}
                </div>
              </div>
              <div className="flogo-project-side">
                <button type="button" className="flogo-btn is-sm" onClick={() => onOpen(project)} aria-label={'在右侧预览方案 ' + (project.title || project.name)}>
                  <Icon name="eye" size={13} />预览
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
      {hostState.status === 'ready' ? (
        <div className="flogo-note"><Icon name="info" size={13} /><span>方案保存在工作区的 <span className="flogo-mono">{hostState.outputSubdir || 'logo-design'}/&lt;项目&gt;/</span> 下；点击「预览」可查看概念、色彩、变体与检查记录。</span></div>
      ) : null}
    </section>
  )
}

function BriefCard({ form, setForm, onSubmit, onCopy, formError, brandRef, submitting }) {
  const update = (key, value) => setForm((previous) => ({ ...previous, [key]: value }))
  const modeInfo = DESIGN_MODES.find((item) => item.value === form.mode) || DESIGN_MODES[0]
  const showAsset = form.mode !== 'design'
  const showFastTrack = form.mode === 'design' || form.mode === 'redesign'
  const selectedAdjectives = form.adjectives.split(/[、,，\s]+/).map((item) => item.trim()).filter(Boolean)
  const toggleAdjective = (word) => {
    const next = selectedAdjectives.includes(word) ? selectedAdjectives.filter((item) => item !== word) : [...selectedAdjectives, word]
    update('adjectives', next.join('、'))
  }
  const handleKeyDown = (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault()
      onSubmit()
    }
  }
  return (
    <section className="flogo-card" aria-label="新建设计任务">
      <div className="flogo-card-head">
        <h2 className="flogo-card-title"><Icon name="wand" size={15} />新建设计任务</h2>
        <span className="flogo-card-sub">选择模式，填写简报，启动 AI 助手</span>
      </div>
      <div>
        <div className="flogo-mode-list" role="group" aria-label="任务模式">
          {DESIGN_MODES.map((mode) => (
            <button
              key={mode.value}
              type="button"
              className={'flogo-mode' + (form.mode === mode.value ? ' is-active' : '')}
              aria-pressed={form.mode === mode.value}
              title={mode.hint}
              onClick={() => update('mode', mode.value)}
            >
              {mode.label}
            </button>
          ))}
        </div>
        <p className="flogo-mode-hint" style={{ marginTop: 7 }}>{modeInfo.hint}</p>
      </div>
      <div className="flogo-form-grid" onKeyDown={handleKeyDown}>
        <div className="flogo-field">
          <label className="flogo-field-label" htmlFor="flogo-brand">品牌名称<small>{form.mode === 'critique' || form.mode === 'assets' ? '可选' : '必填或填写业务'}</small></label>
          <input
            id="flogo-brand"
            ref={brandRef}
            className="flogo-input"
            value={form.brand}
            onChange={(event) => update('brand', event.target.value)}
            placeholder="例如：星野咖啡"
            autoComplete="off"
            maxLength={80}
          />
        </div>
        <div className="flogo-field">
          <label className="flogo-field-label" htmlFor="flogo-business">业务 / 行业<small>越具体越好</small></label>
          <input
            id="flogo-business"
            className="flogo-input"
            value={form.business}
            onChange={(event) => update('business', event.target.value)}
            placeholder="例如：社区精品咖啡店，主打手冲与烘焙"
            autoComplete="off"
            maxLength={160}
          />
        </div>
        <div className="flogo-field is-full">
          <label className="flogo-field-label" htmlFor="flogo-adjectives">品牌形容词<small>3–5 个，决定视觉线索</small></label>
          <input
            id="flogo-adjectives"
            className="flogo-input"
            value={form.adjectives}
            onChange={(event) => update('adjectives', event.target.value)}
            placeholder="例如：温暖、自然、克制"
            autoComplete="off"
            maxLength={160}
          />
          <div className="flogo-quick-chips" aria-label="快捷添加形容词">
            <span className="flogo-quick-label">快捷添加</span>
            {ADJECTIVE_SUGGESTIONS.map((word) => (
              <button
                key={word}
                type="button"
                className="flogo-quick-chip"
                aria-pressed={selectedAdjectives.includes(word)}
                onClick={() => toggleAdjective(word)}
              >
                {selectedAdjectives.includes(word) ? '✓ ' : '+ '}{word}
              </button>
            ))}
          </div>
        </div>
        <div className="flogo-field">
          <label className="flogo-field-label" htmlFor="flogo-audience">目标受众<small>可选</small></label>
          <input
            id="flogo-audience"
            className="flogo-input"
            value={form.audience}
            onChange={(event) => update('audience', event.target.value)}
            placeholder="例如：社区上班族与邻里"
            autoComplete="off"
            maxLength={160}
          />
        </div>
        <div className="flogo-field">
          <label className="flogo-field-label" htmlFor="flogo-constraints">约束与偏好<small>可选</small></label>
          <input
            id="flogo-constraints"
            className="flogo-input"
            value={form.constraints}
            onChange={(event) => update('constraints', event.target.value)}
            placeholder="例如：必须保留中文名；避免咖啡豆图案；用于门店招牌与杯套"
            autoComplete="off"
            maxLength={240}
          />
        </div>
        {showAsset ? (
          <div className="flogo-field is-full">
            <label className="flogo-field-label" htmlFor="flogo-asset">现有标识 SVG 路径<small>{form.mode === 'critique' || form.mode === 'assets' ? '必填' : '可选'}</small></label>
            <input
              id="flogo-asset"
              className="flogo-input flogo-mono"
              value={form.assetPath}
              onChange={(event) => update('assetPath', event.target.value)}
              placeholder="工作区相对路径，例如 logo-design/星野咖啡/原标识.svg"
              autoComplete="off"
              maxLength={240}
            />
            <p className="flogo-field-hint">{form.mode === 'critique' ? '评审与测试会直接读取并审查该 SVG；请先确保文件在工作区内。' : form.mode === 'assets' ? '以此 SVG 为主文件导出反白、单色、方形头像与站点图标。' : form.mode === 'redesign' ? '填写后先审计既有资产；没有旧标识可留空。' : '已有标识可作为品牌系统的基础；没有可留空。'}</p>
          </div>
        ) : null}
        {showFastTrack ? (
          <div className="flogo-field is-full">
            <div className="flogo-switch-row">
              <div className="flogo-switch-text">
                <b>跳过概念确认，直接交付完整套件</b>
                <span>默认会停在概念检查点，先看三个方向再决定；开启后模型会连续完成色彩、组合、变体、提案与规范并一次交付。</span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={form.fastTrack}
                aria-label="跳过概念确认，直接交付完整套件"
                className="flogo-switch"
                onClick={() => update('fastTrack', !form.fastTrack)}
              />
            </div>
          </div>
        ) : null}
      </div>
      {formError ? <div className="flogo-form-error" role="alert"><Icon name="alert" size={13} /><span>{formError}</span></div> : null}
      <div className="flogo-form-actions">
        <button type="button" className="flogo-btn is-primary" onClick={onSubmit} disabled={submitting}>
          {submitting ? <Spinner /> : <Icon name="sparkles" size={14} />}打开 AI 助手并填入简报
        </button>
        <button type="button" className="flogo-btn" onClick={onCopy} disabled={submitting}>
          <Icon name="copy" size={14} />复制任务指令
        </button>
      </div>
      <p className="flogo-form-foot">会打开宿主侧 AI 助手（不新建独立聊天），并把完整简报预填进输入框；发送前你可以继续修改。简报与产物只保存在本地会话和工作区。</p>
    </section>
  )
}

function LibraryDetail({ row, darkTile, onClose, onOpen, onCopy }) {
  const rows = [
    ['题材', row.subject || '—'],
    ['行业', industryLabel(row.industry)],
    ['颜色', (row.color_families || []).map(colorLabel).filter(Boolean).join('、') || '—'],
    ['类型', markTypeLabel(row.mark_type) + (row.symbol_type ? ' · ' + row.symbol_type : '')],
    ['标签', [...(row.techniques || []), ...(row.geometry || []), ...(row.mood || [])].slice(0, 8).join('、') || '—'],
  ]
  return (
    <div className="flogo-lib-detail" aria-label={'已选参考：' + (row.brand || row.file)}>
      <div className={'flogo-lib-detail-tile' + (darkTile ? ' is-dark' : '')}>
        <img src={api.librarySvgUrl(row.file)} alt={(row.brand || row.file) + ' 标识'} />
      </div>
      <div className="flogo-lib-detail-main">
        <div className="flogo-lib-detail-title">
          <b>{row.brand || row.file}</b>
          <span className="flogo-pill">{markTypeLabel(row.mark_type)}</span>
          {row.exemplary ? <span className="flogo-pill is-accent"><Icon name="star" size={11} />优秀范例</span> : null}
          <span className="flogo-pill">{row.n_colors != null ? row.n_colors + ' 色' : '—'}</span>
        </div>
        {row.note ? <p className="flogo-lib-detail-desc">{row.note}</p> : null}
        <div className="flogo-lib-detail-chips">
          {rows.map(([label, value]) => (
            <span key={label} className="flogo-pill">{label}：{value}</span>
          ))}
        </div>
        <div className="flogo-lib-detail-actions">
          <button type="button" className="flogo-btn is-sm" onClick={() => onOpen(row)}><Icon name="external" size={13} />在右侧查看原图</button>
          <button type="button" className="flogo-btn is-sm" onClick={() => onCopy(row)}><Icon name="copy" size={13} />复制文件名</button>
          <span className="flogo-card-sub flogo-mono">{row.file}</span>
        </div>
      </div>
      <button type="button" className="flogo-icon-btn" onClick={onClose} aria-label="关闭参考详情"><Icon name="close" size={15} /></button>
    </div>
  )
}

function LibraryPanel({ hostState, options, onToast, onRetryHost }) {
  const [filters, setFilters] = useState({ query: '', type: '', industry: '', color: '', exemplary: false })
  const [page, setPage] = useState(0)
  const [retry, setRetry] = useState(0)
  const [state, setState] = useState({ status: 'idle', data: null, error: '' })
  const [selectedFile, setSelectedFile] = useState('')
  const [darkTile, setDarkTile] = useState(false)
  const seqRef = useRef(0)

  useEffect(() => {
    if (hostState.status !== 'ready') return undefined
    let cancelled = false
    const seq = ++seqRef.current
    setState((previous) => ({ status: 'loading', data: previous.data, error: '' }))
    const timer = setTimeout(async () => {
      try {
        const data = await api.searchLibrary({
          query: filters.query,
          type: filters.type,
          industry: filters.industry,
          color: filters.color,
          exemplary: filters.exemplary,
          page,
          pageSize: PAGE_SIZE,
        })
        if (cancelled || seq !== seqRef.current) return
        setState({ status: 'ready', data, error: '' })
      } catch (error) {
        if (cancelled || seq !== seqRef.current) return
        setState({ status: 'error', data: null, error: error && error.message ? error.message : String(error) })
      }
    }, 200)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [hostState.status, filters, page, retry])

  const data = state.data
  const rows = data && Array.isArray(data.rows) ? data.rows : []
  const total = data && typeof data.total === 'number' ? data.total : 0
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const loading = state.status === 'loading'
  const selected = rows.find((row) => row.file === selectedFile) || null
  const activeFilterCount = [filters.query, filters.type, filters.industry, filters.color].filter(Boolean).length + (filters.exemplary ? 1 : 0)

  const updateFilter = (key, value) => {
    setSelectedFile('')
    setPage(0)
    setFilters((previous) => ({ ...previous, [key]: value }))
  }
  const clearFilters = () => {
    setSelectedFile('')
    setPage(0)
    setFilters({ query: '', type: '', industry: '', color: '', exemplary: false })
  }
  const openSvg = async (row) => {
    const ok = row.previewPath ? await api.openPreview(row.previewPath) : false
    if (!ok) onToast('当前环境无法打开右侧预览；可在插件页继续查看参考图。', 'info')
  }
  const copyFile = async (row) => {
    const ok = await api.copyText(row.file)
    onToast(ok ? '已复制参考文件名：' + row.file : '剪贴板不可用，请手动复制：' + row.file, ok ? 'success' : 'info')
  }

  if (hostState.status === 'loading') {
    return (
      <section className="flogo-card" aria-label="参考库">
        <div className="flogo-card-head"><h2 className="flogo-card-title"><Icon name="grid" size={15} />参考库</h2><Spinner /></div>
        <p className="flogo-card-sub" role="status">正在连接宿主并准备参考库…</p>
        <div className="flogo-skel-grid" aria-hidden="true">{[0, 1, 2, 3, 4, 5].map((item) => <div key={item} className="flogo-skel-card"><span className="flogo-skeleton is-tile" /><span className="flogo-skeleton is-line" /><span className="flogo-skeleton is-short" /></div>)}</div>
      </section>
    )
  }
  if (hostState.status === 'error') {
    return (
      <section className="flogo-card" aria-label="参考库">
        <div className="flogo-card-head"><h2 className="flogo-card-title"><Icon name="grid" size={15} />参考库</h2></div>
        <ErrorBlock title="参考库尚未就绪" message={hostState.error || '宿主接口不可用。'} onRetry={onRetryHost} />
      </section>
    )
  }

  return (
    <section className="flogo-card" aria-label="参考库">
      <div className="flogo-card-head">
        <h2 className="flogo-card-title"><Icon name="grid" size={15} />参考库</h2>
        <span className="flogo-card-sub">1,432 个真实标识 · 用于研究构造与品类差异</span>
      </div>
      <div className="flogo-lib-toolbar">
        <div className="flogo-lib-filters">
          <div className="flogo-lib-search">
            <Icon name="search" size={15} />
            <input
              className="flogo-input"
              aria-label="搜索参考标识"
              value={filters.query}
              onChange={(event) => updateFilter('query', event.target.value)}
              placeholder="搜索名称、题材、气质，例如 cloud / friendly / shield"
              autoComplete="off"
            />
          </div>
          <select className="flogo-select flogo-lib-select" aria-label="按标识类型筛选" value={filters.type} onChange={(event) => updateFilter('type', event.target.value)}>
            <option value="">全部类型</option>
            {(options.markTypes || []).map((item) => <option key={item.value} value={item.value}>{markTypeLabel(item.value)}（{item.count}）</option>)}
          </select>
          <select className="flogo-select flogo-lib-select" aria-label="按行业筛选" value={filters.industry} onChange={(event) => updateFilter('industry', event.target.value)}>
            <option value="">全部行业</option>
            {(options.industries || []).map((item) => <option key={item.value} value={item.value}>{industryLabel(item.value)}（{item.count}）</option>)}
          </select>
          <select className="flogo-select flogo-lib-select" aria-label="按颜色筛选" value={filters.color} onChange={(event) => updateFilter('color', event.target.value)}>
            <option value="">全部颜色</option>
            {(options.colorFamilies || []).map((item) => <option key={item.value} value={item.value}>{colorLabel(item.value)}（{item.count}）</option>)}
          </select>
          <label className="flogo-lib-check">
            <input type="checkbox" checked={filters.exemplary} onChange={(event) => updateFilter('exemplary', event.target.checked)} />
            只看优秀范例
          </label>
          <button type="button" className={'flogo-lib-toggle' + (darkTile ? ' is-on' : '')} aria-pressed={darkTile} onClick={() => setDarkTile(!darkTile)}>
            <Icon name="eye" size={14} />{darkTile ? '深底预览' : '浅底预览'}
          </button>
          {activeFilterCount > 0 ? <button type="button" className="flogo-btn is-ghost is-sm" onClick={clearFilters}><Icon name="close" size={13} />清空筛选</button> : null}
        </div>
        <div className="flogo-lib-notice">
          <Icon name="shield" size={14} />
          <span>参考标识均为各自权利人的商标，仅用于学习构造、比例与品类惯例，禁止复制、描摹或改用于自家设计；参考库不构成任何授权。</span>
        </div>
      </div>
      {selected ? (
        <LibraryDetail row={selected} darkTile={darkTile} onClose={() => setSelectedFile('')} onOpen={openSvg} onCopy={copyFile} />
      ) : null}
      <div className="flogo-lib-bar">
        <div className="flogo-lib-count" role="status">
          {loading ? <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><Spinner />正在检索参考库…</span> : state.status === 'ready' ? (total ? <>找到 <b>{total}</b> 个参考标识{activeFilterCount ? '（已应用筛选）' : ''}</> : '没有匹配的参考标识') : null}
        </div>
        {state.status === 'ready' && total > 0 ? (
          <div className="flogo-lib-pager">
            <button type="button" className="flogo-btn is-sm" disabled={page <= 0 || loading} onClick={() => { setSelectedFile(''); setPage((value) => Math.max(0, value - 1)) }}><Icon name="chevronLeft" size={13} />上一页</button>
            <span className="flogo-lib-page">第 {page + 1} / {pageCount} 页</span>
            <button type="button" className="flogo-btn is-sm" disabled={page + 1 >= pageCount || loading} onClick={() => { setSelectedFile(''); setPage((value) => Math.min(pageCount - 1, value + 1)) }}>下一页<Icon name="chevronRight" size={13} /></button>
          </div>
        ) : null}
      </div>
      {state.status === 'error' ? (
        <ErrorBlock title="参考库检索失败" message={state.error || '请稍后重试。'} onRetry={() => setRetry((value) => value + 1)} />
      ) : !rows.length && loading ? (
        <div className="flogo-skel-grid" aria-hidden="true">{[0, 1, 2, 3, 4, 5, 6, 7].map((item) => <div key={item} className="flogo-skel-card"><span className="flogo-skeleton is-tile" /><span className="flogo-skeleton is-line" /><span className="flogo-skeleton is-short" /></div>)}</div>
      ) : !rows.length ? (
        <EmptyBlock
          icon="search"
          title="没有匹配的参考标识"
          desc="试试放宽筛选或换一个关键词；也可以清空全部筛选重新浏览 1,432 个参考标识。"
          action={<button type="button" className="flogo-btn is-sm" onClick={clearFilters}>清空筛选</button>}
        />
      ) : (
        <>
          <div className="flogo-lib-grid">
            {rows.map((row) => (
              <button
                key={row.file}
                type="button"
                className={'flogo-lib-card' + (selectedFile === row.file ? ' is-selected' : '')}
                onClick={() => setSelectedFile(selectedFile === row.file ? '' : row.file)}
                aria-pressed={selectedFile === row.file}
                aria-label={'查看参考标识 ' + (row.brand || row.file)}
              >
                <div className={'flogo-lib-tile' + (darkTile ? ' is-dark' : '')}>
                  <img loading="lazy" src={api.librarySvgUrl(row.file)} alt={(row.brand || row.file) + ' 标识'} />
                  {row.exemplary ? <span className="flogo-lib-star" title="优秀范例"><Icon name="star" size={11} /></span> : null}
                </div>
                <div className="flogo-lib-card-body">
                  <span className="flogo-lib-brand">{row.brand || row.file}</span>
                  <span className="flogo-lib-meta">{markTypeLabel(row.mark_type)} · {industryLabel(row.industry)}</span>
                </div>
              </button>
            ))}
          </div>
          {pageCount > 1 ? (
            <div className="flogo-lib-pagination">
              <button type="button" className="flogo-btn is-sm" disabled={page <= 0 || loading} onClick={() => { setSelectedFile(''); setPage((value) => Math.max(0, value - 1)) }}><Icon name="chevronLeft" size={13} />上一页</button>
              <span className="flogo-lib-page">第 {page + 1} / {pageCount} 页</span>
              <button type="button" className="flogo-btn is-sm" disabled={page + 1 >= pageCount || loading} onClick={() => { setSelectedFile(''); setPage((value) => Math.min(pageCount - 1, value + 1)) }}>下一页<Icon name="chevronRight" size={13} /></button>
            </div>
          ) : null}
        </>
      )}
    </section>
  )
}

function GuidePanel({ onStart }) {
  return (
    <>
      <div className="flogo-guide-grid">
        <section className="flogo-card" aria-label="设计流程">
          <div className="flogo-card-head">
            <h2 className="flogo-card-title"><Icon name="book" size={15} />设计流程</h2>
            <span className="flogo-card-sub">七步完成从简报到交付</span>
          </div>
          <ol className="flogo-steps">
            {STEPS.map((step, index) => (
              <li className="flogo-step" key={step.title}>
                <span className="flogo-step-no">{index + 1}</span>
                <div className="flogo-step-body"><b>{step.title}</b><span>{step.desc}</span></div>
              </li>
            ))}
          </ol>
        </section>
        <div className="flogo-col">
          <section className="flogo-card" aria-label="工具清单">
            <div className="flogo-card-head">
              <h2 className="flogo-card-title"><Icon name="layers" size={15} />工具与产物</h2>
              <span className="flogo-card-sub">11 个宿主工具</span>
            </div>
            <div className="flogo-tool-list">
              {TOOL_HELP.map(([name, desc]) => (
                <div className="flogo-tool" key={name}><code>{name}</code><span>{desc}</span></div>
              ))}
            </div>
          </section>
          <section className="flogo-card" aria-label="边界与声明">
            <div className="flogo-card-head">
              <h2 className="flogo-card-title"><Icon name="shield" size={15} />边界与声明</h2>
            </div>
            <ul className="flogo-list">
              <li>不保证商标可注册性，也不替代专业商标检索、近似标识排查与法务审查。</li>
              <li>参考库的 1,432 个标识是各自权利人的商标，只用于研究构造与品类惯例，禁止复制、描摹或改用于自家设计。</li>
              <li>字体须有可用于标识的授权；成品使用转曲路径，不依赖本机字体。</li>
              <li>规则化审查是建议；视觉复核依赖宿主配置的视觉模型，未配置时不会伪造看图结论。</li>
              <li>渲染与幻灯片依赖本机 Python、SVG 渲染器或 Chrome/Chromium；缺少时仍可生成 SVG 与 HTML。</li>
            </ul>
            <div className="flogo-note"><Icon name="info" size={13} /><span>内置流程、脚本与参考库来自开源 Logo 设计技能（MIT）；Logo 设计插件补充了 iUniva 宿主工具、工作台与方案预览。完整许可见插件根目录 LICENSE、TRADEMARKS.md 与 THIRD_PARTY_NOTICES.md。</span></div>
            <div className="flogo-guide-foot">
              <span>插件版本 v{PLUGIN_VERSION}</span>
              <button type="button" className="flogo-btn is-primary is-sm" onClick={onStart}><Icon name="sparkles" size={13} />开始新设计</button>
            </div>
          </section>
        </div>
      </div>
    </>
  )
}

export function LogoPage() {
  const [tab, setTab] = useState('workbench')
  const [workspace] = useState(() => api.activeWorkspace())
  const [hostState, setHostState] = useState({ status: 'loading', error: '', statusInfo: null, projects: [], outputSubdir: 'logo-design' })
  const [refreshing, setRefreshing] = useState(false)
  const [form, setForm] = useState({ mode: 'design', brand: '', business: '', audience: '', adjectives: '', constraints: '', assetPath: '', fastTrack: false })
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const brandRef = useRef(null)

  const loadHost = useCallback(async () => {
    setHostState((previous) => ({ ...previous, status: 'loading', error: '' }))
    try {
      await api.waitHost()
      const [status, projects] = await Promise.all([
        api.getStatus(workspace.workspacePath),
        api.getProjects(workspace.workspacePath),
      ])
      setHostState({
        status: 'ready',
        error: '',
        statusInfo: status,
        projects: Array.isArray(projects.projects) ? projects.projects : [],
        outputSubdir: projects.outputSubdir || status.outputSubdir || 'logo-design',
      })
    } catch (error) {
      setHostState((previous) => ({ ...previous, status: 'error', error: error && error.message ? error.message : String(error) }))
    }
  }, [workspace.workspacePath])

  useEffect(() => { void loadHost() }, [loadHost])

  const refreshEnvironment = useCallback(async () => {
    setRefreshing(true)
    try {
      await api.waitHost()
      const [status, projects] = await Promise.all([api.getStatus(workspace.workspacePath), api.getProjects(workspace.workspacePath)])
      setHostState((previous) => ({
        ...previous,
        status: 'ready',
        error: '',
        statusInfo: status,
        projects: Array.isArray(projects.projects) ? projects.projects : previous.projects,
        outputSubdir: projects.outputSubdir || status.outputSubdir || previous.outputSubdir,
      }))
      api.toast('运行环境已重新检查', 'success')
    } catch (error) {
      setHostState((previous) => ({ ...previous, error: error && error.message ? error.message : String(error) }))
      api.toast('重新检查失败：' + (error && error.message ? error.message : String(error)), 'danger')
    } finally {
      setRefreshing(false)
    }
  }, [workspace.workspacePath])

  const openChat = useCallback((prompt, title, successText) => {
    const opened = api.openPluginChat({
      title,
      paneTitle: 'Logo 设计助手',
      headerHeight: 52,
      presetId: 'standard',
      workspaceId: workspace.workspaceId || undefined,
    })
    if (!opened) {
      void api.copyText(prompt).then((ok) => {
        api.toast(ok ? '已复制任务指令，请粘贴到 AI 对话框中发送' : '当前环境无法打开 AI 助手，请手动复制任务指令', 'info')
      })
      return false
    }
    api.seedComposer(prompt)
    // 宿主创建/切换会话与挂载输入框是异步的；若首次种子被会话切换清掉则补种一次，用户已改动时不覆盖。
    setTimeout(() => {
      try {
        const app = api.bridge()
        const store = app && app.useApp && typeof app.useApp.getState === 'function' ? app.useApp.getState() : null
        const seeded = store && store.composerSeed && typeof store.composerSeed.text === 'string' ? store.composerSeed.text : ''
        if (seeded !== prompt) api.seedComposer(prompt)
      } catch {
        // 读取不到草稿时保持首次种子。
      }
    }, 420)
    api.toast(successText || '已打开 AI 助手并填入任务指令，可先检查再发送', 'success')
    return true
  }, [workspace.workspaceId])

  const validateForm = useCallback(() => {
    const brand = form.brand.trim()
    const business = form.business.trim()
    if (form.mode === 'critique' || form.mode === 'assets') {
      if (!form.assetPath.trim()) return '请先在「现有标识 SVG 路径」填写工作区内的 SVG 文件路径。'
      return ''
    }
    if (!brand && !business) return '请填写品牌名称或业务说明，方便插件开始研究与设计。'
    return ''
  }, [form])

  const handleStart = useCallback(() => {
    const message = validateForm()
    if (message) {
      setFormError(message)
      if (form.mode === 'design' || form.mode === 'redesign' || form.mode === 'system') {
        setTimeout(() => brandRef.current && brandRef.current.focus(), 30)
      }
      return
    }
    setFormError('')
    setSubmitting(true)
    const prompt = buildDesignPrompt(form)
    const name = form.brand.trim() || (form.mode === 'critique' ? '标识评审' : form.mode === 'assets' ? '标识资产' : '新任务')
    try {
      openChat(prompt, 'Logo 设计 · ' + name)
    } finally {
      setTimeout(() => setSubmitting(false), 350)
    }
  }, [form, openChat, validateForm])

  const handleCopy = useCallback(async () => {
    const message = validateForm()
    if (message) {
      setFormError(message)
      return
    }
    setFormError('')
    const ok = await api.copyText(buildDesignPrompt(form))
    api.toast(ok ? '任务指令已复制，可粘贴到任意对话中发送' : '剪贴板不可用，请先打开 AI 助手后手动填写', ok ? 'success' : 'info')
  }, [form, validateForm])

  const handleOpenProject = useCallback(async (project) => {
    const ok = await api.openPreview(project.path)
    if (ok) api.toast('已在右侧打开方案：' + (project.title || project.name), 'success')
    else api.toast('当前环境无法打开右侧预览；请在交付物或文件列表中点击 .logo 文件。', 'info')
  }, [])

  const handleHeaderAssistant = useCallback(() => {
    openChat(buildSlashPrompt(), 'Logo 设计 · 新任务', '已打开 AI 助手并填入通用模板，补充品牌信息后发送')
  }, [openChat])

  const startNew = useCallback(() => {
    setTab('workbench')
    setTimeout(() => {
      if (brandRef.current) {
        brandRef.current.scrollIntoView({ block: 'center', behavior: 'smooth' })
        brandRef.current.focus()
      }
    }, 60)
  }, [])

  const options = useMemo(() => (hostState.statusInfo && hostState.statusInfo.library) || {}, [hostState.statusInfo])
  const projectCount = hostState.projects ? hostState.projects.length : 0

  return (
    <div className="flogo-scope flogo-root">
      <div className="flogo-shell">
        <header className="flogo-page-head">
          <div className="flogo-brand">
            <div className="flogo-brand-mark"><Icon name="mark" size={21} strokeWidth={1.8} /></div>
            <div>
              <h1 className="flogo-brand-title">Logo 设计</h1>
              <p className="flogo-brand-sub">从品牌简报、概念提案到完整标识系统与交付规范</p>
            </div>
          </div>
          <div className="flogo-head-actions">
            <button type="button" className="flogo-btn" onClick={startNew}><Icon name="pen" size={14} />开始新设计</button>
            <button type="button" className="flogo-btn" onClick={handleHeaderAssistant}><Icon name="sparkles" size={14} />打开 AI 助手</button>
          </div>
        </header>

        <div className="flogo-tabs" role="tablist" aria-label="Logo 设计视图">
          <button type="button" role="tab" id="flogo-tab-workbench" aria-selected={tab === 'workbench'} aria-controls="flogo-panel-workbench" className={'flogo-tab' + (tab === 'workbench' ? ' is-active' : '')} onClick={() => setTab('workbench')}>
            <Icon name="wand" size={15} />设计工作台{projectCount ? <span className="flogo-tab-count">{projectCount}</span> : null}
          </button>
          <button type="button" role="tab" id="flogo-tab-library" aria-selected={tab === 'library'} aria-controls="flogo-panel-library" className={'flogo-tab' + (tab === 'library' ? ' is-active' : '')} onClick={() => setTab('library')}>
            <Icon name="grid" size={15} />参考库<span className="flogo-tab-count">1,432</span>
          </button>
          <button type="button" role="tab" id="flogo-tab-guide" aria-selected={tab === 'guide'} aria-controls="flogo-panel-guide" className={'flogo-tab' + (tab === 'guide' ? ' is-active' : '')} onClick={() => setTab('guide')}>
            <Icon name="book" size={15} />流程与说明
          </button>
        </div>

        {tab === 'workbench' ? (
          <div className="flogo-workbench" role="tabpanel" id="flogo-panel-workbench" aria-labelledby="flogo-tab-workbench">
            <div className="flogo-col">
              <BriefCard
                form={form}
                setForm={(updater) => { setForm((previous) => { const next = typeof updater === 'function' ? updater(previous) : updater; return next }); setFormError('') }}
                onSubmit={handleStart}
                onCopy={handleCopy}
                formError={formError}
                brandRef={brandRef}
                submitting={submitting}
              />
              <div className="flogo-note is-accent">
                <Icon name="info" size={14} />
                <span>建议使用支持图片输入的模型：模型可以调用视觉复核工具查看渲染图；若使用纯文本模型，插件会如实标注未做视觉复核，并以规则化审查与真实渲染结果为准。</span>
              </div>
            </div>
            <div className="flogo-col">
              <EnvCard hostState={hostState} onRetry={loadHost} onRefresh={refreshEnvironment} refreshing={refreshing} />
              <ProjectsCard hostState={hostState} onRetry={loadHost} onOpen={handleOpenProject} />
            </div>
          </div>
        ) : tab === 'library' ? (
          <div role="tabpanel" id="flogo-panel-library" aria-labelledby="flogo-tab-library">
            <LibraryPanel hostState={hostState} options={options} onToast={(text, tone) => api.toast(text, tone || 'info')} onRetryHost={loadHost} />
          </div>
        ) : (
          <div role="tabpanel" id="flogo-panel-guide" aria-labelledby="flogo-tab-guide">
            <GuidePanel onStart={startNew} />
          </div>
        )}
      </div>
    </div>
  )
}

export default LogoPage
