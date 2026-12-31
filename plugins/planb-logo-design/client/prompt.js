/**
 * 工作台简报表单转成的对话任务指令。
 *
 * 指令只描述业务需求与工作流约束，具体工具调用由模型按插件工具说明完成；
 * 非设计模式（评审/改版/系统/资产）各自切换流程重点。
 */
import { DESIGN_MODES } from './labels.js'

function clean(value) {
  return typeof value === 'string' ? value.trim() : ''
}

function oneLine(value) {
  return clean(value).replace(/\s+/g, ' ')
}

function modeLabel(mode) {
  return (DESIGN_MODES.find((item) => item.value === mode) || DESIGN_MODES[0]).label
}

export function buildDesignPrompt(input = {}) {
  const mode = DESIGN_MODES.some((item) => item.value === input.mode) ? input.mode : 'design'
  const brand = oneLine(input.brand)
  const business = oneLine(input.business)
  const audience = oneLine(input.audience)
  const adjectives = oneLine(input.adjectives)
  const constraints = clean(input.constraints)
  const assetPath = oneLine(input.assetPath)
  const fastTrack = input.fastTrack === true
  const lines = []
  lines.push('请使用 Logo 设计插件完成以下任务。开始前先调用 logo_guide 读取技能正文和对应参考章节；按流程使用 logo_library 做品类研究，并按需要使用审查、渲染、测试页、提案与视觉复核工具。')
  lines.push('')
  lines.push('【模式】' + modeLabel(mode) + '（' + mode + '）')
  if (brand) lines.push('【品牌名称】' + brand)
  if (business) lines.push('【业务 / 行业】' + business)
  if (audience) lines.push('【目标受众】' + audience)
  if (adjectives) lines.push('【品牌形容词】' + adjectives)
  if (constraints) {
    lines.push('【约束与偏好】')
    lines.push(constraints)
  }
  if (assetPath) lines.push('【现有标识 SVG】' + assetPath)
  if (!brand && !business) lines.push('【当前信息】尚未提供品牌名称与业务说明，请先用 ask_user_question 一次问清关键信息，或列出假设后按快速通道推进。')
  lines.push('')
  lines.push('【执行要求】')
  if (mode === 'design' || mode === 'redesign') {
    if (mode === 'redesign') lines.push('- 先读取 references/redesign.md，审计现有标识的资产与问题，再进入设计流程。')
    if (fastTrack) {
      lines.push('- 我已明确不需要概念检查点：请连续完成研究、概念构建与测试、方向选择、完整套件（色彩、字体、组合、变体、提案与规范），并在同一轮一次交付全部结果。仍然要真实运行审查、渲染与测试，并如实说明假设和未做事项。')
    } else {
      lines.push('- 先完成品类研究，再构建 3 个差异明显的黑白 SVG 概念；每个概念至少运行 logo_audit 并按建议迭代，渲染检查，生成 logo_preview_sheet 测试页；需要看图时调用 logo_visual_review。')
      lines.push('- 生成概念提案总览（logo_concept_sheet），并用 logo_project_save(stage="concepts") 保存 .logo 方案与《方案说明书.md》。')
      lines.push('- 请停在概念检查点：用 present 展示概念提案图和方案，给出一句话创意、推荐方向与真实风险，等我选择方向；未收到确认前不要制作完整套件。')
    }
  } else if (mode === 'critique') {
    lines.push('- 先读取 references/critique.md，对现有标识运行 logo_audit、logo_render 与必要的 logo_preview_sheet；需要看图时调用 logo_visual_review。')
    lines.push('- 按评分表给出结构化评审、保留项、必须修改项与可执行修改建议，写入中文评审报告（例如《标识评审报告.md》）；不要擅自换标，除非我明确要求。')
  } else if (mode === 'system') {
    lines.push('- 先读取 references/identity-system.md 与 typography、color 等章节，基于现有标识梳理子品牌、图形系统、组合规范与使用规则。')
    lines.push('- 输出可执行的品牌系统建议与《品牌使用规范.md》；如需新增概念，仍遵循概念检查点与自检要求。')
  } else if (mode === 'assets') {
    lines.push('- 先检查现有主 SVG 是否适合小尺寸；用 logo_audit 审查后，调用 logo_export_variants 导出反白、单色、方形头像、站点图标、应用图标与 Web 图标集。')
    lines.push('- 交付前实际查看渲染结果；若提供简化的小尺寸版本，用 faviconSource 传入。列出每个文件的用途与仍需人工确认的小尺寸风险。')
  }
  lines.push('- 严格遵守诚实边界：不编造审查或视觉复核结果；未配置视觉模型时如实说明未做视觉复核；不做商标可注册性判断；参考库仅用于研究，禁止复制或描摹。')
  lines.push('')
  lines.push('【路径与交付】所有产物写入当前工作区的 logo-design/<品牌名>/ 目录（若插件配置了其他输出子目录，以工具返回为准）；面向用户的交付文件使用中文主文件名（favicon.ico、icon-192.png、site.webmanifest 等 Web 标准文件名除外）；不要在仓库或工作区内创建 deliverables/ 目录。最终回复用业务语言说明结果、推荐、假设、风险与下一步，不贴代码、脚本、JSON 字段或内部路径。')
  return lines.join('\n')
}

export function buildSlashPrompt() {
  return [
    '请使用 Logo 设计插件完成一次标识任务。先调用 logo_guide 读取完整流程与相关参考，再按流程使用 logo_library 研究与自检工具。',
    '模式：新标识设计 / 标识评审 / 改版 / 品牌系统 / 标识资产（保留需要的模式）',
    '品牌名称：',
    '业务与行业：',
    '目标受众：',
    '品牌形容词（3–5 个）：',
    '约束与偏好：',
    '现有标识 SVG（评审/改版/资产时填写）：',
    '（概念设计请先停在概念检查点，展示概念提案并等我选择方向；如果我明确说不用确认，再制作完整套件。）',
  ].join('\n')
}
