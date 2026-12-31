/**
 * 技能文档与参考章节的读取映射。
 *
 * 主题名到文件路径全部白名单映射，避免通过 topic 参数读取插件目录外的文件。
 */
import fs from 'node:fs'
import path from 'node:path'
import { InputError, SKILL_DIR } from './runner.js'

const TOPICS = {
  overview: { title: 'Logo 设计技能与插件说明', files: ['plugin-guide.md', 'skill/SKILL.md'] },
  plugin: { title: '插件使用说明', files: ['plugin-guide.md'] },
  principles: { title: '设计原则', files: ['skill/references/principles.md'] },
  'discovery-brief': { title: '发现与简报', files: ['skill/references/discovery-brief.md'] },
  'mark-types': { title: '标识类型', files: ['skill/references/mark-types.md'] },
  'visual-techniques': { title: '视觉技法与几何', files: ['skill/references/visual-techniques.md'] },
  color: { title: '色彩策略', files: ['skill/references/color.md'] },
  typography: { title: '字体与字标', files: ['skill/references/typography.md'] },
  process: { title: '设计与交付流程', files: ['skill/references/process.md'] },
  'svg-construction': { title: 'SVG 构造', files: ['skill/references/svg-construction.md'] },
  'testing-checklist': { title: '测试清单', files: ['skill/references/testing-checklist.md'] },
  'presentation-delivery': { title: '提案与交付', files: ['skill/references/presentation-delivery.md'] },
  'identity-system': { title: '品牌识别系统', files: ['skill/references/identity-system.md'] },
  redesign: { title: '改版与换标', files: ['skill/references/redesign.md'] },
  critique: { title: '标识评审', files: ['skill/references/critique.md'] },
  'library-guide': { title: '参考库使用指南', files: ['skill/references/library-guide.md'] },
  'brand-guidelines-template': { title: '品牌使用规范模板', files: ['skill/templates/brand-guidelines-template.md'] },
  'presentation-spec-example': { title: '提案 JSON 规格示例', files: ['skill/templates/presentation-spec.example.json'] },
}

export const GUIDE_TOPICS = Object.keys(TOPICS)

export function topicSummary() {
  return GUIDE_TOPICS.map((topic) => topic + '（' + TOPICS[topic].title + '）').join('、')
}

function readPluginFile(relative) {
  const target = path.join(SKILL_DIR, '..', relative)
  if (!path.resolve(target).startsWith(path.resolve(SKILL_DIR, '..') + path.sep)) {
    throw new InputError('无效的指南路径')
  }
  if (!fs.existsSync(target)) throw new InputError('插件缺少指南文件：' + relative + '；请重新安装插件。')
  return fs.readFileSync(target, 'utf8')
}

export function readGuide(topic = 'overview') {
  const key = String(topic || 'overview').trim()
  const entry = TOPICS[key]
  if (!entry) {
    throw new InputError('未知的指南主题：' + key + '。可用主题：' + topicSummary())
  }
  const parts = entry.files.map((file) => readPluginFile(file))
  const body = parts.join('\n\n---\n\n')
  const text = '# ' + entry.title + '\n\n' + body
  const cap = 90000
  return text.length > cap ? text.slice(0, cap) + '\n\n（内容较长，已截断；可按更具体的主题分别读取。）' : text
}
