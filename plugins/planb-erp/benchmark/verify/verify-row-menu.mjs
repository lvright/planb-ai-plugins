#!/usr/bin/env node
/**
 * 列表操作列「更多」弹层验收：校验定位计算（右缘夹取、底部上翻、最大高度）与
 * Portal / 层级 / 打印隐藏 / 全局接入，防止再次被粘性操作列或表格滚动容器遮挡。
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { ROW_MENU_CHROME, ROW_MENU_ITEM_HEIGHT, ROW_MENU_MAX_HEIGHT, rowMenuPositionOf } from '../../client/erp/row-menu.js'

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

console.log('\n[1] 弹层定位计算')
const trigger = { left: 1348, top: 381, right: 1382, bottom: 405, width: 34, height: 24 }
const normal = rowMenuPositionOf(trigger, 4, { width: 1480, height: 1050 })
expect('常规位置：在触发按钮下方、右对齐并保持 176px 宽', normal.top === 409 && normal.left === 1206 && normal.width === 176 &&
  normal.height === 4 * ROW_MENU_ITEM_HEIGHT + ROW_MENU_CHROME, JSON.stringify(normal))
expect('底部空间不足时自动上翻', (() => {
  const bottom = rowMenuPositionOf({ left: 1300, top: 900, right: 1380, bottom: 924, width: 80, height: 24 }, 4, { width: 1480, height: 1050 })
  return bottom.top === 900 - bottom.height - 4 && bottom.top + bottom.height < 900
})())
expect('贴近右缘时向左夹取，不超出视口', (() => {
  const edge = rowMenuPositionOf({ left: 1440, top: 200, right: 1480, bottom: 224, width: 40, height: 24 }, 2, { width: 1480, height: 1050 })
  return edge.left === 1480 - 176 - 8 && edge.left + edge.width <= 1480 - 8
})())
expect('窄视口宽度自适应并保留边距', (() => {
  const narrow = rowMenuPositionOf({ left: 250, top: 300, right: 280, bottom: 324, width: 30, height: 24 }, 2, { width: 320, height: 480 })
  return narrow.width === 176 && narrow.left >= 8 && narrow.left + narrow.width <= 320 - 8 && narrow.top + narrow.height <= 480 - 8
})())
expect('选项很多时高度封顶，与 CSS max-height 一致', (() => {
  const many = rowMenuPositionOf(trigger, 20, { width: 1480, height: 1050 })
  return many.height === ROW_MENU_MAX_HEIGHT && ROW_MENU_MAX_HEIGHT === 420
})())
expect('靠近底部且上翻后仍不越出视口', (() => {
  const nearBottom = rowMenuPositionOf({ left: 1300, top: 1040, right: 1380, bottom: 1064, width: 80, height: 24 }, 4, { width: 1480, height: 1050 })
  return nearBottom.top >= 8 && nearBottom.top + nearBottom.height <= 1050 - 8
})())

console.log('\n[2] Portal、层级与全局接入')
const uiSource = read('client/erp/ui.jsx')
const cssSource = read('client/erp/styles.js')
expect('行操作菜单通过 Portal 挂到 .erp-root，脱离粘性单元格与表格滚动容器', uiSource.includes("import { createPortal } from 'react-dom'") &&
  uiSource.includes('collapsible && menu ? createPortal(') &&
  uiSource.includes("document.querySelector('.erp-root') || document.documentElement") &&
  uiSource.includes('rowMenuPositionOf(rect'))
expect('粘性右列操作单元格仍在，但菜单不再渲染于 td 内', uiSource.includes("isActionColumn(column) ? 'erp-col-sticky-right' : ''") &&
  !/className="erp-tab-menu"[\s\S]{0,200}closest\('td'\)/.test(uiSource))
expect('菜单层级高于表格、抽屉遮罩与命令面板', /.erp-tab-menu \{[^}]*position: fixed;[^}]*z-index: 1000;/.test(cssSource) &&
  /.erp-mask \{[^}]*z-index: 90;/.test(cssSource) && /.erp-command-mask \{[^}]*z-index: 110;/.test(cssSource))
expect('菜单固定项高 32px、最大高度与滚动兜底', cssSource.includes('height: 32px; padding: 0 9px;') &&
  cssSource.includes('max-height: min(420px, calc(100vh - 16px)); overflow-y: auto;'))
expect('打印时隐藏行操作菜单与日期 / 搜索浮层', /\.erp-table-foot, \.erp-tab-menu, \.erp-date-pop, \.erp-search-select-pop \{ display: none !important; \}/.test(cssSource))
const pageFiles = []
function walk(dir) {
  for (const entry of fs.readdirSync(path.join(PLUGIN, 'client/erp', dir), { withFileTypes: true })) {
    if (entry.isDirectory()) walk(path.join(dir, entry.name))
    else if (entry.name.endsWith('.jsx')) pageFiles.push(path.join(dir, entry.name))
  }
}
walk('pages')
const rowActionPages = pageFiles.filter((file) => read('client/erp/' + file).includes('RowActions'))
const customMenuPages = pageFiles.filter((file) => read('client/erp/' + file).includes('erp-tab-menu'))
expect('70+ 页面统一通过 RowActions 渲染更多菜单，未在页面里自建浮层', rowActionPages.length >= 60 && customMenuPages.length === 0,
  rowActionPages.length + ' 个页面')
expect('点击外部 / Esc / 滚动 / 缩放时关闭，Esc 不连带关闭所在抽屉', uiSource.includes("document.addEventListener('mousedown', onPointerDown, true)") &&
  uiSource.includes("document.addEventListener('keydown', onKeyDown)") && uiSource.includes("window.addEventListener('scroll', close, true)") &&
  uiSource.includes('event.stopPropagation()') && uiSource.includes('event.stopImmediatePropagation()'))
expect('菜单点击后先关闭再执行动作，禁用项保留禁用原因', uiSource.includes('setMenu(null)') && uiSource.includes('if (typeof item.onClick === \'function\') item.onClick(event)') &&
  uiSource.includes('disabled={Boolean(item.disabled)}'))
expect('不写 document.body 注入', !uiSource.includes('document.body') && !read('client/erp/row-menu.js').includes('document.body'))

console.log('')
if (failed) {
  console.log('行操作弹层验收失败：' + failed + ' 项未通过，' + passed + ' 项通过')
  for (const item of failures) console.log('  - ' + item)
  process.exitCode = 1
} else {
  console.log('行操作弹层验收通过：' + passed + ' 项全部通过')
}
