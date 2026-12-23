#!/usr/bin/env node
/**
 * 全局打印品牌验收：校验 Logo / 公司信息的合并与显示开关逻辑，以及设置页与各打印纸面的接入。
 * 纯逻辑直接引用客户端 print-brand.js；纸面接入以源码与样式静态断言，真实渲染由离屏核验覆盖。
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  DEFAULT_PRINT_SETTINGS, buildPrintBrand, brandHasContent, isSafeLogo, normalizePrintSettings,
} from '../../client/erp/print-brand.js'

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

const COMPANY = {
  name: '深圳启明精密制造有限公司',
  short_name: '启明精密',
  invoice_title: '深圳启明精密制造有限公司（开票）',
  address: '深圳市宝安区新桥街道创新科技园 6 栋',
  phone: '0755-2666 8899',
  tax_no: '91440300MA5G8H2J4K',
  bank_name: '中国工商银行深圳新桥支行',
  bank_account: '6222 0210 0100 6688 991',
}
const LOGO = 'data:image/svg+xml;base64,' + Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="120" height="40"><rect width="120" height="40" fill="#0f3d7a"/></svg>').toString('base64')

console.log('\n[1] 打印品牌纯逻辑')
const brandDefault = buildPrintBrand(COMPANY, undefined)
expect('默认显示公司抬头与公司信息项', brandDefault.showLogo === false && brandDefault.companyName === COMPANY.name &&
  brandDefault.infoItems.some((item) => item.key === 'address') && brandDefault.infoItems.some((item) => item.key === 'phone') &&
  brandDefault.infoItems.some((item) => item.key === 'tax_no') && brandDefault.infoItems.some((item) => item.key === 'bank_name') &&
  brandDefault.infoItems.some((item) => item.key === 'bank_account'), brandDefault.infoLines.join(' | '))
expect('未填写邮箱 / 网址时自动省略', !brandDefault.infoItems.some((item) => item.key === 'email' || item.key === 'website'))
expect('单据套打可优先使用开票抬头', buildPrintBrand(COMPANY, undefined, { preferInvoiceTitle: true }).companyName === COMPANY.invoice_title)

const overrideSettings = {
  logo: LOGO, logo_name: 'qiming.svg', show_logo: true, show_company: true, show_company_name: true,
  show_address: true, show_phone: true, show_tax_no: true, show_bank: true, show_email: true, show_website: true,
  company_name: '启明精密制造（打印抬头）', address: '打印专用地址', phone: '', tax_no: '', bank_name: '', bank_account: '',
  email: 'sales@qiming.example', website: 'https://qiming.example', footer_text: '本单据经双方签字盖章后生效\n第二行说明',
}
const brandCustom = buildPrintBrand(COMPANY, overrideSettings)
expect('Logo 与公司信息覆盖值生效', brandCustom.logo === LOGO && brandCustom.logoAlt === 'qiming.svg' &&
  brandCustom.companyName === '启明精密制造（打印抬头）' && brandCustom.infoItems.some((item) => item.value === '打印专用地址') &&
  brandCustom.infoItems.some((item) => item.value === 'sales@qiming.example') && brandCustom.infoItems.some((item) => item.value === 'https://qiming.example'))
expect('覆盖字段留空时回退公司档案', brandCustom.infoItems.some((item) => item.key === 'phone' && item.value === COMPANY.phone) &&
  brandCustom.infoItems.some((item) => item.key === 'bank_name' && item.value === COMPANY.bank_name))
expect('页脚保留换行', brandCustom.footerText === '本单据经双方签字盖章后生效\n第二行说明', JSON.stringify(brandCustom.footerText))

const hiddenLogo = buildPrintBrand(COMPANY, { ...overrideSettings, show_logo: false })
expect('关闭显示 Logo 后不输出图片', hiddenLogo.logo === '' && brandHasContent(hiddenLogo) === true)
const hiddenCompany = buildPrintBrand(COMPANY, { ...overrideSettings, show_company: false })
expect('关闭公司信息后只保留 Logo', hiddenCompany.companyName === '' && hiddenCompany.infoItems.length === 0 && hiddenCompany.logo === LOGO &&
  hiddenCompany.fullCompanyName === '启明精密制造（打印抬头）')
const hiddenName = buildPrintBrand(COMPANY, { ...overrideSettings, show_company_name: false })
expect('关闭公司名称后仍可显示信息项', hiddenName.companyName === '' && hiddenName.infoItems.length > 0 && hiddenName.fullCompanyName === '启明精密制造（打印抬头）')
const hiddenAddress = buildPrintBrand(COMPANY, { ...overrideSettings, show_address: false })
expect('可单独关闭地址信息', !hiddenAddress.infoItems.some((item) => item.key === 'address'))
const hiddenBank = buildPrintBrand(COMPANY, { ...overrideSettings, show_bank: false })
expect('可统一关闭开户行与账号', !hiddenBank.infoItems.some((item) => item.key === 'bank_name' || item.key === 'bank_account'))
const hiddenEmail = buildPrintBrand(COMPANY, { ...overrideSettings, show_email: false })
expect('可单独关闭邮箱信息', !hiddenEmail.infoItems.some((item) => item.key === 'email'))
expect('空公司档案仍可用备用抬头', buildPrintBrand({}, undefined, { fallbackName: '测试公司' }).companyName === '测试公司')
const emptyBrand = buildPrintBrand({}, { show_logo: false, show_company: false })
expect('Logo 与公司信息均关闭时纸面不留空品牌', brandHasContent(emptyBrand) === false)

expect('非法 Logo 不会进入打印模型', buildPrintBrand(COMPANY, { logo: 'data:text/html;base64,PHNjcmlwdD4=' }).logo === '' &&
  isSafeLogo('data:text/html;base64,PHNjcmlwdD4=') === false && isSafeLogo(LOGO) === true)
expect('非法字段与非法布尔值被收敛为默认值', (() => {
  const normalized = normalizePrintSettings({ show_logo: 'false', show_company: null, address: '  A  B  ', logo: 'javascript:alert(1)', footer_text: ' 第一行\r\n第二行 ' })
  return normalized.show_logo === true && normalized.show_company === true && normalized.address === 'A B' &&
    normalized.logo === '' && normalized.footer_text === '第一行\n第二行'
})())
expect('规范化后包含全部默认字段', Object.keys(DEFAULT_PRINT_SETTINGS).every((key) => key in normalizePrintSettings(null)))

console.log('\n[2] 打印设置页与纸面接入')
const settingsSource = read('client/erp/pages/system/print-settings.jsx')
const brandSource = read('client/erp/print-brand.jsx')
const pureSource = read('client/erp/print-brand.js')
const cssSource = read('client/erp/styles.js')
expect('设置页提供 Logo 上传、移除、显示开关与预览', settingsSource.includes('logoFromFile') && settingsSource.includes('upload') &&
  settingsSource.includes('移除 Logo') && settingsSource.includes('打印时显示 Logo') && settingsSource.includes('打印时显示公司抬头与信息') &&
  settingsSource.includes('erp-print-preview-sheet') && settingsSource.includes('PrintBrandHeader'))
expect('设置页可配置公司信息覆盖、页脚与恢复默认', settingsSource.includes('打印抬头名称') && settingsSource.includes('公司地址') &&
  settingsSource.includes('电子邮箱') && settingsSource.includes('公司网址') && settingsSource.includes('打印页脚') &&
  settingsSource.includes('恢复默认显示') && settingsSource.includes('footer_text'))
expect('设置页只允许系统管理员保存', settingsSource.includes("can('system.manage')") && settingsSource.includes('仅系统管理员可修改打印设置'))
expect('Logo 上传仅接受图片并自动压缩', pureSource.includes('image/svg+xml') && pureSource.includes('canvas.toDataURL') && pureSource.includes('Logo 图片请控制在 2 MB 以内'))
expect('设置页写入 /print-settings 并刷新 bootstrap', settingsSource.includes("api.put('/print-settings'") && settingsSource.includes('refreshBootstrap()'))

const surfaces = [
  ['finance', 'client/erp/finance-report.jsx', 'PrintBrandHeader'],
  ['doc', 'client/erp/doc-print.jsx', 'PrintBrandHeader'],
  ['report', 'client/erp/pages/reports/report-common.jsx', 'PrintBrandHeader'],
  ['kit', 'client/erp/pages/supply/kit.jsx', 'PrintBrandHeader'],
  ['voucher', 'client/erp/pages/finance/voucher-paper.jsx', 'PrintBrandHeader'],
]
const surfaceMissing = surfaces.filter(([, file, token]) => !read(file).includes(token) || !read(file).includes('print-brand'))
expect('财务 / 单据 / 报表 / 生产纸面 / 凭证统一接入打印品牌', surfaceMissing.length === 0, surfaceMissing.map(([key]) => key).join(','))
expect('财务打印将配置抬头同步到编制单位', read('client/erp/finance-report.jsx').includes('sourceCompanyName') && read('client/erp/finance-report.jsx').includes('withConfiguredCompany'))
expect('单据套打与报表纸面显示页脚说明', read('client/erp/doc-print.jsx').includes('printBrand.footerText') &&
  read('client/erp/pages/supply/kit.jsx').includes('PrintFooterNote') && read('client/erp/pages/reports/report-common.jsx').includes('PrintFooterNote'))
expect('设置页与导航 / 注册表已接线', read('client/erp/nav.js').includes("id: 'print-settings'") &&
  read('client/erp/pages/registry.jsx').includes("'print-settings': PrintSettingsPage"))
expect('打印品牌样式覆盖不同纸面与响应式', ['.erp-print-brand-logo', '.erp-print-brand-info', '.erp-print-brand-footer',
  '.erp-print-brand-voucher', '.erp-print-preview-sheet', '.erp-print-settings-layout', '.erp-print-logo-box'].every((token) => cssSource.includes(token)))
expect('客户端打印品牌与设置页不写 document.body', !brandSource.includes('document.body') && !pureSource.includes('document.body') && !settingsSource.includes('document.body'))
expect('纯逻辑模块不依赖 React，可供 Node 验收直接引用', !pureSource.includes("from 'react'") && !pureSource.includes('useContext'))

console.log('')
if (failed) {
  console.log('打印品牌验收失败：' + failed + ' 项未通过，' + passed + ' 项通过')
  for (const item of failures) console.log('  - ' + item)
  process.exitCode = 1
} else {
  console.log('打印品牌验收通过：' + passed + ' 项全部通过')
}
