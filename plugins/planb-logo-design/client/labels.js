/**
 * 参考库与工作台的展示标签。
 */
export const MARK_TYPE_LABELS = {
  wordmark: '字标',
  lettermark: '字母标',
  letterform: '字母造型',
  pictorial: '具象图形',
  abstract: '抽象图形',
  mascot: '吉祥物',
  emblem: '徽章',
  combination: '组合标识',
}

export const INDUSTRY_LABELS = {
  'ai-ml': '人工智能 / 机器学习',
  'cloud-infrastructure': '云基础设施',
  'database-data': '数据库 / 数据',
  'design-creative': '设计 / 创意',
  'developer-tools': '开发者工具',
  'ecommerce-retail': '电商 / 零售',
  education: '教育',
  'finance-banking': '金融 / 银行',
  'framework-library': '框架 / 库',
  gaming: '游戏',
  'hardware-devices': '硬件 / 设备',
  health: '健康 / 医疗',
  'hosting-cdn': '托管 / CDN',
  'marketing-analytics': '营销 / 分析',
  'media-entertainment': '媒体 / 娱乐',
  'open-source-community': '开源 / 社区',
  'os-platform': '操作系统 / 平台',
  other: '其他',
  'payments-fintech': '支付 / 金融科技',
  'productivity-collaboration': '生产力 / 协作',
  'programming-language': '编程语言',
  'security-identity': '安全 / 身份',
  'social-communication': '社交 / 通讯',
  'testing-monitoring': '测试 / 监控',
  'travel-transport': '出行 / 交通',
}

export const COLOR_LABELS = {
  red: '红',
  orange: '橙',
  yellow: '黄',
  green: '绿',
  cyan: '青',
  blue: '蓝',
  purple: '紫',
  pink: '粉',
  black: '黑',
  white: '白',
  gray: '灰',
  multi: '多色',
  mono: '单色',
}

export const ASPECT_LABELS = {
  square: '方形',
  wide: '宽幅',
  horizontal: '横向',
  'extra-wide': '超宽',
  tall: '竖长',
}

export function markTypeLabel(value) {
  return MARK_TYPE_LABELS[value] || value || '未分类'
}

export function industryLabel(value) {
  return INDUSTRY_LABELS[value] || value || '未分类'
}

export function colorLabel(value) {
  return COLOR_LABELS[value] || value || ''
}

export const DESIGN_MODES = [
  { value: 'design', label: '新标识设计', hint: '从简报、研究、概念到完整套件' },
  { value: 'critique', label: '标识评审', hint: '按评分表评审已有标识并给修改建议' },
  { value: 'redesign', label: '改版 / 换标', hint: '审计既有资产后重新设计' },
  { value: 'system', label: '品牌系统', hint: '子品牌、图形系统与使用规范' },
  { value: 'assets', label: '标识资产', hint: '从现有主 SVG 导出变体与 Web 图标' },
]
