/**
 * 日期输入纯逻辑：存储值（YYYY-MM-DD）、中文展示（YYYY年MM月DD日）与键入解析。
 *
 * 不依赖 React，可在 Node 验收中直接测试；所有输入框统一按“年-月-日”顺序展示，
 * 只键入月-日时按当前年份补全，避免依赖浏览器 locale 的 mm/dd/yyyy。
 */
export function pad2(value) {
  return String(value).padStart(2, '0')
}

export function todayParts() {
  const now = new Date()
  return { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() }
}

export function daysInMonth(year, month) {
  return new Date(year, month, 0).getDate()
}

export function isValidYmd(year, month, day) {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return false
  if (year < 1000 || year > 9999) return false
  if (month < 1 || month > 12) return false
  if (day < 1 || day > daysInMonth(year, month)) return false
  return true
}

export function isoOf(parts) {
  return parts.year + '-' + pad2(parts.month) + '-' + pad2(parts.day)
}

/** 解析存储值：YYYY-MM-DD 为主，也兼容 /、.、年月日与 ISO 时间前缀。 */
export function parseDateParts(value) {
  const raw = String(value === undefined || value === null ? '' : value).trim()
  if (!raw) return null
  let matched = /^(\d{4})[-/.年](\d{1,2})[-/.月](\d{1,2})日?$/.exec(raw)
  if (!matched) matched = /^(\d{4})(\d{2})(\d{2})$/.exec(raw)
  if (!matched) matched = /^(\d{4})-(\d{2})-(\d{2})[T ]/.exec(raw)
  if (!matched) return null
  const year = Number(matched[1])
  const month = Number(matched[2])
  const day = Number(matched[3])
  if (!isValidYmd(year, month, day)) return null
  return { year, month, day }
}

export function dateDisplayText(value) {
  const parts = parseDateParts(value)
  if (parts) return parts.year + '年' + pad2(parts.month) + '月' + pad2(parts.day) + '日'
  return String(value === undefined || value === null ? '' : value)
}

/**
 * 解析键入文本：返回 '' 表示空、null 表示尚不合法、YYYY-MM-DD 表示有效。
 * 仅输入“月-日”（如 12-18）时按 fallbackYear（默认当前年份）补全年份。
 */
export function parseDateInputText(text, fallbackYear) {
  const raw = String(text === undefined || text === null ? '' : text).trim()
  if (!raw) return ''
  const year = Number(fallbackYear) || todayParts().year
  const normalized = raw
    .replace(/年/g, '-')
    .replace(/月/g, '-')
    .replace(/日/g, '')
    .replace(/[./\s]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
  let matched = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(normalized)
  if (matched) {
    const y = Number(matched[1])
    const m = Number(matched[2])
    const d = Number(matched[3])
    return isValidYmd(y, m, d) ? isoOf({ year: y, month: m, day: d }) : null
  }
  matched = /^(\d{4})(\d{2})(\d{2})$/.exec(normalized)
  if (matched) {
    const y = Number(matched[1])
    const m = Number(matched[2])
    const d = Number(matched[3])
    return isValidYmd(y, m, d) ? isoOf({ year: y, month: m, day: d }) : null
  }
  matched = /^(\d{1,2})-(\d{1,2})$/.exec(normalized)
  if (matched) {
    const m = Number(matched[1])
    const d = Number(matched[2])
    return isValidYmd(year, m, d) ? isoOf({ year, month: m, day: d }) : null
  }
  return null
}

/** 某月日历格：固定 6 周 42 格，周一开头，前后补齐相邻月份。 */
export function calendarCellsOf(year, month) {
  const first = new Date(year, month - 1, 1)
  const offset = (first.getDay() + 6) % 7
  const start = new Date(year, month - 1, 1 - offset)
  const cells = []
  for (let index = 0; index < 42; index += 1) {
    const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + index)
    cells.push({
      iso: date.getFullYear() + '-' + pad2(date.getMonth() + 1) + '-' + pad2(date.getDate()),
      day: date.getDate(),
      outside: date.getMonth() !== month - 1,
    })
  }
  return cells
}
