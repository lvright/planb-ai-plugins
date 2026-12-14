/**
 * 公司信息：账套主体、纳税信息与开账期间。
 */
import React, { useEffect, useState } from 'react'
import { api } from '../../api.js'
import { useErp } from '../../hooks.js'
import { Button, ErrorBlock, Field, FormGrid, Input, LoadingBlock, PageHeader, Section, Toolbar } from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { dateTime } from '../../format.js'

const FIELDS = [
  { key: 'name', label: '公司全称', span: 2 },
  { key: 'short_name', label: '公司简称' },
  { key: 'code', label: '账套编码' },
  { key: 'tax_no', label: '纳税人识别号', span: 2 },
  { key: 'legal_person', label: '法定代表人' },
  { key: 'industry', label: '所属行业' },
  { key: 'phone', label: '联系电话' },
  { key: 'address', label: '注册地址', span: 2 },
  { key: 'invoice_title', label: '开票抬头', span: 2 },
  { key: 'bank_name', label: '开户银行', span: 2 },
  { key: 'bank_account', label: '银行账号', span: 2 },
]

export default function CompanyPage() {
  const { bootstrap, refreshBootstrap, toast, navigate } = useErp()
  const [form, setForm] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (bootstrap && bootstrap.company) {
      const source = bootstrap.company
      const next = {}
      for (const field of FIELDS) next[field.key] = source[field.key] === undefined || source[field.key] === null ? '' : source[field.key]
      setForm(next)
    }
  }, [bootstrap])

  if (!bootstrap) return <LoadingBlock label="正在加载公司信息…" rows={4} />
  if (!form) return <ErrorBlock error="公司信息读取失败" />
  const company = bootstrap.company || {}

  const save = async () => {
    setBusy(true)
    setError('')
    try {
      await api.put('/company', form)
      toast('公司信息已保存', 'success')
      refreshBootstrap()
    } catch (err) {
      setError(err.message || '保存失败')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <PageHeader
        title="公司信息"
        subtitle="账套主体、纳税与开票信息；修改后单据与报表抬头同步更新。"
        actions={<Button icon="save" variant="primary" onClick={save} busy={busy}>保存公司信息</Button>}
      />
      {error ? <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}><Icon name="alert-circle" size={14} />{error}</div> : null}
      <div className="erp-split-2">
        <Section title="工商与开票资料" icon="building">
          <FormGrid columns={2}>
            {FIELDS.map((field) => (
              <Field key={field.key} label={field.label} span={field.span}>
                <Input value={form[field.key]} onChange={(event) => setForm({ ...form, [field.key]: event.target.value })} />
              </Field>
            ))}
          </FormGrid>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
            <Button icon="save" variant="primary" onClick={save} busy={busy}>保存公司信息</Button>
          </div>
        </Section>
        <div className="erp-stack">
          <Section title="开账信息" icon="calendar">
            <dl className="erp-desc">
              <dt>启用期间</dt><dd>{company.start_period || '—'}</dd>
              <dt>当前期间</dt><dd>{company.current_period || '—'}</dd>
              <dt>会计年度</dt><dd>{company.fiscal_year || '—'} 年</dd>
              <dt>本位币</dt><dd>{company.base_currency || 'CNY'}</dd>
              <dt>账套状态</dt><dd><span className="erp-badge is-success">正常</span></dd>
              <dt>更新时间</dt><dd>{dateTime(company.updated_at)}</dd>
            </dl>
            <div className="erp-divider" />
            <div className="erp-row" style={{ gap: 8 }}>
              <Button size="sm" icon="calendar" onClick={() => navigate('periods')}>会计期间</Button>
              <Button size="sm" icon="hard-drive" onClick={() => navigate('storage')}>数据存储</Button>
              <Button size="sm" icon="database" onClick={() => navigate('backup')}>备份恢复</Button>
            </div>
          </Section>
          <Section title="账套概览" icon="layers">
            <div className="erp-grid-2">
              <div><div className="erp-kpi-label">凭证</div><div className="erp-kpi-value" style={{ fontSize: 18 }}>{bootstrap.counts.vouchers || 0}</div></div>
              <div><div className="erp-kpi-label">客户 / 供应商</div><div className="erp-kpi-value" style={{ fontSize: 18 }}>{(bootstrap.counts.customers || 0) + ' / ' + (bootstrap.counts.suppliers || 0)}</div></div>
              <div><div className="erp-kpi-label">物料</div><div className="erp-kpi-value" style={{ fontSize: 18 }}>{bootstrap.counts.materials || 0}</div></div>
              <div><div className="erp-kpi-label">固定资产</div><div className="erp-kpi-value" style={{ fontSize: 18 }}>{bootstrap.counts.assets || 0}</div></div>
            </div>
            <div className="erp-divider" />
            <div className="erp-small erp-muted">数据库：{bootstrap.storage ? bootstrap.storage.dbPath : '—'}</div>
          </Section>
        </div>
      </div>
    </div>
  )
}
