/**
 * 基础资料 · 工艺流程：按产出物料维护工艺与工序，订单下发工单时可直接调用排工，
 * 报工与过站按工序顺序推进。
 *
 * 数据复用 GET /mes/master 的 routes / materials / workCenters 切片，写入复用
 * /mes/process-routes；工序行保存时整单替换该流程的全部工序，旧生产菜单的
 * 工艺路线页已归并到这里。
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

const STATUS_FILTERS = [
  { value: '', label: '全部状态' },
  ...STATUS_OPTIONS,
]

let operationLineSeed = 0

function newOperationLine(patch) {
  operationLineSeed += 1
  return {
    key: 'flow-op-' + operationLineSeed,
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
    .map((operation, index) => newOperationLine({
      seq: String(operation.seq === undefined || operation.seq === null ? index + 1 : operation.seq),
      name: operation.name || '',
      work_center_id: operation.work_center_id === undefined || operation.work_center_id === null ? '' : String(operation.work_center_id),
      standard_hours: String(operation.standard_hours === undefined || operation.standard_hours === null ? 1 : operation.standard_hours),
      piece_rate: String(operation.piece_rate === undefined || operation.piece_rate === null ? 0 : operation.piece_rate),
      remark: operation.remark || '',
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

export default function ProcessFlowsPage() {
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

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(null)
  const [operations, setOperations] = useState([])
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)

  const openCreate = () => {
    setEditing(null)
    setForm({ code: '', material_id: '', name: '', version: 'A', status: 'active', remark: '' })
    setOperations([newOperationLine({ seq: '1' })])
    setFormError('')
    setFormOpen(true)
  }

  const openEdit = (row) => {
    setEditing(row)
    setForm({
      code: row.code || '',
      material_id: row.material_id === undefined || row.material_id === null ? '' : String(row.material_id),
      name: row.name || '',
      version: row.version || 'A',
      status: row.status || 'active',
      remark: row.remark || '',
    })
    setOperations(operationLinesOf(row.operations))
    setFormError('')
    setFormOpen(true)
  }

  const closeForm = () => {
    if (busy) return
    setFormOpen(false)
    setForm(null)
    setEditing(null)
    setOperations([])
    setFormError('')
  }

  const updateOperation = (key, patch) => {
    setOperations((prev) => prev.map((line) => (line.key === key ? { ...line, ...patch } : line)))
  }

  const addOperation = () => {
    setOperations((prev) => [...prev, newOperationLine({ seq: String(prev.length + 1) })])
  }

  const removeOperation = (key) => {
    setOperations((prev) => (prev.length <= 1 ? prev : prev.filter((line) => line.key !== key)))
  }

  const save = async () => {
    if (!form.code.trim()) { setFormError('请填写流程编码。'); return }
    if (!form.name.trim()) { setFormError('请填写流程名称。'); return }
    if (!form.material_id) { setFormError('请选择产出物料。'); return }
    if (!operations.length) { setFormError('至少需要一道工序。'); return }
    for (let index = 0; index < operations.length; index += 1) {
      const line = operations[index]
      if (!String(line.name || '').trim()) { setFormError('第 ' + (index + 1) + ' 道工序缺少名称。'); return }
      if (!line.work_center_id) { setFormError('第 ' + (index + 1) + ' 道工序未选择工作中心。'); return }
      if (!(Number(line.standard_hours) > 0)) { setFormError('第 ' + (index + 1) + ' 道工序标准工时必须大于零。'); return }
      if (Number(line.piece_rate) < 0) { setFormError('第 ' + (index + 1) + ' 道工序计件工价不能为负数。'); return }
    }
    setBusy(true)
    setFormError('')
    try {
      const payload = {
        code: form.code.trim(),
        name: form.name.trim(),
        material_id: Number(form.material_id),
        version: form.version || 'A',
        status: form.status || 'active',
        remark: form.remark || undefined,
        operations: operations.map((line, index) => ({
          seq: Number(line.seq) > 0 ? Number(line.seq) : index + 1,
          name: String(line.name || '').trim(),
          work_center_id: Number(line.work_center_id),
          standard_hours: Number(line.standard_hours) || 0,
          piece_rate: Number(line.piece_rate) || 0,
          remark: line.remark || '',
        })),
      }
      await saveByConvention('/mes/process-routes', payload, editing ? editing.id : 0)
      toast(editing ? '工艺流程已更新' : '工艺流程已新增', 'success')
      setFormOpen(false)
      setForm(null)
      setEditing(null)
      setOperations([])
      query.reload()
    } catch (error) {
      setFormError(error.message || '保存工艺流程失败')
    } finally {
      setBusy(false)
    }
  }

  const remove = async (row) => {
    const ok = await confirm({
      title: '删除工艺流程',
      description: '删除后该物料的新报工将无法取到工序工价，已产生的报工与工资明细不受影响。',
      confirmText: '删除',
      danger: true,
    })
    if (!ok) return
    try {
      await deleteByConvention('/mes/process-routes', row.id)
      toast('工艺流程已删除：' + (row.code || row.name), 'success')
      query.reload()
    } catch (error) {
      toast(error.message || '删除工艺流程失败', 'danger')
    }
  }

  const columns = [
    { key: 'code', title: '流程编码', width: 124, render: (row) => <span className="erp-strong">{row.code}</span> },
    { key: 'name', title: '流程名称', width: 176, render: (row) => row.name },
    {
      key: 'material', title: '产出物料', width: 208,
      render: (row) => (row.material_code || row.material_name
        ? <span><span className="erp-strong">{row.material_code || ''}</span> {row.material_name || ''}</span>
        : <span className="erp-dim">—</span>),
    },
    { key: 'version', title: '版本', width: 62, render: (row) => row.version || 'A' },
    {
      key: 'operations', title: '工序数', width: 76, align: 'right',
      render: (row) => qty(Array.isArray(row.operations) ? row.operations.length : 0, 0),
    },
    {
      key: 'standard_hours', title: '标准工时', width: 100, align: 'right',
      render: (row) => {
        const total = hoursOf(row.operations)
        return total ? <span className="erp-num">{qty(total)} h</span> : <span className="erp-dim">—</span>
      },
    },
    {
      key: 'piece_rate', title: '计件工价合计', width: 118, align: 'right',
      render: (row) => {
        const total = pieceRateOf(row.operations)
        return total ? <span className="erp-num">{qty(total)}</span> : <span className="erp-dim">—</span>
      },
    },
    { key: 'status', title: '状态', width: 82, render: (row) => <StatusBadge status={row.status} /> },
    {
      key: 'actions', title: '操作', width: 96, align: 'center',
      render: (row) => (
        <div onClick={(event) => event.stopPropagation()}>
          <RowActions items={[
            { key: 'edit', icon: 'edit', label: '编辑工艺流程', onClick: () => openEdit(row) },
            { key: 'delete', icon: 'trash', label: '删除工艺流程', danger: true, onClick: () => remove(row) },
          ]} />
        </div>
      ),
    },
  ]

  const operationRows = operations.map((line, index) => ({ ...line, index }))
  const operationHours = operations.reduce((sum, line) => sum + Number(line.standard_hours || 0), 0)
  const operationRate = operations.reduce((sum, line) => sum + Number(line.piece_rate || 0), 0)

  return (
    <div>
      <PageHeader
        title="工艺流程"
        subtitle="按产出物料维护工艺与工序，订单下发工单时可直接调用排工，报工与过站按工序顺序推进"
        actions={(
          <>
            <Button icon="refresh" onClick={() => query.reload()}>刷新</Button>
            <Button icon="activity" onClick={() => navigate('work-centers')}>工作中心维护</Button>
          </>
        )}
      />

      {query.error ? <ErrorBlock error={query.error} onRetry={() => query.reload()} /> : (
        <>
          <div className="erp-kpi-grid" style={{ marginBottom: 10 }}>
            <Kpi label="工艺流程" value={loading ? '—' : qty(routes.length, 0)} icon="activity" foot={<span>按产出物料维护</span>} />
            <Kpi label="启用" value={loading ? '—' : qty(activeCount, 0)} icon="check-circle" foot={<span>报工按启用工艺取工价</span>} />
            <Kpi label="工序总数" value={loading ? '—' : qty(operationTotal, 0)} icon="list" foot={<span>全部流程工序合计</span>} />
            <Kpi label="标准工时合计" value={loading ? '—' : qty(standardHours) + ' h'} icon="clock" tone="accent" foot={<span>排产负荷估算口径</span>} />
          </div>

          <Toolbar
            left={(
              <>
                <SearchInput value={keyword} onChange={(event) => { setKeyword(event.target.value); setPage(1) }} placeholder="搜索流程编码、名称、产出物料或备注" />
                <Select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1) }} options={STATUS_FILTERS} size="sm" ariaLabel="按状态筛选" />
              </>
            )}
            right={(
              <>
                <Badge tone="neutral">工作中心 {workCenters.length}</Badge>
                <span className="erp-small erp-muted">共 {routes.length} 条 · 筛选 {filtered.length} 条</span>
                <Button size="sm" icon="refresh" onClick={() => query.reload()}>刷新</Button>
                <Button size="sm" icon="plus" variant="primary" onClick={openCreate}>新建工艺流程</Button>
              </>
            )}
          />

          <DataTable
            dense
            rows={rows}
            rowKey="id"
            columns={columns}
            loading={loading}
            footer={filtered.length > 0 ? (
              <Pagination page={safePage} pageSize={pageSize} total={filtered.length}
                onChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(1) }} />
            ) : undefined}
            emptyTitle={keyword || status ? '没有匹配的工艺流程' : '还没有工艺流程'}
            emptyDescription={keyword || status
              ? '调整搜索关键字或状态筛选，或清空条件查看全部流程。'
              : '按产出物料维护工序、工作中心、标准工时与计件工价；订单下发工单时可直接调用排工，报工按工序顺序推进。'}
            emptyAction={keyword || status
              ? <Button size="sm" onClick={() => { setKeyword(''); setStatus(''); setPage(1) }}>清空筛选</Button>
              : <Button size="sm" variant="primary" icon="plus" onClick={openCreate}>新建工艺流程</Button>}
          />

          <div className="erp-small erp-muted" style={{ marginTop: 10 }}>
            工作中心档案（日产能与负责人）在基础资料「车间基础」维护；
            <Button size="xs" variant="link" icon="activity" onClick={() => navigate('work-centers')}>前往车间基础</Button>
          </div>
        </>
      )}

      <Drawer
        open={formOpen}
        width="xl"
        title={editing ? '编辑工艺流程' : '新建工艺流程'}
        subtitle="工序行按顺序整体保存，保存成功后替换该流程的全部工序。"
        onClose={closeForm}
        footer={(
          <>
            <Button variant="ghost" onClick={closeForm} disabled={busy}>取消</Button>
            <Button variant="primary" onClick={save} busy={busy}>保存工艺流程</Button>
          </>
        )}
      >
        {form ? (
          <>
            {formError ? <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}><Icon name="alert-circle" size={14} />{formError}</div> : null}
            {!workCenters.length ? (
              <div className="erp-warning-box is-warn" style={{ marginBottom: 12 }}>
                <Icon name="alert-triangle" size={14} />
                还没有工作中心，工序无法绑定工作中心。请先到基础资料「车间基础」维护工作中心，再回来创建工艺流程。
              </div>
            ) : null}
            <FormGrid columns={3}>
              <Field label="流程编码" required><Input value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value })} placeholder="如 GY-CTRL-101" /></Field>
              <Field label="流程名称" required><Input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="如 控制器整机工艺" /></Field>
              <Field label="产出物料" required>
                <Select searchable value={form.material_id} onChange={(event) => setForm({ ...form, material_id: event.target.value })}
                  options={materialOptions} placeholder={materials.length ? '请选择产出物料' : '先维护物料'}
                  searchPlaceholder="输入物料编码或名称搜索…" ariaLabel="产出物料" />
              </Field>
              <Field label="版本"><Input value={form.version} onChange={(event) => setForm({ ...form, version: event.target.value })} placeholder="A" /></Field>
              <Field label="状态">
                <Select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })} options={STATUS_OPTIONS} />
              </Field>
              <Field label="备注"><Input value={form.remark} onChange={(event) => setForm({ ...form, remark: event.target.value })} placeholder="工艺说明" /></Field>
            </FormGrid>
            <div className="erp-divider" />
            <div className="erp-row is-between" style={{ marginBottom: 6 }}>
              <span className="erp-small erp-strong">
                工序行（{operations.length} 道 · 标准工时 {qty(operationHours)} h · 计件工价 {qty(operationRate)}）
              </span>
              <Button size="xs" icon="plus" onClick={addOperation}>添加工序</Button>
            </div>
            <div className="erp-table-wrap">
              <div className="erp-table-scroll">
                <table className="erp-voucher-lines">
                  <thead>
                    <tr>
                      <th style={{ width: 52 }}>顺序</th>
                      <th style={{ width: 176 }}>工序名称</th>
                      <th style={{ width: 156 }}>工作中心</th>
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
                          <Select size="sm" value={line.work_center_id} onChange={(event) => updateOperation(line.key, { work_center_id: event.target.value })} options={workCenterOptions} placeholder={workCenters.length ? '选择工作中心' : '先维护工作中心'} ariaLabel="工作中心" />
                        </td>
                        <td><Input size="sm" className="is-num" type="number" value={line.standard_hours} onChange={(event) => updateOperation(line.key, { standard_hours: event.target.value })} ariaLabel="标准工时" min="0" step="0.1" /></td>
                        <td><Input size="sm" className="is-num" type="number" value={line.piece_rate} onChange={(event) => updateOperation(line.key, { piece_rate: event.target.value })} ariaLabel="计件工价" min="0" step="0.01" /></td>
                        <td><Input size="sm" value={line.remark} onChange={(event) => updateOperation(line.key, { remark: event.target.value })} ariaLabel="工序备注" placeholder="可选" /></td>
                        <td style={{ textAlign: 'center' }}>
                          <RowActions items={[{ key: 'delete', icon: 'trash', label: '删除工序行', danger: true, disabled: operations.length <= 1, onClick: () => removeOperation(line.key) }]} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="erp-small erp-muted" style={{ marginTop: 8 }}>
              工序顺序建议从 1 连续编号；订单下发工单时按启用的工艺流程带入工序，报工与过站只允许当前第一个未完工工序。
            </div>
          </>
        ) : null}
      </Drawer>
    </div>
  )
}
