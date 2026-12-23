import {
  addSlideImage, addSlideLine, addSlideShape, addSlideTextBox, getPresetGeometry,
  getShapeImageIntrinsicSize, inches, setShapeDescription, setShapeFill, setShapeImageCrop,
  setShapeImageOpacity, setShapeNoFill, setShapeNoStroke, setShapeParagraphs,
  setShapeRotation, setShapeStroke, setShapeStrokeArrow, setShapeTextAnchor,
  setShapeTextAutoFit, setShapeTextMargins,
} from '@office-kit/pptx'
import { fitSize } from './layout.js'

function checkNumber(value, min, max, name) {
  if (!Number.isFinite(value) || value < min || value > max) throw new Error(name + ' 应为 ' + min + ' 至 ' + max + ' 的数字')
  return value
}

function color(value) {
  if (typeof value !== 'string' || !/^#?[a-f\d]{6}$/i.test(value)) throw new Error('颜色应为六位十六进制色值：' + value)
  return '#' + value.slice(-6)
}

// 仅在文字颜色未指定时自动选择前景色，透明填充按画布背景混合后判断。
function foreground(theme, fill, opacity) {
  const base = color(theme.canvas)
  const luminance = [0.2126, 0.7152, 0.0722].reduce((sum, weight, i) => {
    const channel = (hex) => parseInt(hex.slice(1 + 2 * i, 3 + 2 * i), 16)
    const v = (channel(fill) * opacity + channel(base) * (1 - opacity)) / 255
    return sum + weight * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
  }, 0)
  return luminance > 0.179 ? '#000000' : '#FFFFFF'
}

function drawText(ctx, el, shape, box, fill, opacity) {
  const parts = el.runs ?? [el.text ?? '']
  if (!Array.isArray(parts)) throw new Error('runs 应为数组')
  const align = el.align ?? (el.type === 'shape' ? 'center' : 'left')
  const anchor = el.anchor ?? 'center'
  if (!['left', 'center', 'right', 'justify'].includes(align)) throw new Error('无效的文字对齐方式：' + align)
  if (!['top', 'center', 'bottom'].includes(anchor)) throw new Error('无效的文字垂直位置：' + anchor)
  const ink = fill ? foreground(ctx.theme, fill, opacity) : ctx.theme.ink
  let largest = 0
  const runs = parts.map((part) => {
    const run = typeof part === 'string' ? { text: part } : part
    if (typeof run?.text !== 'string') throw new Error('文字内容须为字符串，runs 条目可用 {text, color, size, bold, italic, font}')
    const font = run.font ?? el.font
    if (font != null && (typeof font !== 'string' || !font.trim())) throw new Error('font 需要有效字体名')
    const size = checkNumber(run.size ?? el.size ?? 18, 1, 400, '字号')
    largest = Math.max(largest, size)
    const format = {
      font: font || 'Arial', fontEastAsian: font || ctx.font, size,
      color: color(run.color ?? el.color ?? ink),
      bold: run.bold ?? el.bold ?? false, italic: run.italic ?? el.italic ?? false,
    }
    if (el.type === 'text' && opacity < 1) format.colorTransforms = [{ kind: 'alpha', value: opacity }]
    return { text: run.text, format }
  })
  const content = runs.map((run) => run.text).join('')
  if (!content.trim()) {
    if (el.type === 'text') throw new Error('文本框需要 text 或非空的 runs')
    return
  }
  // 所有片段等比缩放，保留局部强调的字号差异。
  const ratio = fitSize(content, box.w, box.h, largest) / largest
  for (const { format } of runs) format.size = Math.max(1, format.size * ratio)
  setShapeParagraphs(shape, [{ align, runs }])
  setShapeTextAnchor(shape, anchor)
  setShapeTextMargins(shape, { left: 0, right: 0, top: 0, bottom: 0 })
  setShapeTextAutoFit(shape, 'normal')
}

function picture(ctx, el, bounds, opacity) {
  const fit = el.fit ?? 'contain'
  if (!['contain', 'cover'].includes(fit)) throw new Error('图片 fit 仅支持 contain 或 cover')
  if (typeof el.image !== 'string' || !el.image.trim() || typeof ctx.readImage !== 'function') {
    throw new Error('图片需要工作区内的 PNG 或 JPEG 文件路径 image')
  }
  const bytes = ctx.readImage(el.image)
  const shape = addSlideImage(ctx.slide, bytes, { ...bounds, fit: fit === 'cover' ? 'fill' : 'contain' })
  if (fit === 'cover') {
    // 在原图较长的一轴上等量裁去两端，保留原始媒体供后续调整。
    const size = getShapeImageIntrinsicSize(shape)
    if (!(size?.width > 0 && size.height > 0)) throw new Error('无法读取图片的原始尺寸')
    const ratio = size.width * bounds.h / (size.height * bounds.w)
    const crop = (1 - Math.min(ratio, 1 / ratio)) / 2
    if (crop > 0) setShapeImageCrop(shape, ratio > 1 ? { left: crop, right: crop } : { top: crop, bottom: crop })
  }
  setShapeDescription(shape, String(el.alt || el.name || el.image.split(/[\\/]/).pop()))
  if (opacity < 1) setShapeImageOpacity(shape, opacity)
  return shape
}

function connector(ctx, el, bounds, opacity) {
  const { x, y, w, h, name } = bounds
  const arrow = el.arrow ?? false
  if (![true, false, 'start', 'end', 'both', 'none'].includes(arrow)) throw new Error('无效的箭头方向：' + arrow)
  const shape = addSlideLine(ctx.slide, {
    from: { x, y: el.flipY ? y + h : y }, to: { x: x + w, y: el.flipY ? y : y + h }, name,
    color: color(el.stroke ?? el.color ?? ctx.theme.accent),
    widthEmu: Math.round(12700 * checkNumber(el.strokeWidth ?? 1.5, 0.01, 1584, '线宽')),
  })
  if (opacity < 1) setShapeStroke(shape, { opacity })
  if (arrow === 'start' || arrow === 'both') setShapeStrokeArrow(shape, 'head', { type: 'triangle' })
  if (arrow === true || arrow === 'end' || arrow === 'both') setShapeStrokeArrow(shape, 'tail', { type: 'triangle' })
  return shape
}

export function drawElement(ctx, el, box) {
  const { x, y, w, h } = box
  const empty = el.type === 'line' ? w === 0 && h === 0 : w === 0 || h === 0
  if (![x, y, w, h].every(Number.isFinite) || w < 0 || h < 0 || empty) {
    throw new Error('元素位置或尺寸无效')
  }
  const bounds = { x: inches(x), y: inches(y), w: inches(w), h: inches(h), name: el.name }
  const opacity = checkNumber(el.opacity ?? 1, 0, 1, '不透明度')
  let shape
  if (el.type === 'image') shape = picture(ctx, el, bounds, opacity)
  else if (el.type === 'line') shape = connector(ctx, el, bounds, opacity)
  else {
    const isShape = el.type === 'shape'
    let textBox = box
    if (isShape) {
      const preset = el.preset ?? 'rect'
      const geometry = typeof preset === 'string' && getPresetGeometry(preset, bounds)
      if (!geometry) throw new Error('未知的原生形状：' + preset)
      shape = addSlideShape(ctx.slide, { ...bounds, preset, text: '' })
      const rect = geometry.textRect
      if (rect && rect.r > rect.l && rect.b > rect.t) {
        textBox = { w: (rect.r - rect.l) / inches(1), h: (rect.b - rect.t) / inches(1) }
      }
    } else if (el.type === 'text') shape = addSlideTextBox(ctx.slide, { ...bounds, text: '' })
    else throw new Error('未知的画布元素：' + el.type)
    const fill = el.fill ?? (isShape ? ctx.theme.accent : 'none')
    const background = fill === 'none' ? null : color(fill)
    if (background) setShapeFill(shape, { color: background, opacity })
    else setShapeNoFill(shape)
    drawText(ctx, el, shape, textBox, background, opacity)
  }
  if (el.type !== 'line') {
    if (el.stroke && el.stroke !== 'none' && el.strokeWidth !== 0) {
      const widthEmu = Math.round(12700 * checkNumber(el.strokeWidth ?? 1, 0.01, 1584, '描边宽度'))
      setShapeStroke(shape, { color: color(el.stroke), widthEmu, opacity })
    } else setShapeNoStroke(shape)
  }
  if (el.rotation != null) setShapeRotation(shape, checkNumber(el.rotation, -360, 360, '旋转角度'))
  return shape
}
