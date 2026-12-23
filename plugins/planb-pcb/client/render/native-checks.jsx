import { useState } from 'react'
import { describeError, nativeCheck } from '../api.js'
import { Icon } from '../icons.jsx'

export function NativeChecks({ project, onLocate, onApply, saving, blocked, erc = false }) {
  const [report, setReport] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const missingCli = /未找到 KiCad 命令行工具|没有找到可用的 KiCad 命令行工具/.test(error)
  const builtin = erc && report?.native === false
  const [limit, setLimit] = useState(60)
  const [filter, setFilter] = useState('all')
  const run = async () => {
    setReport(null)
    setError('')
    setLoading(true)
    try {
      const data = await nativeCheck(project, erc ? 'erc' : 'network-sync')
      setReport(data.report)
    } catch (e) { setError(describeError(e)) }
    finally { setLoading(false) }
  }
  const save = async () => {
    setError('')
    try { await onApply() } catch (e) { setError(describeError(e)) }
  }
  if (blocked || !project.nativeRevision || (!erc && !project.boardRevision)) {
    return <div className="fpcb-empty-panel">{blocked ? '请先保存或撤销草稿。' : '请打开含完整主图及子图的 KiCad 工程。'}</div>
  }
  const items = erc ? report?.issues.filter((i) => filter === 'all' || filter === i.level) : report?.changes
  return <section className="fpcb-panel fpcb-sync" aria-busy={loading}>
    <div className="fpcb-panel-tools">
      <h2>{erc ? '原理图电气检查' : '原理图 → PCB 网络'}</h2>
      <button className="fpcb-btn" type="button" onClick={run} disabled={saving || loading}>
        <Icon name={erc ? 'shield' : 'compare'} size={14} />{loading ? '检查中…' : erc ? '运行 ERC' : '预览网络变更'}</button>
      {report && <span className="fpcb-hint">{builtin ? '内置连线检查（原生 ERC 未执行）' : 'KiCad ' + report.version}</span>}
      {report && !erc && <button type="button" className="fpcb-btn fpcb-btn--primary" onClick={save}
        disabled={saving || !items.length || report.blockers.length > 0}>
        <Icon name="save" size={14} />{saving ? '正在另存…' : '另存网络副本（' + items.length + '）'}</button>}
    </div>
    {loading && <div className="fpcb-skel-line" />}
    {error && <div role="alert" className={'fpcb-warning-item' + (missingCli ? ' fpcb-native-cli-missing' : '')}>
      <Icon name="alert-circle" size={14} />
      <div>
        <strong>{missingCli ? '原生 ERC 未执行' : '检查失败'}</strong>
        <span>{error}</span>
        {missingCli && <span>导入对应平台的完整 KiCad 9 便携运行时，或设置环境变量 <code>PLANB_KICAD_CLI</code> 指向可执行文件后重试。</span>}
      </div>
    </div>}
    {builtin && <div role="status" className="fpcb-warning-item fpcb-native-cli-missing">
      <Icon name="alert-circle" size={14} />
      <div>
        <strong>内置连线检查，原生 ERC 未执行</strong>
        <span>{report.note || '当前未找到 KiCad 命令行工具，结果仅覆盖文件可确定的基础检查。'}</span>
        <span>导入对应平台的完整 KiCad 9 便携运行时，或设置环境变量 <code>PLANB_KICAD_CLI</code> 指向可执行文件，再运行原生 ERC。</span>
      </div>
    </div>}
    {report && erc && <div className="fpcb-panel-tools">
      <span>{report.sheets} 页</span>
      <select className="fpcb-select" aria-label="电气问题级别" value={filter} onChange={(e) => setFilter(e.target.value)}>
        <option value="all">全部</option><option value="error">错误</option><option value="warn">警告</option><option value="info">已排除</option>
      </select>
      <span>{report.summary.error} 错误 · {report.summary.warn} 警告 · {report.excluded} 已排除</span>
      {report.ignored.length > 0 && <details><summary>忽略的规则（{report.ignored.length}）</summary><div className="fpcb-hint">{report.ignored.join('、')}</div></details>}
    </div>}
    {report?.blockers?.length > 0 && <details open><summary className="fpcb-sync-warning">无法自动同步（{report.blockers.length}）</summary>
      {report.blockers.map((b, i) => <div key={i} className="fpcb-hint">{b}</div>)}</details>}
    {items?.length > 0 && <div className="fpcb-table-wrap"><table className="fpcb-table fpcb-sync-table">
      <thead>{erc ? <tr><th>级别</th><th>规则与位置</th><th>图纸</th></tr> : <tr><th>引脚</th><th>当前网络</th><th>目标网络</th></tr>}</thead>
      <tbody>{items.slice(0, limit).map((item, i) => erc ? <tr key={i}>
        <td className="fpcb-sync-warning">{{ error: '错误', warn: '警告', info: '已排除' }[item.level]}</td>
        <td>{item.title}<div className="fpcb-hint">{item.detail}</div></td>
        <td><button className="fpcb-sync-link" type="button" onClick={() => onLocate(item)}><Icon name="crosshair" size={12} />{item.file}</button>
          {Number.isFinite(item.x) && <div className="fpcb-hint">{item.x}, {item.y} mm</div>}</td>
      </tr> : <tr key={i}><td>{item.ref}.{item.pin}</td><td>{item.from || '—'}</td><td>{item.to || '—'}</td></tr>)}</tbody>
    </table></div>}
    {items?.length === 0 && !report.blockers?.length && <div className="fpcb-hint">{erc ? '当前筛选下没有问题。' : '未发现焊盘网络变更。'}</div>}
    {items?.length > limit && <div><button type="button" className="fpcb-btn" onClick={() => setLimit(limit + 60)}>继续显示</button></div>}
  </section>
}
