/**
 * 注塑模具方案预览样式（.fmold-*）。
 *
 * 全部颜色、圆角、阴影都取应用 CSS token，浅色 / 深色由宿主 .dark 覆盖；
 * 3D 画布内部调色板由 viewer 从 token 读取后自行管理。尺寸断点用容器查询，
 * 预览面板宽度变化时不依赖窗口宽度。
 */
export const STYLE = `/* 根容器 */
.fmold-root{
  --fmold-canvas:var(--bg);
  --fmold-panel:var(--surface);
  --fmold-focus:color-mix(in srgb,var(--accent) 46%,transparent);
  display:flex;flex-direction:column;height:100%;min-height:0;
  background:var(--fmold-canvas);color:var(--ink);
  font-family:var(--font-sans);font-size: 14px;line-height:1.5;
  container-type:inline-size;
}
.fmold-root *{box-sizing:border-box}
.fmold-root :where(button,select,input){font-family:inherit;font-size:inherit;color:inherit}
.fmold-root :where(button){background:none;border:0;padding:0;margin:0;cursor:pointer}
.fmold-root :where(button:disabled){cursor:not-allowed;opacity:.42}
.fmold-root :focus-visible{outline:none;box-shadow:0 0 0 2px var(--fmold-focus);border-radius: 8px}
.fmold-root ::selection{background:color-mix(in srgb,var(--accent) 22%,transparent)}
.fmold-root code,.fmold-mono{font-family:var(--font-mono)}
.fmold-muted{color:var(--ink-4)}
.fmold-tabular{font-variant-numeric:tabular-nums}

/* 顶部标题条 */
.fmold-head{display:flex;align-items:center;gap:10px;min-height:54px;padding:8px 14px;background:var(--fmold-panel);border-bottom:1px solid var(--line);flex:0 0 auto}
.fmold-emblem{display:flex;align-items:center;justify-content:center;width:32px;height:32px;flex:0 0 auto;border-radius: 10px;border:1px solid color-mix(in srgb,var(--accent) 30%,var(--line));background:linear-gradient(145deg,var(--accent-soft),color-mix(in srgb,var(--accent-soft) 42%,var(--surface)));color:var(--accent-strong)}
.fmold-head-main{min-width:0;flex:1;display:flex;flex-direction:column;gap:2px}
.fmold-title-row{display:flex;align-items:center;gap:8px;min-width:0}
.fmold-name{margin:0;font-size: 16px;font-weight: 600;letter-spacing:-.015em;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.fmold-head-brand{display:inline-flex;align-items:center;height:18px;padding:0 6px;border-radius: 4px;border:1px solid var(--line);background:var(--surface-muted);color:var(--ink-3);font-size: 12px;white-space:nowrap;flex:0 0 auto}
.fmold-meta{display:flex;align-items:center;gap:10px;min-width:0;color:var(--ink-3);font-size: 12px;white-space:nowrap;overflow:hidden}
.fmold-meta-item{display:inline-flex;align-items:center;gap:4px;min-width:0}
.fmold-meta-item svg{flex:0 0 auto;color:var(--ink-4)}
.fmold-meta-sep{width:1px;height:9px;background:var(--line);flex:0 0 auto}
.fmold-head-side{display:flex;align-items:center;gap:6px;flex:0 0 auto}
.fmold-status{display:inline-flex;align-items:center;gap:5px;height:22px;padding:0 7px;border-radius: 8px;border:1px solid transparent;font-size: 12px;font-weight:600;white-space:nowrap;flex:0 0 auto}
.fmold-status-dot{width:5px;height:5px;border-radius:50%;background:currentColor;flex:0 0 auto}
.fmold-status.is-ready{color:var(--success);background:var(--success-soft);border-color:color-mix(in srgb,var(--success) 28%,transparent)}
.fmold-status.is-warn{color:var(--amber);background:var(--amber-soft);border-color:color-mix(in srgb,var(--amber) 28%,transparent)}
.fmold-status.is-err{color:var(--danger);background:var(--danger-soft);border-color:color-mix(in srgb,var(--danger) 28%,transparent)}
.fmold-status.is-idle{color:var(--ink-3);background:var(--surface-muted);border-color:var(--line)}

/* 页签 */
.fmold-tabs{display:flex;align-items:center;gap:12px;padding:0 12px;background:var(--fmold-panel);border-bottom:1px solid var(--line);flex:0 0 auto;min-height:37px}
.fmold-tabgroup{display:flex;align-items:stretch;gap:2px;min-width:0;overflow-x:auto;scrollbar-width:none;-webkit-mask-image:linear-gradient(to right,transparent 0,#000 18px,#000 calc(100% - 18px),transparent 100%);mask-image:linear-gradient(to right,transparent 0,#000 18px,#000 calc(100% - 18px),transparent 100%)}
.fmold-tabgroup::-webkit-scrollbar{display:none}
.fmold-tab{display:inline-flex;align-items:center;justify-content:center;gap:5px;height:36px;padding:0 8px;border-bottom:2px solid transparent;color:var(--ink-3);font-size: 14px;font-weight:500;white-space:nowrap;flex:0 0 auto;transition:color 120ms ease,border-color 120ms ease}
.fmold-tab:hover{color:var(--ink);border-bottom-color:var(--line-strong)}
.fmold-tab.is-active{color:var(--accent-strong);border-bottom-color:var(--accent)}
.fmold-tab-count{display:inline-flex;align-items:center;justify-content:center;min-width:16px;height:16px;padding:0 4px;border-radius: 4px;background:var(--surface-muted);color:var(--ink-4);font-size: 12px;font-weight:600}
.fmold-tab.is-active .fmold-tab-count{background:var(--accent-soft);color:var(--accent-strong)}
.fmold-tab.is-alert .fmold-tab-count{background:var(--danger-soft);color:var(--danger)}
.fmold-tabs-note{display:inline-flex;align-items:center;gap:4px;margin-left:auto;color:var(--ink-4);font-size: 12px;white-space:nowrap;min-width:0;overflow:hidden;text-overflow:ellipsis}

/* 内容区 */
.fmold-body{position:relative;flex:1;min-height:0;display:flex;flex-direction:column}
.fmold-panel{flex:1;min-height:0;overflow:auto;padding:14px 16px 26px}
.fmold-panel.is-flush{padding:0;overflow:hidden;display:flex;flex-direction:column}
.fmold-panel.is-plain{padding:0;overflow:auto;display:block}
.fmold-section{margin-bottom:14px}
.fmold-section:last-child{margin-bottom:0}
.fmold-section-head{display:flex;align-items:center;gap:8px;margin:0 0 8px;min-width:0}
.fmold-section-title{display:inline-flex;align-items:center;gap:6px;margin:0;font-size: 14px;font-weight: 600;color:var(--ink);white-space:nowrap}
.fmold-section-title::before{content:"";width:3px;height:11px;border-radius: 2px;background:var(--accent);flex:0 0 auto}
.fmold-section-sub{color:var(--ink-4);font-size: 12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.fmold-section-side{margin-left:auto;display:inline-flex;align-items:center;gap:6px;flex:0 0 auto}
.fmold-card{border:1px solid var(--line);border-radius: 10px;background:var(--fmold-panel)}
.fmold-card-pad{padding:11px 13px}
.fmold-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(148px,1fr));gap:8px}
.fmold-stat{display:flex;flex-direction:column;gap:3px;padding:9px 11px;border:1px solid var(--line);border-radius: 10px;background:var(--fmold-panel);min-width:0}
.fmold-stat-label{font-size: 12px;font-weight:600;color:var(--ink-4);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fmold-stat-value{font-size: 16px;font-weight: 600;letter-spacing:-.01em;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-variant-numeric:tabular-nums}
.fmold-stat-value.is-accent{color:var(--accent-strong)}
.fmold-stat-sub{font-size: 12px;color:var(--ink-4);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fmold-overview-cols{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px;align-items:start}
.fmold-headline{display:flex;align-items:flex-start;gap:8px;padding:9px 12px;border:1px solid color-mix(in srgb,var(--accent) 22%,var(--line));border-radius: 10px;background:var(--accent-soft);color:var(--accent-strong);font-size: 12px;line-height:1.55;margin-bottom:12px}
.fmold-headline svg{flex:0 0 auto;margin-top:1px}
.fmold-kv{display:grid;grid-template-columns:auto minmax(0,1fr);gap:0;font-size: 12px}
.fmold-kv-row{display:contents}
.fmold-kv-label{padding:4px 10px 4px 0;color:var(--ink-3);white-space:nowrap;border-bottom:1px dashed color-mix(in srgb,var(--line) 72%,transparent)}
.fmold-kv-value{padding:4px 0;color:var(--ink);text-align:right;font-variant-numeric:tabular-nums;border-bottom:1px dashed color-mix(in srgb,var(--line) 72%,transparent);overflow-wrap:anywhere}
.fmold-kv-row:last-child .fmold-kv-label,.fmold-kv-row:last-child .fmold-kv-value{border-bottom:0}
.fmold-chips{display:flex;align-items:center;flex-wrap:wrap;gap:5px}
.fmold-chip{display:inline-flex;align-items:center;justify-content:center;gap:4px;height:24px;padding:0 8px;border:1px solid var(--line);border-radius: 8px;background:var(--fmold-panel);color:var(--ink-3);font-size: 12px;font-weight:500;white-space:nowrap;transition:background-color 120ms ease,border-color 120ms ease,color 120ms ease}
.fmold-chip:hover:not(:disabled){border-color:var(--line-strong);background:var(--hover);color:var(--ink)}
.fmold-chip.is-on{border-color:color-mix(in srgb,var(--accent) 30%,var(--line));background:var(--accent-soft);color:var(--accent-strong)}
.fmold-chip.is-sm{height:21px;padding:0 6px;font-size: 12px}
.fmold-badge{display:inline-flex;align-items:center;gap:4px;height:19px;padding:0 6px;border-radius: 4px;border:1px solid var(--line);background:var(--surface-muted);color:var(--ink-3);font-size: 12px;font-weight:600;white-space:nowrap;flex:0 0 auto}
.fmold-badge.is-high{color:var(--danger);background:var(--danger-soft);border-color:color-mix(in srgb,var(--danger) 26%,transparent)}
.fmold-badge.is-medium{color:var(--amber);background:var(--amber-soft);border-color:color-mix(in srgb,var(--amber) 26%,transparent)}
.fmold-badge.is-low{color:var(--success);background:var(--success-soft);border-color:color-mix(in srgb,var(--success) 26%,transparent)}
.fmold-badge.is-accent{color:var(--accent-strong);background:var(--accent-soft);border-color:color-mix(in srgb,var(--accent) 26%,transparent)}
.fmold-list{display:flex;flex-direction:column;gap:5px;margin:0;padding:0;list-style:none}
.fmold-list-item{position:relative;padding-left:14px;font-size: 12px;line-height:1.55;color:var(--ink-2);overflow-wrap:anywhere}
.fmold-list-item::before{content:"";position:absolute;left:3px;top:.62em;width:4px;height:4px;border-radius:50%;background:var(--ink-4)}
.fmold-list-item.is-assume::before,.fmold-list-item.is-bound::before{background:var(--amber);border-radius: 1px;width:5px;height:2px;top:.86em}
.fmold-list-item.is-warn::before{background:var(--danger);border-radius: 1px;width:5px;height:2px;top:.86em}
.fmold-note{display:flex;align-items:flex-start;gap:6px;padding:7px 10px;border-radius: 8px;border:1px solid color-mix(in srgb,var(--amber) 24%,transparent);background:var(--amber-soft);color:var(--ink-2);font-size: 12px;line-height:1.55}
.fmold-note svg{flex:0 0 auto;margin-top:1px;color:var(--amber)}
.fmold-note.is-danger{border-color:color-mix(in srgb,var(--danger) 24%,transparent);background:var(--danger-soft)}
.fmold-note.is-danger svg{color:var(--danger)}
.fmold-artifacts{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:6px}
.fmold-artifact{display:flex;align-items:center;gap:8px;min-width:0;padding:6px 9px;border:1px solid var(--line);border-radius: 8px;background:var(--fmold-panel)}
.fmold-artifact-main{min-width:0;flex:1;display:flex;flex-direction:column;gap:1px}
.fmold-artifact-label{font-size: 12px;font-weight:600;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fmold-artifact-path{font-family:var(--font-mono);font-size: 12px;color:var(--ink-4);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fmold-artifact-format{flex:0 0 auto}

/* 空状态 / 错误状态 */
.fmold-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;min-height:180px;padding:26px 20px;text-align:center;color:var(--ink-3)}
.fmold-empty-icon{display:flex;align-items:center;justify-content:center;width:38px;height:38px;border-radius: 10px;border:1px solid var(--line);background:var(--surface-muted);color:var(--ink-4)}
.fmold-empty-title{font-size: 14px;font-weight: 600;color:var(--ink-2)}
.fmold-empty-desc{max-width:420px;font-size: 12px;line-height:1.6;color:var(--ink-4);overflow-wrap:anywhere}
.fmold-error-body{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;padding:24px;overflow:auto}
.fmold-error-card{width:100%;max-width:540px;border:1px solid var(--line);border-radius: 14px;background:var(--fmold-panel);box-shadow:var(--shadow-sm);padding:18px 20px}
.fmold-error-title{display:flex;align-items:center;gap:7px;font-size: 14px;font-weight: 600;color:var(--danger)}
.fmold-error-text{margin-top:8px;font-size: 12px;line-height:1.6;color:var(--ink-3);overflow-wrap:anywhere}
.fmold-error-hint{margin-top:6px;font-size: 12px;line-height:1.6;color:var(--ink-2);overflow-wrap:anywhere}
.fmold-error-actions{display:flex;align-items:center;gap:6px;margin-top:14px;flex-wrap:wrap}
.fmold-btn{display:inline-flex;align-items:center;justify-content:center;gap:5px;height:28px;padding:0 10px;border:1px solid var(--line);border-radius: 8px;background:var(--fmold-panel);color:var(--ink-2);font-size: 12px;font-weight:600;white-space:nowrap;transition:background-color 120ms ease,border-color 120ms ease,color 120ms ease}
.fmold-btn:hover:not(:disabled){border-color:var(--line-strong);background:var(--hover);color:var(--ink)}
.fmold-btn.is-primary{border-color:transparent;background:var(--accent);color:var(--accent-ink)}
.fmold-btn.is-primary:hover:not(:disabled){background:var(--accent-strong)}
.fmold-btn.is-sm{height:24px;padding:0 7px;font-size: 12px;border-radius: 8px}
.fmold-icon-btn{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius: 8px;color:var(--ink-4);transition:background-color 120ms ease,color 120ms ease;flex:0 0 auto}
.fmold-icon-btn:hover:not(:disabled){background:var(--hover);color:var(--ink)}
.fmold-icon-btn.is-on{color:var(--accent-strong);background:var(--accent-soft)}
.fmold-icon-btn.is-danger:hover:not(:disabled){color:var(--danger);background:var(--danger-soft)}

/* 3D 视图 */
.fmold-viewer{flex:1;min-height:0;display:grid;grid-template-columns:minmax(0,1fr) 262px;overflow:hidden}
.fmold-native3d{display:flex;flex-direction:column;height:100%;min-height:0;background:var(--surface)}
.fmold-loading{display:flex;flex:1;flex-direction:column;align-items:center;justify-content:center;gap:8px;min-height:160px;padding:24px;color:var(--ink-4);font-size: 12px}
.fmold-spinner{width:16px;height:16px;border-radius:50%;border:2px solid var(--line);border-top-color:var(--accent);animation:fmold-spin 720ms linear infinite}
@keyframes fmold-spin{to{transform:rotate(360deg)}}
.fmold-native3d-main{display:flex;flex:1;min-height:0;min-width:0}
.fmold-native3d-stage{display:flex;flex-direction:column;flex:1;min-width:0;min-height:0}
.fmold-native3d-side{display:flex;flex-direction:column;flex:0 0 210px;min-height:0;border-left:1px solid var(--line);background:var(--surface-muted)}
.fmold-native3d-side-head{display:flex;align-items:center;gap:8px;flex:0 0 auto;min-height:34px;padding:6px 10px;border-bottom:1px solid var(--line);font-size: 12px;font-weight:600;color:var(--ink)}
.fmold-native3d-side-head b{margin-left:auto;font-weight:600;color:var(--ink-3);font-variant-numeric:tabular-nums}
.fmold-native3d-side-list{flex:1;min-height:0;overflow:auto;padding:3px 0}
.fmold-native3d-part{display:flex;align-items:center;gap:6px;min-height:23px;padding:2px 9px;font-size: 12px;color:var(--ink-2)}
.fmold-native3d-part:hover{background:var(--hover)}
.fmold-native3d-part-dot{width:7px;height:7px;border-radius: 2px;flex:0 0 auto}
.fmold-native3d-part-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fmold-native3d-part-cat{margin-left:auto;flex:0 0 auto;color:var(--ink-4);font-size: 12px}
.fmold-native3d-part-actions{display:flex;gap:2px;margin-left:auto;flex:0 0 auto}
.fmold-native3d-part-actions button{width:20px;height:18px;border:1px solid transparent;border-radius: 4px;background:transparent;color:var(--ink-4);font-size: 12px;line-height:1;cursor:pointer}
.fmold-native3d-part-actions button:hover{border-color:var(--line);background:var(--surface);color:var(--ink-2)}
.fmold-native3d-part.is-hidden{opacity:.42}
.fmold-native3d-part.is-isolated{background:var(--accent-soft)}
.fmold-native3d-part.is-isolated .fmold-native3d-part-name{color:var(--accent-strong)}
.fmold-native3d-bar{display:flex;align-items:center;gap:8px;flex:0 0 auto;min-height:32px;padding:5px 10px;border-bottom:1px solid var(--line);background:var(--surface-muted);font-size: 12px;color:var(--ink-2)}
.fmold-native3d-toolbar{display:flex;align-items:center;gap:5px;flex-wrap:wrap;flex:0 0 auto;min-height:34px;padding:5px 10px;border-bottom:1px solid var(--line);background:var(--surface-muted);font-size: 12px;color:var(--ink-2)}
.fmold-native3d-sep{width:1px;height:16px;background:var(--line);margin:0 2px}
.fmold-native3d-explode{display:flex;align-items:center;gap:5px;margin-left:auto;color:var(--ink-3);font-size: 12px;white-space:nowrap}
.fmold-native3d-explode input{width:90px;accent-color:var(--accent)}
.fmold-native3d-explode b{min-width:28px;color:var(--ink-2);font-weight:600;font-variant-numeric:tabular-nums}
.fmold-native3d-action.is-active{background:var(--accent-soft);border-color:color-mix(in srgb,var(--accent) 40%,transparent);color:var(--accent-strong)}
.fmold-native3d-title{font-weight:600;color:var(--ink)}
.fmold-native3d-action{margin-left:auto;height:23px;padding:0 9px;border:1px solid var(--line-strong);border-radius: 8px;background:transparent;color:var(--accent-strong);font-size: 12px;white-space:nowrap;cursor:pointer}
.fmold-native3d-action:hover{background:var(--accent-soft)}
.fmold-native3d-error{color:var(--danger);font-size: 12px;overflow-wrap:anywhere}
.fmold-native3d-body{display:flex;flex:1;min-height:0;overflow:hidden}
.fmold-native3d-body>div{width:100%;height:100%;min-height:0}
.fmold-viewer-stage{position:relative;display:flex;flex-direction:column;min-width:0;min-height:0;background:var(--surface-muted)}
.fmold-viewer-toolbar{display:flex;align-items:center;gap:7px;flex-wrap:wrap;padding:6px 10px;background:var(--fmold-panel);border-bottom:1px solid var(--line);flex:0 0 auto;min-height:38px;z-index:2}
.fmold-field{display:inline-flex;align-items:center;gap:5px;min-width:0;flex:0 1 auto}
.fmold-field-label{font-size: 12px;font-weight:600;color:var(--ink-4);white-space:nowrap}
.fmold-slider{width:96px;height:16px;accent-color:var(--accent);cursor:pointer;flex:0 1 auto;min-width:64px}
.fmold-field-value{min-width:34px;font-family:var(--font-mono);font-size: 12px;color:var(--ink-3);font-variant-numeric:tabular-nums;text-align:right}
.fmold-toolbar-spacer{flex:1 1 8px;min-width:2px}
.fmold-opening-warning{flex:0 0 auto;max-height:5.5em;overflow:auto;overflow-wrap:anywhere;padding:6px 10px;border-bottom:1px solid var(--line);background:var(--warning-soft);color:var(--ink-2);font-size:12px;line-height:1.5}
.fmold-opening-warning strong{margin-right:8px;font-weight:600;color:var(--warning-strong)}
.fmold-viewer-host{position:relative;flex:1;min-height:0;overflow:hidden}
.fmold-canvas{display:block;width:100%;height:100%}
.fmold-canvas-overlay{position:absolute;left:10px;top:10px;display:flex;align-items:center;flex-wrap:wrap;gap:5px;pointer-events:none;z-index:1;max-width:calc(100% - 20px)}
.fmold-canvas-chip{display:inline-flex;align-items:center;gap:4px;height:21px;padding:0 7px;border-radius: 8px;border:1px solid color-mix(in srgb,var(--line) 86%,transparent);background:color-mix(in srgb,var(--fmold-panel) 88%,transparent);color:var(--ink-2);font-size: 12px;font-weight:500;white-space:nowrap;box-shadow:var(--shadow-sm)}
.fmold-canvas-chip.is-accent{color:var(--accent-strong);border-color:color-mix(in srgb,var(--accent) 26%,transparent)}
.fmold-canvas-chip[title]{pointer-events:auto;cursor:help}
.fmold-canvas-chip.is-warn{color:var(--amber);border-color:color-mix(in srgb,var(--amber) 30%,transparent);background:var(--amber-soft)}
.fmold-canvas-hint{position:absolute;right:10px;bottom:8px;color:var(--ink-4);font-size: 12px;pointer-events:none;z-index:1;text-shadow:0 1px 0 var(--surface)}
.fmold-canvas-fallback{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:24px;text-align:center;background:var(--surface-muted);z-index:2}
.fmold-canvas-fallback-title{display:flex;align-items:center;gap:6px;font-size: 14px;font-weight: 600;color:var(--ink-2)}
.fmold-canvas-fallback-desc{max-width:400px;font-size: 12px;line-height:1.6;color:var(--ink-4);overflow-wrap:anywhere}
.fmold-parts{display:flex;flex-direction:column;min-height:0;min-width:0;background:var(--fmold-panel);border-left:1px solid var(--line)}
.fmold-parts-head{display:flex;align-items:center;gap:6px;padding:8px 10px;border-bottom:1px solid var(--line);flex:0 0 auto;min-height:34px}
.fmold-parts-title{font-size: 12px;font-weight: 600;color:var(--ink-2);white-space:nowrap}
.fmold-parts-actions{margin-left:auto;display:inline-flex;align-items:center;gap:2px;flex:0 0 auto}
.fmold-parts-list{flex:1;min-height:0;overflow:auto;padding:3px 0}
.fmold-part-row{display:flex;align-items:center;gap:6px;padding:4px 9px 4px 10px;border-bottom:1px solid color-mix(in srgb,var(--line) 56%,transparent);min-width:0;transition:background-color 120ms ease}
.fmold-part-row:hover{background:var(--hover)}
.fmold-part-row.is-hidden .fmold-part-main{opacity:.45}
.fmold-part-row.is-isolated{background:var(--accent-soft)}
/* 定位产品时高亮产品行，与画布自发光强调同语义。 */
.fmold-part-row.is-product{background:color-mix(in srgb,var(--amber) 10%,transparent)}
.fmold-part-row.is-product .fmold-part-swatch{box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--amber) 55%,transparent)}
.fmold-part-swatch{width:9px;height:9px;border-radius: 2px;flex:0 0 auto;box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--ink) 16%,transparent)}
.fmold-part-main{min-width:0;flex:1;display:flex;flex-direction:column;gap:0}
.fmold-part-name{font-size: 12px;font-weight:500;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fmold-part-cat{font-size: 12px;color:var(--ink-4);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fmold-part-actions{display:inline-flex;align-items:center;gap:1px;flex:0 0 auto;opacity:.72;transition:opacity 120ms ease}
.fmold-part-row:hover .fmold-part-actions,.fmold-part-row.is-isolated .fmold-part-actions{opacity:1}

/* 2D 图纸 */
.fmold-drawing{flex:1;min-height:0;display:flex;flex-direction:column;overflow:hidden}
.fmold-drawing-toolbar{display:flex;align-items:center;gap:7px;flex-wrap:wrap;padding:7px 12px;background:var(--fmold-panel);border-bottom:1px solid var(--line);flex:0 0 auto;min-height:40px}
.fmold-select{height:28px;max-width:260px;min-width:0;padding:0 24px 0 8px;border:1px solid var(--line);border-radius: 8px;background:var(--fmold-panel);color:var(--ink-2);font-size: 12px;appearance:none;background-image:linear-gradient(45deg,transparent 50%,var(--ink-4) 50%),linear-gradient(135deg,var(--ink-4) 50%,transparent 50%);background-position:calc(100% - 13px) 12px,calc(100% - 9px) 12px;background-size:4px 4px,4px 4px;background-repeat:no-repeat;transition:border-color 120ms ease,background-color 120ms ease}
.fmold-select:hover:not(:disabled){border-color:var(--line-strong);background-color:var(--hover)}
.fmold-select:disabled{opacity:.5}
.fmold-drawing-meta{display:inline-flex;align-items:center;gap:8px;min-width:0;color:var(--ink-4);font-size: 12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fmold-zoom{display:inline-flex;align-items:center;height:28px;border:1px solid var(--line);border-radius: 8px;background:var(--fmold-panel);overflow:hidden;flex:0 0 auto}
.fmold-zoom .fmold-icon-btn{width:26px;height:27px;border-radius:0}
.fmold-zoom .fmold-icon-btn + .fmold-icon-btn,.fmold-zoom-value + .fmold-icon-btn{border-left:1px solid var(--line)}
.fmold-zoom-value{display:inline-flex;align-items:center;justify-content:center;min-width:48px;height:27px;padding:0 6px;color:var(--ink-2);font-family:var(--font-mono);font-size: 12px;font-variant-numeric:tabular-nums;white-space:nowrap}
.fmold-drawing-stage{flex:1;min-height:0;overflow:auto;padding:16px;display:flex;align-items:flex-start;justify-content:center;background:var(--fmold-canvas)}
.fmold-drawing-sheet{flex:0 0 auto;min-width:280px;background:#ffffff;border:1px solid var(--line-strong);border-radius: 3px;box-shadow:var(--shadow-md);overflow:hidden;transition:width 160ms cubic-bezier(.2,.7,.2,1)}
.fmold-drawing-sheet svg{display:block;width:100%;height:auto}
.fmold-drawing-note{display:flex;align-items:center;justify-content:center;padding:3px 8px;background:#ffffff;border-top:1px solid color-mix(in srgb,var(--line) 70%,transparent);color:#5b6573;font-size: 12px}

/* 表格 */
.fmold-table-toolbar{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:7px 12px;background:var(--fmold-panel);border-bottom:1px solid var(--line);flex:0 0 auto;min-height:40px}
.fmold-process-toolbar{margin:0 0 10px;border:1px solid var(--line);border-radius: 10px;padding:8px 12px;background:var(--fmold-panel)}
.fmold-table-scroll{overflow:auto;min-width:0}
.fmold-table{width:100%;border-collapse:collapse;font-size: 12px;font-variant-numeric:tabular-nums}
.fmold-table th{position:sticky;top:0;z-index:1;padding:6px 9px;border-bottom:1px solid var(--line);background:var(--surface-muted);color:var(--ink-3);font-size: 12px;font-weight: 600;text-align:left;white-space:nowrap}
.fmold-table td{padding:5px 9px;border-bottom:1px solid color-mix(in srgb,var(--line) 62%,transparent);color:var(--ink-2);vertical-align:top;line-height:1.5}
.fmold-table tbody tr:hover td{background:var(--hover)}
.fmold-table .is-num{text-align:right;white-space:nowrap}
.fmold-table .is-mono{font-family:var(--font-mono);font-size: 12px}
.fmold-table .is-strong{color:var(--ink);font-weight:600}
.fmold-table-foot{display:flex;align-items:center;justify-content:flex-end;gap:16px;padding:8px 12px;border-top:1px solid var(--line);background:var(--surface-muted);font-size: 12px;color:var(--ink-3);flex-wrap:wrap}
.fmold-table-foot strong{color:var(--ink);font-weight: 600;font-variant-numeric:tabular-nums}
.fmold-stage-group{border:1px solid var(--line);border-radius: 10px;background:var(--fmold-panel);overflow:hidden;margin-bottom:9px}
.fmold-stage-head{display:flex;align-items:center;gap:8px;padding:7px 11px;background:var(--surface-muted);border-bottom:1px solid var(--line);min-width:0;flex-wrap:wrap}
.fmold-stage-name{display:inline-flex;align-items:center;gap:6px;font-size: 12px;font-weight: 600;color:var(--ink)}
.fmold-stage-index{display:inline-flex;align-items:center;justify-content:center;min-width:17px;height:17px;padding:0 4px;border-radius: 4px;background:var(--accent-soft);color:var(--accent-strong);font-size: 12px;font-weight: 600}
.fmold-stage-meta{margin-left:auto;display:inline-flex;align-items:center;gap:10px;color:var(--ink-4);font-size: 12px;white-space:nowrap;font-variant-numeric:tabular-nums}
.fmold-tag{display:inline-flex;align-items:center;height:17px;padding:0 5px;border-radius: 3px;background:var(--surface-muted);border:1px solid var(--line);color:var(--ink-3);font-size: 12px;font-weight:500;white-space:nowrap}
.fmold-table-empty{padding:8px 12px;color:var(--ink-4);font-size: 12px}

/* 报价 */
.fmold-quote-summary{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px;margin-bottom:12px}
.fmold-quote-total{display:flex;flex-direction:column;gap:2px;padding:10px 12px;border:1px solid color-mix(in srgb,var(--accent) 26%,var(--line));border-radius: 10px;background:var(--accent-soft);min-width:0}
.fmold-quote-total-label{font-size: 12px;font-weight:600;color:var(--accent-strong)}
.fmold-quote-total-value{font-size: 20px;font-weight: 600;letter-spacing:-.02em;color:var(--accent-strong);font-variant-numeric:tabular-nums;white-space:nowrap}
.fmold-quote-total-sub{font-size: 12px;color:var(--ink-3)}
.fmold-group-row{display:grid;grid-template-columns:minmax(90px,150px) minmax(0,1fr) 92px 48px;align-items:center;gap:10px;padding:4px 0}
.fmold-group-name{font-size: 12px;color:var(--ink-2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fmold-bar-track{height:6px;border-radius: 999px;background:var(--surface-muted);overflow:hidden;min-width:40px}
.fmold-bar-fill{display:block;height:100%;border-radius: 999px;background:var(--accent);transition:width 180ms cubic-bezier(.2,.7,.2,1)}
.fmold-group-amount{font-size: 12px;color:var(--ink);text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
.fmold-group-share{font-size: 12px;color:var(--ink-4);text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
.fmold-quote-block{margin-bottom:14px}
.fmold-quote-block:last-child{margin-bottom:0}
.fmold-quote-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px}
.fmold-terms{display:grid;grid-template-columns:auto minmax(0,1fr);gap:4px 12px;font-size: 12px;line-height:1.55}
.fmold-terms-label{color:var(--ink-4);white-space:nowrap}
.fmold-terms-value{color:var(--ink-2);overflow-wrap:anywhere}
.fmold-sensitivity-scroll{overflow-x:auto}
.fmold-sensitivity td.is-best{color:var(--accent-strong);font-weight: 600;background:var(--accent-soft)}

/* 风险 */
.fmold-risk-counts{display:inline-flex;align-items:center;gap:5px;flex-wrap:wrap}
.fmold-risk-list{display:flex;flex-direction:column;gap:8px}
.fmold-risk{border:1px solid var(--line);border-left:3px solid var(--ink-4);border-radius: 10px;background:var(--fmold-panel);padding:9px 12px;min-width:0}
.fmold-risk.is-high{border-left-color:var(--danger)}
.fmold-risk.is-medium{border-left-color:var(--amber)}
.fmold-risk.is-low{border-left-color:var(--success)}
.fmold-risk-head{display:flex;align-items:center;gap:7px;min-width:0;flex-wrap:wrap}
.fmold-risk-title{font-size: 14px;font-weight: 600;color:var(--ink);min-width:0;overflow-wrap:anywhere}
.fmold-risk-code{margin-left:auto;font-family:var(--font-mono);font-size: 12px;color:var(--ink-4);white-space:nowrap;flex:0 0 auto}
.fmold-risk-detail{margin-top:5px;font-size: 12px;line-height:1.6;color:var(--ink-2);overflow-wrap:anywhere}
.fmold-risk-suggestion{margin-top:6px;padding:6px 9px;border-radius: 8px;background:var(--surface-muted);font-size: 12px;line-height:1.6;color:var(--ink-3);overflow-wrap:anywhere}
.fmold-risk-suggestion b{color:var(--ink-2);font-weight:600}

/* 制造页：加工摘要、耗时、干涉检查 */
.fmold-mfg{display:flex;flex-direction:column;min-width:0}
.fmold-mfg-banner{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;padding:7px 10px;border:1px solid var(--line);border-radius: 10px;background:var(--surface-muted);font-size: 12px;color:var(--ink-3)}
.fmold-mfg-banner-text{min-width:0;overflow-wrap:anywhere}
.fmold-mfg-banner-summary{margin-left:auto;color:var(--ink-4);font-size: 12px;white-space:nowrap}
.fmold-mfg-cards{margin-bottom:12px}
.fmold-mfg-cols{margin-bottom:14px;align-items:stretch}
.fmold-stat-value.is-bad{color:var(--danger)}
.fmold-mfg-timing{display:flex;flex-direction:column;gap:6px}
.fmold-mfg-timing-row{display:flex;align-items:baseline;justify-content:space-between;gap:10px;font-size: 12px}
.fmold-mfg-timing-label{color:var(--ink-3)}
.fmold-mfg-timing-value{font-weight: 600;color:var(--ink);font-variant-numeric:tabular-nums}
.fmold-mfg-timing-total{display:flex;align-items:baseline;justify-content:space-between;margin-top:2px;padding-top:6px;border-top:1px dashed var(--line);font-size: 12px;color:var(--ink-3)}
.fmold-mfg-timing-total b{color:var(--ink-2);font-weight: 600;font-variant-numeric:tabular-nums}
.fmold-mfg-breakdown{display:flex;flex-wrap:wrap;gap:4px}
.fmold-mfg-chip{display:inline-flex;align-items:center;gap:5px;height:20px;padding:0 6px;border-radius: 4px;border:1px solid var(--line);background:var(--surface-muted);color:var(--ink-4);font-size: 12px;white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis}
.fmold-mfg-chip b{color:var(--ink-2);font-weight: 600;font-variant-numeric:tabular-nums}
.fmold-mfg-drawings{display:flex;flex-wrap:wrap;gap:4px;margin-top:8px}
.fmold-mfg-drawings .fmold-tag{max-width:100%;overflow:hidden;text-overflow:ellipsis}

/* 工艺可行性判定 */
.fmold-fit{display:flex;flex-direction:column;gap:6px;margin-bottom:12px;padding:10px 12px;border:1px solid color-mix(in srgb,var(--accent) 20%,var(--line));border-left:3px solid var(--accent);border-radius: 10px;background:var(--accent-soft);min-width:0}
.fmold-fit.is-warn{border-color:color-mix(in srgb,var(--amber) 26%,var(--line));border-left-color:var(--amber);background:color-mix(in srgb,var(--amber-soft) 62%,var(--surface))}
.fmold-fit.is-bad{border-color:color-mix(in srgb,var(--danger) 26%,var(--line));border-left-color:var(--danger);background:color-mix(in srgb,var(--danger-soft) 62%,var(--surface))}
.fmold-fit-head{display:flex;align-items:center;gap:7px;flex-wrap:wrap;min-width:0}
.fmold-fit-title{min-width:0;flex:1;font-size: 12px;font-weight:600;color:var(--ink);overflow-wrap:anywhere}
.fmold-fit-confidence{flex:0 0 auto;font-size: 12px;color:var(--ink-3);white-space:nowrap}
.fmold-fit-meta{font-size: 12px;color:var(--ink-3);overflow-wrap:anywhere}
.fmold-fit-list{display:flex;flex-direction:column;gap:3px;margin:0;padding:0;list-style:none}
.fmold-fit-item{position:relative;padding-left:12px;font-size: 12px;line-height:1.55;color:var(--ink-2);overflow-wrap:anywhere}
.fmold-fit-item::before{content:"";position:absolute;left:2px;top:.66em;width:4px;height:4px;border-radius:50%;background:var(--amber)}
.fmold-fit.is-bad .fmold-fit-item::before{background:var(--danger)}
.fmold-fit-item b{font-weight:600;color:var(--ink-2)}
.fmold-fit-alt,.fmold-fit-disclaimer{font-size: 12px;color:var(--ink-3);line-height:1.55;overflow-wrap:anywhere}
.fmold-badge.is-ok{color:var(--success);background:var(--success-soft);border-color:color-mix(in srgb,var(--success) 26%,transparent)}
.fmold-badge.is-bad{color:var(--danger);background:var(--danger-soft);border-color:color-mix(in srgb,var(--danger) 26%,transparent)}

/* 干涉检查卡片 */
.fmold-interference{overflow:hidden}
.fmold-interference.is-warn{border-color:color-mix(in srgb,var(--danger) 26%,var(--line))}
.fmold-interference-summary{display:flex;align-items:center;gap:14px;flex-wrap:wrap;padding:9px 12px;border-bottom:1px solid var(--line);background:var(--surface-muted)}
.fmold-interference-count{display:flex;flex-direction:column;gap:1px;min-width:62px}
.fmold-interference-count-label{font-size: 12px;color:var(--ink-4);white-space:nowrap}
.fmold-interference-count b{font-size: 16px;color:var(--ink);font-weight: 600;font-variant-numeric:tabular-nums;white-space:nowrap}
.fmold-interference-count.is-bad b{color:var(--danger)}
.fmold-validation-summary{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:8px 12px;border-bottom:1px solid var(--line);background:var(--surface-muted)}
.fmold-validation-chip{display:inline-flex;align-items:center;gap:4px;height:22px;padding:0 8px;border-radius: 8px;border:1px solid var(--line);font-size: 12px;color:var(--ink-3)}
.fmold-validation-chip.is-ok{color:var(--success);border-color:color-mix(in srgb,var(--success) 26%,transparent);background:var(--success-soft)}
.fmold-validation-chip.is-warn{color:var(--amber);border-color:color-mix(in srgb,var(--amber) 26%,transparent);background:var(--amber-soft)}
.fmold-validation-chip.is-bad{color:var(--danger);border-color:color-mix(in srgb,var(--danger) 26%,transparent);background:var(--danger-soft)}
.fmold-validation-chip b{font-variant-numeric:tabular-nums}
.fmold-validation-note{font-size: 12px;color:var(--ink-4);line-height:1.45}
.fmold-validation-table td:last-child{color:var(--ink-2)}
.fmold-mechanism .fmold-cards{margin-bottom:10px}
.fmold-mechanism-table td:last-child{color:var(--ink-2)}
.fmold-interference-criterion{display:flex;align-items:flex-start;gap:7px;padding:8px 12px;border-bottom:1px solid color-mix(in srgb,var(--line) 70%,transparent);font-size: 12px;line-height:1.55;color:var(--ink-3);overflow-wrap:anywhere}
.fmold-interference-criterion-label{flex:0 0 auto;color:var(--ink-4);font-weight:600}
.fmold-interference-table .fmold-interference-reason{max-width:220px;min-width:120px;overflow-wrap:anywhere}
.fmold-interference-ok{display:flex;align-items:center;gap:7px;padding:10px 12px;color:var(--success);font-size: 12px}
.fmold-interference .fmold-note{margin:10px 12px}
.fmold-interference-expect{padding:8px 12px;border-top:1px dashed color-mix(in srgb,var(--line) 80%,transparent);font-size: 12px;color:var(--ink-4);overflow-wrap:anywhere}

/* BOM 卡片化：与工艺页一致的内边距与圆角 */
.fmold-bom{display:flex;flex-direction:column;min-width:0}
.fmold-bom-toolbar{margin:0 0 10px;border:1px solid var(--line);border-radius: 10px;padding:8px 12px;background:var(--fmold-panel)}
.fmold-bom-card{display:flex;flex-direction:column;overflow:hidden}

/* 报价估算区间 */
.fmold-estimate{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:12px;padding:11px 13px;border:1px solid color-mix(in srgb,var(--accent) 26%,var(--line));border-left:3px solid var(--accent);border-radius: 10px;background:var(--accent-soft);min-width:0}
.fmold-estimate-main{display:flex;flex-direction:column;gap:2px;min-width:0}
.fmold-estimate-label{font-size: 12px;font-weight:600;color:var(--accent-strong)}
.fmold-estimate-typical{font-size: 24px;font-weight: 600;letter-spacing:-.02em;color:var(--accent-strong);font-variant-numeric:tabular-nums;white-space:nowrap}
.fmold-estimate-range{font-size: 12px;color:var(--ink-2);font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.fmold-estimate-note{font-size: 12px;color:var(--ink-3)}
.fmold-estimate-side{display:flex;flex-direction:column;align-items:flex-end;gap:5px;min-width:0}
.fmold-estimate-basis{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size: 12px;color:var(--ink-3);text-align:right;max-width:360px;overflow-wrap:anywhere;line-height:1.5}
.fmold-estimate-disclaimer{margin-top:8px;font-size: 12px;color:var(--ink-4);line-height:1.55}
.fmold-empty-action{margin-top:4px;max-width:460px;font-size: 12px;line-height:1.6;color:var(--ink-3);overflow-wrap:anywhere}

/* 小屏：单栏、页签横向滚动、表格横向滚动 */
@container (max-width: 840px){
  .fmold-overview-cols{grid-template-columns:minmax(0,1fr)}
  .fmold-viewer{grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(280px,1fr) minmax(0,216px)}
  .fmold-parts{border-left:0;border-top:1px solid var(--line)}
  .fmold-meta-item.is-secondary,.fmold-meta-sep.is-secondary{display:none}
  .fmold-group-row{grid-template-columns:minmax(80px,120px) minmax(0,1fr) 78px 42px;gap:7px}
  .fmold-mfg-banner-summary{margin-left:0}
  .fmold-estimate{flex-direction:column}
  .fmold-estimate-side{align-items:flex-start}
  .fmold-estimate-basis{text-align:left;max-width:none}
}
@container (max-width: 600px){
  .fmold-head{padding:7px 10px}
  .fmold-tabs{padding:0 8px}
  .fmold-panel{padding:11px 10px 20px}
  .fmold-cards{grid-template-columns:repeat(auto-fit,minmax(118px,1fr))}
  .fmold-stat-value{font-size: 14px}
  .fmold-quote-total-value{font-size: 18px}
  .fmold-viewer{grid-template-rows:minmax(240px,1fr) minmax(0,190px)}
  .fmold-viewer-toolbar{padding:5px 8px;gap:5px}
  .fmold-slider{width:72px}
  .fmold-drawing-stage{padding:8px}
  .fmold-table{font-size: 12px}
  .fmold-table th,.fmold-table td{padding:5px 6px}
  .fmold-group-row{grid-template-columns:minmax(72px,1fr) 78px 38px}
  .fmold-bar-track{display:none}
  .fmold-tabs-note{display:none}
  .fmold-stage-meta{gap:7px}
  .fmold-mfg-banner{padding:6px 8px;font-size: 12px}
  .fmold-estimate{padding:9px 10px}
  .fmold-estimate-typical{font-size: 20px}
  .fmold-interference-count{min-width:56px}
  .fmold-interference-criterion{padding:7px 9px}
  .fmold-mfg-timing-row{font-size: 12px}
}
@media (prefers-reduced-motion: reduce){
  .fmold-bar-fill,.fmold-drawing-sheet,.fmold-chip,.fmold-btn,.fmold-tab,.fmold-part-row,.fmold-icon-btn{transition:none}
}
.fmold-cae{margin-bottom:14px}
.fmold-cae-note{margin-top:9px}
.fmold-cae-files{display:flex;flex-wrap:wrap;gap:4px;margin-top:9px}
.fmold-cae-file{font-family:var(--font-mono);font-size: 12px;color:var(--ink-3);background:var(--surface-muted);border:1px solid var(--line);border-radius: 4px;padding:2px 5px;max-width:100%;overflow-wrap:anywhere}
.fmold-cae-boundary{margin-top:10px;padding-top:8px;border-top:1px dashed var(--line);font-size: 12px;color:var(--ink-4);line-height:1.65}
`
