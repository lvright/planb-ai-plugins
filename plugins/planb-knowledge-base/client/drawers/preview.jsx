import React, { useEffect, useMemo, useState } from 'react'
import { kb, openInAppPreview, appPreviewSupported } from '../api.js'
import { Button, Drawer, Empty, Icon, Modal, Tag, formatBytes, formatTime } from '../ui.jsx'
import { ocrMetaField } from '../ocr-state.js'

/** 可以交给 App 右侧查看器的文件类型；DWG 依赖宿主的同名 DXF/PDF 关联能力。 */
const PREVIEWABLE = new Set(['dxf', 'dwg', 'step', 'stp', 'iges', 'igs', 'stl', 'svg', 'pdf', 'png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp'])
/** 由 App 里已安装的 PCB / PLC / 代码查看器接手的类型（知识库不生成内嵌图）。 */
const APP_PREVIEWABLE = new Set(['plc', 'plcproj', 'kicad_pro', 'kicad_pcb', 'kicad_sch', 'eprj3', 'esch2', 'epcb2', 'st', 'il'])

function appPreviewLabel(ext) {
  if (ext === 'pdf') return 'PDF 预览'
  if (ext === 'plc' || ext === 'plcproj') return 'PLC 工作台'
  if (['kicad_pro', 'kicad_pcb', 'kicad_sch', 'eprj3', 'esch2', 'epcb2'].includes(ext)) return 'PCB 工作台'
  if (ext === 'st' || ext === 'il') return '代码预览'
  return '图纸预览'
}

const PART_LABELS = {
  overview: '图纸概况',
  title: '标题栏',
  geometry: '几何轮廓',
  holes: '孔位',
  dimension: '尺寸公差',
  layer: '图层图块',
  process: '工艺路线',
  tech: '技术要求',
  text: '图纸文字',
  model: '模型结构',
  parts: '零件清单',
  image: '图片概况',
  product: '产品与零件',
  siblings: '同目录图纸',
  'image-text': '识别文字',
  product: '产品与零件',
  siblings: '同目录图纸',
  ocr: 'OCR 说明',
  boundary: '解析边界',
  related: '同名文件',
  interpret: '图纸类型',
  meta: '文件信息',
  ai: 'AI 解析',
  features: '加工特征',
  pcb: 'PCB / EDA 概况',
  'pcb-parts': 'PCB 器件',
  'pcb-nets': 'PCB 网络',
  'pcb-stackup': 'PCB 叠层',
  'pcb-routing': 'PCB 布线',
  'pcb-text': 'PCB 文字',
}

const FEATURE_LABELS = { hole: '孔', pocket: '口袋/槽', step: '台阶', passage: '通道', chamfer: '倒角', fillet: '圆角' }

function featureSizeText(item) {
  const parts = []
  if (item.diameterMm !== undefined && item.diameterMm !== null) parts.push('Φ' + item.diameterMm + ' mm')
  if (item.depthMm !== undefined && item.depthMm !== null) parts.push('深 ' + item.depthMm + ' mm')
  return parts.join('，') || '—'
}
import { Markdown } from '../markdown.jsx'

/** 实体类型的中文说明，图纸结构表里用。 */
const ENTITY_HINTS = {
  LINE: '直线段，构成外轮廓、中心线与折断线',
  LWPOLYLINE: '多段线，通常是一段连续轮廓',
  POLYLINE: '多段线（旧版格式）',
  CIRCLE: '圆，常见于孔位、圆角、定位圆',
  ARC: '圆弧，常见于圆角与回转特征',
  TEXT: '单行文字，标题栏与技术要求',
  MTEXT: '多行文字，技术要求说明',
  DIMENSION: '尺寸标注',
  INSERT: '图块引用，对应零件或标准件',
  HATCH: '填充，表示剖面或封闭区域',
  ATTDEF: '图块属性定义',
  ATTRIB: '图块属性值',
  SPLINE: '样条曲线',
  ELLIPSE: '椭圆',
  POINT: '点',
  SOLID: '实体填充块',
  LEADER: '引线，指引标注',
  MLEADER: '多重引线',
}

const ENTITY_LABELS = {
  LINE: '直线',
  LWPOLYLINE: '多段线',
  POLYLINE: '多段线',
  CIRCLE: '圆',
  ARC: '圆弧',
  TEXT: '文字',
  MTEXT: '多行文字',
  DIMENSION: '尺寸标注',
  INSERT: '图块引用',
  HATCH: '填充',
  ATTDEF: '属性定义',
  ATTRIB: '属性值',
  SPLINE: '样条',
  ELLIPSE: '椭圆',
  POINT: '点',
  SOLID: '实体',
  LEADER: '引线',
  MLEADER: '引线',
}

const KIND_ICON = { drawing: 'drawing', image: 'image', doc: 'file' }

function stripExt(name, ext) {
  const suffix = '.' + String(ext || '').toLowerCase()
  const value = String(name || '')
  if (suffix.length > 1 && value.toLowerCase().endsWith(suffix)) return value.slice(0, -suffix.length)
  return value
}

/**
 * 文件预览抽屉：展示文件本身（图纸信息 + 图形结构 + 正文），
 * 与「分段抽屉」（行点击）是两套独立组件，互不干扰。
 */
export function PreviewDrawer({ open, datasetId, filePath, onClose, onNotify, onChanged }) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [renaming, setRenaming] = useState(false)
  const [nameDraft, setNameDraft] = useState('')
  const [savingName, setSavingName] = useState(false)
  const [openingPreview, setOpeningPreview] = useState(false)
  const [previewFailed, setPreviewFailed] = useState(false)

  useEffect(() => {
    if (!open || !filePath) {
      setData(null)
      setError('')
      return undefined
    }
    let alive = true
    setLoading(true)
    setPreviewFailed(false)
    setError('')
    kb.file(datasetId, filePath)
      .then((result) => { if (alive) setData(result) })
      .catch((loadError) => { if (alive) setError(loadError.message) })
      .finally(() => { if (alive) setLoading(false) })
    return () => { alive = false }
  }, [open, datasetId, filePath])

  const file = data && data.file

  const recognition = (file && file.meta && file.meta.recognition) || null
  const ai = (file && file.meta && file.meta.ai) || null
  const modelGeometry = (file && file.meta && file.meta.modelGeometry) || null
  const hasRecognition = Boolean(recognition && (
    recognition.product || recognition.drawingNo || recognition.size
    || (recognition.parts && recognition.parts.length)
    || (recognition.materials && recognition.materials.length)
    || (recognition.dimensions && recognition.dimensions.length)
    || (recognition.related && recognition.related.length)
  ))

  const rows = useMemo(() => {
    const meta = (file && file.meta) || {}
    const fields = meta.titleFields || {}
    const out = []
    const push = (label, value) => {
      const text = value === undefined || value === null ? '' : String(value).trim()
      if (text) out.push([label, text])
    }
    if (!file) return out
    const rec = meta.recognition
    if (rec) {
      if (rec.product) push('识别产品', rec.product)
      if (rec.drawingNo) push('识别图号', rec.drawingNo)
      if (rec.materials && rec.materials.length) push('识别材料', rec.materials.join('、'))
      if (rec.parts && rec.parts.length) push('识别零件', rec.parts.slice(0, 12).join('、') + (rec.parts.length > 12 ? ' 等 ' + rec.parts.length + ' 个' : ''))
      if (rec.size) push('外形尺寸', rec.size)
      if (rec.dimensions && rec.dimensions.length) push('关键尺寸', rec.dimensions.slice(0, 10).join('、') + (rec.dimensions.length > 10 ? ' …' : ''))
      if (rec.confidence) push('识别置信度', rec.confidence === 'high' ? '高' : rec.confidence === 'medium' ? '中' : '低')
    }
    if (file.kind === 'drawing') {
      push('零件/图名', fields.partName)
      push('图号', fields.partNo)
      push('材料', fields.material)
      push('比例', fields.scale)
      push('图幅', fields.sheet || meta.size)
      push('外包尺寸', meta.sizeMm)
      push('单位', meta.units)
      push('图层数', meta.layerCount)
      push('文字实体', meta.textCount)
      const geometry = meta.modelGeometry
      if (geometry && typeof geometry === 'object') {
        if (Array.isArray(geometry.bboxMm) && geometry.bboxMm.length === 3) push('模型外包尺寸', geometry.bboxMm.join(' × ') + ' mm')
        if (geometry.volumeMm3 !== undefined) push('模型体积', geometry.volumeMm3 + ' mm³')
        if (geometry.areaMm2 !== undefined) push('模型表面积', geometry.areaMm2 + ' mm²')
        if (geometry.solidCount !== undefined) push('拓扑数量', '实体 ' + geometry.solidCount + ' / 壳 ' + geometry.shellCount + ' / 面 ' + geometry.faceCount + ' / 边 ' + geometry.edgeCount)
        if (geometry.surfaceTypes && Object.keys(geometry.surfaceTypes).length) push('曲面类型', Object.entries(geometry.surfaceTypes).map(([key, value]) => key + ' ' + value).join('、'))
        if (Array.isArray(geometry.holes) && geometry.holes.length) push('孔候选', geometry.holes.map((item) => 'Φ' + item.diameterMm + ' × ' + item.count).join('、'))
      }
      if (meta.interpretation && meta.interpretation.kind) push('图纸类型', meta.interpretation.kind)
      if (meta.blocks && meta.blocks.length) push('图块', meta.blocks.slice(0, 8).join('、'))
    } else if (file.kind === 'image') {
      push('像素尺寸', meta.dimensions)
      push('格式', meta.format)
      const ocrField = ocrMetaField(meta)
      if (ocrField.length) push(ocrField[0], ocrField[1])
    } else {
      push('标题', meta.title)
      push('页数', meta.pages)
      push('工作表', meta.sheets)
      push('段落', meta.paragraphs)
      const ocrField = ocrMetaField(meta, true)
      if (ocrField.length) push(ocrField[0], ocrField[1])
    }
    if (meta.pcb && typeof meta.pcb === 'object') {
      const pcb = meta.pcb
      if (pcb.format) push('工程格式', pcb.format)
      if (pcb.title) push('工程 / 板名', pcb.title)
      if (pcb.copperLayerCount) push('铜层数', pcb.copperLayerCount)
      if (pcb.thicknessMm !== undefined && pcb.thicknessMm !== null) push('板厚', pcb.thicknessMm + ' mm')
      if (Array.isArray(pcb.bboxMm)) push('板框尺寸', pcb.bboxMm.join(' × ') + ' mm')
      else if (pcb.sizeMm) push('板框尺寸', pcb.sizeMm)
      if (pcb.footprintCount !== undefined) push('器件数', pcb.footprintCount)
      else if (pcb.componentCount !== undefined) push('器件数', pcb.componentCount)
      if (pcb.netCount !== undefined) push('网络数', pcb.netCount)
      if (pcb.padCount !== undefined) push('焊盘数', pcb.padCount)
      if (pcb.segmentCount !== undefined) push('走线段数', pcb.segmentCount)
      if (pcb.viaCount !== undefined) push('过孔数', pcb.viaCount)
      if (pcb.holeCount !== undefined) push('钻孔数', pcb.holeCount)
      if (pcb.layerCount !== undefined && !pcb.copperLayerCount) push('层数', pcb.layerCount)
    }
    if (meta.program && typeof meta.program === 'object') {
      const program = meta.program
      if (program.category) push('程序类别', program.category === 'plc' ? 'PLC' : 'CNC')
      if (program.language) push('语言 / 格式', program.language)
      if (program.programName) push('程序名', program.programName)
      if (program.programNumber) push('程序号', program.programNumber)
      if (program.controller) push('控制器', program.controller)
      if (Array.isArray(program.tools) && program.tools.length) push('刀具', program.tools.slice(0, 30).join('、'))
      if (Array.isArray(program.workOffsets) && program.workOffsets.length) push('工件坐标系', program.workOffsets.join('、'))
      if (Array.isArray(program.feedRates) && program.feedRates.length) push('进给 F', program.feedRates.slice(0, 20).join('、'))
      if (Array.isArray(program.spindleSpeeds) && program.spindleSpeeds.length) push('主轴转速 S', program.spindleSpeeds.slice(0, 20).join('、'))
      if (program.ioCount !== undefined) push('IO 点', program.ioCount)
      if (program.rungCount !== undefined) push('梯形图支路', program.rungCount)
    }
    return out
  }, [file])

  const entities = useMemo(() => {
    const meta = (file && file.meta) || {}
    return Array.isArray(meta.entities) ? meta.entities.slice(0, 12) : []
  }, [file])

  const layers = useMemo(() => {
    const meta = (file && file.meta) || {}
    return Array.isArray(meta.layerStats) ? meta.layerStats.slice(0, 10) : []
  }, [file])

  const chunks = useMemo(() => {
    const list = (data && data.chunks) || []
    return list.slice().sort((a, b) => a.index - b.index)
  }, [data])

  const fullText = useMemo(() => {
    return chunks.map((item) => String(item.text || '')).filter(Boolean).join('\n\n')
  }, [chunks])

  async function openPreviewInApp() {
    if (!file || !file.abs) {
      if (onNotify) onNotify('拿不到文件的绝对路径，无法在右侧预览', 'error')
      return
    }
    setOpeningPreview(true)
    const opened = await openInAppPreview(file.abs)
    setOpeningPreview(false)
    if (!opened && onNotify) onNotify('当前环境不支持右侧图纸预览，可用「打开所在位置」交给系统程序打开', 'info')
  }

  function reveal() {
    const api = typeof window !== 'undefined' ? window.planb : null
    if (!api || !api.shell || typeof api.shell.showItemInFolder !== 'function') {
      if (onNotify) onNotify('当前环境不支持打开文件位置', 'error')
      return
    }
    if (!file || !file.abs) {
      if (onNotify) onNotify('拿不到文件的绝对路径', 'error')
      return
    }
    api.shell.showItemInFolder(file.abs)
  }

  async function submitRename() {
    setSavingName(true)
    try {
      const result = await kb.renameFile(datasetId, filePath, nameDraft)
      setRenaming(false)
      if (onNotify) onNotify(result.unchanged ? '文件名没有变化' : '已重命名为 ' + result.name)
      if (onChanged) onChanged()
      onClose()
    } catch (renameError) {
      if (onNotify) onNotify(renameError.message, 'error')
    } finally {
      setSavingName(false)
    }
  }

  return (
    <>
      <Drawer
        open={open}
        onClose={onClose}
        title="文件预览"
        subtitle={filePath}
        subtitlePath
        width={660}
        footer={(
          <>
            <span className="fkb-muted">
              {file ? file.ext.toUpperCase() + ' · ' + formatBytes(file.size) : ''}
            </span>
            <span className="fkb-row">
              {file && (PREVIEWABLE.has(file.ext) || APP_PREVIEWABLE.has(file.ext)) && appPreviewSupported() ? (
                <Button variant="primary" icon="eye" onClick={openPreviewInApp} disabled={openingPreview || !file.abs}>
                  {openingPreview ? '打开中…' : file.kind === 'image' ? '图片预览' : appPreviewLabel(file.ext)}
                </Button>
              ) : null}
              <Button icon="external" onClick={reveal} disabled={!file || !file.abs}>打开所在位置</Button>
              <Button
                icon="pencil"
                disabled={!file}
                onClick={() => { setNameDraft(file ? stripExt(file.name, file.ext) : ''); setRenaming(true) }}
              >
                重命名
              </Button>
              <Button onClick={onClose}>关闭</Button>
            </span>
          </>
        )}
      >
        {loading ? (
          <div className="fkb-skel-list">{[0, 1, 2].map((key) => <div key={key} className="fkb-skel fkb-shimmer" />)}</div>
        ) : error ? (
          <div className="fkb-error"><Icon name="alert" size={15} /><span>{error}</span></div>
        ) : file ? (
          <div className="fkb-pv">
            <div className="fkb-pv-head">
              <span className="fkb-pv-name">
                <Icon name={KIND_ICON[file.kind] || 'file'} size={15} />
                <strong>{file.name}</strong>
              </span>
              <span className="fkb-pv-badges">
                <Tag tone={file.kind === 'drawing' ? 'drawing' : 'doc'}>{file.ext.toUpperCase()}</Tag>
                <span className="fkb-muted">{formatTime(file.mtime)}</span>
              </span>
            </div>

            {file.note ? (
              <div className="fkb-notice"><Icon name="info" size={15} /><span>{file.note}</span></div>
            ) : null}

            {file && PREVIEWABLE.has(file.ext) ? (
              <div className="fkb-pv-figure">
                {previewFailed ? (
                  <div className="fkb-pv-figure-error">
                    <Icon name="image" size={18} />
                    <span>这个格式暂时生成不了内嵌预览，可点下面的「在右侧打开」用交互查看器打开。</span>
                  </div>
                ) : (
                  <img
                    className="fkb-pv-img"
                    src={kb.previewUrl(datasetId, file.path)}
                    alt={file.name + ' 预览'}
                    loading="lazy"
                    onError={() => setPreviewFailed(true)}
                  />
                )}
                <div className="fkb-pv-figure-note">
                  <span>{file.ext === 'dxf' ? 'DXF 自动生成的平面预览' : file.ext === 'pdf' ? 'PDF 第一页预览' : file.kind === 'image' ? '图片预览' : file.ext === 'stl' ? 'STL 网格预览' : file.ext === 'step' || file.ext === 'stp' ? 'STEP 模型预览' : file.ext === 'iges' || file.ext === 'igs' ? 'IGES 模型预览' : '文件预览'}</span>
                  {file.meta && file.meta.recognition && file.meta.recognition.confidence === 'low' ? <em>识别置信度低</em> : null}
                </div>
              </div>
            ) : null}

            {ai ? (
              <div className="fkb-pv-card">
                <div className="fkb-pv-card-title">AI 内容分析</div>
                <div className="fkb-pv-recog">
                  {ai.documentType ? <div className="fkb-pv-recog-main"><span>资料类型</span><strong>{ai.documentType}</strong></div> : null}
                  {ai.graphicType ? <div className="fkb-pv-recog-main"><span>图形类型</span><strong>{ai.graphicType}</strong></div> : null}
                  {ai.visualSummary ? <div className="fkb-pv-recog-main"><span>画面描述</span><strong>{ai.visualSummary}</strong></div> : null}
                  {typeof ai.isManufacturing === 'boolean' ? (
                    <div className="fkb-pv-recog-main"><span>制造资料</span><strong>{ai.isManufacturing ? '是' : '否'}</strong></div>
                  ) : null}
                  {ai.summary ? <div className="fkb-pv-recog-main"><span>内容摘要</span><strong>{ai.summary}</strong></div> : null}
                  {ai.process && ai.process.length ? (
                    <div className="fkb-pv-tags"><span>工艺/工序</span><div>{ai.process.map((item) => <Tag key={item} tone="doc">{item}</Tag>)}</div></div>
                  ) : null}
                  {ai.features && ai.features.length ? (
                    <div className="fkb-pv-tags"><span>结构/特征</span><div>{ai.features.map((item) => <Tag key={item} tone="doc">{item}</Tag>)}</div></div>
                  ) : null}
                  {ai.notes && ai.notes.length ? (
                    <div className="fkb-pv-tags"><span>说明</span><div>{ai.notes.map((item) => <Tag key={item} tone="warn">{item}</Tag>)}</div></div>
                  ) : null}
                  <div className="fkb-pv-recog-main"><span>解析置信度</span><strong>{ai.confidence === 'high' ? '高' : ai.confidence === 'medium' ? '中' : '低'}</strong></div>
                </div>
              </div>
            ) : null}

            {hasRecognition ? (
              <div className="fkb-pv-card">
                <div className="fkb-pv-card-title">{file.kind === 'drawing' || file.kind === 'image' || file.ext === 'pdf' ? '图纸识别：产品 / 零件 / 尺寸' : '内容识别'}</div>
                <div className="fkb-pv-recog">
                  {recognition.product ? <div className="fkb-pv-recog-main"><span>产品/图名</span><strong>{recognition.product}</strong></div> : null}
                  {recognition.drawingNo ? <div className="fkb-pv-recog-main"><span>图号/料号</span><strong>{recognition.drawingNo}</strong></div> : null}
                  {recognition.size ? <div className="fkb-pv-recog-main"><span>外形尺寸</span><strong>{recognition.size}</strong></div> : null}
                  {recognition.parts && recognition.parts.length ? (
                    <div className="fkb-pv-tags"><span>零件</span><div>{recognition.parts.slice(0, 24).map((item) => <Tag key={item} tone="doc">{item}</Tag>)}</div></div>
                  ) : null}
                  {recognition.materials && recognition.materials.length ? (
                    <div className="fkb-pv-tags"><span>材料</span><div>{recognition.materials.map((item) => <Tag key={item} tone="drawing">{item}</Tag>)}</div></div>
                  ) : null}
                  {recognition.dimensions && recognition.dimensions.length ? (
                    <div className="fkb-pv-tags"><span>尺寸</span><div>{recognition.dimensions.slice(0, 30).map((item) => <Tag key={item} tone="doc">{item}</Tag>)}</div></div>
                  ) : null}
                  {recognition.related && recognition.related.length ? (
                    <div className="fkb-pv-tags"><span>同目录相关</span><div>{recognition.related.slice(0, 16).map((item) => <Tag key={item} tone="doc">{item}</Tag>)}</div></div>
                  ) : null}
                </div>
              </div>
            ) : null}

            {modelGeometry && (Array.isArray(modelGeometry.features) || modelGeometry.featureCounts) ? (
              <div className="fkb-pv-card">
                <div className="fkb-pv-card-title">加工特征清单（OCP 几何规则识别）</div>
                <div className="fkb-pv-recog">
                  {modelGeometry.featureCounts && Object.keys(modelGeometry.featureCounts).length ? (
                    <div className="fkb-pv-recog-main"><span>特征统计</span><strong>{Object.entries(modelGeometry.featureCounts).map(([key, count]) => (FEATURE_LABELS[key] || key) + ' ' + count + ' 个').join('、')}</strong></div>
                  ) : null}
                  {modelGeometry.featureWarnings && modelGeometry.featureWarnings.length ? (
                    <div className="fkb-pv-recog-main"><span>识别说明</span><strong>{modelGeometry.featureWarnings.slice(0, 4).join('；')}</strong></div>
                  ) : null}
                </div>
                {Array.isArray(modelGeometry.features) && modelGeometry.features.length ? (
                  <table className="fkb-pv-table">
                    <thead>
                      <tr><th>特征</th><th>主要尺寸</th><th>外廓 (mm)</th><th>置信度</th></tr>
                    </thead>
                    <tbody>
                      {modelGeometry.features.slice(0, 100).map((item, index) => (
                        <tr key={index}>
                          <td>{FEATURE_LABELS[item.class] || item.class}</td>
                          <td>{featureSizeText(item)}</td>
                          <td>{Array.isArray(item.extentMm) ? item.extentMm.join(' × ') : '—'}</td>
                          <td>{item.confidence === 'high' ? '高' : item.confidence === 'medium' ? '中' : '低'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <div className="fkb-muted" style={{ marginTop: 6 }}>未识别到孔 / 口袋 / 台阶 / 通道 / 倒角 / 圆角特征。</div>
                )}
                {Array.isArray(modelGeometry.features) && modelGeometry.features.length > 100 ? (
                  <div className="fkb-muted" style={{ marginTop: 6 }}>仅显示前 100 个特征。</div>
                ) : null}
              </div>
            ) : null}

            {file && (PREVIEWABLE.has(file.ext) || APP_PREVIEWABLE.has(file.ext)) && appPreviewSupported() ? (
              <div className="fkb-pv-previewbar">
                <Button variant="primary" icon="eye" onClick={openPreviewInApp} disabled={openingPreview || !file.abs}>
                  {openingPreview ? '打开中…' : '在右侧打开' + appPreviewLabel(file.ext)}
                </Button>
                <span className="fkb-muted">交给 App 自带查看器：DXF 可交互、STEP/STL 可旋转、PDF 分页、图片可放大；DWG 依赖同名 DXF/PDF，PCB/PLC 工程由对应插件的工作台打开。</span>
              </div>
            ) : null}

            {rows.length ? (
              <div className="fkb-pv-card">
                {rows.map(([label, value]) => (
                  <div key={label} className="fkb-pv-kv">
                    <span>{label}</span>
                    <strong title={value}>{value}</strong>
                  </div>
                ))}
              </div>
            ) : null}

            {file.kind === 'drawing' && file.meta && file.meta.interpretation ? (
              <div className="fkb-pv-verdict">
                <Icon name="info" size={15} />
                <span>{file.meta.interpretation.summary}</span>
              </div>
            ) : null}

            {entities.length ? (
              <div className="fkb-pv-card">
                <div className="fkb-pv-card-title">图形结构</div>
                <table className="fkb-pv-table">
                  <thead>
                    <tr><th>实体</th><th>数量</th><th>含义</th></tr>
                  </thead>
                  <tbody>
                    {entities.map(([key, count]) => (
                      <tr key={key}>
                        <td>{(ENTITY_LABELS[key] || key) + ' ' + key}</td>
                        <td className="fkb-pv-num">{count}</td>
                        <td className="fkb-muted">{ENTITY_HINTS[key] || ''}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {layers.length ? (
                  <div className="fkb-pv-layers">
                    图层分布：{layers.map(([name, count]) => name + ' ' + count).join('、')}
                  </div>
                ) : null}
              </div>
            ) : null}

            {chunks.length ? (
              <div className="fkb-pv-card">
                <div className="fkb-pv-card-title">分段（{chunks.length}）</div>
                <div className="fkb-pv-chunks">
                  {chunks.map((chunk) => (
                    <details key={chunk.index} className="fkb-pv-chunk">
                      <summary>
                        <Tag tone="drawing">{PART_LABELS[chunk.part] || chunk.part || '分段'}</Tag>
                        <span className="fkb-pv-chunk-title" title={chunk.title}>{chunk.title}</span>
                        <em>{String(chunk.text || '').length} 字</em>
                      </summary>
                      <div className="fkb-pv-chunk-body">{String(chunk.text || '').slice(0, 1600)}</div>
                    </details>
                  ))}
                </div>
              </div>
            ) : null}

            {fullText ? (
              <div className="fkb-pv-body">
                <Markdown text={fullText} />
              </div>
            ) : file.kind === 'image' ? null : (
              <Empty icon="file" title="没有可显示的正文" desc="这个文件没有抽取到文本内容。" />
            )}
          </div>
        ) : null}
      </Drawer>

      <Modal
        open={renaming}
        title="重命名文件"
        onClose={() => { if (!savingName) setRenaming(false) }}
        footer={(
          <>
            <Button onClick={() => setRenaming(false)} disabled={savingName}>取消</Button>
            <Button variant="primary" onClick={submitRename} disabled={savingName || !nameDraft.trim()}>
              {savingName ? '保存中…' : '保存'}
            </Button>
          </>
        )}
      >
        <p className="fkb-modal-note">只改名称，后缀保持不变；工作区里的文件会真实改名，索引同步更新。</p>
        <div className="fkb-field">
          <span className="fkb-field-label">文件名</span>
          <span className="fkb-rename-row">
            <input
              className="fkb-input"
              value={nameDraft}
              onChange={(event) => setNameDraft(event.target.value)}
              aria-label="文件名（不含后缀）"
              autoFocus
            />
            <span className="fkb-rename-ext">.{file ? file.ext : ''}</span>
          </span>
        </div>
      </Modal>
    </>
  )
}
