import { useMemo, useState } from 'react'
import { dcDrop, testNetworks } from './electrical.js'

const number = (value) => value === '' ? NaN : Number(value)
const display = (value) => Number(value.toPrecision(4)).toString()

function Measurement({ label, unit, value, onChange, hint }) {
  return (
    <label>
      <span>{label} · {unit}</span>
      <input type="number" className="fpcb-input" step="any" aria-label={label} value={value} placeholder={hint} onChange={(event) => onChange(event.target.value)} />
    </label>
  )
}

function Probe({ label, pads, value, onChange, exclude }) {
  return (
    <label>
      <span>{label}</span>
      <select className="fpcb-select" aria-label={label} value={value} onChange={(event) => onChange(Number(event.target.value))}>
        {pads.map(({ label: name, item, index }) => (
          <option key={index} value={index} disabled={exclude === index}>{name} · {item.layer} · {item.x}, {item.y}</option>
        ))}
      </select>
    </label>
  )
}

function Result({ result }) {
  const { dropMv, currentA, lossMw, resistanceMohm, limitMv, branches, withinLimit } = result
  return (
    <div className="fpcb-dc-result">
      <h3 className={withinLimit ? 'is-under' : 'is-over'}>
        {withinLimit ? '单程压降在上限内' : '单程压降超出上限'}
        <span>{withinLimit ? '余量 ' : '超出 '}{display(Math.abs(limitMv - dropMv))} mV</span>
      </h3>
      <div className="fpcb-dc-metrics">
        <span>压降<strong>{display(dropMv)} mV</strong></span>
        <span>等效电阻<strong>{display(resistanceMohm)} mΩ</strong></span>
        <span>铜损<strong>{display(lossMw)} mW</strong></span>
      </div>
      <table aria-label="负载扫描">
        <thead><tr><th>负载</th><th>电流</th><th>压降</th><th>铜损</th></tr></thead>
        <tbody>
          {[0.25, 0.5, 0.75, 1].map((ratio) => (
            <tr key={ratio}>
              <td>{ratio * 100}%</td><td>{display(currentA * ratio)} A</td>
              <td className={dropMv * ratio > limitMv ? 'is-over' : ''}>{dropMv * ratio > limitMv ? '超限 ' : ''}{display(dropMv * ratio)} mV</td>
              <td>{display(lossMw * ratio ** 2)} mW</td>
            </tr>
          ))}
        </tbody>
      </table>
      <h3>损耗最高的导体</h3>
      {branches.filter((branch) => branch.lossMw > lossMw * 1e-6).slice(0, 3).map((branch, index) => (
        <div className="fpcb-dc-branch" key={index}>
          <div>
            {branch.layer} · {branch.hole ? '孔壁' : display(branch.width) + ' mm 线宽'} · 长 {display(branch.length)} mm
            <div className="fpcb-sim-note">中心坐标 {branch.x.toFixed(3)}, {branch.y.toFixed(3)} mm · {display(branch.amps)} A</div>
          </div>
          <span>{display(branch.lossMw)} mW</span>
        </div>
      ))}
    </div>
  )
}

export function ElectricalPanel({ model }) {
  const networks = useMemo(() => testNetworks(model), [model])
  const [name, setName] = useState('')
  const [start, setStart] = useState(null)
  const [end, setEnd] = useState(null)
  const [amps, setAmps] = useState('')
  const [limit, setLimit] = useState('')
  const [temperature, setTemperature] = useState('20')
  const [plating, setPlating] = useState('')
  const [copper, setCopper] = useState('')
  const net = networks.find((value) => value.name === name) || networks.find((value) => /^(VBUS|VIN|VCC|VDD)$/i.test(value.name)) || networks[0]
  const from = net?.pads.find((pad) => pad.index === start) || net?.pads[0]
  const to = net?.pads.find((pad) => pad.index === end && pad !== from) || net?.pads.find((pad) => pad !== from)
  const result = useMemo(() => net && dcDrop(model, {
    net: net.name, from: from.index, to: to.index, currentA: number(amps), limitMv: number(limit),
    tempC: number(temperature), platingUm: number(plating), copperUm: copper === '' ? undefined : number(copper),
  }), [model, net, from, to, amps, limit, temperature, plating, copper])
  if (!net) return <div className="fpcb-sim-empty">没有包含两个焊盘的网络。请先打开带有网络和走线的 PCB 文件。</div>

  const layers = (model.board?.stackup || []).filter((layer) => layer.type === 'copper')
  const assumed = model.board?.stackup?.some((layer) => layer.source === 'default')
  const changeNet = (event) => { setName(event.target.value); setStart(null); setEnd(null) }
  function changeStart(index) {
    if (index === to.index) setEnd(from.index)
    setStart(index)
  }
  return (
    <div className="fpcb-dc">
      <section aria-label="测试条件">
        <h3>测试路径<span>{net.pads.length} 焊盘 · {net.lines} 线段 · {net.holes} 金属化孔</span></h3>
        <label>
          <span>测试网络</span>
          <select className="fpcb-select" aria-label="测试网络" value={net.name} onChange={changeNet}>
            {networks.map((value) => <option key={value.name} value={value.name}>{value.name}</option>)}
          </select>
        </label>
        <Probe label="注入端" pads={net.pads} value={from.index} onChange={changeStart} />
        <Probe label="负载端" pads={net.pads} value={to.index} onChange={setEnd} exclude={from.index} />
        <div className="fpcb-dc-fields">
          <Measurement label="负载电流" unit="A" value={amps} onChange={setAmps} hint="请输入" />
          <Measurement label="压降上限" unit="mV" value={limit} onChange={setLimit} hint="请输入" />
          <Measurement label="铜温度" unit="°C" value={temperature} onChange={setTemperature} />
          <Measurement label="统一铜厚" unit="µm" value={copper} onChange={setCopper} hint="沿用层叠" />
          {net.holes > 0 && <Measurement label="孔壁铜厚" unit="µm" value={plating} onChange={setPlating} hint="按板厂规格" />}
        </div>
        <p className="fpcb-sim-note">
          {copper === '' ? '层铜 ' + layers.map((layer) => layer.name + ' ' + display(layer.thicknessMm * 1000) + ' µm').join('、') : '使用统一铜厚覆盖各铜层'}
          {assumed ? '。层叠含默认值，请按板厂规格核对。' : '。'}
        </p>
      </section>
      <section aria-label="直流压降估算">
        <h3>单程估算<span>{from.label} → {to.label}</span></h3>
        <div role="status">
          {result.ok ? <Result result={result} /> : <p className="fpcb-dc-prompt">{result.message}</p>}
        </div>
        <p className="fpcb-sim-note">按当前 PCB 的同层接触、走线宽度和孔层对计算分流。焊盘与铜面接触处视为等电位，通孔焊盘从标示层取点。其余焊盘无外部负载。</p>
        <p className="fpcb-sim-note">结果不含回流、器件、接插件或自发热。请另测回流路径，并结合实测确认温升与供电裕量。</p>
      </section>
    </div>
  )
}
