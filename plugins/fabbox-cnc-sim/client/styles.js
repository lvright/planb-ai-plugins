/**
 * CNC 报告工作台样式：与 PLC 工作台同构（.fplc-* → .fcnc-*），
 * 全部使用应用 CSS 变量，不写死深色浮层；画布四周由 token 决定，画布内部由 viewer 调色板决定。
 */
export const STYLE = `/* 根 */
.fcnc-root{
  --fcnc-panel:var(--surface);
  --fcnc-canvas:var(--bg);
  --fcnc-focus:color-mix(in srgb,var(--accent) 46%,transparent);
  display:flex;flex-direction:column;height:100%;min-height:0;
  background:var(--fcnc-canvas);color:var(--ink);
  font-family:var(--font-sans);font-size:13px;line-height:1.5;
  container-type:inline-size;
}
.fcnc-root *{box-sizing:border-box}
.fcnc-root :where(button,select,input){font-family:inherit;font-size:inherit;color:inherit}
.fcnc-root :where(button){background:none;border:0;padding:0;margin:0;cursor:pointer}
.fcnc-root :where(button:disabled){cursor:not-allowed;opacity:.42}
.fcnc-root :focus-visible{outline:none;box-shadow:0 0 0 2px var(--fcnc-focus);border-radius:6px}
.fcnc-root ::selection{background:color-mix(in srgb,var(--accent) 22%,transparent)}
.fcnc-root code{font-family:var(--font-mono)}

/* 顶部作业条 */
.fcnc-head{display:flex;align-items:center;gap:10px;min-height:54px;padding:8px 14px;background:var(--fcnc-panel);border-bottom:1px solid var(--line);flex:0 0 auto}
.fcnc-emblem{display:flex;align-items:center;justify-content:center;width:32px;height:32px;flex:0 0 auto;border-radius:9px;border:1px solid color-mix(in srgb,var(--accent) 30%,var(--line));background:linear-gradient(145deg,var(--accent-soft),color-mix(in srgb,var(--accent-soft) 42%,var(--surface)));color:var(--accent-strong)}
.fcnc-head-main{min-width:0;flex:1;display:flex;flex-direction:column;gap:2px}
.fcnc-title-row{display:flex;align-items:center;gap:8px;min-width:0}
.fcnc-name{margin:0;font-size:14.5px;font-weight:650;letter-spacing:-.015em;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.fcnc-head-brand{display:inline-flex;align-items:center;height:18px;padding:0 6px;border-radius:4px;border:1px solid var(--line);background:var(--surface-muted);color:var(--ink-3);font-size:10px;white-space:nowrap;flex:0 0 auto}
.fcnc-meta{display:flex;align-items:center;gap:10px;min-width:0;color:var(--ink-3);font-size:11.5px;white-space:nowrap;overflow:hidden}
.fcnc-meta-item{display:inline-flex;align-items:center;gap:4px;min-width:0}
.fcnc-meta-item svg{flex:0 0 auto;color:var(--ink-4)}
.fcnc-meta-sep{width:1px;height:9px;background:var(--line);flex:0 0 auto}
.fcnc-head-side{display:flex;align-items:center;gap:7px;flex:0 0 auto}
.fcnc-offline{display:inline-flex;align-items:center;gap:4px;height:20px;padding:0 6px;border:1px solid color-mix(in srgb,var(--amber) 28%,transparent);border-radius:5px;background:var(--amber-soft);color:var(--amber);font-size:10.5px;font-weight:600;white-space:nowrap}
.fcnc-status{display:inline-flex;align-items:center;gap:5px;height:22px;padding:0 7px;border-radius:5px;border:1px solid transparent;font-size:11px;font-weight:600;white-space:nowrap;flex:0 0 auto}
.fcnc-status-dot{width:5px;height:5px;border-radius:50%;background:currentColor;flex:0 0 auto}
.fcnc-status.is-pass{color:var(--success);background:var(--success-soft);border-color:color-mix(in srgb,var(--success) 28%,transparent)}
.fcnc-status.is-warn{color:var(--amber);background:var(--amber-soft);border-color:color-mix(in srgb,var(--amber) 28%,transparent)}
.fcnc-status.is-fail{color:var(--danger);background:var(--danger-soft);border-color:color-mix(in srgb,var(--danger) 28%,transparent)}
.fcnc-status.is-idle{color:var(--ink-3);background:var(--surface-muted);border-color:var(--line)}
.fcnc-status.is-ok{color:var(--success);background:var(--success-soft)}
.fcnc-status.is-warning{color:var(--amber);background:var(--amber-soft)}
.fcnc-status.is-error,.fcnc-status.is-fail{color:var(--danger);background:var(--danger-soft)}

/* 控制条 */
.fcnc-deck{display:flex;align-items:center;gap:7px;min-height:44px;padding:6px 12px;background:var(--surface-muted);border-bottom:1px solid var(--line);flex:0 0 auto;flex-wrap:wrap}
.fcnc-transport{display:flex;align-items:center;gap:5px;flex:0 0 auto}
.fcnc-play{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:30px;padding:0 11px;border-radius:7px;background:var(--accent);color:var(--accent-ink);font-size:12px;font-weight:600;box-shadow:0 1px 2px color-mix(in srgb,var(--ink) 16%,transparent);transition:background-color 120ms ease,transform 120ms ease}
.fcnc-play:hover:not(:disabled){background:var(--accent-strong)}
.fcnc-play:active:not(:disabled){transform:translateY(.5px)}
.fcnc-play.is-running{background:var(--amber);color:#fff}
.fcnc-play.is-running:hover{background:color-mix(in srgb,var(--amber) 88%,#000)}
.fcnc-seg{display:inline-flex;align-items:center;border:1px solid var(--line);border-radius:7px;background:var(--surface);overflow:hidden;height:30px}
.fcnc-seg .fcnc-icon-btn{width:29px;height:28px;border-radius:0}
.fcnc-seg .fcnc-icon-btn + .fcnc-icon-btn{border-left:1px solid var(--line)}
.fcnc-icon-btn{display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:6px;color:var(--ink-3);transition:background-color 120ms ease,color 120ms ease}
.fcnc-icon-btn:hover:not(:disabled){background:var(--hover);color:var(--ink)}
.fcnc-field{display:inline-flex;align-items:center;gap:5px;height:30px;flex:0 1 auto;min-width:0}
.fcnc-field-label{font-size:11px;font-weight:600;color:var(--ink-4);white-space:nowrap}
.fcnc-select{height:30px;max-width:186px;min-width:0;padding:0 24px 0 8px;border:1px solid var(--line);border-radius:7px;background:var(--surface);color:var(--ink-2);font-size:12px;appearance:none;background-image:linear-gradient(45deg,transparent 50%,var(--ink-4) 50%),linear-gradient(135deg,var(--ink-4) 50%,transparent 50%);background-position:calc(100% - 13px) 13px,calc(100% - 9px) 13px;background-size:4px 4px,4px 4px;background-repeat:no-repeat;transition:border-color 120ms ease,background-color 120ms ease}
.fcnc-select:hover:not(:disabled){border-color:var(--line-strong);background-color:var(--hover)}
.fcnc-select:disabled{opacity:.5}
.fcnc-select.is-narrow{max-width:78px}
.fcnc-chips{display:inline-flex;align-items:center;gap:5px;flex:0 1 auto;min-width:0;flex-wrap:wrap}
.fcnc-chip{display:inline-flex;align-items:center;justify-content:center;gap:4px;height:24px;padding:0 8px;border:1px solid var(--line);border-radius:5px;background:var(--surface);color:var(--ink-3);font-size:11px;font-weight:500;white-space:nowrap;transition:background-color 120ms ease,border-color 120ms ease,color 120ms ease}
.fcnc-chip:hover:not(:disabled){border-color:var(--line-strong);background:var(--hover);color:var(--ink)}
.fcnc-chip.is-on{border-color:color-mix(in srgb,var(--accent) 30%,var(--line));background:var(--accent-soft);color:var(--accent-strong)}
.fcnc-zoom{display:inline-flex;align-items:center;height:30px;border:1px solid var(--line);border-radius:7px;background:var(--surface);overflow:hidden;flex:0 0 auto}
.fcnc-zoom .fcnc-icon-btn{width:27px;height:28px;border-radius:0}
.fcnc-zoom .fcnc-icon-btn + .fcnc-icon-btn,.fcnc-zoom .fcnc-zoom-value + .fcnc-icon-btn{border-left:1px solid var(--line)}
.fcnc-zoom-value{display:inline-flex;align-items:center;justify-content:center;min-width:46px;height:28px;padding:0 6px;color:var(--ink-2);font-family:var(--font-mono);font-size:11px;font-variant-numeric:tabular-nums;white-space:nowrap}
.fcnc-zoom-reset{border-left:1px solid var(--line)}
.fcnc-deck-spacer{flex:1 1 12px;min-width:2px}
.fcnc-clock{display:flex;align-items:center;gap:6px;height:30px;padding:0 8px;border:1px solid var(--line);border-radius:7px;background:var(--surface);flex:0 0 auto}
.fcnc-clock-time{display:inline-flex;align-items:baseline;gap:3px;font-variant-numeric:tabular-nums;font-weight:600;font-size:12.5px;color:var(--ink)}
.fcnc-clock-time small{font-size:9.5px;font-weight:500;color:var(--ink-4)}
.fcnc-clock-meta{font-size:10.5px;color:var(--ink-4);font-variant-numeric:tabular-nums;white-space:nowrap}
.fcnc-meter{display:flex;align-items:center;gap:7px;height:30px;padding:0 8px;border:1px solid var(--line);border-radius:7px;background:var(--surface);flex:0 0 auto;text-align:left;transition:border-color 120ms ease,background-color 120ms ease}
.fcnc-meter:hover{border-color:var(--line-strong);background:var(--hover)}
.fcnc-meter-copy{font-size:11px;color:var(--ink-3);white-space:nowrap}
.fcnc-meter-count{font-size:11.5px;font-weight:600;color:var(--ink);font-variant-numeric:tabular-nums;white-space:nowrap}
.fcnc-meter-track{width:34px;height:3px;border-radius:999px;background:var(--line);overflow:hidden;flex:0 0 auto}
.fcnc-meter-fill{display:block;height:100%;border-radius:999px;background:var(--success);transition:width 180ms cubic-bezier(.2,.7,.2,1)}
.fcnc-meter.is-pass .fcnc-meter-fill{background:var(--success)}
.fcnc-meter.is-warn .fcnc-meter-fill{background:var(--amber)}
.fcnc-meter.is-fail .fcnc-meter-fill{background:var(--danger)}
.fcnc-meter.is-pending .fcnc-meter-fill{background:var(--ink-4)}

/* 页签 */
.fcnc-tabs{display:flex;align-items:center;gap:14px;padding:0 12px;background:var(--fcnc-panel);border-bottom:1px solid var(--line);flex:0 0 auto;min-height:37px}
.fcnc-tabgroup{display:flex;align-items:stretch;gap:2px;min-width:0;overflow-x:auto;scrollbar-width:none;-webkit-mask-image:linear-gradient(to right,transparent 0,#000 18px,#000 calc(100% - 18px),transparent 100%);mask-image:linear-gradient(to right,transparent 0,#000 18px,#000 calc(100% - 18px),transparent 100%)}
.fcnc-tabgroup::-webkit-scrollbar{display:none}
.fcnc-tab{display:inline-flex;align-items:center;justify-content:center;gap:5px;height:36px;padding:0 7px;border-radius:0;border-bottom:2px solid transparent;color:var(--ink-3);font-size:12.5px;font-weight:500;white-space:nowrap;flex:0 0 auto;transition:color 120ms ease,border-color 120ms ease}
.fcnc-tab:hover{color:var(--ink);border-bottom-color:var(--line-strong)}
.fcnc-tab.is-active{color:var(--accent-strong);border-bottom-color:var(--accent)}
.fcnc-tab-count{display:inline-flex;align-items:center;justify-content:center;min-width:16px;height:16px;padding:0 4px;border-radius:4px;background:var(--surface-muted);color:var(--ink-4);font-size:9.5px;font-weight:600}
.fcnc-tab.is-active .fcnc-tab-count{background:var(--accent-soft);color:var(--accent-strong)}
.fcnc-tabs-note{display:inline-flex;align-items:center;gap:4px;margin-left:auto;color:var(--ink-4);font-size:11px;white-space:nowrap;min-width:0;overflow:hidden;text-overflow:ellipsis}

/* 刀路进度行 */
.fcnc-strip-shell{position:relative;flex:0 0 auto;background:var(--fcnc-panel);border-bottom:1px solid var(--line);min-height:40px}
.fcnc-strip{display:flex;align-items:center;gap:9px;padding:6px 12px;min-height:40px;flex-wrap:nowrap;overflow:hidden}
.fcnc-strip-label{display:inline-flex;align-items:center;justify-content:center;height:18px;padding:0 6px;border-radius:4px;border:1px solid var(--line);background:var(--surface-muted);color:var(--ink-4);font-size:10px;font-weight:600;flex:0 0 auto}
.fcnc-strip-op{display:inline-flex;align-items:center;gap:5px;min-width:0;max-width:250px;flex:0 1 auto;color:var(--ink-3);font-size:11px}
.fcnc-strip-op i{width:6px;height:6px;border-radius:50%;flex:0 0 auto}
.fcnc-strip-op b{font-variant-numeric:tabular-nums;font-size:10px;color:var(--ink-4);font-weight:600;flex:0 0 auto}
.fcnc-strip-op span{font-size:11.5px;font-weight:600;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:0 1 auto}
.fcnc-strip-op em{font-style:normal;font-size:10.5px;color:var(--ink-4);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:0 1 auto}
.fcnc-scrub{flex:1 1 auto;min-width:80px;height:13px;margin:0;appearance:none;background:transparent;cursor:pointer}
.fcnc-scrub::-webkit-slider-runnable-track{height:3px;border-radius:2px;background:linear-gradient(90deg,var(--accent) 0%,var(--accent) var(--fcnc-progress,0%),var(--line) var(--fcnc-progress,0%),var(--line) 100%)}
.fcnc-scrub::-moz-range-track{height:3px;border-radius:2px;background:var(--line)}
.fcnc-scrub::-moz-range-progress{height:3px;border-radius:2px;background:var(--accent)}
.fcnc-scrub::-webkit-slider-thumb{appearance:none;width:11px;height:11px;margin-top:-4px;border-radius:50%;background:var(--surface);border:2px solid var(--accent)}
.fcnc-scrub::-moz-range-thumb{width:9px;height:9px;border-radius:50%;background:var(--surface);border:2px solid var(--accent)}
.fcnc-strip-time{flex:0 0 auto;font-size:10.5px;color:var(--ink-4);font-variant-numeric:tabular-nums;white-space:nowrap}

/* 阶段 / 工作区 / 画布 */
.fcnc-stage{flex:1;min-height:0;display:flex;flex-direction:column}
.fcnc-workspace{flex:1;min-height:0;display:grid;grid-template-columns:minmax(0,1fr);background:var(--fcnc-canvas)}
.fcnc-main{min-width:0;min-height:0;overflow:auto;background:var(--fcnc-canvas);scrollbar-width:thin;position:relative}
.fcnc-main.is-canvas{overflow:hidden;padding:0}
.fcnc-view{position:absolute;inset:0}
.fcnc-view.is-hidden{visibility:hidden;pointer-events:none}
.fcnc-view.is-3d{background:radial-gradient(96% 86% at 50% 38%,color-mix(in srgb,var(--surface) 34%,var(--bg)) 0%,var(--bg) 74%)}
.fcnc-view.is-2d{background:radial-gradient(96% 86% at 50% 34%,color-mix(in srgb,var(--surface) 30%,var(--bg)) 0%,var(--bg) 72%)}
.fcnc-canvas{position:absolute;inset:0;width:100%;height:100%;display:block;cursor:grab;touch-action:none}
.fcnc-canvas.is-grabbing{cursor:grabbing}
.fcnc-canvas2d{position:absolute;inset:0;width:100%;height:100%;display:block;cursor:crosshair}
.fcnc-canvas-loading{position:absolute;inset:0;z-index:2;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;background:color-mix(in srgb,var(--bg) 78%,transparent);color:var(--ink-3);font-size:11.5px;pointer-events:none}
.fcnc-spinner{width:20px;height:20px;border-radius:50%;border:2px solid color-mix(in srgb,var(--accent) 24%,transparent);border-top-color:var(--accent);animation:fcnc-spin .8s linear infinite}
.fcnc-canvas-error{position:absolute;inset:0;z-index:3;display:flex;align-items:center;justify-content:center;padding:16px;background:color-mix(in srgb,var(--bg) 86%,transparent)}

/* 侧栏 */
.fcnc-side{display:none;min-height:0;overflow:auto;border-left:1px solid var(--line);background:var(--fcnc-panel);scrollbar-width:thin}
.fcnc-side-section{padding:11px 12px;border-bottom:1px solid var(--line)}
.fcnc-side-head{display:flex;align-items:center;gap:6px;margin-bottom:8px}
.fcnc-side-title{font-size:11px;font-weight:600;color:var(--ink-4)}
.fcnc-side-count{margin-left:auto;font-size:10px;color:var(--ink-4);white-space:nowrap}
.fcnc-side-verdict{display:flex;align-items:flex-start;gap:7px;padding:7px 8px;border:1px solid var(--line);border-radius:7px;background:var(--surface-muted)}
.fcnc-side-verdict.is-pass{border-color:color-mix(in srgb,var(--success) 28%,transparent);background:var(--success-soft)}
.fcnc-side-verdict.is-warn{border-color:color-mix(in srgb,var(--amber) 30%,transparent);background:var(--amber-soft)}
.fcnc-side-verdict.is-fail{border-color:color-mix(in srgb,var(--danger) 30%,transparent);background:var(--danger-soft)}
.fcnc-side-verdict-icon{display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;flex:0 0 auto;border-radius:6px;background:color-mix(in srgb,var(--ink) 6%,transparent);color:var(--ink-3)}
.fcnc-side-verdict.is-pass .fcnc-side-verdict-icon{color:var(--success)}
.fcnc-side-verdict.is-warn .fcnc-side-verdict-icon{color:var(--amber)}
.fcnc-side-verdict.is-fail .fcnc-side-verdict-icon{color:var(--danger)}
.fcnc-side-verdict-body{min-width:0;display:flex;flex-direction:column;gap:1px}
.fcnc-side-verdict-body strong{font-size:12px;font-weight:600;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fcnc-side-verdict-body span{font-size:10.5px;line-height:1.5;color:var(--ink-3)}
.fcnc-side-rows{display:flex;flex-direction:column;margin-top:7px}
.fcnc-side-row{display:flex;align-items:baseline;justify-content:space-between;gap:8px;padding:3px 0;border-bottom:1px solid color-mix(in srgb,var(--line) 55%,transparent);font-size:11px;line-height:1.45}
.fcnc-side-row:last-child{border-bottom:0}
.fcnc-side-row span{color:var(--ink-4);white-space:nowrap}
.fcnc-side-row b{font-weight:600;color:var(--ink-2);font-variant-numeric:tabular-nums;text-align:right;min-width:0;overflow-wrap:anywhere}
.fcnc-side-op{display:flex;align-items:center;gap:6px;width:100%;height:27px;padding:0 5px;border-radius:5px;text-align:left;color:var(--ink-3);transition:background-color 120ms ease}
.fcnc-side-op + .fcnc-side-op{margin-top:2px}
.fcnc-side-op:hover{background:var(--hover)}
.fcnc-side-op.is-active{background:var(--accent-soft);color:var(--accent-strong)}
.fcnc-side-op i{width:5px;height:5px;border-radius:50%;flex:0 0 auto}
.fcnc-side-op-no{font-size:10px;font-weight:600;color:var(--ink-4);font-variant-numeric:tabular-nums;flex:0 0 auto}
.fcnc-side-op.is-active .fcnc-side-op-no{color:var(--accent-strong)}
.fcnc-side-op-name{min-width:0;flex:1;font-size:11px;color:inherit;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fcnc-side-op-time{font-size:9.5px;color:var(--ink-4);font-variant-numeric:tabular-nums;flex:0 0 auto}
.fcnc-side-artifact{display:flex;align-items:center;gap:5px;min-height:24px;padding:2px 4px;border-radius:4px;color:var(--ink-3)}
.fcnc-side-artifact svg{color:var(--ink-4);flex:0 0 auto}
.fcnc-side-artifact:hover{background:var(--hover)}
.fcnc-side-artifact-name{font-size:10.5px;color:var(--ink-2);white-space:nowrap;flex:0 0 auto}
.fcnc-side-artifact code{margin-left:auto;font-family:var(--font-mono);font-size:9px;color:var(--ink-4);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.fcnc-side-note{padding:10px 12px;font-size:11px;line-height:1.65;color:var(--ink-4)}
.fcnc-side-note strong{display:block;color:var(--ink-3);font-weight:600;margin-bottom:2px}

/* 内容容器与卡片 */
.fcnc-content{padding:12px;display:flex;flex-direction:column;gap:10px;max-width:860px;width:100%;margin:0 auto}
.fcnc-panel{border:1px solid var(--line);border-radius:9px;background:var(--surface);overflow:hidden}
.fcnc-panel-head{display:flex;align-items:center;gap:7px;min-height:33px;padding:7px 10px;border-bottom:1px solid var(--line);background:color-mix(in srgb,var(--surface-muted) 64%,var(--surface))}
.fcnc-panel-title{font-size:11px;font-weight:600;color:var(--ink-4)}
.fcnc-panel-meta{margin-left:auto;font-size:10.5px;color:var(--ink-4);white-space:nowrap}
.fcnc-panel-body{padding:10px;display:flex;flex-direction:column;gap:8px}
.fcnc-panel-note{margin:0;font-size:10px;line-height:1.55;color:var(--ink-4)}

/* 运行摘要 */
.fcnc-run-summary{display:flex;align-items:stretch;flex-wrap:wrap;gap:0;border:1px solid var(--line);border-radius:10px;background:var(--surface);overflow:hidden}
.fcnc-run-state{display:flex;align-items:center;gap:9px;padding:11px 12px;min-width:0;flex:1}
.fcnc-run-icon{display:flex;align-items:center;justify-content:center;width:31px;height:31px;flex:0 0 auto;border-radius:8px;border:1px solid var(--line);background:var(--surface-muted);color:var(--ink-3)}
.fcnc-run-summary.is-pass .fcnc-run-icon{border-color:color-mix(in srgb,var(--success) 28%,var(--line));background:var(--success-soft);color:var(--success)}
.fcnc-run-summary.is-fail .fcnc-run-icon{border-color:color-mix(in srgb,var(--danger) 28%,var(--line));background:var(--danger-soft);color:var(--danger)}
.fcnc-run-summary.is-warn .fcnc-run-icon{border-color:color-mix(in srgb,var(--amber) 28%,var(--line));background:var(--amber-soft);color:var(--amber)}
.fcnc-run-copy{min-width:0}
.fcnc-run-copy strong{display:block;font-size:13px;font-weight:600;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fcnc-run-copy span{display:block;margin-top:1px;font-size:11px;color:var(--ink-4);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fcnc-run-metrics{display:flex;align-items:stretch;border-left:1px solid var(--line);flex:0 0 auto}
.fcnc-metric{display:flex;flex-direction:column;justify-content:center;gap:1px;padding:8px 11px;border-left:1px solid color-mix(in srgb,var(--line) 60%,transparent);min-width:72px}
.fcnc-metric:first-child{border-left:0}
.fcnc-metric span{font-size:10px;color:var(--ink-4);white-space:nowrap}
.fcnc-metric strong{font-size:12px;font-weight:600;color:var(--ink);font-variant-numeric:tabular-nums;white-space:nowrap}

/* info 网格 */
.fcnc-info-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
.fcnc-info-cell{margin:0;padding:7px 8px;border:1px solid var(--line);border-radius:7px;background:var(--surface)}
.fcnc-info-cell dt{font-size:9.5px;font-weight:600;color:var(--ink-4)}
.fcnc-info-cell dd{margin:2px 0 0;font-size:11.5px;color:var(--ink-2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fcnc-info-cell dd.is-mono{font-family:var(--font-mono);font-size:10.5px}
.fcnc-info-hero{display:flex;align-items:flex-start;gap:10px;padding:12px;border:1px solid var(--line);border-radius:9px;background:var(--surface)}
.fcnc-info-hero-icon{display:flex;align-items:center;justify-content:center;width:30px;height:30px;flex:0 0 auto;border-radius:8px;border:1px solid color-mix(in srgb,var(--accent) 24%,var(--line));background:var(--accent-soft);color:var(--accent-strong)}
.fcnc-info-hero-main{min-width:0}
.fcnc-info-hero-title{font-size:14px;font-weight:600;color:var(--ink)}
.fcnc-info-hero-sub{margin-top:2px;font-size:11px;color:var(--ink-4);line-height:1.6}
.fcnc-info-section{border:1px solid var(--line);border-radius:9px;background:var(--surface);padding:10px}
.fcnc-info-section-title{display:flex;align-items:center;gap:5px;font-size:10.5px;font-weight:600;color:var(--ink-4);margin-bottom:6px}
.fcnc-info-p{font-size:11.5px;line-height:1.7;color:var(--ink-3);margin:0}
.fcnc-info-p code{font-family:var(--font-mono);font-size:10px;padding:0 3px;border-radius:3px;background:var(--surface-muted);border:1px solid var(--line)}

/* 键值 / 列表 */
.fcnc-kv{display:flex;flex-direction:column}
.fcnc-kv-row{display:flex;align-items:baseline;justify-content:space-between;gap:12px;padding:4px 0;border-bottom:1px solid color-mix(in srgb,var(--line) 55%,transparent);font-size:11px;line-height:1.5}
.fcnc-kv-row:last-child{border-bottom:0}
.fcnc-kv-key{flex:0 0 auto;color:var(--ink-4);white-space:nowrap}
.fcnc-kv-value{min-width:0;text-align:right;color:var(--ink-2);overflow-wrap:anywhere}
.fcnc-kv-value.is-mono{font-family:var(--font-mono);font-size:10.5px}
.fcnc-list{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:5px}
.fcnc-list li{position:relative;padding-left:12px;font-size:11.5px;line-height:1.65;color:var(--ink-3)}
.fcnc-list li:before{content:"";position:absolute;left:2px;top:7px;width:4px;height:4px;border-radius:50%;background:var(--amber)}
.fcnc-list li.is-info:before{background:var(--accent)}
.fcnc-list li code{font-family:var(--font-mono);font-size:10px;padding:0 3px;border-radius:3px;background:var(--surface-muted);border:1px solid var(--line)}

/* 程序 */
.fcnc-toolbar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-height:30px}
.fcnc-toolbar-title{display:inline-flex;align-items:center;gap:5px;font-size:11.5px;font-weight:600;color:var(--ink-4);white-space:nowrap}
.fcnc-toolbar-meta{margin-left:auto;font-size:10.5px;color:var(--ink-4);white-space:nowrap}
.fcnc-toolbar-meta + .fcnc-toolbar-meta{margin-left:0}
.fcnc-toolbar-meta.is-mono{font-family:var(--font-mono);font-size:10px}
.fcnc-code{display:flex;flex-direction:column;background:color-mix(in srgb,var(--surface-muted) 42%,var(--surface));border:1px solid var(--line);border-radius:7px;overflow:auto;padding:5px 0;font-family:var(--font-mono);font-size:10.5px;line-height:17px;scrollbar-width:thin;max-height:none}
.fcnc-code-row{display:flex;min-width:max-content;height:17px;padding-right:10px;white-space:pre}
.fcnc-code-row:hover{background:color-mix(in srgb,var(--hover) 70%,transparent)}
.fcnc-code-num{width:38px;flex:0 0 auto;text-align:right;padding-right:8px;color:var(--ink-4);font-size:10px;user-select:none}
.fcnc-code-text{color:var(--ink-2)}
.fcnc-token.is-comment{color:var(--ink-4)}
.fcnc-token.is-code{color:var(--accent-strong);font-weight:600}
.fcnc-token.is-axis{color:var(--success)}
.fcnc-token.is-param{color:var(--amber)}

/* 表格 */
.fcnc-table-wrap{overflow:auto;border:1px solid var(--line);border-radius:8px;background:var(--surface);scrollbar-width:thin}
.fcnc-table{width:100%;border-collapse:collapse;font-size:11.5px;white-space:nowrap}
.fcnc-table th{position:sticky;top:0;z-index:1;background:var(--surface-muted);border-bottom:1px solid var(--line);padding:6px 8px;text-align:left;font-size:10.5px;font-weight:600;color:var(--ink-4)}
.fcnc-table td{border-bottom:1px solid color-mix(in srgb,var(--line) 64%,transparent);padding:5px 8px;color:var(--ink-2);height:30px}
.fcnc-table tr:last-child td,.fcnc-table tr:last-child th{border-bottom:0}
.fcnc-table tr:hover td{background:color-mix(in srgb,var(--hover) 62%,transparent)}
.fcnc-table tbody th{padding:5px 8px;text-align:left;font-size:11px;font-weight:500;color:var(--ink);border-bottom:1px solid color-mix(in srgb,var(--line) 64%,transparent);white-space:nowrap}
.fcnc-table tbody tr:last-child th{border-bottom:0}
.fcnc-table .is-num{text-align:right;font-variant-numeric:tabular-nums}
.fcnc-table thead th.is-num{text-align:right}
.fcnc-table td.is-warn,.fcnc-table .is-warn{color:var(--amber);font-weight:600}
.fcnc-table-dot{display:inline-block;width:5px;height:5px;border-radius:50%;margin-right:5px;vertical-align:middle}

/* 工序与刀具 */
.fcnc-tool-list{display:flex;flex-direction:column;gap:4px;border-top:1px solid color-mix(in srgb,var(--line) 64%,transparent);padding-top:8px}
.fcnc-tool-row{display:flex;align-items:center;gap:7px;min-height:26px}
.fcnc-tool-icon{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;flex:0 0 auto;border-radius:5px;background:var(--accent-soft);color:var(--accent-strong)}
.fcnc-tool-name{font-size:11px;font-weight:600;color:var(--ink);white-space:nowrap;flex:0 0 auto}
.fcnc-tool-spec{font-size:10px;color:var(--ink-4);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}

/* 检查 */
.fcnc-statbar{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:1px;border:1px solid var(--line);border-radius:9px;overflow:hidden;background:var(--line)}
.fcnc-stat{display:flex;align-items:baseline;justify-content:space-between;gap:6px;padding:8px 10px;background:var(--surface)}
.fcnc-stat span{font-size:10px;color:var(--ink-4);white-space:nowrap}
.fcnc-stat strong{font-size:14px;font-weight:650;color:var(--ink);font-variant-numeric:tabular-nums}
.fcnc-stat.is-error.is-on strong{color:var(--danger)}
.fcnc-stat.is-warn.is-on strong{color:var(--amber)}
.fcnc-diagnostic-list{display:flex;flex-direction:column}
.fcnc-diagnostic{display:flex;align-items:flex-start;gap:8px;padding:7px 0;border-bottom:1px solid color-mix(in srgb,var(--line) 70%,transparent)}
.fcnc-diagnostic:last-child{border-bottom:0}
.fcnc-diagnostic-icon{display:flex;align-items:center;justify-content:center;width:18px;height:18px;flex:0 0 auto;border-radius:5px;border:1px solid var(--line);background:var(--surface-muted);color:var(--ink-4);margin-top:1px}
.fcnc-diagnostic.is-error .fcnc-diagnostic-icon{border-color:color-mix(in srgb,var(--danger) 25%,var(--line));background:var(--danger-soft);color:var(--danger)}
.fcnc-diagnostic.is-warning .fcnc-diagnostic-icon{border-color:color-mix(in srgb,var(--amber) 28%,var(--line));background:var(--amber-soft);color:var(--amber)}
.fcnc-diagnostic.is-info .fcnc-diagnostic-icon{border-color:color-mix(in srgb,var(--accent) 25%,var(--line));background:var(--accent-soft);color:var(--accent-strong)}
.fcnc-diagnostic-main{min-width:0;flex:1;display:flex;flex-direction:column;gap:2px}
.fcnc-diagnostic-line{display:flex;align-items:center;gap:6px;min-width:0}
.fcnc-diagnostic-sev{font-size:10.5px;font-weight:600;color:var(--ink-2);flex:0 0 auto}
.fcnc-diagnostic.is-error .fcnc-diagnostic-sev{color:var(--danger)}
.fcnc-diagnostic.is-warning .fcnc-diagnostic-sev{color:var(--amber)}
.fcnc-diagnostic-code{padding:0 4px;border-radius:3px;background:var(--surface-muted);border:1px solid var(--line);font-family:var(--font-mono);font-size:9.5px;color:var(--ink-4);flex:0 0 auto}
.fcnc-diagnostic-lineno{margin-left:auto;font-family:var(--font-mono);font-size:9.5px;color:var(--ink-4);flex:0 0 auto}
.fcnc-diagnostic-msg{font-size:11px;line-height:1.6;color:var(--ink-2);word-break:break-word}

/* 轮廓 */
.fcnc-profile-list{display:flex;flex-direction:column;gap:4px}
.fcnc-profile{display:grid;grid-template-columns:auto 1fr;gap:2px 8px;padding:7px 8px;border:1px solid color-mix(in srgb,var(--line) 65%,transparent);border-radius:6px;background:var(--surface-muted);font-size:10px;color:var(--ink-4)}
.fcnc-profile strong{font-size:11px;font-weight:600;color:var(--ink)}
.fcnc-profile span:nth-child(2),.fcnc-profile span:nth-child(3){grid-column:1 / -1}

/* 产物 */
.fcnc-artifact-list{display:flex;flex-direction:column;gap:2px}
.fcnc-artifact{display:flex;align-items:center;gap:6px;min-height:26px;padding:3px 6px;border:1px solid color-mix(in srgb,var(--line) 55%,transparent);border-radius:5px;background:color-mix(in srgb,var(--surface-muted) 55%,var(--surface))}
.fcnc-artifact-icon{color:var(--ink-4);flex:0 0 auto}
.fcnc-artifact-name{font-size:10.5px;color:var(--ink-2);flex:0 0 auto;white-space:nowrap}
.fcnc-artifact-path{margin-left:auto;font-family:var(--font-mono);font-size:9.5px;color:var(--ink-3);white-space:nowrap}
.fcnc-artifact-full{display:none}

/* 空状态 / 错误 / 提示 */
.fcnc-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:4px;padding:24px 16px;color:var(--ink-3)}
.fcnc-empty-icon{display:flex;align-items:center;justify-content:center;width:34px;height:34px;margin-bottom:3px;border-radius:9px;border:1px solid var(--line);background:var(--surface-muted);color:var(--ink-4)}
.fcnc-empty strong{font-size:11.5px;font-weight:600;color:var(--ink-2)}
.fcnc-empty span{font-size:10px;line-height:1.65;max-width:280px}
.fcnc-error{display:flex;flex-direction:column;align-items:flex-start;gap:7px;padding:14px;border:1px solid color-mix(in srgb,var(--danger) 28%,var(--line));border-radius:9px;background:var(--danger-soft);color:var(--ink);max-width:560px;width:100%}
.fcnc-error-title{display:flex;align-items:center;gap:6px;font-size:12px;font-weight:600;color:var(--danger)}
.fcnc-error-actions{display:flex;gap:6px;flex-wrap:wrap;margin-top:2px}
.fcnc-btn{display:inline-flex;align-items:center;gap:5px;height:27px;padding:0 9px;border:1px solid var(--line);border-radius:6px;background:var(--surface);color:var(--ink-2);font-size:11px;transition:background-color 120ms ease,border-color 120ms ease,color 120ms ease}
.fcnc-btn:hover{background:var(--hover);border-color:var(--line-strong);color:var(--ink)}
.fcnc-btn.is-primary{border-color:transparent;background:var(--accent);color:var(--accent-ink)}
.fcnc-btn.is-primary:hover{background:var(--accent-strong);color:var(--accent-ink)}
.fcnc-hint{font-size:11px;line-height:1.7;color:var(--ink-3)}
.fcnc-hint code{font-family:var(--font-mono);font-size:10px;padding:0 3px;border-radius:3px;background:var(--surface-muted);border:1px solid var(--line)}

/* 动效 */
@keyframes fcnc-spin{to{transform:rotate(360deg)}}

/* 响应式 */
.fcnc-root[data-layout="wide"] .fcnc-workspace{grid-template-columns:minmax(0,1fr) 224px}
.fcnc-root[data-layout="wide"] .fcnc-side{display:block}
.fcnc-root[data-layout="regular"] .fcnc-field-label{display:none}
.fcnc-root[data-layout="regular"] .fcnc-select{max-width:172px}
.fcnc-root[data-layout="regular"] .fcnc-clock-meta{display:none}
.fcnc-root[data-layout="regular"] .fcnc-meter-track{width:24px}
.fcnc-root[data-layout="regular"] .fcnc-meta .fcnc-meta-item.is-optional,.fcnc-root[data-layout="regular"] .fcnc-meta-sep.is-optional{display:none}
.fcnc-root[data-layout="regular"] .fcnc-tabs-note{display:none}
.fcnc-root[data-layout="compact"] .fcnc-head{padding:7px 10px;min-height:50px}
.fcnc-root[data-layout="compact"] .fcnc-emblem{width:28px;height:28px;border-radius:8px}
.fcnc-root[data-layout="compact"] .fcnc-meta{display:none}
.fcnc-root[data-layout="compact"] .fcnc-offline{display:none}
.fcnc-root[data-layout="compact"] .fcnc-name{font-size:13px}
.fcnc-root[data-layout="compact"] .fcnc-deck{padding:5px 8px;gap:4px}
.fcnc-root[data-layout="compact"] .fcnc-deck-spacer{display:none}
.fcnc-root[data-layout="compact"] .fcnc-meter{padding:0 6px;gap:4px}
.fcnc-root[data-layout="compact"] .fcnc-meter-track{display:none}
.fcnc-root[data-layout="compact"] .fcnc-clock{padding:0 6px}
.fcnc-root[data-layout="compact"] .fcnc-clock-meta{display:none}
.fcnc-root[data-layout="compact"] .fcnc-play{padding:0 9px;height:29px}
.fcnc-root[data-layout="compact"] .fcnc-field-label{display:none}
.fcnc-root[data-layout="compact"] .fcnc-select{max-width:112px}
.fcnc-root[data-layout="compact"] .fcnc-chips{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none}
.fcnc-root[data-layout="compact"] .fcnc-chips::-webkit-scrollbar{display:none}
.fcnc-root[data-layout="compact"] .fcnc-chip span{display:none}
.fcnc-root[data-layout="compact"] .fcnc-chip{width:26px;padding:0;flex:0 0 auto}
.fcnc-root[data-layout="compact"] .fcnc-zoom{display:none}
.fcnc-root[data-layout="compact"] .fcnc-tabs{padding:0 9px;gap:6px;min-height:36px}
.fcnc-root[data-layout="compact"] .fcnc-tabs-note{display:none}
.fcnc-root[data-layout="compact"] .fcnc-tab{height:35px;padding:0 5px;font-size:11.5px}
.fcnc-root[data-layout="compact"] .fcnc-strip{padding:5px 9px;gap:6px}
.fcnc-root[data-layout="compact"] .fcnc-strip-op{max-width:150px}
.fcnc-root[data-layout="compact"] .fcnc-strip-op em{display:none}
.fcnc-root[data-layout="compact"] .fcnc-strip-time{display:none}
.fcnc-root[data-layout="compact"] .fcnc-content{padding:9px;gap:8px}
.fcnc-root[data-layout="compact"] .fcnc-run-metrics{display:none}
.fcnc-root[data-layout="compact"] .fcnc-run-state{padding:9px 10px}
.fcnc-root[data-layout="compact"] .fcnc-info-grid{grid-template-columns:1fr}
.fcnc-root[data-layout="compact"] .fcnc-statbar{grid-template-columns:repeat(2,minmax(0,1fr))}
.fcnc-root[data-layout="compact"] .fcnc-table th:nth-child(5),.fcnc-root[data-layout="compact"] .fcnc-table td:nth-child(5){display:none}
.fcnc-root[data-layout="compact"] .fcnc-artifact-full{display:none}
/* 3D / 2D 画布工具与测量标签 */
.fcnc-tools{position:absolute;top:10px;right:10px;z-index:3;display:flex;flex-direction:column;gap:6px;align-items:flex-end;pointer-events:none}
.fcnc-tools-row{display:flex;gap:3px;padding:3px;border:1px solid var(--line);border-radius:8px;background:color-mix(in srgb,var(--surface) 88%,transparent);box-shadow:var(--shadow-sm);pointer-events:auto;backdrop-filter:blur(6px)}
.fcnc-tool{display:inline-flex;align-items:center;gap:4px;height:24px;padding:0 7px;border:none;border-radius:5px;background:transparent;color:var(--ink-3);font-size:11px;cursor:pointer;white-space:nowrap}
.fcnc-tool:hover{background:var(--hover);color:var(--ink)}
.fcnc-tool.is-active{background:var(--accent-soft);color:var(--accent-strong)}
.fcnc-tools-readout{display:flex;flex-direction:column;gap:1px;padding:5px 8px;border:1px solid var(--line);border-radius:7px;background:color-mix(in srgb,var(--surface) 92%,transparent);box-shadow:var(--shadow-sm);pointer-events:auto;font-size:10.5px;color:var(--ink-3);text-align:right}
.fcnc-tools-readout strong{font-size:12px;font-weight:600;color:var(--ink);font-variant-numeric:tabular-nums}
.fcnc-tools-panel{width:214px;padding:9px;border:1px solid var(--line);border-radius:8px;background:color-mix(in srgb,var(--surface) 94%,transparent);box-shadow:var(--shadow-md);pointer-events:auto;display:flex;flex-direction:column;gap:8px}
.fcnc-tools-axes{display:flex;gap:4px}
.fcnc-tools-axis{flex:1;height:24px;border:1px solid var(--line);border-radius:5px;background:var(--surface-muted);color:var(--ink-3);font-size:11px;cursor:pointer}
.fcnc-tools-axis:hover{border-color:var(--line-strong);color:var(--ink)}
.fcnc-tools-axis.is-active{border-color:color-mix(in srgb,var(--accent) 42%,transparent);background:var(--accent-soft);color:var(--accent-strong)}
.fcnc-tools-slider{display:flex;align-items:center;gap:6px;font-size:10.5px;color:var(--ink-4)}
.fcnc-tools-slider input{flex:1;min-width:0;accent-color:var(--accent)}
.fcnc-tools-slider .tabular{min-width:30px;text-align:right;font-variant-numeric:tabular-nums}
.fcnc-tools-note{font-size:10px;line-height:1.45;color:var(--ink-4)}
.fcnc-tools-legend{display:flex;flex-direction:column;gap:3px;padding:5px 8px;border:1px solid var(--line);border-radius:7px;background:color-mix(in srgb,var(--surface) 90%,transparent);pointer-events:auto;font-size:10px;color:var(--ink-3)}
.fcnc-tools-legend span{display:flex;align-items:center;gap:5px}
.fcnc-tools-legend i{display:inline-block;width:9px;height:9px;border-radius:2px}
.fcnc-measure-label{position:absolute;left:0;top:0;z-index:4;padding:4px 7px;border:1px solid var(--line-strong);border-radius:6px;background:color-mix(in srgb,var(--surface) 94%,transparent);box-shadow:var(--shadow-sm);color:var(--ink);font-size:10.5px;line-height:1.45;white-space:pre-line;pointer-events:none;font-variant-numeric:tabular-nums}
.fcnc-root[data-layout="compact"] .fcnc-tools{top:7px;right:7px}
.fcnc-root[data-layout="compact"] .fcnc-tool span{display:none}
.fcnc-root[data-layout="compact"] .fcnc-tool{width:24px;padding:0;justify-content:center}
@media (prefers-reduced-motion: reduce){
  .fcnc-root *{transition:none !important;animation:none !important}
}
`