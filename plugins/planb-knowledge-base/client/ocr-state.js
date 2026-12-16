/**
 * OCR 展示口径：区分“OCR 不可用 / 关闭”与“OCR 已执行但没识别到文字”，
 * 历史数据没有 ocrState 时按 ocrReason 文本兜底判断。
 */

const UNAVAILABLE_REASON = /没有可 import|OCR 不可用|OCR 已在插件设置里关闭|OCR 模块未加载|找不到 OCR 脚本/

export function ocrStateOf(meta) {
  if (!meta) return 'none'
  if (meta.ocr) return 'done'
  if (typeof meta.ocrState === 'string' && meta.ocrState) return meta.ocrState
  const reason = typeof meta.ocrReason === 'string' ? meta.ocrReason : ''
  if (!reason) return 'none'
  if (UNAVAILABLE_REASON.test(reason)) return 'unavailable'
  if (reason.indexOf('未识别到文字') >= 0) return 'empty'
  return 'error'
}

export function ocrMetaField(meta, withPages) {
  const state = ocrStateOf(meta)
  if (state === 'done') {
    const suffix = withPages ? '，' + (meta.ocr.pages || 1) + ' 页' : ''
    return ['OCR 识别', (meta.ocr.chars || 0) + ' 字（' + (meta.ocr.engine || 'macOS Vision') + suffix + '）']
  }
  if (state === 'empty') return ['OCR 未识别到文字', meta.ocrReason || '已执行 OCR，未识别到文字']
  if (state === 'unavailable') return ['OCR 不可用', meta.ocrReason || 'OCR 不可用']
  if (state === 'error') return ['OCR 失败', meta.ocrReason || 'OCR 执行失败']
  if (state === 'disabled') return ['OCR', '已在插件设置里关闭']
  return []
}

export function ocrNotice(meta) {
  const state = ocrStateOf(meta)
  if (state === 'done') return '已用 ' + (meta.ocr.engine || 'macOS Vision') + ' OCR 识别 ' + (meta.ocr.chars || 0) + ' 字，图里的文字已进入检索；识别有误差，尺寸与材料以原图为准。'
  if (state === 'unavailable') return 'OCR 不可用，图片文字还没有进入检索：' + (meta.ocrReason || '未找到可用的 OCR 环境') + '。可以按文件名检索；装好依赖并重新训练后即可识别图里的文字。'
  if (state === 'error') return 'OCR 识别失败，图片文字还没有进入检索：' + (meta.ocrReason || 'OCR 执行失败') + '。可以按文件名检索；修复后重新训练即可识别。'
  if (state === 'empty') return '图片已做 OCR，但没有识别到文字；可能是纯图形/3D 渲染图，或文字过小、过模糊。可以按文件名检索，或补充同名 DXF/PDF 图纸。'
  if (state === 'disabled') return 'OCR 已在插件设置里关闭，图片文字还没有进入检索；开启 OCR 后重新训练即可识别。'
  return '图片已收录尺寸与元数据；图里的文字需要 OCR 可用才会进入检索。'
}
