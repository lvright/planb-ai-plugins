/**
 * 五金模具方案预览样式（.fhmold-*）。
 *
 * 全部颜色、圆角、阴影取应用 CSS token，浅色 / 深色由宿主 .dark 覆盖；
 * 3D 画布内部调色板由 viewer 从 token 读取后自行管理。尺寸断点用容器查询，
 * 预览面板宽度变化时按面板宽度重排，不依赖窗口宽度。
 */
export const STYLE = `/* 根容器 */
.fhmold-root{
  --fhmold-canvas:var(--bg);
  --fhmold-panel:var(--surface);
  --fhmold-focus:color-mix(in srgb,var(--accent) 46%,transparent);
  display:flex;flex-direction:column;height:100%;min-height:0;
  background:var(--fhmold-canvas);color:var(--ink);
  font-family:var(--font-sans);font-size: 14px;line-height:1.5;
  container-type:inline-size;
}
.fhmold-root *{box-sizing:border-box}
.fhmold-root :where(button,select,input){font-family:inherit;font-size:inherit;color:inherit}
.fhmold-root :where(button){background:none;border:0;padding:0;margin:0;cursor:pointer}
.fhmold-root :where(button:disabled){cursor:not-allowed;opacity:.42}
.fhmold-root :focus-visible{outline:none;box-shadow:0 0 0 2px var(--fhmold-focus);border-radius: 8px}
.fhmold-root ::selection{background:color-mix(in srgb,var(--accent) 22%,transparent)}
.fhmold-root code,.fhmold-mono{font-family:var(--font-mono)}
.fhmold-muted{color:var(--ink-4)}
.fhmold-tabular{font-variant-numeric:tabular-nums}

/* 顶部标题条 */
.fhmold-head{display:flex;align-items:center;gap:10px;min-height:54px;padding:8px 14px;background:var(--fhmold-panel);border-bottom:1px solid var(--line);flex:0 0 auto}
.fhmold-emblem{display:flex;align-items:center;justify-content:center;width:32px;height:32px;flex:0 0 auto;border-radius: 10px;border:1px solid color-mix(in srgb,var(--accent) 30%,var(--line));background:linear-gradient(145deg,var(--accent-soft),color-mix(in srgb,var(--accent-soft) 42%,var(--surface)));color:var(--accent-strong)}
.fhmold-head-main{min-width:0;flex:1;display:flex;flex-direction:column;gap:2px}
.fhmold-title-row{display:flex;align-items:center;gap:8px;min-width:0}
.fhmold-name{margin:0;font-size: 16px;font-weight: 600;letter-spacing:-.015em;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.fhmold-head-brand{display:inline-flex;align-items:center;height:18px;padding:0 6px;border-radius: 4px;border:1px solid var(--line);background:var(--surface-muted);color:var(--ink-3);font-size: 12px;white-space:nowrap;flex:0 0 auto}
.fhmold-meta{display:flex;align-items:center;gap:10px;min-width:0;color:var(--ink-3);font-size: 12px;white-space:nowrap;overflow:hidden}
.fhmold-meta-item{display:inline-flex;align-items:center;gap:4px;min-width:0}
.fhmold-meta-item svg{flex:0 0 auto;color:var(--ink-4)}
.fhmold-meta-sep{width:1px;height:9px;background:var(--line);flex:0 0 auto}
.fhmold-head-side{display:flex;align-items:center;gap:6px;flex:0 0 auto}
.fhmold-status{display:inline-flex;align-items:center;gap:5px;height:22px;padding:0 7px;border-radius: 8px;border:1px solid transparent;font-size: 12px;font-weight:600;white-space:nowrap;flex:0 0 auto}
.fhmold-status-dot{width:5px;height:5px;border-radius:50%;background:currentColor;flex:0 0 auto}
.fhmold-status.is-ready{color:var(--success);background:var(--success-soft);border-color:color-mix(in srgb,var(--success) 28%,transparent)}
.fhmold-status.is-warn{color:var(--amber);background:var(--amber-soft);border-color:color-mix(in srgb,var(--amber) 28%,transparent)}
.fhmold-status.is-err{color:var(--danger);background:var(--danger-soft);border-color:color-mix(in srgb,var(--danger) 28%,transparent)}
.fhmold-status.is-idle{color:var(--ink-3);background:var(--surface-muted);border-color:var(--line)}

/* 页签 */
.fhmold-tabs{display:flex;align-items:center;gap:12px;padding:0 12px;background:var(--fhmold-panel);border-bottom:1px solid var(--line);flex:0 0 auto;min-height:37px}
.fhmold-tabgroup{display:flex;align-items:stretch;gap:2px;min-width:0;overflow-x:auto;scrollbar-width:none;-webkit-mask-image:linear-gradient(to right,transparent 0,#000 18px,#000 calc(100% - 18px),transparent 100%);mask-image:linear-gradient(to right,transparent 0,#000 18px,#000 calc(100% - 18px),transparent 100%)}
.fhmold-tabgroup::-webkit-scrollbar{display:none}
.fhmold-tab{display:inline-flex;align-items:center;justify-content:center;gap:5px;height:36px;padding:0 8px;border-bottom:2px solid transparent;color:var(--ink-3);font-size: 14px;font-weight:500;white-space:nowrap;flex:0 0 auto;transition:color 120ms ease,border-color 120ms ease}
.fhmold-tab:hover{color:var(--ink);border-bottom-color:var(--line-strong)}
.fhmold-tab.is-active{color:var(--accent-strong);border-bottom-color:var(--accent)}
.fhmold-tab-count{display:inline-flex;align-items:center;justify-content:center;min-width:16px;height:16px;padding:0 4px;border-radius: 4px;background:var(--surface-muted);color:var(--ink-4);font-size: 12px;font-weight:600}
.fhmold-tab.is-active .fhmold-tab-count{background:var(--accent-soft);color:var(--accent-strong)}
.fhmold-tab.is-alert .fhmold-tab-count{background:var(--danger-soft);color:var(--danger)}
.fhmold-tabs-note{display:inline-flex;align-items:center;gap:4px;margin-left:auto;color:var(--ink-4);font-size: 12px;white-space:nowrap;min-width:0;overflow:hidden;text-overflow:ellipsis}

/* 内容区 */
.fhmold-body{position:relative;flex:1;min-height:0;display:flex;flex-direction:column}
.fhmold-panel{flex:1;min-height:0;overflow:auto;padding:14px 16px 26px}
.fhmold-panel.is-flush{padding:0;overflow:hidden;display:flex;flex-direction:column}
.fhmold-panel.is-plain{padding:0;overflow:auto;display:block}
.fhmold-section{margin-bottom:14px}
.fhmold-section:last-child{margin-bottom:0}
.fhmold-section-head{display:flex;align-items:center;gap:8px;margin:0 0 8px;min-width:0}
.fhmold-section-title{display:inline-flex;align-items:center;gap:6px;margin:0;font-size: 14px;font-weight: 600;color:var(--ink);white-space:nowrap}
.fhmold-section-title::before{content:"";width:3px;height:11px;border-radius: 2px;background:var(--accent);flex:0 0 auto}
.fhmold-section-sub{color:var(--ink-4);font-size: 12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.fhmold-section-side{margin-left:auto;display:inline-flex;align-items:center;gap:6px;flex:0 0 auto}
.fhmold-card{border:1px solid var(--line);border-radius: 10px;background:var(--fhmold-panel)}
.fhmold-card-pad{padding:11px 13px}
.fhmold-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(148px,1fr));gap:8px}
.fhmold-stat{display:flex;flex-direction:column;gap:3px;padding:9px 11px;border:1px solid var(--line);border-radius: 10px;background:var(--fhmold-panel);min-width:0}
.fhmold-stat-label{font-size: 12px;font-weight:600;color:var(--ink-4);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fhmold-stat-value{font-size: 16px;font-weight: 600;letter-spacing:-.01em;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-variant-numeric:tabular-nums}
.fhmold-stat-value.is-accent{color:var(--accent-strong)}
.fhmold-stat-value.is-bad{color:var(--danger)}
.fhmold-stat-value.is-warn{color:var(--amber)}
.fhmold-stat-sub{font-size: 12px;color:var(--ink-4);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fhmold-overview-cols{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px;align-items:start}
.fhmold-overview-cols.is-three{grid-template-columns:repeat(3,minmax(0,1fr))}
.fhmold-headline{display:flex;align-items:flex-start;gap:8px;padding:9px 12px;border:1px solid color-mix(in srgb,var(--accent) 22%,var(--line));border-radius: 10px;background:var(--accent-soft);color:var(--accent-strong);font-size: 12px;line-height:1.55;margin-bottom:12px}
.fhmold-headline svg{flex:0 0 auto;margin-top:1px}
.fhmold-kv{display:grid;grid-template-columns:auto minmax(0,1fr);gap:0;font-size: 12px}
.fhmold-kv-row{display:contents}
.fhmold-kv-label{padding:4px 10px 4px 0;color:var(--ink-3);white-space:nowrap;border-bottom:1px dashed color-mix(in srgb,var(--line) 72%,transparent)}
.fhmold-kv-value{padding:4px 0;color:var(--ink);text-align:right;font-variant-numeric:tabular-nums;border-bottom:1px dashed color-mix(in srgb,var(--line) 72%,transparent);overflow-wrap:anywhere}
.fhmold-kv-row:last-child .fhmold-kv-label,.fhmold-kv-row:last-child .fhmold-kv-value{border-bottom:0}
.fhmold-chips{display:flex;align-items:center;flex-wrap:wrap;gap:5px}
.fhmold-chip{display:inline-flex;align-items:center;justify-content:center;gap:4px;height:24px;padding:0 8px;border:1px solid var(--line);border-radius: 8px;background:var(--fhmold-panel);color:var(--ink-3);font-size: 12px;font-weight:500;white-space:nowrap;transition:background-color 120ms ease,border-color 120ms ease,color 120ms ease}
.fhmold-chip:hover:not(:disabled){border-color:var(--line-strong);background:var(--hover);color:var(--ink)}
.fhmold-chip.is-on{border-color:color-mix(in srgb,var(--accent) 30%,var(--line));background:var(--accent-soft);color:var(--accent-strong)}
.fhmold-chip.is-sm{height:21px;padding:0 6px;font-size: 12px}
.fhmold-badge{display:inline-flex;align-items:center;gap:4px;height:19px;padding:0 6px;border-radius: 4px;border:1px solid var(--line);background:var(--surface-muted);color:var(--ink-3);font-size: 12px;font-weight:600;white-space:nowrap;flex:0 0 auto}
.fhmold-badge.is-high{color:var(--danger);background:var(--danger-soft);border-color:color-mix(in srgb,var(--danger) 26%,transparent)}
.fhmold-badge.is-medium{color:var(--amber);background:var(--amber-soft);border-color:color-mix(in srgb,var(--amber) 26%,transparent)}
.fhmold-badge.is-low{color:var(--success);background:var(--success-soft);border-color:color-mix(in srgb,var(--success) 26%,transparent)}
.fhmold-badge.is-accent{color:var(--accent-strong);background:var(--accent-soft);border-color:color-mix(in srgb,var(--accent) 26%,transparent)}
.fhmold-badge.is-ok{color:var(--success);background:var(--success-soft);border-color:color-mix(in srgb,var(--success) 26%,transparent)}
.fhmold-badge.is-bad{color:var(--danger);background:var(--danger-soft);border-color:color-mix(in srgb,var(--danger) 26%,transparent)}
.fhmold-list{display:flex;flex-direction:column;gap:5px;margin:0;padding:0;list-style:none}
.fhmold-list-item{position:relative;padding-left:14px;font-size: 12px;line-height:1.55;color:var(--ink-2);overflow-wrap:anywhere}
.fhmold-list-item::before{content:"";position:absolute;left:3px;top:.62em;width:4px;height:4px;border-radius:50%;background:var(--ink-4)}
.fhmold-list-item.is-assume::before,.fhmold-list-item.is-bound::before{background:var(--amber);border-radius: 1px;width:5px;height:2px;top:.86em}
.fhmold-list-item.is-warn::before{background:var(--danger);border-radius: 1px;width:5px;height:2px;top:.86em}
.fhmold-note{display:flex;align-items:flex-start;gap:6px;padding:7px 10px;border-radius: 8px;border:1px solid color-mix(in srgb,var(--amber) 24%,transparent);background:var(--amber-soft);color:var(--ink-2);font-size: 12px;line-height:1.55}
.fhmold-note svg{flex:0 0 auto;margin-top:1px;color:var(--amber)}
.fhmold-note.is-danger{border-color:color-mix(in srgb,var(--danger) 24%,transparent);background:var(--danger-soft)}
.fhmold-note.is-danger svg{color:var(--danger)}
.fhmold-artifacts{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:6px}
.fhmold-artifact{display:flex;align-items:center;gap:8px;min-width:0;padding:6px 9px;border:1px solid var(--line);border-radius: 8px;background:var(--fhmold-panel)}
.fhmold-artifact-main{min-width:0;flex:1;display:flex;flex-direction:column;gap:1px}
.fhmold-artifact-label{font-size: 12px;font-weight:600;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fhmold-artifact-path{font-family:var(--font-mono);font-size: 12px;color:var(--ink-4);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fhmold-artifact-format{flex:0 0 auto}

/* 空状态 / 错误状态 / 加载状态 */
.fhmold-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;min-height:180px;padding:26px 20px;text-align:center;color:var(--ink-3)}
.fhmold-empty-icon{display:flex;align-items:center;justify-content:center;width:38px;height:38px;border-radius: 10px;border:1px solid var(--line);background:var(--surface-muted);color:var(--ink-4)}
.fhmold-empty-title{font-size: 14px;font-weight: 600;color:var(--ink-2)}
.fhmold-empty-desc{max-width:420px;font-size: 12px;line-height:1.6;color:var(--ink-4);overflow-wrap:anywhere}
.fhmold-error-body{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;padding:24px;overflow:auto}
.fhmold-error-card{width:100%;max-width:540px;border:1px solid var(--line);border-radius: 14px;background:var(--fhmold-panel);box-shadow:var(--shadow-sm);padding:18px 20px}
.fhmold-error-title{display:flex;align-items:center;gap:7px;font-size: 14px;font-weight: 600;color:var(--danger)}
.fhmold-error-text{margin-top:8px;font-size: 12px;line-height:1.6;color:var(--ink-3);overflow-wrap:anywhere}
.fhmold-error-hint{margin-top:6px;font-size: 12px;line-height:1.6;color:var(--ink-2);overflow-wrap:anywhere}
.fhmold-error-actions{display:flex;align-items:center;gap:6px;margin-top:14px;flex-wrap:wrap}
.fhmold-loading{display:flex;flex:1;flex-direction:column;align-items:center;justify-content:center;gap:8px;min-height:160px;padding:24px;color:var(--ink-4);font-size: 12px}
.fhmold-spinner{width:16px;height:16px;border-radius:50%;border:2px solid var(--line);border-top-color:var(--accent);animation:fhmold-spin 720ms linear infinite}
@keyframes fhmold-spin{to{transform:rotate(360deg)}}
.fhmold-btn{display:inline-flex;align-items:center;justify-content:center;gap:5px;height:28px;padding:0 10px;border:1px solid var(--line);border-radius: 8px;background:var(--fhmold-panel);color:var(--ink-2);font-size: 12px;font-weight:600;white-space:nowrap;transition:background-color 120ms ease,border-color 120ms ease,color 120ms ease}
.fhmold-btn:hover:not(:disabled){border-color:var(--line-strong);background:var(--hover);color:var(--ink)}
.fhmold-btn.is-primary{border-color:transparent;background:var(--accent);color:var(--accent-ink)}
.fhmold-btn.is-primary:hover:not(:disabled){background:var(--accent-strong)}
.fhmold-btn.is-sm{height:24px;padding:0 7px;font-size: 12px;border-radius: 8px}
.fhmold-icon-btn{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius: 8px;color:var(--ink-4);transition:background-color 120ms ease,color 120ms ease;flex:0 0 auto}
.fhmold-icon-btn:hover:not(:disabled){background:var(--hover);color:var(--ink)}
.fhmold-icon-btn.is-on{color:var(--accent-strong);background:var(--accent-soft)}

/* 3D 视图 */
.fhmold-viewer{flex:1;min-height:0;display:grid;grid-template-columns:minmax(0,1fr) 262px;overflow:hidden}
.fhmold-native3d{display:flex;flex-direction:column;height:100%;min-height:0;background:var(--surface)}
.fhmold-native3d-main{display:flex;flex:1;min-height:0;min-width:0}
.fhmold-native3d-stage{display:flex;flex-direction:column;flex:1;min-width:0;min-height:0}
.fhmold-native3d-side{display:flex;flex-direction:column;flex:0 0 210px;min-height:0;border-left:1px solid var(--line);background:var(--surface-muted)}
.fhmold-native3d-side-head{display:flex;align-items:center;gap:8px;flex:0 0 auto;min-height:34px;padding:6px 10px;border-bottom:1px solid var(--line);font-size: 12px;font-weight:600;color:var(--ink)}
.fhmold-native3d-side-head b{margin-left:auto;font-weight:600;color:var(--ink-3);font-variant-numeric:tabular-nums}
.fhmold-native3d-side-list{flex:1;min-height:0;overflow:auto;padding:3px 0}
.fhmold-native3d-part{display:flex;align-items:center;gap:6px;min-height:23px;padding:2px 9px;font-size: 12px;color:var(--ink-2)}
.fhmold-native3d-part:hover{background:var(--hover)}
.fhmold-native3d-part-dot{width:7px;height:7px;border-radius: 2px;flex:0 0 auto}
.fhmold-native3d-part-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fhmold-native3d-part-cat{margin-left:auto;flex:0 0 auto;color:var(--ink-4);font-size: 12px}
.fhmold-native3d-part-actions{display:flex;gap:2px;margin-left:auto;flex:0 0 auto}
.fhmold-native3d-part-actions button{width:20px;height:18px;border:1px solid transparent;border-radius: 4px;background:transparent;color:var(--ink-4);font-size: 12px;line-height:1;cursor:pointer}
.fhmold-native3d-part-actions button:hover{border-color:var(--line);background:var(--surface);color:var(--ink-2)}
.fhmold-native3d-part.is-hidden{opacity:.42}
.fhmold-native3d-part.is-isolated{background:var(--accent-soft)}
.fhmold-native3d-part.is-isolated .fhmold-native3d-part-name{color:var(--accent-strong)}
.fhmold-native3d-bar{display:flex;align-items:center;gap:8px;flex:0 0 auto;min-height:32px;padding:5px 10px;border-bottom:1px solid var(--line);background:var(--surface-muted);font-size: 12px;color:var(--ink-2)}
.fhmold-native3d-toolbar{display:flex;align-items:center;gap:5px;flex-wrap:wrap;flex:0 0 auto;min-height:34px;padding:5px 10px;border-bottom:1px solid var(--line);background:var(--surface-muted);font-size: 12px;color:var(--ink-2)}
.fhmold-native3d-sep{width:1px;height:16px;background:var(--line);margin:0 2px}
.fhmold-native3d-explode{display:flex;align-items:center;gap:5px;margin-left:auto;color:var(--ink-3);font-size: 12px;white-space:nowrap}
.fhmold-native3d-explode input{width:90px;accent-color:var(--accent)}
.fhmold-native3d-explode b{min-width:28px;color:var(--ink-2);font-weight:600;font-variant-numeric:tabular-nums}
.fhmold-native3d-action.is-active{background:var(--accent-soft);border-color:color-mix(in srgb,var(--accent) 40%,transparent);color:var(--accent-strong)}
.fhmold-native3d-title{font-weight:600;color:var(--ink)}
.fhmold-native3d-action{margin-left:auto;height:23px;padding:0 9px;border:1px solid var(--line-strong);border-radius: 8px;background:transparent;color:var(--accent-strong);font-size: 12px;white-space:nowrap;cursor:pointer}
.fhmold-native3d-action:hover{background:var(--accent-soft)}
.fhmold-native3d-error{color:var(--danger);font-size: 12px;overflow-wrap:anywhere}
.fhmold-native3d-body{display:flex;flex:1;min-height:0;overflow:hidden}
.fhmold-native3d-body>div{width:100%;height:100%;min-height:0}
.fhmold-viewer-stage{position:relative;display:flex;flex-direction:column;min-width:0;min-height:0;background:var(--surface-muted)}
.fhmold-viewer-toolbar{display:flex;align-items:center;gap:7px;flex-wrap:wrap;padding:6px 10px;background:var(--fhmold-panel);border-bottom:1px solid var(--line);flex:0 0 auto;min-height:38px;z-index:2}
.fhmold-motion{display:flex;align-items:center;flex-wrap:wrap;gap:6px 12px;padding:6px 10px;background:var(--fhmold-panel);border-bottom:1px solid var(--line);font-size:12px;color:var(--ink-2);font-variant-numeric:tabular-nums}
.fhmold-motion .is-warn{color:var(--warning-strong,var(--amber))}
.fhmold-motion .fhmold-field{white-space:nowrap}
.fhmold-motion .fhmold-chip{height:28px}
.fhmold-motion :focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.fhmold-field{display:inline-flex;align-items:center;gap:5px;min-width:0;flex:0 1 auto}
.fhmold-field-label{font-size: 12px;font-weight:600;color:var(--ink-4);white-space:nowrap}
.fhmold-slider{width:96px;height:16px;accent-color:var(--accent);cursor:pointer;flex:0 1 auto;min-width:64px}
.fhmold-field-value{min-width:34px;font-family:var(--font-mono);font-size: 12px;color:var(--ink-3);font-variant-numeric:tabular-nums;text-align:right}
.fhmold-toolbar-spacer{flex:1 1 8px;min-width:2px}
.fhmold-viewer-host{position:relative;flex:1;min-height:0;overflow:hidden}
.fhmold-canvas{display:block;width:100%;height:100%}
.fhmold-canvas-overlay{position:absolute;left:10px;top:10px;display:flex;align-items:center;flex-wrap:wrap;gap:5px;pointer-events:none;z-index:1;max-width:calc(100% - 20px)}
.fhmold-canvas-chip{display:inline-flex;align-items:center;gap:4px;height:21px;padding:0 7px;border-radius: 8px;border:1px solid color-mix(in srgb,var(--line) 86%,transparent);background:color-mix(in srgb,var(--fhmold-panel) 88%,transparent);color:var(--ink-2);font-size: 12px;font-weight:500;white-space:nowrap;box-shadow:var(--shadow-sm)}
.fhmold-canvas-chip.is-accent{color:var(--accent-strong);border-color:color-mix(in srgb,var(--accent) 26%,transparent)}
.fhmold-canvas-chip.is-warn{color:var(--amber);border-color:color-mix(in srgb,var(--amber) 30%,transparent);background:var(--amber-soft)}
.fhmold-canvas-hint{position:absolute;right:10px;bottom:8px;color:var(--ink-4);font-size: 12px;pointer-events:none;z-index:1;text-shadow:0 1px 0 var(--surface)}
.fhmold-canvas-fallback{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:24px;text-align:center;background:var(--surface-muted);z-index:2}
.fhmold-canvas-fallback-title{display:flex;align-items:center;gap:6px;font-size: 14px;font-weight: 600;color:var(--ink-2)}
.fhmold-canvas-fallback-desc{max-width:400px;font-size: 12px;line-height:1.6;color:var(--ink-4);overflow-wrap:anywhere}
.fhmold-parts{display:flex;flex-direction:column;min-height:0;min-width:0;background:var(--fhmold-panel);border-left:1px solid var(--line)}
.fhmold-parts-head{display:flex;align-items:center;gap:6px;padding:8px 10px;border-bottom:1px solid var(--line);flex:0 0 auto;min-height:34px}
.fhmold-parts-title{font-size: 12px;font-weight: 600;color:var(--ink-2);white-space:nowrap}
.fhmold-parts-actions{margin-left:auto;display:inline-flex;align-items:center;gap:2px;flex:0 0 auto}
.fhmold-parts-list{flex:1;min-height:0;overflow:auto;padding:3px 0}
.fhmold-part-row{display:flex;align-items:center;gap:6px;padding:4px 9px 4px 10px;border-bottom:1px solid color-mix(in srgb,var(--line) 56%,transparent);min-width:0;transition:background-color 120ms ease}
.fhmold-part-row:hover{background:var(--hover)}
.fhmold-part-row.is-hidden .fhmold-part-main{opacity:.45}
.fhmold-part-row.is-isolated{background:var(--accent-soft)}
/* 定位产品时高亮条料/落料件行，与画布自发光强调同语义。 */
.fhmold-part-row.is-product{background:color-mix(in srgb,var(--amber) 10%,transparent)}
.fhmold-part-row.is-product .fhmold-part-swatch{box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--amber) 55%,transparent)}
.fhmold-part-swatch{width:9px;height:9px;border-radius: 2px;flex:0 0 auto;box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--ink) 16%,transparent)}
.fhmold-part-main{min-width:0;flex:1;display:flex;flex-direction:column;gap:0}
.fhmold-part-name{font-size: 12px;font-weight:500;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fhmold-part-cat{font-size: 12px;color:var(--ink-4);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fhmold-part-actions{display:inline-flex;align-items:center;gap:1px;flex:0 0 auto;opacity:.72;transition:opacity 120ms ease}
.fhmold-part-row:hover .fhmold-part-actions,.fhmold-part-row.is-isolated .fhmold-part-actions{opacity:1}

/* 2D 图纸 */
.fhmold-drawing{flex:1;min-height:0;display:flex;flex-direction:column;overflow:hidden}
.fhmold-drawing-toolbar{display:flex;align-items:center;gap:7px;flex-wrap:wrap;padding:7px 12px;background:var(--fhmold-panel);border-bottom:1px solid var(--line);flex:0 0 auto;min-height:40px}
.fhmold-select{height:28px;max-width:260px;min-width:0;padding:0 24px 0 8px;border:1px solid var(--line);border-radius: 8px;background:var(--fhmold-panel);color:var(--ink-2);font-size: 12px;appearance:none;background-image:linear-gradient(45deg,transparent 50%,var(--ink-4) 50%),linear-gradient(135deg,var(--ink-4) 50%,transparent 50%);background-position:calc(100% - 13px) 12px,calc(100% - 9px) 12px;background-size:4px 4px,4px 4px;background-repeat:no-repeat;transition:border-color 120ms ease,background-color 120ms ease}
.fhmold-select:hover:not(:disabled){border-color:var(--line-strong);background-color:var(--hover)}
.fhmold-select:disabled{opacity:.5}
.fhmold-drawing-meta{display:inline-flex;align-items:center;gap:8px;min-width:0;color:var(--ink-4);font-size: 12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fhmold-zoom{display:inline-flex;align-items:center;height:28px;border:1px solid var(--line);border-radius: 8px;background:var(--fhmold-panel);overflow:hidden;flex:0 0 auto}
.fhmold-zoom .fhmold-icon-btn{width:26px;height:27px;border-radius:0}
.fhmold-zoom .fhmold-icon-btn + .fhmold-icon-btn,.fhmold-zoom-value + .fhmold-icon-btn{border-left:1px solid var(--line)}
.fhmold-zoom-value{display:inline-flex;align-items:center;justify-content:center;min-width:48px;height:27px;padding:0 6px;color:var(--ink-2);font-family:var(--font-mono);font-size: 12px;font-variant-numeric:tabular-nums;white-space:nowrap}
.fhmold-drawing-stage{flex:1;min-height:0;overflow:auto;padding:16px;display:flex;align-items:flex-start;justify-content:center;background:var(--fhmold-canvas)}
.fhmold-drawing-sheet{flex:0 0 auto;min-width:280px;background:#ffffff;border:1px solid var(--line-strong);border-radius: 3px;box-shadow:var(--shadow-md);overflow:hidden;transition:width 160ms cubic-bezier(.2,.7,.2,1)}
.fhmold-drawing-sheet svg{display:block;width:100%;height:auto}
.fhmold-drawing-note{display:flex;align-items:center;justify-content:center;padding:3px 8px;background:#ffffff;border-top:1px solid color-mix(in srgb,var(--line) 70%,transparent);color:#5b6573;font-size: 12px}

/* 表格 */
.fhmold-table-toolbar{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:7px 12px;background:var(--fhmold-panel);border-bottom:1px solid var(--line);flex:0 0 auto;min-height:40px}
.fhmold-table-toolbar.is-card{margin:0 0 10px;border:1px solid var(--line);border-radius: 10px;padding:8px 12px;background:var(--fhmold-panel)}
.fhmold-table-scroll{overflow:auto;min-width:0}
.fhmold-table{width:100%;border-collapse:collapse;font-size: 12px;font-variant-numeric:tabular-nums}
.fhmold-table th{position:sticky;top:0;z-index:1;padding:6px 9px;border-bottom:1px solid var(--line);background:var(--surface-muted);color:var(--ink-3);font-size: 12px;font-weight: 600;text-align:left;white-space:nowrap}
.fhmold-table td{padding:5px 9px;border-bottom:1px solid color-mix(in srgb,var(--line) 62%,transparent);color:var(--ink-2);vertical-align:top;line-height:1.5}
.fhmold-table tbody tr:hover td{background:var(--hover)}
.fhmold-table .is-num{text-align:right;white-space:nowrap}
.fhmold-table .is-mono{font-family:var(--font-mono);font-size: 12px}
.fhmold-table .is-strong{color:var(--ink);font-weight:600}
.fhmold-table .is-best{color:var(--accent-strong);font-weight: 600;background:var(--accent-soft)}
.fhmold-table-foot{display:flex;align-items:center;justify-content:flex-end;gap:16px;padding:8px 12px;border-top:1px solid var(--line);background:var(--surface-muted);font-size: 12px;color:var(--ink-3);flex-wrap:wrap}
.fhmold-table-foot strong{color:var(--ink);font-weight: 600;font-variant-numeric:tabular-nums}
.fhmold-table-foot .is-left{margin-right:auto}
.fhmold-stage-group{border:1px solid var(--line);border-radius: 10px;background:var(--fhmold-panel);overflow:hidden;margin-bottom:9px}
.fhmold-stage-head{display:flex;align-items:center;gap:8px;padding:7px 11px;background:var(--surface-muted);border-bottom:1px solid var(--line);min-width:0;flex-wrap:wrap}
.fhmold-stage-name{display:inline-flex;align-items:center;gap:6px;font-size: 12px;font-weight: 600;color:var(--ink)}
.fhmold-stage-index{display:inline-flex;align-items:center;justify-content:center;min-width:17px;height:17px;padding:0 4px;border-radius: 4px;background:var(--accent-soft);color:var(--accent-strong);font-size: 12px;font-weight: 600}
.fhmold-stage-meta{margin-left:auto;display:inline-flex;align-items:center;gap:10px;color:var(--ink-4);font-size: 12px;white-space:nowrap;font-variant-numeric:tabular-nums}
.fhmold-tag{display:inline-flex;align-items:center;height:17px;padding:0 5px;border-radius: 3px;background:var(--surface-muted);border:1px solid var(--line);color:var(--ink-3);font-size: 12px;font-weight:500;white-space:nowrap}
.fhmold-tag.is-self-made{color:var(--accent-strong);background:var(--accent-soft);border-color:color-mix(in srgb,var(--accent) 24%,transparent)}
.fhmold-tag.is-punch{color:var(--amber);background:var(--amber-soft);border-color:color-mix(in srgb,var(--amber) 24%,transparent)}
.fhmold-tag.is-purchased{color:var(--ink-3)}
.fhmold-table-empty{padding:8px 12px;color:var(--ink-4);font-size: 12px}

/* BOM 分组摘要 */
.fhmold-bom{display:flex;flex-direction:column;min-width:0}
.fhmold-bom-summary{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px;margin-bottom:10px}
.fhmold-bom-group{display:flex;flex-direction:column;gap:2px;padding:8px 11px;border:1px solid var(--line);border-radius: 10px;background:var(--fhmold-panel);min-width:0}
.fhmold-bom-group-head{display:flex;align-items:center;gap:6px;min-width:0}
.fhmold-bom-group-name{font-size: 12px;font-weight: 600;color:var(--ink-2);white-space:nowrap}
.fhmold-bom-group-count{margin-left:auto;font-size: 12px;color:var(--ink-4);white-space:nowrap}
.fhmold-bom-group-amount{font-size: 14px;font-weight: 600;color:var(--ink);font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fhmold-bom-group-sub{font-size: 12px;color:var(--ink-4);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fhmold-bom-card{display:flex;flex-direction:column;overflow:hidden}

/* 报价 */
.fhmold-quote-summary{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px;margin-bottom:12px}
.fhmold-quote-total{display:flex;flex-direction:column;gap:2px;padding:10px 12px;border:1px solid color-mix(in srgb,var(--accent) 26%,var(--line));border-radius: 10px;background:var(--accent-soft);min-width:0}
.fhmold-quote-total-label{font-size: 12px;font-weight:600;color:var(--accent-strong)}
.fhmold-quote-total-value{font-size: 20px;font-weight: 600;letter-spacing:-.02em;color:var(--accent-strong);font-variant-numeric:tabular-nums;white-space:nowrap}
.fhmold-quote-total-sub{font-size: 12px;color:var(--ink-3)}
.fhmold-group-row{display:grid;grid-template-columns:minmax(90px,150px) minmax(0,1fr) 92px 48px;align-items:center;gap:10px;padding:4px 0}
.fhmold-group-name{font-size: 12px;color:var(--ink-2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fhmold-bar-track{height:6px;border-radius: 999px;background:var(--surface-muted);overflow:hidden;min-width:40px}
.fhmold-bar-fill{display:block;height:100%;border-radius: 999px;background:var(--accent);transition:width 180ms cubic-bezier(.2,.7,.2,1)}
.fhmold-group-amount{font-size: 12px;color:var(--ink);text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
.fhmold-group-share{font-size: 12px;color:var(--ink-4);text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
.fhmold-quote-block{margin-bottom:14px}
.fhmold-quote-block:last-child{margin-bottom:0}
.fhmold-terms{display:grid;grid-template-columns:auto minmax(0,1fr);gap:4px 12px;font-size: 12px;line-height:1.55}
.fhmold-terms-label{color:var(--ink-4);white-space:nowrap}
.fhmold-terms-value{color:var(--ink-2);overflow-wrap:anywhere}
.fhmold-sensitivity-scroll{overflow-x:auto}
.fhmold-delta{font-variant-numeric:tabular-nums;white-space:nowrap}
.fhmold-delta.is-up{color:var(--danger)}
.fhmold-delta.is-down{color:var(--success)}
.fhmold-estimate{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:12px;padding:11px 13px;border:1px solid color-mix(in srgb,var(--accent) 26%,var(--line));border-left:3px solid var(--accent);border-radius: 10px;background:var(--accent-soft);min-width:0}
.fhmold-estimate-main{display:flex;flex-direction:column;gap:2px;min-width:0}
.fhmold-estimate-label{font-size: 12px;font-weight:600;color:var(--accent-strong)}
.fhmold-estimate-typical{font-size: 24px;font-weight: 600;letter-spacing:-.02em;color:var(--accent-strong);font-variant-numeric:tabular-nums;white-space:nowrap}
.fhmold-estimate-range{font-size: 12px;color:var(--ink-2);font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.fhmold-estimate-note{font-size: 12px;color:var(--ink-3)}
.fhmold-estimate-side{display:flex;flex-direction:column;align-items:flex-end;gap:5px;min-width:0}
.fhmold-estimate-basis{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size: 12px;color:var(--ink-3);text-align:right;max-width:360px;overflow-wrap:anywhere;line-height:1.5}
.fhmold-estimate-disclaimer{margin-top:8px;font-size: 12px;color:var(--ink-4);line-height:1.55}

/* 风险 */
.fhmold-risk-counts{display:inline-flex;align-items:center;gap:5px;flex-wrap:wrap}
.fhmold-risk-list{display:flex;flex-direction:column;gap:8px}
.fhmold-risk{border:1px solid var(--line);border-left:3px solid var(--ink-4);border-radius: 10px;background:var(--fhmold-panel);padding:9px 12px;min-width:0}
.fhmold-risk.is-high{border-left-color:var(--danger)}
.fhmold-risk.is-medium{border-left-color:var(--amber)}
.fhmold-risk.is-low{border-left-color:var(--success)}
.fhmold-risk-head{display:flex;align-items:center;gap:7px;min-width:0;flex-wrap:wrap}
.fhmold-risk-title{font-size: 14px;font-weight: 600;color:var(--ink);min-width:0;overflow-wrap:anywhere}
.fhmold-risk-code{margin-left:auto;font-family:var(--font-mono);font-size: 12px;color:var(--ink-4);white-space:nowrap;flex:0 0 auto}
.fhmold-risk-detail{margin-top:5px;font-size: 12px;line-height:1.6;color:var(--ink-2);overflow-wrap:anywhere}
.fhmold-risk-suggestion{margin-top:6px;padding:6px 9px;border-radius: 8px;background:var(--surface-muted);font-size: 12px;line-height:1.6;color:var(--ink-3);overflow-wrap:anywhere}
.fhmold-risk-suggestion b{color:var(--ink-2);font-weight:600}

/* 工艺可行性判定 */
.fhmold-fit{display:flex;flex-direction:column;gap:6px;margin-bottom:12px;padding:10px 12px;border:1px solid color-mix(in srgb,var(--accent) 20%,var(--line));border-left:3px solid var(--accent);border-radius: 10px;background:var(--accent-soft);min-width:0}
.fhmold-fit.is-warn{border-color:color-mix(in srgb,var(--amber) 26%,var(--line));border-left-color:var(--amber);background:color-mix(in srgb,var(--amber-soft) 62%,var(--surface))}
.fhmold-fit.is-bad{border-color:color-mix(in srgb,var(--danger) 26%,var(--line));border-left-color:var(--danger);background:color-mix(in srgb,var(--danger-soft) 62%,var(--surface))}
.fhmold-fit-head{display:flex;align-items:center;gap:7px;flex-wrap:wrap;min-width:0}
.fhmold-fit-title{min-width:0;flex:1;font-size: 12px;font-weight:600;color:var(--ink);overflow-wrap:anywhere}
.fhmold-fit-confidence{flex:0 0 auto;font-size: 12px;color:var(--ink-3);white-space:nowrap}
.fhmold-fit-meta{font-size: 12px;color:var(--ink-3);overflow-wrap:anywhere}
.fhmold-fit-evidence{display:flex;flex-wrap:wrap;gap:4px}
.fhmold-fit-evidence .fhmold-tag{height:18px;font-size: 12px}
.fhmold-fit-list{display:flex;flex-direction:column;gap:3px;margin:0;padding:0;list-style:none}
.fhmold-fit-item{position:relative;padding-left:12px;font-size: 12px;line-height:1.55;color:var(--ink-2);overflow-wrap:anywhere}
.fhmold-fit-item::before{content:"";position:absolute;left:2px;top:.66em;width:4px;height:4px;border-radius:50%;background:var(--amber)}
.fhmold-fit.is-bad .fhmold-fit-item::before{background:var(--danger)}
.fhmold-fit-item b{font-weight:600;color:var(--ink-2)}
.fhmold-fit-alt,.fhmold-fit-disclaimer{font-size: 12px;color:var(--ink-3);line-height:1.55;overflow-wrap:anywhere}

/* 制造摘要（加工级可选字段） */
.fhmold-mfg-summary{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px}
.fhmold-mfg-item{display:flex;flex-direction:column;gap:2px;padding:8px 10px;border:1px solid var(--line);border-radius: 10px;background:var(--fhmold-panel);min-width:0}
.fhmold-mfg-item-label{font-size: 12px;color:var(--ink-4);white-space:nowrap}
.fhmold-mfg-item-value{font-size: 14px;font-weight: 600;color:var(--ink);font-variant-numeric:tabular-nums;white-space:nowrap}
.fhmold-mfg-banner{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;padding:7px 10px;border:1px solid var(--line);border-radius: 10px;background:var(--surface-muted);font-size: 12px;color:var(--ink-3)}
.fhmold-mfg-banner b{color:var(--ink-2);font-weight:600}

/* 小屏：单栏、页签横向滚动、表格横向滚动 */
@container (max-width: 840px){
  .fhmold-overview-cols,.fhmold-overview-cols.is-three{grid-template-columns:minmax(0,1fr)}
  .fhmold-viewer{grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(280px,1fr) minmax(0,216px)}
  .fhmold-parts{border-left:0;border-top:1px solid var(--line)}
  .fhmold-meta-item.is-secondary,.fhmold-meta-sep.is-secondary{display:none}
  .fhmold-group-row{grid-template-columns:minmax(80px,120px) minmax(0,1fr) 78px 42px;gap:7px}
  .fhmold-estimate{flex-direction:column}
  .fhmold-estimate-side{align-items:flex-start}
  .fhmold-estimate-basis{text-align:left;max-width:none}
}
@container (max-width: 600px){
  .fhmold-head{padding:7px 10px}
  .fhmold-tabs{padding:0 8px}
  .fhmold-panel{padding:11px 10px 20px}
  .fhmold-cards{grid-template-columns:repeat(auto-fit,minmax(118px,1fr))}
  .fhmold-stat-value{font-size: 14px}
  .fhmold-quote-total-value{font-size: 18px}
  .fhmold-viewer{grid-template-rows:minmax(240px,1fr) minmax(0,190px)}
  .fhmold-viewer-toolbar{padding:5px 8px;gap:5px}
  .fhmold-slider{width:72px}
  .fhmold-drawing-stage{padding:8px}
  .fhmold-table{font-size: 12px}
  .fhmold-table th,.fhmold-table td{padding:5px 6px}
  .fhmold-group-row{grid-template-columns:minmax(72px,1fr) 78px 38px}
  .fhmold-bar-track{display:none}
  .fhmold-tabs-note{display:none}
  .fhmold-stage-meta{gap:7px}
  .fhmold-estimate{padding:9px 10px}
  .fhmold-estimate-typical{font-size: 20px}
}
@media (prefers-reduced-motion: reduce){
  .fhmold-bar-fill,.fhmold-drawing-sheet,.fhmold-chip,.fhmold-btn,.fhmold-tab,.fhmold-part-row,.fhmold-icon-btn,.fhmold-spinner{transition:none;animation:none}
}
`;