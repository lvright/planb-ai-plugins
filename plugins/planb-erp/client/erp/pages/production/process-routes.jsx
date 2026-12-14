/**
 * 工艺路线：按产出物料维护多道工序（工作中心、标准工时与计件工价）。
 *
 * 车间基础拆分后本页归属生产组：工作中心档案移到基础资料「车间基础」，
 * 工序行保存时整单替换该路线全部工序。数据复用 GET /mes/master 的
 * routes / materials / workCenters 切片，写入复用 /mes/process-routes，
 * 不新增后端接口；报工时只允许当前第一个未完工工序。
 */
import React, { useMemo, useState } from 'react'
import { api } from '../../api.js'
import { useQuery, useErp, useDebounced } from '../../hooks.js'
import {
  Badge, Button, DataTable, Drawer, ErrorBlock, Field, FormGrid, Input, Kpi, PageHeader, Pagination,
  RowActions, SearchInput, Select, StatusBadge, Toolbar,
} from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { qty } from '../../format.js'

const STATUS_OPTIONS = [
  { value: 'active', label: '启用' },
  { value: 'inactive', label: '停用' },
]

let operationLineSeed = 0

function newOperationLine(patch) {
  operationLineSeed += 1
  return {
    key: 'op-' + operationLineSeed,
    seq: '',
    name: '',
    work_center_id: '',
    standard_hours: '1',
    piece_rate: '0',
    remark: '',
    ...patch,
  }
}

function operationLinesOf(operations) {
  const list = Array.isArray(operations) ? operations : []
  if (!list.length) return [newOperationLine({ seq: '1' })]
  return list
    .slice()
    .sort((a, b) => Number(a.seq) - Number(b.seq))
    .map((op, index) => newOperationLine({
      seq: String(op.seq === undefined || op.seq === null ? index + 1 : op.seq),
      name: op.name || '',
      work_center_id: op.work_center_id === undefined || op.work_center_id === null ? '' : String(op.work_center_id),
      standard_hours: String(op.standard_hours === undefined || op.standard_hours === null ? 1 : op.standard_hours),
      piece_rate: String(op.piece_rate === undefined || op.piece_rate === null ? 0 : op.piece_rate),
      remark: op.remark || '',
    }))
}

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

function hoursOf(operations) {
  const list = Array.isArray(operations) ? operations : []
  return list.reduce((sum, operation) => sum + Number(operation.standard_hours || 0), 0)
}

function pieceRateOf(operations) {
  const list = Array.isArray(operations) ? operations : []
  return list.reduce((sum, operation) => sum + Number(operation.piece_rate || 0), 0)
}

export default function ProcessRoutesPage() {
  const { toast, confirm, navigate } = useErp()
  const query = useQuery('/mes/master')
  const data = query.data || {}
  const routes = Array.isArray(data.routes) ? data.routes : []
  const workCenters = Array.isArray(data.workCenters) ? data.workCenters : []
  const materials = Array.isArray(data.materials) ? data.materials : []
  const loading = query.loading && !query.data

  const materialOptions = useMemo(() => materials.map((row) => ({
    value: String(row.id),
    label: (row.code ? row.code + ' ' : '') + (row.name || ''),
  })), [materials])
  const workCenterOptions = useMemo(() => workCenters.map((row) => ({
    value: String(row.id),
    label: row.name || row.code,
  })), [workCenters])

  const [keyword, setKeyword] = useState('')
  const debouncedKeyword = useDebounced(keyword)
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const filtered = useMemo(() => {
    const text = String(debouncedKeyword || '').trim().toLowerCase()
    return routes.filter((row) => {
      if (status && String(row.status || 'active') !== status) return false
      if (!text) return true
      return [row.code, row.name, row.material_code, row.material_name, row.remark]
        .map((value) => String(value === undefined || value === null ? '' : value).toLowerCase())
        .join(' ')
        .includes(text)
    })
  }, [routes, status, debouncedKeyword])

  const maxPage = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safePage = Math.min(page, maxPage)
  const rows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize)
  const activeCount = routes.filter((row) => String(row.status || 'active') === 'active').length
  const operationTotal = routes.reduce((sum, route) => sum + (Array.isArray(route.operations) ? route.operations.length : 0), 0)
  const standardHours = routes.reduce((sum, route) => sum + hoursOf(route.operations), 0)

  const [routeOpen, setRouteOpen] = useState(false)
  const [routeEditing, setRouteEditing] = useState(null)
  const [routeForm, setRouteForm] = useState(null)
  const [routeOperations, setRouteOperations] = useState([])
  const [routeError, setRouteError] = useState('')
  const [routeBusy, setRouteBusy] = useState(false)

  const openRouteCreate = () => {
    setRouteEditing(null)
    setRouteForm({ code: '', material_id: '', name: '', version: 'A', status: 'active', remark: '' })
    setRouteOperations([newOperationLine({ seq: '1' })])
    setRouteError('')
    setRouteOpen(true)
  }

  const openRouteEdit = (row) => {
    setRouteEditing(row)
    setRouteForm({
      code: row.code || '',
      material_id: row.material_id === undefined || row.material_id === null ? '' : String(row.material_id),
      name: row.name || '',
      version: row.version || 'A',
      status: row.status || 'active',
      remark: row.remark || '',
    })
    setRouteOperations(operationLinesOf(row.operations))
    setRouteError('')
    setRouteOpen(true)
  }

  const closeRoute = () => {
    if (routeBusy) return
    setRouteOpen(false)
    setRouteForm(null)
    setRouteEditing(null)
    setRouteOperations([])
    setRouteError('')
  }

  const updateOperation = (key, patch) => {
    setRouteOperations((prev) => prev.map((line) => (line.key === key ? { ...line, ...patch } : line)))
  }

  const addOperation = () => {
    setRouteOperations((prev) => [...prev, newOperationLine({ seq: String(prev.length + 1) })])
  }

  const removeOperation = (key) => {
    setRouteOperations((prev) => (prev.length <= 1 ? prev : prev.filter((line) => line.key !== key)))
  }

  const saveRoute = async () => {
    if (!routeForm.code.trim()) { setRouteError('请填写工艺路线编码。'); return }
    if (!routeForm.material_id) { setRouteError('请选择产出物料。'); return }
    if (!routeForm.name.trim()) { setRouteError('请填写工艺路线名称。'); return }
    if (!routeOperations.length) { setRouteError('至少需要一道工序。'); return }
    for (let index = 0; index < routeOperations.length; index += 1) {
      const line = routeOperations[index]
      if (!String(line.name || '').trim()) { setRouteError('第 ' + (index + 1) + ' 道工序缺少名称。'); return }
      if (!line.work_center_id) { setRouteError('第 ' + (index + 1) + ' 道工序未选择工作中心。'); return }
      if (!(Number(line.standard_hours) > 0)) { setRouteError('第 ' + (index + 1) + ' 道工序标准工时必须大于零。'); return }
    }
    setRouteBusy(true)
    setRouteError('')
    try {
      const payload = {
        code: routeForm.code.trim(),
        material_id: Number(routeForm.material_id),
        name: routeForm.name.trim(),
        version: routeForm.version || 'A',
        status: routeForm.status || 'active',
        remark: routeForm.remark || undefined,
        operations: routeOperations.map((line, index) => ({
          seq: Number(line.seq) > 0 ? Number(line.seq) : index + 1,
          name: String(line.name || '').trim(),
          work_center_id: Number(line.work_center_id),
          standard_hours: Number(line.standard_hours) || 0,
          piece_rate: Number(line.piece_rate) || 0,
          remark: line.remark || '',
        })),
      }
      await saveByConvention('/mes/process-routes', payload, routeEditing ? routeEditing.id : 0)
      toast(routeEditing ? '工艺路线已更新' : '工艺路线已新增', 'success')
      setRouteOpen(false)
      setRouteForm(null)
      setRouteEditing(null)
      setRouteOperations([])
      query.reload()
    } catch (error) {
      setRouteError(error.message || '保存工艺路线失败')
    } finally {
      setRouteBusy(false)
    }
  }

  const removeRoute = async (row) => {
    const ok = await confirm({
      title: '删除工艺路线',
      description: '删除后该物料的新报工将无法取到工序工价；已产生的报工与工资明细不受影响。',
      confirmText: '删除',
      danger: true,
    })
    if (!ok) return
    try {
      await deleteByConvention('/mes/process-routes', row.id)
      toast('工艺路线已删除：' + (row.code || row.name), 'success')
      query.reload()
    } catch (error) {
      toast(error.message || '删除失败', 'danger')
    }
  }

  // 批量删除工艺路线：已产生的报工与工资明细不受影响。
  const batchRemoveRoutes = async (rowsToRun) => {
    const ok = await confirm({
      title: '批量删除工艺路线',
      description: '将删除选中的 ' + rowsToRun.length + ' 条工艺路线；删除后该物料的新报工将无法取到工序工价，已产生的报工与工资明细不受影响。',
      confirmText: '批量删除',
      danger: true,
    })
    if (!ok) return false
    let success = 0
    const failures = []
    for (const row of rowsToRun) {
      try {
        await deleteByConvention('/mes/process-routes', row.id)
        success += 1
      } catch (error) {
        failures.push((row.code || row.name || '工艺路线') + '：' + (error.message || '失败'))
      }
    }
    toast(success ? '批量删除完成 ' + success + ' 条工艺路线' + (failures.length ? '，失败 ' + failures.length + ' 条' : '') : '批量删除工艺路线失败', failures.length ? 'warning' : 'success')
    if (failures.length) toast(failures[0], 'danger')
    query.reload()
    return true
  }

  const routeBatchActions = (selectedRows, helpers) => {
    const list = Array.isArray(selectedRows) ? selectedRows : []
    if (!list.length) return []
    return [{ key: 'delete', label: '批量删除 (' + list.length + ')', danger: true, onClick: async () => { if (await batchRemoveRoutes(list)) helpers.clear() } }]
  }

  const columns = [
    { key: 'code', title: '路线编码', width: 124, render: (row) => <span className="erp-strong">{row.code}</span> },
    { key: 'name', title: '工艺路线', width: 180, render: (row) => row.name },
    { key: 'material', title: '产出物料', width: 196, render: (row) => (row.material_code ? row.material_code + ' ' : '') + (row.material_name || '') },
    { key: 'version', title: '版本', width: 64, render: (row) => row.version || 'A' },
    {
      key: 'operations', title: '工序 / 标准工时', width: 150,
      render: (row) => {
        const list = Array.isArray(row.operations) ? row.operations : []
        return <span className="erp-num">{list.length} 道 · {qty(hoursOf(list))} h</span>
      },
    },
    {
      key: 'piece_rate', title: '计件工价合计', width: 108, align: 'right',
      render: (row) => {
        const total = pieceRateOf(row.operations)
        return total ? <span className="erp-num">{qty(total)}</span> : <span className="erp-dim">—</span>
      },
    },
    { key: 'status', title: '状态', width: 84, render: (row) => <StatusBadge status={row.status} /> },
    { key: 'remark', title: '备注', width: 150, render: (row) => row.remark || <span className="erp-dim">—</span> },
    {
      key: 'actions', title: '操作', width: 82, align: 'center',
      render: (row) => (
        <div onClick={(event) => event.stopPropagation()}>
          <RowActions items={[
            { key: 'edit', icon: 'edit', label: '编辑工艺路线', onClick: () => openRouteEdit(row) },
            { key: 'delete', icon: 'trash', label: '删除工艺路线', danger: true, onClick: () => removeRoute(row) },
          ]} />
        </div>
      ),
    },
  ]

  const operationRows = routeOperations.map((line, index) => ({ ...line, index }))
  const operationHours = routeOperations.reduce((sum, line) => sum + Number(line.standard_hours || 0), 0)

  return (
    <div>
      <PageHeader
        title="工艺路线"
        subtitle="按产出物料维护多道工序：工作中心、标准工时与计件工价；保存时整单替换工序行，报工只允许当前第一个未完工工序"
        actions={(
          <>
            <Button icon="refresh" onClick={() => query.reload()}>刷新</Button>
            <Button icon="sliders" onClick={() => navigate('work-centers')}>工作中心维护</Button>
            <Button icon="plus" variant="primary" onClick={openRouteCreate}>新增工艺路线</Button>
          </>
        )}
      />

      {query.error ? <ErrorBlock error={query.error} onRetry={() => query.reload()} /> : (
        <>
          <div className="erp-kpi-grid" style={{ marginBottom: 10 }}>
            <Kpi label="工艺路线" value={loading ? '—' : qty(routes.length, 0)} icon="activity" foot={<span>按产出物料维护</span>} />
            <Kpi label="启用" value={loading ? '—' : qty(activeCount, 0)} icon="check-circle" foot={<span>报工按启用路线取工价</span>} />
            <Kpi label="工序" value={loading ? '—' : qty(operationTotal, 0)} icon="list" foot={<span>全部路线工序合计</span>} />
            <Kpi label="标准工时" value={loading ? '—' : qty(standardHours) + ' h'} icon="clock" tone="accent" foot={<span>排产负荷估算口径</span>} />
          </div>

          <Toolbar
            left={(
              <>
                <SearchInput value={keyword} onChange={(event) => { setKeyword(event.target.value); setPage(1) }} placeholder="搜索路线编码、名称、产出物料或备注" />
                <Select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1) }} options={STATUS_OPTIONS} placeholder="全部状态" size="sm" />
              </>
            )}
            right={(
              <>
                <Badge tone="neutral">工作中心 {workCenters.length}</Badge>
                <span className="erp-small erp-muted">共 {routes.length} 条 · 筛选 {filtered.length} 条</span>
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
            batchActions={routeBatchActions}
            footer={filtered.length > 0 ? (
              <Pagination page={safePage} pageSize={pageSize} total={filtered.length}
                onChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(1) }} />
            ) : undefined}
            emptyTitle="还没有工艺路线"
            emptyDescription="按产出物料维护工序、工作中心、标准工时与计件工价；报工按工序顺序取第一个未完工工序，工价直接参与计件工资。"
            emptyAction={<Button size="sm" variant="primary" icon="plus" onClick={openRouteCreate}>新增工艺路线</Button>}
          />

          <div className="erp-small erp-muted" style={{ marginTop: 10 }}>
            工作中心档案（日产能与负责人）在基础资料「车间基础」维护；
            <Button size="xs" variant="link" icon="sliders" onClick={() => navigate('work-centers')}>前往车间基础</Button>
          </div>
        </>
      )}

      <Drawer
        open={routeOpen}
        width="xl"
        title={routeEditing ? '编辑工艺路线' : '新增工艺路线'}
        subtitle="工序行按顺序整体保存，保存成功后替换该路线的全部工序。"
        onClose={closeRoute}
        footer={(
          <>
            <Button variant="ghost" onClick={closeRoute} disabled={routeBusy}>取消</Button>
            <Button variant="primary" onClick={saveRoute} busy={routeBusy}>保存工艺路线</Button>
          </>
        )}
      >
        {routeForm ? (
          <>
            {routeError ? <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}><Icon name="alert-circle" size={14} />{routeError}</div> : null}
            {!workCenters.length ? (
              <div className="erp-warning-box is-warn" style={{ marginBottom: 12 }}>
                <Icon name="alert-triangle" size={14} />
                还没有工作中心，工序无法绑定工作中心。请先到基础资料「车间基础」维护工作中心，再回来创建工艺路线。
              </div>
            ) : null}
            <FormGrid columns={3}>
              <Field label="路线编码" required><Input value={routeForm.code} onChange={(event) => setRouteForm({ ...routeForm, code: event.target.value })} placeholder="如 RT-CTRL-101" /></Field>
              <Field label="产出物料" required>
                <Select value={routeForm.material_id} onChange={(event) => setRouteForm({ ...routeForm, material_id: event.target.value })} options={materialOptions} placeholder={materials.length ? '请选择产出物料' : '先维护物料'} />
              </Field>
              <Field label="路线名称" required><Input value={routeForm.name} onChange={(event) => setRouteForm({ ...routeForm, name: event.target.value })} placeholder="如 控制器整机工艺" /></Field>
              <Field label="版本"><Input value={routeForm.version} onChange={(event) => setRouteForm({ ...routeForm, version: event.target.value })} placeholder="A" /></Field>
              <Field label="状态">
                <Select value={routeForm.status} onChange={(event) => setRouteForm({ ...routeForm, status: event.target.value })} options={[{ value: 'active', label: '启用' }, { value: 'inactive', label: '停用' }]} />
              </Field>
              <Field label="备注"><Input value={routeForm.remark} onChange={(event) => setRouteForm({ ...routeForm, remark: event.target.value })} placeholder="工艺说明" /></Field>
            </FormGrid>
            <div className="erp-divider" />
            <div className="erp-row is-between" style={{ marginBottom: 6 }}>
              <span className="erp-small erp-strong">工序行（{routeOperations.length} 道 · 标准工时 {qty(operationHours)} h）</span>
              <Button size="xs" icon="plus" onClick={addOperation}>添加工序</Button>
            </div>
            <div className="erp-table-wrap">
              <div className="erp-table-scroll">
                <table className="erp-voucher-lines">
                  <thead>
                    <tr>
                      <th style={{ width: 52 }}>序</th>
                      <th style={{ width: 170 }}>工序名称</th>
                      <th style={{ width: 148 }}>工作中心</th>
                      <th style={{ width: 96 }}>标准工时</th>
                      <th style={{ width: 96 }}>计件工价</th>
                      <th>备注</th>
                      <th style={{ width: 40 }} />
                    </tr>
                  </thead>
                  <tbody>
                    {operationRows.map((line) => (
                      <tr key={line.key}>
                        <td><Input size="sm" className="is-num" type="number" value={line.seq} onChange={(event) => updateOperation(line.key, { seq: event.target.value })} ariaLabel="工序顺序" min="1" step="1" /></td>
                        <td><Input size="sm" value={line.name} onChange={(event) => updateOperation(line.key, { name: event.target.value })} ariaLabel="工序名称" placeholder="如 钣金下料" /></td>
                        <td>
                          <Select size="sm" value={line.work_center_id} onChange={(event) => updateOperation(line.key, { work_center_id: event.target.value })} options={workCenterOptions} placeholder={workCenters.length ? '选择工作中心' : '先维护工作中心'} />
                        </td>
                        <td><Input size="sm" className="is-num" type="number" value={line.standard_hours} onChange={(event) => updateOperation(line.key, { standard_hours: event.target.value })} ariaLabel="标准工时" min="0" step="0.1" /></td>
                        <td><Input size="sm" className="is-num" type="number" value={line.piece_rate} onChange={(event) => updateOperation(line.key, { piece_rate: event.target.value })} ariaLabel="计件工价" min="0" step="0.01" /></td>
                        <td><Input size="sm" value={line.remark} onChange={(event) => updateOperation(line.key, { remark: event.target.value })} ariaLabel="工序备注" placeholder="可选" /></td>
                        <td style={{ textAlign: 'center' }}>
                          <RowActions items={[{ key: 'delete', icon: 'trash', label: '删除工序行', danger: true, disabled: routeOperations.length <= 1, onClick: () => removeOperation(line.key) }]} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="erp-small erp-muted" style={{ marginTop: 8 }}>
              工序顺序建议从 1 连续编号；首道工序报工时按 BOM 领料，最后一道工序良品累计达到工单数量即完工。
            </div>
          </>
        ) : null}
      </Drawer>
    </div>
  )
}
