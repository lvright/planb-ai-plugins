/**
 * 数字、金额、日期与状态文案的统一格式化。
 *
 * 报表里金额默认两位小数、千分位；大额用「万」压缩；数量去掉无意义的尾零；
 * 状态文案集中在这里，避免各页面自己写一套中文。
 */
export function isNum(value) {
  return value !== null && value !== undefined && value !== '' && Number.isFinite(Number(value))
}

export function numOf(value, fallback = 0) {
  return isNum(value) ? Number(value) : fallback
}

export function plain(value, digits = 2) {
  if (!isNum(value)) return '—'
  const number = Number(value)
  return number.toLocaleString('zh-CN', { minimumFractionDigits: digits, maximumFractionDigits: digits })
}

export function money(value, options = {}) {
  if (!isNum(value)) return '—'
  const number = Number(value)
  const digits = options.digits === undefined ? 2 : options.digits
  const unsigned = Math.abs(number).toLocaleString('zh-CN', { minimumFractionDigits: digits, maximumFractionDigits: digits })
  const prefix = options.symbol === false ? '' : '¥'
  if (options.sign && number > 0) return '+' + prefix + unsigned
  if (number < 0) return '-' + prefix + unsigned
  return prefix + unsigned
}

export function amount(value) {
  return money(value, { symbol: false })
}

export function compact(value) {
  if (!isNum(value)) return '—'
  const number = Number(value)
  const abs = Math.abs(number)
  if (abs >= 100000000) return (number / 100000000).toFixed(2) + ' 亿'
  if (abs >= 10000) return (number / 10000).toFixed(2) + ' 万'
  return number.toLocaleString('zh-CN', { maximumFractionDigits: 2 })
}

export function qty(value, digits = 2) {
  if (!isNum(value)) return '—'
  const number = Number(value)
  const text = number.toFixed(digits)
  const trimmed = digits > 0 ? text.replace(/\.?0+$/, '') : text
  return trimmed === '' ? '0' : trimmed
}

export function pct(value, digits = 1) {
  if (!isNum(value)) return '—'
  return (Number(value) * 100).toFixed(digits) + '%'
}

export function pctRaw(value, digits = 1) {
  if (!isNum(value)) return '—'
  return Number(value).toFixed(digits) + '%'
}

export function date(value) {
  if (!value) return '—'
  return String(value).slice(0, 10)
}

export function dateTime(value) {
  if (!value) return '—'
  return String(value).replace('T', ' ').slice(0, 16)
}

export function periodLabel(period) {
  const text = String(period || '')
  if (!/^\d{4}-\d{2}/.test(text)) return text || '—'
  return text.slice(0, 4) + ' 年 ' + Number(text.slice(5, 7)) + ' 期'
}

export function shortPeriod(period) {
  const text = String(period || '')
  if (!/^\d{4}-\d{2}/.test(text)) return text || ''
  return Number(text.slice(5, 7)) + ' 月'
}

export function pad(value, length = 2) {
  return String(value).padStart(length, '0')
}

export function today() {
  const now = new Date()
  return now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate())
}

export function monthRange(period) {
  const text = String(period || '')
  if (!/^\d{4}-\d{2}/.test(text)) return { from: '', to: '' }
  const year = Number(text.slice(0, 4))
  const month = Number(text.slice(5, 7))
  const last = new Date(year, month, 0).getDate()
  return { from: text + '-01', to: text + '-' + pad(last) }
}

const STATUS_LABELS = {
  draft: '草稿', audited: '已审核', posted: '已过账', void: '已作废',
  open: '未结清', partial: '部分结清', settled: '已结清', closed: '已关闭', confirmed: '已确认',
  planned: '已计划', released: '已下达', in_progress: '进行中', paused: '已暂停', completed: '已完工',
  shipped: '已发货', arrived: '已到货', conditional: '条件接受', pending: '待处理', doing: '进行中', done: '已完成',
  active: '启用', inactive: '停用', disposed: '已处置', in_use: '使用中', idle: '闲置',
  pass: '合格', fail: '不合格', paid: '已缴纳', filed: '已申报', draft_payroll: '待核算',
  submitted: '已提交', approved: '已通过', rejected: '已驳回', converted: '已转单', selected: '已选定',
  reviewing: '审核中', cancelled: '已取消', applied: '已应用', pending_verify: '待验证', obsolete: '已作废',
  expired: '已失效', delivered: '已签收', in_transit: '运输中', exception: '异常', overdue: '已逾期',
  sent: '已发送', accepted: '已接受', received: '已接收', returned: '已退货', future: '未生效', valid: '生效中',
  terminated: '已终止', normal: '正常', urgent: '紧急', high: '高', medium: '中', low: '低',
  final: '已定稿', stop: '已停止', none: '无', not_required: '无需检验', required: '需检验',
  draft_submitted: '已提交草稿', partially_received: '部分入库', partially_shipped: '部分发货',
  partly_settled: '部分结清', unpaid: '未付款', unpaid_tax: '未申报', paid_tax: '已申报',
  in_stock: '在库', out_stock: '已出库', scrapped: '已报废', sold: '已售出', published: '已发布', unpublished: '未发布',
  processing: '处理中', waiting: '等待中', pending_review: '待审核', partially_paid: '部分付款', partially_settled: '部分结清', reversed: '已反冲',
}
const STATUS_TONES = {
  draft: 'neutral', audited: 'amber', posted: 'success', void: 'danger', open: 'amber', partial: 'amber',
  settled: 'success', closed: 'neutral', confirmed: 'accent', planned: 'neutral', released: 'accent',
  in_progress: 'amber', paused: 'amber', completed: 'success', shipped: 'success', arrived: 'success',
  conditional: 'amber', pending: 'neutral', doing: 'amber', done: 'success', active: 'success', inactive: 'neutral',
  disposed: 'danger', in_use: 'success', idle: 'neutral', pass: 'success', fail: 'danger', paid: 'success', filed: 'accent',
  submitted: 'amber', approved: 'accent', rejected: 'danger', converted: 'success', selected: 'violet',
  reviewing: 'amber', cancelled: 'neutral', applied: 'success', pending_verify: 'amber', obsolete: 'neutral',
  expired: 'danger', delivered: 'success', in_transit: 'sky', exception: 'danger', overdue: 'danger',
  sent: 'accent', accepted: 'success', received: 'success', returned: 'danger', future: 'sky', valid: 'success',
  terminated: 'danger', normal: 'neutral', urgent: 'danger', high: 'amber', medium: 'amber', low: 'neutral',
  final: 'success', stop: 'danger', none: 'neutral', not_required: 'neutral', required: 'amber',
  in_stock: 'success', out_stock: 'neutral', scrapped: 'danger', sold: 'success', published: 'accent', unpublished: 'neutral',
  processing: 'amber', waiting: 'neutral', pending_review: 'amber', partially_paid: 'amber', partially_settled: 'amber', reversed: 'danger',
}
export function statusLabel(status) {
  if (status === undefined || status === null || status === '') return '—'
  const key = String(status).trim().toLowerCase().replace(/\s+/g, '_')
  return STATUS_LABELS[key] || String(status)
}

export function statusTone(status) {
  if (status === undefined || status === null || status === '') return 'neutral'
  const key = String(status).trim().toLowerCase().replace(/\s+/g, '_')
  return STATUS_TONES[key] || 'neutral'
}

export function directionLabel(direction) {
  return direction === 'credit' ? '贷' : direction === 'debit' ? '借' : '—'
}

export function categoryLabel(category) {
  return category || '—'
}

export function roleLabel(role) {
  if (role === 'admin') return '系统管理员'
  if (role === 'accountant') return '会计'
  if (role === 'cashier') return '出纳'
  if (role === 'viewer') return '查看者'
  return role || '—'
}

export function flowLabel(type) {
  const map = {
    purchase_in: '采购入库',
    production_in: '完工入库',
    sale_out: '销售出库',
    production_out: '生产领料',
    other_in: '其他入库',
    other_out: '其他出库',
    transfer: '调拨',
    adjust: '盘盈亏',
    opening: '期初',
  }
  return map[type] || type || '—'
}

/** 人民币金额大写，凭证打印与付款单使用。 */
export function rmbUpper(value) {
  const number = Math.round(Math.abs(Number(value) || 0) * 100) / 100
  const digits = '零壹贰叁肆伍陆柒捌玖'
  const units = ['分', '角', '元', '拾', '佰', '仟', '万', '拾', '佰', '仟', '亿', '拾', '佰', '仟']
  if (number === 0) return '人民币零元整'
  const text = number.toFixed(2).replace('.', '')
  let result = ''
  let zero = false
  for (let index = 0; index < text.length; index += 1) {
    const digit = Number(text[text.length - 1 - index])
    const unit = units[index]
    if (digit === 0) {
      zero = true
    } else {
      if (zero && result) result = '零' + result
      result = digits[digit] + unit + result
      zero = false
    }
  }
  result = result.replace(/零+/g, '零').replace(/零(万|亿|元)/g, '$1').replace(/零$/, '')
  if (!result.endsWith('元') && !result.includes('元')) result = result + '元'
  if (text.endsWith('00')) result = result + '整'
  return '人民币' + result
}

export function initials(name) {
  const text = String(name || '').trim()
  if (!text) return '?'
  return text.slice(-2)
}

export function fileSafeName(name) {
  return String(name || 'export').replace(/[\\/:*?"<>|]+/g, '-')
}
