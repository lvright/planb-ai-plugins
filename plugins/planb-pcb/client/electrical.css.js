export const electricalStyles = `
.fpcb-electrical {display:flex;flex-direction:column;gap:12px;min-width:0}
.fpcb-electrical>.fpcb-sim-analysis {align-self:flex-start}
.fpcb-electrical .fpcb-sim-body {align-items:start}
.fpcb-electrical .fpcb-sim-controls {margin:0;color:var(--ink)}
.fpcb-electrical .fpcb-sim-tab.is-on {color:var(--accent);background:var(--accent-soft);box-shadow:none}
.fpcb-electrical :is(input,select,button):focus-visible {outline:2px solid var(--accent);outline-offset:2px}
.fpcb-dc {display:grid;grid-template-columns:minmax(288px,2fr) minmax(0,3fr);gap:12px;align-items:start;font-size:12px;color:var(--ink)}
.fpcb-dc>section,.fpcb-dc-result,.fpcb-dc label {display:flex;flex-direction:column;gap:12px;min-width:0}
.fpcb-dc>section {padding:16px;background:var(--surface);border:1px solid var(--line);border-radius:var(--r-md)}
.fpcb-dc label {gap:4px;color:var(--ink-2)}
.fpcb-dc :is(.fpcb-input,.fpcb-select) {min-width:0;box-sizing:border-box;width:100%;height:32px;font-size:12px;color:var(--ink);border-color:var(--input,var(--line))}
.fpcb-dc-fields {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.fpcb-dc h3,.fpcb-dc-branch {display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0;overflow-wrap:anywhere}
.fpcb-dc h3 {flex-wrap:wrap;font-size:14px;font-weight:600}
.fpcb-dc h3 span {font-size:12px;font-weight:400;color:var(--ink-3)}
.fpcb-dc-metrics {display:flex;flex-wrap:wrap;gap:12px;justify-content:space-between;padding:12px;background:var(--surface-muted);border-radius:var(--r-sm);color:var(--ink-3)}
.fpcb-dc-metrics strong {display:block;font-size:16px;font-weight:600;color:var(--ink)}
.fpcb-dc table,.fpcb-spice-op {font-size:12px;width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}
.fpcb-dc th,.fpcb-spice-op th {font-weight:500;color:var(--ink-3)}
.fpcb-dc :is(th,td),.fpcb-spice-op :is(th,td) {text-align:right;padding:6px 2px;border-bottom:1px solid var(--line)}
.fpcb-dc :is(th,td):first-child,.fpcb-spice-op :is(th,td):first-child {text-align:left}
.fpcb-dc .is-under {color:var(--success)}
.fpcb-dc .is-over {color:var(--warning-strong)}
.fpcb-dc-prompt {margin:0;padding:16px;line-height:1.6;border-radius:var(--r-sm);background:var(--surface-muted);color:var(--ink-2)}
.fpcb-dc-branch>span {white-space:nowrap;font-weight:500}
@container (max-width:780px) {
  .fpcb-dc,.fpcb-electrical .fpcb-sim-body {grid-template-columns:minmax(0,1fr)}
  .fpcb-dc>section {padding:12px}
}
`
