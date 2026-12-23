export const layerInspectorStyles = `
.fpcb-layer-strip,.fpcb-layer-inspector{flex:0 0 auto;background:var(--surface);color:var(--ink-2);border-bottom:1px solid var(--line);padding:4px 8px;min-width:0;font-size:12px;line-height:1.5}
.fpcb-layer-list,.fpcb-layer-strip,.fpcb-layer-locate{display:flex;align-items:center;gap:3px;min-width:0}
.fpcb-layer-list{overflow-x:auto;scrollbar-width:thin;white-space:nowrap}
.fpcb-layer-strip .fpcb-layer-list{padding-left:4px;border-left:1px solid var(--line)}
.fpcb-layer-list i{width:9px;height:9px;border-radius:var(--r-xs)}
.fpcb-layer-strip .fpcb-select{margin-left:auto;width:88px;height:28px;padding:0 4px;font-size:12px}
.fpcb-layer-list>span,.fpcb-layer-locate>span{margin-left:auto;color:var(--ink-3);font-variant-numeric:tabular-nums;white-space:nowrap}
.fpcb-layer-locate{margin-top:4px}
.fpcb-layer-locate .fpcb-input{width:clamp(64px,18%,135px);height:28px;font-size:12px;flex:none}
.fpcb-layer-locate .fpcb-layer-hit{flex:1 1 0;min-width:0;justify-content:flex-start}
.fpcb-layer-hit svg{flex:none;color:var(--accent)}
.fpcb-layer-hit span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fpcb-layer-locate button[aria-label=上一项] svg{transform:rotate(180deg)}
.fpcb-layer-inspector button:disabled,.fpcb-layer-strip button:disabled,.fpcb-board-tools button:disabled{opacity:.55;cursor:default}
.fpcb-layer-inspector .fpcb-layer-hit:disabled{opacity:1;color:var(--ink-3)}
.fpcb-3d .fpcb-3d-stage{flex:1 1 0}
.fpcb-3d:has(.fpcb-layer-strip) .fpcb-3d-side{top:50px;max-height:calc(100% - 100px)}
.fpcb-3d:has(.fpcb-layer-strip) .fpcb-3d-tools{top:50px}
.fpcb-3d.fpcb-3d--solo .fpcb-3d-tools{position:static;display:flex;align-items:center;justify-content:flex-start;max-width:none;overflow:auto;flex-wrap:nowrap;border-radius:0;flex:none;order:-1;padding:4px 8px;border:0;border-bottom:1px solid var(--line);background:var(--surface)}
.fpcb-3d--solo .fpcb-3d-tool{color:var(--ink-2)}
.fpcb-3d--solo .fpcb-3d-tool:hover{background:var(--hover);color:var(--ink)}
.fpcb-3d--solo .fpcb-3d-tool.is-on{color:var(--accent-text);background:var(--accent-soft)}
.fpcb-3d--solo .fpcb-3d-tool:focus-visible{outline:2px solid var(--accent);outline-offset:-2px}
.fpcb-3d--solo .fpcb-3d-foot{display:none}
@container (max-width:480px){.fpcb-3d:not(.fpcb-3d--solo) .fpcb-3d-tools{top:auto}.fpcb-3d:has(.fpcb-layer-strip) .fpcb-3d-side{max-height:calc(100% - 145px)}.fpcb-layer-inspector,.fpcb-layer-strip{padding:4px}.fpcb-layer-list,.fpcb-layer-locate{gap:1px}.fpcb-layer-inspector .fpcb-board-tool{padding:0 4px}}
`
