/**
 * MES 演示数据：工作中心、工艺路线、报工、质量事件与发货记录。
 *
 * 只在工作中心表为空时写入，保证每次打开账套幂等；报工只挂到 ERP 演示工单上，
 * 不修改工单自身状态，也不生成库存流水与凭证，避免绕过生产领料口径影响
 * 库存金额与总账的一致性。演示报工的材料成本留空，真实领料由扫码报工写入。
 */
import {
  all, get, nextNumber, nowStamp, periodOfDate, round2, run, text, transaction,
} from '../services/common.js'

const WORK_CENTERS = [
  { code: 'WC-01', name: '钣金线', capacity: 8, leader: '孙浩' },
  { code: 'WC-02', name: 'SMT 线', capacity: 10, leader: '杨帆' },
  { code: 'WC-03', name: '装配线', capacity: 10, leader: '何军' },
  { code: 'WC-04', name: '测试区', capacity: 6, leader: '罗静' },
]

// 工序顺序与工作中心与 ERP seed 的工单工序一致：钣金下料 / 贴片与装配 / 整机调试与老化。
const ROUTES = [
  {
    code: 'GY-CTRL-101', material: 'FG-CTRL-101', name: '智能控制柜 QK-800 标准工艺',
    operations: [
      { seq: 1, name: '钣金下料', center: '钣金线', hours: 0.8, rate: 8 },
      { seq: 2, name: '贴片与装配', center: 'SMT 线', hours: 1.5, rate: 12 },
      { seq: 3, name: '整机调试与老化', center: '测试区', hours: 1.0, rate: 15 },
    ],
  },
  {
    code: 'GY-BOX-102', material: 'FG-BOX-102', name: '配电箱 PX-400 标准工艺',
    operations: [
      { seq: 1, name: '钣金下料', center: '钣金线', hours: 1.0, rate: 8 },
      { seq: 2, name: '贴片与装配', center: 'SMT 线', hours: 1.2, rate: 12 },
      { seq: 3, name: '整机调试与老化', center: '测试区', hours: 0.8, rate: 15 },
    ],
  },
  {
    code: 'GY-PANEL-103', material: 'FG-PANEL-103', name: '触控操作面板 TP-10 标准工艺',
    operations: [
      { seq: 1, name: '钣金下料', center: '钣金线', hours: 0.6, rate: 8 },
      { seq: 2, name: '贴片与装配', center: 'SMT 线', hours: 1.4, rate: 12 },
      { seq: 3, name: '整机调试与老化', center: '测试区', hours: 0.9, rate: 15 },
    ],
  },
  {
    code: 'GY-HARNESS-104', material: 'FG-HARNESS-104', name: '定制线束组件 HC-600 标准工艺',
    operations: [
      { seq: 1, name: '钣金下料', center: '钣金线', hours: 0.5, rate: 8 },
      { seq: 2, name: '贴片与装配', center: 'SMT 线', hours: 1.0, rate: 12 },
      { seq: 3, name: '整机调试与老化', center: '测试区', hours: 0.6, rate: 15 },
    ],
  },
]

// 报工只覆盖已下达 / 生产中 / 已完工的 12 月工单，计划状态工单不造报工。
const REPORTS = [
  { workOrder: 'WO-202612-0004', seq: 1, operator: 'E011', date: '2026-12-01', good: 40, defect: 0, hours: 2.0 },
  {
    workOrder: 'WO-202612-0004', seq: 1, operator: 'E011', date: '2026-12-02', good: 40, defect: 2, hours: 2.2,
    defectType: '外观划伤', defectReason: '转运过程工件磕碰',
    quality: { disposition: 'rework', handler: 'E013', handledAt: '2026-12-02 17:20:00' },
  },
  { workOrder: 'WO-202612-0004', seq: 1, operator: 'E015', date: '2026-12-02', good: 40, defect: 0, hours: 2.0 },
  { workOrder: 'WO-202612-0004', seq: 2, operator: 'E017', date: '2026-12-03', good: 60, defect: 0, hours: 4.0 },
  {
    workOrder: 'WO-202612-0004', seq: 2, operator: 'E017', date: '2026-12-04', good: 60, defect: 1, hours: 4.2,
    defectType: '焊点虚焊', defectReason: '回流焊温区波动',
    quality: { disposition: 'scrap', handler: 'E013', handledAt: '2026-12-04 18:00:00' },
  },
  { workOrder: 'WO-202612-0004', seq: 3, operator: 'E018', date: '2026-12-04', good: 60, defect: 0, hours: 1.8 },
  { workOrder: 'WO-202612-0004', seq: 3, operator: 'E018', date: '2026-12-05', good: 60, defect: 0, hours: 1.9 },
  {
    workOrder: 'WO-202612-0002', seq: 1, operator: 'E015', date: '2026-12-03', good: 30, defect: 2, hours: 3.0,
    defectType: '尺寸超差', defectReason: '折弯角度偏差',
    quality: { disposition: 'pending', handler: '', handledAt: null },
  },
  { workOrder: 'WO-202612-0002', seq: 1, operator: 'E015', date: '2026-12-04', good: 20, defect: 0, hours: 2.0 },
  { workOrder: 'WO-202612-0002', seq: 2, operator: 'E017', date: '2026-12-06', good: 25, defect: 0, hours: 2.0 },
  { workOrder: 'WO-202612-0002', seq: 2, operator: 'E017', date: '2026-12-07', good: 10, defect: 0, hours: 1.5 },
  { workOrder: 'WO-202612-0002', seq: 2, operator: 'E017', date: '2026-12-07', good: 5, defect: 0, hours: 1.5 },
]

const SHIPMENTS = [
  {
    salesOrder: 'XS-202612-0001', date: '2026-12-06', qty: 6, amount: 311880,
    carrier: '顺捷物流', trackingNo: 'SF-20261206-001', remark: '智能控制柜首批交付',
  },
  {
    salesOrder: 'XS-202612-0003', date: '2026-12-07', qty: 200, amount: 221480,
    carrier: '顺捷物流', trackingNo: 'SF-20261207-002', remark: '线束组件按客户计划发货',
  },
]

function insert(db, table, data) {
  const keys = Object.keys(data)
  const sql = 'INSERT INTO ' + table + ' (' + keys.join(', ') + ') VALUES (' + keys.map(() => '?').join(', ') + ')'
  return Number(run(db, sql, keys.map((key) => data[key])).lastInsertRowid)
}

function countOf(db, sql, params = []) {
  const row = get(db, sql, params)
  return row ? Number(Object.values(row)[0]) || 0 : 0
}

/** 工艺路线按产出物料编码索引，报工时用它取工序工价与标准工时。 */
function routeIndex() {
  const result = new Map()
  for (const route of ROUTES) {
    const operations = new Map()
    for (const operation of route.operations) operations.set(Number(operation.seq), operation)
    result.set(route.material, { route, operations })
  }
  return result
}

function seedMes(db) {
  const centerIds = new Map()
  for (const item of WORK_CENTERS) {
    const id = insert(db, 'mes_work_centers', {
      code: item.code, name: item.name, capacity_per_day: item.capacity, leader: item.leader,
      status: 'active', remark: '', created_at: nowStamp(),
    })
    centerIds.set(item.name, id)
  }

  const routes = routeIndex()
  for (const route of ROUTES) {
    const material = get(db, 'SELECT id FROM materials WHERE code = ?', [route.material])
    if (!material) continue
    const routeId = insert(db, 'mes_process_routes', {
      code: route.code, material_id: Number(material.id), name: route.name, version: 'A',
      status: 'active', remark: '', created_at: nowStamp(),
    })
    for (const operation of route.operations) {
      insert(db, 'mes_process_operations', {
        route_id: routeId, seq: operation.seq, name: operation.name,
        work_center_id: centerIds.get(operation.center) || 0,
        standard_hours: operation.hours, piece_rate: operation.rate, remark: '',
      })
    }
  }

  let reportCount = 0
  let qualityCount = 0
  for (const spec of REPORTS) {
    const workOrder = get(db, 'SELECT * FROM work_orders WHERE number = ?', [spec.workOrder])
    if (!workOrder) continue
    const operation = get(db, 'SELECT * FROM work_order_operations WHERE work_order_id = ? AND seq = ? ORDER BY id LIMIT 1', [
      Number(workOrder.id), spec.seq,
    ])
    if (!operation) continue
    const employee = spec.operator ? get(db, 'SELECT * FROM employees WHERE code = ?', [spec.operator]) : null
    const product = get(db, 'SELECT code FROM materials WHERE id = ?', [workOrder.material_id])
    const routeInfo = product ? routes.get(text(product.code)) : null
    const routeOperation = routeInfo ? routeInfo.operations.get(Number(spec.seq)) : null
    const pieceRate = routeOperation ? round2(routeOperation.rate) : 0
    const period = periodOfDate(spec.date)
    const reportId = insert(db, 'mes_reports', {
      number: nextNumber(db, 'BG', period),
      date: spec.date,
      period,
      work_order_id: Number(workOrder.id),
      operation_id: Number(operation.id),
      operator_id: employee ? Number(employee.id) : null,
      work_center_id: centerIds.get(text(operation.work_center)) || null,
      good_qty: round2(spec.good),
      defect_qty: round2(spec.defect),
      defect_type: text(spec.defectType),
      defect_reason: text(spec.defectReason),
      hours: round2(spec.hours),
      piece_rate: pieceRate,
      piece_wage: round2(spec.good * pieceRate),
      material_cost: 0,
      status: 'posted',
      remark: '',
      created_at: spec.date + ' 17:30:00',
    })
    reportCount += 1
    if (spec.quality) {
      const quality = spec.quality
      const handler = quality.handler ? get(db, 'SELECT name FROM employees WHERE code = ?', [quality.handler]) : null
      insert(db, 'mes_quality_events', {
        report_id: reportId,
        work_order_id: Number(workOrder.id),
        operation_id: Number(operation.id),
        material_id: Number(workOrder.material_id),
        qty: round2(spec.defect),
        defect_type: text(spec.defectType),
        reason: text(spec.defectReason),
        disposition: quality.disposition,
        status: quality.disposition === 'pending' ? 'open' : 'closed',
        handler: handler ? handler.name : '',
        handled_at: quality.handledAt,
        remark: '',
        created_at: spec.date + ' 17:30:00',
      })
      qualityCount += 1
    }
  }

  // 按报工累计回填工序实际工时与状态：良品累计达到工单数量即视为该工序完成。
  const workOrders = all(db, 'SELECT * FROM work_orders ORDER BY id')
  for (const workOrder of workOrders) {
    const operations = all(db, 'SELECT * FROM work_order_operations WHERE work_order_id = ? ORDER BY seq, id', [Number(workOrder.id)])
    for (const operation of operations) {
      const aggregate = get(db, `SELECT COALESCE(SUM(good_qty), 0) AS good, COALESCE(SUM(defect_qty), 0) AS defect,
        COALESCE(SUM(hours), 0) AS hours FROM mes_reports WHERE operation_id = ?`, [Number(operation.id)])
      const reported = aggregate ? Number(aggregate.good) + Number(aggregate.defect) : 0
      if (reported <= 0.004) continue
      const lastReport = get(db, 'SELECT operator_id FROM mes_reports WHERE operation_id = ? ORDER BY date DESC, id DESC LIMIT 1', [Number(operation.id)])
      const operator = lastReport && lastReport.operator_id
        ? get(db, 'SELECT name FROM employees WHERE id = ?', [Number(lastReport.operator_id)])
        : null
      const finished = Number(aggregate.good) >= Number(workOrder.qty) - 0.004
      run(db, 'UPDATE work_order_operations SET actual_hours = ?, operator = ?, status = ? WHERE id = ?', [
        round2(aggregate.hours), operator ? operator.name : '', finished || operation.status === 'done' ? 'done' : 'doing',
        Number(operation.id),
      ])
    }
  }

  let shipmentCount = 0
  for (const spec of SHIPMENTS) {
    const order = get(db, 'SELECT * FROM sales_orders WHERE number = ?', [spec.salesOrder])
    if (!order) continue
    const period = periodOfDate(spec.date)
    insert(db, 'mes_shipments', {
      number: nextNumber(db, 'FH', period),
      date: spec.date,
      period,
      sales_order_id: Number(order.id),
      customer_id: order.customer_id ? Number(order.customer_id) : null,
      qty: round2(spec.qty),
      amount: round2(spec.amount),
      carrier: text(spec.carrier),
      tracking_no: text(spec.trackingNo),
      status: 'shipped',
      remark: text(spec.remark),
      created_at: spec.date + ' 16:00:00',
    })
    shipmentCount += 1
  }

  return {
    seeded: true,
    workCenters: countOf(db, 'SELECT COUNT(*) AS n FROM mes_work_centers'),
    routes: countOf(db, 'SELECT COUNT(*) AS n FROM mes_process_routes'),
    reports: reportCount,
    qualityEvents: qualityCount,
    shipments: shipmentCount,
  }
}

/**
 * 幂等写入 MES 演示数据：已有工作中心时直接跳过，避免覆盖用户维护的车间资料。
 */
export function ensureMesSeed(db) {
  const existing = countOf(db, 'SELECT COUNT(*) AS n FROM mes_work_centers')
  if (existing > 0) return { seeded: false, reason: '已存在工作中心' }
  // 演示数据必须整体写入：中途失败时回滚，避免留下只有工作中心没有报工的半套数据。
  return transaction(db, () => seedMes(db))
}
