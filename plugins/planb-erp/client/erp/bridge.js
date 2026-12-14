/**
 * 渲染层原生能力桥：文件选择、在文件夹中显示。
 *
 * 插件不直接触碰 Electron API；宿主暴露的 window.__PLANB__ 在网页演示环境可能不存在，
 * 所有能力都按可选处理，缺失时页面回退为手动输入路径。
 */
export function bridgeOf() {
  return typeof window !== 'undefined' ? window.__PLANB__ || null : null
}

export async function pickFile() {
  const bridge = bridgeOf()
  const fn = bridge && bridge.preview && bridge.preview.pickFile
  if (typeof fn !== 'function') return null
  try {
    return await bridge.preview.pickFile()
  } catch (error) {
    return null
  }
}

export async function showItemInFolder(path) {
  const bridge = bridgeOf()
  const fn = bridge && bridge.shell && bridge.shell.showItemInFolder
  if (typeof fn !== 'function' || !path) return false
  try {
    await bridge.shell.showItemInFolder(path)
    return true
  } catch (error) {
    return false
  }
}

export function baseNameOf(path) {
  const parts = String(path || '').split(/[\\/]/).filter(Boolean)
  return parts.length ? parts[parts.length - 1] : ''
}

export function dirNameOf(path) {
  const text = String(path || '')
  const index = Math.max(text.lastIndexOf('/'), text.lastIndexOf('\\'))
  if (index <= 0) return ''
  return text.slice(0, index)
}

export function bridgeAvailable() {
  const bridge = bridgeOf()
  return Boolean(bridge && bridge.preview && typeof bridge.preview.pickFile === 'function')
}
