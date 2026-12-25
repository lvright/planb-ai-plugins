import React, { useEffect, useMemo, useState } from 'react'
import { Icon, Button, Drawer, Empty, Modal, Tag, formatBytes, formatTime } from '../ui.jsx'
import { kb } from '../api.js'
import { Markdown } from '../markdown.jsx'
import { ocrMetaField, ocrNotice } from '../ocr-state.js'

/** 能在抽屉里内嵌预览图的文件：和图片一样点开即看。 */
const PREVIEWABLE = new Set(['dxf', 'dwg', 'step', 'stp', 'iges', 'igs', 'stl', 'svg', 'pdf', 'png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp'])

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

const META_LABELS = {
  units: '单位',
  size: '图幅',
  sizeMm: '外包尺寸',
  schema: 'Schema',
  release: '版本',
  format: '格式',
  parts: '零件名',
  blocks: '图块',
  layers: '图层',
  layerCount: '图层数',
  triangles: '三角面片',
  bodies: '实体数',
  pages: '页数',
  sheets: '工作表',
  authors: '作者',
  preprocessor: '导出工具',
  originatingSystem: '来源系统',
  textCount: '文字数量',
  entityCount: '实体记录',
  title: '标题',
}

/** 只取主名：重命名不显示、也不改动后缀 */
function stripExt(name, ext) {
  const suffix = '.' + String(ext || '').toLowerCase()
  const text = String(name || '')
  if (suffix.length > 1 && text.toLowerCase().endsWith(suffix)) return text.slice(0, -suffix.length)
  return text
}

function formatMeta(key, value) {
  if (value === undefined || value === null || value === '') return ''
  if (key === 'entities' && Array.isArray(value)) {
    return value.map((item) => (Array.isArray(item) ? item[0] + ' ' + item[1] : String(item))).join('、')
  }
  if (Array.isArray(value)) return value.join('、')
  return String(value)
}

export function ChunkDrawer({ open, datasetId, filePath, focusIndex, onClose, mode = 'chunks', onNotify, onChanged }) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [renaming, setRenaming] = useState(false)
  const [nameDraft, setNameDraft] = useState('')
  const [savingName, setSavingName] = useState(false)
  const [previewFailed, setPreviewFailed] = useState(false)

  useEffect(() => {
    if (!open || !datasetId || !filePath) return
    let alive = true
    setLoading(true)
    setError('')
    setPreviewFailed(false)
    setQuery('')
    kb.file(datasetId, filePath)
      .then((result) => {
        if (!alive) return
        setData(result)
        setNameDraft(result && result.file ? stripExt(result.file.name, result.file.ext) : '')
      })
      .catch((loadError) => { if (alive) setError(loadError.message) })
      .finally(() => { if (alive) setLoading(false) })
    return () => { alive = false }
  }, [open, datasetId, filePath])

  const chunks = useMemo(() => {
    const list = (data && data.chunks) || []
    const keyword = query.trim().toLowerCase()
    if (!keyword) return list
    return list.filter((chunk) => (chunk.title + '\n' + chunk.text).toLowerCase().includes(keyword))
  }, [data, query])

  const file = data && data.file

  function reveal() {
    const api = typeof window !== 'undefined' ? window.planb : null
    if (!api || !api.shell || typeof api.shell.showItemInFolder !== 'function') {
      if (onNotify) onNotify('当前环境不支持打开文件位置', 'error')
      return
    }
    if (!file || !file.abs) {
      if (onNotify) onNotify('拿不到文件的绝对路径（可能已被移动）', 'error')
      return
    }
    api.shell.showItemInFolder(file.abs)
  }

  async function submitRename() {
    if (!nameDraft.trim()) return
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
  // 预览模式：把碎片化的分段还原成一份完整内容，而不是再列一遍分段卡片
  const previewText = useMemo(() => {
    const list = (data && data.chunks) || []
    return list
      .slice()
      .sort((a, b) => a.index - b.index)
      .map((item) => String(item.text || ''))
      .filter(Boolean)
      .join('\n\n')
  }, [data])

  const metaEntries = useMemo(() => {
    if (!file || !file.meta) return []
    const rows = []
    const ai = file.meta.ai
    if (ai) {
      const typeLabel = String(ai.documentType || '').trim()
      if (typeLabel) rows.push(['AI 资料类型', typeLabel + (ai.isManufacturing === false ? '（非制造资料）' : '')])
      if (ai.graphicType) rows.push(['AI 图形类型', ai.graphicType])
      if (ai.visualSummary) rows.push(['AI 画面描述', ai.visualSummary])
      if (ai.summary) rows.push(['AI 内容摘要', ai.summary])
    }
    const geometry = file.meta.modelGeometry
    if (geometry && typeof geometry === 'object') {
      if (Array.isArray(geometry.bboxMm) && geometry.bboxMm.length === 3) rows.push(['模型外包尺寸', geometry.bboxMm.join(' × ') + ' mm'])
      if (geometry.volumeMm3 !== undefined) rows.push(['模型体积', geometry.volumeMm3 + ' mm³'])
      if (geometry.areaMm2 !== undefined) rows.push(['模型表面积', geometry.areaMm2 + ' mm²'])
      if (geometry.solidCount !== undefined) rows.push(['拓扑数量', '实体 ' + geometry.solidCount + ' / 壳 ' + geometry.shellCount + ' / 面 ' + geometry.faceCount + ' / 边 ' + geometry.edgeCount])
      if (geometry.surfaceTypes && Object.keys(geometry.surfaceTypes).length) rows.push(['曲面类型', Object.entries(geometry.surfaceTypes).map(([key, value]) => key + ' ' + value).join('、')])
      if (Array.isArray(geometry.holes) && geometry.holes.length) rows.push(['孔候选', geometry.holes.map((item) => 'Φ' + item.diameterMm + ' × ' + item.count).join('、')])
      if (geometry.featureCounts && Object.keys(geometry.featureCounts).length) {
        const featureLabels = { hole: '孔', pocket: '口袋/槽', step: '台阶', passage: '通道', chamfer: '倒角', fillet: '圆角' }
        rows.push(['加工特征', Object.entries(geometry.featureCounts).map(([key, count]) => (featureLabels[key] || key) + ' ' + count + ' 个').join('、')])
      }
    }
    const recognition = file.meta.recognition
    if (recognition) {
      if (recognition.product) rows.push(['产品/图名', recognition.product])
      if (recognition.drawingNo) rows.push(['图号/料号', recognition.drawingNo])
      if (Array.isArray(recognition.parts) && recognition.parts.length) rows.push(['零件/部件', recognition.parts.slice(0, 12).join('、') + (recognition.parts.length > 12 ? ' 等 ' + recognition.parts.length + ' 个' : '')])
      if (Array.isArray(recognition.materials) && recognition.materials.length) rows.push(['材料', recognition.materials.join('、')])
      if (Array.isArray(recognition.dimensions) && recognition.dimensions.length) rows.push(['关键尺寸', recognition.dimensions.slice(0, 10).join('、') + (recognition.dimensions.length > 10 ? ' …' : '')])
      if (recognition.size) rows.push(['外形尺寸', recognition.size])
    }
    const ocrField = ocrMetaField(file.meta)
    if (ocrField.length) rows.push(ocrField)
    const pcb = file.meta.pcb
    if (pcb && typeof pcb === 'object') {
      if (pcb.format) rows.push(['工程格式', pcb.format])
      if (pcb.title) rows.push(['工程 / 板名', pcb.title])
      if (pcb.copperLayerCount) rows.push(['铜层数', String(pcb.copperLayerCount)])
      if (pcb.thicknessMm !== undefined && pcb.thicknessMm !== null) rows.push(['板厚', pcb.thicknessMm + ' mm'])
      if (Array.isArray(pcb.bboxMm)) rows.push(['板框尺寸', pcb.bboxMm.join(' × ') + ' mm'])
      if (pcb.footprintCount !== undefined) rows.push(['器件数', String(pcb.footprintCount)])
      if (pcb.netCount !== undefined) rows.push(['网络数', String(pcb.netCount)])
      if (pcb.holeCount !== undefined) rows.push(['钻孔数', String(pcb.holeCount)])
    }
    const program = file.meta.program
    if (program && typeof program === 'object') {
      if (program.language) rows.push(['语言 / 格式', program.language])
      if (program.programName) rows.push(['程序名', program.programName])
      if (program.controller) rows.push(['控制器', program.controller])
      if (Array.isArray(program.tools) && program.tools.length) rows.push(['刀具', program.tools.slice(0, 30).join('、')])
      if (Array.isArray(program.workOffsets) && program.workOffsets.length) rows.push(['工件坐标系', program.workOffsets.join('、')])
      if (program.ioCount !== undefined) rows.push(['IO 点', String(program.ioCount)])
    }
    for (const [key, value] of Object.entries(file.meta)) {
      if (key === 'entities') {
        const text = formatMeta('entities', value)
        if (text) rows.push(['实体统计', text])
        continue
      }
      const label = META_LABELS[key]
      const text = formatMeta(key, value)
      if (label && text) rows.push([label, text])
    }
    return rows
  }, [file])

  return (
    <>
    <Drawer
      open={open}
      onClose={onClose}
      title={mode === 'preview' ? '文件预览' : (file ? file.name : '分段')}
      subtitle={filePath}
      subtitlePath
      width={620}
      footer={(
        <>
          <span className="fkb-muted">
            {file
              ? file.ext.toUpperCase() + ' · ' + formatBytes(file.size)
                + (file.kind === 'image' ? ' · 图片' : '')
                + ' · 共 ' + ((data && data.chunks) || []).length + ' 个分段'
              : ''}
          </span>
          <span className="fkb-row">
            {mode === 'preview' ? (
              <Button icon="external" onClick={reveal} disabled={!file || !file.abs}>打开所在位置</Button>
            ) : null}
            {mode === 'preview' ? (
              <Button
                icon="pencil"
                disabled={!file}
                onClick={() => { setNameDraft(file ? stripExt(file.name, file.ext) : ''); setRenaming(true) }}
              >
                重命名
              </Button>
            ) : null}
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
        <>
          <div className="fkb-row-wrap" style={{ marginBottom: 12 }}>
            <Tag tone={file.kind === 'drawing' ? 'drawing' : 'doc'}>{file.kind === 'drawing' ? '图纸' : file.kind === 'image' ? '图片' : '文档'}</Tag>
            <Tag>{file.extractor || file.ext.toUpperCase()}</Tag>
            <Tag tone={file.confidence === 'low' ? 'warn' : 'ok'} dot>
              抽取置信度 {file.confidence === 'high' ? '高' : file.confidence === 'medium' ? '中' : '低'}
            </Tag>
            <span className="fkb-muted">更新于 {formatTime(file.mtime)}</span>
          </div>

          {file.note ? <div className="fkb-notice"><Icon name="alert" size={15} /><span>{file.note}</span></div> : null}

          {metaEntries.length ? (
            <div className="fkb-meta-grid">
              {metaEntries.map(([label, value]) => (
                <div key={label} className="fkb-meta-item">
                  <div className="fkb-meta-key">{label}</div>
                  <div className="fkb-meta-val" title={value}>{value}</div>
                </div>
              ))}
            </div>
          ) : null}

          {PREVIEWABLE.has(file.ext) ? (
            <div className="fkb-preview-wrap fkb-pv-figure">
              {previewFailed ? (
                <div className="fkb-pv-figure-error">
                  <Icon name="image" size={18} />
                  <span>这个格式暂时生成不了内嵌预览，可点行末的「在右侧打开」用交互查看器打开。</span>
                </div>
              ) : (
                <img
                  className="fkb-preview-img fkb-pv-img"
                  src={kb.previewUrl(datasetId, file.path)}
                  alt={file.name + ' 预览'}
                  loading="lazy"
                  onError={() => setPreviewFailed(true)}
                />
              )}
              <div className="fkb-pv-figure-note">
                <span>{file.ext === 'dxf' ? 'DXF 自动生成的平面预览' : file.ext === 'pdf' ? 'PDF 第一页预览' : file.kind === 'image' ? '图片预览' : file.ext === 'stl' ? 'STL 网格预览' : file.ext === 'step' || file.ext === 'stp' ? 'STEP 模型预览' : file.ext === 'iges' || file.ext === 'igs' ? 'IGES 模型预览' : '文件预览'}</span>
              </div>
            </div>
          ) : null}

          {file.kind === 'image' ? (
            <div className="fkb-notice">
              <Icon name="info" size={15} />
              <span>{ocrNotice(file.meta || {})}</span>
            </div>
          ) : null}

          {mode === 'preview' ? (
            <div className="fkb-preview-full">
              {previewText
                ? <Markdown text={previewText} />
                : <Empty icon="file" title="没有可预览的内容" desc="这个文件没有抽取到正文。" />}
            </div>
          ) : (
          <>
          <div className="fkb-input-wrap" style={{ marginBottom: 12 }}>
            <Icon name="search" size={14} />
            <input
              className="fkb-input"
              placeholder="在当前文件的分段里查找"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label="在当前文件的分段里查找"
            />
          </div>

          {chunks.length === 0 ? (
            <Empty icon="file" title="没有匹配的分段" desc="换个关键词试试。" />
          ) : (
            chunks.map((chunk) => {
              const focused = focusIndex === chunk.index
              return (
                <div key={chunk.index} className={'fkb-chunk' + (focused ? ' is-focused' : '')}>
                  <div className="fkb-chunk-head">
                    <span className="fkb-chunk-index">
                      <Icon name="layers" size={13} />分段 {chunk.index + 1}
                      {chunk.part === 'summary' ? <Tag tone="drawing">图纸摘要</Tag> : null}
                      {PART_LABELS[chunk.part] ? <Tag tone="drawing">{PART_LABELS[chunk.part]}</Tag> : null}
                    </span>
                    <span className="fkb-chunk-count">{chunk.text.length} 字</span>
                  </div>
                  <div className="fkb-chunk-body"><Markdown text={chunk.text} /></div>
                </div>
              )
            })
          )}
          </>
          )}
        </>
      ) : null}
    </Drawer>
    <Modal
      open={renaming}
      title="重命名文件"
      onClose={() => setRenaming(false)}
      footer={(
        <>
          <Button onClick={() => setRenaming(false)}>取消</Button>
          <Button variant="primary" onClick={submitRename} disabled={savingName || !nameDraft.trim()}>
            {savingName ? '保存中…' : '保存'}
          </Button>
        </>
      )}
    >
      <p className="fkb-modal-note">
        只改名称，后缀保持不变；改名会真实写入工作区，索引同步更新。
      </p>
      <div className="fkb-field">
        <span className="fkb-field-label">文件名</span>
        <span className="fkb-rename-row">
          <input
            className="fkb-input"
            value={nameDraft}
            onChange={(event) => setNameDraft(event.target.value)}
            onKeyDown={(event) => { if (event.key === 'Enter') submitRename() }}
            aria-label="文件名（不含后缀）"
            autoFocus
          />
          <span className="fkb-rename-ext">{file && file.ext ? '.' + file.ext : ''}</span>
        </span>
      </div>
    </Modal>
    </>
  )
}
