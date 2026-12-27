import { useCallback, useEffect, useMemo, useState } from 'react'
import { describeError, kicadRuntimeInfo, nativeCheck, prepareKicadRuntime, projectSync } from '../api.js'
import { Icon } from '../icons.jsx'

// 状态归工程页持有。切到 PCB 不丢报告，重载同一路径也按新模型和新请求隔离。
export function useProjectCheck(project, kind, auto = false) {
  const [state, setState] = useState(null)
  const current = project && state?.project === project ? state : null
  const run = useCallback(async () => {
    if (!project) return
    const request = {}
    setState((prev) => ({ project, request, loading: true, report: prev?.project === project ? prev.report : null }))
    const finish = (result) => setState((prev) => prev?.request === request ? { ...prev, ...result, loading: false } : prev)
    try {
      const { report } = kind === 'parts' ? await projectSync(project) : await nativeCheck(project, kind)
      if (kind === 'erc' && report.revision !== project.nativeRevision) throw new Error('电气检查对应的工程版本已变化，请重新解析。')
      finish({ report })
    } catch (e) {
      // 刷新失败不能清掉上次发现的冲突。
      finish({ error: describeError(e) })
    }
  }, [project, kind])
  useEffect(() => {
    if (auto && !current) void run()
  }, [auto, current, run])
  return useMemo(() => ({ ...current, run }), [current, run])
}

export function NativeChecks({ project, check, onLocate, onApply, saving, blocked, erc = false }) {
  const [saveError, setSaveError] = useState('')
  const { loading } = check
  const error = check.error || saveError
  const report = loading || check.error ? null : check.report
  const missingCli = /未找到 KiCad 命令行工具|没有找到可用的 KiCad 命令行工具/.test(error)
  const [runtime, setRuntime] = useState(null)
  const builtin = erc && report?.native === false
  const [limit, setLimit] = useState(60)
  const [filter, setFilter] = useState('all')
  const run = () => {
    setSaveError('')
    setFilter('all')
    setLimit(60)
    void check.run()
  }
  useEffect(() => {
    let active = true
    if (!project) return () => { active = false }
    kicadRuntimeInfo(project.workspace || '').then((value) => { if (active) setRuntime(value) }).catch(() => {})
    return () => { active = false }
  }, [project])
  const prepare = async () => {
    setSaveError('')
    try { setRuntime(await prepareKicadRuntime(true)) } catch (e) { setSaveError(describeError(e)) }
  }
  const save = async () => {
    setSaveError('')
    try { await onApply() } catch (e) { setSaveError(describeError(e)) }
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
      {runtime?.install && <span className="fpcb-hint">KiCad CLI：{runtime.install.status === 'ready' ? '已就绪' : runtime.install.status === 'downloading' || runtime.install.status === 'installing' ? '正在准备' : runtime.install.status === 'failed' ? '准备失败' : '待准备'}</span>}
      {runtime?.install && runtime.install.status !== 'ready' && <button className="fpcb-btn" type="button" onClick={prepare} disabled={saving || loading || runtime.install.status === 'downloading' || runtime.install.status === 'installing'}>准备 KiCad CLI</button>}
      {report && !erc && <button type="button" className="fpcb-btn fpcb-btn--primary" onClick={save}
        disabled={saving || !items.length || report.blockers.length > 0}>
        <Icon name="save" size={14} />{saving ? '正在另存…' : '另存网络副本（' + items.length + '）'}</button>}
    </div>
    {loading && <div className="fpcb-skel-line" />}
    {error && <div role="alert" className={'fpcb-warning-item' + (missingCli ? ' fpcb-native-cli-missing' : '')}>
      <Icon name="alert-circle" size={14} />
      <div>
        <strong>{missingCli ? erc ? '原生 ERC 未执行' : '网络核对未执行' : '检查失败'}</strong>
        <span>{error}</span>
        {missingCli && <span>可点击“准备 KiCad CLI”下载经校验的官方运行时到用户目录，也可设置环境变量 <code>PLANB_KICAD_CLI</code> 指向已有可执行文件后重试。</span>}
      </div>
    </div>}
    {builtin && <div role="status" className="fpcb-warning-item fpcb-native-cli-missing">
      <Icon name="alert-circle" size={14} />
      <div>
        <strong>内置连线检查，原生 ERC 未执行</strong>
        <span>{report.note || '当前未找到 KiCad 命令行工具，结果仅覆盖文件可确定的基础检查。'}</span>
        <span>当前结果不能作为签收依据。准备 KiCad CLI 后重新运行原生 ERC。</span>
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
