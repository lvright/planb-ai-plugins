/**
 * 存货核算：按会计期间汇总原材料、成品与其他存货的结存金额，并与总账勾稽。
 *
 * 明细来自 /inventory/valuation（按库存流水累计到期末），勾稽取 /accounting/trial-balance
 * 的原材料 1403 与库存商品 1405 期末余额；差异为零时提示账实一致。
 */
import React, { useMemo, useState } from 'react'
import { useQuery, useErp } from '../../hooks.js'
import {
  Badge, Button, DataTable, ErrorBlock, Kpi, PageHeader, RowActions, Select, Toolbar,
} from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { money, periodLabel, qty } from '../../format.js'
import { downloadCsv, periodOptionsOf, usePeriodGuard } from './kit.jsx'

const RAW_ACCOUNT = '1403'
const FINISHED_ACCOUNT = '1405'

export default function InventoryValuationPage() {
  const { bootstrap, currentPeriod, toast, navigate } = useErp()
  const guard = usePeriodGuard()
  const [period, setPeriod] = useState(currentPeriod || '')
  const selectedPeriod = period || currentPeriod

  const valuationQuery = useQuery('/inventory/valuation', { period: selectedPeriod })
  const trialQuery = useQuery('/accounting/trial-balance', { period: selectedPeriod })

  const rows = (valuationQuery.data && Array.isArray(valuationQuery.data.rows)) ? valuationQuery.data.rows : []
  const summary = (valuationQuery.data && valuationQuery.data.summary) ? valuationQuery.data.summary : {}
  const periodOptions = useMemo(() => periodOptionsOf(bootstrap), [bootstrap])

  const trialRows = (trialQuery.data && Array.isArray(trialQuery.data.rows)) ? trialQuery.data.rows : []
  const glRowOf = (code) => trialRows.find((row) => String(row.account_code) === code) || null
  const glRawRow = glRowOf(RAW_ACCOUNT)
  const glFinishedRow = glRowOf(FINISHED_ACCOUNT)
  const glRaw = glRawRow ? Number(glRawRow.end_debit || 0) - Number(glRawRow.end_credit || 0) : 0
  const glFinished = glFinishedRow ? Number(glFinishedRow.end_debit || 0) - Number(glFinishedRow.end_credit || 0) : 0
  const glTotal = glRaw + glFinished
  const stockRaw = Number(summary.raw || 0)
  const stockFinished = Number(summary.finished || 0)
  const stockTotal = Number(summary.total || 0)
  const diffRaw = Math.round((stockRaw - glRaw) * 100) / 100
  const diffFinished = Math.round((stockFinished - glFinished) * 100) / 100
  const diffTotal = Math.round((stockTotal - glTotal) * 100) / 100
  const balanced = Math.abs(diffTotal) < 0.01

  const loading = valuationQuery.loading && !valuationQuery.data

  const exportCsv = () => {
    if (!rows.length) { toast('当前期间没有可导出的存货明细', 'warning'); return }
    downloadCsv('存货核算-' + selectedPeriod + '.csv',
      ['物料编码', '物料名称', '存货类别', '单位', '结存数量', '平均成本', '库存金额'],
      rows.map((row) => [row.code, row.name, row.category || '', row.unit || '', row.qty, row.avg_cost, row.cost_amount]))
    toast('已导出 ' + selectedPeriod + ' 的 ' + rows.length + ' 条存货明细', 'success')
  }

  const columns = [
    { key: 'code', title: '物料编码', width: 132, render: (row) => <span className="erp-strong">{row.code}</span> },
    { key: 'name', title: '物料名称', width: 180, render: (row) => row.name },
    { key: 'category', title: '存货类别', width: 96, render: (row) => <Badge tone={row.category === '成品' ? 'accent' : row.category === '原材料' ? 'sky' : 'neutral'}>{row.category || '未分类'}</Badge> },
    { key: 'unit', title: '单位', width: 54, render: (row) => row.unit || '—' },
    { key: 'qty', title: '结存数量', width: 110, align: 'right', render: (row) => qty(row.qty) },
    { key: 'avg_cost', title: '平均成本', width: 112, align: 'right', render: (row) => money(row.avg_cost) },
    { key: 'cost_amount', title: '库存金额', width: 128, align: 'right', render: (row) => <b className="erp-num">{money(row.cost_amount)}</b> },
    {
      key: 'actions', title: '操作', width: 48, align: 'center',
      render: () => (
        <div onClick={(event) => event.stopPropagation()}>
          <RowActions items={[
            { key: 'stock', icon: 'eye', label: '查看库存查询', onClick: () => navigate('inventory-stock') },
          ]} />
        </div>
      ),
    },
  ]

  return (
    <div>
      <PageHeader
        title="存货核算"
        subtitle={(guard.company.short_name || guard.company.name || '公司') + ' · ' + periodLabel(selectedPeriod) + ' · 期末结存金额与总账勾稽'}
        actions={(
          <>
            <Button icon="download" onClick={exportCsv}>导出 CSV</Button>
            <Button icon="refresh" onClick={() => { valuationQuery.reload(); trialQuery.reload() }}>刷新</Button>
          </>
        )}
      />

      <div className="erp-kpi-grid" style={{ marginBottom: 10 }}>
        <Kpi label="原材料结存" value={loading ? '—' : money(summary.raw)} icon="box" foot={<span>科目 {RAW_ACCOUNT} 原材料</span>} />
        <Kpi label="成品结存" value={loading ? '—' : money(summary.finished)} icon="package" foot={<span>科目 {FINISHED_ACCOUNT} 库存商品</span>} />
        <Kpi label="其他存货" value={loading ? '—' : money(summary.other)} icon="layers" foot={<span>其他类别物料</span>} />
        <Kpi label="存货合计" value={loading ? '—' : money(summary.total)} icon="wallet" tone="accent" foot={<span>{selectedPeriod} 期末结存</span>} />
      </div>

      <Toolbar
        left={(
          <>
            <span className="erp-toolbar-label">会计期间</span>
            <Select value={selectedPeriod} onChange={(event) => setPeriod(event.target.value)} options={periodOptions} size="sm" />
            <span className="erp-small erp-muted">按库存流水累计到所选期间末，可回溯已结账期间。</span>
          </>
        )}
        right={<span className="erp-small erp-muted">共 {rows.length} 个物料</span>}
      />

      {trialQuery.error ? <ErrorBlock title="总账勾稽数据读取失败" error={trialQuery.error} onRetry={() => trialQuery.reload()} /> : (
        <div className={'erp-warning-box ' + (balanced ? 'is-info' : 'is-warn')} style={{ marginBottom: 10 }}>
          <Icon name={balanced ? 'check-circle' : 'alert-triangle'} size={15} />
          <span>
            {balanced
              ? '存货账面金额与总账一致：原材料 ' + money(glRaw) + '，库存商品 ' + money(glFinished) + '，合计 ' + money(glTotal) + '。'
              : '存货账面与总账存在差异：账面合计 ' + money(stockTotal) + '，总账合计 ' + money(glTotal) + '，差异 ' + money(diffTotal, { sign: true }) + '。请检查是否有未过账的库存单据。'}
          </span>
        </div>
      )}

      <div className="erp-grid-4" style={{ marginBottom: 10 }}>
        <div className="erp-card" style={{ padding: '10px 12px' }}>
          <div className="erp-small erp-muted">原材料 账面 / 总账</div>
          <div className="erp-num" style={{ marginTop: 5, fontSize: 14, fontWeight: 600 }}>{money(stockRaw)} <span className="erp-dim" style={{ fontWeight: 400 }}>/</span> {money(glRaw)}</div>
          <div className="erp-small" style={{ marginTop: 4, color: Math.abs(diffRaw) < 0.01 ? 'var(--success)' : 'var(--danger)' }}>差异 {money(diffRaw, { sign: true })}</div>
        </div>
        <div className="erp-card" style={{ padding: '10px 12px' }}>
          <div className="erp-small erp-muted">库存商品 账面 / 总账</div>
          <div className="erp-num" style={{ marginTop: 5, fontSize: 14, fontWeight: 600 }}>{money(stockFinished)} <span className="erp-dim" style={{ fontWeight: 400 }}>/</span> {money(glFinished)}</div>
          <div className="erp-small" style={{ marginTop: 4, color: Math.abs(diffFinished) < 0.01 ? 'var(--success)' : 'var(--danger)' }}>差异 {money(diffFinished, { sign: true })}</div>
        </div>
        <div className="erp-card" style={{ padding: '10px 12px' }}>
          <div className="erp-small erp-muted">存货合计 账面 / 总账</div>
          <div className="erp-num" style={{ marginTop: 5, fontSize: 14, fontWeight: 600 }}>{money(stockTotal)} <span className="erp-dim" style={{ fontWeight: 400 }}>/</span> {money(glTotal)}</div>
          <div className="erp-small" style={{ marginTop: 4, color: balanced ? 'var(--success)' : 'var(--danger)' }}>{balanced ? '账实一致' : '差异 ' + money(diffTotal, { sign: true })}</div>
        </div>
        <div className="erp-card" style={{ padding: '10px 12px' }}>
          <div className="erp-small erp-muted">期间状态</div>
          <div style={{ marginTop: 6 }}>
            <Badge tone={guard.isClosed(selectedPeriod) ? 'neutral' : 'success'}>{guard.isClosed(selectedPeriod) ? '已结账 · 只读' : '进行中'}</Badge>
          </div>
          <div className="erp-small erp-muted" style={{ marginTop: 6 }}>存货金额随库存流水实时变化</div>
        </div>
      </div>

      {valuationQuery.error ? <ErrorBlock error={valuationQuery.error} onRetry={() => valuationQuery.reload()} /> : (
        <DataTable
          dense
          rows={rows}
          rowKey="material_id"
          columns={columns}
          loading={valuationQuery.loading}
          footer={(
            <div className="erp-table-summary">
              <span>原材料：<b>{money(summary.raw)}</b></span>
              <span>成品：<b>{money(summary.finished)}</b></span>
              <span>其他：<b>{money(summary.other)}</b></span>
              <span>合计：<b>{money(summary.total)}</b></span>
            </div>
          )}
          emptyTitle="所选期间没有存货结存"
          emptyDescription="该期间之前没有库存流水，或所有物料结存为零；请切换到有业务发生的期间。"
          emptyAction={<Button size="sm" onClick={() => setPeriod(currentPeriod)}>回到当前期间</Button>}
        />
      )}
    </div>
  )
}
