/**
 * 车间基础：工作中心档案维护（基础资料组）。
 *
 * 原「车间基础」一页同时维护工作中心与工艺路线，现按职责拆分：本页只维护
 * 工作中心（日产能、负责人），工艺路线与工序工价移到生产组「工艺路线」页。
 * 数据仍复用 GET /mes/master 的 workCenters 切片，写入复用 /mes/work-centers；
 * 工作中心被工艺路线或未关闭工单引用时由宿主拒绝删除，页面只负责提示原因。
 */
import React, { useMemo, useState } from 'react'
import { api } from '../../api.js'
import { useQuery, useErp, useDebounced } from '../../hooks.js'
import {
  Button, DataTable, Drawer, ErrorBlock, Field, FormGrid, Input, Kpi, PageHeader, Pagination,
  RowActions, SearchInput, Select, StatusBadge, Toolbar,
} from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { qty } from '../../format.js'

const STATUS_OPTIONS = [
  { value: 'active', label: '启用' },
  { value: 'inactive', label: '停用' },
]

/** 兼容宿主把 PUT / DELETE 注册在集合路径（body 带 id）或 /:id 路径的两种写法。 */
async function saveByConvention(basePath, payload, id) {
  if (!id) return api.post(basePath, payload)
  try {
    return await api.put(basePath + '/' + id, payload)
  } catch (error) {
    if (/接口不存在|不存在：/.test(String(error && error.message))) return api.put(basePath, { ...payload, id })
    throw error
  }
}

async function deleteByConvention(basePath, id) {
  try {
    return await api.del(basePath + '/' + id, {})
  } catch (error) {
    if (/接口不存在|不存在：/.test(String(error && error.message))) return api.del(basePath, { id })
    throw error
  }
}

export default function WorkCentersPage() {
  const { toast, confirm, navigate } = useErp()
  const query = useQuery('/mes/master')
  const data = query.data || {}
  const workCenters = Array.isArray(data.workCenters) ? data.workCenters : []
  const routes = Array.isArray(data.routes) ? data.routes : []
  const loading = query.loading && !query.data

  const [keyword, setKeyword] = useState('')
  const debouncedKeyword = useDebounced(keyword)
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  // 工艺路线工序对工作中心的引用次数：删除前提示、列表里也能看出谁被引用
  const routeUsage = useMemo(() => {
    const counts = new Map()
    let operationTotal = 0
    for (const route of routes) {
      const operations = Array.isArray(route.operations) ? route.operations : []
      for (const operation of operations) {
        operationTotal += 1
        const key = String(operation.work_center_id)
        counts.set(key, (counts.get(key) || 0) + 1)
      }
    }
    return { counts, operationTotal }
  }, [routes])

  const filtered = useMemo(() => {
    const text = String(debouncedKeyword || '').trim().toLowerCase()
    return workCenters.filter((row) => {
      if (status && String(row.status || 'active') !== status) return false
      if (!text) return true
      return [row.code, row.name, row.leader, row.remark]
        .map((value) => String(value === undefined || value === null ? '' : value).toLowerCase())
        .join(' ')
        .includes(text)
    })
  }, [workCenters, status, debouncedKeyword])

  const maxPage = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safePage = Math.min(page, maxPage)
  const rows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize)
  const activeCount = workCenters.filter((row) => String(row.status || 'active') === 'active').length
  const inactiveCount = workCenters.length - activeCount

  const [centerOpen, setCenterOpen] = useState(false)
  const [centerEditing, setCenterEditing] = useState(null)
  const [centerForm, setCenterForm] = useState(null)
  const [centerError, setCenterError] = useState('')
  const [centerBusy, setCenterBusy] = useState(false)

  const openCenterCreate = () => {
    setCenterEditing(null)
    setCenterForm({ code: '', name: '', capacity_per_day: '8', leader: '', status: 'active', remark: '' })
    setCenterError('')
    setCenterOpen(true)
  }

  const openCenterEdit = (row) => {
    setCenterEditing(row)
    setCenterForm({
      code: row.code || '',
      name: row.name || '',
      capacity_per_day: String(row.capacity_per_day === undefined || row.capacity_per_day === null ? 8 : row.capacity_per_day),
      leader: row.leader || '',
      status: row.status || 'active',
      remark: row.remark || '',
    })
    setCenterError('')
    setCenterOpen(true)
  }

  const closeCenter = () => {
    if (centerBusy) return
    setCenterOpen(false)
    setCenterForm(null)
    setCenterEditing(null)
    setCenterError('')
  }

  const saveCenter = async () => {
    if (!centerForm.code.trim()) { setCenterError('请填写工作中心编码。'); return }
    if (!centerForm.name.trim()) { setCenterError('请填写工作中心名称。'); return }
    if (!(Number(centerForm.capacity_per_day) > 0)) { setCenterError('日产能必须大于零。'); return }
    setCenterBusy(true)
    setCenterError('')
    try {
      await saveByConvention('/mes/work-centers', {
        code: centerForm.code.trim(),
        name: centerForm.name.trim(),
        capacity_per_day: Number(centerForm.capacity_per_day),
        leader: centerForm.leader || undefined,
        status: centerForm.status || 'active',
        remark: centerForm.remark || undefined,
      }, centerEditing ? centerEditing.id : 0)
      toast(centerEditing ? '工作中心已更新' : '工作中心已新增', 'success')
      setCenterOpen(false)
      setCenterForm(null)
      setCenterEditing(null)
      query.reload()
    } catch (error) {
      setCenterError(error.message || '保存工作中心失败')
    } finally {
      setCenterBusy(false)
    }
  }

  const removeCenter = async (row) => {
    const used = routeUsage.counts.get(String(row.id)) || 0
    const ok = await confirm({
      title: '删除工作中心',
      description: '删除后引用该工作中心的工艺路线工序需要重新维护，历史报工记录仍保留工作中心编号。' +
        (used ? '当前有 ' + used + ' 道工艺路线工序引用该工作中心。' : ''),
      confirmText: '删除',
      danger: true,
    })
    if (!ok) return
    try {
      await deleteByConvention('/mes/work-centers', row.id)
      toast('工作中心已删除：' + (row.name || row.code), 'success')
      query.reload()
    } catch (error) {
      toast(error.message || '删除失败', 'danger')
    }
  }

  // 批量删除工作中心：逐条调用删除接口，逐个汇总失败原因。
  const batchRemoveCenters = async (rowsToRun) => {
    const ok = await confirm({
      title: '批量删除工作中心',
      description: '将删除选中的 ' + rowsToRun.length + ' 个工作中心；引用这些中心的工艺路线工序需要重新维护，历史报工记录仍保留工作中心编号。',
      confirmText: '批量删除',
      danger: true,
    })
    if (!ok) return false
    let success = 0
    const failures = []
    for (const row of rowsToRun) {
      try {
        await deleteByConvention('/mes/work-centers', row.id)
        success += 1
      } catch (error) {
        failures.push((row.code || row.name || '工作中心') + '：' + (error.message || '失败'))
      }
    }
    toast(success ? '批量删除完成 ' + success + ' 个工作中心' + (failures.length ? '，失败 ' + failures.length + ' 个' : '') : '批量删除工作中心失败', failures.length ? 'warning' : 'success')
    if (failures.length) toast(failures[0], 'danger')
    query.reload()
    return true
  }

  const centerBatchActions = (selectedRows, helpers) => {
    const list = Array.isArray(selectedRows) ? selectedRows : []
    if (!list.length) return []
    return [{ key: 'delete', label: '批量删除 (' + list.length + ')', danger: true, onClick: async () => { if (await batchRemoveCenters(list)) helpers.clear() } }]
  }

  const columns = [
    { key: 'code', title: '编码', width: 108, render: (row) => <span className="erp-strong">{row.code}</span> },
    { key: 'name', title: '工作中心', width: 160, render: (row) => row.name },
    { key: 'capacity_per_day', title: '日产能（小时）', width: 116, align: 'right', render: (row) => qty(row.capacity_per_day) },
    { key: 'leader', title: '负责人', width: 104, render: (row) => row.leader || <span className="erp-dim">—</span> },
    {
      key: 'route_usage', title: '引用工序', width: 92, align: 'right',
      render: (row) => {
        const used = routeUsage.counts.get(String(row.id)) || 0
        return used ? <span className="erp-num">{used} 道</span> : <span className="erp-dim">未引用</span>
      },
    },
    { key: 'status', title: '状态', width: 84, render: (row) => <StatusBadge status={row.status} /> },
    { key: 'remark', title: '备注', render: (row) => row.remark || <span className="erp-dim">—</span> },
    {
      key: 'actions', title: '操作', width: 82, align: 'center',
      render: (row) => (
        <div onClick={(event) => event.stopPropagation()}>
          <RowActions items={[
            { key: 'edit', icon: 'edit', label: '编辑工作中心', onClick: () => openCenterEdit(row) },
            { key: 'delete', icon: 'trash', label: '删除工作中心', danger: true, onClick: () => removeCenter(row) },
          ]} />
        </div>
      ),
    },
  ]

  return (
    <div>
      <PageHeader
        title="车间基础"
        subtitle="工作中心档案：日产能用于排产负荷估算与报工归属；工艺路线与工序工价在生产组「工艺路线」维护"
        actions={(
          <>
            <Button icon="refresh" onClick={() => query.reload()}>刷新</Button>
            <Button icon="activity" onClick={() => navigate('process-routes')}>工艺路线</Button>
            <Button icon="plus" variant="primary" onClick={openCenterCreate}>新增工作中心</Button>
          </>
        )}
      />

      {query.error ? <ErrorBlock error={query.error} onRetry={() => query.reload()} /> : (
        <>
          <div className="erp-kpi-grid" style={{ marginBottom: 10 }}>
            <Kpi label="工作中心" value={loading ? '—' : qty(workCenters.length, 0)} icon="factory" foot={<span>车间排产与报工归属</span>} />
            <Kpi label="启用" value={loading ? '—' : qty(activeCount, 0)} icon="check-circle" foot={<span>可供工艺路线绑定</span>} />
            <Kpi label="停用" value={loading ? '—' : qty(inactiveCount, 0)} icon="x-circle" foot={<span>保留历史，不再参与排产</span>} />
            <Kpi label="引用工序" value={loading ? '—' : qty(routeUsage.operationTotal, 0)} icon="activity" tone="accent" foot={<span>工艺路线工序合计</span>} />
          </div>

          <Toolbar
            left={(
              <>
                <SearchInput value={keyword} onChange={(event) => { setKeyword(event.target.value); setPage(1) }} placeholder="搜索编码、名称、负责人或备注" />
                <Select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1) }} options={STATUS_OPTIONS} placeholder="全部状态" size="sm" />
              </>
            )}
            right={(
              <>
                <span className="erp-small erp-muted">共 {workCenters.length} 个 · 筛选 {filtered.length} 个</span>
                <Button size="sm" icon="refresh" onClick={() => query.reload()}>刷新</Button>
              </>
            )}
          />

          <DataTable
            dense
            rows={rows}
            rowKey="id"
            columns={columns}
            loading={loading}
            batchActions={centerBatchActions}
            footer={filtered.length > 0 ? (
              <Pagination page={safePage} pageSize={pageSize} total={filtered.length}
                onChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(1) }} />
            ) : undefined}
            emptyTitle="还没有工作中心"
            emptyDescription="工作中心用于排产负荷与报工归属，日产能按小时填写；维护后可被生产组「工艺路线」的工序引用。"
            emptyAction={<Button size="sm" variant="primary" icon="plus" onClick={openCenterCreate}>新增工作中心</Button>}
          />

          <div className="erp-small erp-muted" style={{ marginTop: 10 }}>
            工艺路线与工序维护已拆分到生产组「工艺路线」；
            <Button size="xs" variant="link" icon="activity" onClick={() => navigate('process-routes')}>前往工艺路线</Button>
          </div>
        </>
      )}

      <Drawer
        open={centerOpen}
        title={centerEditing ? '编辑工作中心' : '新增工作中心'}
        subtitle="日产能用于排产页负荷估算，不参与产能约束排程。"
        onClose={closeCenter}
        footer={(
          <>
            <Button variant="ghost" onClick={closeCenter} disabled={centerBusy}>取消</Button>
            <Button variant="primary" onClick={saveCenter} busy={centerBusy}>保存</Button>
          </>
        )}
      >
        {centerForm ? (
          <>
            {centerError ? <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}><Icon name="alert-circle" size={14} />{centerError}</div> : null}
            <FormGrid columns={2}>
              <Field label="编码" required><Input value={centerForm.code} onChange={(event) => setCenterForm({ ...centerForm, code: event.target.value })} placeholder="如 WC-05" /></Field>
              <Field label="名称" required><Input value={centerForm.name} onChange={(event) => setCenterForm({ ...centerForm, name: event.target.value })} placeholder="如 钣金线" /></Field>
              <Field label="日产能（小时）" required><Input type="number" value={centerForm.capacity_per_day} onChange={(event) => setCenterForm({ ...centerForm, capacity_per_day: event.target.value })} inputMode="decimal" min="0" step="0.5" /></Field>
              <Field label="负责人"><Input value={centerForm.leader} onChange={(event) => setCenterForm({ ...centerForm, leader: event.target.value })} placeholder="车间主任或班组长" /></Field>
              <Field label="状态">
                <Select value={centerForm.status} onChange={(event) => setCenterForm({ ...centerForm, status: event.target.value })} options={[{ value: 'active', label: '启用' }, { value: 'inactive', label: '停用' }]} />
              </Field>
              <Field label="备注"><Input value={centerForm.remark} onChange={(event) => setCenterForm({ ...centerForm, remark: event.target.value })} placeholder="工序范围说明" /></Field>
            </FormGrid>
          </>
        ) : null}
      </Drawer>
    </div>
  )
}
