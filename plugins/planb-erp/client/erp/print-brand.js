/**
 * 打印品牌纯逻辑：把「系统设置 → 打印设置」里的 Logo、公司抬头、信息项与页脚
 * 组装成各打印纸面共用的展示模型，并负责 Logo 校验与上传压缩。不依赖 React，可在 Node 验收中直接测试。
 *
 * 公司字段留空时回退到「公司信息」档案；Logo 仅接受内联图片 data URL，避免打印时外链失效。
 */
export const PRINT_LOGO_MAX_CHARS = 700000
export const PRINT_LOGO_MAX_FILE_BYTES = 2 * 1024 * 1024
export const PRINT_LOGO_ACCEPT = 'image/png,image/jpeg,image/webp,image/gif,image/svg+xml'
const LOGO_PATTERN = /^data:image\/(png|jpe?g|webp|gif|svg\+xml);base64,[A-Za-z0-9+/=_-]+$/

export const DEFAULT_PRINT_SETTINGS = {
  show_logo: true,
  show_company: true,
  show_company_name: true,
  show_address: true,
  show_phone: true,
  show_tax_no: true,
  show_bank: true,
  show_email: true,
  show_website: true,
  company_name: '',
  address: '',
  phone: '',
  tax_no: '',
  bank_name: '',
  bank_account: '',
  email: '',
  website: '',
  footer_text: '',
  logo: '',
  logo_name: '',
}

const BOOLEAN_KEYS = [
  'show_logo', 'show_company', 'show_company_name', 'show_address', 'show_phone',
  'show_tax_no', 'show_bank', 'show_email', 'show_website',
]
const TEXT_KEYS = ['company_name', 'address', 'phone', 'tax_no', 'bank_name', 'bank_account', 'email', 'website', 'footer_text', 'logo_name']

function clean(value) {
  return String(value === undefined || value === null ? '' : value).replace(/\s+/g, ' ').trim()
}

export function normalizePrintSettings(raw) {
  const source = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}
  const next = {}
  for (const key of BOOLEAN_KEYS) next[key] = typeof source[key] === 'boolean' ? source[key] : DEFAULT_PRINT_SETTINGS[key]
  for (const key of TEXT_KEYS) next[key] = clean(source[key]).slice(0, key === 'footer_text' ? 240 : 160)
  // 页脚允许保留换行
  if (typeof source.footer_text === 'string') next.footer_text = source.footer_text.replace(/\r\n?/g, '\n').trim().slice(0, 240)
  const logo = clean(source.logo)
  next.logo = logo && logo.length <= PRINT_LOGO_MAX_CHARS && LOGO_PATTERN.test(logo) ? logo : ''
  next.updated_at = clean(source.updated_at)
  next.updated_by = clean(source.updated_by)
  return next
}

/** Logo 校验：只接受内联图片，限制体积，避免无效 data URL 被写入 <img>。 */
export function isSafeLogo(value) {
  const logo = clean(value)
  return Boolean(logo) && logo.length <= PRINT_LOGO_MAX_CHARS && LOGO_PATTERN.test(logo)
}

function infoItemOf(key, label, value) {
  return value ? { key, label, value } : null
}

/**
 * 组装打印抬头：
 * - 公司抬头优先取打印覆盖值，其次取公司档案（单据可优先取开票抬头）；
 * - 各信息项只有开启且取到值时才输出；
 * - show_company 关闭时只保留 Logo（若开启），不再输出公司名称与信息项。
 */
export function buildPrintBrand(company, rawSettings, options = {}) {
  const settings = normalizePrintSettings(rawSettings)
  const profile = company && typeof company === 'object' ? company : {}
  const pick = (overrideKey, profileKey) => clean(settings[overrideKey]) || clean(profile[profileKey])
  let companyName = clean(settings.company_name)
  if (!companyName) {
    if (options.preferInvoiceTitle) companyName = clean(profile.invoice_title) || clean(profile.name) || clean(profile.short_name)
    else companyName = clean(profile.name) || clean(profile.short_name) || clean(profile.invoice_title)
  }
  if (!companyName && options.fallbackName) companyName = clean(options.fallbackName)
  const infoItems = []
  if (settings.show_company) {
    if (settings.show_address) {
      const item = infoItemOf('address', '地址', pick('address', 'address'))
      if (item) infoItems.push(item)
    }
    if (settings.show_phone) {
      const item = infoItemOf('phone', '电话', pick('phone', 'phone'))
      if (item) infoItems.push(item)
    }
    if (settings.show_tax_no) {
      const item = infoItemOf('tax_no', '纳税人识别号', pick('tax_no', 'tax_no'))
      if (item) infoItems.push(item)
    }
    if (settings.show_bank) {
      const bank = infoItemOf('bank_name', '开户行', pick('bank_name', 'bank_name'))
      if (bank) infoItems.push(bank)
      const account = infoItemOf('bank_account', '账号', pick('bank_account', 'bank_account'))
      if (account) infoItems.push(account)
    }
    if (settings.show_email) {
      const item = infoItemOf('email', '邮箱', pick('email', 'email'))
      if (item) infoItems.push(item)
    }
    if (settings.show_website) {
      const item = infoItemOf('website', '网址', pick('website', 'website'))
      if (item) infoItems.push(item)
    }
  }
  const showCompany = settings.show_company
  const logo = settings.show_logo && isSafeLogo(settings.logo) ? clean(settings.logo) : ''
  return {
    enabled: Boolean(logo || (showCompany && (companyName || infoItems.length))),
    showLogo: Boolean(logo),
    logo,
    logoAlt: settings.logo_name || '公司 Logo',
    showCompany,
    showCompanyName: Boolean(showCompany && settings.show_company_name && companyName),
    companyName: showCompany && settings.show_company_name ? companyName : '',
    fullCompanyName: companyName,
    infoItems,
    infoLines: infoItems.map((item) => item.label + '：' + item.value),
    footerText: String(settings.footer_text || '').trim(),
    settings,
  }
}

export function brandHasContent(brand) {
  return Boolean(brand && (brand.logo || brand.companyName || (brand.infoItems && brand.infoItems.length)))
}

function readAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(new Error('读取图片失败，请重试。'))
    reader.readAsDataURL(file)
  })
}

function loadImage(dataUrl) {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('图片无法解析，请更换 PNG / JPG / WebP 图片。'))
    image.src = dataUrl
  })
}

/**
 * 把上传的图片转为适合写入数据库的 Logo data URL：
 * SVG 保留矢量；位图按 600×240 内等比缩放并转为 PNG / JPEG，避免几 MB 原图拖慢账套。
 */
export async function logoFromFile(file) {
  if (!file) throw new Error('请选择 Logo 图片。')
  const type = String(file.type || '').toLowerCase()
  const name = String(file.name || 'logo')
  const allowed = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif', 'image/svg+xml']
  if (!allowed.includes(type)) throw new Error('Logo 仅支持 PNG、JPG、WebP、GIF 或 SVG 图片。')
  if (Number(file.size) > PRINT_LOGO_MAX_FILE_BYTES) throw new Error('Logo 图片请控制在 2 MB 以内。')
  const raw = await readAsDataUrl(file)
  if (type === 'image/svg+xml') {
    if (raw.length > PRINT_LOGO_MAX_CHARS) throw new Error('SVG Logo 过大，请精简后重试。')
    return { logo: raw, logo_name: name }
  }
  const image = await loadImage(raw)
  const maxWidth = 600
  const maxHeight = 240
  let width = image.naturalWidth || image.width || maxWidth
  let height = image.naturalHeight || image.height || maxHeight
  const scale = Math.min(1, maxWidth / width, maxHeight / height)
  width = Math.max(1, Math.round(width * scale))
  height = Math.max(1, Math.round(height * scale))
  if (typeof document === 'undefined') throw new Error('当前环境无法处理图片。')
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) throw new Error('当前环境无法处理图片。')
  context.clearRect(0, 0, width, height)
  const jpeg = type === 'image/jpeg' || type === 'image/jpg'
  if (jpeg) {
    context.fillStyle = '#ffffff'
    context.fillRect(0, 0, width, height)
  }
  context.drawImage(image, 0, 0, width, height)
  let dataUrl = canvas.toDataURL(jpeg ? 'image/jpeg' : 'image/png', 0.9)
  if (dataUrl.length > 600000) {
    // 超大位图再压一档，保证数据库与打印预览不出现明显卡顿
    const smaller = document.createElement('canvas')
    const ratio = Math.min(1, 420 / width, 160 / height)
    smaller.width = Math.max(1, Math.round(width * ratio))
    smaller.height = Math.max(1, Math.round(height * ratio))
    const ctx = smaller.getContext('2d')
    if (ctx) {
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, smaller.width, smaller.height)
      ctx.drawImage(image, 0, 0, smaller.width, smaller.height)
      dataUrl = smaller.toDataURL('image/jpeg', 0.84)
    }
  }
  if (dataUrl.length > PRINT_LOGO_MAX_CHARS) throw new Error('Logo 压缩后仍然过大，请更换更简单的图片。')
  return { logo: dataUrl, logo_name: name }
}
