/**
 * 打印品牌设置：Logo、公司抬头与打印页脚，按账套保存在 app_meta。
 *
 * 只保存"打印时如何展示"的配置；公司工商信息仍以 company 表为准，字段留空时打印端回退到公司档案，
 * 避免两处资料重复维护。Logo 以 data URL 保存，限制大小与图片类型，读取时对损坏数据降级为空。
 */
import { nowStamp, text } from './common.js'

export const PRINT_SETTINGS_KEY = 'print_settings'
export const PRINT_LOGO_MAX_CHARS = 700000
const LOGO_PATTERN = /^data:image\/(png|jpe?g|webp|gif|svg\+xml);base64,[A-Za-z0-9+/=_-]+$/

export const PRINT_BOOLEAN_FIELDS = [
  'show_logo', 'show_company', 'show_company_name', 'show_address', 'show_phone',
  'show_tax_no', 'show_bank', 'show_email', 'show_website',
]

export const PRINT_TEXT_LIMITS = {
  company_name: 80,
  address: 160,
  phone: 60,
  tax_no: 60,
  bank_name: 100,
  bank_account: 80,
  email: 120,
  website: 160,
  footer_text: 240,
  logo_name: 80,
}

export const DEFAULT_PRINT_SETTINGS = Object.freeze({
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
  updated_at: '',
  updated_by: '',
})

function cleanLine(value, max) {
  return text(value).replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max)
}

function cleanFooter(value, max) {
  return text(value).replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]+/g, ' ').trim().slice(0, max)
}

function normalizeLogo(value) {
  const raw = text(value).replace(/\s+/g, '')
  if (!raw) return ''
  if (raw.length > PRINT_LOGO_MAX_CHARS) return ''
  return LOGO_PATTERN.test(raw) ? raw : ''
}

function logoErrorOf(logo) {
  if (!logo) return ''
  if (logo.length > PRINT_LOGO_MAX_CHARS) return 'Logo 图片过大，请上传 2 MB 以内的图片（系统会自动压缩后保存）。'
  if (!LOGO_PATTERN.test(logo)) return 'Logo 仅支持 PNG、JPG、WebP、GIF 或 SVG 图片。'
  return ''
}

/** 把任意来源的配置收敛为完整字段；非法 Logo 在读取时降级为空，不阻塞打印。 */
export function normalizePrintSettings(raw) {
  const source = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}
  const next = {}
  for (const key of PRINT_BOOLEAN_FIELDS) {
    next[key] = typeof source[key] === 'boolean' ? source[key] : DEFAULT_PRINT_SETTINGS[key]
  }
  for (const [key, max] of Object.entries(PRINT_TEXT_LIMITS)) {
    next[key] = key === 'footer_text' ? cleanFooter(source[key], max) : cleanLine(source[key], max)
  }
  next.logo = normalizeLogo(source.logo)
  next.updated_at = cleanLine(source.updated_at, 40)
  next.updated_by = cleanLine(source.updated_by, 60)
  return next
}

export function readPrintSettings(store) {
  let raw = {}
  try {
    const saved = store.meta(PRINT_SETTINGS_KEY)
    raw = saved ? JSON.parse(saved) : {}
  } catch (error) {
    raw = {}
  }
  return normalizePrintSettings(raw)
}

/** 只接受白名单字段；未传字段保持原值，方便页面局部保存与移除 Logo。 */
export function savePrintSettings(store, input, actor = '') {
  const body = input && typeof input === 'object' && !Array.isArray(input) ? input : {}
  const current = readPrintSettings(store)
  const merged = { ...current }
  for (const key of PRINT_BOOLEAN_FIELDS) {
    if (body[key] !== undefined) {
      if (typeof body[key] !== 'boolean') throw new Error('打印显示开关必须是布尔值。')
      merged[key] = body[key]
    }
  }
  for (const key of Object.keys(PRINT_TEXT_LIMITS)) {
    if (body[key] !== undefined) merged[key] = body[key]
  }
  if (body.logo !== undefined) {
    const logo = text(body.logo).replace(/\s+/g, '')
    if (logo) {
      const error = logoErrorOf(logo)
      if (error) throw new Error(error)
    }
    merged.logo = logo
    if (!logo) merged.logo_name = ''
  }
  if (body.logo_name !== undefined) merged.logo_name = body.logo_name
  const next = normalizePrintSettings(merged)
  next.updated_at = nowStamp()
  next.updated_by = cleanLine(actor, 60)
  store.meta(PRINT_SETTINGS_KEY, JSON.stringify(next))
  return next
}
