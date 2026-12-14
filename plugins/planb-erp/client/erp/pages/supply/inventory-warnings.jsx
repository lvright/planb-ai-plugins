/**
 * 库存预警：按安全库存列出缺口物料，缺口从大到小排序并给出补货建议。
 *
 * 服务端返回全部预警行（含从未入库但有安全库存的物料），页面在前端做仓库、
 * 类别与关键字筛选；缺口直接作为建议补货量，并提供跳转采购订单的快捷动作。
 */
import React, { useMemo, useState } from 'react'
import { useQuery, useErp } from '../../hooks.js'
import {
  Badge, Button, DataTable, ErrorBlock, Kpi, PageHeader, RowActions, SearchInput, Select, Toolbar,
} from '../../ui.jsx'
import { money, qty } from '../../format.js'
import { usePeriodGuard } from './kit.jsx'

export default function InventoryWarningsPage() {
  const { currentPeriod, navigate, toast } = useErp()
  const guard = usePeriodGuard()
  const query = useQuery('/inventory/warnings', {})
  const allRows = (query.data && Array.isArray(query.data.rows)) ? query.data.rows : []
  const summary = (query.data && query.data.summary) ? query.data.summary : {}

  const [keyword, setKeyword] = useState('')
  const [warehouseName, setWarehouseName] = useState('')
  const [category, setCategory] = useState('')

  const warehouseOptions = useMemo(() => {
    const names = []
    for (const row of allRows) {
      const name = row.warehouse_name || '未指定仓库'
      if (!names.includes(name)) names.push(name)
    }
    return names.map((name) => ({ value: name, label: name }))
  }, [allRows])

  const categoryOptions = useMemo(() => {
    const categories = []
    for (const row of allRows) {
      if (row.category && !categories.includes(row.category)) categories.push(row.category)
    }
    return categories.map((item) => ({ value: item, label: item }))
  }, [allRows])

  const rows = useMemo(() => {
    const text = keyword.trim().toLowerCase()
    return allRows.filter((row) => {
      if (warehouseName && (row.warehouse_name || '未指定仓库') !== warehouseName) return false
      if (category && row.category !== category) return false
      if (text && !((row.code || '').toLowerCase().includes(text) || (row.name || '').toLowerCase().includes(text))) return false
      return true
    })
  }, [allRows, keyword, warehouseName, category])

  const filteredShortage = rows.reduce((sum, row) => sum + Number(row.shortage || 0), 0)

  const columns = [
    { key: 'code', title: '物料编码', width: 132, render: (row) => <span className="erp-strong">{row.code}</span> },
    { key: 'name', title: '物料名称', width: 180, render: (row) => row.name },
    { key: 'category', title: '存货类别', width: 96, render: (row) => <Badge tone={row.category === '成品' ? 'accent' : 'neutral'}>{row.category || '未分类'}</Badge> },
    { key: 'warehouse_name', title: '仓库', width: 120, render: (row) => row.warehouse_name || <span className="erp-dim">未指定</span> },
    { key: 'unit', title: '单位', width: 54, render: (row) => row.unit || '—' },
    { key: 'qty', title: '当前库存', width: 104, align: 'right', render: (row) => <span className="erp-num" style={{ color: 'var(--danger)' }}>{qty(row.qty)}</span> },
    { key: 'safety_stock', title: '安全库存', width: 104, align: 'right', render: (row) => qty(row.safety_stock) },
    { key: 'shortage', title: '缺口数量', width: 104, align: 'right', render: (row) => <b className="erp-num" style={{ color: 'var(--danger)' }}>{qty(row.shortage)}</b> },
    {
      key: 'suggest', title: '补货建议', width: 150,
      render: (row) => <span className="erp-small">建议补货 <b className="erp-num">{qty(row.shortage)}</b> {row.unit || ''}</span>,
    },
    {
      key: 'action', title: '操作', width: 48, align: 'center',
      render: (row) => {
        const items = [
          {
            key: 'purchase', icon: 'clipboard', label: '为该物料创建补货采购订单',
            onClick: () => navigate('purchase-orders'),
          },
        ]
        return <RowActions items={items} />
      },
    },
  ]

  return (
    <div>
      <PageHeader
        title="库存预警"
        subtitle={(guard.company.short_name || guard.company.name || '公司') + ' · ' + (currentPeriod || '') + ' · 安全库存缺口与补货建议'}
        actions={(
          <>
            <Button icon="box" onClick={() => navigate('inventory-stock')}>去库存查询</Button>
            <Button icon="refresh" onClick={() => query.reload()}>刷新</Button>
          </>
        )}
      />

      <div className="erp-kpi-grid" style={{ marginBottom: 10 }}>
        <Kpi label="预警 SKU" value={query.loading && !query.data ? '—' : qty(summary.count, 0)} icon="alert-triangle" tone="warn" foot={<span>结存低于安全库存</span>} />
        <Kpi label="缺口总量" value={query.loading && !query.data ? '—' : qty(summary.shortage)} icon="trending-down" foot={<span>安全库存减当前库存</span>} />
        <Kpi label="涉及仓库" value={query.loading && !query.data ? '—' : qty(warehouseOptions.length, 0)} icon="building" foot={<span>按仓库统计预警</span>} />
        <Kpi label="当前筛选缺口" value={query.loading && !query.data ? '—' : qty(filteredShortage)} icon="filter" foot={<span>{'筛选后 ' + rows.length + ' 个 SKU'}</span>} />
      </div>

      <Toolbar
        left={(
          <>
            <SearchInput value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder="搜索物料编码或名称" />
            <Select value={warehouseName} onChange={(event) => setWarehouseName(event.target.value)} options={warehouseOptions} placeholder="全部仓库" size="sm" />
            <Select value={category} onChange={(event) => setCategory(event.target.value)} options={categoryOptions} placeholder="全部类别" size="sm" />
          </>
        )}
        right={<span className="erp-small erp-muted">缺口从大到小排序</span>}
      />

      {query.error ? <ErrorBlock error={query.error} onRetry={() => query.reload()} /> : (
        <DataTable
          dense
          rows={rows}
          rowKey={(row) => String(row.material_id) + '-' + String(row.warehouse_id)}
          columns={columns}
          loading={query.loading}
          emptyTitle={allRows.length ? '当前筛选没有预警物料' : '库存状态健康'}
          emptyDescription={allRows.length ? '调整仓库、类别或搜索条件查看其他预警物料。' : '所有物料结存均高于安全库存；可到库存查询核对最新结存。'}
          emptyAction={<Button size="sm" onClick={() => navigate('inventory-stock')}>查看库存</Button>}
        />
      )}

      <div className="erp-warning-box is-info" style={{ marginTop: 10 }}>
        <span>补货建议按「安全库存 − 当前库存」计算，仅作为采购参考；下单前请结合在途采购与生产计划复核。</span>
      </div>
    </div>
  )
}
