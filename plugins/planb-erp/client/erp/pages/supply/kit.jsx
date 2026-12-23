/**
 * 供应链与生产页面的本地公共工具：期间口径、CSV 导出、明细行编辑与打印纸面。
 *
 * 只被 pages/supply 与 pages/production 引用，不属于 client/erp 共享层；
 * 页面通过这里复用「已结账只读」判断、单据明细编辑与导出，避免各页各写一套。
 * 颜色与间距全部走宿主 token，不写全局选择器、不注入 document.body。
 */
import React, { useContext, useEffect, useMemo, useRef, useState } from 'react'
import { ErpContext, useQuery, useErp } from '../../hooks.js'
import { Button, IconButton, Input, Select, Modal, Textarea, copyText } from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { buildPrintBrand, PrintBrandHeader, PrintFooterNote, brandHasContent } from '../../print-brand.jsx'
import { isolatePrintArea } from '../../doc-print.jsx'

export function pad2(value) {
  return String(value).padStart(2, '0')
}

export function round2(value) {
  const number = Number(value)
  return Number.isFinite(number) ? Math.round((number + Number.EPSILON) * 100) / 100 : 0
}

/** 单据日期归属期间，格式不合法时返回空串。 */
export function periodOfDate(value) {
  const text = String(value || '')
  return /^\d{4}-\d{2}/.test(text) ? text.slice(0, 7) : ''
}

export function addDays(value, days) {
  const probe = new Date(String(value || '') + 'T00:00:00')
  if (Number.isNaN(probe.getTime())) return ''
  probe.setDate(probe.getDate() + Number(days || 0))
  return probe.getFullYear() + '-' + pad2(probe.getMonth() + 1) + '-' + pad2(probe.getDate())
}

export function todayText() {
  const now = new Date()
  return now.getFullYear() + '-' + pad2(now.getMonth() + 1) + '-' + pad2(now.getDate())
}

/** 新单据默认日期：当前自然月与账套期间一致时用今天，否则落到期间首日。 */
export function defaultDateOf(period) {
  const today = todayText()
  if (!period) return today
  return today.slice(0, 7) === period ? today : period + '-01'
}

export function periodsOf(bootstrap) {
  const rows = bootstrap && Array.isArray(bootstrap.periods) ? bootstrap.periods : []
  return rows
    .map((row) => ({
      ...row,
      period: row.period ? String(row.period) : (row.year ? String(row.year) + '-' + pad2(row.month) : ''),
    }))
    .filter((row) => row.period)
}

export function periodOptionsOf(bootstrap, includeEmpty) {
  const list = periodsOf(bootstrap)
    .slice()
    .sort((a, b) => b.period.localeCompare(a.period))
    .map((row) => ({ value: row.period, label: row.period + (row.status === 'closed' ? '（已结账）' : '') }))
  if (includeEmpty) list.unshift({ value: '', label: includeEmpty })
  return list
}

/** 期间口令：把 bootstrap 的期间状态整理成查询函数，写操作前的统一判断都走这里。 */
export function usePeriodGuard() {
  const { bootstrap, currentPeriod } = useErp()
  const statusMap = useMemo(() => {
    const map = new Map()
    for (const row of periodsOf(bootstrap)) map.set(row.period, row.status || 'open')
    return map
  }, [bootstrap])
  const statusOf = (period) => (period ? (statusMap.get(String(period)) || 'open') : 'open')
  return {
    currentPeriod,
    statusOf,
    isClosed: (period) => statusOf(period) === 'closed',
    currentClosed: statusOf(currentPeriod) === 'closed',
    company: (bootstrap && bootstrap.company) || {},
  }
}

/** 已结账提示条：写操作页面统一使用，未结账时渲染为空。 */
export function ClosedPeriodNotice(props) {
  const { period, closed, children } = props || {}
  if (!closed) return null
  return (
    <div className="erp-warning-box is-warn" style={{ marginBottom: 10 }}>
      <Icon name="lock" size={14} />
      <span>
        {(period ? period + ' 期间' : '所选期间') + '已结账，只能查看与导出，新增、修改与过账操作已禁用。'}
        {children ? ' ' + children : ''}
      </span>
    </div>
  )
}

export function downloadCsv(filename, headers, rows) {
  const escape = (value) => '"' + String(value === undefined || value === null ? '' : value).replace(/"/g, '""') + '"'
  const lines = [headers.map(escape).join(',')]
  for (const row of rows) lines.push(row.map(escape).join(','))
  const blob = new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.rel = 'noopener'
  // 宿主禁止页面写入 body，下载链接挂到 documentElement 上。
  document.documentElement.appendChild(link)
  link.click()
  document.documentElement.removeChild(link)
  setTimeout(() => URL.revokeObjectURL(url), 800)
}

/** 物料下拉：编码 + 名称，方便在密集单据里快速定位。 */
export function materialOptionsOf(materials) {
  return (Array.isArray(materials) ? materials : []).map((row) => ({
    value: String(row.id),
    label: (row.code ? row.code + ' ' : '') + row.name,
  }))
}

export function materialMapOf(materials) {
  const map = new Map()
  for (const row of Array.isArray(materials) ? materials : []) map.set(String(row.id), row)
  return map
}

export function labelOptions(rows, labelOf) {
  return (Array.isArray(rows) ? rows : []).map((row) => ({
    value: String(row.id),
    label: labelOf(row),
  }))
}

/** 一次性取常用基础资料；enabled 标记需要哪些实体，避免无关请求。 */
export function useLookups(options = {}) {
  const customersQuery = useQuery('/basedata/customers', { status: 'active', pageSize: 1000 }, { enabled: Boolean(options.customers) })
  const suppliersQuery = useQuery('/basedata/suppliers', { status: 'active', pageSize: 1000 }, { enabled: Boolean(options.suppliers) })
  const materialsQuery = useQuery('/basedata/materials', { status: 'active', pageSize: 1000 }, { enabled: Boolean(options.materials) })
  const warehousesQuery = useQuery('/basedata/warehouses', { status: 'active', pageSize: 1000 }, { enabled: Boolean(options.warehouses) })
  const employeesQuery = useQuery('/basedata/employees', { status: 'active', pageSize: 1000 }, { enabled: Boolean(options.employees) })
  const departmentsQuery = useQuery('/basedata/departments', { status: 'active', pageSize: 1000 }, { enabled: Boolean(options.departments) })
  const rowsOf = (query) => (query.data && Array.isArray(query.data.rows) ? query.data.rows : [])
  const queries = [customersQuery, suppliersQuery, materialsQuery, warehousesQuery, employeesQuery, departmentsQuery]
  return {
    customers: rowsOf(customersQuery),
    suppliers: rowsOf(suppliersQuery),
    materials: rowsOf(materialsQuery),
    warehouses: rowsOf(warehousesQuery),
    employees: rowsOf(employeesQuery),
    departments: rowsOf(departmentsQuery),
    loading: queries.some((query) => query.loading),
    error: customersQuery.error || suppliersQuery.error || materialsQuery.error || warehousesQuery.error || employeesQuery.error || departmentsQuery.error,
    reload: () => { for (const query of queries) query.reload() },
  }
}

/** 订单类明细金额重算：金额、税额、价税合计都由数量与单价推导，提交前服务端还会重算。 */
export function recalcOrderLines(lines) {
  return (Array.isArray(lines) ? lines : []).map((line) => {
    const amount = round2(Number(line.qty) * Number(line.price))
    const taxRate = Number(line.tax_rate)
    const taxAmount = round2(amount * (Number.isFinite(taxRate) ? taxRate : 0) / 100)
    return { ...line, amount, tax_amount: taxAmount, total: round2(amount + taxAmount) }
  })
}

export function recalcStockLines(lines) {
  return (Array.isArray(lines) ? lines : []).map((line) => ({
    ...line,
    amount: round2(Number(line.qty) * Number(line.price)),
  }))
}

export function recalcCostLines(lines) {
  return (Array.isArray(lines) ? lines : []).map((line) => ({
    ...line,
    cost_amount: round2(Number(line.qty) * Number(line.cost_price)),
  }))
}

export function recalcBomLines(lines) {
  return (Array.isArray(lines) ? lines : []).map((line) => {
    const scrap = Number(line.scrap_rate) || 0
    const amount = round2(Number(line.qty) * (1 + scrap) * Number(line.unit_cost))
    return { ...line, amount }
  })
}

export function recalcCheckLines(lines) {
  return (Array.isArray(lines) ? lines : []).map((line) => {
    const diffQty = round2(Number(line.actual_qty) - Number(line.book_qty))
    return { ...line, diff_qty: diffQty, diff_amount: round2(diffQty * Number(line.cost_price)) }
  })
}

export function sumOf(lines, key) {
  return round2((Array.isArray(lines) ? lines : []).reduce((sum, line) => round2(sum + Number(line[key] || 0)), 0))
}

let lineSeed = 0

export function newLine(patch) {
  lineSeed += 1
  return { key: 'line-' + lineSeed, material_id: '', qty: '1', price: '0', tax_rate: '13', ...patch }
}

function lineKey(line, index) {
  return line.key === undefined || line.key === null ? 'line-' + index : line.key
}

/** 明细导入表头关键字：命中才把首行当表头，避免把物料编码误判成标题。 */
const IMPORT_HEADER_HINTS = ['物料', '编码', '料号', '名称', '数量', '用量', '单价', '价格', '进价', '售价', '税率', '备注', '说明', '批次', '序列号', '单位']
const IMPORT_HEADER_KEYS = ['code', 'material', 'material_code', 'item_code', 'name', 'material_name', 'qty', 'quantity', 'price', 'unit_price', 'tax_rate', 'remark', 'note', 'batch', 'serial_nos', 'spec', 'unit']
const IMPORT_QTY_KEYS = ['qty', 'quantity', 'num', 'actual_qty', 'good_qty', 'received_qty', 'completed_qty', 'required_qty']
const IMPORT_PRICE_KEYS = ['price', 'unit_price', 'cost_price', 'unit_cost', 'purchase_price', 'sale_price']

function importHeaderRole(value) {
  const text = String(value === undefined || value === null ? '' : value).trim()
  if (!text) return ''
  const lower = text.toLowerCase()
  if (/物料名称|名称|^name$|material_name/.test(lower)) return 'name'
  if (/物料编码|料号|编码|^code$|material_code|item_code/.test(lower)) return 'material'
  if (/^物料$|^material$/.test(lower)) return 'material'
  if (/数量|用量|qty|quantity/.test(lower)) return 'qty'
  if (/单价|价格|进价|售价|price|unit_price/.test(lower)) return 'price'
  if (/税率|tax/.test(lower)) return 'tax'
  if (/备注|说明|remark|note|memo/.test(lower)) return 'remark'
  if (/批次|batch/.test(lower)) return 'batch'
  if (/序列号|serial/.test(lower)) return 'serial'
  return ''
}

function importLooksLikeHeader(cells) {
  return (Array.isArray(cells) ? cells : []).some((cell) => {
    const text = String(cell === undefined || cell === null ? '' : cell).trim()
    if (!text) return false
    const lower = text.toLowerCase()
    if (IMPORT_HEADER_KEYS.includes(lower)) return true
    return IMPORT_HEADER_HINTS.some((word) => text.includes(word))
  })
}

/** 拆分一行粘贴文本：制表符或逗号分列，支持 CSV 双引号包住含分隔符的内容。 */
function splitImportCells(line, delimiter) {
  const cells = []
  let current = ''
  let quoted = false
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index]
    if (char === '"') {
      if (quoted && line[index + 1] === '"') {
        current += '""'
        index += 1
      } else {
        quoted = !quoted
        current += char
      }
      continue
    }
    if (char === delimiter && !quoted) {
      cells.push(current)
      current = ''
      continue
    }
    current += char
  }
  cells.push(current)
  return cells.map((cell) => {
    const text = String(cell === undefined || cell === null ? '' : cell).trim()
    if (text.length >= 2 && text.startsWith('"') && text.endsWith('"')) return text.slice(1, -1).replace(/""/g, '"').trim()
    return text
  })
}

function detectImportDelimiter(lines) {
  for (const line of lines) {
    const text = String(line === undefined || line === null ? '' : line)
    if (!text.trim()) continue
    const tabs = (text.match(/\t/g) || []).length
    const commas = (text.match(/,/g) || []).length
    if (tabs || commas) return tabs >= commas ? '\t' : ','
  }
  return '\t'
}

function importNumberColumn(columns, priorityKeys, pattern) {
  const numberColumns = (Array.isArray(columns) ? columns : []).filter((column) => column && column.kind === 'number' && column.key)
  const byPriority = numberColumns.find((column) => priorityKeys.includes(String(column.key)))
  if (byPriority) return byPriority
  return numberColumns.find((column) => pattern.test(String(column.key))) || null
}

function importQtyColumnOf(columns) {
  const qty = importNumberColumn(columns, IMPORT_QTY_KEYS, /qty|quantity|num/i)
  if (qty) return qty
  const price = importNumberColumn(columns, IMPORT_PRICE_KEYS, /price|cost/i)
  const numberColumns = (Array.isArray(columns) ? columns : []).filter((column) => column && column.kind === 'number' && column.key)
  return numberColumns.find((column) => !price || String(column.key) !== String(price.key)) || null
}

function importPriceColumnOf(columns) {
  const price = importNumberColumn(columns, IMPORT_PRICE_KEYS, /price|cost/i)
  if (price) return price
  const numberColumns = (Array.isArray(columns) ? columns : []).filter((column) => column && column.kind === 'number' && column.key)
  if (numberColumns.length < 2) return null
  const qty = importQtyColumnOf(columns)
  return numberColumns.find((column) => (!qty || String(column.key) !== String(qty.key)) && !/tax|scrap|rate/i.test(String(column.key))) || null
}

function importTextColumnOf(columns, pattern, fallbackTitle) {
  const textColumns = (Array.isArray(columns) ? columns : []).filter((column) => column && column.kind === 'text' && column.key)
  const byKey = textColumns.find((column) => pattern.test(String(column.key)))
  if (byKey) return byKey
  return textColumns.find((column) => fallbackTitle && String(column.title || '').trim() === fallbackTitle) || null
}

function importColumnByTitle(columns, title) {
  const text = String(title === undefined || title === null ? '' : title).trim()
  if (!text) return null
  return (Array.isArray(columns) ? columns : []).find((column) => (
    column && column.key && (column.kind === 'number' || column.kind === 'text') && String(column.title || '').trim() === text
  )) || null
}

function parseImportNumber(value) {
  const raw = String(value === undefined || value === null ? '' : value).trim()
  if (!raw) return { empty: true, value: '' }
  const cleaned = raw.replace(/[¥￥$,，\s%]/g, '')
  const number = Number(cleaned)
  if (!cleaned || !Number.isFinite(number)) return { invalid: true, value: '' }
  return { empty: false, value: cleaned }
}

/**
 * 解析粘贴或 CSV 明细文本。
 *
 * 只把按物料编码成功匹配的行放进 rows，未匹配与其他校验失败的行汇总到 errors；
 * 预览、导入按钮与最终追加都基于这份结果，不导入错误行。
 */
export function parseImportText(text, materials, columns) {
  const source = String(text === undefined || text === null ? '' : text).replace(/^\ufeff/, '')
  const lineColumns = Array.isArray(columns) ? columns : []
  const materialColumn = lineColumns.find((column) => column && column.kind === 'material') || null
  const qtyColumn = importQtyColumnOf(lineColumns)
  const priceColumn = importPriceColumnOf(lineColumns)
  const taxColumn = lineColumns.find((column) => column && column.kind === 'number' && (String(column.key) === 'tax_rate' || /税率/.test(String(column.title || '')))) || null
  const remarkColumn = lineColumns.find((column) => column && column.kind === 'text' && /remark|note|memo|description/i.test(String(column.key))) || null
  const result = {
    total: 0, matched: 0, rows: [], errors: [], warnings: [],
    hasHeader: false, delimiterLabel: '',
    materialColumn, qtyColumn, priceColumn, taxColumn, remarkColumn,
  }
  if (!materialColumn) {
    result.errors.push({ lineNumber: 0, message: '当前明细表没有物料列，无法导入' })
    return result
  }
  const trimmed = source.trim()
  if (!trimmed) return result
  const physicalLines = source.split(/\r\n|\r|\n/)
    .map((line, index) => ({ line, lineNumber: index + 1 }))
    .filter((item) => item.line.trim() !== '')
  if (!physicalLines.length) return result
  const delimiter = detectImportDelimiter(physicalLines.map((item) => item.line))
  result.delimiterLabel = delimiter === '\t' ? '制表符' : '逗号'
  const matrix = physicalLines.map((item) => ({ lineNumber: item.lineNumber, cells: splitImportCells(item.line, delimiter) }))
  result.hasHeader = importLooksLikeHeader(matrix[0].cells)
  const headerRow = matrix[0].cells
  const dataRows = result.hasHeader ? matrix.slice(1) : matrix
  const mappings = []
  const claimed = new Set()
  let materialIndex = 0
  const assignNumeric = (index, column, label) => {
    if (!column || !column.key || claimed.has(column.key)) return false
    claimed.add(column.key)
    mappings.push({ index, key: column.key, numeric: true, label: label || column.title || column.key })
    return true
  }
  const assignText = (index, column, label) => {
    if (!column || !column.key || claimed.has(column.key)) return false
    claimed.add(column.key)
    mappings.push({ index, key: column.key, numeric: false, label: label || column.title || column.key })
    return true
  }
  if (result.hasHeader) {
    materialIndex = -1
    headerRow.forEach((cell, index) => {
      const role = importHeaderRole(cell)
      const title = String(cell === undefined || cell === null ? '' : cell).trim()
      if (role === 'material') { if (materialIndex < 0) materialIndex = index; return }
      if (role === 'name') return
      if (role === 'qty') { if (!assignNumeric(index, qtyColumn, qtyColumn && qtyColumn.title)) result.warnings.push('表头「' + title + '」没有对应的可编辑数量列，已忽略'); return }
      if (role === 'price') { if (!assignNumeric(index, priceColumn, priceColumn && priceColumn.title)) result.warnings.push('表头「' + title + '」没有对应的可编辑单价列，已忽略'); return }
      if (role === 'tax') { if (!assignNumeric(index, taxColumn, taxColumn && taxColumn.title)) result.warnings.push('表头「' + title + '」没有对应的税率列，已忽略'); return }
      if (role === 'remark') { if (!assignText(index, remarkColumn, remarkColumn && remarkColumn.title)) result.warnings.push('表头「' + title + '」没有对应的备注列，已忽略'); return }
      if (role === 'batch') { assignText(index, importTextColumnOf(lineColumns, /batch/i, '批次')); return }
      if (role === 'serial') { assignText(index, importTextColumnOf(lineColumns, /serial/i, '序列号')); return }
      const matched = importColumnByTitle(lineColumns, title)
      if (matched) {
        if (matched.kind === 'number') assignNumeric(index, matched, matched.title)
        else assignText(index, matched, matched.title)
        return
      }
      if (title) result.warnings.push('无法识别的列「' + title + '」，已忽略')
    })
    if (materialIndex < 0) {
      result.errors.push({ lineNumber: matrix[0].lineNumber, message: '表头里没有物料编码列' })
      return result
    }
  } else {
    materialIndex = 0
    if (qtyColumn) assignNumeric(1, qtyColumn, qtyColumn.title || '数量')
    else result.warnings.push('明细表没有可编辑数量列，第 2 列已忽略')
    if (priceColumn) assignNumeric(2, priceColumn, priceColumn.title || '单价')
    else result.warnings.push('明细表没有可编辑单价列，第 3 列已忽略')
    if (remarkColumn) assignText(3, remarkColumn, remarkColumn.title || '备注')
  }
  const materialByCode = new Map()
  for (const material of Array.isArray(materials) ? materials : []) {
    const code = String(material && material.code !== undefined && material.code !== null ? material.code : '').trim().toLowerCase()
    if (code && !materialByCode.has(code)) materialByCode.set(code, material)
  }
  for (const item of dataRows) {
    const cells = item.cells
    if (cells.every((cell) => String(cell === undefined || cell === null ? '' : cell).trim() === '')) continue
    result.total += 1
    const code = String(cells[materialIndex] === undefined || cells[materialIndex] === null ? '' : cells[materialIndex]).trim()
    if (!code) { result.errors.push({ lineNumber: item.lineNumber, message: '缺少物料编码' }); continue }
    const material = materialByCode.get(code.toLowerCase())
    if (!material) { result.errors.push({ lineNumber: item.lineNumber, message: '物料编码「' + code + '」不存在' }); continue }
    const values = {}
    let invalid = false
    for (const mapping of mappings) {
      const raw = cells[mapping.index]
      if (raw === undefined || raw === null || String(raw).trim() === '') continue
      if (mapping.numeric) {
        const parsed = parseImportNumber(raw)
        if (parsed.invalid) {
          result.errors.push({ lineNumber: item.lineNumber, message: (mapping.label || '数值') + '「' + String(raw).trim() + '」不是有效数字' })
          invalid = true
          break
        }
        if (!parsed.empty) values[mapping.key] = parsed.value
        continue
      }
      values[mapping.key] = String(raw).trim()
    }
    if (invalid) continue
    result.matched += 1
    result.rows.push({ lineNumber: item.lineNumber, code, material, values })
  }
  if (!materialByCode.size) result.warnings.push('物料档案为空，无法按编码匹配，请先加载物料后再导入')
  result.warnings = Array.from(new Set(result.warnings))
  return result
}

/** 把解析出的匹配行转成明细行：先套物料默认值（materialPatch），粘贴里显式填写的数量与单价覆盖默认值。 */
export function createImportLines(parsed, materialPatch) {
  const rows = parsed && Array.isArray(parsed.rows) ? parsed.rows : []
  return rows.map((item) => {
    const line = newLine({ material_id: String(item.material.id) })
    if (typeof materialPatch === 'function') Object.assign(line, materialPatch(item.material, line) || {})
    Object.assign(line, item.values || {})
    return line
  })
}

/** 复制明细为制表符文本：列头取 columns 标题，物料列输出编码，方便粘回 Excel 或同事的表格。 */
export function buildDetailClipboardText(lines, columns, materials) {
  const rows = Array.isArray(lines) ? lines : []
  const cols = Array.isArray(columns) ? columns : []
  const map = materialMapOf(materials)
  const clean = (value) => String(value === undefined || value === null ? '' : value).replace(/[\t\r\n]+/g, ' ')
  const header = cols.map((column) => clean(column.title || column.key || ''))
  const body = rows.map((line) => cols.map((column) => {
    if (column.kind === 'material') {
      const material = map.get(String(line.material_id === undefined || line.material_id === null ? '' : line.material_id))
      return clean(material ? material.code : '')
    }
    return clean(line[column.key])
  }))
  return [header, ...body].map((cells) => cells.join('\t')).join('\n')
}

/** 读取导入文件文本：优先 Blob.text()，旧环境回退 FileReader；都不可用时明确报错。 */
function readImportFile(file) {
  return new Promise((resolve, reject) => {
    if (file && typeof file.text === 'function') {
      file.text().then(resolve, () => reject(new Error('读取文件失败，请确认文件为 UTF-8 文本')))
      return
    }
    if (typeof FileReader === 'undefined') {
      reject(new Error('当前环境不支持读取本地文件'))
      return
    }
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result === undefined || reader.result === null ? '' : reader.result))
    reader.onerror = () => reject(new Error('读取文件失败，请确认文件为 UTF-8 文本'))
    reader.readAsText(file)
  })
}

/**
 * 单据明细行编辑表：物料选择、数量/单价/税率输入与重算列。
 *
 * columns 只描述展示与输入方式，派生金额由页面传入的 recalc 函数负责，
 * 这样销售、采购、库存、BOM 各页可以共用同一张紧凑的可编辑表格。
 */
function materialSearchText(material) {
  return [material.code, material.name, material.spec].filter(Boolean).join(' ').toLowerCase()
}

/** 物料搜索选择：弹窗内按编码、名称、规格检索，替代长列表原生下拉。 */
export function MaterialSearchSelect(props) {
  const { materials = [], value, onPick, disabled, placeholder = '选择物料', size = 'sm' } = props || {}
  const [open, setOpen] = useState(false)
  const [keyword, setKeyword] = useState('')
  const inputRef = useRef(null)
  const list = Array.isArray(materials) ? materials : []
  const map = useMemo(() => materialMapOf(list), [list])
  const selected = map.get(String(value === undefined || value === null ? '' : value)) || null
  const query = keyword.trim().toLowerCase()
  const filtered = query ? list.filter((item) => materialSearchText(item).includes(query)) : list
  useEffect(() => {
    if (!open) return undefined
    setKeyword('')
    const timer = setTimeout(() => { if (inputRef.current) inputRef.current.focus() }, 30)
    return () => clearTimeout(timer)
  }, [open])
  const choose = (material) => {
    setOpen(false)
    if (onPick) onPick(material)
  }
  return (
    <div className="erp-material-select">
      <button
        type="button"
        className={'erp-material-trigger' + (size === 'sm' ? ' is-sm' : '')}
        disabled={disabled}
        onClick={() => setOpen(true)}
        title={selected ? [selected.code, selected.name, selected.spec].filter(Boolean).join(' · ') : placeholder}
        aria-label={selected ? selected.code + ' ' + selected.name : placeholder}
      >
        <span className={selected ? '' : 'erp-dim'}>{selected ? (selected.code ? selected.code + ' ' : '') + selected.name : placeholder}</span>
        <Icon name="search" size={11} />
      </button>
      <Modal
        open={open}
        title="选择物料"
        size="lg"
        onClose={() => setOpen(false)}
        footer={<Button variant="ghost" onClick={() => setOpen(false)}>取消</Button>}
      >
        <div className="erp-material-picker-search">
          <Icon name="search" size={14} />
          <input
            ref={inputRef}
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
            placeholder="搜索物料编码、名称或规格…"
            aria-label="搜索物料编码名称规格"
          />
        </div>
        <div className="erp-material-picker-list">
          {filtered.length ? filtered.map((material) => (
            <button
              key={material.id}
              type="button"
              className={'erp-material-option' + (selected && String(selected.id) === String(material.id) ? ' is-active' : '')}
              onClick={() => choose(material)}
            >
              <span className="erp-material-option-code">{material.code || '—'}</span>
              <span className="erp-material-option-name">{material.name || '—'}</span>
              <span className="erp-material-option-spec">{material.spec || ''}</span>
              <span className="erp-material-option-unit">{material.unit || ''}</span>
            </button>
          )) : <div className="erp-material-picker-empty">没有匹配的物料，请检查编码、名称或规格。</div>}
        </div>
      </Modal>
    </div>
  )
}

/** 物料批量选择：勾选多个物料后一次追加到明细表，每个物料生成一行。 */
export function MaterialMultiPicker(props) {
  const { open, materials = [], onClose, onPick } = props || {}
  const [keyword, setKeyword] = useState('')
  const [selectedIds, setSelectedIds] = useState([])
  const list = Array.isArray(materials) ? materials : []
  const query = keyword.trim().toLowerCase()
  const filtered = query ? list.filter((item) => materialSearchText(item).includes(query)) : list
  useEffect(() => {
    if (open) { setKeyword(''); setSelectedIds([]) }
  }, [open])
  const toggle = (id) => setSelectedIds((prev) => prev.includes(String(id)) ? prev.filter((item) => item !== String(id)) : [...prev, String(id)])
  const confirm = () => {
    const picked = list.filter((item) => selectedIds.includes(String(item.id)))
    if (picked.length && onPick) onPick(picked)
    if (onClose) onClose()
  }
  return (
    <Modal
      open={Boolean(open)}
      title={'批量选择物料' + (selectedIds.length ? '（已选 ' + selectedIds.length + ' 项）' : '')}
      size="lg"
      onClose={onClose}
      footer={(
        <>
          <Button variant="ghost" onClick={onClose}>取消</Button>
          <span style={{ flex: 1 }} />
          <Button variant="primary" onClick={confirm} disabled={!selectedIds.length}>加入 {selectedIds.length} 行</Button>
        </>
      )}
    >
      <div className="erp-material-picker-search">
        <Icon name="search" size={14} />
        <input value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder="搜索物料编码、名称或规格…" aria-label="搜索物料编码名称规格" />
      </div>
      <div className="erp-material-picker-list is-multi">
        {filtered.length ? filtered.map((material) => {
          const checked = selectedIds.includes(String(material.id))
          return (
            <button key={material.id} type="button" className={'erp-material-option' + (checked ? ' is-checked' : '')} onClick={() => toggle(material.id)} role="checkbox" aria-checked={checked}>
              <span className="erp-material-check">{checked ? '✓' : ''}</span>
              <span className="erp-material-option-code">{material.code || '—'}</span>
              <span className="erp-material-option-name">{material.name || '—'}</span>
              <span className="erp-material-option-spec">{material.spec || ''}</span>
              <span className="erp-material-option-unit">{material.unit || ''}</span>
            </button>
          )
        }) : <div className="erp-material-picker-empty">没有匹配的物料，请检查编码、名称或规格。</div>}
      </div>
    </Modal>
  )
}

export function LinesTable(props) {
  const {
    lines = [], columns = [], materials = [], onChange, disabled,
    addLabel = '添加明细行', emptyHint = '还没有明细行，点击下方按钮添加。',
    materialPatch, addPatch, footer, maxHeight, canAdd = true, canRemove = true,
  } = props || {}
  const options = useMemo(() => materialOptionsOf(materials), [materials])
  const [multiPickOpen, setMultiPickOpen] = useState(false)
  const [importOpen, setImportOpen] = useState(false)
  const [importText, setImportText] = useState('')
  const [importFileName, setImportFileName] = useState('')
  const [lineNotice, setLineNotice] = useState(null)
  const fileInputRef = useRef(null)
  const materialMap = useMemo(() => materialMapOf(materials), [materials])
  const materialColumn = useMemo(() => (Array.isArray(columns) ? columns.find((column) => column && column.kind === 'material') || null : null), [columns])
  const canImport = Boolean(materialColumn) && !disabled && Boolean(canAdd)
  const parsedImport = useMemo(() => parseImportText(importText, materials, columns), [importText, materials, columns])
  useEffect(() => {
    if (!lineNotice) return undefined
    const timer = setTimeout(() => setLineNotice(null), 5000)
    return () => clearTimeout(timer)
  }, [lineNotice])
  const update = (index, patch) => {
    if (disabled) return
    onChange(lines.map((line, position) => (position === index ? { ...line, ...patch } : line)))
  }
  const remove = (index) => {
    if (disabled) return
    onChange(lines.filter((line, position) => position !== index))
  }
  const add = () => {
    if (disabled) return
    onChange([...lines, newLine(typeof addPatch === 'function' ? addPatch(lines) : addPatch)])
  }
  const openPasteImport = () => {
    if (!canImport) return
    setImportFileName('')
    setImportText('')
    setImportOpen(true)
  }
  const chooseImportFile = () => {
    if (!canImport || !fileInputRef.current) return
    fileInputRef.current.click()
  }
  const onImportFileChange = async (event) => {
    const file = event && event.target && event.target.files ? event.target.files[0] : null
    if (event && event.target) event.target.value = ''
    if (!file) return
    const name = String(file.name || '')
    if (!/\.(csv|tsv|txt)$/i.test(name)) {
      setLineNotice({ tone: 'danger', text: '只支持 .csv / .tsv / .txt 文本文件' })
      return
    }
    try {
      const text = await readImportFile(file)
      setImportFileName(name)
      setImportText(text)
      setImportOpen(true)
    } catch (error) {
      setLineNotice({ tone: 'danger', text: (error && error.message) || '读取文件失败，请重试' })
    }
  }
  const confirmImport = () => {
    if (!canImport) return
    const created = createImportLines(parsedImport, materialPatch)
    if (!created.length) return
    const skipped = parsedImport.errors.length
    onChange([...lines, ...created])
    setImportOpen(false)
    setImportText('')
    setImportFileName('')
    setLineNotice({
      tone: skipped ? 'warning' : 'success',
      text: '已导入 ' + created.length + ' 行明细' + (skipped ? '，跳过 ' + skipped + ' 行未匹配或校验失败的数据' : ''),
    })
  }
  const copyDetail = async () => {
    const text = buildDetailClipboardText(lines, columns, materials)
    if (!text) {
      setLineNotice({ tone: 'warning', text: '当前明细没有可复制的内容' })
      return
    }
    if (await copyText(text)) setLineNotice({ tone: 'success', text: '已复制 ' + lines.length + ' 行明细，可直接粘回 Excel' })
    else setLineNotice({ tone: 'danger', text: '复制失败，请检查剪贴板权限后重试' })
  }
  const body = lines.length ? lines.map((line, index) => {
    const material = materialMap.get(String(line.material_id)) || null
    return (
      <tr key={lineKey(line, index)}>
        <td style={{ width: 34, textAlign: 'center', color: 'var(--ink-4)', fontVariantNumeric: 'tabular-nums' }}>{index + 1}</td>
        {columns.map((column) => {
          if (column.kind === 'material') {
            return (
              <td key="material" style={column.width ? { width: column.width } : undefined}>
                <MaterialSearchSelect
                  materials={materials}
                  value={line.material_id}
                  disabled={disabled}
                  onPick={(picked) => {
                    const patch = { material_id: String(picked.id) }
                    if (typeof materialPatch === 'function') Object.assign(patch, materialPatch(picked, line) || {})
                    update(index, patch)
                  }}
                />
              </td>
            )
          }
          if (column.kind === 'number') {
            return (
              <td key={column.key} style={column.width ? { width: column.width } : undefined}>
                <Input
                  size="sm"
                  className="is-num"
                  type="number"
                  step={column.step || '0.01'}
                  min={column.min}
                  value={line[column.key] === undefined || line[column.key] === null ? '' : line[column.key]}
                  onChange={(event) => update(index, { [column.key]: event.target.value })}
                  disabled={disabled}
                  ariaLabel={column.title}
                />
              </td>
            )
          }
          if (column.kind === 'text') {
            return (
              <td key={column.key} style={column.width ? { width: column.width } : undefined}>
                <Input
                  size="sm"
                  value={line[column.key] === undefined || line[column.key] === null ? '' : line[column.key]}
                  onChange={(event) => update(index, { [column.key]: event.target.value })}
                  placeholder={column.placeholder}
                  disabled={disabled}
                  ariaLabel={column.title}
                />
              </td>
            )
          }
          if (column.kind === 'calc') {
            return (
              <td key={column.key} className="erp-right erp-num" style={column.width ? { width: column.width } : undefined}>
                {column.render ? column.render(line, material) : (line[column.key] === undefined ? '—' : line[column.key])}
              </td>
            )
          }
          return <td key={column.key} />
        })}
        <td style={{ width: 34, textAlign: 'center' }}>
          {disabled || !canRemove ? null : <IconButton icon="trash" label="删除明细行" size={13} danger onClick={() => remove(index)} />}
        </td>
      </tr>
    )
  }) : (
    <tr>
      <td colSpan={columns.length + 2} style={{ textAlign: 'center', color: 'var(--ink-3)', padding: '22px 10px', fontSize: 12 }}>
        {emptyHint}
      </td>
    </tr>
  )
  const importPreview = (
    <>
      <div className="erp-import-hint">
        <Icon name="info" size={13} />
        <span>支持从 Excel / CSV 粘贴，制表符或逗号分列、换行分行；首行可含表头（物料编码、数量、单价、备注等），无表头按「物料编码、数量、单价、备注」解析。</span>
      </div>
      <Textarea
        value={importText}
        onChange={(event) => setImportText(event.target.value)}
        rows={8}
        placeholder={'物料编码\t数量\t单价\t备注\nMAT-001\t10\t12.5\t急件\nMAT-002\t5\t8'}
      />
      {!materials.length ? (
        <div className="erp-warning-box is-warn" style={{ marginTop: 8 }}>
          <Icon name="alert-triangle" size={13} />
          <span>物料档案还没有加载，暂时无法按编码匹配；可以先粘贴内容，等物料加载完成后再确认导入。</span>
        </div>
      ) : null}
      {!importText.trim() ? (
        <div className="erp-import-empty">
          <b>还没有可解析的内容</b>
          <span>从 Excel 复制明细后粘贴到上方文本框，或点表格下方「批量导入」选择 CSV / TXT 文件。</span>
        </div>
      ) : (
        <>
          <div className={'erp-import-summary' + (parsedImport.errors.length ? (parsedImport.rows.length ? '' : ' is-danger') : ' is-success')}>
            <span>解析 <b>{parsedImport.total}</b> 行</span>
            <span>匹配 <b>{parsedImport.rows.length}</b> 行</span>
            <span>错误 <b>{parsedImport.errors.length}</b> 行</span>
            <span className="erp-small erp-muted">{parsedImport.hasHeader ? '识别到表头' : '无表头'}{parsedImport.delimiterLabel ? ' · ' + parsedImport.delimiterLabel + '分隔' : ''}</span>
          </div>
          {parsedImport.warnings.length ? (
            <ul className="erp-import-warnings">
              {parsedImport.warnings.map((item, index) => <li key={index}>{item}</li>)}
            </ul>
          ) : null}
          {parsedImport.errors.length ? (
            <ul className="erp-import-errors">
              {parsedImport.errors.slice(0, 20).map((item, index) => <li key={index}>{item.lineNumber ? '第 ' + item.lineNumber + ' 行：' : ''}{item.message}</li>)}
              {parsedImport.errors.length > 20 ? <li>还有 {parsedImport.errors.length - 20} 行错误未展示</li> : null}
            </ul>
          ) : null}
          {parsedImport.rows.length ? (
            <>
              <div className="erp-import-preview">
                <table>
                  <thead>
                    <tr>
                      <th style={{ width: 48 }}>行</th>
                      <th>物料编码</th>
                      <th>物料名称</th>
                      {parsedImport.qtyColumn ? <th className="erp-right">{parsedImport.qtyColumn.title || '数量'}</th> : null}
                      {parsedImport.priceColumn ? <th className="erp-right">{parsedImport.priceColumn.title || '单价'}</th> : null}
                      {parsedImport.remarkColumn ? <th>{parsedImport.remarkColumn.title || '备注'}</th> : null}
                    </tr>
                  </thead>
                  <tbody>
                    {parsedImport.rows.slice(0, 8).map((item) => (
                      <tr key={item.lineNumber + '-' + item.code}>
                        <td>{item.lineNumber}</td>
                        <td>{item.code}</td>
                        <td>{item.material.name || '—'}</td>
                        {parsedImport.qtyColumn ? <td className="erp-right">{item.values[parsedImport.qtyColumn.key] || '—'}</td> : null}
                        {parsedImport.priceColumn ? <td className="erp-right">{item.values[parsedImport.priceColumn.key] || '—'}</td> : null}
                        {parsedImport.remarkColumn ? <td>{item.values[parsedImport.remarkColumn.key] || '—'}</td> : null}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {parsedImport.rows.length > 8 ? <div className="erp-small erp-muted" style={{ marginTop: 6 }}>预览前 8 行，共 {parsedImport.rows.length} 行可导入。</div> : null}
            </>
          ) : null}
        </>
      )}
    </>
  )
  return (
    <div>
      <div className="erp-table-wrap" style={{ marginTop: 10 }}>
        <div className="erp-table-scroll" style={maxHeight ? { maxHeight, overflow: 'auto' } : undefined}>
          <table className="erp-voucher-lines">
            <thead>
              <tr>
                <th style={{ width: 34 }}>行</th>
                {columns.map((column, index) => (
                  <th key={column.key || index} style={column.width ? { width: column.width } : undefined} className={column.align === 'right' ? 'erp-th-num' : ''}>{column.title}</th>
                ))}
                <th style={{ width: 34 }} />
              </tr>
            </thead>
            <tbody>{body}</tbody>
          </table>
        </div>
      </div>
      {footer || null}
      {disabled ? null : (
        <div className="erp-row" style={{ marginTop: 8 }}>
          {canAdd ? <Button size="xs" icon="plus" onClick={add}>{addLabel}</Button> : null}
          {canAdd ? <Button size="xs" icon="search" variant="secondary" onClick={() => setMultiPickOpen(true)} disabled={!materials.length}>批量选料</Button> : null}
          {canImport ? <Button size="xs" icon="clipboard" onClick={openPasteImport}>粘贴导入</Button> : null}
          {canImport ? <Button size="xs" icon="upload" onClick={chooseImportFile}>批量导入</Button> : null}
          {columns.length ? <Button size="xs" icon="copy" onClick={copyDetail} disabled={!lines.length}>复制明细</Button> : null}
          {canAdd ? <span className="erp-small erp-muted">金额由数量、单价与税率自动计算，保存时服务端会重新核算。</span> : null}
          {lineNotice ? <span className={'erp-line-note is-' + lineNotice.tone}>{lineNotice.text}</span> : null}
        </div>
      )}
      {canImport ? (
        <input
          ref={fileInputRef}
          type="file"
          className="erp-file-input"
          accept=".csv,.tsv,.txt,text/csv,text/plain"
          aria-label="选择明细导入文件"
          onChange={onImportFileChange}
        />
      ) : null}
      <MaterialMultiPicker
        open={multiPickOpen}
        materials={materials}
        onClose={() => setMultiPickOpen(false)}
        onPick={(picked) => {
          const created = picked.map((material) => newLine({ material_id: String(material.id), ...(typeof materialPatch === 'function' ? (materialPatch(material, {}) || {}) : {}) }))
          onChange([...lines, ...created])
        }}
      />
      <Modal
        open={importOpen}
        title={importFileName ? '批量导入明细 · ' + importFileName : '粘贴导入明细'}
        size="lg"
        onClose={() => setImportOpen(false)}
        footer={(
          <>
            <Button variant="ghost" onClick={() => setImportOpen(false)}>取消</Button>
            <span style={{ flex: 1 }} />
            <Button variant="ghost" onClick={() => setImportText('')} disabled={!importText}>清空</Button>
            <Button variant="primary" onClick={confirmImport} disabled={!canImport || !parsedImport.rows.length}>
              {parsedImport.rows.length ? '导入 ' + parsedImport.rows.length + ' 行' : '确认导入'}
            </Button>
          </>
        )}
      >
        {importPreview}
      </Modal>
    </div>
  )
}

/** 单据汇总条：与明细表同宽，显示合计金额，样式复用凭证合计条。 */
export function LinesTotal(props) {
  const { items = [] } = props || {}
  return (
    <div className="erp-voucher-total">
      {items.map((item, index) => (
        <span key={index} className="erp-muted">{item.label} <b>{item.value}</b></span>
      ))}
    </div>
  )
}

/**
 * 打印纸面：替换页面正文渲染单据纸面，挂载后自动调用 window.print()。
 *
 * 打印时以纸面为根逐层隐藏兄弟节点（含宿主外壳与工具条），只输出纸面；afterprint / 窗口聚焦后恢复，
 * 不依赖宿主全局打印样式，也不改页面结构。
 */
export function PrintSheet(props) {
  const { title, company, meta = [], children, onClose } = props || {}
  // 打印与离线渲染测试都可能没有 ErpContext：用 useContext 安全读取，缺失时退回 company 参数
  const erp = useContext(ErpContext) || {}
  const bootstrap = erp.bootstrap || {}
  const brand = buildPrintBrand(bootstrap.company || {}, bootstrap.printSettings, { fallbackName: company || '' })
  const printedRef = useRef(false)
  const paperRef = useRef(null)
  const restoreRef = useRef(null)

  const runPrint = () => {
    if (typeof window === 'undefined' || typeof window.print !== 'function') return
    if (restoreRef.current) {
      try { restoreRef.current() } catch (error) { /* 上一次打印的恢复失败不影响本次 */ }
      restoreRef.current = null
    }
    const restore = isolatePrintArea(paperRef.current)
    restoreRef.current = restore
    let restored = false
    let timer = null
    const finish = () => {
      if (restored) return
      restored = true
      if (timer) clearTimeout(timer)
      window.removeEventListener('afterprint', finish)
      window.removeEventListener('focus', onFocus)
      if (restoreRef.current === restore) restoreRef.current = null
      restore()
    }
    const onFocus = () => { setTimeout(finish, 1200) }
    timer = setTimeout(finish, 60000)
    window.addEventListener('afterprint', finish)
    window.addEventListener('focus', onFocus)
    try {
      window.print()
    } catch (error) {
      finish()
    }
  }

  useEffect(() => {
    if (printedRef.current) return undefined
    printedRef.current = true
    const timer = setTimeout(runPrint, 120)
    return () => {
      clearTimeout(timer)
      if (restoreRef.current) {
        try { restoreRef.current() } catch (error) { /* 卸载时忽略恢复失败 */ }
        restoreRef.current = null
      }
    }
  }, [])
  return (
    <div>
      <div className="erp-toolbar erp-no-print">
        <div className="erp-toolbar-left">
          <Button size="sm" icon="arrow-left" onClick={onClose}>返回列表</Button>
          <span className="erp-small erp-muted">打印预览：仅输出纸面，自动隐藏工作台导航、工具条与宿主外壳。</span>
        </div>
        <div className="erp-toolbar-right">
          <Button size="sm" icon="printer" onClick={runPrint}>打印</Button>
        </div>
      </div>
      <div className="erp-report-paper" ref={paperRef}>
        {brandHasContent(brand) ? <PrintBrandHeader brand={brand} variant="report" /> : null}
        <div className="erp-report-title">{title}</div>
        {meta.length ? (
          <div className="erp-report-meta">
            {meta.map((item, index) => <span key={index}>{item}</span>)}
          </div>
        ) : null}
        {children}
        <div className="erp-report-sign">
          <span>制表：{brand.fullCompanyName || company || '业务部门'}</span>
          <span>审核：</span>
          <span>打印：{todayText()}</span>
        </div>
        <PrintFooterNote brand={brand} />
      </div>
    </div>
  )
}

