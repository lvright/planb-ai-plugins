/**
 * 编码规则：基础资料编码自动生成规则（前缀 + 日期 + 分隔符 + 序号）。
 *
 * 规则由宿主 /code-rules 维护；基础资料新增时编码留空即按规则生成。
 * 物料规则可追加分类段（include_category）。示例优先取宿主 sample，
 * 宿主未返回或接口未就绪时用本地规则估算，保证页面始终有可读结果。
 */
import React, { useEffect, useMemo, useState } from 'react'
import { api } from '../../api.js'
import { useErp, useQuery } from '../../hooks.js'
import {
  Badge, Button, DataTable, Drawer, ErrorBlock, Field, FormGrid, Input, Kpi, LoadingBlock,
  PageHeader, RowActions, SearchInput, Select, Switch, Toolbar,
} from '../../ui.jsx'
import { Icon } from '../../icons.jsx'

// 与宿主 code-rules 服务的 DATE_PATTERNS 保持一致，避免出现无法回显的历史值。
const DATE_PATTERNS = [
  { value: '', label: '不含日期' },
  { value: 'YYYY', label: 'YYYY（年）' },
  { value: 'YY', label: 'YY（两位年）' },
  { value: 'YYYYMM', label: 'YYYYMM（年月）' },
  { value: 'YYMM', label: 'YYMM（年月）' },
  { value: 'YYYYMMDD', label: 'YYYYMMDD（日期）' },
  { value: 'YYMMDD', label: 'YYMMDD（日期）' },
  { value: 'MMDD', label: 'MMDD（月日）' },
]

const SEPARATORS = [
  { value: '', label: '无分隔' },
  { value: '-', label: '短横线 -' },
  { value: '_', label: '下划线 _' },
  { value: '.', label: '点号 .' },
  { value: '/', label: '斜杠 /' },
]

function textOf(value) {
  return value === undefined || value === null ? '' : String(value)
}

function toInt(value, fallback) {
  const number = Number(value)
  return Number.isFinite(number) ? Math.trunc(number) : fallback
}

function toBool(value) {
  return value === true || value === 1 || value === '1' || value === 'true'
}

function dateText() {
  const now = new Date()
  const year = String(now.getFullYear())
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return { year, shortYear: year.slice(2), month, day }
}

function formatDatePart(pattern) {
  const text = textOf(pattern)
  if (!text) return ''
  const { year, shortYear, month, day } = dateText()
  let result = text
  result = result.replace(/YYYY/g, year)
  result = result.replace(/YY/g, shortYear)
  result = result.replace(/MM/g, month)
  result = result.replace(/DD/g, day)
  return result
}

function localSample(rule, categoryValue) {
  const prefix = textOf(rule.prefix).trim()
  const separator = textOf(rule.separator)
  const seqLength = Math.min(10, Math.max(1, toInt(rule.seq_length, 4)))
  const nextSeq = Math.max(1, toInt(rule.next_seq, 1))
  const parts = []
  if (prefix) parts.push(prefix)
  const datePart = formatDatePart(rule.date_pattern)
  if (datePart) parts.push(datePart)
  if (toBool(rule.include_category)) parts.push(textOf(categoryValue).trim() || '原材料')
  parts.push(String(nextSeq).padStart(seqLength, '0'))
  return parts.join(separator)
}

function normalizeRule(source) {
  const rule = source && typeof source === 'object' ? source : {}
  const seqLength = Math.min(10, Math.max(1, toInt(rule.seq_length, 4)))
  return {
    entity: textOf(rule.entity).trim(),
    label: textOf(rule.label).trim() || textOf(rule.entity).trim(),
    enabled: rule.enabled === undefined || rule.enabled === null ? true : toBool(rule.enabled),
    prefix: textOf(rule.prefix),
    date_pattern: textOf(rule.date_pattern),
    separator: textOf(rule.separator),
    seq_length: seqLength,
    next_seq: Math.max(1, toInt(rule.next_seq, 1)),
    sample: textOf(rule.sample).trim(),
    include_category: toBool(rule.include_category),
    category_field: textOf(rule.category_field).trim(),
  }
}

function extractCode(result) {
  if (!result || typeof result !== 'object') return ''
  const candidates = [result.code, result.sample, result.row && result.row.code, result.row && result.row.sample]
  for (const candidate of candidates) {
    const code = textOf(candidate).trim()
    if (code) return code
  }
  return ''
}

function datePatternLabel(value) {
  const found = DATE_PATTERNS.find((item) => item.value === textOf(value))
  return found ? found.label : textOf(value) || '不含日期'
}

function separatorLabel(value) {
  const text = textOf(value)
  if (!text) return '无'
  return text
}

function defaultForm(rule) {
  const source = rule || {}
  return {
    entity: textOf(source.entity),
    label: textOf(source.label),
    enabled: source.enabled === undefined ? true : toBool(source.enabled),
    prefix: textOf(source.prefix),
    date_pattern: textOf(source.date_pattern),
    separator: textOf(source.separator),
    seq_length: String(source.seq_length === undefined || source.seq_length === null ? 4 : source.seq_length),
    next_seq: String(source.next_seq === undefined || source.next_seq === null ? 1 : source.next_seq),
    include_category: toBool(source.include_category),
    category_field: textOf(source.category_field),
    category_value: '原材料',
  }
}

function previewBodyOf(rule) {
  return {
    entity: textOf(rule.entity),
    prefix: textOf(rule.prefix).trim(),
    date_pattern: textOf(rule.date_pattern),
    separator: textOf(rule.separator),
    seq_length: Math.min(10, Math.max(1, toInt(rule.seq_length, 4))),
    next_seq: Math.max(1, toInt(rule.next_seq, 1)),
    include_category: toBool(rule.include_category) ? 1 : 0,
    category: textOf(rule.category_value || '原材料').trim() || '原材料',
  }
}

export default function CodeRulesPage() {
  const { toast } = useErp()
  const rulesQuery = useQuery('/code-rules')
  const [keyword, setKeyword] = useState('')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(defaultForm(null))
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const [previewBusy, setPreviewBusy] = useState(false)
  const [hostSample, setHostSample] = useState('')
  const [previewError, setPreviewError] = useState('')
  const [rowPreviewBusy, setRowPreviewBusy] = useState('')

  const rules = useMemo(() => {
    const data = rulesQuery.data
    if (!data) return []
    const list = Array.isArray(data.rules) ? data.rules : Array.isArray(data.rows) ? data.rows : Array.isArray(data) ? data : []
    return list.map(normalizeRule).filter((rule) => rule.entity)
  }, [rulesQuery.data])

  const filtered = useMemo(() => {
    const needle = keyword.trim().toLowerCase()
    if (!needle) return rules
    return rules.filter((rule) => [rule.entity, rule.label, rule.prefix, rule.sample]
      .map((value) => textOf(value).toLowerCase()).join(' ').includes(needle))
  }, [rules, keyword])

  const enabledCount = rules.filter((rule) => rule.enabled).length
  const categoryCount = rules.filter((rule) => rule.include_category).length
  const errorMessage = rulesQuery.error && rulesQuery.error.message ? String(rulesQuery.error.message) : ''
  const backendMissing = Boolean(rulesQuery.error) && /接口不存在|404|code-rules/.test(errorMessage)

  // 抽屉里的本地估算随表单实时变化；预览按钮只是补充宿主真实生成结果。
  const localPreview = useMemo(() => localSample(form, form.category_value), [form])
  // 表单任意字段变化后，上一次宿主预览结果可能过期，清空避免误读。
  const formSignature = JSON.stringify(form)
  useEffect(() => { setHostSample(''); setPreviewError('') }, [formSignature])

  const openEdit = (rule) => {
    setEditing(rule)
    setForm(defaultForm(rule))
    setFormError('')
    setDrawerOpen(true)
  }

  const closeDrawer = () => {
    if (busy) return
    setDrawerOpen(false)
    setEditing(null)
    setFormError('')
  }

  const generatePreview = async () => {
    setPreviewBusy(true)
    setPreviewError('')
    try {
      const result = await api.post('/code-rules/preview', previewBodyOf(form))
      const code = extractCode(result)
      if (code) setHostSample(code)
      else setPreviewError('宿主未返回示例编码')
    } catch (error) {
      setPreviewError(error && error.message ? error.message : '宿主预览不可用')
      setHostSample('')
    } finally {
      setPreviewBusy(false)
    }
  }

  const previewRow = async (rule) => {
    setRowPreviewBusy(rule.entity)
    try {
      const result = await api.post('/code-rules/preview', previewBodyOf(rule))
      const code = extractCode(result)
      if (code) toast('示例编码：' + code, 'success')
      else toast('宿主未返回示例编码，本地估算：' + (rule.sample || localSample(rule)), 'warning')
    } catch (error) {
      toast('宿主预览不可用，本地估算：' + (rule.sample || localSample(rule)), 'warning')
    } finally {
      setRowPreviewBusy('')
    }
  }

  const save = async () => {
    const prefix = textOf(form.prefix).trim()
    const datePattern = textOf(form.date_pattern)
    if (!prefix && !datePattern) {
      setFormError('前缀与日期格式至少填写一项，否则生成的编码没有可读前缀。')
      return
    }
    if (!/^[A-Z0-9]{0,8}$/.test(prefix)) {
      setFormError('编码前缀只能包含大写字母与数字，最多 8 位。')
      return
    }
    const seqLength = toInt(form.seq_length, 4)
    if (!Number.isFinite(seqLength) || seqLength < 1 || seqLength > 10) {
      setFormError('序号长度必须在 1 到 10 之间。')
      return
    }
    const nextSeq = toInt(form.next_seq, 1)
    if (!Number.isFinite(nextSeq) || nextSeq < 1) {
      setFormError('下一个序号必须是不小于 1 的整数。')
      return
    }
    // 只提交宿主契约约定的字段：分类字段由宿主按实体定义决定，不在界面改写。
    const payload = {
      prefix,
      date_pattern: datePattern,
      separator: textOf(form.separator),
      seq_length: seqLength,
      next_seq: nextSeq,
      enabled: form.enabled ? 1 : 0,
      include_category: form.include_category ? 1 : 0,
    }
    setBusy(true)
    setFormError('')
    try {
      await api.put('/code-rules/' + encodeURIComponent(form.entity), payload)
      toast('编码规则已保存', 'success')
      setDrawerOpen(false)
      setEditing(null)
      rulesQuery.reload()
    } catch (error) {
      setFormError(error && error.message ? error.message : '保存失败')
    } finally {
      setBusy(false)
    }
  }

  const columns = [
    { key: 'entity', title: '实体', width: 118, render: (row) => <span className="erp-num">{row.entity}</span> },
    { key: 'label', title: '名称', width: 130, render: (row) => <b>{row.label}</b> },
    { key: 'prefix', title: '前缀', width: 82, render: (row) => row.prefix || <span className="erp-dim">—</span> },
    { key: 'date_pattern', title: '日期格式', width: 110, render: (row) => datePatternLabel(row.date_pattern) },
    { key: 'separator', title: '分隔符', width: 72, render: (row) => separatorLabel(row.separator) },
    { key: 'seq_length', title: '序号长度', width: 86, align: 'right', render: (row) => <span className="erp-num">{row.seq_length}</span> },
    { key: 'next_seq', title: '下一序号', width: 86, align: 'right', render: (row) => <span className="erp-num">{row.next_seq}</span> },
    {
      key: 'sample', title: '示例', width: 150,
      render: (row) => <b className="erp-num">{row.sample || localSample(row)}</b>,
    },
    {
      key: 'include_category', title: '分类段', width: 78, align: 'center',
      render: (row) => (row.include_category ? <Badge tone="sky">按分类</Badge> : <span className="erp-dim">—</span>),
    },
    {
      key: 'enabled', title: '状态', width: 68, align: 'center',
      render: (row) => (row.enabled ? <Badge tone="success">启用</Badge> : <Badge tone="neutral">停用</Badge>),
    },
    {
      key: 'actions', title: '操作', width: 108, align: 'center',
      render: (row) => (
        // 行点击会打开编辑抽屉，操作列必须阻止冒泡，否则预览示例会同时触发编辑。
        <div onClick={(event) => event.stopPropagation()}>
          <RowActions items={[
            { key: 'edit', icon: 'edit', label: '编辑', onClick: () => openEdit(row) },
            { key: 'preview', icon: 'eye', label: '预览示例', disabled: rowPreviewBusy === row.entity, onClick: () => previewRow(row) },
          ]} />
        </div>
      ),
    },
  ]

  const header = (
    <PageHeader
      title="编码规则"
      subtitle="基础资料编码自动生成规则：新增时编码留空，按前缀 + 日期 + 分隔符 + 序号生成；物料可追加分类段。"
      actions={(
        <>
          <Button icon="refresh" onClick={() => rulesQuery.reload()}>刷新</Button>
        </>
      )}
    />
  )

  if (rulesQuery.error) {
    return (
      <div>
        {header}
        {backendMissing ? (
          <div className="erp-warning-box is-warn" style={{ marginBottom: 12 }}>
            <Icon name="alert-triangle" size={14} />
            <span>宿主尚未提供编码规则接口。本页已做空值兜底，待后端实现 /code-rules 后刷新即可维护规则。</span>
          </div>
        ) : null}
        <ErrorBlock error={rulesQuery.error} onRetry={() => rulesQuery.reload()} />
      </div>
    )
  }
  if (rulesQuery.loading && !rulesQuery.data) {
    return <div>{header}<LoadingBlock label="正在读取编码规则…" rows={5} /></div>
  }

  return (
    <div>
      {header}

      <div className="erp-kpi-grid" style={{ marginBottom: 12 }}>
        <Kpi label="规则总数" value={rules.length} foot="覆盖可自动编码的基础资料" icon="hash" />
        <Kpi label="已启用" value={enabledCount} foot={enabledCount ? '新增时自动生成编码' : '当前全部停用'} icon="check-circle" />
        <Kpi label="按分类追加" value={categoryCount} foot="物料等按分类生成分类段" icon="layers" />
        <Kpi label="下一序号" value={rules.length ? Math.max(...rules.map((rule) => rule.next_seq)) : 1} foot="当前最大下一序号" icon="sort" />
      </div>

      <Toolbar
        left={(
          <>
            <SearchInput value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder="搜索实体 / 名称 / 前缀" />
            <Button size="sm" icon="refresh" onClick={() => rulesQuery.reload()}>刷新</Button>
            <span className="erp-small erp-muted">规则由宿主维护，编辑后立即对新增基础资料生效。</span>
          </>
        )}
        right={<span className="erp-small erp-muted">共 {rules.length} 条 · 筛选 {filtered.length} 条</span>}
      />

      <DataTable
        dense
        columns={columns}
        rows={filtered}
        rowKey={(row) => row.entity}
        loading={rulesQuery.loading}
        onRowClick={openEdit}
        emptyTitle="还没有编码规则"
        emptyDescription="宿主尚未返回编码规则；新增基础资料时编码保持手工输入，规则就绪后可在这里维护。"
        emptyAction={<Button size="sm" variant="primary" icon="refresh" onClick={() => rulesQuery.reload()}>重新加载</Button>}
      />

      <div className="erp-card" style={{ marginTop: 12, padding: 14 }}>
        <div className="erp-card-title" style={{ marginBottom: 8 }}><Icon name="help-circle" size={14} /> 生成规则说明</div>
        <div className="erp-small erp-muted" style={{ lineHeight: 1.9 }}>
          编码 = 前缀 + 日期段 + 分类段 + 序号，段之间用分隔符连接；<br />
          基础资料新增时编码留空，保存后按规则生成并回显，规则内序号自增且保证唯一；<br />
          物料规则可开启「按分类追加」，分类字段由宿主按物料类别取值；会计科目与币别保持手工编码。
        </div>
      </div>

      <Drawer
        open={drawerOpen}
        title={editing ? '编辑编码规则' : '编码规则'}
        subtitle={editing ? editing.label + '（' + editing.entity + '）' : '选择规则后编辑'}
        onClose={closeDrawer}
        footer={(
          <>
            <Button variant="ghost" onClick={closeDrawer} disabled={busy}>取消</Button>
            <Button variant="primary" onClick={save} busy={busy}>保存规则</Button>
          </>
        )}
      >
        {formError ? <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}><Icon name="alert-circle" size={14} />{formError}</div> : null}
        <div className="erp-warning-box is-info" style={{ marginBottom: 12 }}>
          <Icon name="sparkles" size={14} />
          <div style={{ lineHeight: 1.8 }}>
            <div>编码示例（本地估算）：<b>{localPreview || '—'}</b></div>
            {hostSample ? <div>宿主生成：<b>{hostSample}</b></div> : null}
            {previewError ? <div style={{ color: 'var(--danger)' }}>{previewError}，已显示本地估算。</div> : null}
            <div className="erp-muted">保存后以宿主生成为准，预览不会消耗序号；分类段由宿主按分类映射生成，本地估算显示原始分类。</div>
          </div>
        </div>
        <FormGrid columns={2}>
          <Field label="实体" span={2} hint={editing ? '实体与编码规则一一对应，不可在界面修改' : undefined}>
            <Input value={editing ? editing.entity + '（' + editing.label + '）' : ''} disabled />
          </Field>
          <Field label="启用规则" hint="停用后新增基础资料时编码保持手工输入">
            <div style={{ display: 'flex', alignItems: 'center', height: 30 }}>
              <Switch checked={form.enabled} onChange={(value) => setForm({ ...form, enabled: value })} label={form.enabled ? '启用' : '停用'} />
            </div>
          </Field>
          <Field label="前缀" hint="仅大写字母与数字，最多 8 位，如 C / M / WH">
            <Input value={form.prefix} onChange={(event) => setForm({ ...form, prefix: event.target.value.toUpperCase() })} placeholder="如 M" />
          </Field>
          <Field label="日期格式" hint="按当前日期拼接日期段">
            <Select value={form.date_pattern} onChange={(event) => setForm({ ...form, date_pattern: event.target.value })} options={DATE_PATTERNS} />
          </Field>
          <Field label="分隔符">
            <Select value={form.separator} onChange={(event) => setForm({ ...form, separator: event.target.value })} options={SEPARATORS} />
          </Field>
          <Field label="序号长度" hint="不足位数左补 0，取值范围 1-10，建议 3-5 位">
            <Input type="number" min="1" max="10" value={form.seq_length} onChange={(event) => setForm({ ...form, seq_length: event.target.value })} />
          </Field>
          <Field label="下一个序号" hint="保存后宿主按该序号生成编码并自增">
            <Input type="number" min="1" value={form.next_seq} onChange={(event) => setForm({ ...form, next_seq: event.target.value })} />
          </Field>
          {form.include_category || form.category_field ? (
            <>
              <Field label="按分类追加" hint="物料规则可按类别生成分类段">
                <div style={{ display: 'flex', alignItems: 'center', height: 30 }}>
                  <Switch checked={form.include_category} onChange={(value) => setForm({ ...form, include_category: value })} label={form.include_category ? '开启' : '关闭'} />
                </div>
              </Field>
              <Field label="分类字段" hint="由宿主按实体定义，界面只读展示">
                <Input value={form.category_field || 'category'} disabled />
              </Field>
              {form.include_category ? (
                <Field label="分类示例" hint="只用于本地示例预览，不写入规则">
                  <Input value={form.category_value} onChange={(event) => setForm({ ...form, category_value: event.target.value })} placeholder="如 原材料" />
                </Field>
              ) : null}
            </>
          ) : null}
        </FormGrid>
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
          <Button size="sm" icon="sparkles" onClick={generatePreview} busy={previewBusy}>调用宿主生成示例</Button>
        </div>
      </Drawer>
    </div>
  )
}
