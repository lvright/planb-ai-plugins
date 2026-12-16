#!/usr/bin/env node
/**
 * 财务报表打印 / Excel 导出验收：校验 XLSX 版式结构与财务页面统一入口、打印隔离样式。
 */
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { fileURLToPath } from 'node:url'
import { unzipSync, strFromU8 } from 'fflate'
import { buildFinanceXlsx, financeXlsxFilename } from '../../client/erp/finance-excel.js'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const PLUGIN = path.resolve(HERE, '..', '..')
let passed = 0
let failed = 0
const failures = []
const expect = (label, condition, detail) => {
  if (condition) { passed += 1; console.log('  ✓ ' + label + (detail ? '  ' + detail : '')) }
  else { failed += 1; failures.push(label); console.log('  ✗ ' + label + (detail ? '  ' + detail : '')) }
}

const model = {
  title: '财务综合测试表',
  company: '测试制造有限公司',
  period: '2026 年 12 月',
  unit: '元',
  orientation: 'landscape',
  filename: '测试/报表:2026',
  metaLines: ['编制单位：测试制造有限公司', '期间：2026 年 12 月', '金额单位：元'],
  summary: [{ label: '资产总计', value: '¥12,345.67', foot: '含税' }],
  tables: [
    {
      headers: [{ text: '项目' }, { text: '金额', numeric: true }, { text: '占比', numeric: true }, { text: '数量', numeric: true }],
      rows: [
        { style: 'section', cells: [{ text: '一、资产', colSpan: 4 }] },
        { cells: [{ text: '货币资金' }, { text: '¥1,234.56', numeric: true, value: 1234.56, format: 'amount' }, { text: '12.34%', numeric: true, value: 0.1234, format: 'percent' }, { text: '12', numeric: true, value: 12, format: 'qty' }] },
        { style: 'total', cells: [{ text: '合计' }, { text: '¥9,876.54', numeric: true, value: 9876.54, format: 'amount' }, { text: '100%', numeric: true, value: 1, format: 'percent' }, { text: '120', numeric: true, value: 120, format: 'qty' }] },
      ],
    },
  ],
  signatures: ['单位负责人：张三', '主管会计：李四', '制表：财务部'],
}

const bytes = buildFinanceXlsx(model)
const files = unzipSync(bytes)
const text = (name) => strFromU8(files[name])
const sheet = text('xl/worksheets/sheet1.xml')
const styles = text('xl/styles.xml')
const workbook = text('xl/workbook.xml')

console.log('\n[1] XLSX 结构与版式')
expect('生成标准 OOXML 包（工作簿 / 工作表 / 样式 / 文档属性）',
  ['[Content_Types].xml', '_rels/.rels', 'xl/workbook.xml', 'xl/styles.xml', 'xl/worksheets/sheet1.xml', 'docProps/core.xml'].every((name) => Boolean(files[name])),
  Object.keys(files).join(','))
expect('标题、单位与合并单元格写入工作表', sheet.includes('财务综合测试表') && sheet.includes('编制单位：测试制造有限公司') && sheet.includes('<mergeCell ref="A1:D1"/>'))
expect('表头与数据行完整写入（含区间、合计行）', sheet.includes('>项目<') && sheet.includes('货币资金') && sheet.includes('合计') && sheet.includes('9876.54'))
expect('金额使用会计数字格式、百分比与数量独立格式', styles.includes('numFmtId="164"') && styles.includes('#,##0.00;[Red]-#,##0.00') && styles.includes('numFmtId="165"') && styles.includes('numFmtId="166"') && sheet.includes('s="17"') && sheet.includes('s="18"'))
expect('标题黑体、正文宋体、表头填色与细边框', styles.includes('黑体') && styles.includes('宋体') && styles.includes('FFEFF4FB') && styles.includes('FFE8F1FE') && styles.includes('style="thin"'))
expect('冻结表头、A4 横向、适应一页宽与页码页脚', /<pane ySplit="\d+"/.test(sheet) && sheet.includes('orientation="landscape"') && sheet.includes('fitToWidth="1"') && sheet.includes('第 &amp;P 页 / 共 &amp;N 页'))
expect('打印页边距、居中、网格线关闭', sheet.includes('horizontalCentered="1"') && sheet.includes('showGridLines="0"') && sheet.includes('pageMargins'))
expect('文件名过滤非法字符并自动补 .xlsx', financeXlsxFilename(model) === '测试-报表-2026.xlsx', financeXlsxFilename(model))
const portraitBytes = buildFinanceXlsx({ ...model, title: '纵向测试', orientation: 'portrait' })
const portraitSheet = strFromU8(unzipSync(portraitBytes)['xl/worksheets/sheet1.xml'])
expect('纵向报表写入 portrait 页面方向', portraitSheet.includes('orientation="portrait"'))
expect('工作簿工作表名称为报表标题', workbook.includes('name="财务综合测试表"'))

console.log('\n[2] 页面统一入口与打印隔离')
const read = (relative) => fs.readFileSync(path.join(PLUGIN, relative), 'utf8')
const reportSource = read('client/erp/finance-report.jsx')
const stylesSource = read('client/erp/styles.js')
expect('报表打印弹窗通过 Portal 挂到 .erp-root，避免被页面打印规则隐藏', reportSource.includes('createPortal') && reportSource.includes("querySelector('.erp-root')"))
expect('打印预览包含 A4 纸面、方向切换与正式页脚', reportSource.includes('erp-fin-print-sheet') && reportSource.includes('A4 横向') && reportSource.includes('本报表由系统根据已过账业务数据生成'))
expect('打印隔离同时处理兄弟节点与祖先布局', reportSource.includes('isolatePrintArea') && reportSource.includes('erp-fin-print-ancestor') && reportSource.includes('afterprint'))
expect('打印样式只输出纸面并隐藏工作台 UI', stylesSource.includes('.erp-fin-print-chrome') && stylesSource.includes('.erp-fin-print-ancestor') && /@media print \{[\s\S]*?\.erp-fin-print-mask/.test(stylesSource))
const financePages = [
  'finance/balance-sheet.jsx', 'finance/income-statement.jsx', 'finance/cash-flow.jsx', 'finance/trial-balance.jsx',
  'finance/general-ledger.jsx', 'finance/detail-ledger.jsx', 'finance/opening-balances.jsx', 'finance/financial-analysis.jsx',
  'finops/ar-statement.jsx', 'finops/ap-statement.jsx', 'finops/ar-aging.jsx', 'finops/ap-aging.jsx',
  'finops/tax-report.jsx', 'finops/cost-report.jsx', 'finops/asset-report.jsx', 'finops/payroll.jsx',
  'finops/vat-filing.jsx', 'finops/cash-journal.jsx', 'finops/bank-journal.jsx', 'finops/reconciliation.jsx',
  'finops/receivables.jsx', 'finops/payables.jsx', 'finops/assets.jsx', 'finops/receipts.jsx', 'finops/payments.jsx',
]
const missing = financePages.filter((relative) => !read('client/erp/pages/' + relative).includes('FinanceReportActions'))
expect('25 个财务 / 报表页面统一接入导出 Excel 与正式打印', missing.length === 0, missing.join(','))
const rawPrintPages = financePages.filter((relative) => /onClick=\{\(\) => window\.print\(\)\}/.test(read('client/erp/pages/' + relative)))
expect('财务页面不再用裸 window.print 打印网页', rawPrintPages.length === 0, rawPrintPages.join(','))
const csvPages = financePages.filter((relative) => read('client/erp/pages/' + relative).includes('导出 CSV'))
expect('财务 / 报表明细不再提供 CSV 导出入口', csvPages.length === 0, csvPages.join(','))
const voucherSource = read('client/erp/pages/finance/vouchers.jsx')
expect('凭证列表导出改为完整格式化 Excel', voucherSource.includes('downloadFinanceXlsx') && voucherSource.includes('导出 Excel') && !voucherSource.includes('导出 CSV'))
const listPages = ['finops/receivables.jsx', 'finops/payables.jsx', 'finops/assets.jsx', 'finops/receipts.jsx', 'finops/payments.jsx']
expect('财务列表导出按筛选条件取全量数据（分页不影响完整性）', listPages.every((relative) => read('client/erp/pages/' + relative).includes('fetchModel={fetchReportModel}')))

console.log('')
if (failed) {
  console.log('财务输出验收失败：' + failed + ' 项未通过，' + passed + ' 项通过')
  for (const item of failures) console.log('  - ' + item)
  process.exitCode = 1
} else {
  console.log('财务输出验收通过：' + passed + ' 项全部通过')
}
