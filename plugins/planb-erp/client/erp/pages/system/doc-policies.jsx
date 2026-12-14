/**
 * 单据来源管控（系统设置）：维护全局默认来源模式，以及各单据类型是否允许独立创建、
 * 建议从上游下推或必须由上游下推。
 *
 * 设置保存在宿主 app_meta，按账套生效；页面只读写 /doc-policies，新建单据时的来源校验
 * 仍由各单据服务执行。源数据优先取宿主返回的 modes / types，宿主未返回时用内置文案兜底，
 * 避免页面出现空白文案。
 */
import { useEffect, useMemo, useState } from 'react'
import { api } from '../../api.js'
import { useQuery, useErp } from '../../hooks.js'
import {
  Badge, Button, EmptyState, ErrorBlock, LoadingBlock, PageHeader, Section, Select,
} from '../../ui.jsx'
import { Icon } from '../../icons.jsx'

// 宿主版本较旧、未返回 modes 时的保底文案，与宿主 SOURCE_MODE_HINTS 保持同一口径。
const FALLBACK_MODES = [
  { value: 'free', label: '自由创建', hint: '不校验来源，可直接新建，也可以从上游下推或引入。' },
  { value: 'suggest', label: '建议下推', hint: '默认可直接新建；从上游下推或引入时会自动登记单据链路，便于联查。' },
  { value: 'required', label: '必须下推', hint: '禁止独立新建，必须由上游单据下推或在新建时引入上游单据。' },
]

const MODE_TONES = { free: 'neutral', suggest: 'accent', required: 'amber' }

// 三种模式对新建 / 保存动作的实际影响，页面解释卡逐条展示。
const MODE_IMPACTS = {
  free: '独立新建、下游下推与引入上游都可以，宿主不校验来源。',
  suggest: '允许独立新建；从上游下推或引入时自动登记单据链路，方便联查。',
  required: '新建单据必须先引入或下推，宿主直接拒绝独立创建并返回中文原因。',
}

function modeToneOf(mode) {
  return MODE_TONES[mode] || 'neutral'
}

/** 由宿主返回的策略构造可编辑草稿：默认模式 + 各单据类型的已保存模式。 */
function draftOf(data) {
  const source = data && typeof data === 'object' ? data : {}
  const types = Array.isArray(source.types) ? source.types : []
  const next = { default_mode: source.default_mode || 'suggest', types: {} }
  for (const item of types) {
    if (item && item.type) next.types[item.type] = item.mode || next.default_mode
  }
  return next
}

export default function DocPoliciesPage() {
  const { toast, navigate, can } = useErp()
  const query = useQuery('/doc-policies')
  const data = query.data || null
  const canEdit = can('system.manage')

  const [draft, setDraft] = useState(null)
  const [saving, setSaving] = useState(false)

  const types = useMemo(() => (data && Array.isArray(data.types) ? data.types : []), [data])
  const modes = useMemo(() => {
    const list = data && Array.isArray(data.modes) ? data.modes : []
    return list.length ? list : FALLBACK_MODES
  }, [data])
  const modeOptions = useMemo(() => modes.map((item) => ({ value: item.value, label: item.label })), [modes])
  const modeLabels = useMemo(() => {
    const map = {}
    for (const item of modes) map[item.value] = item.label
    return map
  }, [modes])
  const modeHints = useMemo(() => {
    const map = {}
    for (const item of modes) map[item.value] = item.hint || ''
    return map
  }, [modes])

  // 宿主返回后回填草稿：首次加载与保存后重新加载都以服务端值为准。
  useEffect(() => {
    if (!data) { setDraft(null); return }
    setDraft(draftOf(data))
  }, [data])

  const dirty = Boolean(draft) && Boolean(data) && (
    draft.default_mode !== (data.default_mode || '') ||
    types.some((item) => draft.types[item.type] !== item.mode)
  )

  const changeDefaultMode = (value) => setDraft((prev) => (prev ? { ...prev, default_mode: value } : prev))
  const changeTypeMode = (type, value) => setDraft((prev) => (prev
    ? { ...prev, types: { ...prev.types, [type]: value } }
    : prev))

  const resetDraft = () => {
    if (!data || saving) return
    setDraft(draftOf(data))
  }

  const save = async () => {
    if (!draft || saving) return
    if (!canEdit) {
      toast('仅系统管理员可修改单据来源管控', 'warning')
      return
    }
    setSaving(true)
    try {
      await api.put('/doc-policies', { default_mode: draft.default_mode, types: { ...draft.types } })
      toast('单据来源管控已保存，新建单据将按新策略校验来源', 'success')
      query.reload()
    } catch (error) {
      const message = error && error.message ? String(error.message).trim() : '保存失败'
      // 宿主保存接口只允许系统管理员，403 时给出明确的操作指引。
      if (/权限|403|系统设置/.test(message)) toast('仅系统管理员可修改单据来源管控：' + message, 'danger')
      else toast('保存失败：' + message, 'danger')
    } finally {
      setSaving(false)
    }
  }

  // 宿主数据到达前用已保存值占位，避免首帧下拉显示成第一项。
  const defaultModeValue = draft ? draft.default_mode : ((data && data.default_mode) || '')

  const updatedText = data && data.updated_at
    ? '最后保存 ' + data.updated_at + (data.updated_by ? ' · ' + data.updated_by : '')
    : '尚未保存过，当前为宿主默认配置'

  return (
    <div>
      <PageHeader
        title="单据来源管控"
        subtitle="全局设置单据是否允许独立创建、建议从上游下推或必须由上游下推；保存后新建单据按策略校验来源，已保存草稿不受影响。"
        actions={(
          <>
            <Button icon="refresh" onClick={() => query.reload()} disabled={saving}>刷新</Button>
            <Button icon="save" variant="primary" busy={saving} onClick={save} disabled={!canEdit || !draft}>保存设置</Button>
          </>
        )}
      />

      {!canEdit ? (
        <div className="erp-warning-box is-info" style={{ marginBottom: 12 }}>
          <Icon name="lock" size={14} />
          <span>当前操作员没有系统设置权限，只能查看单据来源管控；修改与保存仅系统管理员可操作。</span>
        </div>
      ) : null}
      {dirty ? (
        <div className="erp-warning-box is-warn" style={{ marginBottom: 12 }}>
          <Icon name="alert-triangle" size={14} />
          <span style={{ flex: 1 }}>有未保存的修改：默认模式或单据类型模式已变更，点击右上角「保存设置」后生效。</span>
          <Button size="xs" variant="ghost" onClick={resetDraft} disabled={saving}>放弃修改</Button>
        </div>
      ) : null}

      {query.error ? <ErrorBlock error={query.error} onRetry={() => query.reload()} /> : query.loading && !data ? (
        <LoadingBlock label="正在读取单据来源管控配置…" rows={7} />
      ) : !data || !types.length ? (
        <EmptyState
          icon="link"
          title="没有可维护的单据类型"
          description="宿主未返回来源管控配置；请确认 planb-erp 宿主半部已启用后重新加载。"
          action={<Button size="sm" icon="refresh" onClick={() => query.reload()}>重新加载</Button>}
        />
      ) : (
        <div className="erp-stack">
          <Section title="三种来源管控模式" icon="shield">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
              {modes.map((item) => (
                <div
                  key={item.value}
                  style={{ border: '1px solid var(--line)', borderRadius: 8, padding: '10px 12px', background: 'var(--surface-muted)' }}
                >
                  <div className="erp-row" style={{ gap: 6, marginBottom: 5 }}>
                    <Badge tone={modeToneOf(item.value)}>{item.label}</Badge>
                    {defaultModeValue === item.value ? <span className="erp-small erp-muted">当前默认</span> : null}
                  </div>
                  <div className="erp-small" style={{ color: 'var(--ink-2)', lineHeight: 1.65 }}>{item.hint}</div>
                  <div className="erp-small erp-muted" style={{ marginTop: 4 }}>影响：{MODE_IMPACTS[item.value] || '—'}</div>
                </div>
              ))}
            </div>
            <div className="erp-warning-box is-warn" style={{ marginTop: 10 }}>
              <Icon name="alert-triangle" size={14} />
              <span>选择「必须下推」时，新建单据必须先引入上游单据或由上游下推；宿主会直接拒绝独立创建并返回中文原因。</span>
            </div>
          </Section>

          <Section title="全局默认模式" icon="settings" extra={<span>{updatedText}</span>}>
            <div className="erp-row" style={{ alignItems: 'flex-start', gap: 12 }}>
              <div style={{ width: 240, flex: '0 0 auto' }}>
                <div className="erp-field-label" style={{ marginBottom: 4 }}>默认模式</div>
                <Select
                  value={defaultModeValue}
                  onChange={(event) => changeDefaultMode(event.target.value)}
                  options={modeOptions}
                  disabled={!canEdit || saving}
                  ariaLabel="全局默认来源模式"
                />
              </div>
              <div className="erp-small erp-muted" style={{ flex: '1 1 260px', minWidth: 0, lineHeight: 1.7 }}>
                默认模式适用于未单独设置的单据类型；保存后所有新建单据按对应类型的来源策略校验。
                已在各单据页面下推生成的单据不受影响。
              </div>
            </div>
          </Section>

          <div>
            <div className="erp-row is-between" style={{ margin: '2px 0 8px' }}>
              <span className="erp-row" style={{ gap: 7 }}>
                <Icon name="list" size={14} />
                <b className="erp-small">按单据类型设置（{types.length} 类）</b>
              </span>
              <span className="erp-small erp-muted">导入与下推入口不变，仅增加新建来源校验</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(330px, 1fr))', gap: 10 }}>
              {types.map((item) => {
                const sources = Array.isArray(item.sources) ? item.sources : []
                const currentMode = draft ? (draft.types[item.type] || item.mode) : item.mode
                return (
                  <div
                    key={item.type}
                    className="erp-card"
                    style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 9 }}
                  >
                    <div className="erp-row is-between" style={{ gap: 8 }}>
                      <span className="erp-row" style={{ gap: 7 }}>
                        <Icon name="file-text" size={14} />
                        <b>{item.label}</b>
                        <Badge tone={modeToneOf(currentMode)}>{modeLabels[currentMode] || item.mode_label || currentMode}</Badge>
                      </span>
                      <Button
                        size="xs"
                        variant="ghost"
                        icon="corner-up-right"
                        onClick={() => navigate(item.page)}
                        disabled={!item.page}
                        title={item.page ? '打开' + item.label + '页面' : '宿主未配置该单据的页面入口'}
                      >打开页面</Button>
                    </div>
                    <div className="erp-small erp-muted">
                      上游来源：
                      {sources.length ? sources.map((source, index) => (
                        <span key={(source.type || 'source') + '-' + index}>
                          {index ? '、' : ''}
                          {source.label || source.type}
                          {source.importable ? (
                            <span style={{ marginLeft: 4 }}><Badge tone="accent">支持引入</Badge></span>
                          ) : null}
                        </span>
                      )) : '未接上下游单据'}
                    </div>
                    <div>
                      <div className="erp-field-label" style={{ marginBottom: 4 }}>当前模式</div>
                      <Select
                        value={currentMode}
                        onChange={(event) => changeTypeMode(item.type, event.target.value)}
                        options={modeOptions}
                        disabled={!canEdit || saving}
                        ariaLabel={item.label + '来源管控模式'}
                      />
                    </div>
                    <div className="erp-small erp-muted" style={{ lineHeight: 1.65 }}>
                      {modeHints[currentMode] || ''}
                      {MODE_IMPACTS[currentMode] ? ' 影响：' + MODE_IMPACTS[currentMode] : ''}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="erp-warning-box is-info">
            <Icon name="info" size={14} />
            <span>采购订单可引用采购申请单，也可从采购申请单下推；其他单据继续由各自上游单据下推生成。来源管控只约束新建，已保存草稿的来源不会被更新覆盖。</span>
          </div>
        </div>
      )}
    </div>
  )
}
