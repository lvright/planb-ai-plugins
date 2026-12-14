/**
 * 下推规则矩阵：集中声明“哪些单据能推到哪些单据、按数量还是金额、上限与禁止条件”。
 *
 * 订单流程的实际可用性仍由 flow.js 按当前单据状态、下游草稿与剩余量实时计算；
 * 本矩阵是规则清单与接口审计依据，页面据此展示全局下推规则，避免各页各写一套说明。
 */
const ROWS = [
  {
    id: 'sales_order.work_order', step: 'work-order', source_type: 'sales_order', source_label: '销售订单', target_type: 'work_order', target_label: '生产工单',
    action: '下推生产工单', basis: '数量', endpoint: 'POST /flow/orders/sales/:id/push', enforced: 'flow',
    max_rule: '订单成品行剩余未下达数量，逐行不得超过该行剩余',
    allowed: '订单已确认、未关闭、期间开放；成品物料有启用 BOM',
    blocked: '草稿未确认、已关闭、期间已结账、审批未通过、成品无 BOM、已全部下达生产',
  },
  {
    id: 'sales_order.sales_delivery', step: 'delivery', source_type: 'sales_order', source_label: '销售订单', target_type: 'sales_delivery', target_label: '发货通知单',
    action: '下推发货通知', basis: '数量', endpoint: 'POST /flow/orders/sales/:id/push', enforced: 'flow',
    max_rule: '订单行剩余未出库数量，逐行不得超过剩余',
    allowed: '订单已确认、期间开放；没有未发货的发货通知草稿',
    blocked: '草稿未确认、已关闭、期间已结账、存在未发货草稿、已全部出库',
  },
  {
    id: 'sales_order.sales_outbound', step: 'outbound', source_type: 'sales_order', source_label: '销售订单', target_type: 'sales_outbound', target_label: '销售出库单',
    action: '下推销售出库', basis: '数量', endpoint: 'POST /flow/orders/sales/:id/push', enforced: 'flow',
    max_rule: '订单行剩余未出库数量；库存不足时在下游过账前校验',
    allowed: '订单已确认、期间开放；没有未发货发货通知或未过账出库草稿',
    blocked: '草稿未确认、已关闭、期间结账、存在未过账出库草稿、存在未发货发货通知草稿、已全部出库',
  },
  {
    id: 'sales_order.sales_invoice', step: 'invoice', source_type: 'sales_order', source_label: '销售订单', target_type: 'sales_invoice', target_label: '销售发票',
    action: '下推销售发票', basis: '数量', endpoint: 'POST /flow/orders/sales/:id/push', enforced: 'flow',
    max_rule: '订单行剩余未开票数量；金额、税额按本次数量 × 单价 / 税率重算',
    allowed: '订单已确认、期间开放；没有未过账销售发票草稿',
    blocked: '草稿未确认、已关闭、期间结账、存在未过账发票草稿、已全部开票',
  },
  {
    id: 'sales_order.receipt', step: 'receipt', source_type: 'sales_order', source_label: '销售订单', target_type: 'receipt', target_label: '收款单',
    action: '登记收款', basis: '金额', endpoint: 'POST /flow/orders/sales/:id/push', enforced: 'flow',
    max_rule: '未核销应收余额；本次金额不超过剩余未收金额',
    allowed: '已过账销售发票形成应收且存在未收余额；没有未过账收款草稿',
    blocked: '未开票 / 无应收、已全部收款、存在未过账收款草稿、期间结账',
  },
  {
    id: 'purchase_order.purchase_inbound', step: 'inbound', source_type: 'purchase_order', source_label: '采购订单', target_type: 'purchase_inbound', target_label: '采购入库单',
    action: '下推采购入库', basis: '数量', endpoint: 'POST /flow/orders/purchase/:id/push', enforced: 'flow',
    max_rule: '订单行剩余未入库数量，逐行不得超过剩余',
    allowed: '采购订单已确认、期间开放；没有未过账采购入库草稿',
    blocked: '草稿未确认、已关闭、期间结账、存在未过账入库草稿、已全部入库',
  },
  {
    id: 'purchase_order.purchase_invoice', step: 'invoice', source_type: 'purchase_order', source_label: '采购订单', target_type: 'purchase_invoice', target_label: '采购发票',
    action: '下推采购发票', basis: '数量', endpoint: 'POST /flow/orders/purchase/:id/push', enforced: 'flow',
    max_rule: '订单行剩余未开票数量；金额、税额按本次数量 × 进价 / 税率重算',
    allowed: '采购订单已确认、期间开放；没有未过账采购发票草稿',
    blocked: '草稿未确认、已关闭、期间结账、存在未过账发票草稿、已全部开票',
  },
  {
    id: 'purchase_order.payment', step: 'payment', source_type: 'purchase_order', source_label: '采购订单', target_type: 'payment', target_label: '付款单',
    action: '登记付款', basis: '金额', endpoint: 'POST /flow/orders/purchase/:id/push', enforced: 'flow',
    max_rule: '未核销应付余额；本次金额不超过剩余未付金额',
    allowed: '已过账采购发票形成应付且存在未付余额；没有未过账付款草稿',
    blocked: '未开票 / 无应付、已全部付款、存在未过账付款草稿、期间结账',
  },
  {
    id: 'sales_contract.sales_order', source_type: 'sales_contract', source_label: '销售合同', target_type: 'sales_order', target_label: '销售订单',
    action: '合同执行下推销售订单', basis: '数量', endpoint: '手工创建销售订单并关联合同', enforced: 'service',
    max_rule: '合同行累计下单数量不超过合同数量；订单金额按本次数量重算',
    allowed: '合同已激活、未完成 / 未终止、期间开放',
    blocked: '草稿合同、已完成、已终止、超合同剩余数量、期间结账',
  },
  {
    id: 'sales_quotation.sales_order', source_type: 'sales_quotation', source_label: '销售报价单', target_type: 'sales_order', target_label: '销售订单',
    action: '下推销售订单', basis: '整单', endpoint: 'POST /sales/quotations/:id/convert', enforced: 'service',
    max_rule: '整单一次性转换，不拆数量',
    allowed: '报价已确认、未作废、未转单；审批流程要求时必须审批通过',
    blocked: '草稿未确认、已作废、已转单、审批未通过',
  },
  {
    id: 'purchase_requisition.purchase_order', source_type: 'purchase_requisition', source_label: '采购申请单', target_type: 'purchase_order', target_label: '采购订单',
    action: '下推采购订单', basis: '整单', endpoint: 'POST /purchase/requisitions/:id/convert', enforced: 'service',
    max_rule: '整单一次性转换，不拆数量',
    allowed: '申请已审批通过、未作废、未转单',
    blocked: '草稿、待审批、已驳回、已作废、已转单',
  },
  {
    id: 'purchase_inquiry.purchase_order', source_type: 'purchase_inquiry', source_label: '采购询价单', target_type: 'purchase_order', target_label: '采购订单',
    action: '下推采购订单', basis: '整单', endpoint: 'POST /purchase/inquiries/:id/convert', enforced: 'service',
    max_rule: '整单一次性转换，不拆数量',
    allowed: '询价已选定供应商、未作废、未转单',
    blocked: '草稿、询价中、未选定供应商、已作废、已转单',
  },
  {
    id: 'sales_delivery.sales_outbound', source_type: 'sales_delivery', source_label: '发货通知单', target_type: 'sales_outbound', target_label: '销售出库单',
    action: '发货生成销售出库', basis: '整单', endpoint: 'POST /sales/deliveries/:id/ship', enforced: 'service',
    max_rule: '按发货通知明细数量整单生成出库草稿',
    allowed: '发货通知为草稿、期间开放',
    blocked: '已发货、已作废、期间结账',
  },
  {
    id: 'sales_invoice.receivable', source_type: 'sales_invoice', source_label: '销售发票', target_type: 'receivable', target_label: '应收单',
    action: '发票过账生成应收', basis: '金额', endpoint: 'POST /sales/invoices/:id/post', enforced: 'service',
    max_rule: '按发票价税合计生成应收，不能拆金额；一张发票只生成一张应收',
    allowed: '销售发票为草稿、期间开放、发票金额大于零',
    blocked: '已过账 / 已作废、期间结账、重复生成应收',
  },
  {
    id: 'purchase_invoice.payable', source_type: 'purchase_invoice', source_label: '采购发票', target_type: 'payable', target_label: '应付单',
    action: '发票过账生成应付', basis: '金额', endpoint: 'POST /purchase/invoices/:id/post', enforced: 'service',
    max_rule: '按发票价税合计生成应付，不能拆金额；一张发票只生成一张应付',
    allowed: '采购发票为草稿、期间开放、发票金额大于零',
    blocked: '已过账 / 已作废、期间结账、重复生成应付',
  },
  {
    id: 'receivable.receipt', source_type: 'receivable', source_label: '应收单', target_type: 'receipt', target_label: '收款单',
    action: '登记收款并核销应收', basis: '金额', endpoint: 'POST /ar/receipts', enforced: 'service',
    max_rule: '单张应收核销金额不超过当前余额；未核销部分过账后计入预收账款',
    allowed: '应收状态为未收 / 部分收款 / 逾期且余额大于零、期间开放',
    blocked: '已结清、已取消、期间结账、核销金额超过应收余额',
  },
  {
    id: 'payable.payment', source_type: 'payable', source_label: '应付单', target_type: 'payment', target_label: '付款单',
    action: '登记付款并核销应付', basis: '金额', endpoint: 'POST /ap/payments', enforced: 'service',
    max_rule: '单张应付核销金额不超过当前余额；未核销部分过账后计入预付账款',
    allowed: '应付状态为未付 / 部分付款 / 逾期且余额大于零、期间开放',
    blocked: '已结清、已取消、期间结账、核销金额超过应付余额',
  },
  {
    id: 'receipt.voucher', source_type: 'receipt', source_label: '收款单', target_type: 'voucher', target_label: '记账凭证',
    action: '收款过账生成凭证', basis: '金额', endpoint: 'POST /ar/receipts/:id/post', enforced: 'service',
    max_rule: '按收款金额生成一张自动凭证，核销与预收按明细拆分',
    allowed: '收款单为草稿、期间开放',
    blocked: '已过账 / 已作废、期间结账、核销余额不足',
  },
  {
    id: 'payment.voucher', source_type: 'payment', source_label: '付款单', target_type: 'voucher', target_label: '记账凭证',
    action: '付款过账生成凭证', basis: '金额', endpoint: 'POST /ap/payments/:id/post', enforced: 'service',
    max_rule: '按付款金额生成一张自动凭证，核销与预付按明细拆分',
    allowed: '付款单为草稿、期间开放',
    blocked: '已过账 / 已作废、期间结账、核销余额不足',
  },
  {
    id: 'quality_inspection.quality_8d', source_type: 'quality_inspection', source_label: '质检单', target_type: 'quality_8d', target_label: '8D 报告',
    action: '不合格检验发起 8D', basis: '整单', endpoint: 'POST /quality/8d/from-inspection', enforced: 'service',
    max_rule: '按检验单整单发起，不拆数量；不合格数量供 8D 分析，不重复扣减',
    allowed: '检验单已完成、没有未关闭的 8D 报告',
    blocked: '检验未完成、已存在未关闭 8D、检验单不存在',
  },
  {
    id: 'quality_inspection.quality_disposition', source_type: 'quality_inspection', source_label: '质检单', target_type: 'quality_disposition', target_label: '不良处置单',
    action: '不合格检验发起处置', basis: '数量', endpoint: 'POST /quality/dispositions', enforced: 'service',
    max_rule: '处置数量不超过检验不合格数量减已提交处置数量；草稿占用额度',
    allowed: '检验单已完成、存在未处置不合格数量、期间开放',
    blocked: '检验未完成、无不合格数量、处置数量超过剩余、草稿已占用',
  },
  {
    id: 'quality_inspection.inspection_report', source_type: 'quality_inspection', source_label: '质检单', target_type: 'inspection_report', target_label: '检验报告',
    action: '检验完成生成报告', basis: '整单', endpoint: 'POST /quality/inspections/:id/complete', enforced: 'service',
    max_rule: '按检验单实测数据整单生成专业报告，不另拆数量',
    allowed: '检验单未完成，录入结果后在完成时生成',
    blocked: '检验单已作废、检验单不存在',
  },
  {
    id: 'quality_disposition.inventory_voucher', source_type: 'quality_disposition', source_label: '不良处置单', target_type: 'voucher', target_label: '记账凭证',
    action: '报废处置生成存货转出凭证', basis: '金额', endpoint: 'POST /quality/dispositions/:id/post', enforced: 'service',
    max_rule: '按报废数量 × 库存均价生成转出凭证；非报废处置不生成',
    allowed: '处置单为草稿且类型为报废、期间开放、出库成本大于零',
    blocked: '非报废处置、已提交 / 已作废、期间结账、库存成本为零',
  },
  {
    id: 'mrp_order.work_order', source_type: 'mrp_order', source_label: 'MRP 计划订单', target_type: 'work_order', target_label: '生产工单',
    action: '下达计划订单（自制）', basis: '整单', endpoint: 'POST /production/mrp-orders/:id/release', enforced: 'service',
    max_rule: '按计划订单 planned_qty 整单生成生产工单草稿，不拆数量',
    allowed: '计划订单状态为待发布、计划数量大于零',
    blocked: '已转单、已取消、计划数量为零',
  },
  {
    id: 'mrp_order.purchase_requisition', source_type: 'mrp_order', source_label: 'MRP 计划订单', target_type: 'purchase_requisition', target_label: '采购申请单',
    action: '下达计划订单（采购）', basis: '整单', endpoint: 'POST /production/mrp-orders/:id/release', enforced: 'service',
    max_rule: '按计划订单 planned_qty 整单生成采购申请草稿，不拆数量',
    allowed: '计划订单状态为待发布、计划数量大于零',
    blocked: '已转单、已取消、计划数量为零',
  },
  {
    id: 'work_order.quality_inspection', source_type: 'work_order', source_label: '生产工单', target_type: 'quality_inspection', target_label: '质检单',
    action: '生产报检', basis: '数量', endpoint: 'POST /quality/inspections/from-work-order', enforced: 'service',
    max_rule: '按工单报检数量 / 待检数量生成，不超过工单剩余待检数量',
    allowed: '工单存在且没有未完成检验单',
    blocked: '已有未完成检验单、来源单据不存在',
  },
  {
    id: 'purchase_order.quality_inspection', source_type: 'purchase_order', source_label: '采购订单', target_type: 'quality_inspection', target_label: '质检单',
    action: '采购报检', basis: '数量', endpoint: 'POST /quality/inspections/from-purchase-order', enforced: 'service',
    max_rule: '按订单行待检数量生成，不超过行数量',
    allowed: '订单存在且没有未完成检验单',
    blocked: '已有未完成检验单、订单行不存在',
  },
  {
    id: 'purchase_inbound.quality_inspection', source_type: 'purchase_inbound', source_label: '采购入库单', target_type: 'quality_inspection', target_label: '质检单',
    action: '来料报检', basis: '数量', endpoint: 'POST /quality/inspections/from-source', enforced: 'service',
    max_rule: '默认取入库行数量，可填不大于来源数量的检验数量',
    allowed: '入库单存在且没有未完成检验单',
    blocked: '已有未完成检验单、来源单据不存在',
  },
]

export const PUSH_POLICIES = ROWS.map((row) => ({ ...row }))

export function getPushPolicy() {
  const sources = []
  const seen = new Set()
  for (const row of PUSH_POLICIES) {
    if (seen.has(row.source_type)) continue
    seen.add(row.source_type)
    sources.push({ value: row.source_type, label: row.source_label })
  }
  return { rows: PUSH_POLICIES, sources }
}

/** 订单流程动作对应的规则；未在矩阵里的步骤不允许下推。 */
export function flowPushPolicyOf(typeValue, stepValue) {
  const sourceType = typeValue === 'purchase' ? 'purchase_order' : 'sales_order'
  return PUSH_POLICIES.find((row) => row.source_type === sourceType && row.step === String(stepValue)) || null
}
