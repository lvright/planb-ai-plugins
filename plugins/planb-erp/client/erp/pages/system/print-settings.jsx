/**
 * 打印设置（系统设置）：配置全局打印的 Logo、公司抬头、信息项与页脚。
 *
 * 设置按账套保存在宿主 app_meta；公司名称 / 地址 / 电话等留空时回退到「公司信息」档案，
 * 因此只需维护一套工商资料。页面右侧实时预览纸面抬头，保存后财务、单据、凭证与报表打印立即生效。
 */
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { api } from '../../api.js'
import { useErp, useQuery } from '../../hooks.js'
import {
  Badge, Button, Checkbox, ErrorBlock, Field, FormGrid, Input, LoadingBlock, PageHeader, Section, Switch, Textarea,
} from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import {
  DEFAULT_PRINT_SETTINGS, PRINT_LOGO_ACCEPT, buildPrintBrand, brandHasContent, logoFromFile,
  PrintBrandHeader, PrintFooterNote,
} from '../../print-brand.jsx'

const BOOLEAN_KEYS = [
  'show_logo', 'show_company', 'show_company_name', 'show_address', 'show_phone',
  'show_tax_no', 'show_bank', 'show_email', 'show_website',
]
const TEXT_KEYS = ['company_name', 'address', 'phone', 'tax_no', 'bank_name', 'bank_account', 'email', 'website', 'footer_text', 'logo_name']

const INFO_ROWS = [
  { showKey: 'show_address', valueKey: 'address', label: '公司地址', profileKey: 'address', span: 2, placeholder: '留空使用公司信息中的注册地址' },
  { showKey: 'show_phone', valueKey: 'phone', label: '联系电话', profileKey: 'phone', placeholder: '留空使用公司信息中的联系电话' },
  { showKey: 'show_tax_no', valueKey: 'tax_no', label: '纳税人识别号', profileKey: 'tax_no', placeholder: '留空使用公司信息中的税号' },
  { showKey: 'show_bank', valueKey: 'bank_name', label: '开户银行', profileKey: 'bank_name', placeholder: '留空使用公司信息中的开户银行' },
  { showKey: 'show_bank', valueKey: 'bank_account', label: '银行账号', profileKey: 'bank_account', placeholder: '留空使用公司信息中的银行账号' },
  { showKey: 'show_email', valueKey: 'email', label: '电子邮箱', profileKey: '', placeholder: '如 sales@example.com；留空不显示' },
  { showKey: 'show_website', valueKey: 'website', label: '公司网址', profileKey: '', span: 2, placeholder: '如 https://www.example.com；留空不显示' },
]

const PREVIEW_META = ['单据编号：SO-2026-0001', '单据日期：2026-12-18', '客户：示例客户有限公司']

function draftOf(source) {
  const data = source && typeof source === 'object' ? source : {}
  const next = { logo: '', logo_name: '' }
  for (const key of [...BOOLEAN_KEYS, ...TEXT_KEYS]) {
    if (key === 'logo_name') continue
    next[key] = key.startsWith('show_') ? (typeof data[key] === 'boolean' ? data[key] : DEFAULT_PRINT_SETTINGS[key]) : String(data[key] === undefined || data[key] === null ? '' : data[key])
  }
  next.logo = String(data.logo || '')
  next.logo_name = String(data.logo_name || '')
  return next
}

function payloadOf(draft) {
  const payload = {}
  for (const key of [...BOOLEAN_KEYS, ...TEXT_KEYS]) payload[key] = draft[key]
  payload.logo = draft.logo || ''
  return payload
}

function signatureOf(draft) {
  const payload = payloadOf(draft)
  return JSON.stringify(payload)
}

export default function PrintSettingsPage() {
  const { bootstrap, toast, navigate, can, refreshBootstrap } = useErp()
  const query = useQuery('/print-settings')
  const data = query.data || null
  const serverSettings = data && data.settings ? data.settings : null
  const company = (data && data.company) || (bootstrap && bootstrap.company) || {}
  const canEdit = typeof can === 'function' ? Boolean(can('system.manage')) : false

  const [draft, setDraft] = useState(null)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState('')
  const fileRef = useRef(null)

  useEffect(() => {
    if (serverSettings) setDraft(draftOf(serverSettings))
  }, [serverSettings])

  const previewBrand = useMemo(() => buildPrintBrand(company, draft || serverSettings || undefined, { fallbackName: company.name || company.short_name || '' }), [company, draft, serverSettings])
  const dirty = Boolean(draft && serverSettings) && signatureOf(draft) !== signatureOf(serverSettings)
  const updatedText = serverSettings && serverSettings.updated_at
    ? '最后保存 ' + serverSettings.updated_at + (serverSettings.updated_by ? ' · ' + serverSettings.updated_by : '')
    : '尚未自定义，当前使用默认显示规则'

  const patch = (key, value) => {
    if (!canEdit || !draft) return
    setDraft((prev) => (prev ? { ...prev, [key]: value } : prev))
  }

  const chooseLogo = () => {
    if (!canEdit || uploading) return
    setUploadError('')
    if (fileRef.current) {
      fileRef.current.value = ''
      fileRef.current.click()
    }
  }

  const onLogoFile = async (event) => {
    const file = event.target.files && event.target.files[0]
    if (!file) return
    setUploading(true)
    setUploadError('')
    try {
      const result = await logoFromFile(file)
      setDraft((prev) => (prev ? { ...prev, logo: result.logo, logo_name: result.logo_name, show_logo: true } : prev))
      toast('Logo 已读取，保存后生效', 'success')
    } catch (error) {
      const message = error && error.message ? error.message : '读取 Logo 失败'
      setUploadError(message)
      toast(message, 'danger')
    } finally {
      setUploading(false)
    }
  }

  const removeLogo = () => {
    if (!canEdit) return
    setUploadError('')
    setDraft((prev) => (prev ? { ...prev, logo: '', logo_name: '' } : prev))
  }

  const resetDisplay = () => {
    if (!canEdit || !draft) return
    setDraft((prev) => ({
      ...draftOf({ ...DEFAULT_PRINT_SETTINGS, logo: prev.logo, logo_name: prev.logo_name }),
      logo: prev.logo,
      logo_name: prev.logo_name,
    }))
    toast('已恢复默认显示项，保存后生效', 'info')
  }

  const save = async () => {
    if (!draft || saving) return
    if (!canEdit) {
      toast('仅系统管理员可修改打印设置', 'warning')
      return
    }
    setSaving(true)
    try {
      const result = await api.put('/print-settings', payloadOf(draft))
      const saved = result && result.settings ? result.settings : null
      if (saved) setDraft(draftOf(saved))
      toast('打印设置已保存，单据、凭证与报表打印将使用新抬头', 'success')
      refreshBootstrap()
      query.reload()
    } catch (error) {
      const message = error && error.message ? String(error.message).trim() : '保存失败'
      if (/权限|403|系统设置/.test(message)) toast('仅系统管理员可修改打印设置：' + message, 'danger')
      else toast('保存打印设置失败：' + message, 'danger')
    } finally {
      setSaving(false)
    }
  }

  const header = (
    <PageHeader
      title="打印设置"
      subtitle="统一配置打印纸面的 Logo、公司抬头、联系信息与页脚；保存后财务、单据、凭证与报表打印同步生效。"
      actions={(
        <>
          <Button icon="building" onClick={() => navigate('company')}>公司信息</Button>
          <Button icon="refresh" onClick={() => { if (dirty) { toast('当前有未保存的修改，已忽略刷新', 'warning'); return } query.reload() }}>刷新</Button>
          <Button icon="save" variant="primary" onClick={save} busy={saving} disabled={!canEdit || !dirty || uploading}>保存打印设置</Button>
        </>
      )}
    />
  )

  if (query.error && !data) {
    return <div>{header}<ErrorBlock error={query.error} title="读取打印设置失败" onRetry={() => query.reload()} /></div>
  }
  if (!draft || !serverSettings) {
    return <div>{header}<LoadingBlock label="正在读取打印设置…" rows={5} /></div>
  }

  const companyDisabled = !canEdit || !draft.show_company
  const profileText = (key, fallback) => {
    const value = company && company[key] ? String(company[key]) : ''
    return value || fallback || '未填写'
  }

  return (
    <div className="erp-print-settings-page">
      {header}
      {!canEdit ? (
        <div className="erp-warning-box is-warn" style={{ marginBottom: 12 }}>
          <Icon name="lock" size={14} />
          <span>当前角色没有「系统设置」修改权限，打印设置仅可查看；请联系系统管理员调整。</span>
        </div>
      ) : null}
      <div className="erp-print-settings-meta">
        <span><Icon name="info" size={13} /> 公司资料来自「公司信息」，此处留空即自动引用；填写后仅覆盖打印内容，不修改公司档案。</span>
        <Badge tone={dirty ? 'amber' : 'neutral'}>{dirty ? '有未保存修改' : '已与账套同步'}</Badge>
      </div>
      <div className="erp-print-settings-layout">
        <div className="erp-print-settings-main">
          <Section title="Logo 与显示开关" icon="printer">
            <div className="erp-print-settings-toggles">
              <Switch checked={Boolean(draft.show_logo)} onChange={(value) => patch('show_logo', value)} disabled={!canEdit} label="打印时显示 Logo" />
              <Switch checked={Boolean(draft.show_company)} onChange={(value) => patch('show_company', value)} disabled={!canEdit} label="打印时显示公司抬头与信息" />
            </div>
            <div className="erp-print-logo-row">
              <div className={'erp-print-logo-box' + (draft.logo ? ' has-logo' : '')}>
                {draft.logo ? (
                  <img src={draft.logo} alt={draft.logo_name || '公司 Logo'} />
                ) : (
                  <div className="erp-print-logo-empty">
                    <Icon name="printer" size={22} />
                    <span>尚未上传 Logo</span>
                  </div>
                )}
              </div>
              <div className="erp-print-logo-actions">
                <div className="erp-row" style={{ gap: 6, flexWrap: 'wrap' }}>
                  <Button size="sm" icon="upload" onClick={chooseLogo} disabled={!canEdit || uploading} busy={uploading}>{draft.logo ? '更换 Logo' : '上传 Logo'}</Button>
                  {draft.logo ? <Button size="sm" variant="ghost" icon="trash" onClick={removeLogo} disabled={!canEdit || uploading}>移除 Logo</Button> : null}
                </div>
                <div className="erp-small erp-muted">
                  支持 PNG / JPG / WebP / GIF / SVG，原始文件不超过 2 MB；位图会自动压缩到 600×240 以内，透明底 PNG 效果最佳。
                </div>
                {draft.logo_name ? <div className="erp-print-logo-file"><Icon name="check" size={12} /> {draft.logo_name}</div> : null}
                {uploadError ? <div className="erp-print-logo-error"><Icon name="alert-circle" size={12} /> {uploadError}</div> : null}
                {!draft.show_logo && draft.logo ? <div className="erp-small erp-muted">当前已关闭「打印时显示 Logo」，图片会保留，重新开启后生效。</div> : null}
              </div>
              <input ref={fileRef} type="file" accept={PRINT_LOGO_ACCEPT} className="erp-print-logo-input" onChange={onLogoFile} aria-label="选择 Logo 图片" />
            </div>
          </Section>

          <Section title="公司抬头与信息项" icon="building"
            extra={(
              <div className="erp-row" style={{ gap: 8 }}>
                <Checkbox checked={Boolean(draft.show_company_name)} disabled={companyDisabled} onChange={(checked) => patch('show_company_name', checked)}>显示公司名称</Checkbox>
                <Button size="xs" variant="ghost" icon="refresh" onClick={resetDisplay} disabled={!canEdit}>恢复默认显示</Button>
              </div>
            )}>
            <FormGrid columns={2}>
              <Field label="打印抬头名称" span={2} hint={'留空使用公司信息：' + (company.name || company.short_name || '未填写') + '；仅覆盖打印抬头，不修改公司档案。'}>
                <Input value={draft.company_name} disabled={companyDisabled} maxLength={80} placeholder={company.name || company.short_name || '例如：深圳启明精密制造有限公司'} onChange={(event) => patch('company_name', event.target.value)} />
              </Field>
            </FormGrid>
            <div className="erp-print-info-list">
              {INFO_ROWS.map((row) => {
                const profileValue = row.profileKey ? (company && company[row.profileKey] ? String(company[row.profileKey]) : '') : ''
                const hint = profileValue ? '公司信息：' + profileValue : '公司信息中未填写，可在此补充打印专用内容。'
                return (
                  <div className={'erp-print-info-row' + (row.span === 2 ? ' is-span-2' : '')} key={row.valueKey}>
                    <div className="erp-print-info-row-head">
                      <Checkbox checked={Boolean(draft[row.showKey])} disabled={companyDisabled} onChange={(checked) => patch(row.showKey, checked)}>{row.label}</Checkbox>
                    </div>
                    <Input value={draft[row.valueKey]} disabled={companyDisabled} maxLength={160} placeholder={row.placeholder} onChange={(event) => patch(row.valueKey, event.target.value)} />
                    <div className="erp-print-info-row-hint">{hint}</div>
                  </div>
                )
              })}
            </div>
            {!draft.show_company ? (
              <div className="erp-warning-box is-warn" style={{ marginTop: 10 }}>
                <Icon name="info" size={14} />
                <span>已关闭「显示公司抬头与信息」，打印纸面将只保留业务标题与表格；如需显示公司资料请重新开启。</span>
              </div>
            ) : null}
          </Section>

          <Section title="打印页脚" icon="file-text">
            <Field label="页脚说明（可选）" hint="显示在财务报表、单据套打、凭证、经营报表与生产检验纸面底部；留空时各纸面使用自己的默认说明。">
              <Textarea value={draft.footer_text} disabled={!canEdit} rows={2} maxLength={240} placeholder="例如：本单据经双方签字盖章后生效，如有疑问请联系销售部。" onChange={(event) => patch('footer_text', event.target.value)} />
            </Field>
            <div className="erp-print-settings-foot-row">
              <span className="erp-small erp-muted">{updatedText}</span>
              <div className="erp-row" style={{ gap: 6 }}>
                <Button size="sm" variant="ghost" onClick={resetDisplay} disabled={!canEdit || !dirty}>恢复默认显示</Button>
                <Button size="sm" variant="primary" icon="save" onClick={save} busy={saving} disabled={!canEdit || !dirty || uploading}>保存打印设置</Button>
              </div>
            </div>
          </Section>

          <Section title="应用范围与边界" icon="layers">
            <div className="erp-print-scope">
              <div><b>财务报表</b><span>资产负债表、利润表、现金流量表、科目余额表、总账 / 明细账、应收应付对账单与账龄、税务 / 成本 / 工资 / 资产 / 增值税报表、日记账与余额调节表，以及列表页打印。</span></div>
              <div><b>单据与凭证</b><span>销售 / 采购订单、出入库、发票、退货、收付款、库存单据、生产工单的套打纸面；记账凭证打印与详情预览。</span></div>
              <div><b>经营与质量报表</b><span>销售 / 采购 / 库存 / 生产 / 利润 / 现金 / 运营分析、合并报表，以及工单、盘点、检验报告、8D、物料单据、工程变更等 PrintSheet 纸面。</span></div>
              <div><b>不在范围内</b><span>条码 / 库位标签按标签版式打印，不套用公司抬头；财务 Excel 导出保留标题、编制单位与表格格式，但不嵌入 Logo 图片。</span></div>
            </div>
          </Section>
        </div>

        <div className="erp-print-settings-side">
          <div className="erp-print-preview-card">
            <div className="erp-print-preview-head">
              <div>
                <div className="erp-print-preview-title">打印效果预览</div>
                <div className="erp-print-preview-sub">实时预览，保存后对所有纸面生效</div>
              </div>
              <Badge tone="accent">A4 纸面</Badge>
            </div>
            <div className="erp-print-preview-sheet">
              {brandHasContent(previewBrand) ? (
                <PrintBrandHeader brand={previewBrand} variant="finance" />
              ) : (
                <div className="erp-print-preview-empty">当前关闭了 Logo 与公司信息，纸面将直接从业务标题开始。</div>
              )}
              <div className="erp-print-preview-doc-title">销 售 订 单</div>
              <div className="erp-print-preview-meta">
                {PREVIEW_META.map((item) => <span key={item}>{item}</span>)}
              </div>
              <div className="erp-print-preview-table">
                <div className="erp-print-preview-tr is-head"><span>物料名称</span><span>数量</span><span>金额</span></div>
                <div className="erp-print-preview-tr"><span>控制主板</span><span>120</span><span>¥ 21,600.00</span></div>
                <div className="erp-print-preview-tr"><span>MCU 芯片</span><span>500</span><span>¥ 8,750.00</span></div>
                <div className="erp-print-preview-tr is-total"><span>合计</span><span>620</span><span>¥ 30,350.00</span></div>
              </div>
              <PrintFooterNote brand={previewBrand} className="erp-print-preview-footer" />
              <div className="erp-print-preview-printtime">打印时间：2026-12-18 10:00　·　第 1 页 / 共 1 页</div>
            </div>
            <div className="erp-small erp-muted" style={{ marginTop: 8 }}>
              Logo 会保持原始宽高比，最大高度约 46px；公司信息自动换行。若纸面较窄（如 A5 套打），过长的地址会换行显示。
            </div>
          </div>

          <Section title="当前公司档案" icon="building">
            <dl className="erp-desc erp-print-company-desc">
              <dt>公司全称</dt><dd>{company.name || '未填写'}</dd>
              <dt>公司简称</dt><dd>{company.short_name || '未填写'}</dd>
              <dt>地址</dt><dd>{company.address || '未填写'}</dd>
              <dt>电话</dt><dd>{company.phone || '未填写'}</dd>
              <dt>税号</dt><dd>{company.tax_no || '未填写'}</dd>
              <dt>开户行 / 账号</dt><dd>{company.bank_name || '未填写'}{company.bank_account ? ' / ' + company.bank_account : ''}</dd>
            </dl>
            <div style={{ marginTop: 10 }}>
              <Button size="sm" icon="edit" onClick={() => navigate('company')}>去修改公司信息</Button>
            </div>
          </Section>
        </div>
      </div>
    </div>
  )
}
