/**
 * 业财一体看板：按会计期间对比业务发生额与总账发生额，呈现勾稽差异、主业务链与未生成凭证单据。
 *
 * 数据来自 GET /business-finance/overview；后端未就绪时返回 building:true，页面只显示建设中空态。
 * 勾稽明细（科目发生额）收进抽屉下钻，口径与链路说明固定在页尾，避免把多层表格堆在首屏。
 */
import React, { useEffect, useMemo, useState } from 'react'
import { useErp, useQuery } from '../../hooks.js'
import { Icon } from '../../icons.jsx'
import {
  Badge, Button, DataTable, DescriptionColumns, Drawer, EmptyState, ErrorBlock, Kpi,
  LoadingBlock, PageHeader, RowActions, Section, Select, Toolbar,
} from '../../ui.jsx'
import { dateTime, isNum, money, pctRaw, qty } from '../../format.js'
import { PAGES } from '../../nav.js'

/** 主业务链环节状态：图标 + 颜色一起表达，避免只靠颜色区分。 */
const STEP_STATUS = {
  ok: { label: '已生成凭证', short: '已生成', color: 'var(--success)', icon: 'check-circle' },
  warn: { label: '存在差异', short: '有差异', color: 'var(--amber)', icon: 'alert-triangle' },
  empty: { label: '本期无业务', short: '无业务', color: 'var(--ink-4)', icon: 'minus' },
}

const LINK_GUIDE = [
  '销售：报价 / 合同 → 销售订单 → 发货通知 → 销售出库 → 销售发票 → 应收 → 收款，出库结转销售成本、发票生成应收凭证，最终进入利润表与资产负债表。',
  '采购：采购申请 → 采购订单 → 采购入库 → 采购发票 → 应付 → 付款，入库生成存货凭证、发票生成应付凭证，最终进入资产负债表与成本。',
  '库存与生产：其他出入库、调拨、盘点按成本价记存货凭证；生产工单领料、报工与完工入库归集材料与人工成本，结转库存商品后进入报表。',
  '工资与资产：工资计提 / 发放按费用与应付职工薪酬科目生成凭证，固定资产折旧按使用部门计入费用与累计折旧，最终进入利润表与资产负债表。',
  '金额缺失排查：先看「未生成凭证单据」清单确认单据是否已审核过账，再看「勾稽明细」核对总账科目发生额；仍缺金额时检查物料参考成本、工单成本与工资计提数据是否维护。',
]

function round2(value) {
  return Math.round((Number(value) || 0) * 100) / 100
}

/** 期间下拉：/bootstrap 的期间行只有 year / month，这里补出统一 period 值并标出已结账。 */
function periodsOf(bootstrap) {
  const rows = bootstrap && Array.isArray(bootstrap.periods) ? bootstrap.periods : []
  return rows
    .filter((row) => row && row.year !== undefined && row.month !== undefined)
    .map((row) => ({
      value: String(row.year) + '-' + String(row.month).padStart(2, '0'),
      label: row.year + ' 年 ' + row.month + ' 月' + (row.status === 'closed' ? '（已结账）' : ''),
      status: row.status,
    }))
}

function countOf(value, fallback) {
  return isNum(value) ? Number(value) : fallback
}

function statusMetaOf(status) {
  if (status === 'ok') return { label: '一致', tone: 'success' }
  if (status === 'warn') return { label: '差异', tone: 'amber' }
  return { label: String(status || '未知'), tone: 'neutral' }
}

function accountsOf(row) {
  return row && Array.isArray(row.accounts) ? row.accounts : []
}

/** 差异优先取后端字段；缺失时按业务口径与总账金额现算，金额统一两位小数。 */
function differenceOf(row) {
  if (row && isNum(row.difference)) return round2(Number(row.difference))
  return round2((Number(row && row.business_amount) || 0) - (Number(row && row.gl_amount) || 0))
}

function StepChip(props) {
  const { step, onOpen } = props
  const meta = STEP_STATUS[step.status] || STEP_STATUS.empty
  const count = Number(step.count) || 0
  const amount = Number(step.amount) || 0
  const canOpen = Boolean(step.page)
  const title = [step.label || '业务步骤', meta.label, qty(count, 0) + ' 笔', money(amount)].join(' · ')
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      disabled={!canOpen}
      onClick={() => onOpen(step.page)}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 6, height: 28, padding: '0 9px',
        border: '1px solid var(--line)', borderRadius: 7, background: 'var(--surface)',
        color: 'var(--ink-2)', cursor: canOpen ? 'pointer' : 'default',
        opacity: step.status === 'empty' ? 0.66 : 1, whiteSpace: 'nowrap',
      }}
    >
      <Icon name={meta.icon} size={11} style={{ color: meta.color }} />
      <span style={{ fontSize: 11.5, fontWeight: 550 }}>{step.label || '业务步骤'}</span>
      <span className="erp-small erp-num" style={{ color: 'var(--ink-3)' }}>{qty(count, 0)} 笔</span>
      <span className="erp-small erp-num" style={{ color: 'var(--ink-3)' }}>{money(amount)}</span>
      <span className="erp-small" style={{ color: meta.color }}>{meta.short}</span>
    </button>
  )
}

function ChainRow(props) {
  const { chain, onOpen } = props
  const steps = Array.isArray(chain.steps) ? chain.steps.filter(Boolean) : []
  const active = steps.filter((step) => step.status !== 'empty').length
  const hasWarn = steps.some((step) => step.status === 'warn')
  return (
    <div style={{ border: '1px solid var(--line)', borderRadius: 9, padding: '9px 11px', background: 'var(--surface-muted)' }}>
      <div className="erp-row is-between">
        <div className="erp-row" style={{ gap: 7 }}>
          <b style={{ fontSize: 12 }}>{chain.label || '业务链'}</b>
          {hasWarn ? <Badge tone="amber">有差异</Badge> : null}
        </div>
        <span className="erp-small erp-muted">
          {steps.length ? active + ' / ' + steps.length + ' 个环节有业务' : '暂无环节'}
        </span>
      </div>
      {steps.length ? (
        <div className="erp-row" style={{ gap: 6, marginTop: 8 }}>
          {steps.map((step, index) => (
            <React.Fragment key={step.key || index}>
              {index > 0 ? <Icon name="chevron-right" size={11} style={{ color: 'var(--ink-4)' }} /> : null}
              <StepChip step={step} onOpen={onOpen} />
            </React.Fragment>
          ))}
        </div>
      ) : (
        <div className="erp-small erp-muted" style={{ marginTop: 6 }}>该业务链本期没有业务单据。</div>
      )}
    </div>
  )
}

/** 勾稽明细抽屉：单条勾稽项的业务 / 总账金额、口径说明与科目发生额下钻。 */
export function ReconciliationDrawer(props) {
  const { row, onClose, onOpenPage } = props
  const accounts = accountsOf(row)
  const status = statusMetaOf(row.status)
  const difference = differenceOf(row)
  const over = Math.abs(difference) > 0.01
  const pageLabel = row.business_page && PAGES[row.business_page] ? PAGES[row.business_page].label : '—'
  return (
    <Drawer
      open
      title={'勾稽明细 · ' + (row.label || '未命名项目')}
      subtitle={[row.group, status.label, row.voucher_source ? '凭证来源：' + row.voucher_source : ''].filter(Boolean).join(' · ')}
      onClose={onClose}
      footer={row.business_page ? (
        <Button icon="external-link" variant="primary" onClick={onOpenPage}>打开业务单据</Button>
      ) : null}
    >
      <DescriptionColumns items={[
        { label: '业务口径金额', value: money(row.business_amount) },
        { label: '总账金额', value: money(row.gl_amount) },
        {
          label: '差异',
          value: (
            <span className="erp-num" style={{ color: over ? 'var(--danger)' : 'var(--ink-2)', fontWeight: over ? 600 : 400 }}>
              {money(difference, { sign: difference > 0 })}
            </span>
          ),
        },
        { label: '状态', value: <Badge tone={status.tone} dot>{status.label}</Badge> },
        { label: '凭证来源', value: row.voucher_source || '—' },
        { label: '业务页面', value: pageLabel },
      ]} />
      {row.detail ? (
        <div className="erp-warning-box is-info" style={{ marginTop: 12 }}>
          <Icon name="info" size={14} />
          <span>{row.detail}</span>
        </div>
      ) : null}
      <div style={{ marginTop: 14 }}>
        <Section title="科目明细" icon="book" flush extra={<span className="erp-small erp-muted">共 {accounts.length} 个科目</span>}>
          {accounts.length ? (
            <DataTable
              dense
              rows={accounts}
              rowKey={(item, index) => String((item && item.code) || 'account') + '-' + index}
              selectable={false}
              filterable={false}
              columns={[
                { key: 'code', title: '科目编码', width: 110 },
                { key: 'name', title: '科目名称', width: 190 },
                { key: 'amount', title: '发生额', align: 'right', width: 130, render: (item) => money(item.amount) },
              ]}
              emptyTitle="没有科目明细"
            />
          ) : (
            <div className="erp-small erp-muted" style={{ padding: '6px 2px' }}>
              该勾稽项没有返回科目发生额，差异可能来自未过账凭证或业务单据尚未生成凭证。
            </div>
          )}
        </Section>
      </div>
    </Drawer>
  )
}

export default function BusinessFinancePage() {
  const { bootstrap, currentPeriod, navigate, toast } = useErp()
  const periods = useMemo(() => periodsOf(bootstrap), [bootstrap])
  const [periodSetting, setPeriodSetting] = useState(currentPeriod || '')
  const [selected, setSelected] = useState(null)
  // 顶栏切换期间后同步页面期间，避免两个期间入口展示不同数据
  useEffect(() => { setPeriodSetting(currentPeriod || '') }, [currentPeriod])
  const targetPeriod = useMemo(() => {
    if (!periods.length) return currentPeriod || ''
    const matched = periods.find((item) => item.value === periodSetting)
    if (matched) return matched.value
    const current = periods.find((item) => item.value === currentPeriod)
    return current ? current.value : periods[0].value
  }, [periods, periodSetting, currentPeriod])
  const query = useQuery('/business-finance/overview', { period: targetPeriod }, { enabled: Boolean(targetPeriod) })
  const data = query.data || null
  const loading = query.loading && !data
  const closed = Boolean((periods.find((item) => item.value === targetPeriod) || {}).status === 'closed')

  const reconciliations = data && Array.isArray(data.reconciliations) ? data.reconciliations : []
  const chains = data && Array.isArray(data.chains) ? data.chains.filter(Boolean) : []
  const unposted = data && Array.isArray(data.unposted) ? data.unposted.filter(Boolean) : []
  const notes = data && Array.isArray(data.notes) ? data.notes.filter((item) => String(item || '').trim()) : []
  const summary = (data && data.summary) || {}
  const reconciliationCount = countOf(summary.reconciliation_count, reconciliations.length)
  const okCount = countOf(summary.ok_count, reconciliations.filter((row) => row.status === 'ok').length)
  const warnCount = countOf(summary.warn_count, reconciliations.filter((row) => row.status === 'warn').length)
  const unpostedCount = countOf(
    summary.unposted_count,
    unposted.reduce((sum, item) => sum + (Number(item.count) || 0), 0),
  )
  const coverage = isNum(summary.coverage_percent)
    ? Number(summary.coverage_percent)
    : (reconciliationCount > 0 ? round2(okCount / reconciliationCount * 100) : null)
  const unpostedAmount = round2(unposted.reduce((sum, item) => sum + (Number(item.amount) || 0), 0))
  const groupCount = new Set(reconciliations.map((row) => row.group).filter(Boolean)).size
  const hasAnything = Boolean(reconciliations.length || chains.length || unposted.length)

  const openPage = (page) => {
    const target = String(page || '')
    if (!target) {
      toast('该业务链路没有配置跳转页面', 'warning')
      return
    }
    if (!PAGES[target]) {
      toast('未找到对应的业务页面：' + target, 'warning')
      return
    }
    navigate(target)
  }

  const header = (
    <PageHeader
      title="业财一体"
      subtitle="业务发生额与总账勾稽，业务单据自动生成凭证"
      actions={(
        <Button icon="refresh" onClick={() => query.reload()} busy={query.loading} disabled={!targetPeriod}>刷新</Button>
      )}
    />
  )

  if (!periods.length) {
    return (
      <div>
        {header}
        <EmptyState
          icon="calendar"
          title="尚未设置会计期间"
          description="请先在系统设置 · 会计期间中创建期间，再查看业财勾稽结果。"
        />
      </div>
    )
  }

  const reconciliationColumns = [
    { key: 'group', title: '分组', width: 88, render: (row) => row.group || '—' },
    {
      key: 'label', title: '勾稽项目', width: 190,
      render: (row) => <span style={{ fontWeight: 550 }}>{row.label || '—'}</span>,
    },
    { key: 'business_amount', title: '业务口径金额', align: 'right', width: 128, render: (row) => money(row.business_amount) },
    { key: 'gl_amount', title: '总账金额', align: 'right', width: 120, render: (row) => money(row.gl_amount) },
    {
      key: 'difference', title: '差异', align: 'right', width: 110,
      render: (row) => {
        const difference = differenceOf(row)
        const over = Math.abs(difference) > 0.01
        return (
          <span className="erp-num" style={{ color: over ? 'var(--danger)' : 'var(--ink-3)', fontWeight: over ? 600 : 400 }}>
            {money(difference, { sign: difference > 0 })}
          </span>
        )
      },
    },
    {
      key: 'status', title: '状态', align: 'center', width: 76,
      render: (row) => {
        const status = statusMetaOf(row.status)
        return <Badge tone={status.tone} dot>{status.label}</Badge>
      },
    },
    {
      key: 'detail', title: '口径说明', width: 250,
      render: (row) => <span className="erp-small erp-muted">{row.detail || '—'}</span>,
    },
    {
      key: 'row_actions', title: '操作', width: 130, sticky: 'right',
      render: (row) => {
        const accounts = accountsOf(row)
        return (
          <div onClick={(event) => event.stopPropagation()}>
            <RowActions items={[
              { key: 'business', text: '业务单据', disabled: !row.business_page, onClick: () => openPage(row.business_page) },
              { key: 'accounts', text: '科目明细', disabled: !accounts.length, onClick: () => setSelected(row) },
            ]} />
          </div>
        )
      },
    },
  ]

  const unpostedColumns = [
    {
      key: 'label', title: '单据类型', width: 180,
      render: (row) => <span style={{ fontWeight: 550 }}>{row.label || row.key || '—'}</span>,
    },
    { key: 'count', title: '数量', align: 'right', width: 76, render: (row) => <span className="erp-num">{qty(row.count, 0)} 张</span> },
    { key: 'amount', title: '涉及金额', align: 'right', width: 128, render: (row) => <span className="erp-num">{money(row.amount)}</span> },
    {
      key: 'hint', title: '提示', width: 300,
      render: (row) => <span className="erp-small erp-muted">{row.hint || '业务单据尚未生成凭证，请确认是否已审核过账。'}</span>,
    },
    {
      key: 'row_actions', title: '操作', width: 96, sticky: 'right',
      render: (row) => (
        <Button size="xs" icon="arrow-right" onClick={() => openPage(row.page)} disabled={!row.page}>去处理</Button>
      ),
    },
  ]

  return (
    <div>
      {header}

      <Toolbar
        left={(
          <>
            <span className="erp-toolbar-label">会计期间</span>
            <Select value={targetPeriod} onChange={(event) => setPeriodSetting(event.target.value)} options={periods} size="sm" ariaLabel="会计期间" />
            <Badge tone={closed ? 'neutral' : 'success'} dot>{closed ? '已结账' : '开放期间'}</Badge>
          </>
        )}
        right={(
          <span className="erp-small erp-muted">
            {query.loading ? '正在刷新勾稽数据…' : data && data.generated_at ? '数据生成于 ' + dateTime(data.generated_at) : '金额单位：元'}
          </span>
        )}
      />

      {query.error ? <ErrorBlock title="业财勾稽数据加载失败" error={query.error} onRetry={() => query.reload()} /> : null}

      {loading ? <LoadingBlock label="正在汇总业务与总账勾稽数据…" rows={7} /> : null}

      {!loading && !query.error && data && data.building ? (
        <EmptyState
          icon="link"
          title="业财一体看板建设中"
          description={data.message || '后端勾稽服务尚未就绪，完成后将展示销售、采购、库存、生产、工资与资产的对账结果。'}
          action={<Button icon="refresh" onClick={() => query.reload()}>重新检查</Button>}
        />
      ) : null}

      {!loading && !query.error && data && !data.building && !hasAnything ? (
        <EmptyState
          icon="archive"
          title="本期没有可勾稽的业务"
          description="所选期间没有业务单据或已过账凭证，可切换期间后再看。"
          action={<Button icon="refresh" onClick={() => query.reload()}>重新查询</Button>}
        />
      ) : null}

      {!loading && !query.error && data && !data.building && hasAnything ? (
        <>
          <div className="erp-grid-4" style={{ marginBottom: 12 }}>
            <Kpi
              label="业财一致率"
              value={coverage === null ? '—' : pctRaw(coverage)}
              icon="check-circle"
              tone="accent"
              foot={<span>一致 {qty(okCount, 0)} 项 · 差异 {qty(warnCount, 0)} 项</span>}
            />
            <Kpi
              label="勾稽项"
              value={qty(reconciliationCount, 0)}
              icon="link"
              foot={<span>覆盖 {qty(groupCount, 0)} 类业务</span>}
            />
            <Kpi
              label="差异项"
              value={qty(warnCount, 0)}
              icon="alert-triangle"
              tone={warnCount > 0 ? 'warn' : undefined}
              foot={<span>{warnCount > 0 ? '差异超过 0.01 元需处理' : '本期勾稽全部一致'}</span>}
            />
            <Kpi
              label="未生成凭证单据"
              value={qty(unpostedCount, 0)}
              icon="receipt"
              tone={unpostedCount > 0 ? 'warn' : undefined}
              foot={<span>涉及金额 {money(unpostedAmount)}</span>}
            />
          </div>

          {warnCount > 0 ? (
            <div className="erp-warning-box is-warn" style={{ marginBottom: 12 }}>
              <Icon name="alert-triangle" size={14} />
              <span>本期有 {qty(warnCount, 0)} 项勾稽差异（差异超过 0.01 元），请先核对未生成凭证单据，再展开勾稽明细核对科目发生额。</span>
            </div>
          ) : null}

          <Section
            title="勾稽结果"
            icon="scale"
            flush
            extra={<span className="erp-small erp-muted">点击行或「科目明细」查看科目发生额</span>}
            style={{ marginBottom: 12 }}
          >
            <DataTable
              dense
              rows={reconciliations}
              rowKey={(row, index) => String((row && row.key) || 'reconciliation') + '-' + index}
              columns={reconciliationColumns}
              onRowClick={(row) => setSelected(row)}
              selectable={false}
              filterable={false}
              emptyTitle="本期没有勾稽数据"
              emptyDescription="该期间业务单据尚未审核过账，或后端未返回勾稽项目。"
            />
          </Section>

          <Section
            title="主业务链"
            icon="link"
            extra={<span className="erp-small erp-muted">点击业务步骤进入对应单据页面</span>}
            style={{ marginBottom: 12 }}
          >
            {chains.length ? (
              <div style={{ display: 'grid', gap: 8 }}>
                {chains.map((chain, index) => (
                  <ChainRow key={chain.key || index} chain={chain} onOpen={openPage} />
                ))}
              </div>
            ) : (
              <div className="erp-small erp-muted">后端未返回主业务链，暂无可展示的链路环节。</div>
            )}
          </Section>

          <Section
            title="未生成凭证单据"
            icon="file-text"
            flush
            extra={unposted.length
              ? <Badge tone="amber">{qty(unpostedCount, 0)} 张待生成</Badge>
              : <Badge tone="success" dot>全部已生成</Badge>}
            style={{ marginBottom: 12 }}
          >
            {unposted.length ? (
              <DataTable
                dense
                rows={unposted}
                rowKey={(row, index) => String((row && row.key) || 'unposted') + '-' + index}
                columns={unpostedColumns}
                selectable={false}
                filterable={false}
              />
            ) : (
              <div className="erp-row" style={{ gap: 8, padding: '2px 2px 4px' }}>
                <Badge tone="success" dot>全部已生成</Badge>
                <span className="erp-small erp-muted">本期业务单据均已生成凭证，未发现遗漏。</span>
              </div>
            )}
          </Section>

          <Section title="业财链路说明" icon="info">
            <div style={{ display: 'grid', gap: 7 }}>
              {LINK_GUIDE.map((item, index) => (
                <div key={index} className="erp-row" style={{ gap: 8, alignItems: 'flex-start', flexWrap: 'nowrap' }}>
                  <span style={{
                    flex: '0 0 auto', width: 18, height: 18, borderRadius: 999, border: '1px solid var(--line)',
                    background: 'var(--surface-muted)', color: 'var(--ink-3)', fontSize: 10,
                    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                  }}>{index + 1}</span>
                  <span className="erp-small" style={{ color: 'var(--ink-2)', lineHeight: 1.7, minWidth: 0 }}>{item}</span>
                </div>
              ))}
            </div>
            {notes.length ? (
              <div className="erp-warning-box is-info" style={{ marginTop: 12 }}>
                <Icon name="info" size={14} />
                <span>系统口径：{notes.join('；')}</span>
              </div>
            ) : null}
          </Section>
        </>
      ) : null}

      {selected ? (
        <ReconciliationDrawer
          row={selected}
          onClose={() => setSelected(null)}
          onOpenPage={() => {
            const page = selected.business_page
            setSelected(null)
            openPage(page)
          }}
        />
      ) : null}
    </div>
  )
}
