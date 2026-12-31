/**
 * .logo 方案解析与展示辅助。
 *
 * 预览只读取 .logo 内的业务数据并用 <img> 数据 URI 显示内联 SVG，不执行方案内容中的脚本，
 * 也不访问文件系统；解析失败时给出可行动的提示。
 */
export const LOGO_SCHEMA = 'planb-logo/v1'

function asText(value, fallback = '') {
  return typeof value === 'string' ? value : fallback
}

function asArray(value) {
  return Array.isArray(value) ? value : []
}

function isObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

export function svgDataUri(svg) {
  const text = typeof svg === 'string' ? svg : ''
  if (!text.trim()) return ''
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(text)
}

export function parseLogoScene(input) {
  let raw = input
  if (typeof raw === 'string') {
    try {
      raw = JSON.parse(raw)
    } catch {
      throw new Error('方案文件不是有效的 JSON，可能已损坏或被手动截断。')
    }
  }
  if (!isObject(raw)) throw new Error('方案文件内容不是对象，无法读取。')
  if (raw.schema !== LOGO_SCHEMA) throw new Error('未知的方案格式：需要 ' + LOGO_SCHEMA + '，当前为 ' + String(raw.schema || '空') + '。')
  const concepts = asArray(raw.concepts).map((item, index) => {
    const source = isObject(item) ? item : {}
    const svgs = isObject(source.svgs) ? source.svgs : {}
    return {
      id: asText(source.id, String.fromCharCode(97 + index)),
      letter: asText(source.letter, String.fromCharCode(65 + index)),
      name: asText(source.name, '概念 ' + (index + 1)),
      markType: asText(source.markType),
      idea: asText(source.idea),
      rationale: asArray(source.rationale).map((entry) => asText(entry)).filter(Boolean),
      recommended: source.recommended === true,
      selected: source.selected === true,
      audit: isObject(source.audit) ? source.audit : null,
      files: isObject(source.files) ? source.files : {},
      svgs: {
        symbol: asText(svgs.symbol),
        lockup: asText(svgs.lockup),
        stacked: asText(svgs.stacked),
        avatar: asText(svgs.avatar),
      },
    }
  })
  const palette = asArray(raw.palette).map((item) => {
    const source = isObject(item) ? item : {}
    return { name: asText(source.name), hex: asText(source.hex), role: asText(source.role), usage: asText(source.usage) }
  }).filter((item) => item.hex || item.name)
  const artifacts = asArray(raw.artifacts).map((item) => {
    const source = isObject(item) ? item : {}
    return {
      path: asText(source.path),
      name: asText(source.name) || asText(source.path).split('/').pop() || '交付文件',
      label: asText(source.label),
      format: asText(source.format),
      size: Number(source.size) || 0,
      sizeLabel: asText(source.sizeLabel),
      previewSvg: asText(source.previewSvg),
    }
  })
  const testsRaw = isObject(raw.tests) ? raw.tests : {}
  const typographyRaw = isObject(raw.typography) ? raw.typography : {}
  const briefRaw = isObject(raw.brief) ? raw.brief : {}
  const filesRaw = isObject(raw.files) ? raw.files : {}
  return {
    schema: LOGO_SCHEMA,
    version: asText(raw.version),
    name: asText(raw.name, '品牌标识方案'),
    title: asText(raw.title) || asText(raw.name, '品牌标识方案'),
    generatedAt: asText(raw.generatedAt),
    stage: raw.stage === 'kit' ? 'kit' : 'concepts',
    stageLabel: raw.stage === 'kit' ? '完整品牌套件' : '概念提案',
    selectedConceptId: asText(raw.selectedConceptId),
    recommendation: asText(raw.recommendation),
    brief: {
      brand: asText(briefRaw.brand),
      tagline: asText(briefRaw.tagline),
      industry: asText(briefRaw.industry),
      audience: asText(briefRaw.audience),
      summary: asText(briefRaw.summary),
      adjectives: asArray(briefRaw.adjectives).map((item) => asText(item)).filter(Boolean),
      constraints: asArray(briefRaw.constraints).map((item) => asText(item)).filter(Boolean),
      assumptions: asArray(briefRaw.assumptions).map((item) => asText(item)).filter(Boolean),
    },
    concepts,
    palette,
    typography: {
      families: asArray(typographyRaw.families).map((item) => {
        const source = isObject(item) ? item : {}
        return { name: asText(source.name), usage: asText(source.usage), license: asText(source.license) }
      }).filter((item) => item.name),
      notes: asText(typographyRaw.notes),
      customLettering: asText(typographyRaw.customLettering),
    },
    artifacts,
    tests: {
      conceptSheet: asText(testsRaw.conceptSheet),
      previewSheet: asText(testsRaw.previewSheet),
      board: asText(testsRaw.board),
      slides: asArray(testsRaw.slides).map((item) => asText(item)).filter(Boolean),
      audits: asArray(testsRaw.audits).map((item) => {
        if (typeof item === 'string') return { file: '', summary: item }
        const source = isObject(item) ? item : {}
        return {
          file: asText(source.file),
          summary: asText(source.summary),
          score: typeof source.score === 'number' ? source.score : null,
          findings: asArray(source.findings).map((finding) => {
            const entry = isObject(finding) ? finding : {}
            return { level: asText(entry.level).toUpperCase(), code: asText(entry.code), message: asText(entry.message) }
          }).filter((entry) => entry.message || entry.code),
        }
      }),
      visualReviews: asArray(testsRaw.visualReviews).map((item) => {
        if (typeof item === 'string') return { files: [], model: '', review: item }
        const source = isObject(item) ? item : {}
        return { files: asArray(source.files).map((entry) => asText(entry)).filter(Boolean), model: asText(source.model), review: asText(source.review) }
      }).filter((item) => item.review),
      notes: asArray(testsRaw.notes).map((item) => asText(item)).filter(Boolean),
    },
    files: { report: asText(filesRaw.report), guidelines: asText(filesRaw.guidelines) },
    assumptions: asArray(raw.assumptions).map((item) => asText(item)).filter(Boolean),
    limitations: asArray(raw.limitations).map((item) => asText(item)).filter(Boolean),
    openQuestions: asArray(raw.openQuestions).map((item) => asText(item)).filter(Boolean),
    notices: asArray(raw.notices).map((item) => asText(item)).filter(Boolean),
  }
}

export function formatSceneDate(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  const pad = (part) => String(part).padStart(2, '0')
  return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate()) + ' ' + pad(date.getHours()) + ':' + pad(date.getMinutes())
}

export function formatTimestamp(value) {
  const date = new Date(Number(value) || 0)
  if (Number.isNaN(date.getTime()) || !value) return ''
  const now = new Date()
  const sameDay = date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth() && date.getDate() === now.getDate()
  const pad = (part) => String(part).padStart(2, '0')
  return sameDay ? pad(date.getHours()) + ':' + pad(date.getMinutes()) : (date.getMonth() + 1) + '月' + date.getDate() + '日'
}

export function conceptArtworkOf(concept, prefer = 'symbol') {
  const svgs = isObject(concept && concept.svgs) ? concept.svgs : {}
  return svgs[prefer] || svgs.symbol || svgs.lockup || svgs.avatar || svgs.stacked || ''
}
