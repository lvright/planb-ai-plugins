#!/usr/bin/env node
/**
 * 全局日期输入验收：校验年-月-日展示、键入解析（缺年份默认当前年）、日历格生成，
 * 以及 Input 全局接管 date 类型、页面无原生 date 输入、样式与接入。
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  calendarCellsOf, dateDisplayText, parseDateInputText, parseDateParts, todayParts,
} from '../../client/erp/date-utils.js'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const PLUGIN = path.resolve(HERE, '..', '..')
const read = (relative) => fs.readFileSync(path.join(PLUGIN, relative), 'utf8')
let passed = 0
let failed = 0
const failures = []
const expect = (label, condition, detail) => {
  if (condition) { passed += 1; console.log('  ✓ ' + label + (detail ? '  ' + detail : '')) }
  else { failed += 1; failures.push(label); console.log('  ✗ ' + label + (detail ? '  ' + detail : '')) }
}
const currentYear = todayParts().year

console.log('\n[1] 日期解析与展示')
expect('存储值按年-月-日顺序展示', dateDisplayText('2026-12-18') === '2026年12月18日' && dateDisplayText('2026-1-5') === '2026年01月05日' &&
  dateDisplayText('2026/03/09') === '2026年03月09日', dateDisplayText('2026-12-18'))
expect('ISO 时间前缀与空值 / 非法值处理', dateDisplayText('2026-12-18T09:30:00') === '2026年12月18日' && dateDisplayText('') === '' &&
  dateDisplayText('待定') === '待定' && parseDateParts('2026-02-30') === null && parseDateParts('2026-13-01') === null)
expect('键入完整日期：年-月-日 / 斜杠 / 中文 / 紧凑 8 位', parseDateInputText('2026-12-18', currentYear) === '2026-12-18' &&
  parseDateInputText('2026/1/5', currentYear) === '2026-01-05' && parseDateInputText('2026年3月5日', currentYear) === '2026-03-05' &&
  parseDateInputText('20261218', currentYear) === '2026-12-18')
expect('仅键入月-日时按当前年份补全', parseDateInputText('12-18', currentYear) === currentYear + '-12-18' &&
  parseDateInputText('12-18') === currentYear + '-12-18', parseDateInputText('12-18'))
expect('未传年份时默认当前年份', parseDateInputText('1/2', undefined) === currentYear + '-01-02')
expect('闰年与非法日期校验', parseDateInputText('02-29', 2024) === '2024-02-29' && parseDateInputText('02-29', 2026) === null &&
  parseDateInputText('2026-04-31', 2026) === null && parseDateInputText('2026-00-10', 2026) === null)
expect('空文本返回空串，未完成输入返回 null', parseDateInputText('', currentYear) === '' && parseDateInputText('2026-12', currentYear) === null &&
  parseDateInputText('abc', currentYear) === null)

console.log('\n[2] 日历面板格与年默认值')
const dec = calendarCellsOf(2026, 12)
expect('固定 6 周 42 格并按周一起始补齐相邻月份', dec.length === 42 && dec[0].iso === '2026-11-30' && dec[0].outside === true &&
  dec[1].iso === '2026-12-01' && dec[1].outside === false && dec[41].iso === '2027-01-10', dec[0].iso + ' → ' + dec[41].iso)
const feb = calendarCellsOf(2024, 2)
expect('闰年 2 月包含 29 日', feb.some((cell) => cell.iso === '2024-02-29' && !cell.outside) && feb.some((cell) => cell.iso === '2024-02-30' === false))
const dateInputSource = read('client/erp/date-input.jsx')
expect('空值打开面板时默认定位当前年 / 当前月', dateInputSource.includes('const base = parseDateParts(baseValue !== undefined ? baseValue : value) || todayParts()') &&
  dateInputSource.includes('setView({ year: base.year, month: base.month })') && dateInputSource.includes('todayParts()'))
expect('面板年在前、月在后并显示中文年月', dateInputSource.includes('aria-label="年份"') && dateInputSource.includes('aria-label="月份"') &&
  dateInputSource.includes('{year} 年') && dateInputSource.includes('{month} 月') && dateInputSource.indexOf('aria-label="年份"') < dateInputSource.indexOf('aria-label="月份"'))
expect('空值占位符按年 / 月 / 日顺序', dateInputSource.includes("'年 / 月 / 日'") && dateInputSource.includes('YYYY-MM-DD'))

console.log('\n[3] 全局接入与样式')
const uiSource = read('client/erp/ui.jsx')
expect('Input 组件统一接管 type=date', uiSource.includes("import { DateInput } from './date-input.jsx'") &&
  uiSource.includes("if (type === 'date') return <DateInput {...props} />"))
const clientFiles = []
function collect(dir) {
  for (const entry of fs.readdirSync(path.join(PLUGIN, 'client/erp', dir), { withFileTypes: true })) {
    if (entry.isDirectory()) collect(path.join(dir, entry.name))
    else if (/\.jsx?$/.test(entry.name)) clientFiles.push(path.join(dir, entry.name))
  }
}
collect('.')
const jsxFiles = clientFiles.filter((file) => file.endsWith('.jsx'))
const dateInputPages = jsxFiles.filter((file) => read('client/erp/' + file).includes('type="date"'))
const rawDateInputs = jsxFiles.filter((file) => /<input[^>]*type="date"/.test(read('client/erp/' + file)))
expect('全部日期输入都通过 Input 渲染（无原生 date 残留）', rawDateInputs.length === 0 && dateInputPages.length >= 50,
  dateInputPages.length + ' 个页面 / ' + rawDateInputs.length + ' 个原生输入')
expect('日期控件按月-日键入 / 面板选日 / 失焦回退 / 清空', dateInputSource.includes('parseDateInputText(raw, today.year)') &&
  dateInputSource.includes('commitText') && dateInputSource.includes('selectDate') && dateInputSource.includes('setOpen(false)') &&
  dateInputSource.includes('清空') && dateInputSource.includes('今天'))
expect('日期面板挂到 .erp-root，避免抽屉裁切', dateInputSource.includes('createPortal') &&
  dateInputSource.includes("document.querySelector('.erp-root') || document.documentElement"))
expect('日期控件支持 Esc 关闭与回焦、外部点击关闭', dateInputSource.includes("document.addEventListener('keydown', onKey, true)") &&
  dateInputSource.includes('onDown') && dateInputSource.includes('inputRef.current.focus()'))
const cssSource = read('client/erp/styles.js')
expect('日期控件与日历面板样式齐全', ['.erp-date-field', '.erp-date-input', '.erp-date-trigger', '.erp-date-pop',
  '.erp-date-pop-head', '.erp-date-select.is-year', '.erp-date-grid', '.erp-date-day.is-selected', '.erp-date-day.is-today'].every((token) => cssSource.includes(token)))
expect('日期控件与 utils 不写 document.body，纯逻辑不依赖 React', !dateInputSource.includes('document.body') &&
  !read('client/erp/date-utils.js').includes("from 'react'") && !read('client/erp/date-utils.js').includes('document.'))

console.log('')
if (failed) {
  console.log('日期输入验收失败：' + failed + ' 项未通过，' + passed + ' 项通过')
  for (const item of failures) console.log('  - ' + item)
  process.exitCode = 1
} else {
  console.log('日期输入验收通过：' + passed + ' 项全部通过')
}
