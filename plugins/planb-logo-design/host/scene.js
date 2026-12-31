/**
 * .logo 方案文档与中文设计说明的组装。
 *
 * 方案只保存业务结果与内联 SVG 预览所需数据，不写入插件路径、运行命令或内部绝对路径；
 * 预览与报告都以同一份场景数据为准，避免两侧口径不一致。
 */
const BASELINE_LIMITATIONS = [
  '未进行商标检索或可注册性判断；正式商用前请由专业机构完成商标与近似标识检索。',
  '参考库中的标识仅用于学习构造与品类惯例，不代表授权使用；设计不得复制、描摹或改写现有标识。',
  '字体授权需由字体持有人确认；交付的标识成品使用转曲路径，不依赖本机字体。',
  '视觉复核与规则化审查是辅助检查，不能替代人工设计评审、真实物料打样与法务审查。',
]

const BASELINE_NOTICES = [
  '参考库中的 Logo 为各自权利人的商标，仅作构造与品类研究；详见插件根目录 TRADEMARKS.md 与 THIRD_PARTY_NOTICES.md。',
  '本方案未进行商标检索；商用前请自行完成近似标识排查与商标注册查询。',
]

export const STAGE_LABELS = {
  concepts: '概念提案',
  kit: '完整品牌套件',
}

function asString(value, fallback = '') {
  return typeof value === 'string' ? value.trim() : fallback
}

function asStringList(value) {
  if (Array.isArray(value)) return value.map((item) => asString(item)).filter(Boolean)
  const single = asString(value)
  return single ? [single] : []
}

function asObject(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {}
}

export function normalizeBrief(input) {
  const source = asObject(input)
  return {
    brand: asString(source.brand),
    tagline: asString(source.tagline),
    industry: asString(source.industry),
    audience: asString(source.audience),
    summary: asString(source.summary),
    adjectives: asStringList(source.adjectives),
    constraints: asStringList(source.constraints),
    assumptions: asStringList(source.assumptions),
  }
}

export function normalizePalette(input) {
  if (!Array.isArray(input)) return []
  return input.slice(0, 16).map((item) => {
    const source = asObject(item)
    return {
      name: asString(source.name, '未命名'),
      hex: asString(source.hex),
      role: asString(source.role),
      usage: asString(source.usage),
    }
  }).filter((item) => item.hex || item.name)
}

export function normalizeTypography(input) {
  if (typeof input === 'string') return { families: [], notes: input.trim() }
  const source = asObject(input)
  const families = Array.isArray(source.families)
    ? source.families.slice(0, 8).map((item) => {
      if (typeof item === 'string') return { name: item.trim(), usage: '', license: '' }
      const family = asObject(item)
      return {
        name: asString(family.name),
        usage: asString(family.usage),
        license: asString(family.license),
      }
    }).filter((item) => item.name)
    : []
  return {
    families,
    notes: asString(source.notes),
    customLettering: asString(source.customLettering),
  }
}

export function normalizeConcepts(input) {
  if (!Array.isArray(input) || input.length === 0) return []
  const letters = 'ABCDEFGH'
  return input.slice(0, 8).map((item, index) => {
    const source = asObject(item)
    return {
      id: asString(source.id) || String.fromCharCode(97 + index),
      letter: letters[index] || String(index + 1),
      name: asString(source.name, '概念 ' + (letters[index] || index + 1)),
      markType: asString(source.markType ?? source.mark_type),
      idea: asString(source.idea),
      rationale: asStringList(source.rationale),
      recommended: source.recommended === true,
      selected: source.selected === true,
      audit: source.audit && typeof source.audit === 'object' ? sanitizeAudit(source.audit) : null,
    }
  })
}

function sanitizeAudit(input) {
  const source = asObject(input)
  const score = Number(source.score)
  const findings = Array.isArray(source.findings)
    ? source.findings.slice(0, 24).map((item) => {
      const finding = asObject(item)
      return {
        level: asString(finding.level).toUpperCase(),
        code: asString(finding.code),
        message: asString(finding.message).slice(0, 600),
      }
    }).filter((item) => item.message || item.code)
    : []
  return {
    ...(Number.isFinite(score) ? { score } : {}),
    file: asString(source.file),
    findings,
  }
}

export function normalizeTests(input) {
  const source = asObject(input)
  const audits = Array.isArray(source.audits) ? source.audits.slice(0, 24) : []
  const slides = asStringList(source.slides).slice(0, 40)
  const visualReviews = Array.isArray(source.visualReviews)
    ? source.visualReviews.slice(0, 12).map((item) => {
      if (typeof item === 'string') return { files: [], review: item.trim() }
      const entry = asObject(item)
      return {
        files: asStringList(entry.files),
        model: asString(entry.model),
        review: asString(entry.review ?? entry.summary).slice(0, 6000),
      }
    }).filter((item) => item.review)
    : []
  return {
    conceptSheet: asString(source.conceptSheet),
    previewSheet: asString(source.previewSheet),
    board: asString(source.board),
    slides,
    audits: audits.map((item) => {
      if (typeof item === 'string') return { file: '', summary: item.slice(0, 1000) }
      const entry = asObject(item)
      const sanitized = sanitizeAudit(entry)
      return {
        ...sanitized,
        summary: asString(entry.summary).slice(0, 1000),
      }
    }),
    visualReviews,
    notes: asStringList(source.notes).slice(0, 20),
  }
}

export function normalizeArtifacts(input) {
  if (!Array.isArray(input)) return []
  return input.slice(0, 80).map((item) => {
    if (typeof item === 'string') return { path: item, label: '' }
    const source = asObject(item)
    return { path: asString(source.path), label: asString(source.label) }
  }).filter((item) => item.path)
}

export function buildScene(input) {
  const stage = input.stage === 'kit' ? 'kit' : 'concepts'
  const brief = normalizeBrief(input.brief)
  const concepts = Array.isArray(input.concepts) ? input.concepts : []
  const selected = concepts.find((item) => item.selected) || concepts.find((item) => item.recommended) || null
  const palette = normalizePalette(input.palette)
  const typography = normalizeTypography(input.typography)
  const artifacts = Array.isArray(input.artifacts) ? input.artifacts : []
  const tests = normalizeTests(input.tests)
  const assumptions = [...new Set([...asStringList(input.assumptions), ...brief.assumptions])]
  const limitations = [...new Set([...asStringList(input.limitations), ...BASELINE_LIMITATIONS])]
  const openQuestions = asStringList(input.openQuestions)
  return {
    schema: 'planb-logo/v1',
    version: asString(input.version, '0.1.0'),
    name: asString(input.name, safeFallbackName(brief.brand, '品牌标识')),
    title: brief.brand || asString(input.name, '品牌标识'),
    generatedAt: new Date().toISOString(),
    stage,
    stageLabel: STAGE_LABELS[stage],
    brief,
    recommendation: asString(input.recommendation),
    selectedConceptId: selected ? selected.id : '',
    concepts,
    palette,
    typography,
    artifacts,
    tests,
    files: {
      report: asString(input.reportFile),
      ...(input.guidelinesFile ? { guidelines: asString(input.guidelinesFile) } : {}),
    },
    assumptions,
    limitations,
    openQuestions,
    notices: BASELINE_NOTICES,
  }
}

function safeFallbackName(value, fallback) {
  const cleaned = asString(value).replace(/[\\/:*?"<>|]/g, '-').trim()
  return cleaned || fallback
}

function formatDate(iso) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (value) => String(value).padStart(2, '0')
  return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate()) + ' ' + pad(date.getHours()) + ':' + pad(date.getMinutes())
}

function escapeCell(value) {
  return String(value ?? '').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ')
}

export function buildReport(scene) {
  const brief = scene.brief || {}
  const lines = []
  const numerals = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十']
  let section = 1
  const heading = (title) => {
    lines.push('## ' + (numerals[section] || String(section + 1)) + '、' + title)
    section += 1
  }
  lines.push('# ' + (brief.brand || scene.name) + ' 品牌标识设计说明')
  lines.push('')
  lines.push('- 方案名称：' + scene.name)
  lines.push('- 当前阶段：' + scene.stageLabel + (scene.stage === 'concepts' ? '（概念检查点：确认方向后再制作完整套件）' : ''))
  lines.push('- 生成时间：' + formatDate(scene.generatedAt))
  if (brief.tagline) lines.push('- 品牌标语：' + brief.tagline)
  lines.push('')
  lines.push('## 一、项目简报')
  lines.push('')
  lines.push('| 项目 | 内容 |')
  lines.push('| --- | --- |')
  if (brief.brand) lines.push('| 品牌名称 | ' + escapeCell(brief.brand) + ' |')
  if (brief.industry) lines.push('| 行业 / 业务 | ' + escapeCell(brief.industry) + ' |')
  if (brief.audience) lines.push('| 目标受众 | ' + escapeCell(brief.audience) + ' |')
  if (brief.adjectives && brief.adjectives.length) lines.push('| 品牌形容词 | ' + escapeCell(brief.adjectives.join('、')) + ' |')
  if (brief.constraints && brief.constraints.length) lines.push('| 约束与偏好 | ' + escapeCell(brief.constraints.join('；')) + ' |')
  if (brief.summary) lines.push('| 简报摘要 | ' + escapeCell(brief.summary) + ' |')
  lines.push('')
  if (scene.recommendation) {
    heading('设计方向与推荐')
    lines.push('')
    lines.push(scene.recommendation)
    lines.push('')
  }
  if (scene.concepts && scene.concepts.length) {
    heading('概念说明')
    lines.push('')
    for (const concept of scene.concepts) {
      const tags = []
      if (concept.recommended) tags.push('推荐')
      if (concept.selected) tags.push('已选定')
      lines.push('### ' + concept.letter + ' — ' + concept.name + (concept.markType ? ' · ' + concept.markType : '') + (tags.length ? ' · ' + tags.join(' / ') : ''))
      lines.push('')
      if (concept.idea) lines.push('**创意：** ' + concept.idea)
      if (concept.idea) lines.push('')
      if (concept.rationale && concept.rationale.length) {
        for (const reason of concept.rationale) lines.push('- ' + reason)
        lines.push('')
      }
      if (concept.audit && (concept.audit.score !== undefined || (concept.audit.findings && concept.audit.findings.length))) {
        const parts = []
        if (typeof concept.audit.score === 'number') parts.push('规则化审查得分 ' + concept.audit.score + '/100')
        if (concept.audit.findings && concept.audit.findings.length) {
          parts.push('发现 ' + concept.audit.findings.length + ' 项：' + concept.audit.findings.map((item) => '[' + (item.level || '提示') + '] ' + (item.message || item.code)).join('；'))
        }
        if (parts.length) {
          lines.push('**检查记录：** ' + parts.join('；'))
          lines.push('')
        }
      }
    }
  }
  heading('色彩规范')
  lines.push('')
  if (scene.palette && scene.palette.length) {
    lines.push('| 名称 | 色值 | 角色 | 使用说明 |')
    lines.push('| --- | --- | --- | --- |')
    for (const color of scene.palette) lines.push('| ' + escapeCell(color.name) + ' | ' + escapeCell(color.hex) + ' | ' + escapeCell(color.role) + ' | ' + escapeCell(color.usage) + ' |')
    lines.push('')
  } else {
    lines.push(scene.stage === 'kit' ? '本套件未记录色彩规范，请在交付前补充主色、单色与反白版本。' : '概念阶段以黑白形式呈现；完整套件的色彩规范待方向确认后确定。')
    lines.push('')
  }
  heading('字体与组合')
  lines.push('')
  if (scene.typography && ((scene.typography.families && scene.typography.families.length) || scene.typography.notes || scene.typography.customLettering)) {
    if (scene.typography.families && scene.typography.families.length) {
      lines.push('| 字体 | 用途 | 授权说明 |')
      lines.push('| --- | --- | --- |')
      for (const family of scene.typography.families) lines.push('| ' + escapeCell(family.name) + ' | ' + escapeCell(family.usage) + ' | ' + escapeCell(family.license) + ' |')
      lines.push('')
    }
    if (scene.typography.customLettering) {
      lines.push('**定制字形：** ' + scene.typography.customLettering)
      lines.push('')
    }
    if (scene.typography.notes) {
      lines.push(scene.typography.notes)
      lines.push('')
    }
  } else {
    lines.push('字体与组合规范待完整套件阶段补充；横版、竖版、符号与字标的相对尺寸和间距应在定稿后锁定。')
    lines.push('')
  }
  heading('交付文件')
  lines.push('')
  if (scene.artifacts && scene.artifacts.length) {
    lines.push('| 文件 | 说明 | 大小 |')
    lines.push('| --- | --- | --- |')
    for (const artifact of scene.artifacts) lines.push('| ' + escapeCell(artifact.name || artifact.path) + ' | ' + escapeCell(artifact.label || '') + ' | ' + escapeCell(artifact.sizeLabel || '') + ' |')
    lines.push('')
  } else {
    lines.push('本方案尚未登记交付文件；请将生成的主 SVG、变体与说明加入方案后再交付。')
    lines.push('')
  }
  heading('检查与测试')
  lines.push('')
  const tests = scene.tests || {}
  const testLines = []
  if (tests.conceptSheet) testLines.push('- 概念提案总览：' + tests.conceptSheet)
  if (tests.previewSheet) testLines.push('- 测试页：' + tests.previewSheet)
  if (tests.board) testLines.push('- 客户提案：' + tests.board)
  if (Array.isArray(tests.slides) && tests.slides.length) testLines.push('- 提案幻灯片：共 ' + tests.slides.length + ' 页（' + tests.slides.map((item) => '第' + String(item).split('/').pop()).join('、') + '）')
  if (Array.isArray(tests.audits) && tests.audits.length) {
    for (const audit of tests.audits) {
      if (typeof audit === 'string') { testLines.push('- 规则化审查：' + audit); continue }
      const name = audit.file || '概念文件'
      const score = typeof audit.score === 'number' ? '，得分 ' + audit.score + '/100' : ''
      const count = audit.findings && audit.findings.length ? '，发现 ' + audit.findings.length + ' 项' : ''
      testLines.push('- 规则化审查：' + name + score + count)
    }
  }
  if (tests.notes && tests.notes.length) for (const note of tests.notes) testLines.push('- 说明：' + note)
  if (testLines.length) {
    lines.push(...testLines)
    lines.push('')
  } else {
    lines.push('尚未记录自动化检查结果；交付前应运行规则化审查、测试页与视觉复核，并如实记录。')
    lines.push('')
  }
  if (Array.isArray(tests.visualReviews) && tests.visualReviews.length) {
    lines.push('### 视觉复核摘要')
    lines.push('')
    for (const review of tests.visualReviews) {
      lines.push((review.files && review.files.length ? '审阅文件：' + review.files.join('、') + '。' : '') + review.review)
      lines.push('')
    }
  }
  heading('假设、限制与待确认项')
  lines.push('')
  if (scene.assumptions && scene.assumptions.length) {
    lines.push('**假设：**')
    for (const item of scene.assumptions) lines.push('- ' + item)
    lines.push('')
  }
  if (scene.limitations && scene.limitations.length) {
    lines.push('**限制与风险：**')
    for (const item of scene.limitations) lines.push('- ' + item)
    lines.push('')
  }
  if (scene.openQuestions && scene.openQuestions.length) {
    lines.push('**待确认：**')
    for (const item of scene.openQuestions) lines.push('- ' + item)
    lines.push('')
  }
  heading('说明')
  lines.push('')
  for (const notice of scene.notices || []) lines.push('- ' + notice)
  lines.push('')
  return lines.join('\n')
}

export function summarizeScene(scene) {
  if (!scene || scene.schema !== 'planb-logo/v1') return null
  const concepts = Array.isArray(scene.concepts) ? scene.concepts : []
  const selected = concepts.find((item) => item.id === scene.selectedConceptId) || concepts.find((item) => item.recommended) || concepts[0] || null
  const artwork = selected && selected.svgs ? selected.svgs.symbol || selected.svgs.lockup || selected.svgs.avatar || '' : ''
  return {
    name: asString(scene.name, '品牌标识方案'),
    title: asString(scene.title, '') || asString(scene.name, '品牌标识方案'),
    stage: scene.stage === 'kit' ? 'kit' : 'concepts',
    stageLabel: scene.stage === 'kit' ? STAGE_LABELS.kit : STAGE_LABELS.concepts,
    generatedAt: asString(scene.generatedAt),
    conceptCount: concepts.length,
    artifactCount: Array.isArray(scene.artifacts) ? scene.artifacts.length : 0,
    palette: Array.isArray(scene.palette) ? scene.palette.slice(0, 8) : [],
    thumbSvg: artwork,
  }
}
