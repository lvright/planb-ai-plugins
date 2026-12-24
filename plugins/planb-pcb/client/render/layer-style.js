/**
 * PCB 图层语义与配色：2D 画布和 3D 视图共用，避免同一图层在两处出现不同颜色或名称。
 * 颜色是 EDA 画布语义色，不参与宿主主题令牌。
 */

export const CANVAS_BG = '#10151c'
export const EDGE_COLOR = '#d6d8d2'
export const SILK_COLOR = '#e8dca0'
export const PAD_COLOR = '#d4af37'
export const VIA_COLOR = '#9aa4b2'
export const HIGHLIGHT_COLOR = '#ffcf6b'
export const COPPER_COLORS = { 'F.Cu': '#c83434', 'B.Cu': '#4d7fc4' }
export const INNER_COPPER = ['#3aa17e', '#b56ec4', '#c79a3a', '#4aa3c8', '#a8a84a', '#c46a9a']
export const NET_COLORS = ['#e06c6c', '#5aa7e0', '#5bb88a', '#d6a24a', '#b47ad6', '#4cb8b1', '#d979a5', '#a2b95c', '#8b92e8', '#c78b62', '#71c2c7', '#d47e55']

export function netColor(name) {
  const text = String(name || '')
  let hash = 2166136261
  for (let index = 0; index < text.length; index++) {
    hash ^= text.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return NET_COLORS[(hash >>> 0) % NET_COLORS.length]
}

export function kindOfLayerName(name) {
  const text = String(name || '')
  if (!text) return 'other'
  if (text === 'Edge.Cuts') return 'edge'
  if (text === 'F.Cu' || text === 'B.Cu' || /^In\d+\.Cu$/i.test(text)) return 'copper'
  if (text === 'F.SilkS' || text === 'B.SilkS' || text === 'F.Silkscreen' || text === 'B.Silkscreen') return 'silkscreen'
  if (text.endsWith('.Mask')) return 'soldermask'
  if (text.endsWith('.Paste')) return 'paste'
  if (text.endsWith('.Fab')) return 'fab'
  if (text.endsWith('.CrtYd')) return 'courtyard'
  if (text.startsWith('Dwgs.') || text.startsWith('Cmts.')) return 'user'
  if (text === 'via') return 'via'
  return 'other'
}

export function isCopperLayerName(name) {
  return kindOfLayerName(name) === 'copper'
}

export function isSilkLayerName(name) {
  return kindOfLayerName(name) === 'silkscreen'
}

export function layerColor(name, kind) {
  const text = String(name || '')
  if (COPPER_COLORS[text]) return COPPER_COLORS[text]
  const inner = /^In(\d+)\.Cu$/i.exec(text)
  if (inner) {
    const index = (Number(inner[1]) - 1) % INNER_COPPER.length
    return INNER_COPPER[index < 0 ? 0 : index]
  }
  if (text === 'Edge.Cuts') return EDGE_COLOR
  if (text === 'F.SilkS' || text === 'B.SilkS' || text === 'F.Silkscreen' || text === 'B.Silkscreen') return SILK_COLOR
  if (text === 'F.Mask' || text === 'B.Mask') return '#6f8f5a'
  if (text === 'F.Paste' || text === 'B.Paste') return '#b8a06a'
  if (text === 'F.Fab' || text === 'B.Fab') return '#8c98a8'
  if (text === 'F.CrtYd' || text === 'B.CrtYd') return '#5f6b7c'
  if (text.startsWith('Dwgs.') || text.startsWith('Cmts.') || text.startsWith('User.')) return '#9aa4b2'
  if (kind === 'copper') return COPPER_COLORS['F.Cu']
  if (kind === 'silkscreen') return SILK_COLOR
  if (kind === 'edge') return EDGE_COLOR
  if (kind === 'soldermask') return '#6f8f5a'
  if (kind === 'paste') return '#b8a06a'
  if (kind === 'fab') return '#8c98a8'
  if (kind === 'courtyard') return '#5f6b7c'
  return '#9aa4b2'
}

/** 铜层从顶层到底层的排序权重：F.Cu → In1..InN → B.Cu。 */
export function copperLayerRank(name) {
  const text = String(name || '')
  if (text === 'F.Cu') return 0
  if (text === 'B.Cu') return 1000000
  const inner = /^In(\d+)\.Cu$/i.exec(text)
  if (inner) return Number(inner[1]) || 500000
  return 500000
}

export function sortCopperLayerNames(names) {
  const unique = []
  for (const name of names || []) {
    const text = String(name || '')
    if (!isCopperLayerName(text) || unique.includes(text)) continue
    unique.push(text)
  }
  return unique.sort((left, right) => copperLayerRank(left) - copperLayerRank(right))
}

/** 图层在 3D 图层列表中的短名；铜层用 F.Cu / In1.Cu / B.Cu，丝印保留原始层名。 */
export function layerDisplayName(name) {
  const text = String(name || '')
  if (text === 'F.Cu') return 'F.Cu · 顶层铜'
  if (text === 'B.Cu') return 'B.Cu · 底层铜'
  const inner = /^In(\d+)\.Cu$/i.exec(text)
  if (inner) return text + ' · 内层 ' + inner[1]
  if (text === 'F.SilkS' || text === 'F.Silkscreen') return text + ' · 顶层丝印'
  if (text === 'B.SilkS' || text === 'B.Silkscreen') return text + ' · 底层丝印'
  return text || '未命名层'
}
