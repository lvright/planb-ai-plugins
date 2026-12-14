/**
 * 智能仓储 · 库区规划：按仓库自定义库区与库位，物料归位后用实际库存显示库位数量、
 * 容量与利用率，并支持超容预警与智能推荐上架。
 *
 * 规划层不改动库存主表：物料按仓库归入一个主库位，库位已用数量取该物料库存结存；
 * 因此不会影响既有出入库、批次与成本核算。页面提供库区新建/编辑、库位批量生成、
 * 库位容量维护、物料上架/移出/移库、智能推荐与清空规划。
 */
import { useMemo, useState } from 'react'
import { api } from '../../api.js'
import { useErp, useQuery } from '../../hooks.js'
import {
  Badge, Button, EmptyState, ErrorBlock, Field, FormGrid, Input, Kpi, Modal, PageHeader,
  Progress, Section, Select, Toolbar,
} from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { qty } from '../../format.js'

const ZONE_TYPE_OPTIONS = [
  { value: 'raw', label: '原料区' },
  { value: 'semi', label: '半成品区' },
  { value: 'finished', label: '成品区' },
  { value: 'consumable', label: '辅料 / 易耗品区' },
  { value: 'inspection', label: '待检区' },
  { value: 'defective', label: '不良品区' },
  { value: 'returns', label: '退货区' },
  { value: 'temp', label: '暂存区' },
]

const ZONE_TYPE_LABELS = Object.fromEntries(ZONE_TYPE_OPTIONS.map((item) => [item.value, item.label]))
const COLOR_PRESETS = ['#2f6fed', '#1f7a55', '#d97706', '#c93b2f', '#7c3aed', '#0f766e', '#64748b']
const STATUS_OPTIONS = [{ value: 'active', label: '启用' }, { value: 'inactive', label: '停用' }]

function blankZoneForm() {
  return { open: false, editId: 0, code: '', name: '', zone_type: 'raw', color: COLOR_PRESETS[0], remark: '' }
}

function num(value) {
  return Number(value) || 0
}

function utilizationTone(value) {
  if (value > 100) return 'danger'
  if (value >= 80) return 'warn'
  return 'success'
}

/** 库位卡：显示物料、数量、容量与利用率；点击卡片打开上架/移库。 */
function LocationTile(props) {
  const { location, onAssign, onEdit, onUnassign } = props || {}
  const over = location.over_capacity
  const tone = over ? 'is-over' : (location.utilization >= 80 ? 'is-warn' : (location.empty ? 'is-empty' : 'is-ok'))
  return (
    <div className={'erp-wh-loc ' + tone} role="button" tabIndex={0}
      onClick={() => onAssign(location)}
      onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onAssign(location) } }}>
      <div className="erp-wh-loc-head">
        <b>{location.code}</b>
        <span className="erp-wh-loc-tools">
          {over ? <Badge tone="danger">超容</Badge> : null}
          {location.status !== 'active' ? <Badge tone="neutral">停用</Badge> : null}
          <button type="button" aria-label={'编辑库位 ' + location.code} onClick={(event) => { event.stopPropagation(); onEdit(location) }}>编辑</button>
        </span>
      </div>
      <div className="erp-wh-loc-materials">
        {location.empty ? <span className="erp-wh-empty">空闲库位</span> : null}
        {(location.materials || []).slice(0, 3).map((material) => (
          <div className="erp-wh-material" key={material.material_id}>
            <span className="erp-wh-material-code" title={material.code + ' ' + material.name}>{material.code}</span>
            <span className="erp-wh-material-qty">{qty(material.qty)} {material.unit}</span>
            <button type="button" aria-label={'移出 ' + material.code} onClick={(event) => { event.stopPropagation(); onUnassign(location, material) }}>×</button>
          </div>
        ))}
        {(location.materials || []).length > 3 ? <div className="erp-small erp-muted">另有 {location.materials.length - 3} 种物料</div> : null}
      </div>
      <div className="erp-wh-loc-foot">
        <span>{qty(location.used_qty)} / {location.capacity_qty > 0 ? qty(location.capacity_qty) : '不限'}</span>
        <span>{location.capacity_qty > 0 ? location.utilization.toFixed(1) + '%' : '—'}</span>
      </div>
      <Progress value={location.capacity_qty > 0 ? Math.min(100, location.utilization) : 0} tone={utilizationTone(location.utilization)} />
    </div>
  )
}

export default function WarehousePlanningPage() {
  const { toast, confirm, can } = useErp()
  const canWrite = can('business.write')
  const [warehouseId, setWarehouseId] = useState('')
  const planningQuery = useQuery('/inventory/planning', { warehouseId })
  const data = planningQuery.data || {}
  const warehouse = data.warehouse || null
  const warehouses = Array.isArray(data.warehouses) ? data.warehouses : []
  const zones = Array.isArray(data.zones) ? data.zones : []
  const unassigned = Array.isArray(data.unassigned) ? data.unassigned : []
  const summary = data.summary || {}
  const selectedWarehouseId = warehouseId || (warehouse ? String(warehouse.id) : '')

  const [zoneForm, setZoneForm] = useState(blankZoneForm)
  const [zoneBusy, setZoneBusy] = useState(false)
  const [zoneError, setZoneError] = useState('')

  const [genForm, setGenForm] = useState({ open: false, zoneId: 0, zoneCode: '', rows: '2', cols: '3', capacity_qty: '1000', prefix: '' })
  const [genBusy, setGenBusy] = useState(false)
  const [genError, setGenError] = useState('')

  const [locForm, setLocForm] = useState({ open: false, location: null, name: '', capacity_qty: '0', status: 'active', remark: '' })
  const [locBusy, setLocBusy] = useState(false)
  const [locError, setLocError] = useState('')

  const [assignForm, setAssignForm] = useState({ open: false, locationId: '', materialId: '' })
  const [assignBusy, setAssignBusy] = useState(false)
  const [assignError, setAssignError] = useState('')

  const [autoBusy, setAutoBusy] = useState(false)

  const allLocations = useMemo(() => zones.flatMap((zone) => (zone.locations || []).map((location) => ({ ...location, zone_name: zone.name, zone_code: zone.code }))), [zones])
  const locationOptions = useMemo(() => allLocations
    .filter((location) => location.status === 'active')
    .map((location) => ({
      value: String(location.id),
      label: location.zone_name + ' / ' + location.code + (location.capacity_qty > 0 ? '（剩余 ' + qty(location.remaining_qty) + '）' : '（不限量）'),
    })), [allLocations])
  const materialMap = useMemo(() => {
    const map = new Map()
    for (const material of unassigned) map.set(Number(material.material_id), material)
    for (const zone of zones) for (const location of zone.locations || []) {
      for (const material of location.materials || []) {
        if (!map.has(Number(material.material_id))) map.set(Number(material.material_id), material)
      }
    }
    return map
  }, [zones, unassigned])
  const materialOptions = useMemo(() => [...materialMap.values()]
    .sort((left, right) => String(left.code).localeCompare(String(right.code)))
    .map((material) => ({
      value: String(material.material_id),
      label: material.code + ' ' + material.name + ' · 库存 ' + qty(material.qty) + ' ' + (material.unit || ''),
    })), [materialMap])
  const currentAssignLocation = allLocations.find((location) => String(location.id) === String(assignForm.locationId)) || null
  const currentAssignMaterial = assignForm.materialId ? materialMap.get(Number(assignForm.materialId)) : null
  const assignOver = Boolean(currentAssignLocation && currentAssignMaterial && currentAssignLocation.capacity_qty > 0 &&
    Number(currentAssignLocation.used_qty) + Number(currentAssignMaterial.qty) > Number(currentAssignLocation.capacity_qty))

  const openCreateZone = () => {
    setZoneError('')
    setZoneForm({ ...blankZoneForm(), open: true })
  }
  const openEditZone = (zone) => {
    setZoneError('')
    setZoneForm({ open: true, editId: zone.id, code: zone.code, name: zone.name, zone_type: zone.zone_type, color: zone.color || COLOR_PRESETS[0], remark: zone.remark || '' })
  }
  const saveZone = async () => {
    setZoneError('')
    if (!String(zoneForm.name || '').trim()) { setZoneError('库区名称不能为空。'); return }
    if (!String(zoneForm.code || '').trim()) { setZoneError('库区编码不能为空。'); return }
    setZoneBusy(true)
    try {
      const payload = { code: zoneForm.code.trim(), name: zoneForm.name.trim(), zone_type: zoneForm.zone_type, color: zoneForm.color, remark: zoneForm.remark }
      if (zoneForm.editId) await api.put('/inventory/zones/' + zoneForm.editId, payload)
      else await api.post('/inventory/zones', { ...payload, warehouse_id: Number(selectedWarehouseId) })
      toast(zoneForm.editId ? '库区已更新' : '库区已创建', 'success')
      setZoneForm(blankZoneForm())
      planningQuery.reload()
    } catch (error) {
      setZoneError(error.message || '保存库区失败')
    } finally { setZoneBusy(false) }
  }
  const deleteZone = async (zone) => {
    const ok = await confirm({ title: '删除库区', message: '确认删除库区「' + zone.name + '」及其下空库位？有物料归位时会拒绝删除。', confirmText: '删除' })
    if (!ok) return
    try {
      await api.del('/inventory/zones/' + zone.id)
      toast('库区已删除', 'success')
      planningQuery.reload()
    } catch (error) { toast(error.message || '删除库区失败', 'danger') }
  }

  const openGenerate = (zone) => {
    setGenError('')
    setGenForm({ open: true, zoneId: zone.id, zoneCode: zone.code, rows: '2', cols: '3', capacity_qty: '1000', prefix: zone.code })
  }
  const generateLocations = async () => {
    setGenError('')
    const rows = Number(genForm.rows) || 0
    const cols = Number(genForm.cols) || 0
    if (rows < 1 || rows > 20 || cols < 1 || cols > 20) { setGenError('行列数需在 1-20 之间。'); return }
    setGenBusy(true)
    try {
      const result = await api.post('/inventory/zones/' + genForm.zoneId + '/locations/generate', {
        rows, cols, capacity_qty: Number(genForm.capacity_qty) || 0, prefix: genForm.prefix || genForm.zoneCode,
      })
      toast('已生成 ' + result.created + ' 个库位', 'success')
      setGenForm({ open: false, zoneId: 0, zoneCode: '', rows: '2', cols: '3', capacity_qty: '1000', prefix: '' })
      planningQuery.reload()
    } catch (error) {
      setGenError(error.message || '生成库位失败')
    } finally { setGenBusy(false) }
  }
  const openEditLocation = (location) => {
    setLocError('')
    setLocForm({ open: true, location, name: location.name || location.code, capacity_qty: String(location.capacity_qty || 0), status: location.status || 'active', remark: location.remark || '' })
  }
  const saveLocation = async () => {
    if (!locForm.location) return
    setLocError('')
    if (Number(locForm.capacity_qty) < 0) { setLocError('容量不能为负数。'); return }
    setLocBusy(true)
    try {
      await api.put('/inventory/locations/' + locForm.location.id, {
        name: locForm.name, capacity_qty: Number(locForm.capacity_qty) || 0, status: locForm.status, remark: locForm.remark,
      })
      toast('库位已更新', 'success')
      setLocForm({ open: false, location: null, name: '', capacity_qty: '0', status: 'active', remark: '' })
      planningQuery.reload()
    } catch (error) {
      setLocError(error.message || '保存库位失败')
    } finally { setLocBusy(false) }
  }
  const deleteLocation = async () => {
    if (!locForm.location) return
    const ok = await confirm({ title: '删除库位', message: '确认删除库位「' + locForm.location.code + '」？有物料归位时会拒绝删除。', confirmText: '删除' })
    if (!ok) return
    try {
      await api.del('/inventory/locations/' + locForm.location.id)
      toast('库位已删除', 'success')
      setLocForm({ open: false, location: null, name: '', capacity_qty: '0', status: 'active', remark: '' })
      planningQuery.reload()
    } catch (error) { toast(error.message || '删除库位失败', 'danger') }
  }

  const openAssign = (location, material) => {
    setAssignError('')
    let locationId = location ? String(location.id) : ''
    if (!locationId && material) {
      const fit = allLocations.find((item) => item.status === 'active' && (item.capacity_qty === 0 || item.used_qty + Number(material.qty) <= item.capacity_qty))
      locationId = fit ? String(fit.id) : (locationOptions.length ? locationOptions[0].value : '')
    }
    setAssignForm({ open: true, locationId, materialId: material ? String(material.material_id) : '' })
  }
  const saveAssign = async () => {
    setAssignError('')
    if (!assignForm.locationId) { setAssignError('请选择库位。'); return }
    if (!assignForm.materialId) { setAssignError('请选择物料。'); return }
    setAssignBusy(true)
    try {
      await api.post('/inventory/locations/' + assignForm.locationId + '/assign', { material_id: Number(assignForm.materialId) })
      toast('物料已归位', 'success')
      setAssignForm({ open: false, locationId: '', materialId: '' })
      planningQuery.reload()
    } catch (error) {
      setAssignError(error.message || '物料归位失败')
    } finally { setAssignBusy(false) }
  }
  const unassign = async (location, material) => {
    const ok = await confirm({ title: '移出库位', message: '确认把「' + material.code + '」从库位 ' + location.code + ' 移出？库存数量不变。', confirmText: '移出' })
    if (!ok) return
    try {
      await api.post('/inventory/locations/' + location.id + '/unassign', { material_id: material.material_id })
      toast('物料已移出库位', 'success')
      planningQuery.reload()
    } catch (error) { toast(error.message || '移出库位失败', 'danger') }
  }
  const autoSlot = async () => {
    const ok = await confirm({ title: '智能推荐上架', message: '按物料类别与库位容量自动推荐上架，待检/不良/退货区不参与。确认执行？', confirmText: '开始推荐' })
    if (!ok) return
    setAutoBusy(true)
    try {
      const result = await api.post('/inventory/planning/auto-slot', { warehouseId: Number(selectedWarehouseId) })
      toast('智能推荐完成：上架 ' + result.assigned_count + ' 个物料' + (result.skipped_count ? '，' + result.skipped_count + ' 个暂无合适容量' : ''), result.skipped_count ? 'warning' : 'success')
      planningQuery.reload()
    } catch (error) { toast(error.message || '智能推荐失败', 'danger') } finally { setAutoBusy(false) }
  }
  const clearPlanning = async () => {
    const ok = await confirm({ title: '清空库位归位', message: '确认清空本仓库全部物料归位？库区与库位保留，库存数量不变。', confirmText: '清空' })
    if (!ok) return
    try {
      const result = await api.post('/inventory/planning/clear', { warehouseId: Number(selectedWarehouseId) })
      toast('已清空 ' + result.removed + ' 条归位记录', 'success')
      planningQuery.reload()
    } catch (error) { toast(error.message || '清空规划失败', 'danger') }
  }

  if (planningQuery.error) {
    return <ErrorBlock error={planningQuery.error} onRetry={() => planningQuery.reload()} />
  }

  const hasZones = zones.length > 0
  const utilization = summary.utilization || 0
  return (
    <div>
      <PageHeader
        title="库区规划"
        subtitle="智能仓储 · 自定义库区与库位、物料归位，按实际库存查看数量、容量与利用率"
        actions={(
          <>
            {canWrite ? <Button icon="activity" onClick={autoSlot} busy={autoBusy} disabled={!hasZones || !unassigned.length}>智能推荐上架</Button> : null}
            {canWrite ? <Button icon="plus" variant="primary" onClick={openCreateZone}>新建库区</Button> : null}
          </>
        )}
      />
      <div className="erp-kpi-grid is-4" style={{ marginBottom: 12 }}>
        <Kpi label="库区 / 库位" value={qty(summary.zone_count, 0) + ' / ' + qty(summary.location_count, 0)} icon="grid" foot={<span>{warehouse ? warehouse.name : '未选择仓库'}</span>} />
        <Kpi label="已规划物料" value={qty(summary.assigned_material_count, 0)} icon="package" foot={<span>{qty(summary.empty_location_count, 0)} 个空闲库位</span>} />
        <Kpi label="容量利用率" value={utilization.toFixed(1) + '%'} icon="activity" tone={utilization >= 80 ? 'warn' : undefined} foot={<span>已用 {qty(summary.used_qty)} / 容量 {qty(summary.capacity_qty)}</span>} />
        <Kpi label="超容 / 未规划" value={qty(summary.over_location_count, 0) + ' / ' + qty(summary.unassigned_material_count, 0)} icon="alert-triangle" tone={Number(summary.over_location_count) > 0 ? 'warn' : undefined} foot={<span>未规划库存 {qty(summary.unassigned_qty)}</span>} />
      </div>

      <Toolbar
        left={(
          <>
            <span className="erp-toolbar-label">仓库</span>
            <Select value={selectedWarehouseId} onChange={(event) => setWarehouseId(event.target.value)}
              options={warehouses.map((item) => ({ value: String(item.id), label: item.code + ' ' + item.name }))} placeholder="选择仓库" />
            <Button icon="refresh" onClick={() => planningQuery.reload()}>刷新</Button>
            {canWrite && summary.assigned_material_count > 0 ? <Button icon="rotate-ccw" onClick={clearPlanning}>清空归位</Button> : null}
          </>
        )}
        right={<span className="erp-small erp-muted">容量按库存数量口径；0 表示不限量</span>}
      />

      {!hasZones ? (
        <Section>
          <EmptyState
            icon="grid"
            title="还没有库区规划"
            description={warehouse ? '先为「' + warehouse.name + '」创建库区，再批量生成库位并归位物料。' : '先选择仓库，再创建库区与库位。'}
            action={canWrite ? <Button variant="primary" icon="plus" onClick={openCreateZone}>新建库区</Button> : undefined}
          />
        </Section>
      ) : (
        <div className="erp-wh-planning">
          <div className="erp-wh-zones">
            {zones.map((zone) => (
              <Section
                key={zone.id}
                title={(
                  <span className="erp-wh-zone-title">
                    <span className="erp-wh-zone-dot" style={{ background: zone.color || '#2f6fed' }} />
                    <span>{zone.name}</span>
                    <span className="erp-small erp-muted">{zone.code} · {zone.zone_type_label || ZONE_TYPE_LABELS[zone.zone_type]}</span>
                  </span>
                )}
                icon="grid"
                extra={(
                  <span className="erp-wh-zone-extra">
                    <span className="erp-small erp-muted">{zone.locations.length} 库位 · {zone.assigned_count} 物料</span>
                    {zone.over_location_count ? <Badge tone="danger">{zone.over_location_count} 超容</Badge> : null}
                    {canWrite ? (
                      <>
                        <Button size="xs" variant="ghost" icon="plus" onClick={() => openGenerate(zone)}>库位</Button>
                        <Button size="xs" variant="ghost" icon="edit" onClick={() => openEditZone(zone)}>编辑</Button>
                        <Button size="xs" variant="ghost" icon="x-circle" onClick={() => deleteZone(zone)}>删除</Button>
                      </>
                    ) : null}
                  </span>
                )}
              >
                {zone.locations.length ? (
                  <div className="erp-wh-locations">
                    {zone.locations.map((location) => (
                      <LocationTile key={location.id} location={location} onAssign={(loc) => openAssign(loc)}
                        onEdit={openEditLocation} onUnassign={unassign} />
                    ))}
                  </div>
                ) : (
                  <div className="erp-wh-zone-empty">
                    <span>该库区还没有库位，按行列批量生成后即可归位物料。</span>
                    {canWrite ? <Button size="sm" icon="plus" onClick={() => openGenerate(zone)}>生成库位</Button> : null}
                  </div>
                )}
                <div className="erp-wh-zone-foot">
                  <span>已用 {qty(zone.used_qty)} / 容量 {qty(zone.capacity_qty)}</span>
                  <span>{zone.utilization.toFixed(1)}%</span>
                </div>
                <Progress value={Math.min(100, zone.utilization)} tone={utilizationTone(zone.utilization)} />
              </Section>
            ))}
          </div>

          <div className="erp-wh-side">
            <Section title="未规划物料" icon="package" extra={<span className="erp-small erp-muted">{unassigned.length} 种 · {qty(summary.unassigned_qty)}</span>} flush>
              {unassigned.length ? (
                <div className="erp-wh-unassigned">
                  {unassigned.map((material) => (
                    <div className="erp-wh-unassigned-item" key={material.material_id}>
                      <div className="erp-wh-unassigned-main">
                        <span className="erp-strong">{material.code}</span>
                        <span className="erp-small erp-muted" title={material.name}>{material.name}</span>
                      </div>
                      <div className="erp-wh-unassigned-side">
                        <span className="erp-mono-num">{qty(material.qty)} {material.unit || ''}</span>
                        {canWrite ? <Button size="xs" variant="outline" onClick={() => openAssign(null, material)}>上架</Button> : null}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="erp-small erp-muted" style={{ padding: '14px 12px' }}>当前仓库物料均已归位。</div>
              )}
            </Section>
            {warehouse ? (
              <div className="erp-wh-legend">
                <span><i className="is-ok" />容量正常</span>
                <span><i className="is-warn" />接近容量</span>
                <span><i className="is-over" />超过容量</span>
              </div>
            ) : null}
          </div>
        </div>
      )}

      <Modal open={zoneForm.open} size="md" title={zoneForm.editId ? '编辑库区' : '新建库区'}
        onClose={() => setZoneForm(blankZoneForm())}
        footer={(
          <>
            <Button variant="ghost" onClick={() => setZoneForm(blankZoneForm())} disabled={zoneBusy}>取消</Button>
            <Button variant="primary" busy={zoneBusy} onClick={saveZone}>{zoneForm.editId ? '保存修改' : '创建库区'}</Button>
          </>
        )}>
        {zoneError ? <div className="erp-warning-box is-danger" style={{ marginBottom: 10 }}><Icon name="alert-circle" size={14} />{zoneError}</div> : null}
        <FormGrid columns={2}>
          <Field label="库区编码" required hint="同一仓库内唯一，如 A / RAW-01"><Input value={zoneForm.code} onChange={(event) => setZoneForm({ ...zoneForm, code: event.target.value })} placeholder="A" /></Field>
          <Field label="库区名称" required><Input value={zoneForm.name} onChange={(event) => setZoneForm({ ...zoneForm, name: event.target.value })} placeholder="原料区 A" /></Field>
          <Field label="库区类型" required><Select value={zoneForm.zone_type} onChange={(event) => setZoneForm({ ...zoneForm, zone_type: event.target.value })} options={ZONE_TYPE_OPTIONS} /></Field>
          <Field label="库区颜色" hint="用于看板区分"><Select value={zoneForm.color} onChange={(event) => setZoneForm({ ...zoneForm, color: event.target.value })} options={COLOR_PRESETS.map((color) => ({ value: color, label: color }))} /></Field>
          <Field label="备注" span={2}><Input value={zoneForm.remark} onChange={(event) => setZoneForm({ ...zoneForm, remark: event.target.value })} placeholder="如：靠近收货口、恒温区" /></Field>
        </FormGrid>
      </Modal>

      <Modal open={genForm.open} size="md" title={'生成库位 · ' + genForm.zoneCode} onClose={() => setGenForm({ ...genForm, open: false })}
        footer={(
          <>
            <Button variant="ghost" onClick={() => setGenForm({ ...genForm, open: false })} disabled={genBusy}>取消</Button>
            <Button variant="primary" busy={genBusy} onClick={generateLocations}>生成 {Math.max(1, Number(genForm.rows) || 1) * Math.max(1, Number(genForm.cols) || 1)} 个库位</Button>
          </>
        )}>
        {genError ? <div className="erp-warning-box is-danger" style={{ marginBottom: 10 }}><Icon name="alert-circle" size={14} />{genError}</div> : null}
        <FormGrid columns={2}>
          <Field label="行数" required hint="1-20 行"><Input type="number" value={genForm.rows} onChange={(event) => setGenForm({ ...genForm, rows: event.target.value })} min="1" max="20" /></Field>
          <Field label="列数" required hint="1-20 列"><Input type="number" value={genForm.cols} onChange={(event) => setGenForm({ ...genForm, cols: event.target.value })} min="1" max="20" /></Field>
          <Field label="每库位容量" hint="按数量口径，0 表示不限量"><Input type="number" value={genForm.capacity_qty} onChange={(event) => setGenForm({ ...genForm, capacity_qty: event.target.value })} min="0" /></Field>
          <Field label="编码前缀" hint="默认库区编码"><Input value={genForm.prefix} onChange={(event) => setGenForm({ ...genForm, prefix: event.target.value })} placeholder={genForm.zoneCode} /></Field>
        </FormGrid>
        <div className="erp-small erp-muted" style={{ marginTop: 8 }}>示例：{genForm.prefix || genForm.zoneCode}-01-01、{genForm.prefix || genForm.zoneCode}-01-02；同库区已有相同编码时需换前缀。</div>
      </Modal>

      <Modal open={locForm.open} size="md" title="编辑库位" onClose={() => setLocForm({ ...locForm, open: false })}
        footer={(
          <>
            <Button variant="ghost" onClick={() => setLocForm({ ...locForm, open: false })} disabled={locBusy}>取消</Button>
            <Button variant="outline" icon="x-circle" onClick={deleteLocation} disabled={locBusy}>删除库位</Button>
            <Button variant="primary" busy={locBusy} onClick={saveLocation}>保存</Button>
          </>
        )}>
        {locError ? <div className="erp-warning-box is-danger" style={{ marginBottom: 10 }}><Icon name="alert-circle" size={14} />{locError}</div> : null}
        <FormGrid columns={2}>
          <Field label="库位编码"><Input value={locForm.location ? locForm.location.code : ''} disabled /></Field>
          <Field label="库位名称" required><Input value={locForm.name} onChange={(event) => setLocForm({ ...locForm, name: event.target.value })} /></Field>
          <Field label="容量（数量）" hint="0 表示不限量"><Input type="number" value={locForm.capacity_qty} onChange={(event) => setLocForm({ ...locForm, capacity_qty: event.target.value })} min="0" /></Field>
          <Field label="状态"><Select value={locForm.status} onChange={(event) => setLocForm({ ...locForm, status: event.target.value })} options={STATUS_OPTIONS} /></Field>
          <Field label="备注" span={2}><Input value={locForm.remark} onChange={(event) => setLocForm({ ...locForm, remark: event.target.value })} /></Field>
        </FormGrid>
        {locForm.location ? <div className="erp-small erp-muted" style={{ marginTop: 8 }}>当前已用 {qty(locForm.location.used_qty)}，容量 {locForm.location.capacity_qty > 0 ? qty(locForm.location.capacity_qty) : '不限'}。</div> : null}
      </Modal>

      <Modal open={assignForm.open} size="md" title="物料上架 / 移库" onClose={() => setAssignForm({ open: false, locationId: '', materialId: '' })}
        footer={(
          <>
            <Button variant="ghost" onClick={() => setAssignForm({ open: false, locationId: '', materialId: '' })} disabled={assignBusy}>取消</Button>
            <Button variant="primary" busy={assignBusy} onClick={saveAssign}>确认归位</Button>
          </>
        )}>
        {assignError ? <div className="erp-warning-box is-danger" style={{ marginBottom: 10 }}><Icon name="alert-circle" size={14} />{assignError}</div> : null}
        <FormGrid columns={2}>
          <Field label="目标库位" required><Select value={assignForm.locationId} onChange={(event) => setAssignForm({ ...assignForm, locationId: event.target.value })} options={locationOptions} placeholder="选择库位" searchable /></Field>
          <Field label="物料" required hint="同一仓库一个物料只保留一个主库位"><Select value={assignForm.materialId} onChange={(event) => setAssignForm({ ...assignForm, materialId: event.target.value })} options={materialOptions} placeholder="选择物料" searchable /></Field>
        </FormGrid>
        {currentAssignLocation && currentAssignMaterial ? (
          <div className={assignOver ? 'erp-warning-box is-warn' : 'erp-warning-box is-info'} style={{ marginTop: 10 }}>
            <Icon name={assignOver ? 'alert-triangle' : 'info'} size={14} />
            <span>
              当前库位已用 {qty(currentAssignLocation.used_qty)}，容量 {currentAssignLocation.capacity_qty > 0 ? qty(currentAssignLocation.capacity_qty) : '不限'}；
              物料库存 {qty(currentAssignMaterial.qty)} {currentAssignMaterial.unit || ''}。
              {assignOver ? ' 归位后将超过库位容量，请确认容量或换库位。' : ''}
            </span>
          </div>
        ) : null}
      </Modal>
    </div>
  )
}
