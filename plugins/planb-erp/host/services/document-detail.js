/**
 * 单据详情统一查询：审批流抽屉、联查抽屉等场景按单据类型 + 主键读取完整单据详情，
 * 返回父级（表头）字段与明细行，避免各界面重复拼接或只展示审批单摘要。
 *
 * 只读服务：直接复用各业务域已有详情查询，不写库；未知类型、主键不合法与单据不存在
 * 都以中文 Error 返回，由路由统一转 400。
 */
import { all, get, int, round2, text } from './common.js'
import { getSalesOrder } from './sales.js'
import { getPurchaseOrder } from './purchase.js'
import { getPurchaseRequisition } from './requisitions.js'
import { getSalesQuotation } from './quotations.js'
import { getSalesContract } from './sales-contracts.js'
import { getSubcontractOrder } from './subcontracting.js'
import { getEngineeringChange } from './engineering-changes.js'
import { getReceipt, getPayment } from './arap.js'

const STATUS_LABELS = {
  draft: '草稿', submitted: '已提交', confirmed: '已确认', approved: '已审批', rejected: '已驳回',
  converted: '已转单', closed: '已关闭', cancelled: '已作废', cancelled_order: '已作废',
  active: '生效中', inactive: '已停用', expired: '已失效', reviewing: '审批中', applied: '已应用',
  audited: '已审核', posted: '已过账', received: '已收货', partially_received: '部分收货',
  shipped: '已发货', completed: '已完成', executing: '执行中', terminated: '已终止',
  released: '已下达', in_progress: '生产中', paused: '已暂停', planned: '已计划',
  pending: '待审批', converted_order: '已转订单', imported: '已引入',
}

export const DOCUMENT_DETAIL_LABELS = {
  sales_order: '销售订单',
  purchase_order: '采购订单',
  purchase_requisition: '采购申请单',
  sales_quotation: '销售报价单',
  sales_contract: '销售合同',
  subcontract_order: '委外订单',
  engineering_change: '工程变更',
  sales_price_policy: '销售价格政策',
  purchase_price_policy: '采购价格政策',
  receipt: '收款单',
  payment: '付款单',
}

function statusLabelOf(value) {
  const key = text(value)
  return STATUS_LABELS[key] || key || '—'
}

function moneyField(label, value) {
  return { label, value: round2(value), kind: 'money' }
}

function textField(label, value) {
  const result = value === undefined || value === null ? '' : String(value)
  return { label, value: result }
}

function dateField(label, value) {
  return { label, value: text(value) }
}

function buildFields(type, row) {
  const fields = []
  const push = (item) => { if (item && item.value !== '' && item.value !== undefined && item.value !== null) fields.push(item) }
  if (type === 'sales_order') {
    push(textField('单据编号', row.number)); push(dateField('单据日期', row.date)); push(textField('会计期间', row.period))
    push(textField('客户', row.customer_name)); push(textField('销售合同', row.contract_number)); push(textField('业务员', row.salesman))
    push(textField('发货仓库', row.warehouse_name)); push(dateField('交期', row.delivery_date)); push(textField('单据状态', statusLabelOf(row.status)))
    push(textField('审批状态', statusLabelOf(row.approval_status || 'none'))); push(moneyField('不含税金额', row.amount))
    push(moneyField('税额', row.tax_amount)); push(moneyField('价税合计', row.total)); push(textField('备注', row.remark))
  } else if (type === 'purchase_order') {
    push(textField('单据编号', row.number)); push(dateField('单据日期', row.date)); push(textField('会计期间', row.period))
    push(textField('供应商', row.supplier_name)); push(textField('采购员', row.buyer)); push(textField('收货仓库', row.warehouse_name))
    push(dateField('到货日期', row.arrival_date)); push(textField('来源采购申请', row.requisition_number)); push(textField('单据状态', statusLabelOf(row.status)))
    push(textField('审批状态', statusLabelOf(row.approval_status || 'none'))); push(moneyField('不含税金额', row.amount))
    push(moneyField('税额', row.tax_amount)); push(moneyField('价税合计', row.total)); push(textField('备注', row.remark))
  } else if (type === 'purchase_requisition') {
    push(textField('申请单号', row.number)); push(dateField('申请日期', row.date)); push(textField('申请部门', row.department_name))
    push(textField('申请人', row.applicant)); push(dateField('需求日期', row.required_date)); push(textField('状态', statusLabelOf(row.status)))
    push(moneyField('不含税金额', row.amount)); push(moneyField('税额', row.tax_amount)); push(moneyField('价税合计', row.total))
    push(textField('备注', row.remark))
  } else if (type === 'sales_quotation') {
    push(textField('报价单号', row.number)); push(dateField('报价日期', row.date)); push(textField('客户', row.customer_name))
    push(dateField('有效期至', row.valid_until)); push(textField('状态', statusLabelOf(row.status)))
    push(moneyField('不含税金额', row.amount)); push(moneyField('税额', row.tax_amount)); push(moneyField('价税合计', row.total))
    push(textField('备注', row.remark))
  } else if (type === 'sales_contract') {
    push(textField('合同编号', row.number)); push(dateField('签订日期', row.date)); push(textField('客户', row.customer_name))
    push(dateField('开始日期', row.start_date)); push(dateField('结束日期', row.end_date)); push(textField('负责人', row.owner))
    push(textField('状态', statusLabelOf(row.status))); push(moneyField('不含税金额', row.amount)); push(moneyField('税额', row.tax_amount))
    push(moneyField('价税合计', row.total)); push(textField('合同条款', row.terms)); push(textField('备注', row.remark))
  } else if (type === 'subcontract_order') {
    push(textField('委外单号', row.number)); push(dateField('委外日期', row.date)); push(textField('供应商', row.supplier_name))
    push(textField('委外成品', [row.material_code, row.material_name].filter(Boolean).join(' '))); push(textField('BOM', row.bom_code))
    push({ label: '委外数量', value: round2(row.qty), kind: 'number' }); push(moneyField('加工单价', row.price))
    push(moneyField('加工费金额', row.amount)); push(textField('计划起止', [row.plan_start, row.plan_end].filter(Boolean).join(' ~ ')))
    push(textField('状态', statusLabelOf(row.status))); push(textField('备注', row.remark))
  } else if (type === 'engineering_change') {
    push(textField('变更单号', row.number)); push(textField('变更类型', row.type)); push(textField('变更标题', row.title))
    push(textField('物料', [row.material_code, row.material_name].filter(Boolean).join(' '))); push(textField('申请人', row.applicant))
    push(textField('审核人', row.reviewer)); push(textField('状态', statusLabelOf(row.status))); push(dateField('变更日期', row.date))
    push(textField('变更原因', row.reason)); push(textField('变更说明', row.description)); push(textField('备注', row.remark))
  } else if (type === 'sales_price_policy' || type === 'purchase_price_policy') {
    const sales = type === 'sales_price_policy'
    push(textField('政策编号', '#' + row.id)); push(textField(sales ? '客户' : '供应商', row.partner_name))
    push(textField('物料', [row.material_code, row.material_name].filter(Boolean).join(' ')))
    push(moneyField('价格', row.price)); push({ label: '税率%', value: round2(row.tax_rate), kind: 'number' })
    push(dateField('生效日期', row.effective_from)); push(dateField('失效日期', row.effective_to))
    push(textField('状态', statusLabelOf(row.status))); push(textField('备注', row.remark))
  } else if (type === 'receipt' || type === 'payment') {
    const isReceipt = type === 'receipt'
    push(textField(isReceipt ? '收款单号' : '付款单号', row.number)); push(dateField('单据日期', row.date))
    push(textField(isReceipt ? '客户' : '供应商', isReceipt ? row.customer_name : row.supplier_name))
    push(textField('结算方式', row.settlement_name || row.method)); push(textField('银行账户', row.bank_account_name))
    push(moneyField('金额', row.amount)); push(textField('状态', statusLabelOf(row.status)))
    push(textField('摘要', row.remark))
  }
  return fields
}

function lineRowsOf(type, detail) {
  if (type === 'sales_order' || type === 'purchase_order' || type === 'purchase_requisition' || type === 'sales_quotation' || type === 'sales_contract') {
    return (detail.lines || []).map((line) => ({ ...line }))
  }
  if (type === 'subcontract_order') return (detail.materials || []).map((line) => ({ ...line }))
  return []
}

function normalizeLine(type, line, index) {
  const qtyKey = type === 'subcontract_order' ? 'required_qty' : 'qty'
  const material = [line.material_code, line.material_name].filter(Boolean).join(' ')
  return {
    id: line.id === undefined ? index : line.id,
    seq: index + 1,
    material: material || '—',
    spec: text(line.material_spec || line.spec),
    unit: text(line.unit),
    qty: round2(line[qtyKey]),
    price: round2(line.price),
    amount: round2(line.amount),
    tax_amount: round2(line.tax_amount),
    total: round2(line.total),
    remark: text(line.remark),
  }
}

/** 单据详情：返回父级字段、明细、金额合计与状态标签，供审批与联查界面直接渲染。 */
export function documentDetail(store, typeInput, idInput) {
  const db = store.requireDb()
  const type = text(typeInput)
  const id = int(idInput)
  if (!DOCUMENT_DETAIL_LABELS[type]) throw new Error('不支持的单据类型：' + (type || '未填写'))
  if (!id || id < 1) throw new Error('单据主键不合法：' + (text(idInput) || '未填写'))
  let detail = null
  if (type === 'sales_order') detail = getSalesOrder(db, id)
  else if (type === 'purchase_order') detail = getPurchaseOrder(db, id)
  else if (type === 'purchase_requisition') detail = getPurchaseRequisition(db, id)
  else if (type === 'sales_quotation') detail = getSalesQuotation(db, id)
  else if (type === 'sales_contract') detail = getSalesContract(db, id)
  else if (type === 'subcontract_order') detail = getSubcontractOrder(store, id)
  else if (type === 'engineering_change') detail = getEngineeringChange(db, id)
  else if (type === 'receipt') detail = getReceipt(store, id)
  else if (type === 'payment') detail = getPayment(store, id)
  else if (type === 'sales_price_policy' || type === 'purchase_price_policy') {
    const sales = type === 'sales_price_policy'
    const row = get(db, 'SELECT p.*, ' + (sales ? 'c.name AS partner_name, c.code AS partner_code' : 's.name AS partner_name, s.code AS partner_code') +
      ', m.code AS material_code, m.name AS material_name FROM ' + (sales ? 'sales_prices' : 'purchase_prices') + ' p ' +
      'LEFT JOIN ' + (sales ? 'customers' : 'suppliers') + ' ' + (sales ? 'c' : 's') + ' ON ' + (sales ? 'c' : 's') + '.id = p.' +
      (sales ? 'customer_id' : 'supplier_id') + ' LEFT JOIN materials m ON m.id = p.material_id WHERE p.id = ?', [id])
    if (!row) throw new Error((sales ? '销售' : '采购') + '价格政策不存在。')
    detail = { row, lines: [] }
  }
  if (!detail || !detail.row) throw new Error(DOCUMENT_DETAIL_LABELS[type] + '不存在。')
  const row = detail.row
  const lines = lineRowsOf(type, detail).map((line, index) => normalizeLine(type, line, index))
  const allocations = Array.isArray(detail.allocations) ? detail.allocations : []
  return {
    type,
    type_label: DOCUMENT_DETAIL_LABELS[type],
    id,
    number: text(row.number) || '#' + id,
    status: text(row.status || row.approval_status || 'none'),
    status_label: statusLabelOf(row.status || row.approval_status || 'none'),
    date: text(row.date),
    amount: round2(row.amount),
    tax_amount: round2(row.tax_amount),
    total: round2(row.total !== undefined ? row.total : row.amount),
    fields: buildFields(type, row),
    lines,
    line_count: lines.length,
    allocations: allocations.map((item) => ({
      id: item.id,
      number: text(item.receivable_number || item.payable_number),
      amount: round2(item.amount),
      balance: round2(item.receivable_balance !== undefined ? item.receivable_balance : item.payable_balance),
    })),
  }
}
