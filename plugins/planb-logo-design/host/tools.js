/**
 * Logo 设计插件的宿主工具定义与处理器。
 *
 * 工具只负责把参数校验后交给内置脚本或场景组装模块；模型面向的是工作区路径与交付结果，
 * 不接触插件安装目录。所有写操作限制在当前会话工作区内。
 */
import fs from 'node:fs'
import path from 'node:path'
import {
  InputError, assertScriptOk, defaultProjectDir, deliverableOf, errorMessage, formatBytes,
  isInside, isSafeBaseName, pythonVersion, readPngSize, relativePath, requireWritable,
  resolveDefaultWorkspace, resolveInputPath, resolveOutputDir, resolveOutputPath, resolvePython,
  runPython, safeName, toPosix, workspaceRoot,
} from './runner.js'
import { findEntry, listOptions, loadCatalog, readEntry, readSvgFile } from './library.js'
import { readGuide } from './guide.js'
import {
  buildReport, buildScene, normalizeArtifacts, normalizeBrief, normalizeConcepts, normalizePalette,
  normalizeTests, normalizeTypography, STAGE_LABELS, summarizeScene,
} from './scene.js'
import { LIBRARY_SVG_DIR } from './runner.js'

export const PLUGIN_ID = 'planb-logo-design'
export const PLUGIN_VERSION = '0.1.0'

export const TOOL_NAMES = {
  guide: 'logo_guide',
  library: 'logo_library',
  status: 'logo_status',
  audit: 'logo_audit',
  render: 'logo_render',
  previewSheet: 'logo_preview_sheet',
  conceptSheet: 'logo_concept_sheet',
  presentationBoard: 'logo_presentation_board',
  exportVariants: 'logo_export_variants',
  visualReview: 'logo_visual_review',
  projectSave: 'logo_project_save',
}

const MAX_SCENE_BYTES = 1800 * 1024
const MAX_CONCEPT_SVG_BYTES = 400 * 1024
const MAX_ARTIFACT_PREVIEW_BYTES = 120 * 1024
const HEX_COLOR = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/
const ALLOWED_BACKENDS = ['cairosvg', 'rsvg-convert', 'inkscape', 'chrome', 'qlmanage']
const ALLOWED_ONLY = ['black', 'white', 'mono', 'square', 'favicon', 'app-icon']
const VARIANT_RENAMES = [
  ['-black', '-单色黑'],
  ['-white', '-反白'],
  ['-mono-', '-单色-'],
  ['-square', '-方形头像'],
  ['-favicon', '-站点图标'],
  ['-app-icon', '-应用图标'],
]
const CONCEPT_ART_KEYS = ['symbol', 'lockup', 'stacked', 'avatar']
const BOARD_PATH_KEYS = [
  'symbol', 'lockup', 'stacked', 'avatar',
  'symbol_on_tile', 'symbol_on_dark', 'lockup_on_tile', 'lockup_on_dark', 'stacked_on_tile', 'stacked_on_dark',
]

function argString(args, key, fallback = '') {
  const value = args && args[key]
  return typeof value === 'string' ? value.trim() : fallback
}

function argStringList(args, key) {
  const value = args && args[key]
  if (Array.isArray(value)) return value.map((item) => typeof item === 'string' ? item.trim() : '').filter(Boolean)
  if (typeof value === 'string' && value.trim()) return [value.trim()]
  return []
}

function argNumber(args, key, fallback = null) {
  const value = args && args[key]
  if (value === undefined || value === null || value === '') return fallback
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) throw new InputError('参数 ' + key + ' 必须是数字。')
  return parsed
}

function clampInt(value, min, max, fallback) {
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) return fallback
  return Math.max(min, Math.min(max, Math.trunc(parsed)))
}

function assertHexColor(value, label) {
  const text = String(value || '').trim()
  if (!text) return ''
  if (!HEX_COLOR.test(text)) throw new InputError(label + '必须是 #RGB 或 #RRGGBB 色值。')
  return text
}

function outputSubdir(config) {
  return safeName(config && config.outputSubdir, 'logo-design', 48)
}

function projectDirFor(workspace, firstAbs, config) {
  return defaultProjectDir(workspace, firstAbs, outputSubdir(config))
}

function fileListArg(args, key = 'files') {
  return argStringList(args, key)
}

function resolveSvgInputs(workspace, values, label, maxCount = 12) {
  if (!values.length) throw new InputError('至少需要一个 SVG 文件路径。')
  if (values.length > maxCount) throw new InputError(label + '一次最多 ' + maxCount + ' 个文件。')
  return values.map((value) => resolveInputPath(workspace, value, { extensions: ['svg'], label }))
}

function requireWorkspaceFor(runCtx, writable = false) {
  if (writable) requireWritable(runCtx)
  return workspaceRoot(runCtx)
}

function makeResult(started, output, extra = {}) {
  return { ok: true, output, durationMs: Math.max(0, Date.now() - started), ...extra }
}

function collectWrotePaths(lines, cwd) {
  const found = []
  for (const line of lines) {
    const match = String(line).trim().match(/^wrote\s+(.+?)(?:\s+\d+×\d+\s+via\s+[\w-]+)?(?:\s+\(.+)?$/)
    if (!match) continue
    const raw = match[1].trim()
    if (!raw) continue
    const abs = path.isAbsolute(raw) ? raw : path.resolve(cwd, raw)
    if (!found.includes(abs)) found.push(abs)
  }
  return found
}

function listExisting(filePaths) {
  return filePaths.filter((file) => {
    try {
      return fs.statSync(file).isFile()
    } catch {
      return false
    }
  })
}

function deliverableFor(workspace, abs, description) {
  return deliverableOf(abs, description)
}

// ---------- 工具定义

export const TOOL_DEFINITIONS = {
  [TOOL_NAMES.guide]: {
    description: '读取 Logo 设计技能正文、参考章节与模板。开始任何设计、评审、改版、品牌系统或标识资产任务前先调用本工具（topic 缺省 overview 返回插件说明 + 完整技能正文）；之后按需加载 principles、discovery-brief、mark-types、svg-construction、testing-checklist、critique、redesign、color、typography 等章节。',
    parameters: {
      type: 'object',
      properties: {
        topic: {
          type: 'string',
          description: '主题：overview（默认，插件说明 + 技能正文）、plugin、principles、discovery-brief、mark-types、visual-techniques、color、typography、process、svg-construction、testing-checklist、presentation-delivery、identity-system、redesign、critique、library-guide、brand-guidelines-template、presentation-spec-example。',
        },
      },
    },
  },
  [TOOL_NAMES.library]: {
    description: '检索或读取内置的 1,432 个真实 Logo 参考库。action=search 按类型、技法、几何、行业、色彩、气质、主题等组合筛选；action=summary 查看品类惯例统计；action=read 读取某个参考 SVG 的源码与分类；action=list-values 查看所有可用筛选值。参考库用于研究构造和品类差异，禁止复制、描摹或改写现有标识。',
    parameters: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['search', 'summary', 'read', 'list-values'], description: '缺省 search。' },
        file: { type: 'string', description: 'action=read 时的参考文件名，例如 stripe.svg。' },
        includeSvg: { type: 'boolean', description: 'read 时是否返回 SVG 源码，默认 true。' },
        query: { type: 'string', description: '自由文本，匹配文件名、主题、备注与气质。' },
        type: { type: 'string', description: '标识类型：wordmark / lettermark / letterform / pictorial / abstract / mascot / emblem / combination。' },
        symbolType: { type: 'string', description: '组合标识中的符号类型。' },
        technique: { type: 'string', description: '技法，例如 negative-space、geometric-construction；逗号分隔表示同时满足。' },
        geometry: { type: 'string', description: '几何，例如 circle、hexagon、triangle；逗号分隔表示同时满足。' },
        industry: { type: 'string', description: '行业，例如 developer-tools、payments-fintech。' },
        color: { type: 'string', description: '出现的颜色家族：red|orange|yellow|green|cyan|blue|purple|pink|black|white|gray。' },
        primaryColor: { type: 'string', description: '主色家族或 multi / mono。' },
        maxColors: { type: 'number', description: '最多颜色数。' },
        minColors: { type: 'number', description: '最少颜色数。' },
        aspect: { type: 'string', description: '横向比例：square|wide|horizontal|extra-wide|tall。' },
        variant: { type: 'string', description: 'main 或 icon（独立符号）。' },
        typeStyle: { type: 'string', description: '字体风格：geometric-sans|grotesque-sans|humanist-sans|rounded-sans|serif|slab|script|display-custom|monospace。' },
        case: { type: 'string', description: '大小写：lowercase|uppercase|titlecase|mixed。' },
        mood: { type: 'string', description: '单个气质形容词，例如 friendly、technical、playful。' },
        subject: { type: 'string', description: '题材关键词，例如 bird、shield、cloud、letter a。' },
        exemplary: { type: 'boolean', description: '只看优秀教学样例。' },
        noGradient: { type: 'boolean', description: '排除渐变标识。' },
        limit: { type: 'number', description: 'search 返回条数，1–20，默认 8。' },
      },
    },
  },
  [TOOL_NAMES.status]: {
    description: '检查 Logo 设计插件运行环境：Python 解释器、PNG 渲染后端、参考库完整性、视觉评审模型是否可用、当前工作区与默认输出目录。开始任务或渲染/视觉复核失败时调用。',
    parameters: { type: 'object', properties: {} },
  },
  [TOOL_NAMES.audit]: {
    description: '对工作区内的 Logo SVG 做规则化审查：活文字、位图、滤镜、颜色数、渐变、路径复杂度、微小细节、近角度偏差、画布留白/居中、白块假镂空与对比度，返回每个文件的评分和逐项修改建议。概念检查点前与定稿前必须调用；审查结果是建议，不替代人工判断。',
    parameters: {
      type: 'object',
      properties: {
        files: { type: 'array', items: { type: 'string' }, description: '工作区相对路径的 SVG 文件列表（1–12 个）。' },
        background: { type: 'string', description: '可选背景色（#RGB/#RRGGBB），额外检查颜色在该背景上的对比度。' },
      },
      required: ['files'],
    },
  },
  [TOOL_NAMES.render]: {
    description: '把工作区内的 SVG 或 HTML 渲染为 PNG（可控制尺寸、留白、背景、渲染后端与 ico），用于查看概念、输出预览图或制作站点图标。渲染后可用 logo_visual_review 做视觉复核；批量时写入 outDir，单文件可用 out 指定输出文件。',
    parameters: {
      type: 'object',
      properties: {
        files: { type: 'array', items: { type: 'string' }, description: '工作区相对路径的 SVG/HTML 文件（1–12 个）。' },
        out: { type: 'string', description: '单文件输出 PNG 路径；与 outDir 二选一。' },
        outDir: { type: 'string', description: '输出目录；缺省为项目目录下的「渲染」。' },
        size: { type: 'number', description: '正方形边长（px）；SVG 缺省 512。' },
        width: { type: 'number', description: '输出宽度（px）。' },
        height: { type: 'number', description: '输出高度（px）。' },
        padding: { type: 'number', description: '留白比例 0–0.4。' },
        background: { type: 'string', description: '背景色，如 #ffffff；缺省透明。' },
        backend: { type: 'string', enum: ALLOWED_BACKENDS, description: '强制使用的渲染后端。' },
        ico: { type: 'string', description: '同时生成 favicon.ico 的输出路径。' },
        icoSizes: { type: 'array', items: { type: 'number' }, description: 'ico 包含的尺寸，例如 16、32、48。' },
      },
      required: ['files'],
    },
  },
  [TOOL_NAMES.previewSheet]: {
    description: '生成 HTML 测试页：尺寸阶梯、16/32px 像素测试、深浅底/品牌色/纹理背景、单色/反白、眯眼/镜像/旋转、浏览器/应用图标/头像/页眉/名片等场景、并排对比与同类参考货架测试。先在概念阶段验证小尺寸与单色表现，再进入概念提案。',
    parameters: {
      type: 'object',
      properties: {
        files: { type: 'array', items: { type: 'string' }, description: '要测试的工作区 SVG 文件（1–8 个）。' },
        out: { type: 'string', description: '输出 HTML 路径；缺省为项目目录下的「测试页.html」。' },
        name: { type: 'string', description: '品牌名称，用于场景文案。' },
        names: { type: 'array', items: { type: 'string' }, description: '各文件的标签。' },
        brandColor: { type: 'string', description: '品牌色，如 #0F7C80。' },
        refs: { type: 'array', items: { type: 'string' }, description: '货架对比参考：工作区 SVG 路径，或参考库中的文件名（如 stripe.svg）。' },
        refsIndustry: { type: 'string', description: '按行业自动从参考库取货架对比样例。' },
        refsCount: { type: 'number', description: '行业参考数量，默认 11。' },
        compareOnly: { type: 'boolean', description: '只输出并排对比部分。' },
      },
      required: ['files'],
    },
  },
  [TOOL_NAMES.conceptSheet]: {
    description: '把 2–3 个概念 SVG 合成一页概念提案（大图、真实 64/32/16px 尺寸、名称、一句创意与推荐标记），输出 PNG 和 SVG。用于概念检查点：把生成的「概念提案.png」展示给用户并等待选择方向，确认前不要制作完整套件。',
    parameters: {
      type: 'object',
      properties: {
        files: { type: 'array', items: { type: 'string' }, description: '每个概念一个工作区 SVG（1–6 个，通常 3 个）。' },
        lockups: { type: 'array', items: { type: 'string' }, description: '可选：与概念一一对应的组合图 SVG。' },
        names: { type: 'array', items: { type: 'string' }, description: '各概念名称。' },
        notes: { type: 'array', items: { type: 'string' }, description: '各概念一句话创意。' },
        title: { type: 'string', description: '总览标题，例如「星野咖啡 — 标识概念提案」。' },
        subtitle: { type: 'string', description: '副标题。' },
        recommend: { type: 'number', description: '推荐概念的序号（从 1 开始）。' },
        greyscale: { type: 'boolean', description: '第一轮提案默认灰度显示。' },
        width: { type: 'number', description: '总览图宽度（px），默认 1800。' },
        out: { type: 'string', description: '输出 PNG 路径；缺省为项目目录下的「概念提案.png」，脚本会在同目录写同名 SVG。' },
      },
      required: ['files'],
    },
  },
  [TOOL_NAMES.presentationBoard]: {
    description: '按 JSON 规格生成客户提案 HTML：简报、每个概念的理念与理由、大图/小图/反白、6 个行业相关场景 mockup、并排对比与推荐；可同时导出每页 PNG。先用 listMockups=true 查看可用 mockup 与行业别名。',
    parameters: {
      type: 'object',
      properties: {
        listMockups: { type: 'boolean', description: '只列出可用 mockup、行业预设与别名。' },
        spec: { type: 'object', description: '提案规格对象；图片路径按工作区相对路径填写。字段参考 logo_guide(topic="presentation-spec-example")。' },
        specPath: { type: 'string', description: '已有规格 JSON 的工作区相对路径（其中的相对图片路径按该 JSON 所在目录解析），与 spec 二选一。' },
        out: { type: 'string', description: '输出 HTML 路径。' },
        pngDir: { type: 'string', description: '每页 PNG 输出目录；缺省为项目目录下的「幻灯片」。' },
        exportSlides: { type: 'boolean', description: '是否导出每页 PNG，默认 true；缺少 Chrome/Chromium 时仍会写出 HTML。' },
      },
    },
  },
  [TOOL_NAMES.exportVariants]: {
    description: '从一个主 SVG 导出标准交付变体：单色黑、反白、品牌单色、方形头像、站点图标、应用图标，可附指定尺寸 PNG 与完整 Web 图标集（favicon.ico、PWA 图标、site.webmanifest、head 代码片段）。变体文件自动使用中文命名，Web 标准文件名保持通用名称。',
    parameters: {
      type: 'object',
      properties: {
        master: { type: 'string', description: '主 SVG 的工作区相对路径。' },
        outDir: { type: 'string', description: '输出目录；缺省为项目目录下的「品牌变体」。' },
        name: { type: 'string', description: '输出文件主名（建议中文，如「星野标识」）；缺省沿用主文件名。' },
        title: { type: 'string', description: '无障碍标题；缺省同 name。' },
        mono: { type: 'array', items: { type: 'string' }, description: '品牌单色色值列表，例如 ["#0F7C80"]。' },
        iconBg: { type: 'string', description: '应用图标瓦片背景色。' },
        iconFg: { type: 'string', description: '应用图标前景色，或 keep 保留原色。' },
        iconScale: { type: 'number', description: '图标中标识占比，约 0.55–0.7。' },
        opticalOffset: { type: 'number', description: '方形输出中的垂直光学微调（比例，负值向上）。' },
        faviconSource: { type: 'string', description: '简化的小尺寸 SVG 路径，用于 favicon 与 Web 图标。' },
        keepWhite: { type: 'boolean', description: '单色转换时保留纯白，不转为单色（仅在有意保留白色时使用）。' },
        only: { type: 'array', items: { type: 'string', enum: ALLOWED_ONLY }, description: '只导出指定变体子集。' },
        png: { type: 'array', items: { type: 'number' }, description: '为每个 SVG 变体额外导出的 PNG 尺寸列表。' },
        webIcons: { type: 'boolean', description: '生成完整 Web 图标集、manifest 与 head 片段。' },
      },
      required: ['master'],
    },
  },
  [TOOL_NAMES.visualReview]: {
    description: '调用宿主配置的视觉模型审阅 Logo 渲染图，按小尺寸可读性、字母辨识、视觉平衡、交叉处瑕疵、负空间、品类同质化与记忆点给出具体修改建议。SVG 会先渲染为 512px PNG；PNG/JPEG/WebP 直接送入。用于弥补主模型看不到图片时的自检；若未配置视觉模型会明确报错，不得据此声称做过视觉复核。',
    parameters: {
      type: 'object',
      properties: {
        files: { type: 'array', items: { type: 'string' }, description: '要审阅的工作区 SVG/PNG/JPEG/WebP 文件（1–4 个）。' },
        focus: { type: 'string', description: '可选额外关注点，例如「字母 K 是否会被读成 h」。' },
        modelKey: { type: 'string', description: '可选：指定宿主视觉模型键；缺省自动选第一个支持图片且可用的模型。' },
      },
      required: ['files'],
    },
  },
  [TOOL_NAMES.projectSave]: {
    description: '把当前阶段的概念或完整套件保存为可交互的 .logo 方案，并生成中文《方案说明书.md》与可选《品牌使用规范.md》。概念检查点传 stage="concepts"（必须标记一个 recommended 概念）；用户确认后的完整套件传 stage="kit"（标记 selected 或 recommended）。方案文件可在右侧工作台预览概念、色彩、变体与检查记录。',
    parameters: {
      type: 'object',
      properties: {
        name: { type: 'string', description: '项目名称，同时作为项目目录与方案主名（建议中文，如「星野咖啡」）。' },
        stage: { type: 'string', enum: ['concepts', 'kit'], description: 'concepts 概念检查点；kit 完整品牌套件。缺省 concepts。' },
        brief: {
          type: 'object',
          description: '项目简报。',
          properties: {
            brand: { type: 'string' }, tagline: { type: 'string' }, industry: { type: 'string' },
            audience: { type: 'string' }, summary: { type: 'string' },
            adjectives: { type: 'array', items: { type: 'string' } },
            constraints: { type: 'array', items: { type: 'string' } },
            assumptions: { type: 'array', items: { type: 'string' } },
          },
        },
        recommendation: { type: 'string', description: '推荐理由与下一步建议。' },
        concepts: {
          type: 'array',
          description: '1–8 个概念；每个至少提供一个 SVG 路径（symbol / lockup / stacked / avatar）。',
          items: {
            type: 'object',
            properties: {
              name: { type: 'string' }, markType: { type: 'string' }, idea: { type: 'string' },
              rationale: { type: 'array', items: { type: 'string' } },
              recommended: { type: 'boolean' }, selected: { type: 'boolean' },
              symbol: { type: 'string' }, lockup: { type: 'string' }, stacked: { type: 'string' }, avatar: { type: 'string' },
              audit: { type: 'object', description: '可选：logo_audit 的摘要，例如 { score, findings }。' },
            },
            required: ['name'],
          },
        },
        palette: {
          type: 'array',
          items: { type: 'object', properties: { name: { type: 'string' }, hex: { type: 'string' }, role: { type: 'string' }, usage: { type: 'string' } } },
        },
        typography: {
          type: 'object',
          properties: {
            families: { type: 'array', items: { type: 'object', properties: { name: { type: 'string' }, usage: { type: 'string' }, license: { type: 'string' } } } },
            notes: { type: 'string' }, customLettering: { type: 'string' },
          },
        },
        artifacts: { type: 'array', items: { type: 'string' }, description: '要登记到方案与交付清单的工作区相对文件路径列表。' },
        tests: {
          type: 'object',
          properties: {
            conceptSheet: { type: 'string' }, previewSheet: { type: 'string' }, board: { type: 'string' },
            slides: { type: 'array', items: { type: 'string' } },
            audits: { type: 'array', items: { type: 'object' } },
            visualReviews: { type: 'array', items: { type: 'object' } },
            notes: { type: 'array', items: { type: 'string' } },
          },
        },
        guidelines: { type: 'string', description: '品牌使用规范 Markdown 正文；提供后写入《品牌使用规范.md》。' },
        assumptions: { type: 'array', items: { type: 'string' } },
        limitations: { type: 'array', items: { type: 'string' } },
        openQuestions: { type: 'array', items: { type: 'string' } },
        output: { type: 'string', description: '可选：.logo 输出路径；缺省为 <输出子目录>/<name>/<name>.logo。' },
      },
      required: ['name', 'concepts'],
    },
  },
}

// ---------- 处理器

async function handleGuide(args) {
  const topic = argString(args, 'topic', 'overview') || 'overview'
  return readGuide(topic)
}

function buildLibraryScriptArgs(args, action) {
  const list = []
  const add = (flag, value) => {
    if (value === undefined || value === null || value === '') return
    list.push(flag, String(value))
  }
  add('--query', argString(args, 'query'))
  add('--type', argString(args, 'type'))
  add('--symbol-type', argString(args, 'symbolType'))
  add('--technique', argString(args, 'technique'))
  add('--geometry', argString(args, 'geometry'))
  add('--industry', argString(args, 'industry'))
  add('--color', argString(args, 'color'))
  add('--primary-color', argString(args, 'primaryColor'))
  if (argNumber(args, 'maxColors') !== null) add('--max-colors', Math.trunc(argNumber(args, 'maxColors')))
  if (argNumber(args, 'minColors') !== null) add('--min-colors', Math.trunc(argNumber(args, 'minColors')))
  add('--aspect', argString(args, 'aspect'))
  add('--variant', argString(args, 'variant'))
  add('--type-style', argString(args, 'typeStyle'))
  add('--case', argString(args, 'case'))
  add('--mood', argString(args, 'mood'))
  add('--subject', argString(args, 'subject'))
  if (args.exemplary === true) list.push('--exemplary')
  if (args.noGradient === true) list.push('--no-gradient')
  if (action === 'search') {
    list.push('--limit', String(clampInt(args.limit, 1, 20, 8)))
    list.push('--format', 'json')
  }
  return list
}

const LIBRARY_ROW_FIELDS = [
  'file', 'brand', 'variant', 'mark_type', 'symbol_type', 'subject', 'geometry', 'techniques', 'mood',
  'industry', 'primary_family', 'color_families', 'n_colors', 'aspect_class', 'type_style', 'case', 'exemplary', 'note',
]

function compactLibraryRow(row) {
  const out = {}
  for (const key of LIBRARY_ROW_FIELDS) if (row[key] !== undefined) out[key] = row[key]
  return out
}

async function handleLibrary(args, runCtx, config, logger) {
  let action = argString(args, 'action', 'search') || 'search'
  if (!['search', 'summary', 'read', 'list-values'].includes(action)) throw new InputError('未知的 action：' + action + '。可用 search / summary / read / list-values。')
  if (action === 'read') {
    const file = argString(args, 'file')
    if (!file) throw new InputError('action=read 需要提供 file（参考库文件名，例如 stripe.svg）。')
    const includeSvg = args.includeSvg !== false
    const entry = readEntry(file, includeSvg)
    const lines = []
    lines.push('参考条目：' + entry.meta.file + ' — ' + (entry.meta.brand || '未命名'))
    lines.push('分类：' + [entry.meta.mark_type, entry.meta.symbol_type, entry.meta.industry].filter(Boolean).join(' / '))
    if (entry.meta.subject) lines.push('题材：' + entry.meta.subject)
    if (entry.meta.techniques && entry.meta.techniques.length) lines.push('技法：' + entry.meta.techniques.join('、'))
    if (entry.meta.geometry && entry.meta.geometry.length) lines.push('几何：' + entry.meta.geometry.join('、'))
    if (entry.meta.note) lines.push('备注：' + entry.meta.note)
    lines.push('')
    lines.push('参考库条目是第三方商标，仅用于研究构造、比例与负空间；禁止复制、描摹或改写为自家标识。')
    if (includeSvg) {
      lines.push('')
      lines.push('SVG 源码：')
      lines.push(entry.svg)
      if (entry.truncated) lines.push('（SVG 较大，以上为前 ' + Math.round(entry.svg.length / 1024) + ' KB；需要看全貌可在插件参考库页面打开原图。）')
    } else {
      lines.push('（未返回 SVG 源码；如需研究构造，将 includeSvg 设为 true 重新调用。）')
    }
    return lines.join('\n')
  }
  const workspace = runCtx && runCtx.workspacePath ? path.resolve(runCtx.workspacePath) : process.cwd()
  const scriptArgs = buildLibraryScriptArgs(args || {}, action)
  if (action === 'list-values') {
    const result = await runPython(config, logger, 'search_library.py', ['--list-values'], { workspace, timeoutMs: 20000 })
    assertScriptOk('search_library.py', result)
    return result.stdout.trim() || '（参考库没有可列出的筛选值）'
  }
  if (action === 'summary') {
    const result = await runPython(config, logger, 'search_library.py', [...scriptArgs, '--summary'], { workspace, timeoutMs: 30000 })
    assertScriptOk('search_library.py', result)
    return result.stdout.trim() + '\n\n参考库只用于研究品类惯例与构造，禁止复制、描摹或改写现有标识。'
  }
  const result = await runPython(config, logger, 'search_library.py', scriptArgs, { workspace, timeoutMs: 30000 })
  assertScriptOk('search_library.py', result)
  const rawLines = result.stdout.split(/\r?\n/)
  const corrections = rawLines.filter((line) => line.trim().startsWith('(--')).map((line) => line.trim())
  const start = rawLines.findIndex((line) => line.trim().startsWith('['))
  if (start < 0) throw new Error('参考库检索没有返回结果列表；请检查筛选条件或重试。')
  let parsed
  try {
    parsed = JSON.parse(rawLines.slice(start).join('\n'))
  } catch {
    throw new Error('参考库检索结果解析失败；请缩小筛选范围后重试。')
  }
  const rows = Array.isArray(parsed) ? parsed.map(compactLibraryRow) : []
  const lines = []
  if (corrections.length) lines.push('筛选值已自动贴近：' + corrections.join('；'))
  lines.push('参考结果（' + rows.length + ' 条，仅供研究构造；禁止复制、描摹或改写）：')
  lines.push(JSON.stringify(rows, null, 2))
  lines.push('')
  lines.push('下一步：用 logo_library(action="read", file="<file>") 读取 SVG 源码，研究 3–5 个样例后再开始构建。')
  return lines.join('\n')
}

function llmOf(ctx) {
  try {
    if (ctx && ctx.llm && typeof ctx.llm.complete === 'function') return ctx.llm
    if (ctx && typeof ctx.get === 'function') {
      const service = ctx.get('llm')
      if (service && typeof service.complete === 'function') return service
    }
  } catch {
    // 探测失败视为宿主未提供模型服务。
  }
  return null
}

function visionModelsOf(llm) {
  if (!llm || typeof llm.models !== 'function') return []
  try {
    const list = llm.models()
    return Array.isArray(list) ? list.filter((item) => item && item.vision && item.allowImages && item.available !== false) : []
  } catch {
    return []
  }
}

function formatVisionModels(models) {
  if (!models.length) return '不可用（宿主未配置支持图片的模型；可继续用 logo_audit，但须如实说明未做视觉复核）'
  return '可用（' + models.map((item) => (item.name || item.key || '视觉模型') + (item.providerLabel ? ' / ' + item.providerLabel : '')).join('、') + '）'
}

export async function collectEnvironment(ctx, config, logger, workspaceExplicit) {
  const python = resolvePython(config, logger)
  const version = pythonVersion(python)
  const workspace = (() => {
    try {
      return workspaceExplicit ? path.resolve(workspaceExplicit) : resolveDefaultWorkspace(ctx)
    } catch {
      return resolveDefaultWorkspace(ctx)
    }
  })()
  let backends = []
  let backendError = ''
  if (python) {
    try {
      const result = await runPython(config, logger, 'render_png.py', ['--which'], { workspace, timeoutMs: 30000 })
      if (result.code === 0) {
        const line = result.stdout.split(/\r?\n/).find((item) => item.toLowerCase().includes('available backends')) || result.stdout.trim().split(/\r?\n/)[0]
        backends = line
          ? line.replace(/^available backends:\s*/i, '').split(',').map((item) => item.trim()).filter(Boolean)
          : []
      } else {
        backendError = '探测失败：' + (result.stderr || result.stdout || '未知错误').trim().split(/\r?\n/).slice(-1)[0]
      }
    } catch (error) {
      backendError = '探测失败：' + errorMessage(error)
    }
  } else {
    backendError = '未探测（缺少 Python）'
  }
  const catalog = loadCatalog()
  const llm = llmOf(ctx)
  const vision = visionModelsOf(llm)
  return {
    plugin: { id: PLUGIN_ID, version: PLUGIN_VERSION },
    python: { available: Boolean(python), path: python || '', version },
    backends,
    backendError,
    libraryCount: catalog.length,
    vision: {
      available: vision.length > 0,
      models: vision.map((item) => ({ key: String(item.key || item.id || ''), name: String(item.name || ''), providerLabel: String(item.providerLabel || ''), available: item.available !== false })),
    },
    workspace,
    outputSubdir: outputSubdir(config),
    defaultProjectDir: path.join(workspace, outputSubdir(config), '品牌标识'),
  }
}

async function handleStatus(args, runCtx, config, logger, ctx) {
  const env = await collectEnvironment(ctx, config, logger, runCtx && runCtx.workspacePath ? runCtx.workspacePath : '')
  const python = env.python.available ? env.python.path : ''
  const version = env.python.version
  const workspace = env.workspace
  const backends = env.backends.length ? env.backends.join('、') : (env.backendError || '未探测')
  const vision = { models: env.vision.models }
  const lines = [
    'Logo 设计运行环境',
    '- 插件版本：' + PLUGIN_VERSION,
    '- Python：' + (python ? python + (version ? '（Python ' + version + '）' : '') : '未找到可用的 Python 3.8+（请在插件设置中填写 Python 路径）'),
    '- PNG 渲染后端：' + backends,
    '- 参考库：' + env.libraryCount + ' 个 SVG（catalog 已加载）',
    '- 视觉评审：' + (env.vision.available ? formatVisionModels(vision.models.map((item) => ({ ...item, vision: true, allowImages: true }))) : formatVisionModels([])),
    '- 当前工作区：' + workspace,
    '- 默认项目目录：' + env.defaultProjectDir,
    '- 概念阶段提醒：生成概念提案后先展示给用户并等待选择，再制作完整套件。',
  ]
  if (!python) lines.push('- 提示：缺少 Python 时无法运行审查、渲染、导出与参考库检索脚本；SVG 仍可直接写入工作区。')
  return lines.join('\n')
}

async function handleAudit(args, runCtx, config, logger) {
  const workspace = requireWorkspaceFor(runCtx)
  const values = fileListArg(args)
  if (!values.length) throw new InputError('请提供至少一个 SVG 文件路径。')
  if (values.length > 12) throw new InputError('一次最多审查 12 个 SVG 文件。')
  const files = resolveSvgInputs(workspace, values, '待审查 SVG', 12)
  const background = argString(args, 'background')
  const scriptArgs = [...files, '--json']
  if (background) scriptArgs.push('--bg', assertHexColor(background, 'background '))
  const result = await runPython(config, logger, 'svg_audit.py', scriptArgs, { workspace, timeoutMs: 60000 })
  assertScriptOk('svg_audit.py', result)
  let report
  try {
    const text = result.stdout
    report = JSON.parse(text.slice(text.indexOf('['), text.lastIndexOf(']') + 1))
  } catch {
    throw new Error('SVG 审查结果解析失败；请确认文件是有效的 SVG 后重试。')
  }
  const list = Array.isArray(report) ? report : [report]
  const lines = []
  const levelCounts = { FAIL: 0, WARN: 0, INFO: 0 }
  for (const item of list) {
    const relative = relativePath(workspace, path.resolve(workspace, item.file))
    const findings = Array.isArray(item.findings) ? item.findings : []
    for (const finding of findings) {
      const level = String(finding.level || 'INFO').toUpperCase()
      if (levelCounts[level] !== undefined) levelCounts[level] += 1
    }
    lines.push('■ ' + relative)
    lines.push('  规则化审查得分：' + String(item.score ?? '—') + '/100；viewBox ' + (Array.isArray(item.viewBox) ? item.viewBox.join(' ') : '—') + '；颜色 ' + (Array.isArray(item.colors) ? item.colors.join('、') || '无' : '—') + '；锚点 ' + String(item.anchors ?? '—') + '；内容留白占比 ' + String(item.bbox_fill_ratio ?? '—'))
    if (findings.length) {
      for (const finding of findings) {
        lines.push('  - [' + String(finding.level || 'INFO') + '] ' + String(finding.code || '') + '：' + String(finding.message || ''))
      }
    } else {
      lines.push('  未发现规则化问题。')
    }
    lines.push('')
  }
  lines.push('汇总：必需修复（FAIL）' + levelCounts.FAIL + ' 项，需复核（WARN）' + levelCounts.WARN + ' 项，提示（INFO）' + levelCounts.INFO + ' 项。')
  lines.push('审查是规则化建议，不替代商标检索与人工设计判断；有意的光学修正可在说明中解释。修复后请重新审查并重新渲染。')
  return lines.join('\n')
}

function parsePositiveInt(value, label, min, max) {
  const number = Number(value)
  if (!Number.isFinite(number) || Math.trunc(number) !== number || number < min || number > max) {
    throw new InputError(label + '必须是 ' + min + '–' + max + ' 之间的整数。')
  }
  return number
}

async function handleRender(args, runCtx, config, logger) {
  const workspace = requireWorkspaceFor(runCtx, true)
  const values = fileListArg(args)
  if (!values.length) throw new InputError('请提供至少一个 SVG 或 HTML 文件路径。')
  if (values.length > 12) throw new InputError('一次最多渲染 12 个文件。')
  const files = values.map((value) => resolveInputPath(workspace, value, { extensions: ['svg', 'html', 'htm'], label: '待渲染文件' }))
  const outRaw = argString(args, 'out')
  if (outRaw && files.length > 1) throw new InputError('out 只能用于单文件渲染；多个文件请使用 outDir。')
  const outDirRaw = argString(args, 'outDir')
  let outAbs = ''
  let outDirAbs = ''
  if (outRaw) {
    outAbs = resolveOutputPath(workspace, outRaw, { extensions: ['png'] })
    outDirAbs = path.dirname(outAbs)
  } else {
    outDirAbs = resolveOutputDir(workspace, outDirRaw || path.join(projectDirFor(workspace, files[0], config), '渲染'))
  }
  const scriptArgs = []
  if (outAbs) scriptArgs.push('-o', outAbs)
  else scriptArgs.push('--out-dir', outDirAbs)
  const isHtml = files.every((file) => /\.html?$/i.test(file))
  const size = args.size !== undefined ? parsePositiveInt(args.size, 'size ', 8, 8192) : null
  const width = args.width !== undefined ? parsePositiveInt(args.width, 'width ', 8, 16384) : null
  const height = args.height !== undefined ? parsePositiveInt(args.height, 'height ', 8, 16384) : null
  if (isHtml) {
    scriptArgs.push('--width', String(width || size || 1440), '--height', String(height || (width || size ? (width || size) : 2000)))
  } else if (size) {
    scriptArgs.push('--size', String(size))
    if (width) scriptArgs.push('--width', String(width))
    if (height) scriptArgs.push('--height', String(height))
  } else if (width || height) {
    if (!width || !height) throw new InputError('指定 width/height 时需同时提供两者；或只用 size。')
    scriptArgs.push('--width', String(width), '--height', String(height))
  } else {
    scriptArgs.push('--size', '512')
  }
  if (args.padding !== undefined) {
    const padding = argNumber(args, 'padding')
    if (padding === null || padding < 0 || padding > 0.4) throw new InputError('padding 必须在 0–0.4 之间。')
    scriptArgs.push('--padding', String(padding))
  }
  const background = argString(args, 'background')
  if (background) {
    if (!HEX_COLOR.test(background) && !/^[a-zA-Z]{3,20}$/.test(background)) throw new InputError('background 需为 #RGB/#RRGGBB 色值或颜色名。')
    scriptArgs.push('--bg', background)
  }
  const backend = argString(args, 'backend')
  if (backend) {
    if (!ALLOWED_BACKENDS.includes(backend)) throw new InputError('backend 仅支持：' + ALLOWED_BACKENDS.join(' / '))
    scriptArgs.push('--backend', backend)
  }
  let icoAbs = ''
  if (argString(args, 'ico')) {
    if (files.length > 1) throw new InputError('ico 只能配合单个输入文件使用。')
    icoAbs = resolveOutputPath(workspace, argString(args, 'ico'), { extensions: ['ico'] })
    scriptArgs.push('--ico', icoAbs)
    const sizes = Array.isArray(args.icoSizes) ? args.icoSizes.map((item) => parsePositiveInt(item, 'icoSizes 项 ', 8, 256)) : []
    if (sizes.length) scriptArgs.push('--ico-sizes', ...sizes.map(String))
  }
  scriptArgs.push(...files)
  const started = Date.now()
  const result = await runPython(config, logger, 'render_png.py', scriptArgs, { workspace, timeoutMs: 120000 })
  assertScriptOk('render_png.py', result)
  const lines = result.stdout.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
  let outputs = collectWrotePaths(lines, workspace)
  if (outAbs && fs.existsSync(outAbs)) outputs = [outAbs, ...outputs]
  if (icoAbs && fs.existsSync(icoAbs)) outputs.push(icoAbs)
  outputs = Array.from(new Set(outputs)).filter((file) => {
    try { return fs.statSync(file).isFile() } catch { return false }
  })
  if (!outputs.length) {
    // 兼容脚本只输出到 outDir 且提示文案不同的情况：按预期文件名补齐。
    if (outAbs && fs.existsSync(outAbs)) outputs.push(outAbs)
    else if (outDirAbs) {
      for (const file of files) {
        const expected = path.join(outDirAbs, path.basename(file).replace(/\.[^.]+$/, '.png'))
        if (fs.existsSync(expected)) outputs.push(expected)
      }
    }
  }
  if (!outputs.length) throw new Error('渲染脚本没有生成 PNG 文件；请检查文件是否有效或改用其他 backend。')
  const linesOut = ['渲染完成：']
  for (const file of outputs) {
    const rel = relativePath(workspace, file)
    const sizeInfo = readPngSize(file)
    linesOut.push('- ' + rel + (sizeInfo ? '（' + sizeInfo.width + '×' + sizeInfo.height + '）' : '') + ' · ' + formatBytes(fs.statSync(file).size))
  }
  const backendLine = lines.find((line) => /via /i.test(line))
  if (backendLine) linesOut.push('渲染方式：' + backendLine.replace(/^wrote\s+\S+\s*/, ''))
  linesOut.push('提示：需要查看渲染效果时调用 logo_visual_review；在最终交付说明中只写真实完成过的检查。')
  return makeResult(started, linesOut.join('\n'))
}

function resolveRefs(workspace, values) {
  return values.map((value) => {
    const raw = String(value || '').trim()
    if (!raw) throw new InputError('refs 中包含空值。')
    if (isSafeBaseName(raw) && raw.toLowerCase().endsWith('.svg') && findEntry(raw)) {
      return path.join(LIBRARY_SVG_DIR, raw)
    }
    return resolveInputPath(workspace, raw, { extensions: ['svg'], label: '货架参考 SVG' })
  })
}

async function handlePreviewSheet(args, runCtx, config, logger) {
  const workspace = requireWorkspaceFor(runCtx, true)
  const values = fileListArg(args)
  const files = resolveSvgInputs(workspace, values, '待测试 SVG', 8)
  const projectDir = projectDirFor(workspace, files[0], config)
  const out = resolveOutputPath(workspace, argString(args, 'out') || path.join(projectDir, '测试页.html'), { extensions: ['html', 'htm'] })
  const scriptArgs = [...files, '-o', out]
  const name = argString(args, 'name')
  if (name) scriptArgs.push('--name', name)
  const names = argStringList(args, 'names')
  if (names.length) scriptArgs.push('--names', ...names)
  const brandColor = argString(args, 'brandColor')
  if (brandColor) scriptArgs.push('--brand-color', assertHexColor(brandColor, 'brandColor '))
  const refs = resolveRefs(workspace, argStringList(args, 'refs'))
  if (refs.length) scriptArgs.push('--refs', ...refs)
  const refsIndustry = argString(args, 'refsIndustry')
  if (refsIndustry) scriptArgs.push('--refs-industry', refsIndustry)
  if (args.refsCount !== undefined) scriptArgs.push('--refs-count', String(parsePositiveInt(args.refsCount, 'refsCount ', 1, 24)))
  if (args.compareOnly === true) scriptArgs.push('--compare-only')
  const result = await runPython(config, logger, 'preview_sheet.py', scriptArgs, { workspace, timeoutMs: 90000 })
  assertScriptOk('preview_sheet.py', result)
  if (!fs.existsSync(out)) throw new Error('测试页没有生成：' + relativePath(workspace, out))
  const lines = ['测试页已生成：' + relativePath(workspace, out)]
  for (const line of result.stdout.split(/\r?\n/).map((item) => item.trim()).filter(Boolean)) {
    if (line.startsWith('wrote ')) {
      const match = line.match(/\((\d+) logo\(s\), (\d+) reference\(s\)\)/)
      if (match) lines.push('· 测试 ' + match[1] + ' 个标识，货架参考 ' + match[2] + ' 个')
    } else {
      lines.push('· ' + line)
    }
  }
  if (refsIndustry && !loadCatalog().some((item) => item.industry === refsIndustry)) {
    lines.push('提示：参考库中没有行业「' + refsIndustry + '」的样例，因此可能没有货架对比区块；可换用参考库已有行业，或用 refs 传入自选参考 SVG。')
  }
  lines.push('测试页是自包含 HTML，可在右侧预览打开；需要检查截图时也可用 logo_render 把 HTML 渲染为 PNG。')
  return makeResult(startedFrom(result), lines.join('\n'))
}

function startedFrom(result) {
  return Date.now() - (Number.isFinite(result.durationMs) ? result.durationMs : 0)
}

async function handleConceptSheet(args, runCtx, config, logger) {
  const workspace = requireWorkspaceFor(runCtx, true)
  const values = fileListArg(args)
  const files = resolveSvgInputs(workspace, values, '概念 SVG', 6)
  const projectDir = projectDirFor(workspace, files[0], config)
  const out = resolveOutputPath(workspace, argString(args, 'out') || path.join(projectDir, '概念提案.png'), { extensions: ['png'] })
  const svgOut = out.replace(/\.png$/i, '.svg')
  const scriptArgs = [...files, '-o', out]
  const lockupValues = argStringList(args, 'lockups')
  const lockups = lockupValues.length ? resolveSvgInputs(workspace, lockupValues, '概念组合 SVG', 6) : []
  if (lockups.length) {
    if (lockups.length > files.length) throw new InputError('lockups 数量不能多于 files（每个概念最多一张组合图）。')
    scriptArgs.push('--lockups', ...lockups)
  }
  const names = argStringList(args, 'names')
  if (names.length) scriptArgs.push('--names', ...names)
  const notes = argStringList(args, 'notes')
  if (notes.length) scriptArgs.push('--notes', ...notes)
  const title = argString(args, 'title')
  if (title) scriptArgs.push('--title', title)
  const subtitle = argString(args, 'subtitle')
  if (subtitle) scriptArgs.push('--subtitle', subtitle)
  if (args.recommend !== undefined) {
    const recommend = parsePositiveInt(args.recommend, 'recommend ', 1, files.length)
    scriptArgs.push('--recommend', String(recommend))
  }
  if (args.greyscale !== false) scriptArgs.push('--greyscale')
  if (args.width !== undefined) scriptArgs.push('--width', String(parsePositiveInt(args.width, 'width ', 600, 4000)))
  const result = await runPython(config, logger, 'concept_sheet.py', scriptArgs, { workspace, timeoutMs: 120000 })
  assertScriptOk('concept_sheet.py', result)
  if (!fs.existsSync(out)) throw new Error('概念提案图没有生成：' + relativePath(workspace, out))
  const outputs = listExisting([out, svgOut])
  const deliverables = outputs.map((file) => deliverableFor(workspace, file, file === out ? '概念提案总览（检查点展示）' : '概念提案矢量版')).filter(Boolean)
  const lines = ['概念提案已生成：']
  for (const file of outputs) {
    const rel = relativePath(workspace, file)
    const sizeInfo = file === out ? readPngSize(file) : null
    lines.push('- ' + rel + (sizeInfo ? '（' + sizeInfo.width + '×' + sizeInfo.height + '）' : '') + ' · ' + formatBytes(fs.statSync(file).size))
  }
  const rendererLine = result.stdout.split(/\r?\n/).map((line) => line.trim()).find((line) => line.includes('via ') || line.includes('wrote ' + path.basename(out)))
  if (rendererLine) lines.push('渲染说明：' + rendererLine.replace(/^wrote\s+\S+\s*/, ''))
  lines.push('下一步：查看总览图，并用 logo_project_save(stage="concepts") 保存方案；把概念提案和方案展示给用户后停下等待方向确认，不要直接制作完整套件。')
  return makeResult(startedFrom(result), lines.join('\n'), { deliverables, deliverable: deliverables[0] })
}

function resolveBoardSpec(specInput, specPathValue, workspace, projectDir) {
  let spec
  let baseDir = workspace
  let source = 'inline'
  if (specPathValue) {
    const specAbs = resolveInputPath(workspace, specPathValue, { extensions: ['json'], label: '提案规格 JSON' })
    try {
      spec = JSON.parse(fs.readFileSync(specAbs, 'utf8'))
    } catch {
      throw new InputError('提案规格 JSON 无法解析：' + specPathValue)
    }
    baseDir = path.dirname(specAbs)
    source = 'file'
  } else if (specInput && typeof specInput === 'object') {
    spec = JSON.parse(JSON.stringify(specInput))
  } else {
    throw new InputError('请提供 spec 对象或 specPath（或使用 listMockups=true 查看可用场景）。')
  }
  if (!spec || typeof spec !== 'object' || Array.isArray(spec)) throw new InputError('提案规格必须是一个 JSON 对象。')
  if (!Array.isArray(spec.concepts) || spec.concepts.length === 0) throw new InputError('提案规格至少需要 1 个概念（concepts）。')
  if (spec.concepts.length > 8) throw new InputError('提案规格最多支持 8 个概念。')
  const resolved = { ...spec }
  resolved.concepts = spec.concepts.map((concept, index) => {
    if (!concept || typeof concept !== 'object') throw new InputError('concepts[' + index + '] 必须是对象。')
    const next = { ...concept }
    let hasArtwork = false
    for (const key of BOARD_PATH_KEYS) {
      const raw = concept[key]
      if (typeof raw !== 'string' || !raw.trim()) continue
      const candidate = path.isAbsolute(raw) ? raw : path.resolve(baseDir, raw)
      let abs = ''
      if (isInside(workspace, candidate) && fs.existsSync(candidate)) {
        abs = resolveInputPath(workspace, candidate, { extensions: ['svg'], label: '概念「' + (concept.name || index + 1) + '」的 ' + key })
      } else if (!path.isAbsolute(raw)) {
        abs = resolveInputPath(workspace, raw, { extensions: ['svg'], label: '概念「' + (concept.name || index + 1) + '」的 ' + key })
      } else {
        throw new InputError('提案引用的图片不在当前工作区内或不存在：' + raw)
      }
      next[key] = abs
      if (['symbol', 'lockup', 'avatar'].includes(key)) hasArtwork = true
    }
    if (!hasArtwork) throw new InputError('概念「' + (concept.name || index + 1) + '」至少需要 symbol、lockup 或 avatar 之一。')
    return next
  })
  return { spec: resolved, baseDir, source }
}

async function handlePresentationBoard(args, runCtx, config, logger) {
  const workspace = requireWorkspaceFor(runCtx, true)
  if (args.listMockups === true) {
    const result = await runPython(config, logger, 'presentation_board.py', ['--list-mockups'], { workspace, timeoutMs: 30000 })
    assertScriptOk('presentation_board.py', result)
    return result.stdout.trim() + '\n\n在 spec 中用 industry 选择预设，或用 mockups 数组显式指定（最多 6 个）。'
  }
  const specPathValue = argString(args, 'specPath')
  let projectDir = ''
  let inlineBrand = ''
  if (!specPathValue && args.spec && typeof args.spec === 'object') {
    inlineBrand = typeof args.spec.brand === 'string' ? args.spec.brand : ''
    projectDir = path.join(workspace, outputSubdir(config), safeName(inlineBrand || '品牌提案', '品牌提案', 48))
    fs.mkdirSync(projectDir, { recursive: true })
  }
  const specAbsHint = specPathValue ? resolveInputPath(workspace, specPathValue, { extensions: ['json'], label: '提案规格 JSON' }) : ''
  if (specAbsHint) projectDir = path.dirname(specAbsHint)
  const resolved = resolveBoardSpec(args.spec, specPathValue, workspace, projectDir)
  const out = resolveOutputPath(workspace, argString(args, 'out') || path.join(projectDir, '品牌提案.html'), { extensions: ['html', 'htm'] })
  const outDir = path.dirname(out)
  fs.mkdirSync(outDir, { recursive: true })
  const specFile = path.join(outDir, '提案配置.json')
  fs.writeFileSync(specFile, JSON.stringify(resolved.spec, null, 2) + '\n', 'utf8')
  const exportSlides = args.exportSlides !== false
  const pngDir = exportSlides
    ? resolveOutputDir(workspace, argString(args, 'pngDir') || path.join(outDir, '幻灯片'))
    : ''
  const scriptArgs = [specFile, '-o', out]
  if (pngDir) scriptArgs.push('--png-dir', pngDir)
  const result = await runPython(config, logger, 'presentation_board.py', scriptArgs, { workspace, timeoutMs: 180000 })
  assertScriptOk('presentation_board.py', result)
  if (!fs.existsSync(out)) throw new Error('客户提案 HTML 没有生成：' + relativePath(workspace, out))
  const lines = result.stdout.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
  const slideFiles = pngDir && fs.existsSync(pngDir)
    ? fs.readdirSync(pngDir).filter((name) => /^slide-\d+\.png$/i.test(name)).sort().map((name) => path.join(pngDir, name))
    : []
  const linesOut = ['客户提案已生成：' + relativePath(workspace, out) + '（' + formatBytes(fs.statSync(out).size) + '）']
  if (slideFiles.length) {
    linesOut.push('- 每页 PNG：' + slideFiles.length + ' 张，位于 ' + relativePath(workspace, pngDir))
    linesOut.push('  首张：' + relativePath(workspace, slideFiles[0]) + '；末张：' + relativePath(workspace, slideFiles[slideFiles.length - 1]))
  } else if (exportSlides) {
    const failure = lines.find((line) => line.toLowerCase().includes('slide png export failed'))
    linesOut.push('- 未导出幻灯片 PNG' + (failure ? '（' + failure + '）' : '') + '；HTML 仍可正常打开，安装 Chrome/Chromium 后可重试。')
  }
  const notes = lines.filter((line) => /^(note|skip|slide PNG export failed)/i.test(line))
  for (const note of notes) linesOut.push('· ' + note)
  linesOut.push('提示：提案 HTML 为自包含文件，可在右侧打开；交付前请实际查看渲染与所有页面。')
  const deliverables = [deliverableFor(workspace, out, '客户提案（概念与行业场景）'), ...slideFiles.map((file) => deliverableFor(workspace, file, '客户提案幻灯片'))].filter(Boolean)
  return makeResult(startedFrom(result), linesOut.join('\n'), { deliverables, deliverable: deliverables[0] })
}

function variantRenameOf(file, name) {
  const dir = path.dirname(file)
  const base = path.basename(file)
  if (!name || !base.startsWith(name + '-')) return file
  for (const [from, to] of VARIANT_RENAMES) {
    if (base.startsWith(name + from)) {
      return path.join(dir, name + to + base.slice(name.length + from.length))
    }
  }
  return file
}

async function handleExportVariants(args, runCtx, config, logger) {
  const workspace = requireWorkspaceFor(runCtx, true)
  const master = resolveInputPath(workspace, argString(args, 'master'), { extensions: ['svg'], label: '主 SVG' })
  const projectDir = projectDirFor(workspace, master, config)
  const outDir = resolveOutputDir(workspace, argString(args, 'outDir') || path.join(projectDir, '品牌变体'))
  const defaultName = path.basename(master, path.extname(master))
  const rawName = argString(args, 'name') || defaultName
  if (!isSafeBaseName(rawName) || rawName.length > 48) throw new InputError('name 必须是单级文件名（不含 / 或 ..），长度不超过 48 个字符。')
  const name = rawName
  const title = argString(args, 'title') || name
  const scriptArgs = [master, '--out-dir', outDir, '--name', name, '--title', title]
  const mono = argStringList(args, 'mono')
  if (mono.length > 6) throw new InputError('mono 最多提供 6 个单色。')
  for (const color of mono) scriptArgs.push('--mono', assertHexColor(color, 'mono '))
  const iconBg = argString(args, 'iconBg')
  if (iconBg) scriptArgs.push('--icon-bg', assertHexColor(iconBg, 'iconBg '))
  const iconFg = argString(args, 'iconFg')
  if (iconFg) {
    if (iconFg !== 'keep' && !HEX_COLOR.test(iconFg)) throw new InputError('iconFg 需为 #RGB/#RRGGBB 或 keep。')
    scriptArgs.push('--icon-fg', iconFg)
  }
  if (args.iconScale !== undefined) {
    const scale = argNumber(args, 'iconScale')
    if (scale === null || scale < 0.3 || scale > 0.9) throw new InputError('iconScale 必须在 0.3–0.9 之间。')
    scriptArgs.push('--icon-scale', String(scale))
  }
  if (args.opticalOffset !== undefined) {
    const offset = argNumber(args, 'opticalOffset')
    if (offset === null || offset < -0.1 || offset > 0.1) throw new InputError('opticalOffset 必须在 -0.1–0.1 之间。')
    scriptArgs.push('--optical-offset', String(offset))
  }
  const faviconSource = argString(args, 'faviconSource')
  if (faviconSource) scriptArgs.push('--favicon-source', resolveInputPath(workspace, faviconSource, { extensions: ['svg'], label: 'favicon 源 SVG' }))
  if (args.keepWhite === true) scriptArgs.push('--keep-white')
  const only = argStringList(args, 'only')
  if (only.length) {
    for (const item of only) if (!ALLOWED_ONLY.includes(item)) throw new InputError('only 仅支持：' + ALLOWED_ONLY.join(' / '))
    scriptArgs.push('--only', ...only)
  }
  const png = Array.isArray(args.png) ? args.png : []
  if (png.length > 8) throw new InputError('png 尺寸最多提供 8 个。')
  if (png.length) scriptArgs.push('--png', ...png.map((item) => String(parsePositiveInt(item, 'png 尺寸 ', 16, 4096))))
  if (args.webIcons === true) scriptArgs.push('--web-icons')
  const result = await runPython(config, logger, 'export_variants.py', scriptArgs, { workspace, timeoutMs: 180000 })
  assertScriptOk('export_variants.py', result)
  const lines = result.stdout.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
  let written = collectWrotePaths(lines, workspace)
  if (!written.length && fs.existsSync(outDir)) {
    written = fs.readdirSync(outDir).filter((item) => /\.(svg|png|ico|webmanifest|html)$/i.test(item)).sort().map((item) => path.join(outDir, item))
  }
  const renamed = []
  for (const file of written) {
    if (!fs.existsSync(file)) continue
    const target = variantRenameOf(file, name)
    if (target !== file) {
      try {
        if (fs.existsSync(target)) fs.rmSync(target, { force: true })
        fs.renameSync(file, target)
      } catch (error) {
        throw new Error('变体重命名失败：' + path.basename(file) + ' → ' + path.basename(target) + '（' + errorMessage(error) + '）')
      }
      renamed.push(target)
    } else {
      renamed.push(file)
    }
  }
  const finalFiles = Array.from(new Set(renamed)).filter((file) => {
    try { return fs.statSync(file).isFile() } catch { return false }
  })
  if (!finalFiles.length) throw new Error('导出脚本没有生成任何变体文件；请检查主 SVG 是否有效。')
  const svgFiles = finalFiles.filter((file) => file.toLowerCase().endsWith('.svg')).sort()
  const standardSvg = svgFiles.filter((file) => path.basename(file) === 'favicon.svg')
  const variantSvgFiles = svgFiles.filter((file) => path.basename(file) !== 'favicon.svg')
  const pngFiles = finalFiles.filter((file) => file.toLowerCase().endsWith('.png')).sort()
  const icoFiles = finalFiles.filter((file) => file.toLowerCase().endsWith('.ico')).sort()
  const otherFiles = finalFiles.filter((file) => !/\.(svg|png|ico)$/i.test(file)).sort()
  const out = ['交付变体已导出到 ' + relativePath(workspace, outDir) + '（共 ' + finalFiles.length + ' 个文件）：']
  if (variantSvgFiles.length) {
    out.push('SVG 变体：')
    for (const file of variantSvgFiles) out.push('- ' + relativePath(workspace, file))
  }
  if (pngFiles.length) {
    out.push('PNG 变体：' + pngFiles.length + ' 个（' + pngFiles.map((file) => path.basename(file)).join('、') + '）')
  }
  if (icoFiles.length) out.push('ICO：' + icoFiles.map((file) => relativePath(workspace, file)).join('、'))
  const webStandard = [...standardSvg, ...otherFiles.map((file) => path.basename(file))]
  if (webStandard.length) out.push('Web 标准文件：' + webStandard.join('、'))
  const notes = lines.filter((line) => /^(note|warn)/i.test(line))
  for (const note of notes) out.push('· ' + note)
  out.push('说明：变体 SVG 已按中文命名；favicon.ico、icon-192.png、site.webmanifest 等 Web 标准文件名保持通用名称，否则浏览器无法识别。单色转换后请检查白块是否变成实心块，必要时修正主 SVG 的真镂空或使用 keepWhite。')
  return makeResult(startedFrom(result), out.join('\n'))
}

function buildVisualPrompt(fileNames, focus) {
  const lines = [
    '你是资深品牌标识设计评审。请只根据附图实际可见的内容评审下面这个（或这些）标识，不要臆测不可见细节，不要空泛夸奖，也不要提出无法从图上看出的结论。',
    '审阅对象：' + fileNames.join('、'),
    '',
    '请按以下顺序用中文给出简明、可执行的评审：',
    '1. 小尺寸可读性：若附图包含小尺寸版本请直接判断；否则说明这是基于大图的估计。',
    '2. 字母或文字可读性：若为字母形/字标，第一眼是否会被误读成别的字母或词。',
    '3. 视觉平衡与光学：重心、倾斜、留白、粗细一致性、是否需要光学修正。',
    '4. 交叉处与细节：断口、细缝、凸起、粘连、粗细跳变、微小细节。',
    '5. 负空间与意外图形：镜像或旋转后是否出现非预期形状或含义。',
    '6. 品类同质化与记忆点：是否像通用模板；最独特、最值得保留的一点是什么。',
    '7. 具体修改建议：按优先级最多 5 条，写清改哪里、怎么改。',
    '8. 总体结论：继续 / 修改后继续 / 重做，并指出最大风险。',
    '9. 如果图片为空、模糊或无法辨认，直接说明，不要编造评审。',
    '不要对商标可注册性下结论，也不要声称已经做过商标检索；不要评价未提供的颜色、字体或应用场景。',
  ]
  if (focus) lines.push('', '本次额外关注：' + focus)
  return lines.join('\n')
}

async function handleVisualReview(args, runCtx, config, logger, ctx) {
  const workspace = requireWorkspaceFor(runCtx, true)
  const values = fileListArg(args)
  if (!values.length) throw new InputError('请提供至少一个要审阅的 SVG/PNG/JPEG/WebP 文件。')
  if (values.length > 4) throw new InputError('一次最多审阅 4 个文件；可先用 logo_concept_sheet 合成总览后再审阅。')
  const inputs = values.map((value) => resolveInputPath(workspace, value, { extensions: ['svg', 'png', 'jpg', 'jpeg', 'webp'], label: '待审阅图片' }))
  const llm = llmOf(ctx)
  if (!llm) throw new InputError('宿主未提供模型服务，无法调用视觉模型。请改用 logo_audit 与人工查看渲染图，并如实告知用户未做视觉复核。')
  const models = visionModelsOf(llm)
  const modelKey = argString(args, 'modelKey')
  let model = null
  if (modelKey) {
    const all = typeof llm.models === 'function' ? llm.models() : []
    model = Array.isArray(all) ? all.find((item) => item && (item.key === modelKey || item.id === modelKey)) : null
    if (!model) throw new InputError('找不到指定的视觉模型：' + modelKey + '。请先调用 logo_status 查看可用视觉模型。')
    if (!model.vision || !model.allowImages) throw new InputError('模型 ' + modelKey + ' 不支持图片输入，无法用于视觉复核。')
  } else {
    model = models[0] || null
  }
  if (!model) throw new InputError('当前宿主的模型配置里没有支持图片输入的可用视觉模型。请在模型设置中配置视觉模型，或让用户人工查看渲染图；同时如实说明本轮未做视觉复核。')
  const projectDir = projectDirFor(workspace, inputs[0], config)
  const renderDir = path.join(projectDir, '审阅渲染')
  fs.mkdirSync(renderDir, { recursive: true })
  const images = []
  const imageNotes = []
  for (const input of inputs) {
    const ext = path.extname(input).slice(1).toLowerCase()
    if (ext === 'svg') {
      const pngPath = path.join(renderDir, safeName(path.basename(input, path.extname(input)), '审阅图', 40) + '-512.png')
      const result = await runPython(config, logger, 'render_png.py', [input, '-o', pngPath, '--size', '512'], { workspace, timeoutMs: 90000 })
      if (result.code !== 0 || !fs.existsSync(pngPath)) {
        const reason = result.stderr || result.stdout || '未知原因'
        throw new InputError('无法把 ' + relativePath(workspace, input) + ' 渲染为可审阅的 PNG：' + String(reason).trim().split(/\r?\n/).slice(-2).join(' '))
      }
      images.push({ path: pngPath, name: path.basename(input) + '（512px 渲染）' })
      imageNotes.push({ source: relativePath(workspace, input), rendered: relativePath(workspace, pngPath) })
    } else {
      const stat = fs.statSync(input)
      if (stat.size > 12 * 1024 * 1024) throw new InputError('图片超过 12 MB，无法送入视觉复核：' + relativePath(workspace, input))
      images.push({ path: input, name: path.basename(input) })
      imageNotes.push({ source: relativePath(workspace, input), rendered: relativePath(workspace, input) })
    }
  }
  const prompt = buildVisualPrompt(imageNotes.map((item) => item.source), argString(args, 'focus'))
  let review = ''
  try {
    review = await llm.complete({
      prompt,
      system: '你是严谨的资深标识设计评审，只依据图像可见内容给出具体、可执行的修改建议。',
      images,
      maxTokens: 1600,
      temperature: 0.2,
    })
  } catch (error) {
    throw new Error('视觉模型调用失败：' + errorMessage(error) + '。请检查模型配置与网络后重试，并如实说明未完成视觉复核。')
  }
  if (!review || !String(review).trim()) throw new Error('视觉模型没有返回评审内容；请重试或改用人工查看渲染图，并如实说明未完成视觉复核。')
  const modelLabel = model.name || model.key || model.id || '视觉模型'
  const lines = [
    '视觉复核完成（模型：' + modelLabel + '）',
    '审阅图片：',
    ...imageNotes.map((item) => '- ' + item.source + (item.rendered !== item.source ? ' → ' + item.rendered + '（512px 渲染）' : '')),
    '',
    String(review).trim(),
    '',
    '说明：以上为视觉模型基于渲染图的评审意见，不等同于人工设计评审，也不能替代商标检索、真实物料打样与法务审查。',
  ]
  return makeResult(startedFrom({ durationMs: 0 }), lines.join('\n'))
}

function readSvgForScene(file, label, workspace) {
  const stat = fs.statSync(file)
  if (stat.size > MAX_CONCEPT_SVG_BYTES) throw new InputError(label + ' SVG 超过 ' + Math.round(MAX_CONCEPT_SVG_BYTES / 1024) + ' KB，请简化路径后重试：' + relativePath(workspace, file))
  const content = fs.readFileSync(file, 'utf8')
  if (!/<svg[\s>]/i.test(content)) throw new InputError(label + ' 不是有效的 SVG 文件：' + relativePath(workspace, file))
  return { content, size: stat.size }
}

async function handleProjectSave(args, runCtx, config, logger) {
  const workspace = requireWorkspaceFor(runCtx, true)
  const rawName = argString(args, 'name')
  if (!rawName) throw new InputError('请提供项目名称 name（建议中文品牌名）。')
  const name = safeName(rawName, '品牌标识', 48)
  const stage = args.stage === 'kit' ? 'kit' : 'concepts'
  if (args.stage && !['concepts', 'kit'].includes(args.stage)) throw new InputError('stage 仅支持 concepts 或 kit。')
  const rawConcepts = Array.isArray(args.concepts) ? args.concepts : []
  if (!rawConcepts.length) throw new InputError('至少需要 1 个概念；每个概念提供名称与至少一个 SVG 路径。')
  if (rawConcepts.length > 8) throw new InputError('概念最多 8 个。')
  const baseConcepts = normalizeConcepts(rawConcepts)
  const enriched = []
  let recommendedCount = 0
  let selectedCount = 0
  for (let index = 0; index < rawConcepts.length; index += 1) {
    const raw = rawConcepts[index] && typeof rawConcepts[index] === 'object' ? rawConcepts[index] : {}
    const base = baseConcepts[index]
    if (extractBool(raw.recommended)) recommendedCount += 1
    if (extractBool(raw.selected)) selectedCount += 1
    const svgs = {}
    const files = {}
    for (const key of CONCEPT_ART_KEYS) {
      const value = raw[key]
      if (typeof value !== 'string' || !value.trim()) continue
      const abs = resolveInputPath(workspace, value, { extensions: ['svg'], label: '概念「' + base.name + '」的 ' + key + ' SVG' })
      const svg = readSvgForScene(abs, '概念「' + base.name + '」的 ' + key, workspace)
      svgs[key] = svg.content
      files[key] = relativePath(workspace, abs)
    }
    if (!Object.keys(svgs).length) throw new InputError('概念「' + base.name + '」至少需要提供 symbol / lockup / stacked / avatar 之一的工作区 SVG 路径。')
    enriched.push({ ...base, svgs, files })
  }
  if (recommendedCount > 1) throw new InputError('只能标记一个推荐概念（recommended=true）；请只保留一个推荐方向。')
  if (selectedCount > 1) throw new InputError('只能标记一个已选定概念（selected=true）。')
  if (stage === 'concepts' && recommendedCount === 0) throw new InputError('概念检查点必须标记一个推荐概念（concepts[].recommended=true）。')
  if (stage === 'kit' && recommendedCount === 0 && selectedCount === 0) throw new InputError('完整套件阶段需要标记一个已选定概念（selected=true）或一个推荐概念（recommended=true）。')
  const brief = normalizeBrief(args.brief)
  const projectDir = path.join(workspace, outputSubdir(config), name)
  fs.mkdirSync(projectDir, { recursive: true })
  const output = resolveOutputPath(workspace, argString(args, 'output') || path.join(projectDir, name + '.logo'), { extensions: ['logo'] })
  const outDir = path.dirname(output)
  fs.mkdirSync(outDir, { recursive: true })
  const reportPath = path.join(outDir, '方案说明书.md')
  const guidelinesText = typeof args.guidelines === 'string' ? args.guidelines.trim() : ''
  let guidelinesPath = ''
  if (guidelinesText) {
    guidelinesPath = path.join(outDir, '品牌使用规范.md')
    fs.writeFileSync(guidelinesPath, guidelinesText.endsWith('\n') ? guidelinesText : guidelinesText + '\n', 'utf8')
  }
  // 交付文件登记
  const rawArtifacts = normalizeArtifacts(args.artifacts)
  const artifacts = []
  const seenPaths = new Set()
  for (const item of rawArtifacts) {
    const abs = resolveInputPath(workspace, item.path, { kind: 'file', label: '交付文件' })
    const rel = relativePath(workspace, abs)
    if (seenPaths.has(rel)) continue
    seenPaths.add(rel)
    const stat = fs.statSync(abs)
    const ext = path.extname(abs).slice(1).toLowerCase()
    let previewSvg
    if (ext === 'svg' && stat.size <= MAX_ARTIFACT_PREVIEW_BYTES) {
      try {
        const content = fs.readFileSync(abs, 'utf8')
        if (/<svg[\s>]/i.test(content)) previewSvg = content
      } catch {
        // 预览 SVG 读取失败不影响交付登记。
      }
    }
    artifacts.push({
      path: rel,
      name: path.basename(abs),
      label: item.label || path.basename(abs, path.extname(abs)),
      format: ext || 'file',
      size: stat.size,
      sizeLabel: formatBytes(stat.size),
      ...(previewSvg ? { previewSvg } : {}),
    })
  }
  // 测试记录
  const rawTests = args.tests && typeof args.tests === 'object' ? args.tests : {}
  const tests = normalizeTests(rawTests)
  for (const key of ['conceptSheet', 'previewSheet', 'board']) {
    if (!tests[key]) continue
    const abs = resolveInputPath(workspace, tests[key], { kind: 'file', label: '检查记录 ' + key })
    tests[key] = relativePath(workspace, abs)
  }
  tests.slides = tests.slides.map((value) => {
    const abs = resolveInputPath(workspace, value, { kind: 'file', label: '幻灯片 PNG' })
    return relativePath(workspace, abs)
  })
  tests.visualReviews = tests.visualReviews.map((review) => ({
    ...review,
    files: review.files || [],
  }))
  const scene = buildScene({
    version: PLUGIN_VERSION,
    name,
    stage,
    brief,
    recommendation: argString(args, 'recommendation'),
    concepts: enriched,
    palette: normalizePalette(args.palette),
    typography: normalizeTypography(args.typography),
    artifacts,
    tests,
    assumptions: argStringList(args, 'assumptions'),
    limitations: argStringList(args, 'limitations'),
    openQuestions: argStringList(args, 'openQuestions'),
    reportFile: '方案说明书.md',
    guidelinesFile: guidelinesPath ? '品牌使用规范.md' : '',
  })
  let sceneText = JSON.stringify(scene)
  if (Buffer.byteLength(sceneText, 'utf8') > MAX_SCENE_BYTES) {
    scene.artifacts = scene.artifacts.map((item) => {
      if (!item.previewSvg) return item
      const copy = { ...item }
      delete copy.previewSvg
      return copy
    })
    sceneText = JSON.stringify(scene)
  }
  if (Buffer.byteLength(sceneText, 'utf8') > MAX_SCENE_BYTES) {
    throw new InputError('方案内联 SVG 总量过大（超过 1.8 MB），右侧预览无法流畅打开；请减少概念图/变体数量或简化 SVG 路径后重试。')
  }
  fs.writeFileSync(output, sceneText + '\n', 'utf8')
  const report = buildReport(scene)
  fs.writeFileSync(reportPath, report, 'utf8')
  const deliverables = []
  const addDeliverable = (file, description) => {
    try {
      if (!fs.existsSync(file)) return
      const item = deliverableFor(workspace, file, description)
      if (item) deliverables.push(item)
    } catch {
      // 单个交付物登记失败不阻塞方案保存。
    }
  }
  addDeliverable(output, stage === 'kit' ? '品牌标识方案（右侧可预览概念、色彩、变体与检查）' : 'Logo 概念方案（右侧可预览概念与推荐）')
  addDeliverable(reportPath, '方案说明书')
  if (guidelinesPath) addDeliverable(guidelinesPath, '品牌使用规范')
  for (const artifact of artifacts) addDeliverable(path.resolve(workspace, artifact.path), artifact.label || '交付文件')
  const lines = [
    '方案已保存：' + relativePath(workspace, output) + '（' + STAGE_LABELS[stage] + '，' + formatBytes(fs.statSync(output).size) + '）',
    '- 概念：' + enriched.length + ' 个' + (scene.selectedConceptId ? '；选定方向：' + (enriched.find((item) => item.id === scene.selectedConceptId)?.name || scene.selectedConceptId) : ''),
    '- 交付文件：' + artifacts.length + ' 个',
    '- 方案说明书：' + relativePath(workspace, reportPath),
  ]
  if (guidelinesPath) lines.push('- 品牌使用规范：' + relativePath(workspace, guidelinesPath))
  lines.push('- 右侧预览：在交付物或文件列表点击 .logo 文件即可打开工作台；方案内联了概念 SVG、色彩与交付清单。')
  if (stage === 'concepts') {
    lines.push('下一步：用 present 展示概念提案图与方案文件，给出三个概念的一句话说明与推荐，然后停下等待用户选择方向；未获确认前不要制作完整套件。')
  } else {
    lines.push('下一步：用 present 一次列出全部交付文件（主 SVG、变体、测试页/提案、规范与方案），说明假设、限制与未做事项。')
  }
  return makeResult(startedFrom({ durationMs: 0 }), lines.join('\n'), { deliverables, deliverable: deliverables[0] })
}

function extractBool(value) {
  return value === true || value === 'true'
}

// 记录每个处理器自己的开始时间，避免依赖脚本返回的 durationMs。
function withTiming(name, handler, logger) {
  return async (args, runCtx) => {
    const started = Date.now()
    try {
      const result = await handler(args || {}, runCtx || {})
      if (typeof result === 'string') return { ok: true, output: result, durationMs: Math.max(0, Date.now() - started) }
      return {
        ok: true,
        output: result.output || '',
        durationMs: Math.max(0, Date.now() - started),
        ...(result.deliverable ? { deliverable: result.deliverable } : {}),
        ...(Array.isArray(result.deliverables) ? { deliverables: result.deliverables } : {}),
      }
    } catch (error) {
      const message = errorMessage(error)
      if (logger && typeof logger.warn === 'function' && !(error instanceof InputError)) logger.warn(name + ' 执行失败：' + message)
      return { ok: false, output: '', error: message, durationMs: Math.max(0, Date.now() - started) }
    }
  }
}

export function createTools({ ctx, config, logger, timeouts } = {}) {
  const toolDefinitions = TOOL_DEFINITIONS
  const handlers = {
    [TOOL_NAMES.guide]: (args) => handleGuide(args),
    [TOOL_NAMES.library]: (args, runCtx) => handleLibrary(args, runCtx, config, logger),
    [TOOL_NAMES.status]: (args, runCtx) => handleStatus(args, runCtx, config, logger, ctx),
    [TOOL_NAMES.audit]: (args, runCtx) => handleAudit(args, runCtx, config, logger),
    [TOOL_NAMES.render]: (args, runCtx) => handleRender(args, runCtx, config, logger),
    [TOOL_NAMES.previewSheet]: (args, runCtx) => handlePreviewSheet(args, runCtx, config, logger),
    [TOOL_NAMES.conceptSheet]: (args, runCtx) => handleConceptSheet(args, runCtx, config, logger),
    [TOOL_NAMES.presentationBoard]: (args, runCtx) => handlePresentationBoard(args, runCtx, config, logger),
    [TOOL_NAMES.exportVariants]: (args, runCtx) => handleExportVariants(args, runCtx, config, logger),
    [TOOL_NAMES.visualReview]: (args, runCtx) => handleVisualReview(args, runCtx, config, logger, ctx),
    [TOOL_NAMES.projectSave]: (args, runCtx) => handleProjectSave(args, runCtx, config, logger),
  }
  return Object.entries(toolDefinitions).map(([name, definition]) => ({
    definition: { name, ...definition },
    run: withTiming(name, handlers[name], logger),
  }))
}

export {
  handleAudit, handleConceptSheet, handleExportVariants, handleGuide, handleLibrary, handlePresentationBoard,
  handlePreviewSheet, handleProjectSave, handleRender, handleStatus, handleVisualReview,
  buildVisualPrompt, resolveBoardSpec, variantRenameOf,
}
