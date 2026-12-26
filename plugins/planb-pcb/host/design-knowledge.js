import fs from 'node:fs'
import path from 'node:path'

const file = path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'data', 'design-knowledge.json')
function loadKnowledge() {
  const data = JSON.parse(fs.readFileSync(file, 'utf8'))
  if (data.schema !== 'planb-pcb/design-knowledge@1' || !Array.isArray(data.entries)) throw new Error('PCB 设计知识库格式无效。')
  return data.entries
}
function text(value) { return String(value || '').trim().toLowerCase() }
export const KNOWLEDGE_DEFINITION = {
  name: 'pcb_design_knowledge',
  description: '查询 PCB 设计规则和器件核对知识。返回适用范围、检查项、公开依据和置信边界。没有具体料号、封装、叠层或电流数据时只提示缺口，不替代数据手册、板厂 DFM 或安全评审。',
  parameters: {
    type: 'object',
    properties: { query: { type: 'string', description: '规则主题或器件/接口关键词，例如 去耦、过孔、连接器、差分、ERC、TJA1050。' }, scope: { type: 'string', description: '可选，按应用范围筛选，例如 CAN、USB、电源、MCU。' } },
    required: ['query'],
    additionalProperties: false,
  },
}
export function queryDesignKnowledge(args = {}) {
  const query = text(args.query)
  const scope = text(args.scope)
  if (!query) throw new Error('请填写要查询的规则或器件关键词。')
  const entries = loadKnowledge().filter((entry) => {
    const haystack = [entry.id, entry.title, entry.scope, ...(entry.rules || []), ...(entry.checks || [])].join(' ').toLowerCase()
    return haystack.includes(query) || query.split(/[\s,，、/]+/).filter(Boolean).some((word) => haystack.includes(word))
  }).filter((entry) => !scope || text(entry.scope).includes(scope) || [entry.title, ...(entry.rules || [])].join(' ').toLowerCase().includes(scope))
  const lines = ['## PCB 设计知识查询', '', '查询：' + args.query, '']
  if (!entries.length) {
    lines.push('没有找到可直接套用的条目。请提供具体厂商料号、封装、引脚表、叠层、铜厚和电流，再按数据手册及板厂能力核对。')
  } else for (const entry of entries) {
    lines.push('### ' + entry.title, '', '适用范围：' + entry.scope, '', '规则：', ...(entry.rules || []).map((rule) => '- ' + rule), '', '检查项：', ...(entry.checks || []).map((rule) => '- ' + rule), '', '依据：' + (entry.sources || []).join('、'), '', '边界：' + entry.confidence, '')
  }
  return { ok: true, output: lines.join('\n'), entries: entries.map((entry) => ({ id: entry.id, title: entry.title, scope: entry.scope, confidence: entry.confidence })) }
}
