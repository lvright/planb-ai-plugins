/**
 * 打印品牌 React 组件与 Hook：页面通过 usePrintBrand 读取当前账套的打印品牌，
 * 各纸面用 PrintBrandHeader / PrintFooterNote 渲染统一抬头与页脚；纯逻辑在 print-brand.js。
 */
import React, { useContext } from 'react'
import { ErpContext } from './hooks.js'
import { brandHasContent, buildPrintBrand } from './print-brand.js'

export * from './print-brand.js'

/** 页面组件里读取当前账套的打印品牌；在 ErpContext 外（如离线渲染测试）也能安全降级。 */
export function usePrintBrand(options = {}) {
  const erp = useContext(ErpContext) || {}
  const bootstrap = erp.bootstrap || {}
  return buildPrintBrand(options.company || bootstrap.company || {}, bootstrap.printSettings, options)
}

/** 打印抬头：Logo + 公司名称 + 信息项。各纸面共用，variant 控制对齐与字号。 */
export function PrintBrandHeader(props) {
  const { brand, variant = 'report', className = '', hideName = false } = props || {}
  if (!brandHasContent(brand)) return null
  const showName = !hideName && Boolean(brand.companyName)
  return (
    <div className={'erp-print-brand erp-print-brand-' + variant + (className ? ' ' + className : '')}>
      {brand.logo ? <img className="erp-print-brand-logo" src={brand.logo} alt={brand.logoAlt || '公司 Logo'} /> : null}
      <div className="erp-print-brand-main">
        {showName ? <div className="erp-print-brand-name">{brand.companyName}</div> : null}
        {brand.infoItems && brand.infoItems.length ? (
          <div className="erp-print-brand-info">
            {brand.infoItems.map((item) => (
              <span key={item.key}>{item.label}：{item.value}</span>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  )
}

/** 打印页脚说明：未配置时返回 null，由各纸面保留自己的默认页脚。 */
export function PrintFooterNote(props) {
  const { brand, className = '' } = props || {}
  const text = brand && brand.footerText ? brand.footerText : ''
  if (!text) return null
  return <div className={'erp-print-brand-footer' + (className ? ' ' + className : '')}>{text}</div>
}
