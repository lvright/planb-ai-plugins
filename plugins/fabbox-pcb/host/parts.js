/**
 * 立创商城/嘉立创元件库导入：搜索料号、拉取元件元数据与 EasyEDA 原始数据，落到本地器件库。
 *
 * 数据来源为嘉立创公开的 SMT 选型接口与 EasyEDA 元件接口（非官方 SDK，接口可能变化）；
 * 只存元数据与原始 JSON，不下载版权受限的库文件。封装到本插件生成器用的 footprint
 * 映射由 package → tscircuit 封装规则完成，无法识别时回退到元件自带的 footprint。
 */
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import https from 'node:https'
const JLC_SEARCH_URL = 'https://jlcpcb.com/api/overseas-pcb-order/v1/shoppingCart/smtGood/selectSmtComponentList'
const EASYEDA_URL = 'https://easyeda.com/api/products/'
const MAX_PART_BYTES = 4 * 1024 * 1024

/** 器件库放在运行时 FABBOX_HOME 下（正式安装版为 ~/.fabbox-dsh，跨启动保留）。 */
function libraryDir() {
  if (process.env.FABBOX_PARTS_DIR) return path.resolve(process.env.FABBOX_PARTS_DIR)
  const home = process.env.FABBOX_HOME || path.join(os.homedir(), '.fabbox-dsh')
  return path.join(home, 'home', 'plugins', 'fabbox-pcb', 'data', 'parts')
}

function request(url, options = {}) {
  return new Promise((resolve, reject) => {
    const requestOptions = {
      method: options.method || 'GET',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36',
        Accept: 'application/json',
        ...(options.headers || {}),
      },
    }
    const req = https.request(url, requestOptions, (response) => {
      if (response.statusCode && response.statusCode >= 300 && response.statusCode < 400 && response.headers.location) {
        response.resume()
        return request(response.headers.location, options).then(resolve, reject)
      }
      if (response.statusCode !== 200) {
        response.resume()
        return reject(new Error('HTTP ' + response.statusCode))
      }
      const chunks = []
      let size = 0
      response.on('data', (chunk) => {
        size += chunk.length
        if (size > MAX_PART_BYTES) { req.destroy(new Error('响应过大')); return }
        chunks.push(chunk)
      })
      response.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
    })
    req.on('error', reject)
    req.setTimeout(30000, () => req.destroy(new Error('请求超时')))
    if (options.body) req.write(options.body)
    req.end()
  })
}

/** 嘉立创选型接口 → 统一元件结构。 */
function normalizeJlc(item) {
  const lcsc = String(item.componentCode || '').trim() || (String(item.lcscGoodsUrl || '').match(/(C\d+)/) || [])[1] || ''
  const prices = Array.isArray(item.componentPrices) ? item.componentPrices : []
  const price = prices.length && Number.isFinite(Number(prices[0].productPrice)) ? Number(prices[0].productPrice) : null
  return {
    lcsc,
    name: String(item.componentNameEn || item.componentName || item.componentModelEn || '').trim(),
    model: String(item.componentModelEn || item.componentModelHigh || '').trim(),
    package: String(item.componentSpecificationEn || item.componentSpecificationHigh || '').trim(),
    manufacturer: String(item.componentBrandEn || item.componentBrandHigh || '').trim(),
    type: String(item.componentTypeEn || '').trim(),
    description: String(item.describe || '').trim(),
    stock: Number(item.stockCount) || 0,
    price,
    url: String(item.lcscGoodsUrl || '').trim(),
    image: String(item.componentImageUrl || '').trim(),
    libraryType: String(item.componentLibraryType || '').trim(),
    alternativesCode: String(item.componentAlternativesCode || '').trim(),
    attributes: Array.isArray(item.attributes) ? item.attributes : [],
  }
}

/** 搜索立创/嘉立创元件。 */
export async function searchParts(keyword, limit = 10) {
  const text = String(keyword || '').trim()
  if (!text) throw new Error('请输入搜索关键词（型号或料号，例如 C25744 / 10k 0402）。')
  const size = Math.max(1, Math.min(50, Number(limit) || 10))
  const payload = JSON.stringify({ keyword: text, currentPage: 1, pageSize: size })
  const raw = await request(JLC_SEARCH_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: payload })
  let parsed
  try { parsed = JSON.parse(raw) } catch (error) { throw new Error('元件接口返回无法解析') }
  const info = parsed && parsed.data && parsed.data.componentPageInfo
  if (!info || !Array.isArray(info.list)) throw new Error('元件接口没有返回结果')
  return {
    total: Number(info.total) || info.list.length,
    items: info.list.map(normalizeJlc).filter((item) => item.lcsc),
  }
}

/** 拉取 EasyEDA 元件数据（符号 + 封装 + 3D 模型引用），供后续扩展或人工查看。 */
export async function fetchEasyeda(lcsc) {
  const raw = await request(EASYEDA_URL + encodeURIComponent(lcsc) + '/components', {
    headers: { Referer: 'https://easyeda.com/', Origin: 'https://easyeda.com' },
  })
  const parsed = JSON.parse(raw)
  const result = parsed && parsed.result
  if (!result || !result.dataStr) return null
  const head = result.dataStr.head || {}
  const para = head.c_para || {}
  const footprint = result.packageDetail && result.packageDetail.dataStr ? result.packageDetail.dataStr : null
  return {
    uuid: result.uuid,
    title: result.title,
    package: para.package || '',
    manufacturer: para.Manufacturer || '',
    manufacturerPart: para['Manufacturer Part'] || '',
    supplierPart: para['Supplier Part'] || lcsc,
    value: para.Value || para.name || '',
    partClass: para['JLCPCB Part Class'] || '',
    model3d: para['3DModel'] || '',
    docType: result.docType,
    hasSymbol: Boolean(result.dataStr),
    hasFootprint: Boolean(footprint),
    raw: { result: { uuid: result.uuid, title: result.title, dataStr: result.dataStr, packageDetail: result.packageDetail || null } },
  }
}

/** 按 LCSC 料号导入到本地器件库（已存在则更新）。 */
export async function importParts(ids) {
  const list = (Array.isArray(ids) ? ids : String(ids || '').split(/[\s,，;；]+/)).map((item) => String(item).trim().toUpperCase()).filter(Boolean)
  const unique = [...new Set(list)].filter((item) => /^C\d+$/.test(item))
  if (!unique.length) throw new Error('请提供 LCSC 料号（例如 C25744）')
  if (unique.length > 30) throw new Error('一次最多导入 30 个料号')
  const dir = libraryDir()
  fs.mkdirSync(dir, { recursive: true })
  const imported = []
  const failed = []
  for (const lcsc of unique) {
    try {
      const found = await searchParts(lcsc, 5)
      const item = found.items.find((candidate) => candidate.lcsc === lcsc) || found.items[0]
      if (!item) throw new Error('未找到该料号')
      let easyeda = null
      try { easyeda = await fetchEasyeda(lcsc) } catch (error) { easyeda = null }
      const entry = {
        ...item,
        lcsc,
        easyeda,
        importedAt: new Date().toISOString(),
        source: 'jlcpcb+easyeda',
      }
      fs.writeFileSync(path.join(dir, lcsc + '.json'), JSON.stringify(entry, null, 2))
      imported.push(entry)
    } catch (error) {
      failed.push({ lcsc, error: error && error.message ? error.message : String(error) })
    }
  }
  return { imported, failed, dir }
}

function normalizeDoc(node) {
  if (!node || typeof node !== 'object') return null
  if (node.result && typeof node.result === 'object') return normalizeDoc(node.result)
  if (node.dataStr && typeof node.dataStr === 'object') return node
  if (node.head && node.shape) return { uuid: node.uuid || '', title: node.title || '', dataStr: node, docType: node.head.docType }
  return null
}

function collectDocs(value, output) {
  if (Array.isArray(value)) {
    for (const item of value) collectDocs(item, output)
    return output
  }
  const doc = normalizeDoc(value)
  if (doc) output.push(doc)
  return output
}

/**
 * 解析本地 EasyEDA 元件 JSON 文件（立创EDA 导出的元件/库 JSON、或 EasyEDA 接口原始响应），
 * 组装成与在线导入一致的结构，供封装/符号导出使用。
 */
export function parseEasyedaJson(raw, fallbackLcsc = '') {
  let parsed
  try { parsed = JSON.parse(raw) } catch (error) { throw new Error('不是合法 JSON 文件') }
  const docs = collectDocs(parsed, [])
  if (!docs.length) throw new Error('没有识别到 EasyEDA 元件数据（需要包含 dataStr.head/shape 的 JSON）')
  const symbolDoc = docs.find((doc) => {
    const head = doc.dataStr && doc.dataStr.head
    return head && (String(head.docType) === '2' || (head.c_para && head.c_para['Supplier Part']))
  }) || null
  const embeddedFootprints = docs
    .map((doc) => doc.packageDetail)
    .filter((detail) => detail && detail.dataStr)
    .map((detail) => ({ uuid: detail.uuid || '', title: detail.title || '', dataStr: detail.dataStr }))
  const footprintDoc = docs.find((doc) => doc.dataStr && doc.dataStr.head && String(doc.dataStr.head.docType || (doc.dataStr.head.c_para && doc.dataStr.head.c_para.package && !doc.dataStr.head.c_para['Supplier Part'] ? '4' : '')) === '4') || embeddedFootprints[0] || null
  const head = (symbolDoc && symbolDoc.dataStr.head) || (footprintDoc && footprintDoc.dataStr.head) || {}
  const para = head.c_para || {}
  const supplier = String(para['Supplier Part'] || '').trim()
  const fromTitle = String((symbolDoc && symbolDoc.title) || '').match(/(C\d{3,})/)
  const lcsc = (supplier || (fromTitle ? fromTitle[1] : '') || fallbackLcsc).toUpperCase()
  if (!/^C\d+$/.test(lcsc)) throw new Error('无法从文件里确定 LCSC 料号（请在文件名里带上 Cxxxxx，或改用在线导入）')
  const packageName = String(para.package || '').trim()
  const value = String(para.Value || para.name || para['Manufacturer Part'] || '').trim()
  const manufacturer = String(para.Manufacturer || '').trim()
  const result = {
    uuid: (symbolDoc && symbolDoc.uuid) || (footprintDoc && footprintDoc.uuid) || '',
    title: (symbolDoc && symbolDoc.title) || lcsc,
    dataStr: symbolDoc ? symbolDoc.dataStr : null,
    packageDetail: footprintDoc ? { uuid: footprintDoc.uuid || '', title: footprintDoc.title || packageName, dataStr: footprintDoc.dataStr } : null,
  }
  return {
    lcsc,
    name: value || result.title || lcsc,
    package: packageName,
    manufacturer,
    value,
    partClass: String(para['JLCPCB Part Class'] || '').trim(),
    model3d: String(para['3DModel'] || '').trim(),
    hasSymbol: Boolean(symbolDoc),
    hasFootprint: Boolean(footprintDoc),
    raw: { result },
  }
}

/** 从本地 JSON 文件导入器件库（网络不可用或手上有 EasyEDA 导出文件时使用）。 */
export function importPartFiles(files) {
  const list = (Array.isArray(files) ? files : [files]).map((file) => String(file || '').trim()).filter(Boolean)
  if (!list.length) throw new Error('请提供 EasyEDA 元件 JSON 文件路径')
  const dir = libraryDir()
  fs.mkdirSync(dir, { recursive: true })
  const imported = []
  const failed = []
  const expanded = []
  for (const file of list) {
    const target = path.resolve(file)
    try {
      const stat = fs.statSync(target)
      if (stat.isDirectory()) {
        for (const name of fs.readdirSync(target)) {
          if (name.toLowerCase().endsWith('.json')) expanded.push(path.join(target, name))
        }
      } else {
        expanded.push(target)
      }
    } catch (error) {
      failed.push({ file, error: '找不到文件' })
    }
  }
  for (const file of expanded) {
    try {
      const raw = fs.readFileSync(file, 'utf8')
      const fallback = (path.basename(file).match(/(C\d{3,})/i) || [])[1] || ''
      const parsed = parseEasyedaJson(raw, fallback)
      const entry = {
        lcsc: parsed.lcsc,
        name: parsed.name,
        model: '',
        package: parsed.package,
        manufacturer: parsed.manufacturer,
        type: '',
        description: '本地 EasyEDA JSON 导入',
        stock: 0,
        price: null,
        url: '',
        image: '',
        libraryType: 'local',
        alternativesCode: '',
        attributes: [],
        easyeda: { ...parsed, raw: parsed.raw },
        importedAt: new Date().toISOString(),
        source: 'local-file',
      }
      fs.writeFileSync(path.join(dir, parsed.lcsc + '.json'), JSON.stringify(entry, null, 2))
      imported.push(entry)
    } catch (error) {
      failed.push({ file, error: error && error.message ? error.message : String(error) })
    }
  }
  return { imported, failed, dir }
}

/** 读取本地器件库。 */
export function listParts() {
  const dir = libraryDir()
  if (!fs.existsSync(dir)) return []
  const parts = []
  for (const name of fs.readdirSync(dir)) {
    if (!name.endsWith('.json') || name === 'library.json') continue
    try { parts.push(JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8'))) } catch (error) { /* 跳过损坏文件 */ }
  }
  return parts.sort((a, b) => String(a.lcsc).localeCompare(String(b.lcsc)))
}

/** 给器件找可替代料号：优先用接口给的替代料，否则按参数/封装重新搜索。 */
export async function findAlternatives(part, limit = 5) {
  const max = Math.max(1, Math.min(10, Number(limit) || 5))
  const codes = String((part && part.alternativesCode) || '').split(/[,，\s]+/).map((code) => code.trim().toUpperCase()).filter((code) => /^C\d+$/.test(code))
  const alternatives = []
  for (const code of codes.slice(0, max)) {
    try {
      const found = await searchParts(code, 3)
      const item = found.items.find((candidate) => candidate.lcsc === code)
      if (item && item.stock > 0) alternatives.push(item)
    } catch (error) { /* 忽略单个替代料失败 */ }
  }
  if (alternatives.length >= max) return alternatives.slice(0, max)
  const attribute = Array.isArray(part && part.attributes)
    ? part.attributes.find((entry) => /resistance|capacitance|inductance|voltage|current/i.test(String(entry.attribute_name_en || '')))
    : null
  const keywordParts = []
  if (attribute && attribute.attribute_value_name) keywordParts.push(String(attribute.attribute_value_name))
  if (part && part.package) keywordParts.push(String(part.package))
  if (keywordParts.length < 2 && part && part.model) keywordParts.push(String(part.model))
  const keyword = keywordParts.join(' ').trim() || String((part && part.description) || '').slice(0, 40) || String((part && part.lcsc) || '')
  try {
    const found = await searchParts(keyword, 30)
    const packageText = String((part && part.package) || '').toUpperCase()
    const requiredValue = attribute && attribute.attribute_value_name ? String(attribute.attribute_value_name).toLowerCase() : ''
    const requiredKey = attribute && attribute.attribute_name_en ? String(attribute.attribute_name_en).toLowerCase() : ''
    for (const item of found.items) {
      if (alternatives.length >= max) break
      if (item.lcsc === (part && part.lcsc)) continue
      if (packageText && String(item.package || '').toUpperCase() !== packageText) continue
      if (!(item.stock > 0)) continue
      if (alternatives.some((candidate) => candidate.lcsc === item.lcsc)) continue
      if (requiredValue && requiredKey) {
        const matched = Array.isArray(item.attributes) && item.attributes.some((entry) => String(entry.attribute_name_en || '').toLowerCase().includes(requiredKey.split(' ')[0]) && String(entry.attribute_value_name || '').toLowerCase().includes(requiredValue))
        if (!matched) continue
      }
      alternatives.push(item)
    }
  } catch (error) { /* 搜索失败时返回已有结果 */ }
  return alternatives.slice(0, max)
}

/** 按料号取本地器件。 */
export function getPart(lcsc) {
  const target = String(lcsc || '').trim().toUpperCase()
  if (!/^C\d+$/.test(target)) return null
  const file = path.join(libraryDir(), target + '.json')
  if (!fs.existsSync(file)) return null
  try { return JSON.parse(fs.readFileSync(file, 'utf8')) } catch (error) { return null }
}

export { libraryDir }

const SIZE_PATTERNS = ['01005', '0201', '0402', '0603', '0805', '1206', '1210', '2010', '2512']

/** 把立创封装名映射到生成器支持的 footprint 字符串。 */
export function footprintFromPackage(pkg, type) {
  const text = (String(pkg || '') + ' ' + String(type || '')).toUpperCase()
  const size = SIZE_PATTERNS.find((candidate) => text.includes(candidate))
  if (size) return size
  if (/SOT-?23-?5|SOT-?23-?6/.test(text)) return 'sot23'
  if (/SOT-?23/.test(text)) return 'sot23'
  if (/SOT-?223/.test(text)) return 'sot223'
  if (/SOIC-?8|SOP-?8|SO-?8/.test(text)) return 'soic8'
  if (/SOIC-?16|SOP-?16/.test(text)) return 'soic16'
  if (/QFN|DFN/.test(text)) return null
  if (/LED/.test(text)) return size || '0603'
  return null
}

export const PART_SOURCES = '嘉立创 SMT 选型接口 + EasyEDA 元件接口（公开接口，非官方 SDK）'
