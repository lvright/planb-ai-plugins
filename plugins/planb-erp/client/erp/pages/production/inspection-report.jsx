/**
 * 质量检验报告：检验完成时宿主自动生成报告快照，这里提供专业 A4 报告预览、打印与导出。
 *
 * 报告正文按「报告头信息 → 检验项目 → 不良项目 → 检验结论 → 签章」组织，
 * 预览用弹窗，打印复用供应链 kit 的 PrintSheet（挂载后调起浏览器打印，可另存 PDF）。
 */
import { Button, Modal } from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { date, money, qty } from '../../format.js'
import { PrintSheet } from '../supply/kit.jsx'

const RESULT_TONES = {
  pass: { tone: 'success', label: '合格' },
  fail: { tone: 'danger', label: '不合格' },
  conditional: { tone: 'amber', label: '让步接收' },
  pending: { tone: 'neutral', label: '待检' },
}

function limitTextOf(lower, upper) {
  const hasLower = lower !== null && lower !== undefined && lower !== ''
  const hasUpper = upper !== null && upper !== undefined && upper !== ''
  if (hasLower && hasUpper) return lower + ' ~ ' + upper
  if (hasLower) return '≥ ' + lower
  if (hasUpper) return '≤ ' + upper
  return '—'
}

function metaRowsOf(report) {
  const row = report || {}
  const inspection = row.inspection || {}
  const material = row.material || {}
  const quantity = row.quantity || {}
  const standard = row.standard || null
  const sampling = row.sampling || null
  const source = row.source || null
  return [
    ['检验单号', inspection.number || '—', '检验类型', inspection.type_label || '—'],
    ['检验日期', inspection.date ? date(inspection.date) : '—', '检验员', inspection.inspector || '—'],
    ['来源单据', source ? (source.type_label + (source.number ? ' ' + source.number : '')) : '手工登记', '检验结论', (RESULT_TONES[inspection.result] || RESULT_TONES.pending).label],
    ['物料', (material.code || '') + ' ' + (material.name || '—'), '规格 / 单位', [material.spec, material.unit].filter(Boolean).join(' / ') || '—'],
    ['检验数量', qty(quantity.lot_size), '合格 / 不合格', qty(quantity.qualified_qty) + ' / ' + qty(quantity.unqualified_qty)],
    ['检验标准', standard ? (standard.code + ' ' + (standard.name || '')) : '未引用标准', '抽样方案', sampling ? ('AQL ' + sampling.aql + ' · 样本 ' + qty(sampling.sample_size) + ' · Ac/Re ' + sampling.accept_number + '/' + sampling.reject_number + ' · ' + (sampling.verdict_label || '—')) : '未记录'],
  ]
}

/** 报告正文：弹窗预览与打印共用同一份渲染，保证纸面与界面一致。 */
export function InspectionReportBody(props) {
  const { report, hideMeta } = props || {}
  if (!report) return null
  const inspection = report.inspection || {}
  const quantity = report.quantity || {}
  const results = Array.isArray(report.results) ? report.results : []
  const defectItems = Array.isArray(report.defect_items) ? report.defect_items : []
  const tone = RESULT_TONES[report.conclusion ? report.conclusion.result : inspection.result] || RESULT_TONES.pending
  const rows = metaRowsOf(report)
  return (
    <div className="erp-inspection-report">
      {hideMeta ? null : (
        <div className="erp-report-meta" style={{ marginBottom: 10 }}>
          <span>报告编号：{report.report_number || '—'}</span>
          <span>生成时间：{report.generated_at || '—'}</span>
          <span>检验单：{inspection.number || '—'}</span>
        </div>
      )}
      <table className="erp-report-table" style={{ marginBottom: 12 }}>
        <tbody>
          {rows.map(([leftLabel, leftValue, rightLabel, rightValue], index) => (
            <tr key={index}>
              <th style={{ width: 112 }}>{leftLabel}</th>
              <td>{leftValue}</td>
              <th style={{ width: 112 }}>{rightLabel}</th>
              <td>{rightValue}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="erp-inspection-report-section">一、检验项目（{results.length} 项）</div>
      {results.length ? (
        <table className="erp-report-table">
          <thead>
            <tr>
              <th style={{ width: 36 }}>行</th>
              <th>检验项目</th>
              <th>标准要求</th>
              <th style={{ width: 96 }}>检验方法</th>
              <th style={{ width: 108 }}>公差</th>
              <th style={{ width: 90 }}>实测值</th>
              <th style={{ width: 72 }}>判定</th>
              <th style={{ width: 130 }}>备注</th>
            </tr>
          </thead>
          <tbody>
            {results.map((item) => (
              <tr key={item.index}>
                <td style={{ textAlign: 'center' }}>{item.index}</td>
                <td>{item.item_name || '—'}</td>
                <td>{item.standard || '—'}</td>
                <td>{item.method || '—'}</td>
                <td>{limitTextOf(item.lower_limit, item.upper_limit)}</td>
                <td className="is-num">{item.measured_value || '—'}</td>
                <td style={{ color: item.result === 'fail' ? 'var(--danger)' : undefined }}>{item.result_label || '—'}</td>
                <td>{item.remark || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div className="erp-small erp-muted" style={{ padding: '6px 0 10px' }}>本单未录入方案检查项，按整批抽样判定。</div>
      )}

      <div className="erp-inspection-report-section">二、不良项目（{defectItems.length} 条）</div>
      {defectItems.length ? (
        <table className="erp-report-table">
          <thead>
            <tr>
              <th style={{ width: 36 }}>行</th>
              <th>不良项目</th>
              <th style={{ width: 96 }}>严重度</th>
              <th style={{ width: 88 }}>数量</th>
              <th>备注</th>
            </tr>
          </thead>
          <tbody>
            {defectItems.map((item) => (
              <tr key={item.index}>
                <td style={{ textAlign: 'center' }}>{item.index}</td>
                <td>{item.name || '—'}{item.code ? <span className="erp-small erp-muted"> {item.code}</span> : null}</td>
                <td>{item.severity_label || '—'}</td>
                <td className="is-num">{qty(item.qty)}</td>
                <td>{item.remark || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div className="erp-small erp-muted" style={{ padding: '6px 0 10px' }}>本批次未登记不良项目。</div>
      )}

      <div className="erp-inspection-report-section">三、检验结论</div>
      <div className={'erp-inspection-conclusion is-' + tone.tone}>
        <div className="erp-inspection-conclusion-head">
          <b>判定结果：{report.conclusion ? report.conclusion.result_label : tone.label}</b>
          <span>合格 {qty(quantity.qualified_qty)} / 不合格 {qty(quantity.unqualified_qty)} · 不良率 {quantity.defect_rate !== undefined ? quantity.defect_rate + '%' : '—'}</span>
        </div>
        <p>{report.conclusion ? report.conclusion.text : '—'}</p>
      </div>

      <div className="erp-report-sign" style={{ marginTop: 16 }}>
        <span>检验员：{report.signatures ? report.signatures.inspector || '—' : '—'}</span>
        <span>审核：</span>
        <span>批准：</span>
        <span>日期：{report.signatures && report.signatures.date ? date(report.signatures.date) : '—'}</span>
      </div>
      <div className="erp-small erp-muted" style={{ marginTop: 4 }}>签章：检验专用章 / 质量部门（盖章有效）</div>
      {(report.notes || []).length ? (
        <div className="erp-small erp-muted" style={{ marginTop: 6 }}>
          {(report.notes || []).map((note, index) => <div key={index}>注{index + 1}：{note}</div>)}
        </div>
      ) : null}
    </div>
  )
}

/** 检验报告预览弹窗：自动生成后打开，支持打印 / 导出 PDF。 */
export function InspectionReportModal(props) {
  const { open, report, onClose, onPrint } = props || {}
  return (
    <Modal
      open={Boolean(open) && Boolean(report)}
      size="xl"
      title={'质量检验报告' + (report && report.report_number ? ' · ' + report.report_number : '')}
      onClose={onClose}
      footer={
        <>
          <span className="erp-small erp-muted" style={{ marginRight: 'auto' }}>检验完成时系统自动生成报告，内容为完成时的快照</span>
          <Button variant="ghost" onClick={onClose}>关闭</Button>
          <Button icon="printer" variant="primary" onClick={onPrint}>打印 / 导出 PDF</Button>
        </>
      }
    >
      {report ? (
        <div className="erp-report-paper erp-inspection-report-paper">
          <div className="erp-report-title">质量检验报告</div>
          <div className="erp-report-meta">
            <span>{report.company && (report.company.name || report.company.short_name) || ''}</span>
            <span>报告编号：{report.report_number || '—'}</span>
          </div>
          <InspectionReportBody report={report} />
        </div>
      ) : <div className="erp-small erp-muted">报告数据为空。</div>}
    </Modal>
  )
}

/** 打印纸面：复用 PrintSheet，挂载后自动调起打印，用户可另存为 PDF。 */
export function InspectionReportPrintSheet(props) {
  const { report, onClose } = props || {}
  if (!report) return null
  const company = report.company ? (report.company.name || report.company.short_name || '') : ''
  return (
    <PrintSheet
      title="质量检验报告"
      company={company}
      meta={[
        '报告编号：' + (report.report_number || '—'),
        '检验单号：' + (report.inspection ? report.inspection.number : '—'),
        '生成时间：' + (report.generated_at || '—'),
      ]}
      onClose={onClose}
    >
      <InspectionReportBody report={report} hideMeta />
    </PrintSheet>
  )
}
