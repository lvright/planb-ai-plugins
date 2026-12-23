/**
 * 行操作「更多」弹层的定位计算：固定定位到视口，自动避开右缘与底部。
 *
 * 弹层通过 Portal 挂到 .erp-root，脱离表格粘性操作列与横向滚动容器；
 * 本函数只做几何计算，供组件与 Node 验收共用。
 */
export const ROW_MENU_ITEM_HEIGHT = 32
export const ROW_MENU_CHROME = 14
export const ROW_MENU_MAX_HEIGHT = 420

export function rowMenuPositionOf(trigger, count, view) {
  const rect = trigger && typeof trigger === 'object' ? trigger : {}
  const viewWidth = Number(view && view.width) || 1200
  const viewHeight = Number(view && view.height) || 800
  const items = Math.max(0, Number(count) || 0)
  const width = Math.max(140, Math.min(176, viewWidth - 16))
  const height = Math.min(ROW_MENU_MAX_HEIGHT, items * ROW_MENU_ITEM_HEIGHT + ROW_MENU_CHROME)
  const rectLeft = Number(rect.left) || 0
  const rectTop = Number(rect.top) || 0
  const rectWidth = Number(rect.width) || 0
  const rectHeight = Number(rect.height) || 0
  const right = Number.isFinite(Number(rect.right)) ? Number(rect.right) : rectLeft + rectWidth
  const bottom = Number.isFinite(Number(rect.bottom)) ? Number(rect.bottom) : rectTop + rectHeight
  const left = Math.max(8, Math.min(right - width, viewWidth - width - 8))
  const below = bottom + 4
  const top = below + height > viewHeight - 8
    ? Math.max(8, rectTop - height - 4)
    : below
  return { left, top, width, height }
}
