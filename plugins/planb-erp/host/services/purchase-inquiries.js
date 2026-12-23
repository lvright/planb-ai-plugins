/**
 * 采购询价/比价服务：草稿 → 发送询价 → 供应商逐行报价（可覆盖）→ 比价选定 → 转采购订单草稿。
 *
 * 询价单只有草稿可以修改删除；发送后才允许录入报价，报价按「供应商 + 物料行」唯一覆盖；
 * 选定供应商要求该供应商对全部物料行都有报价，选定后不能再改报价；转单只能对已选定的询价单
 * 执行一次，生成采购订单草稿并在 document_links 与 purchase_orders.inquiry_id 回写来源。
 */
import {
  all, get, int, nextDocumentNumber, nowStamp, periodOfDate, round2, run, text, today, transaction,
} from './common.js'
import { assertPeriodOpen } from './voucher.js'

const MAX_LEAD_DAYS = 3650

function pagingOf(query = {}) {
  const page = Math.max(1, int(query.page, 1))
  const pageSize = Math.min(500, Math.max(1, int(query.pageSize, 20)))
  return { page, pageSize, offset: (page - 1) * pageSize }
}

function insertRow(db, table, data) {
  const keys = Object.keys(data)
  const sql = 'INSERT INTO ' + table + ' (' + keys.join(', ') + ') VALUES (' + keys.map(() => '?').join(', ') + ')'
  return Number(run(db, sql, keys.map((key) => data[key])).lastInsertRowid)
}

function mustRow(db, table, id, label) {
  const row = get(db, 'SELECT * FROM ' + table + ' WHERE id = ?', [int(id)])
  if (!row) throw new Error(label + '不存在。')
  return row
}

function documentDate(body) {
  const date = text(body && body.date)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('单据日期必须为 YYYY-MM-DD 格式。')
  return date
}

function optionalDate(value, label) {
  const result = text(value)
  if (!result) return ''
  if (!/^\d{4}-\d{2}-\d{2}$/.test(result)) throw new Error(label + '必须为 YYYY-MM-DD 格式。')
  return result
}

function lineInputs(value, label) {
  const list = Array.isArray(value) ? value : []
  if (!list.length) throw new Error(label + '至少需要一行物料。')
  return list
}

function taxRateOf(value, fallback) {
  const source = value === undefined || value === null || value === '' ? fallback : value
  const rate = round2(source)
  if (!(rate >= 0 && rate <= 100)) throw new Error('税率应在 0 到 100 之间。')
  return rate
}

function leadDaysOf(value) {
  const days = int(value, 0)
  if (days < 0) throw new Error('交货天数不能为负数。')
  if (days > MAX_LEAD_DAYS) throw new Error('交货天数不能超过 ' + MAX_LEAD_DAYS + ' 天。')
  return days
}

function linesOf(db, inquiryId) {
  return all(db, 'SELECT l.*, m.code AS material_code, m.name AS material_name, m.spec AS material_spec, m.unit, ' +
    '(SELECT COUNT(DISTINCT z.supplier_id) FROM purchase_inquiry_quotes z WHERE z.line_id = l.id) AS quote_count ' +
    'FROM purchase_inquiry_lines l LEFT JOIN materials m ON m.id = l.material_id WHERE l.inquiry_id = ? ORDER BY l.id',
  [int(inquiryId)])
}

function quotesOf(db, inquiryId) {
  return all(db, 'SELECT z.*, s.code AS supplier_code, s.name AS supplier_name, s.short_name AS supplier_short_name, ' +
    'l.material_id, m.code AS material_code, m.name AS material_name, m.spec AS material_spec, m.unit ' +
    'FROM purchase_inquiry_quotes z JOIN purchase_inquiry_lines l ON l.id = z.line_id ' +
    'LEFT JOIN suppliers s ON s.id = z.supplier_id LEFT JOIN materials m ON m.id = l.material_id ' +
    'WHERE z.inquiry_id = ? ORDER BY z.supplier_id, z.line_id', [int(inquiryId)])
}

/** 供应商报价汇总：报价行数、金额、是否覆盖全部物料行、是否被选定。 */
function supplierSummariesOf(lines, quotes) {
  const lineMap = new Map(lines.map((line) => [Number(line.id), line]))
  const map = new Map()
  for (const quote of quotes) {
    const supplierId = Number(quote.supplier_id)
    let entry = map.get(supplierId)
    if (!entry) {
      entry = {
        supplier_id: supplierId,
        supplier_code: text(quote.supplier_code),
        supplier_name: text(quote.supplier_name, text(quote.supplier_short_name)),
        supplier_short_name: text(quote.supplier_short_name),
        line_ids: new Set(),
        quote_count: 0,
        amount: 0,
        tax_amount: 0,
        total: 0,
        selected: false,
      }
      map.set(supplierId, entry)
    }
    entry.line_ids.add(Number(quote.line_id))
    entry.quote_count += 1
    entry.selected = entry.selected || int(quote.selected) === 1
    const line = lineMap.get(Number(quote.line_id))
    const amount = round2(Number(line ? line.qty : 0) * round2(quote.price))
    entry.amount = round2(entry.amount + amount)
    entry.tax_amount = round2(entry.tax_amount + round2(amount * round2(quote.tax_rate) / 100))
    entry.total = round2(entry.amount + entry.tax_amount)
  }
  const result = []
  for (const entry of map.values()) {
    result.push({
      supplier_id: entry.supplier_id,
      supplier_code: entry.supplier_code,
      supplier_name: entry.supplier_name,
      supplier_short_name: entry.supplier_short_name,
      quote_count: entry.quote_count,
      line_count: lines.length,
      all_quoted: lines.length > 0 && entry.line_ids.size === lines.length,
      amount: entry.amount,
      tax_amount: entry.tax_amount,
      total: entry.total,
      selected: entry.selected,
    })
  }
  result.sort((left, right) => (Number(right.selected) - Number(left.selected)) || (left.total - right.total) || (left.supplier_id - right.supplier_id))
  return result
}

function rowOf(db, id) {
  const row = get(db, 'SELECT q.*, ' +
    '(SELECT COUNT(*) FROM purchase_inquiry_lines l WHERE l.inquiry_id = q.id) AS line_count, ' +
    '(SELECT COUNT(*) FROM purchase_inquiry_quotes z WHERE z.inquiry_id = q.id) AS quote_count, ' +
    '(SELECT COUNT(DISTINCT z.supplier_id) FROM purchase_inquiry_quotes z WHERE z.inquiry_id = q.id) AS supplier_count, ' +
    '(SELECT z.supplier_id FROM purchase_inquiry_quotes z WHERE z.inquiry_id = q.id AND z.selected = 1 LIMIT 1) AS selected_supplier_id, ' +
    '(SELECT s.name FROM purchase_inquiry_quotes z LEFT JOIN suppliers s ON s.id = z.supplier_id ' +
    'WHERE z.inquiry_id = q.id AND z.selected = 1 LIMIT 1) AS selected_supplier_name ' +
    'FROM purchase_inquiries q WHERE q.id = ?', [int(id)])
  if (!row) throw new Error('采购询价单不存在。')
  return row
}

function detailOf(db, id) {
  const row = rowOf(db, id)
  const lines = linesOf(db, row.id)
  const quotes = quotesOf(db, row.id)
  return { row, lines, quotes, suppliers: supplierSummariesOf(lines, quotes) }
}

export function listPurchaseInquiries(db, query = {}) {
  const clauses = []
  const baseParams = []
  if (text(query.from)) { clauses.push('q.date >= ?'); baseParams.push(text(query.from)) }
  if (text(query.to)) { clauses.push('q.date <= ?'); baseParams.push(text(query.to)) }
  if (text(query.q)) {
    const like = '%' + text(query.q) + '%'
    clauses.push('(q.number LIKE ? OR q.buyer LIKE ? OR q.remark LIKE ?)')
    baseParams.push(like, like, like)
  }
  const baseWhere = clauses.length ? ' WHERE ' + clauses.join(' AND ') : ''
  const status = text(query.status)
  const where = status ? (baseWhere ? baseWhere + ' AND q.status = ?' : ' WHERE q.status = ?') : baseWhere
  const params = status ? [...baseParams, status] : baseParams
  const { page, pageSize, offset } = pagingOf(query)
  const summaryRow = get(db, 'SELECT COUNT(*) AS count, ' +
    "COALESCE(SUM(CASE WHEN q.status = 'draft' THEN 1 ELSE 0 END), 0) AS draft_count, " +
    "COALESCE(SUM(CASE WHEN q.status = 'inquiry' THEN 1 ELSE 0 END), 0) AS inquiry_count, " +
    "COALESCE(SUM(CASE WHEN q.status = 'quoted' THEN 1 ELSE 0 END), 0) AS quoted_count, " +
    "COALESCE(SUM(CASE WHEN q.status = 'selected' THEN 1 ELSE 0 END), 0) AS selected_count, " +
    "COALESCE(SUM(CASE WHEN q.status = 'converted' THEN 1 ELSE 0 END), 0) AS converted_count, " +
    "COALESCE(SUM(CASE WHEN q.status = 'cancelled' THEN 1 ELSE 0 END), 0) AS cancelled_count, " +
    'COALESCE(SUM((SELECT COUNT(*) FROM purchase_inquiry_lines l WHERE l.inquiry_id = q.id)), 0) AS line_count, ' +
    'COALESCE(SUM((SELECT COUNT(*) FROM purchase_inquiry_quotes z WHERE z.inquiry_id = q.id)), 0) AS quote_count ' +
    'FROM purchase_inquiries q' + baseWhere, baseParams) || {}
  // 列表 total 与 summary 口径不同：total 受状态页签过滤，summary 只受关键字与日期过滤。
  const filteredRow = get(db, 'SELECT COUNT(*) AS count FROM purchase_inquiries q' + where, params) || {}
  const rows = all(db, 'SELECT q.*, ' +
    '(SELECT COUNT(*) FROM purchase_inquiry_lines l WHERE l.inquiry_id = q.id) AS line_count, ' +
    '(SELECT COUNT(*) FROM purchase_inquiry_quotes z WHERE z.inquiry_id = q.id) AS quote_count, ' +
    '(SELECT COUNT(DISTINCT z.supplier_id) FROM purchase_inquiry_quotes z WHERE z.inquiry_id = q.id) AS supplier_count, ' +
    '(SELECT s.name FROM purchase_inquiry_quotes z LEFT JOIN suppliers s ON s.id = z.supplier_id ' +
    'WHERE z.inquiry_id = q.id AND z.selected = 1 LIMIT 1) AS selected_supplier_name ' +
    'FROM purchase_inquiries q' + where + ' ORDER BY q.date DESC, q.id DESC LIMIT ? OFFSET ?', [...params, pageSize, offset])
  return {
    rows,
    total: int(filteredRow.count),
    page,
    pageSize,
    summary: {
      count: int(summaryRow.count),
      line_count: int(summaryRow.line_count),
      quote_count: int(summaryRow.quote_count),
      status: {
        draft: int(summaryRow.draft_count),
        inquiry: int(summaryRow.inquiry_count),
        quoted: int(summaryRow.quoted_count),
        selected: int(summaryRow.selected_count),
        converted: int(summaryRow.converted_count),
        cancelled: int(summaryRow.cancelled_count),
      },
    },
  }
}

export function getPurchaseInquiry(db, id) {
  return detailOf(db, id)
}

function saveInquiry(db, body, existingId) {
  const date = documentDate(body)
  const period = periodOfDate(date)
  assertPeriodOpen(db, period)
  const buyer = text(body && body.buyer)
  if (!buyer) throw new Error('请填写采购员。')
  const inputs = lineInputs(body.lines, '采购询价单')
  const lines = inputs.map((input) => {
    const material = mustRow(db, 'materials', input.material_id, '物料')
    const qty = round2(input.qty)
    if (!(qty > 0)) throw new Error('明细数量必须大于零。')
    return {
      material_id: material.id,
      qty,
      required_date: optionalDate(input.required_date, '需求日期'),
      remark: text(input.remark),
    }
  })
  if (existingId) {
    transaction(db, () => {
      run(db, 'UPDATE purchase_inquiries SET date = ?, period = ?, buyer = ?, remark = ?, updated_at = ? WHERE id = ?',
        [date, period, buyer, text(body.remark), nowStamp(), existingId])
      run(db, 'DELETE FROM purchase_inquiry_quotes WHERE inquiry_id = ?', [existingId])
      run(db, 'DELETE FROM purchase_inquiry_lines WHERE inquiry_id = ?', [existingId])
      for (const line of lines) insertRow(db, 'purchase_inquiry_lines', { inquiry_id: existingId, ...line })
    })
    return detailOf(db, existingId)
  }
  const inquiryId = transaction(db, () => {
    const id = insertRow(db, 'purchase_inquiries', {
      number: nextDocumentNumber(db, 'purchase_inquiries', 'XJ', period),
      date,
      period,
      status: 'draft',
      buyer,
      remark: text(body.remark),
      order_id: null,
      order_number: '',
      created_at: nowStamp(),
      updated_at: nowStamp(),
    })
    for (const line of lines) insertRow(db, 'purchase_inquiry_lines', { inquiry_id: id, ...line })
    return id
  })
  return detailOf(db, inquiryId)
}

export function createPurchaseInquiry(db, body = {}) {
  if (int(body && body.id)) throw new Error('新建采购询价单不能携带 id。')
  return saveInquiry(db, body, 0)
}

export function updatePurchaseInquiry(db, id, body = {}) {
  const current = mustRow(db, 'purchase_inquiries', id, '采购询价单')
  if (current.status === 'converted') throw new Error('采购询价单已转采购订单，不能修改。')
  if (current.status !== 'draft') throw new Error('只有草稿状态的采购询价单可以修改。')
  return saveInquiry(db, { ...body, id: current.id }, Number(current.id))
}

export function deletePurchaseInquiry(db, id) {
  const inquiry = mustRow(db, 'purchase_inquiries', id, '采购询价单')
  if (inquiry.status === 'converted') throw new Error('采购询价单已转采购订单，不能删除。')
  if (inquiry.status !== 'draft') throw new Error('只有草稿状态的采购询价单可以删除。')
  assertPeriodOpen(db, inquiry.period)
  transaction(db, () => {
    run(db, 'DELETE FROM purchase_inquiry_quotes WHERE inquiry_id = ?', [inquiry.id])
    run(db, 'DELETE FROM purchase_inquiry_lines WHERE inquiry_id = ?', [inquiry.id])
    run(db, 'DELETE FROM purchase_inquiries WHERE id = ?', [inquiry.id])
  })
  return { deleted: true, id: inquiry.id }
}

export function sendPurchaseInquiry(db, id) {
  const inquiry = mustRow(db, 'purchase_inquiries', id, '采购询价单')
  if (inquiry.status === 'inquiry') throw new Error('采购询价单已发送，正在询价中。')
  if (inquiry.status !== 'draft') throw new Error('只有草稿状态的采购询价单可以发送。')
  if (!linesOf(db, inquiry.id).length) throw new Error('采购询价单没有物料行，不能发送。')
  assertPeriodOpen(db, inquiry.period)
  run(db, 'UPDATE purchase_inquiries SET status = ?, updated_at = ? WHERE id = ?', ['inquiry', nowStamp(), inquiry.id])
  return detailOf(db, inquiry.id)
}

/**
 * 录入某供应商对全部物料行的报价：同一供应商重复提交会覆盖旧报价；
 * 已选定供应商、已转单或已作废的询价单不允许再改报价。
 */
export function savePurchaseInquiryQuotes(db, id, body = {}) {
  const inquiry = mustRow(db, 'purchase_inquiries', id, '采购询价单')
  if (inquiry.status === 'draft') throw new Error('询价单尚未发送，不能录入报价。')
  if (inquiry.status === 'selected') throw new Error('已选定供应商，不能再修改报价。')
  if (inquiry.status === 'converted') throw new Error('询价单已转采购订单，不能录入报价。')
  if (inquiry.status === 'cancelled') throw new Error('已作废的询价单不能录入报价。')
  assertPeriodOpen(db, inquiry.period)
  const supplier = mustRow(db, 'suppliers', body.supplier_id, '供应商')
  const lines = linesOf(db, inquiry.id)
  if (!lines.length) throw new Error('采购询价单没有物料行，不能录入报价。')
  const lineMap = new Map(lines.map((line) => [Number(line.id), line]))
  const inputs = Array.isArray(body.lines) ? body.lines : []
  if (!inputs.length) throw new Error('请填写供应商报价明细。')
  const seen = new Set()
  const quotes = inputs.map((input) => {
    const lineId = int(input.line_id)
    if (!lineMap.has(lineId)) throw new Error('报价明细行不属于该询价单。')
    if (seen.has(lineId)) throw new Error('同一物料行不能重复报价。')
    seen.add(lineId)
    if (input.price === undefined || input.price === null || input.price === '') throw new Error('请填写物料行的报价单价。')
    const price = round2(input.price)
    if (price < 0) throw new Error('报价单价不能为负数。')
    return {
      line_id: lineId,
      price,
      tax_rate: taxRateOf(input.tax_rate, 13),
      lead_days: leadDaysOf(input.lead_days),
      valid_until: optionalDate(input.valid_until, '报价有效期'),
      remark: text(input.remark),
    }
  })
  if (seen.size !== lines.length) throw new Error('供应商报价必须覆盖询价单的全部物料行。')
  transaction(db, () => {
    for (const quote of quotes) {
      run(db, 'INSERT INTO purchase_inquiry_quotes (inquiry_id, line_id, supplier_id, price, tax_rate, lead_days, valid_until, remark, selected, created_at, updated_at) ' +
        'VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?) ' +
        'ON CONFLICT(inquiry_id, line_id, supplier_id) DO UPDATE SET price = excluded.price, tax_rate = excluded.tax_rate, ' +
        'lead_days = excluded.lead_days, valid_until = excluded.valid_until, remark = excluded.remark, updated_at = excluded.updated_at', [
        inquiry.id, quote.line_id, supplier.id, quote.price, quote.tax_rate, quote.lead_days,
        quote.valid_until, quote.remark, nowStamp(), nowStamp(),
      ])
    }
    if (inquiry.status === 'inquiry') {
      run(db, 'UPDATE purchase_inquiries SET status = ?, updated_at = ? WHERE id = ?', ['quoted', nowStamp(), inquiry.id])
    } else {
      run(db, 'UPDATE purchase_inquiries SET updated_at = ? WHERE id = ?', [nowStamp(), inquiry.id])
    }
  })
  return detailOf(db, inquiry.id)
}

/**
 * 比价明细：按物料行横向对比全部供应商报价，标记每行最低价与整体最低报价。
 * 只读计算，不修改单据状态。
 */
export function comparePurchaseInquiry(db, id) {
  const inquiry = mustRow(db, 'purchase_inquiries', id, '采购询价单')
  const lines = linesOf(db, inquiry.id)
  const quotes = quotesOf(db, inquiry.id)
  const suppliers = new Map()
  for (const quote of quotes) {
    const supplierId = Number(quote.supplier_id)
    if (!suppliers.has(supplierId)) {
      suppliers.set(supplierId, {
        supplier_id: supplierId,
        supplier_code: text(quote.supplier_code),
        supplier_name: text(quote.supplier_name, text(quote.supplier_short_name)),
      })
    }
  }
  let bestTotal = 0
  let quotedLineCount = 0
  const rows = lines.map((line) => {
    const cells = []
    let bestPrice = null
    let bestSupplierId = null
    for (const quote of quotes) {
      if (Number(quote.line_id) !== Number(line.id)) continue
      const price = round2(quote.price)
      const taxRate = round2(quote.tax_rate)
      const amount = round2(Number(line.qty) * price)
      const taxAmount = round2(amount * taxRate / 100)
      const selected = int(quote.selected) === 1
      if (bestPrice === null || price < bestPrice) {
        bestPrice = price
        bestSupplierId = Number(quote.supplier_id)
      }
      cells.push({
        supplier_id: Number(quote.supplier_id),
        supplier_code: text(quote.supplier_code),
        supplier_name: text(quote.supplier_name, text(quote.supplier_short_name)),
        price,
        tax_rate: taxRate,
        lead_days: int(quote.lead_days),
        valid_until: text(quote.valid_until),
        remark: text(quote.remark),
        selected,
        amount,
        tax_amount: taxAmount,
        total: round2(amount + taxAmount),
        best: false,
      })
    }
    for (const cell of cells) cell.best = bestPrice !== null && Math.abs(cell.price - bestPrice) < 0.005
    if (cells.length) {
      quotedLineCount += 1
      const bestCell = cells.find((cell) => cell.best) || cells[0]
      bestTotal = round2(bestTotal + bestCell.total)
    }
    return {
      line_id: Number(line.id),
      material_id: Number(line.material_id),
      material: (line.material_code || '') + ' ' + (line.material_name || ''),
      material_code: text(line.material_code),
      material_name: text(line.material_name),
      material_spec: text(line.material_spec),
      unit: text(line.unit),
      qty: round2(line.qty),
      required_date: text(line.required_date),
      suppliers: cells,
      best_supplier_id: bestSupplierId,
    }
  })
  return {
    rows,
    summary: {
      line_count: lines.length,
      supplier_count: suppliers.size,
      quote_count: quotes.length,
      quoted_line_count: quotedLineCount,
      unquoted_line_count: lines.length - quotedLineCount,
      best_total: bestTotal,
    },
  }
}

/** 选定供应商：要求该供应商对全部物料行都有报价，选定后清空其他供应商的 selected 标记。 */
export function selectPurchaseInquirySupplier(db, id, body = {}) {
  const inquiry = mustRow(db, 'purchase_inquiries', id, '采购询价单')
  if (inquiry.status === 'draft') throw new Error('询价单尚未发送，不能选定供应商。')
  if (inquiry.status === 'converted') throw new Error('询价单已转采购订单，不能重新选定供应商。')
  if (inquiry.status === 'cancelled') throw new Error('已作废的询价单不能选定供应商。')
  assertPeriodOpen(db, inquiry.period)
  const supplier = mustRow(db, 'suppliers', body.supplier_id, '供应商')
  const lines = linesOf(db, inquiry.id)
  if (!lines.length) throw new Error('采购询价单没有物料行，不能选定供应商。')
  const quotes = quotesOf(db, inquiry.id)
  const quotedLineIds = new Set(quotes.filter((quote) => Number(quote.supplier_id) === Number(supplier.id))
    .map((quote) => Number(quote.line_id)))
  const missing = lines.filter((line) => !quotedLineIds.has(Number(line.id)))
  if (missing.length) {
    throw new Error('该供应商还有 ' + missing.length + ' 行未报价，不能选定；请先补全全部物料行的报价。')
  }
  transaction(db, () => {
    run(db, 'UPDATE purchase_inquiry_quotes SET selected = CASE WHEN supplier_id = ? THEN 1 ELSE 0 END, updated_at = ? WHERE inquiry_id = ?',
      [supplier.id, nowStamp(), inquiry.id])
    run(db, 'UPDATE purchase_inquiries SET status = ?, updated_at = ? WHERE id = ?', ['selected', nowStamp(), inquiry.id])
  })
  return detailOf(db, inquiry.id)
}

export function cancelPurchaseInquiry(db, id) {
  const inquiry = mustRow(db, 'purchase_inquiries', id, '采购询价单')
  if (inquiry.status === 'converted') throw new Error('采购询价单已转采购订单，不能作废。')
  if (inquiry.status === 'cancelled') throw new Error('采购询价单已作废。')
  assertPeriodOpen(db, inquiry.period)
  run(db, 'UPDATE purchase_inquiries SET status = ?, updated_at = ? WHERE id = ?', ['cancelled', nowStamp(), inquiry.id])
  return detailOf(db, inquiry.id)
}

/**
 * 转采购订单草稿：只有已选定供应商且全部物料行都有该供应商报价时可以转单，且只能转一次。
 * 订单价格取选定供应商的报价，数量与需求行沿用询价单，来源写入 inquiry_id 与 document_links。
 */
export function convertPurchaseInquiry(db, id, body = {}) {
  const inquiry = mustRow(db, 'purchase_inquiries', id, '采购询价单')
  if (int(inquiry.order_id) || inquiry.status === 'converted') throw new Error('采购询价单已转采购订单，不能重复转单。')
  if (inquiry.status === 'cancelled') throw new Error('已作废的采购询价单不能转采购订单。')
  if (inquiry.status !== 'selected') throw new Error('只有已选定供应商的采购询价单可以转采购订单。')
  const lines = linesOf(db, inquiry.id)
  if (!lines.length) throw new Error('采购询价单没有物料行，不能转采购订单。')
  const quotes = quotesOf(db, inquiry.id)
  const selectedQuotes = quotes.filter((quote) => int(quote.selected) === 1)
  if (!selectedQuotes.length) throw new Error('采购询价单尚未选定供应商，不能转采购订单。')
  const supplier = mustRow(db, 'suppliers', selectedQuotes[0].supplier_id, '供应商')
  const quoteByLine = new Map(selectedQuotes.map((quote) => [Number(quote.line_id), quote]))
  const orderLines = lines.map((line) => {
    const quote = quoteByLine.get(Number(line.id))
    if (!quote) throw new Error('选定供应商还有物料行未报价，不能转采购订单。')
    const price = round2(quote.price)
    const taxRate = round2(quote.tax_rate)
    const amount = round2(Number(line.qty) * price)
    const taxAmount = round2(amount * taxRate / 100)
    return {
      material_id: line.material_id,
      qty: round2(line.qty),
      price,
      tax_rate: taxRate,
      amount,
      tax_amount: taxAmount,
      total: round2(amount + taxAmount),
      remark: text(line.remark, text(quote.remark)),
    }
  })
  const totalAmount = orderLines.reduce((sum, line) => round2(sum + line.amount), 0)
  const totalTax = orderLines.reduce((sum, line) => round2(sum + line.tax_amount), 0)
  const total = round2(totalAmount + totalTax)
  const date = body && body.date ? documentDate(body) : today()
  const period = periodOfDate(date)
  assertPeriodOpen(db, period)
  const warehouseId = int(body && body.warehouse_id) ? Number(mustRow(db, 'warehouses', body.warehouse_id, '仓库').id) : null
  const arrivalDate = text(body && body.arrival_date) || text(orderLines.length ? lines[0].required_date : '')
  const orderNumber = nextDocumentNumber(db, 'purchase_orders', 'CG', period)
  const orderId = transaction(db, () => {
    const id = insertRow(db, 'purchase_orders', {
      number: orderNumber,
      date,
      period,
      supplier_id: supplier.id,
      buyer: text(body && body.buyer, inquiry.buyer),
      warehouse_id: warehouseId,
      currency: 'CNY',
      amount: round2(totalAmount),
      tax_amount: round2(totalTax),
      total,
      status: 'draft',
      arrival_date: arrivalDate,
      remark: text(body && body.remark, '由采购询价单 ' + inquiry.number + ' 转入'),
      requisition_id: null,
      inquiry_id: inquiry.id,
      created_at: nowStamp(),
      updated_at: nowStamp(),
    })
    for (const line of orderLines) {
      insertRow(db, 'purchase_order_lines', {
        order_id: id,
        material_id: line.material_id,
        qty: line.qty,
        price: line.price,
        tax_rate: line.tax_rate,
        amount: line.amount,
        tax_amount: line.tax_amount,
        total: line.total,
        received_qty: 0,
        invoiced_qty: 0,
        remark: line.remark,
      })
    }
    run(db, 'INSERT OR IGNORE INTO document_links (source_type, source_id, target_type, target_id, relation, created_at) ' +
      'VALUES (?, ?, ?, ?, ?, ?)', ['purchase_inquiry', inquiry.id, 'purchase_order', id, 'convert', nowStamp()])
    run(db, 'UPDATE purchase_inquiries SET status = ?, order_id = ?, order_number = ?, updated_at = ? WHERE id = ?',
      ['converted', id, orderNumber, nowStamp(), inquiry.id])
    return id
  })
  return { order_id: orderId, order_number: orderNumber, row: detailOf(db, inquiry.id).row }
}

// 采购询价演示数据：两家供应商对铝板/不锈钢报价，三家供应商对控制主板/端子报价并已选定台达电子
const DEMO_INQUIRIES = [
  {
    number: 'XJ-202612-0001',
    date: '2026-12-04',
    status: 'quoted',
    buyer: '赵刚',
    remark: '12 月铝板与不锈钢补库询价，要求 12 月中旬到货',
    lines: [
      { material: 'RM-AL-001', qty: 2000, requiredDate: '2026-12-15', remark: '按 2.0mm 1220x2440 交货' },
      { material: 'RM-ST-002', qty: 5000, requiredDate: '2026-12-18', remark: '' },
    ],
    quotes: [
      { supplier: 'S-001', prices: { 'RM-AL-001': 24.8, 'RM-ST-002': 17.2 }, taxRate: 13, leadDays: 7, validUntil: '2026-12-31', remark: '年度框架价上浮 2%' },
      { supplier: 'S-005', prices: { 'RM-AL-001': 25.6, 'RM-ST-002': 17.8 }, taxRate: 13, leadDays: 10, validUntil: '2026-12-25', remark: '' },
    ],
  },
  {
    number: 'XJ-202612-0002',
    date: '2026-12-06',
    status: 'selected',
    buyer: '刘敏',
    remark: '装配线控制主板与端子询价，含税报价',
    lines: [
      { material: 'RM-PCB-003', qty: 500, requiredDate: '2026-12-20', remark: '' },
      { material: 'RM-CON-005', qty: 3000, requiredDate: '2026-12-20', remark: '' },
    ],
    quotes: [
      { supplier: 'S-002', prices: { 'RM-PCB-003': 30.8, 'RM-CON-005': 2.35 }, taxRate: 13, leadDays: 12, validUntil: '2027-01-15', remark: '含税含运', selected: true },
      { supplier: 'S-003', prices: { 'RM-PCB-003': 31.5, 'RM-CON-005': 2.4 }, taxRate: 13, leadDays: 15, validUntil: '2026-12-31', remark: '' },
      { supplier: 'S-004', prices: { 'RM-PCB-003': 32.4, 'RM-CON-005': 2.28 }, taxRate: 13, leadDays: 15, validUntil: '2026-12-31', remark: '' },
    ],
  },
]

/**
 * 幂等补齐采购询价演示数据：按单号判重，缺少演示物料或供应商的空账套整体跳过。
 * 成功后写 app_meta 标记，旧账套升级后首次打开账套即自动补齐。
 */
export function ensurePurchaseInquirySeed(db) {
  const marker = get(db, "SELECT value FROM app_meta WHERE key = 'purchase_inquiry_seed'")
  if (marker && marker.value === '1') return { seeded: false, reason: '已初始化' }
  const materialCodes = ['RM-AL-001', 'RM-ST-002', 'RM-PCB-003', 'RM-CON-005']
  const supplierCodes = ['S-001', 'S-002', 'S-003', 'S-004', 'S-005']
  const materials = new Map()
  for (const code of materialCodes) {
    const row = get(db, 'SELECT * FROM materials WHERE code = ?', [code])
    if (!row) return { seeded: false, reason: '缺少演示物料：' + code }
    materials.set(code, row)
  }
  const suppliers = new Map()
  for (const code of supplierCodes) {
    const row = get(db, 'SELECT * FROM suppliers WHERE code = ?', [code])
    if (!row) return { seeded: false, reason: '缺少演示供应商：' + code }
    suppliers.set(code, row)
  }
  let inserted = 0
  transaction(db, () => {
    for (const item of DEMO_INQUIRIES) {
      if (get(db, 'SELECT id FROM purchase_inquiries WHERE number = ?', [item.number])) continue
      const inquiryId = insertRow(db, 'purchase_inquiries', {
        number: item.number,
        date: item.date,
        period: periodOfDate(item.date),
        status: item.status,
        buyer: item.buyer,
        remark: item.remark,
        order_id: null,
        order_number: '',
        created_at: nowStamp(),
        updated_at: nowStamp(),
      })
      const lineIdOf = new Map()
      for (const line of item.lines) {
        const material = materials.get(line.material)
        const lineId = insertRow(db, 'purchase_inquiry_lines', {
          inquiry_id: inquiryId,
          material_id: material.id,
          qty: line.qty,
          required_date: line.requiredDate,
          remark: line.remark,
        })
        lineIdOf.set(line.material, lineId)
      }
      for (const quote of item.quotes) {
        const supplier = suppliers.get(quote.supplier)
        for (const [materialCode, price] of Object.entries(quote.prices)) {
          const lineId = lineIdOf.get(materialCode)
          if (!lineId) continue
          insertRow(db, 'purchase_inquiry_quotes', {
            inquiry_id: inquiryId,
            line_id: lineId,
            supplier_id: supplier.id,
            price,
            tax_rate: quote.taxRate,
            lead_days: quote.leadDays,
            valid_until: quote.validUntil,
            remark: quote.remark,
            selected: quote.selected ? 1 : 0,
            created_at: nowStamp(),
            updated_at: nowStamp(),
          })
        }
      }
      inserted += 1
    }
    run(db, "INSERT OR REPLACE INTO app_meta (key, value) VALUES ('purchase_inquiry_seed', '1')")
  })
  return { seeded: inserted > 0, inquiries: inserted }
}
