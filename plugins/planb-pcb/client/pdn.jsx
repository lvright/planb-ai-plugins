import { useMemo, useState } from 'react'
import { pdnCapacitors, pdnCsv, pdnSweep } from './pdn.js'
import { testNetworks } from './electrical.js'

const number = (value) => value === '' ? NaN : Number(value)
const display = (value, digits = 4) => Number.isFinite(Number(value)) ? Number(Number(value).toPrecision(digits)).toString() : '-'

function Field({ label, unit, value, onChange, hint }) {
  return <label className="fpcb-pdn-field"><span>{label}{unit ? ' · ' + unit : ''}</span><input className="fpcb-input" type="number" step="any" value={value} placeholder={hint || ''} onChange={(event) => onChange(event.target.value)} /></label>
}

function PdnSummary({ result }) {
  const margin = result.targetOhm - result.worst.impedanceOhm
  return <>
    <div className="fpcb-pdn-metrics">
      <span>目标阻抗<strong>{display(result.targetOhm * 1000)} mΩ</strong></span>
      <span>最差阻抗<strong>{display(result.worst.impedanceOhm * 1000)} mΩ</strong></span>
      <span className={result.withinTarget ? 'is-under' : 'is-over'}>{result.withinTarget ? '全频段满足' : '存在超限'}<strong>{margin >= 0 ? '余量 ' : '超出 '}{display(Math.abs(margin) * 1000)} mΩ</strong></span>
    </div>
    <div className="fpcb-pdn-bars" aria-label="PDN 阻抗扫频图">
      {result.rows.filter((_, index) => index % Math.max(1, Math.ceil(result.rows.length / 36)) === 0).map((row) => {
        const ratio = Math.min(1, row.impedanceOhm / Math.max(result.targetOhm, result.worst.impedanceOhm))
        return <div key={row.frequency} className={'fpcb-pdn-bar' + (row.withinTarget ? '' : ' is-over')} style={{ height: (8 + ratio * 88) + '%' }} title={display(row.frequency, 3) + ' Hz · ' + display(row.impedanceOhm * 1000) + ' mΩ'} />
      })}
    </div>
    <p className="fpcb-sim-note">{result.firstFail ? '首次超出目标约在 ' + display(result.firstFail.frequency, 4) + ' Hz。' : '当前扫描频段内没有超过目标阻抗的采样点。'} 该结果为集中参数小信号估算，不含平面二维电流分布、封装寄生和器件控制环路。</p>
    <table className="fpcb-pdn-table" aria-label="PDN 阻抗结果"><thead><tr><th>频率</th><th>阻抗</th><th>目标</th><th>状态</th></tr></thead><tbody>{result.rows.filter((_, index) => index === 0 || index === result.rows.length - 1 || index % Math.max(1, Math.ceil(result.rows.length / 12)) === 0).map((row) => <tr key={row.frequency}><td>{display(row.frequency, 4)} Hz</td><td>{display(row.impedanceOhm * 1000)} mΩ</td><td>{display(row.targetOhm * 1000)} mΩ</td><td className={row.withinTarget ? 'is-under' : 'is-over'}>{row.withinTarget ? '满足' : '超限'}</td></tr>)}</tbody></table>
  </>
}

export function PdnPanel({ model }) {
  const networks = useMemo(() => testNetworks(model).filter((entry) => /(?:VBUS|VIN|VCC|VDD|VOUT|3V3|5V)/i.test(entry.name)), [model])
  const [name, setName] = useState(networks.find((entry) => /^VDD$/i.test(entry.name))?.name || networks[0]?.name || '')
  const [current, setCurrent] = useState('1')
  const [ripple, setRipple] = useState('50')
  const [temperature, setTemperature] = useState('20')
  const [copper, setCopper] = useState('')
  const [plating, setPlating] = useState('')
  const [esr, setEsr] = useState('0.01')
  const [esl, setEsl] = useState('0.5')
  const [pathL, setPathL] = useState('1')
  const [start, setStart] = useState('10')
  const [stop, setStop] = useState('100000000')
  const [points, setPoints] = useState('80')
  const [result, setResult] = useState(null)
  const caps = useMemo(() => pdnCapacitors(model, name), [model, name])
  const selected = networks.find((entry) => entry.name === name)
  const run = () => setResult(pdnSweep(model, { net: name, currentA: number(current), rippleMv: number(ripple), tempC: number(temperature), copperUm: copper, platingUm: plating, esrOhm: number(esr), eslNh: number(esl), pathLNh: number(pathL), fStart: number(start), fStop: number(stop), points: number(points) }))
  return <div className="fpcb-pdn">
    <section className="fpcb-pdn-card" aria-label="PDN 测试条件">
      <div className="fpcb-pdn-heading"><div><h3>PDN 阻抗扫频</h3><p>按当前 PCB 网络、铜几何和识别到的去耦电容做规则化小信号估算</p></div><span className="fpcb-pdn-badge">PI 预检</span></div>
      {!networks.length ? <p className="fpcb-pdn-prompt">没有识别到 VBUS、VIN、VCC、VDD、VOUT、3V3 或 5V 电源网络。</p> : <>
        <label className="fpcb-pdn-field"><span>电源网络</span><select className="fpcb-select" aria-label="PDN 电源网络" value={name} onChange={(event) => { setName(event.target.value); setResult(null) }}>{networks.map((entry) => <option key={entry.name} value={entry.name}>{entry.name} · {entry.pads.length} 焊盘</option>)}</select></label>
        <div className="fpcb-pdn-fields"><Field label="负载电流" unit="A" value={current} onChange={setCurrent} /><Field label="允许纹波" unit="mV" value={ripple} onChange={setRipple} /><Field label="铜温度" unit="°C" value={temperature} onChange={setTemperature} /><Field label="统一铜厚" unit="µm" value={copper} onChange={setCopper} hint="沿用层叠" /><Field label="孔壁铜厚" unit="µm" value={plating} onChange={setPlating} hint={selected?.holes ? '有金属化孔时必填' : '无金属化孔'} /><Field label="电容 ESR" unit="Ω" value={esr} onChange={setEsr} /><Field label="电容 ESL" unit="nH" value={esl} onChange={setEsl} /><Field label="路径 ESL" unit="nH" value={pathL} onChange={setPathL} /></div>
        <div className="fpcb-pdn-fields"><Field label="起始频率" unit="Hz" value={start} onChange={setStart} /><Field label="终止频率" unit="Hz" value={stop} onChange={setStop} /><Field label="采样点数" unit="点" value={points} onChange={setPoints} /></div>
        <div className="fpcb-pdn-caps"><span>识别到的去耦电容</span>{caps.length ? caps.map((cap) => <span key={cap.ref} className={cap.farad ? 'is-valid' : 'is-invalid'}>{cap.ref} {cap.value || '缺值'}{cap.returnNet ? ' · ' + cap.returnNet : ' · 未识别回流'}</span>) : <em>没有与该网络相连的 C 器件</em>}</div>
        <button type="button" className="fpcb-btn fpcb-btn--primary" onClick={run}>运行 PDN 扫频</button>
      </>}
      <p className="fpcb-sim-note">目标阻抗 = 允许纹波 ÷ 负载电流。扫描使用集中参数模型，不能替代厂商叠层、封装寄生、VRM 控制环路或 2D/3D 电磁场仿真。</p>
    </section>
    <section className="fpcb-pdn-card fpcb-pdn-result" aria-label="PDN 测试结果">
      {!result ? <div className="fpcb-pdn-empty">填写测试条件后运行。缺少电容值、铜几何不完整或网络未连通时会明确拒绝计算。</div> : result.ok ? <><div className="fpcb-pdn-heading"><div><h3>{result.net} · 扫频结果</h3><p>{result.caps.length} 颗有效电容 · 路径电阻 {display(result.pathResistanceOhm * 1000)} mΩ · {result.temperatureC} °C</p></div><button type="button" className="fpcb-btn fpcb-btn--tiny" onClick={() => { const blob = new Blob([pdnCsv(result)], { type: 'text/csv;charset=utf-8' }); const url = URL.createObjectURL(blob); const anchor = document.createElement('a'); anchor.href = url; anchor.download = 'PDN阻抗扫频.csv'; anchor.click(); setTimeout(() => URL.revokeObjectURL(url), 1000) }}>导出 CSV</button></div><PdnSummary result={result} /></> : <div className="fpcb-pdn-prompt">{result.message}</div>}
    </section>
  </div>
}
