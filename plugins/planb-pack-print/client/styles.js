/**
 * 包装印刷预览样式（.fpack-*）。
 *
 * 颜色、圆角、阴影都消费宿主 CSS token，浅色/深色由宿主 .dark 覆盖；
 * 布局用容器查询适配 480–840px 的右侧预览宽度，不依赖窗口断点。
 */
export const STYLE = `
.fpack-root{--fpack-canvas:var(--bg);--fpack-panel:var(--surface);--fpack-panel-muted:var(--surface-muted);--fpack-line:var(--line);--fpack-line-strong:var(--line-strong);--fpack-focus:color-mix(in srgb,var(--accent) 46%,transparent);display:flex;flex-direction:column;height:100%;min-height:0;background:var(--fpack-canvas);color:var(--ink);font-family:var(--font-sans);font-size: 14px;line-height:1.5;container-type:inline-size}
.fpack-root *{box-sizing:border-box}
.fpack-root :where(button,select,input){font-family:inherit;font-size:inherit;color:inherit}
.fpack-root :where(button){background:none;border:0;padding:0;margin:0;cursor:pointer}
.fpack-root :where(button:disabled){cursor:not-allowed;opacity:.45}
.fpack-root :focus-visible{outline:none;box-shadow:0 0 0 2px var(--fpack-focus);border-radius: 8px}
.fpack-root ::selection{background:color-mix(in srgb,var(--accent) 22%,transparent)}
.fpack-root code,.fpack-mono{font-family:var(--font-mono)}
.fpack-muted{color:var(--ink-4)}
.fpack-tabular{font-variant-numeric:tabular-nums}
.scroll-thin{scrollbar-width:thin;scrollbar-color:var(--scrollbar-thumb, var(--line-strong)) transparent}
.scroll-thin::-webkit-scrollbar{width:8px;height:8px}
.scroll-thin::-webkit-scrollbar-thumb{background:var(--scrollbar-thumb, var(--line-strong));border-radius: 10px}
.scroll-thin::-webkit-scrollbar-thumb:hover{background:var(--scrollbar-thumb-hover, var(--line-strong))}
.scroll-thin::-webkit-scrollbar-track{background:transparent}

/* 头部 */
.fpack-head{display:flex;align-items:center;gap:10px;min-height:56px;padding:8px 14px;background:var(--fpack-panel);border-bottom:1px solid var(--fpack-line);flex:0 0 auto}
.fpack-emblem{display:flex;align-items:center;justify-content:center;width:34px;height:34px;flex:0 0 auto;border-radius: 10px;border:1px solid color-mix(in srgb,var(--accent) 30%,var(--line));background:linear-gradient(145deg,var(--accent-soft),color-mix(in srgb,var(--accent-soft) 40%,var(--surface)));color:var(--accent-strong)}
.fpack-head-main{min-width:0;flex:1;display:flex;flex-direction:column;gap:2px}
.fpack-title-row{display:flex;align-items:center;gap:8px;min-width:0}
.fpack-name{margin:0;font-size: 16px;font-weight: 600;letter-spacing:-.015em;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.fpack-code{display:inline-flex;align-items:center;height:19px;padding:0 6px;border-radius: 4px;border:1px solid color-mix(in srgb,var(--accent) 26%,var(--line));background:var(--accent-soft);color:var(--accent-strong);font-family:var(--font-mono);font-size: 12px;font-weight: 600;letter-spacing:.02em;flex:0 0 auto}
.fpack-head-brand{display:inline-flex;align-items:center;height:18px;padding:0 6px;border-radius: 4px;border:1px solid var(--fpack-line);background:var(--fpack-panel-muted);color:var(--ink-3);font-size: 12px;white-space:nowrap;flex:0 0 auto}
.fpack-meta{display:flex;align-items:center;gap:9px;min-width:0;color:var(--ink-3);font-size: 12px;white-space:nowrap;overflow:hidden}
.fpack-meta-item{display:inline-flex;align-items:center;gap:4px;min-width:0;overflow:hidden;text-overflow:ellipsis}
.fpack-meta-item svg{flex:0 0 auto;color:var(--ink-4)}
.fpack-meta-sep{width:1px;height:9px;background:var(--fpack-line);flex:0 0 auto}
.fpack-head-side{display:flex;align-items:center;gap:10px;flex:0 0 auto}
.fpack-status{display:inline-flex;align-items:center;height:22px;padding:0 7px;border-radius: 8px;border:1px solid transparent;font-size: 12px;font-weight:600;white-space:nowrap}
.fpack-status.is-ready,.fpack-status.is-ok{color:var(--success);background:var(--success-soft);border-color:color-mix(in srgb,var(--success) 28%,transparent)}
.fpack-status.is-warn{color:var(--amber);background:var(--amber-soft);border-color:color-mix(in srgb,var(--amber) 28%,transparent)}
.fpack-status.is-danger,.fpack-tag.is-danger{color:var(--destructive);background:var(--destructive-soft);border-color:color-mix(in srgb,var(--destructive) 28%,transparent)}
.fpack-head-price{font-size: 14px;font-weight: 600;color:var(--accent-strong);font-variant-numeric:tabular-nums;white-space:nowrap}
.fpack-head-price small{font-size: 12px;font-weight:500;color:var(--ink-4)}

/* 页签 */
.fpack-tabs{display:flex;align-items:center;gap:12px;padding:0 12px;background:var(--fpack-panel);border-bottom:1px solid var(--fpack-line);flex:0 0 auto;min-height:38px}
.fpack-tabgroup{display:flex;align-items:stretch;gap:1px;min-width:0;overflow-x:auto;scrollbar-width:none}
.fpack-tabgroup::-webkit-scrollbar{display:none}
.fpack-tab{display:inline-flex;align-items:center;justify-content:center;gap:5px;height:37px;padding:0 8px;border-bottom:2px solid transparent;color:var(--ink-3);font-size: 14px;font-weight:500;white-space:nowrap;flex:0 0 auto;transition:color 120ms ease,border-color 120ms ease}
.fpack-tab:hover{color:var(--ink);border-bottom-color:var(--fpack-line-strong)}
.fpack-tab.is-active{color:var(--accent-strong);border-bottom-color:var(--accent)}
.fpack-tab-count{display:inline-flex;align-items:center;justify-content:center;min-width:16px;height:16px;padding:0 4px;border-radius: 4px;background:var(--fpack-panel-muted);color:var(--ink-4);font-size: 12px;font-weight:600}
.fpack-tab.is-active .fpack-tab-count{background:var(--accent-soft);color:var(--accent-strong)}
.fpack-tab.is-alert .fpack-tab-count{background:var(--danger-soft);color:var(--danger)}
.fpack-tabs-note{display:inline-flex;align-items:center;gap:4px;margin-left:auto;color:var(--ink-4);font-size: 12px;white-space:nowrap;min-width:0;overflow:hidden;text-overflow:ellipsis}
.fpack-body{position:relative;flex:1;min-height:0;display:flex;flex-direction:column}
.fpack-panel{flex:1;min-height:0;overflow:auto;padding:14px 16px 26px}
.fpack-panel.is-flush{padding:0;overflow:hidden;display:flex;flex-direction:column}

/* 通用 */
.fpack-stack{display:flex;flex-direction:column;gap:14px}
.fpack-section{margin-bottom:14px}
.fpack-section:last-child{margin-bottom:0}
.fpack-section-head{display:flex;align-items:center;gap:8px;margin:0 0 8px;min-width:0}
.fpack-section-title{display:inline-flex;align-items:center;gap:6px;margin:0;font-size: 14px;font-weight: 600;color:var(--ink);white-space:nowrap}
.fpack-section-title::before{content:"";width:3px;height:11px;border-radius: 2px;background:var(--accent);flex:0 0 auto}
.fpack-section-sub{color:var(--ink-4);font-size: 12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.fpack-section-side{margin-left:auto;display:inline-flex;align-items:center;gap:6px;flex:0 0 auto}
.fpack-overview{display:flex;flex-direction:column;gap:12px}
.fpack-headline{display:flex;align-items:flex-start;gap:8px;padding:10px 12px;border:1px solid color-mix(in srgb,var(--accent) 22%,var(--line));border-radius: 10px;background:var(--accent-soft);color:var(--accent-strong);font-size: 12px;line-height:1.55}
.fpack-headline svg{flex:0 0 auto;margin-top:1px}
.fpack-headline>div{display:flex;flex-direction:column;gap:2px;min-width:0}
.fpack-headline b{font-size: 14px;color:var(--ink)}
.fpack-headline span{color:var(--ink-2);font-size: 12px}
.fpack-stat-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(148px,1fr));gap:8px}
.fpack-stat-grid.is-compact{grid-template-columns:repeat(2,minmax(0,1fr))}
.fpack-stat{display:flex;flex-direction:column;gap:2px;padding:9px 11px;border:1px solid var(--fpack-line);border-radius: 10px;background:var(--fpack-panel);min-width:0}
.fpack-stat-label{font-size: 12px;font-weight:600;color:var(--ink-4);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fpack-stat-value{font-size: 16px;font-weight: 600;letter-spacing:-.01em;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-variant-numeric:tabular-nums}
.fpack-stat-value.is-accent{color:var(--accent-strong)}
.fpack-stat-sub{font-size: 12px;color:var(--ink-4);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fpack-stat.is-danger{border-color:color-mix(in srgb,var(--danger) 28%,var(--line));background:var(--danger-soft)}
.fpack-stat.is-warn{border-color:color-mix(in srgb,var(--amber) 28%,var(--line));background:var(--amber-soft)}
.fpack-stat.is-ok{border-color:color-mix(in srgb,var(--success) 28%,var(--line));background:var(--success-soft)}
.fpack-overview-cols{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px;align-items:start}
.fpack-kv{display:grid;grid-template-columns:auto minmax(0,1fr);gap:0;font-size: 12px}
.fpack-kv>div{display:contents}
.fpack-kv span{padding:4px 10px 4px 0;color:var(--ink-3);white-space:nowrap;border-bottom:1px dashed color-mix(in srgb,var(--fpack-line) 72%,transparent)}
.fpack-kv b{padding:4px 0;color:var(--ink);text-align:right;font-weight:500;font-variant-numeric:tabular-nums;border-bottom:1px dashed color-mix(in srgb,var(--fpack-line) 72%,transparent);overflow-wrap:anywhere}
.fpack-kv>div:last-child span,.fpack-kv>div:last-child b{border-bottom:0}
.fpack-chips{display:flex;align-items:center;gap:5px}
.fpack-chips.is-wrap{flex-wrap:wrap}
.fpack-chip{display:inline-flex;align-items:center;justify-content:center;gap:5px;height:24px;padding:0 8px;border:1px solid var(--fpack-line);border-radius: 8px;background:var(--fpack-panel);color:var(--ink-3);font-size: 12px;font-weight:500;white-space:nowrap;transition:background-color 120ms ease,border-color 120ms ease,color 120ms ease}
.fpack-chip:hover{border-color:var(--fpack-line-strong);background:var(--hover);color:var(--ink)}
.fpack-chip.is-on{border-color:color-mix(in srgb,var(--accent) 30%,var(--line));background:var(--accent-soft);color:var(--accent-strong)}
.fpack-chip-dot{width:5px;height:5px;border-radius:50%;flex:0 0 auto}
.fpack-tag{display:inline-flex;align-items:center;gap:4px;min-height:19px;padding:1px 6px;border-radius: 4px;border:1px solid var(--fpack-line);background:var(--fpack-panel-muted);color:var(--ink-3);font-size: 12px;font-weight:600;white-space:nowrap;flex:0 0 auto}
.fpack-tag.is-soft{background:transparent;font-weight:500}
.fpack-tag.is-ok{color:var(--success);background:var(--success-soft);border-color:color-mix(in srgb,var(--success) 26%,transparent)}
.fpack-tag.is-warn{color:var(--amber);background:var(--amber-soft);border-color:color-mix(in srgb,var(--amber) 26%,transparent)}
.fpack-tag.is-danger{color:var(--danger);background:var(--danger-soft);border-color:color-mix(in srgb,var(--danger) 26%,transparent)}
.fpack-list{display:flex;flex-direction:column;gap:5px;margin:0;padding:0;list-style:none}
.fpack-list li{position:relative;display:flex;align-items:flex-start;gap:5px;font-size: 12px;line-height:1.55;color:var(--ink-2);overflow-wrap:anywhere}
.fpack-list li svg{flex:0 0 auto;margin-top:2px;color:var(--ink-4)}
.fpack-list.is-compact li{font-size: 12px}
.fpack-inline-empty{padding:14px 12px;border:1px dashed var(--fpack-line-strong);border-radius: 10px;color:var(--ink-4);font-size: 12px;text-align:center;background:var(--fpack-panel-muted)}
.fpack-note{display:flex;align-items:flex-start;gap:6px;padding:8px 10px;border-radius: 8px;border:1px solid color-mix(in srgb,var(--accent) 20%,transparent);background:var(--accent-soft);color:var(--ink-2);font-size: 12px;line-height:1.55}
.fpack-note svg{flex:0 0 auto;margin-top:1px;color:var(--accent-strong)}
.fpack-note.is-warn{border-color:color-mix(in srgb,var(--amber) 24%,transparent);background:var(--amber-soft)}
.fpack-note.is-warn svg{color:var(--amber)}
.fpack-two-col{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px;align-items:start}
.fpack-toolbar-line{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:2px 0 10px;flex-wrap:wrap}
.fpack-toolbar-total{font-size: 12px;color:var(--ink-3)}
.fpack-toolbar-total b{color:var(--ink);font-size: 14px;margin-left:4px}

/* 表格 */
.fpack-table-wrap{overflow:auto;border:1px solid var(--fpack-line);border-radius: 10px;background:var(--fpack-panel)}
.fpack-table{width:100%;border-collapse:collapse;min-width:520px}
.fpack-table th,.fpack-table td{padding:7px 9px;border-bottom:1px solid var(--fpack-line);text-align:left;vertical-align:top}
.fpack-table th{position:sticky;top:0;z-index:1;background:var(--fpack-panel-muted);color:var(--ink-4);font-size: 12px;font-weight:600;white-space:nowrap}
.fpack-table td{font-size: 12px;color:var(--ink-2)}
.fpack-table tbody tr:last-child td{border-bottom:0}
.fpack-table tbody tr:hover td{background:color-mix(in srgb,var(--hover) 55%,transparent)}
.fpack-table .is-num{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
.fpack-table.is-compact th,.fpack-table.is-compact td{padding:5px 7px;font-size: 12px}
.fpack-table td b{font-weight:600;color:var(--ink)}

/* 打印工艺 */
.fpack-print-hero{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;border:1px solid var(--fpack-line);border-radius: 10px;background:var(--fpack-panel);padding:12px 14px}
.fpack-print-method{display:flex;align-items:flex-start;gap:9px;min-width:0}
.fpack-print-icon{display:flex;align-items:center;justify-content:center;width:32px;height:32px;flex:0 0 auto;border-radius: 10px;background:var(--accent-soft);color:var(--accent-strong)}
.fpack-print-name{font-size: 14px;font-weight: 600;color:var(--ink)}
.fpack-print-reason{font-size: 12px;color:var(--ink-3);line-height:1.55;margin-top:2px;max-width:620px}
.fpack-print-facts{display:grid;grid-template-columns:auto auto;gap:4px 14px;flex:0 0 auto}
.fpack-print-facts div{display:flex;flex-direction:column;gap:1px}
.fpack-print-facts span{font-size: 12px;color:var(--ink-4)}
.fpack-print-facts b{font-size: 12px;font-weight:600;color:var(--ink);white-space:nowrap}

/* 报价 */
.fpack-quote-hero{display:flex;align-items:flex-start;justify-content:space-between;gap:14px;padding:14px 16px;border:1px solid color-mix(in srgb,var(--accent) 24%,var(--line));border-radius: 10px;background:linear-gradient(120deg,var(--accent-soft),var(--fpack-panel) 70%)}
.fpack-quote-label{font-size: 12px;font-weight:600;color:var(--ink-3)}
.fpack-quote-total{font-size: 30px;font-weight: 600;letter-spacing:-.03em;color:var(--accent-strong);font-variant-numeric:tabular-nums;line-height:1.2;margin:2px 0}
.fpack-quote-sub{font-size: 12px;color:var(--ink-3)}
.fpack-quote-side{display:grid;grid-template-columns:auto auto;gap:4px 14px;min-width:180px}
.fpack-quote-side div{display:flex;flex-direction:column;gap:1px}
.fpack-quote-side span{font-size: 12px;color:var(--ink-4)}
.fpack-quote-side b{font-size: 12px;font-weight:600;color:var(--ink);white-space:nowrap}
.fpack-quote-range{display:flex;align-items:center;gap:10px;padding:8px 12px;border-radius: 10px;border:1px solid var(--fpack-line);background:var(--fpack-panel);font-size: 12px;color:var(--ink-3)}
.fpack-quote-range b{font-size: 14px;color:var(--ink);font-variant-numeric:tabular-nums}
.fpack-bars{display:flex;flex-direction:column;gap:7px}
.fpack-bar-row{display:grid;grid-template-columns:110px minmax(0,1fr) 84px 44px;align-items:center;gap:8px;font-size: 12px}
.fpack-bar-label{color:var(--ink-3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fpack-bar-track{height:7px;border-radius: 4px;background:var(--fpack-panel-muted);overflow:hidden}
.fpack-bar-fill{display:block;height:100%;border-radius: 4px;background:linear-gradient(90deg,var(--accent),color-mix(in srgb,var(--accent) 55%,var(--sky)))}
.fpack-bar-value{text-align:right;font-size: 12px;font-weight:600;color:var(--ink);font-variant-numeric:tabular-nums}
.fpack-bar-pct{text-align:right;color:var(--ink-4);font-variant-numeric:tabular-nums}

/* 风险 */
.fpack-risk-summary{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
.fpack-risk-list{display:flex;flex-direction:column;gap:7px}
.fpack-risk{border:1px solid var(--fpack-line);border-radius: 10px;background:var(--fpack-panel);padding:10px 12px}
.fpack-risk.is-high{border-left:3px solid var(--danger)}
.fpack-risk.is-medium{border-left:3px solid var(--amber)}
.fpack-risk.is-low{border-left:3px solid var(--success)}
.fpack-risk-head{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.fpack-risk-head b{font-size: 14px;font-weight:600;color:var(--ink)}
.fpack-risk-code{font-family:var(--font-mono);font-size: 12px;color:var(--ink-4)}
.fpack-risk p{margin:5px 0 0;font-size: 12px;line-height:1.55;color:var(--ink-2)}
.fpack-risk-suggest{display:flex;align-items:flex-start;gap:5px;margin-top:6px;padding:6px 8px;border-radius: 8px;background:var(--fpack-panel-muted);font-size: 12px;color:var(--ink-3)}
.fpack-risk-suggest svg{flex:0 0 auto;margin-top:1px;color:var(--ink-4)}
.fpack-badge{display:inline-flex;align-items:center;justify-content:center;height:18px;padding:0 6px;border-radius: 4px;font-size: 12px;font-weight:600;flex:0 0 auto}
.fpack-badge.is-high{background:var(--danger-soft);color:var(--danger)}
.fpack-badge.is-medium{background:var(--amber-soft);color:var(--amber)}
.fpack-badge.is-low{background:var(--success-soft);color:var(--success)}
.fpack-risk-mini{display:flex;flex-direction:column;gap:6px;margin:0;padding:0;list-style:none}
.fpack-risk-mini li{display:flex;align-items:flex-start;gap:6px;font-size: 12px;line-height:1.5}
.fpack-risk-mini li div{display:flex;flex-direction:column;gap:1px;min-width:0}
.fpack-risk-mini b{font-weight:600;color:var(--ink)}
.fpack-risk-mini span:not(.fpack-badge){color:var(--ink-3);overflow-wrap:anywhere}

/* 产物 */
.fpack-artifacts{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:6px}
.fpack-artifact{display:flex;align-items:center;gap:8px;min-width:0;padding:6px 9px;border:1px solid var(--fpack-line);border-radius: 8px;background:var(--fpack-panel)}
.fpack-artifact-icon{display:flex;align-items:center;justify-content:center;width:24px;height:24px;flex:0 0 auto;border-radius: 8px;background:var(--fpack-panel-muted);color:var(--ink-3)}
.fpack-artifact-main{min-width:0;flex:1;display:flex;flex-direction:column;gap:1px}
.fpack-artifact-main b{font-size: 12px;font-weight:600;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fpack-artifact-main span{font-family:var(--font-mono);font-size: 12px;color:var(--ink-4);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}

/* 空/错误 */
.fpack-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;min-height:220px;padding:26px 20px;text-align:center;color:var(--ink-3)}
.fpack-empty-icon{display:flex;align-items:center;justify-content:center;width:38px;height:38px;border-radius: 10px;border:1px solid var(--fpack-line);background:var(--fpack-panel-muted);color:var(--ink-4)}
.fpack-empty-title{font-size: 14px;font-weight: 600;color:var(--ink-2)}
.fpack-empty-desc{max-width:440px;font-size: 12px;line-height:1.6;color:var(--ink-4);overflow-wrap:anywhere}
.fpack-error-root{align-items:center;justify-content:center;padding:24px;overflow:auto}
.fpack-error-card{width:100%;max-width:560px;border:1px solid var(--fpack-line);border-radius: 14px;background:var(--fpack-panel);box-shadow:var(--shadow-sm);padding:18px 20px}
.fpack-error-icon{display:flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius: 10px;background:var(--danger-soft);color:var(--danger);margin-bottom:10px}
.fpack-error-card h2{margin:0 0 6px;font-size: 16px;color:var(--ink)}
.fpack-error-card p{margin:0 0 10px;font-size: 14px;color:var(--ink-2);line-height:1.6;overflow-wrap:anywhere}
.fpack-error-actions{display:flex;justify-content:space-between;gap:10px;margin-top:10px;font-size: 12px}

/* 2D 刀模 */
.fpack-drawing{display:flex;flex-direction:column;height:100%;min-height:0;background:var(--fpack-panel)}
.fpack-drawing-bar{display:flex;align-items:center;flex-wrap:wrap;gap:8px;padding:8px 12px;border-bottom:1px solid var(--fpack-line);background:var(--fpack-panel);flex:0 0 auto;min-height:40px}
.fpack-drawing-bar .fpack-chips.is-wrap{order:1;flex-basis:100%}
.fpack-drawing-title{display:inline-flex;align-items:center;gap:6px;min-width:0;font-size: 12px;font-weight:600;color:var(--ink);white-space:nowrap}
.fpack-drawing-title .fpack-muted{font-weight:400;font-size: 12px;overflow:hidden;text-overflow:ellipsis}
.fpack-zoom{display:inline-flex;align-items:center;gap:4px;margin-left:auto;flex:0 0 auto}
.fpack-zoom-value{font-size: 12px;color:var(--ink-3);min-width:36px;text-align:center;font-variant-numeric:tabular-nums}
.fpack-icon-btn{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius: 8px;color:var(--ink-3);border:1px solid transparent;transition:background-color 120ms ease,color 120ms ease}
.fpack-icon-btn:hover{background:var(--hover);color:var(--ink)}
.fpack-btn{display:inline-flex;align-items:center;justify-content:center;gap:5px;height:26px;padding:0 9px;border:1px solid var(--fpack-line);border-radius: 8px;background:var(--fpack-panel);color:var(--ink-2);font-size: 12px;font-weight:500;white-space:nowrap;transition:background-color 120ms ease,border-color 120ms ease,color 120ms ease}
.fpack-btn:hover:not(:disabled){border-color:var(--fpack-line-strong);background:var(--hover);color:var(--ink)}
.fpack-btn.is-primary{background:var(--accent);border-color:var(--accent);color:var(--accent-ink)}
.fpack-btn.is-primary:hover:not(:disabled){background:var(--accent-strong);border-color:var(--accent-strong)}
.fpack-btn.is-sm{height:22px;padding:0 7px;font-size: 12px}
.fpack-drawing-body{display:flex;flex:1;min-height:0}
.fpack-drawing-scroll{flex:1;min-width:0;overflow:auto;padding:12px;background:var(--fpack-canvas)}
.fpack-drawing-canvas{min-width:320px;border:1px solid var(--fpack-line);border-radius: 10px;background:var(--fpack-panel);padding:6px}
.fpack-svg{display:block;width:100%;height:auto;overflow:visible}
.fpack-svg path{vector-effect:non-scaling-stroke}
.fpack-svg path:not([fill]){fill:none}
.fpack-svg .is-cut{stroke-width:1.1}
.fpack-svg .is-crease{stroke-width:.9;stroke-dasharray:5 3}
.fpack-svg .is-bleed{stroke-width:.8;stroke-dasharray:2 2 7 2}
.fpack-svg .is-perf{stroke-width:.9;stroke-dasharray:2 2}
.fpack-svg .is-glue{stroke-width:.9;stroke-dasharray:6 2}
.fpack-svg .is-safe{stroke-width:.9;stroke-dasharray:3 3}
.fpack-svg .is-seal{stroke-width:1;fill:color-mix(in srgb,var(--warning) 15%,transparent)!important}
.fpack-svg .is-zipper{stroke-width:1.6}
.fpack-svg .is-notch{stroke-width:1.8}
.fpack-svg .is-kiss{stroke-width:1.25;stroke-dasharray:9 2 2 2}
.fpack-svg .fpack-roll-cuts{stroke:var(--ink-2);stroke-width:1.1;stroke-dasharray:7 3}
.fpack-svg.is-sheet path{stroke-width:.8}
.fpack-svg-label{fill:var(--ink-2);font-family:var(--font-sans);paint-order:stroke;stroke:var(--surface);stroke-width:.7}
.fpack-svg-dim path{stroke:var(--ink-3);stroke-width:.6}
.fpack-svg-dim text{fill:var(--ink-2);font-family:var(--font-sans);font-size: 2.8px;paint-order:stroke;stroke:var(--surface);stroke-width:.8}
.fpack-drawing-side{width:236px;flex:0 0 auto;border-left:1px solid var(--fpack-line);padding:12px;overflow:auto;background:var(--fpack-panel)}
.fpack-side-title{font-size: 12px;font-weight: 600;color:var(--ink);margin:10px 0 6px;padding-top:8px;border-top:1px solid var(--fpack-line)}
.fpack-side-title:first-child{margin-top:0;padding-top:0;border-top:0}
.fpack-legend{display:flex;flex-direction:column;gap:4px;font-size: 12px;color:var(--ink-3)}
.fpack-legend div{display:flex;align-items:center;gap:6px}
.fpack-legend-line{width:18px;height:2px;border-radius: 2px;flex:0 0 auto}
.fpack-panel-list{display:flex;flex-wrap:wrap;gap:4px}

/* 拼版 */
.fpack-imposition{display:flex;flex-direction:column;height:100%;min-height:0;background:var(--fpack-panel)}
.fpack-imposition-body{display:flex;flex:1;min-height:0}
.fpack-imposition-canvas{flex:1;min-width:0;overflow:auto;padding:12px;background:var(--fpack-canvas)}
.fpack-imposition-side{width:250px;flex:0 0 auto;border-left:1px solid var(--fpack-line);padding:12px;overflow:auto;background:var(--fpack-panel)}
.fpack-svg.is-sheet{background:var(--fpack-panel);border:1px solid var(--fpack-line);border-radius: 10px}
.fpack-sheet-bg{fill:var(--fpack-panel);stroke:var(--ink-3);stroke-width:.7}
.fpack-grip-band{fill:color-mix(in srgb,var(--amber) 14%,transparent);stroke:color-mix(in srgb,var(--amber) 32%,transparent);stroke-width:.4}
.fpack-sheet-note{fill:var(--ink-4);font-family:var(--font-sans);font-size: 6px}
.fpack-cell{fill:transparent;stroke:#aebccb;stroke-width:.35;stroke-dasharray:2 2}
.fpack-line-cut{stroke:#c0392b;stroke-width:.55;fill:none}
.fpack-line-crease{stroke:#2f6fed;stroke-width:.4;stroke-dasharray:2 1.5;fill:none}
.fpack-cell-no{fill:var(--ink-4);font-family:var(--font-mono);font-size: 4px}
.fpack-marks path{stroke:#0b1526;stroke-width:.45;fill:none}
.fpack-cut-wrap{margin:4px 0 6px;border:1px solid var(--fpack-line);border-radius: 8px;padding:4px;background:var(--fpack-panel-muted)}
.fpack-cut-mini{display:block;width:100%;height:auto}
.fpack-cut-sheet{fill:none;stroke:var(--ink-3);stroke-width:.8}
.fpack-cut-piece{fill:color-mix(in srgb,var(--accent) 7%,transparent);stroke:var(--accent);stroke-width:.5}
.fpack-cut-text{fill:var(--ink-4);font-family:var(--font-mono);font-size: 7px}
.fpack-cut-dim{fill:var(--ink-4);font-family:var(--font-sans);font-size: 6px}

/* 3D 查看器 */
.fpack-viewer{display:flex;flex:1;min-height:0;height:100%}
.fpack-viewer-stage{display:flex;flex-direction:column;flex:1;min-width:0;min-height:0}
.fpack-viewer-toolbar{display:flex;align-items:center;gap:7px;padding:7px 11px;border-bottom:1px solid var(--fpack-line);background:var(--fpack-panel);flex:0 0 auto;min-height:40px;flex-wrap:wrap}
.fpack-field{display:inline-flex;align-items:center;gap:6px;min-width:0}
.fpack-field-label{font-size: 12px;color:var(--ink-4);white-space:nowrap}
.fpack-field-value{font-size: 12px;color:var(--ink-2);font-variant-numeric:tabular-nums;min-width:32px;text-align:right}
.fpack-progress-field{flex:1;min-width:120px;max-width:260px}
.fpack-slider{flex:1;min-width:80px;accent-color:var(--accent);height:14px}
.fpack-toolbar-spacer{flex:1}
.fpack-canvas-wrap{position:relative;flex:1;min-height:0;background:radial-gradient(circle at 50% 38%,color-mix(in srgb,var(--accent) 6%,var(--fpack-panel-muted)),var(--fpack-canvas) 72%)}
.fpack-canvas{display:block;width:100%;height:100%;cursor:grab;touch-action:none}
.fpack-canvas:active{cursor:grabbing}
.fpack-canvas-overlay{position:absolute;left:10px;right:10px;bottom:10px;display:flex;align-items:center;gap:6px;flex-wrap:wrap;pointer-events:none}
.fpack-canvas-chip{display:inline-flex;align-items:center;gap:4px;height:21px;padding:0 6px;border-radius: 4px;border:1px solid color-mix(in srgb,var(--fpack-line) 75%,transparent);background:color-mix(in srgb,var(--fpack-panel) 82%,transparent);color:var(--ink-3);font-size: 12px;white-space:nowrap}
.fpack-canvas-chip.is-accent{color:var(--accent-strong);border-color:color-mix(in srgb,var(--accent) 30%,transparent)}
.fpack-canvas-hint{position:absolute;left:12px;top:10px;color:var(--ink-4);font-size: 12px;pointer-events:none}
.fpack-canvas-fallback{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;padding:20px;text-align:center;background:color-mix(in srgb,var(--fpack-panel) 92%,transparent)}
.fpack-steps{width:236px;flex:0 0 auto;border-left:1px solid var(--fpack-line);background:var(--fpack-panel);display:flex;flex-direction:column;min-height:0}
.fpack-steps-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 12px;border-bottom:1px solid var(--fpack-line);flex:0 0 auto}
.fpack-steps-title{font-size: 12px;font-weight: 600;color:var(--ink)}
.fpack-steps-count{font-size: 12px;color:var(--ink-4);font-variant-numeric:tabular-nums}
.fpack-step-list{flex:1;min-height:0;overflow:auto;padding:6px}
.fpack-step{display:flex;align-items:center;gap:7px;width:100%;padding:7px 6px;border-radius: 8px;text-align:left;border:1px solid transparent;transition:background-color 120ms ease,border-color 120ms ease}
.fpack-step:hover{background:var(--hover)}
.fpack-step.is-active{border-color:color-mix(in srgb,var(--accent) 28%,var(--line));background:var(--accent-soft)}
.fpack-step.is-done .fpack-step-index{background:var(--success-soft);color:var(--success);border-color:color-mix(in srgb,var(--success) 30%,transparent)}
.fpack-step-index{display:flex;align-items:center;justify-content:center;width:19px;height:19px;border-radius: 8px;border:1px solid var(--fpack-line);background:var(--fpack-panel-muted);color:var(--ink-4);font-size: 12px;font-weight:600;flex:0 0 auto;font-variant-numeric:tabular-nums}
.fpack-step.is-active .fpack-step-index{background:var(--accent);border-color:var(--accent);color:var(--accent-ink)}
.fpack-step-main{display:flex;flex-direction:column;gap:3px;flex:1;min-width:0}
.fpack-step-name{font-size: 12px;font-weight:500;color:var(--ink-2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fpack-step.is-active .fpack-step-name{color:var(--ink);font-weight:600}
.fpack-step-bar{display:block;height:3px;border-radius: 3px;background:var(--fpack-line);overflow:hidden}
.fpack-step-fill{display:block;height:100%;border-radius:3px;background:var(--accent)}
.fpack-step-pct{font-size: 12px;color:var(--ink-4);min-width:26px;text-align:right;font-variant-numeric:tabular-nums;flex:0 0 auto}
.fpack-step-desc{padding:8px 12px;border-top:1px solid var(--fpack-line);font-size: 12px;line-height:1.5;color:var(--ink-3);flex:0 0 auto;min-height:44px}
.fpack-steps-meta{display:flex;align-items:center;gap:5px;padding:7px 12px;border-top:1px solid var(--fpack-line);flex-wrap:wrap;flex:0 0 auto}
.fpack-steps-note{padding:10px 12px;font-size: 12px;line-height:1.55;color:var(--ink-4)}

/* 窄容器 */
@container (max-width: 700px) {
  .fpack-overview-cols,.fpack-two-col{grid-template-columns:minmax(0,1fr)}
  .fpack-head-price{display:none}
  .fpack-tabs-note{display:none}
  .fpack-meta-item:nth-child(3),.fpack-meta-sep:nth-child(4),.fpack-meta-item:nth-child(9),.fpack-meta-sep:nth-child(8){display:none}
  .fpack-drawing-side,.fpack-imposition-side{width:210px}
  .fpack-print-hero{flex-direction:column}
  .fpack-quote-hero{flex-direction:column}
  .fpack-quote-side{min-width:0;grid-template-columns:repeat(2,auto)}
}
@container (max-width: 680px) {
  .fpack-drawing-body,.fpack-imposition-body{flex-direction:column}
  .fpack-drawing-side,.fpack-imposition-side{width:100%;border-left:0;border-top:1px solid var(--fpack-line);max-height:35%}
  .fpack-viewer{flex-direction:column}
  .fpack-steps{width:100%;border-left:0;border-top:1px solid var(--fpack-line);max-height:34%}
  .fpack-step-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr))}
}
@container (max-width: 560px) {
  .fpack-head{flex-wrap:wrap;gap:6px}
  .fpack-head-side{width:100%;justify-content:space-between}
  .fpack-meta{font-size: 12px;gap:6px}
  .fpack-meta-item:nth-child(n+4),.fpack-meta-sep:nth-child(n+4){display:none}
  .fpack-stat-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
  .fpack-risk-summary{grid-template-columns:repeat(2,minmax(0,1fr))}
  .fpack-quote-total{font-size: 24px}
  .fpack-bar-row{grid-template-columns:90px minmax(0,1fr) 74px 38px}
}
@media (prefers-reduced-motion: reduce) {
  .fpack-root *, .fpack-root *::before, .fpack-root *::after{transition-duration:.001ms !important;animation-duration:.001ms !important}
}
`
