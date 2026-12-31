/**
 * Logo 设计插件样式（.flogo-*）。
 *
 * 颜色、圆角与阴影全部消费宿主 CSS token；页面与 .logo 预览共用同一套作用域与基础控件样式，
 * 通过容器查询适配插件页与 480–840px 的右侧预览宽度，不写全局选择器。
 */
export const STYLE = `
.flogo-scope{
  --flogo-bg:var(--bg,var(--background));
  --flogo-surface:var(--surface,var(--card));
  --flogo-surface-2:var(--surface-muted,var(--muted,color-mix(in srgb,var(--flogo-ink) 5%,transparent)));
  --flogo-line:var(--line,var(--border));
  --flogo-line-strong:var(--line-strong,color-mix(in srgb,var(--flogo-ink) 22%,transparent));
  --flogo-ink:var(--ink,var(--foreground));
  --flogo-ink-2:var(--ink-2,color-mix(in srgb,var(--flogo-ink) 82%,transparent));
  --flogo-ink-3:var(--ink-3,color-mix(in srgb,var(--flogo-ink) 64%,transparent));
  --flogo-ink-4:var(--ink-4,var(--muted-foreground,color-mix(in srgb,var(--flogo-ink) 52%,transparent)));
  --flogo-accent:var(--accent,var(--primary));
  --flogo-accent-strong:var(--accent-strong,var(--flogo-accent));
  --flogo-accent-soft:var(--accent-soft,color-mix(in srgb,var(--flogo-accent) 12%,transparent));
  --flogo-accent-ink:var(--accent-foreground,var(--primary-foreground,#fff));
  --flogo-success:var(--success,#16a34a);
  --flogo-success-soft:var(--success-soft,color-mix(in srgb,var(--success,#16a34a) 12%,transparent));
  --flogo-warn:var(--amber,var(--warning,#b45309));
  --flogo-warn-soft:var(--amber-soft,var(--warning-soft,color-mix(in srgb,var(--amber,#b45309) 12%,transparent)));
  --flogo-danger:var(--danger,var(--destructive,#dc2626));
  --flogo-danger-soft:var(--danger-soft,var(--destructive-soft,color-mix(in srgb,var(--destructive,#dc2626) 10%,transparent)));
  --flogo-paper:#fff;
  --flogo-ink-paper:#161616;
  --flogo-focus:color-mix(in srgb,var(--flogo-accent) 44%,transparent);
  color:var(--flogo-ink);
  font-family:var(--font-sans,ui-sans-serif,system-ui,sans-serif);
  font-size:14px;
  line-height:1.55;
  -webkit-font-smoothing:antialiased;
}
.flogo-scope,.flogo-scope *{box-sizing:border-box}
.flogo-scope :where(button,input,select,textarea){font-family:inherit;font-size:inherit;color:inherit}
.flogo-scope :where(button){cursor:pointer}
.flogo-scope :where(button:disabled){cursor:not-allowed}
.flogo-scope :focus-visible{outline:none;box-shadow:0 0 0 3px var(--flogo-focus)}
.flogo-scope :where(a){color:var(--flogo-accent-strong)}
.flogo-scope img{display:block}
.flogo-scope svg{flex:0 0 auto}
.flogo-scope .flogo-mono{font-family:var(--font-mono,ui-monospace,SFMono-Regular,Menlo,monospace)}
.flogo-root{background:var(--flogo-bg);min-height:100%;container-type:inline-size}
.flogo-shell{max-width:1180px;margin:0 auto;padding:22px 24px 40px;display:flex;flex-direction:column;gap:16px;min-width:0}

/* 页头与页签 */
.flogo-page-head{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;flex-wrap:wrap}
.flogo-brand{display:flex;align-items:center;gap:11px;min-width:0}
.flogo-brand-mark{width:38px;height:38px;border-radius:12px;border:1px solid color-mix(in srgb,var(--flogo-accent) 28%,var(--flogo-line));background:var(--flogo-accent-soft);color:var(--flogo-accent-strong);display:flex;align-items:center;justify-content:center;flex:0 0 auto}
.flogo-brand-title{margin:0;font-size:16px;font-weight:600;letter-spacing:-.02em;color:var(--flogo-ink);line-height:1.3}
.flogo-brand-sub{margin:2px 0 0;font-size:12px;color:var(--flogo-ink-4)}
.flogo-head-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.flogo-tabs{display:flex;align-items:center;gap:22px;border-bottom:1px solid var(--flogo-line);min-width:0;overflow-x:auto;scrollbar-width:none}
.flogo-tabs::-webkit-scrollbar{display:none}
.flogo-tab{display:inline-flex;align-items:center;gap:6px;height:38px;padding:0 2px;border:0;border-bottom:2px solid transparent;background:transparent;color:var(--flogo-ink-3);font-size:14px;font-weight:500;white-space:nowrap;transition:color 140ms ease,border-color 140ms ease;flex:0 0 auto}
.flogo-tab:hover{color:var(--flogo-ink)}
.flogo-tab.is-active{color:var(--flogo-ink);border-bottom-color:var(--flogo-accent);font-weight:600}
.flogo-tab-count{display:inline-flex;align-items:center;justify-content:center;height:18px;min-width:18px;padding:0 5px;border-radius:10px;background:var(--flogo-surface-2);color:var(--flogo-ink-4);font-size:12px;font-weight:600;font-variant-numeric:tabular-nums}
.flogo-tab.is-active .flogo-tab-count{background:var(--flogo-accent-soft);color:var(--flogo-accent-strong)}

/* 按钮与通用控件 */
.flogo-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:34px;padding:0 12px;border-radius:8px;border:1px solid var(--flogo-line);background:var(--flogo-surface);color:var(--flogo-ink);font-size:14px;font-weight:500;line-height:1;white-space:nowrap;transition:background-color 140ms ease,border-color 140ms ease,color 140ms ease}
.flogo-btn:hover:not(:disabled){background:var(--flogo-surface-2);border-color:var(--flogo-line-strong)}
.flogo-btn.is-primary{background:var(--flogo-accent);border-color:var(--flogo-accent);color:var(--flogo-accent-ink)}
.flogo-btn.is-primary:hover:not(:disabled){background:color-mix(in srgb,var(--flogo-accent) 88%,var(--flogo-ink));border-color:color-mix(in srgb,var(--flogo-accent) 88%,var(--flogo-ink))}
.flogo-btn.is-ghost{background:transparent;border-color:transparent;color:var(--flogo-ink-2)}
.flogo-btn.is-ghost:hover:not(:disabled){background:var(--flogo-surface-2);color:var(--flogo-ink)}
.flogo-btn.is-sm{height:28px;padding:0 9px;font-size:12px;border-radius:8px}
.flogo-btn.is-xs{height:26px;padding:0 8px;font-size:12px;border-radius:8px;gap:4px}
.flogo-btn:disabled{opacity:.5}
.flogo-icon-btn{display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border:1px solid transparent;border-radius:8px;background:transparent;color:var(--flogo-ink-3);transition:background-color 140ms ease,color 140ms ease}
.flogo-icon-btn:hover{background:var(--flogo-surface-2);color:var(--flogo-ink)}
.flogo-input,.flogo-select,.flogo-textarea{width:100%;border:1px solid var(--flogo-line);border-radius:8px;background:var(--flogo-bg);color:var(--flogo-ink);font-size:14px;line-height:1.45;outline:none;transition:border-color 140ms ease,box-shadow 140ms ease}
.flogo-input,.flogo-select{height:36px;padding:0 10px}
.flogo-textarea{padding:8px 10px;min-height:72px;resize:vertical}
.flogo-input::placeholder,.flogo-textarea::placeholder{color:var(--flogo-ink-4)}
.flogo-input:focus,.flogo-select:focus,.flogo-textarea:focus{border-color:var(--flogo-accent);box-shadow:0 0 0 3px var(--flogo-focus)}
.flogo-select{appearance:none;padding-right:26px;background-image:linear-gradient(45deg,transparent 50%,var(--flogo-ink-4) 50%),linear-gradient(135deg,var(--flogo-ink-4) 50%,transparent 50%);background-position:calc(100% - 14px) 15px,calc(100% - 9px) 15px;background-size:5px 5px,5px 5px;background-repeat:no-repeat}
.flogo-pill{display:inline-flex;align-items:center;gap:4px;height:22px;padding:0 7px;border-radius:6px;border:1px solid var(--flogo-line);background:var(--flogo-surface-2);color:var(--flogo-ink-3);font-size:12px;font-weight:500;white-space:nowrap}
.flogo-pill.is-ok{color:var(--flogo-success);background:var(--flogo-success-soft);border-color:color-mix(in srgb,var(--flogo-success) 26%,transparent)}
.flogo-pill.is-warn{color:var(--flogo-warn);background:var(--flogo-warn-soft);border-color:color-mix(in srgb,var(--flogo-warn) 26%,transparent)}
.flogo-pill.is-accent{color:var(--flogo-accent-strong);background:var(--flogo-accent-soft);border-color:color-mix(in srgb,var(--flogo-accent) 26%,transparent)}
.flogo-pill.is-danger{color:var(--flogo-danger);background:var(--flogo-danger-soft);border-color:color-mix(in srgb,var(--flogo-danger) 26%,transparent)}
.flogo-card{display:flex;flex-direction:column;gap:12px;min-width:0;padding:16px;border:1px solid var(--flogo-line);border-radius:12px;background:var(--flogo-surface)}
.flogo-card-head{display:flex;align-items:center;justify-content:space-between;gap:10px;min-width:0}
.flogo-card-title{margin:0;display:flex;align-items:center;gap:7px;font-size:14px;font-weight:600;color:var(--flogo-ink);letter-spacing:-.01em;min-width:0}
.flogo-card-title svg{color:var(--flogo-accent-strong)}
.flogo-card-sub{margin:0;font-size:12px;color:var(--flogo-ink-4);line-height:1.5}
.flogo-note{display:flex;align-items:flex-start;gap:7px;padding:9px 11px;border-radius:8px;border:1px solid var(--flogo-line);background:var(--flogo-surface-2);color:var(--flogo-ink-2);font-size:12px;line-height:1.55}
.flogo-note svg{margin-top:2px;color:var(--flogo-ink-4)}
.flogo-note.is-accent{border-color:color-mix(in srgb,var(--flogo-accent) 24%,var(--flogo-line));background:var(--flogo-accent-soft);color:var(--flogo-ink-2)}
.flogo-note.is-accent svg{color:var(--flogo-accent-strong)}
.flogo-note.is-warn{border-color:color-mix(in srgb,var(--flogo-warn) 26%,var(--flogo-line));background:var(--flogo-warn-soft);color:var(--flogo-ink-2)}
.flogo-note.is-warn svg{color:var(--flogo-warn)}
.flogo-note.is-danger{border-color:color-mix(in srgb,var(--flogo-danger) 26%,var(--flogo-line));background:var(--flogo-danger-soft);color:var(--flogo-ink-2)}
.flogo-note.is-danger svg{color:var(--flogo-danger)}
.flogo-spinner{display:inline-block;width:14px;height:14px;border-radius:50%;border:2px solid color-mix(in srgb,var(--flogo-ink) 16%,transparent);border-top-color:var(--flogo-accent);animation:flogo-spin .8s linear infinite;flex:0 0 auto}
.flogo-spinner.is-lg{width:20px;height:20px}
@keyframes flogo-spin{to{transform:rotate(360deg)}}
.flogo-skeleton{display:block;height:12px;border-radius:6px;background:color-mix(in srgb,var(--flogo-ink) 8%,transparent)}
.flogo-skeleton.is-title{height:16px;width:42%}
.flogo-skeleton.is-line{width:100%}
.flogo-skeleton.is-short{width:62%}
.flogo-skeleton.is-tile{height:96px;border-radius:8px}
.flogo-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:26px 16px;text-align:center;border:1px dashed var(--flogo-line-strong);border-radius:10px;background:var(--flogo-surface-2)}
.flogo-empty-icon{width:36px;height:36px;border-radius:11px;display:flex;align-items:center;justify-content:center;background:var(--flogo-surface);border:1px solid var(--flogo-line);color:var(--flogo-accent-strong)}
.flogo-empty-title{margin:0;font-size:14px;font-weight:600;color:var(--flogo-ink)}
.flogo-empty-desc{margin:0;max-width:340px;font-size:12px;line-height:1.6;color:var(--flogo-ink-4)}
.flogo-error{display:flex;flex-direction:column;gap:8px;padding:12px;border:1px solid color-mix(in srgb,var(--flogo-danger) 26%,var(--flogo-line));border-radius:10px;background:var(--flogo-danger-soft);font-size:12px;line-height:1.55;color:var(--flogo-ink-2)}
.flogo-error-head{display:flex;align-items:center;gap:6px;font-size:14px;font-weight:600;color:var(--flogo-danger)}
.flogo-error-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}

/* 工作台 */
.flogo-workbench{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(280px,.85fr);gap:14px;align-items:start}
.flogo-col{display:flex;flex-direction:column;gap:14px;min-width:0}
.flogo-mode-list{display:flex;flex-wrap:wrap;gap:6px}
.flogo-mode{display:inline-flex;align-items:center;gap:5px;height:30px;padding:0 10px;border:1px solid var(--flogo-line);border-radius:8px;background:var(--flogo-surface);color:var(--flogo-ink-2);font-size:12px;font-weight:500;transition:background-color 140ms ease,border-color 140ms ease,color 140ms ease}
.flogo-mode:hover{border-color:var(--flogo-line-strong);color:var(--flogo-ink)}
.flogo-mode.is-active{border-color:var(--flogo-accent);background:var(--flogo-accent-soft);color:var(--flogo-accent-strong);font-weight:600}
.flogo-mode-hint{margin:0;font-size:12px;color:var(--flogo-ink-4)}
.flogo-form-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.flogo-field{display:flex;flex-direction:column;gap:5px;min-width:0}
.flogo-field.is-full{grid-column:1 / -1}
.flogo-field-label{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12px;font-weight:500;color:var(--flogo-ink-3)}
.flogo-field-label small{font-size:12px;font-weight:400;color:var(--flogo-ink-4)}
.flogo-field-hint{margin:0;font-size:12px;color:var(--flogo-ink-4);line-height:1.5}
.flogo-quick-chips{display:flex;align-items:center;flex-wrap:wrap;gap:5px;margin-top:2px}
.flogo-quick-label{font-size:12px;color:var(--flogo-ink-4)}
.flogo-quick-chip{height:22px;padding:0 7px;border:1px solid var(--flogo-line);border-radius:999px;background:transparent;color:var(--flogo-ink-3);font-size:12px;line-height:1}
.flogo-quick-chip:hover{border-color:var(--flogo-accent);color:var(--flogo-accent-strong);background:var(--flogo-accent-soft)}
.flogo-switch-row{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:10px 11px;border:1px solid var(--flogo-line);border-radius:10px;background:var(--flogo-bg)}
.flogo-switch-text{min-width:0;display:flex;flex-direction:column;gap:2px}
.flogo-switch-text b{font-size:14px;font-weight:500;color:var(--flogo-ink)}
.flogo-switch-text span{font-size:12px;color:var(--flogo-ink-4);line-height:1.5}
.flogo-switch{position:relative;width:36px;height:22px;border-radius:11px;border:1px solid var(--flogo-line-strong);background:var(--flogo-surface-2);flex:0 0 auto;margin-top:2px;transition:background-color 140ms ease,border-color 140ms ease}
.flogo-switch::after{content:"";position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;background:var(--flogo-surface);box-shadow:0 1px 2px color-mix(in srgb,var(--flogo-ink) 18%,transparent);transition:transform 140ms ease}
.flogo-switch[aria-checked="true"]{background:var(--flogo-accent);border-color:var(--flogo-accent)}
.flogo-switch[aria-checked="true"]::after{transform:translateX(14px)}
.flogo-form-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.flogo-form-error{display:flex;align-items:flex-start;gap:6px;font-size:12px;line-height:1.55;color:var(--flogo-danger)}
.flogo-form-error svg{margin-top:2px}
.flogo-form-foot{margin:0;font-size:12px;color:var(--flogo-ink-4);line-height:1.55}

/* 环境与最近方案 */
.flogo-env-list{display:flex;flex-direction:column;gap:7px;margin:0;padding:0;list-style:none}
.flogo-env-row{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;font-size:12px;line-height:1.55;min-width:0}
.flogo-env-key{color:var(--flogo-ink-4);white-space:nowrap;padding-top:1px}
.flogo-env-val{display:flex;align-items:center;justify-content:flex-end;flex-wrap:wrap;gap:4px;min-width:0;text-align:right;color:var(--flogo-ink-2);overflow-wrap:anywhere}
.flogo-env-val.is-warn{color:var(--flogo-warn)}
.flogo-backend-chips{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:4px}
.flogo-projects{display:flex;flex-direction:column;gap:8px}
.flogo-project{display:flex;align-items:center;gap:10px;padding:9px;border:1px solid var(--flogo-line);border-radius:10px;background:var(--flogo-bg);min-width:0;transition:border-color 140ms ease,background-color 140ms ease}
.flogo-project:hover{border-color:color-mix(in srgb,var(--flogo-accent) 42%,var(--flogo-line));background:color-mix(in srgb,var(--flogo-accent) 4%,var(--flogo-bg))}
.flogo-project-thumb{width:44px;height:44px;border-radius:8px;border:1px solid var(--flogo-line);background:var(--flogo-paper);display:flex;align-items:center;justify-content:center;flex:0 0 auto;padding:5px;overflow:hidden}
.flogo-project-thumb img{max-width:100%;max-height:100%;object-fit:contain}
.flogo-project-thumb svg{color:var(--flogo-ink-paper)}
.flogo-project-main{min-width:0;flex:1;display:flex;flex-direction:column;gap:2px}
.flogo-project-name{display:flex;align-items:center;gap:6px;min-width:0}
.flogo-project-name b{font-size:14px;font-weight:600;color:var(--flogo-ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
.flogo-project-meta{display:flex;align-items:center;flex-wrap:wrap;gap:5px;font-size:12px;color:var(--flogo-ink-4)}
.flogo-project-dots{display:inline-flex;align-items:center;gap:2px}
.flogo-project-dot{width:8px;height:8px;border-radius:50%;border:1px solid color-mix(in srgb,var(--flogo-ink) 16%,transparent)}
.flogo-project-side{display:flex;align-items:center;gap:2px;flex:0 0 auto}

/* 参考库 */
.flogo-lib-toolbar{display:flex;flex-direction:column;gap:10px}
.flogo-lib-filters{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.flogo-lib-search{position:relative;flex:1 1 240px;min-width:180px}
.flogo-lib-search svg{position:absolute;left:10px;top:50%;transform:translateY(-50%);color:var(--flogo-ink-4);pointer-events:none}
.flogo-lib-search .flogo-input{padding-left:32px}
.flogo-lib-select{width:auto;min-width:118px;max-width:200px;flex:0 0 auto}
.flogo-lib-toggle{display:inline-flex;align-items:center;gap:6px;height:36px;padding:0 10px;border:1px solid var(--flogo-line);border-radius:8px;background:var(--flogo-surface);color:var(--flogo-ink-2);font-size:12px;white-space:nowrap}
.flogo-lib-toggle:hover{border-color:var(--flogo-line-strong);color:var(--flogo-ink)}
.flogo-lib-toggle.is-on{border-color:var(--flogo-accent);background:var(--flogo-accent-soft);color:var(--flogo-accent-strong);font-weight:600}
.flogo-lib-check{display:inline-flex;align-items:center;gap:5px;height:36px;font-size:12px;color:var(--flogo-ink-2);cursor:pointer;user-select:none}
.flogo-lib-check input{width:14px;height:14px;accent-color:var(--flogo-accent)}
.flogo-lib-notice{display:flex;align-items:flex-start;gap:7px;padding:8px 11px;border:1px solid color-mix(in srgb,var(--flogo-warn) 24%,var(--flogo-line));border-radius:8px;background:var(--flogo-warn-soft);font-size:12px;line-height:1.55;color:var(--flogo-ink-2)}
.flogo-lib-notice svg{margin-top:2px;color:var(--flogo-warn)}
.flogo-lib-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.flogo-lib-count{font-size:12px;color:var(--flogo-ink-4)}
.flogo-lib-count b{color:var(--flogo-ink);font-weight:600}
.flogo-lib-pager{display:flex;align-items:center;gap:6px}
.flogo-lib-page{font-size:12px;color:var(--flogo-ink-4);font-variant-numeric:tabular-nums;padding:0 2px}
.flogo-lib-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(156px,1fr));gap:10px}
.flogo-lib-card{display:flex;flex-direction:column;min-width:0;border:1px solid var(--flogo-line);border-radius:10px;background:var(--flogo-surface);overflow:hidden;padding:0;text-align:left;transition:border-color 140ms ease,transform 140ms ease,box-shadow 140ms ease}
.flogo-lib-card:hover{border-color:var(--flogo-line-strong);transform:translateY(-1px)}
.flogo-lib-card.is-selected{border-color:var(--flogo-accent);box-shadow:0 0 0 2px color-mix(in srgb,var(--flogo-accent) 24%,transparent)}
.flogo-lib-tile{position:relative;display:flex;align-items:center;justify-content:center;height:104px;padding:12px;background:var(--flogo-paper);border-bottom:1px solid var(--flogo-line);overflow:hidden}
.flogo-lib-tile.is-dark{background:var(--flogo-ink-paper)}
.flogo-lib-tile img{max-width:100%;max-height:100%;width:auto;height:auto;object-fit:contain}
.flogo-lib-star{position:absolute;top:6px;right:6px;display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;border-radius:50%;background:color-mix(in srgb,var(--flogo-accent) 90%,var(--flogo-ink));color:var(--flogo-accent-ink)}
.flogo-lib-card-body{display:flex;flex-direction:column;gap:3px;padding:8px 10px 10px;min-width:0}
.flogo-lib-brand{font-size:14px;font-weight:600;color:var(--flogo-ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.35}
.flogo-lib-meta{display:flex;align-items:center;gap:5px;min-width:0;font-size:12px;color:var(--flogo-ink-4);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.flogo-lib-detail{display:flex;gap:14px;padding:12px;border:1px solid color-mix(in srgb,var(--flogo-accent) 26%,var(--flogo-line));border-radius:10px;background:var(--flogo-surface);min-width:0}
.flogo-lib-detail-tile{width:150px;height:110px;flex:0 0 auto;border:1px solid var(--flogo-line);border-radius:8px;background:var(--flogo-paper);display:flex;align-items:center;justify-content:center;padding:12px;overflow:hidden}
.flogo-lib-detail-tile.is-dark{background:var(--flogo-ink-paper)}
.flogo-lib-detail-tile img{max-width:100%;max-height:100%;object-fit:contain}
.flogo-lib-detail-main{min-width:0;flex:1;display:flex;flex-direction:column;gap:5px}
.flogo-lib-detail-title{display:flex;align-items:center;gap:7px;flex-wrap:wrap}
.flogo-lib-detail-title b{font-size:16px;font-weight:600;letter-spacing:-.01em;color:var(--flogo-ink)}
.flogo-lib-detail-desc{margin:0;font-size:12px;line-height:1.55;color:var(--flogo-ink-2)}
.flogo-lib-detail-chips{display:flex;flex-wrap:wrap;gap:4px}
.flogo-lib-detail-actions{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:2px}
.flogo-lib-pagination{display:flex;align-items:center;justify-content:center;gap:8px;padding-top:2px}
.flogo-skel-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(156px,1fr));gap:10px}
.flogo-skel-card{border:1px solid var(--flogo-line);border-radius:10px;background:var(--flogo-surface);padding:8px;display:flex;flex-direction:column;gap:8px}
.flogo-skel-card .flogo-skeleton.is-tile{height:88px}

/* 流程与说明 */
.flogo-guide-grid{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,.95fr);gap:14px;align-items:start}
.flogo-steps{display:flex;flex-direction:column;gap:0;margin:0;padding:0;list-style:none}
.flogo-step{display:flex;gap:10px;padding:9px 0;border-bottom:1px dashed color-mix(in srgb,var(--flogo-line) 80%,transparent)}
.flogo-step:last-child{border-bottom:0;padding-bottom:0}
.flogo-step:first-child{padding-top:0}
.flogo-step-no{width:24px;height:24px;border-radius:8px;background:var(--flogo-accent-soft);color:var(--flogo-accent-strong);font-size:12px;font-weight:600;display:flex;align-items:center;justify-content:center;flex:0 0 auto;margin-top:1px;font-variant-numeric:tabular-nums}
.flogo-step-body{min-width:0;display:flex;flex-direction:column;gap:2px}
.flogo-step-body b{font-size:14px;font-weight:600;color:var(--flogo-ink)}
.flogo-step-body span{font-size:12px;line-height:1.6;color:var(--flogo-ink-3)}
.flogo-tool-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.flogo-tool{display:flex;flex-direction:column;gap:2px;padding:8px 9px;border:1px solid var(--flogo-line);border-radius:8px;background:var(--flogo-bg);min-width:0}
.flogo-tool code{font-size:12px;font-weight:600;color:var(--flogo-accent-strong);font-family:var(--font-mono,ui-monospace,monospace);overflow-wrap:anywhere}
.flogo-tool span{font-size:12px;line-height:1.5;color:var(--flogo-ink-3)}
.flogo-list{margin:0;padding:0 0 0 16px;display:flex;flex-direction:column;gap:5px;font-size:12px;line-height:1.6;color:var(--flogo-ink-2)}
.flogo-guide-foot{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
.flogo-guide-foot span{font-size:12px;color:var(--flogo-ink-4)}

/* .logo 右侧预览 */
.flogo-pv-root{display:flex;flex-direction:column;height:100%;min-height:0;background:var(--flogo-bg);container-type:inline-size}
.flogo-pv-head{display:flex;align-items:center;gap:10px;padding:11px 14px;background:var(--flogo-surface);border-bottom:1px solid var(--flogo-line);flex:0 0 auto;min-width:0}
.flogo-pv-mark{width:32px;height:32px;border-radius:10px;display:flex;align-items:center;justify-content:center;background:var(--flogo-accent-soft);border:1px solid color-mix(in srgb,var(--flogo-accent) 26%,var(--flogo-line));color:var(--flogo-accent-strong);flex:0 0 auto}
.flogo-pv-head-main{min-width:0;flex:1;display:flex;flex-direction:column;gap:1px}
.flogo-pv-title-row{display:flex;align-items:center;gap:7px;min-width:0}
.flogo-pv-title{margin:0;font-size:16px;font-weight:600;letter-spacing:-.015em;color:var(--flogo-ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.flogo-pv-meta{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:12px;color:var(--flogo-ink-4);min-width:0}
.flogo-pv-tabs{display:flex;align-items:center;gap:18px;padding:0 14px;background:var(--flogo-surface);border-bottom:1px solid var(--flogo-line);overflow-x:auto;scrollbar-width:none;flex:0 0 auto}
.flogo-pv-tabs::-webkit-scrollbar{display:none}
.flogo-pv-tab{height:36px;padding:0 1px;border:0;border-bottom:2px solid transparent;background:transparent;color:var(--flogo-ink-3);font-size:14px;font-weight:500;white-space:nowrap;flex:0 0 auto;transition:color 140ms ease,border-color 140ms ease}
.flogo-pv-tab:hover{color:var(--flogo-ink)}
.flogo-pv-tab.is-active{color:var(--flogo-ink);border-bottom-color:var(--flogo-accent);font-weight:600}
.flogo-pv-body{flex:1;min-height:0;overflow-y:auto;padding:14px 14px 28px;display:flex;flex-direction:column;gap:12px;scrollbar-width:thin;scrollbar-color:var(--scrollbar-thumb,var(--flogo-line-strong)) transparent}
.flogo-pv-body::-webkit-scrollbar{width:8px;height:8px}
.flogo-pv-body::-webkit-scrollbar-thumb{background:var(--scrollbar-thumb,var(--flogo-line-strong));border-radius:8px}
.flogo-pv-body::-webkit-scrollbar-track{background:transparent}
.flogo-pv-callout{display:flex;align-items:flex-start;gap:8px;padding:10px 11px;border-radius:10px;border:1px solid color-mix(in srgb,var(--flogo-accent) 26%,var(--flogo-line));background:var(--flogo-accent-soft);font-size:12px;line-height:1.6;color:var(--flogo-ink-2)}
.flogo-pv-callout svg{margin-top:2px;color:var(--flogo-accent-strong)}
.flogo-pv-callout.is-warn{border-color:color-mix(in srgb,var(--flogo-warn) 26%,var(--flogo-line));background:var(--flogo-warn-soft)}
.flogo-pv-callout.is-warn svg{color:var(--flogo-warn)}
.flogo-pv-brief{display:flex;flex-direction:column;gap:8px}
.flogo-pv-kv{display:grid;grid-template-columns:auto minmax(0,1fr);gap:0;font-size:12px;border:1px solid var(--flogo-line);border-radius:10px;overflow:hidden;background:var(--flogo-surface)}
.flogo-pv-kv>div{display:contents}
.flogo-pv-kv span{padding:6px 10px;color:var(--flogo-ink-4);background:var(--flogo-surface-2);white-space:nowrap;border-bottom:1px solid var(--flogo-line)}
.flogo-pv-kv b{padding:6px 10px;color:var(--flogo-ink-2);font-weight:500;text-align:right;overflow-wrap:anywhere;border-bottom:1px solid var(--flogo-line)}
.flogo-pv-kv>div:last-child span,.flogo-pv-kv>div:last-child b{border-bottom:0}
.flogo-pv-chips{display:flex;flex-wrap:wrap;gap:4px}
.flogo-pv-concept{display:flex;flex-direction:column;gap:10px;padding:12px;border:1px solid var(--flogo-line);border-radius:12px;background:var(--flogo-surface);min-width:0}
.flogo-pv-concept.is-featured{border-color:color-mix(in srgb,var(--flogo-accent) 40%,var(--flogo-line));box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--flogo-accent) 18%,transparent)}
.flogo-pv-concept-head{display:flex;align-items:center;gap:7px;flex-wrap:wrap;min-width:0}
.flogo-pv-letter{width:24px;height:24px;border-radius:7px;background:var(--flogo-surface-2);color:var(--flogo-ink-2);font-size:12px;font-weight:600;display:flex;align-items:center;justify-content:center;flex:0 0 auto}
.flogo-pv-concept-name{margin:0;font-size:16px;font-weight:600;letter-spacing:-.01em;color:var(--flogo-ink);min-width:0;overflow-wrap:anywhere}
.flogo-pv-concept-type{font-size:12px;color:var(--flogo-ink-4)}
.flogo-pv-stage{display:flex;align-items:center;justify-content:center;min-height:150px;padding:16px;border:1px solid var(--flogo-line);border-radius:10px;background:var(--flogo-paper);overflow:hidden}
.flogo-pv-stage img{max-width:100%;max-height:210px;width:auto;height:auto;object-fit:contain}
.flogo-pv-stage.is-lockup img{max-height:120px}
.flogo-pv-idea{margin:0;font-size:14px;line-height:1.6;color:var(--flogo-ink);overflow-wrap:anywhere}
.flogo-pv-rationale{margin:0;padding:0 0 0 16px;display:flex;flex-direction:column;gap:4px;font-size:12px;line-height:1.6;color:var(--flogo-ink-2)}
.flogo-pv-sizes{display:flex;align-items:flex-end;gap:16px;flex-wrap:wrap;padding:10px 12px;border:1px solid var(--flogo-line);border-radius:10px;background:var(--flogo-paper)}
.flogo-pv-size{display:flex;flex-direction:column;align-items:center;gap:4px;color:color-mix(in srgb,var(--flogo-ink-paper) 58%,var(--flogo-paper));font-size:12px;line-height:1.2}
.flogo-pv-size img{object-fit:contain;max-width:100%;max-height:100%}
.flogo-pv-block{display:flex;flex-direction:column;gap:8px}
.flogo-pv-block-title{margin:0;font-size:14px;font-weight:600;color:var(--flogo-ink);display:flex;align-items:center;gap:6px}
.flogo-pv-block-title svg{color:var(--flogo-accent-strong)}
.flogo-pv-block-sub{margin:0;font-size:12px;color:var(--flogo-ink-4)}
.flogo-pv-palette{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:8px}
.flogo-pv-swatch{display:flex;flex-direction:column;gap:5px;padding:8px;border:1px solid var(--flogo-line);border-radius:10px;background:var(--flogo-surface);min-width:0}
.flogo-pv-swatch-color{height:40px;border-radius:7px;border:1px solid color-mix(in srgb,var(--flogo-ink) 14%,transparent)}
.flogo-pv-swatch-name{font-size:12px;font-weight:600;color:var(--flogo-ink);overflow-wrap:anywhere}
.flogo-pv-swatch-meta{font-size:12px;color:var(--flogo-ink-4);font-family:var(--font-mono,ui-monospace,monospace);overflow-wrap:anywhere}
.flogo-pv-font-list{display:flex;flex-direction:column;gap:6px;margin:0;padding:0;list-style:none}
.flogo-pv-font{display:flex;flex-direction:column;gap:1px;padding:7px 9px;border:1px solid var(--flogo-line);border-radius:8px;background:var(--flogo-surface);font-size:12px;line-height:1.55}
.flogo-pv-font b{font-size:14px;font-weight:500;color:var(--flogo-ink)}
.flogo-pv-font span{color:var(--flogo-ink-3);overflow-wrap:anywhere}
.flogo-pv-text{margin:0;font-size:12px;line-height:1.65;color:var(--flogo-ink-2);overflow-wrap:anywhere;white-space:pre-wrap}
.flogo-pv-artifacts{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:8px}
.flogo-pv-artifact{display:flex;flex-direction:column;gap:5px;padding:8px;border:1px solid var(--flogo-line);border-radius:10px;background:var(--flogo-surface);min-width:0}
.flogo-pv-artifact-tile{height:76px;border-radius:7px;border:1px solid var(--flogo-line);background:var(--flogo-paper);display:flex;align-items:center;justify-content:center;padding:8px;overflow:hidden}
.flogo-pv-artifact-tile.is-dark{background:var(--flogo-ink-paper)}
.flogo-pv-artifact-tile img{max-width:100%;max-height:100%;object-fit:contain}
.flogo-pv-artifact-name{font-size:12px;font-weight:600;color:var(--flogo-ink);overflow-wrap:anywhere;line-height:1.4}
.flogo-pv-artifact-meta{font-size:12px;color:var(--flogo-ink-4);overflow-wrap:anywhere;line-height:1.4}
.flogo-pv-file-list{display:flex;flex-direction:column;gap:0;border:1px solid var(--flogo-line);border-radius:10px;overflow:hidden;background:var(--flogo-surface)}
.flogo-pv-file{display:flex;align-items:center;gap:8px;padding:7px 10px;border-bottom:1px solid var(--flogo-line);font-size:12px;min-width:0}
.flogo-pv-file:last-child{border-bottom:0}
.flogo-pv-file svg{color:var(--flogo-ink-4)}
.flogo-pv-file-name{min-width:0;flex:1;color:var(--flogo-ink-2);overflow-wrap:anywhere;line-height:1.5}
.flogo-pv-file-size{color:var(--flogo-ink-4);white-space:nowrap;font-variant-numeric:tabular-nums}
.flogo-pv-audit{display:flex;flex-direction:column;gap:5px;padding:9px 10px;border:1px solid var(--flogo-line);border-radius:9px;background:var(--flogo-surface);font-size:12px;line-height:1.55}
.flogo-pv-audit-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.flogo-pv-audit-head b{font-size:14px;font-weight:500;color:var(--flogo-ink);overflow-wrap:anywhere}
.flogo-pv-findings{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:3px;color:var(--flogo-ink-3)}
.flogo-pv-findings li{display:flex;gap:5px;align-items:flex-start;overflow-wrap:anywhere}
.flogo-pv-review{padding:9px 10px;border:1px solid var(--flogo-line);border-radius:9px;background:var(--flogo-surface);font-size:12px;line-height:1.65;color:var(--flogo-ink-2);overflow-wrap:anywhere;white-space:pre-wrap}
.flogo-pv-error-root{display:flex;align-items:center;justify-content:center;min-height:100%;padding:24px;background:var(--flogo-bg);container-type:inline-size}
.flogo-pv-error-card{max-width:420px;display:flex;flex-direction:column;align-items:flex-start;gap:8px;padding:18px;border:1px solid var(--flogo-line);border-radius:12px;background:var(--flogo-surface)}
.flogo-pv-error-card h2{margin:0;font-size:16px;font-weight:600;color:var(--flogo-ink)}
.flogo-pv-error-card p{margin:0;font-size:12px;line-height:1.6;color:var(--flogo-ink-3)}
.flogo-pv-empty{padding:18px 12px;border:1px dashed var(--flogo-line-strong);border-radius:10px;background:var(--flogo-surface-2);font-size:12px;line-height:1.6;color:var(--flogo-ink-4);text-align:center}

@container (max-width: 860px){
  .flogo-workbench{grid-template-columns:minmax(0,1fr)}
  .flogo-guide-grid{grid-template-columns:minmax(0,1fr)}
}
@container (max-width: 640px){
  .flogo-shell{padding:16px 14px 30px}
  .flogo-form-grid{grid-template-columns:minmax(0,1fr)}
  .flogo-tool-list{grid-template-columns:minmax(0,1fr)}
  .flogo-lib-detail{flex-direction:column}
  .flogo-lib-detail-tile{width:100%;height:120px}
  .flogo-lib-select{flex:1 1 120px;max-width:none}
  .flogo-page-head{gap:10px}
}
@container (max-width: 520px){
  .flogo-lib-grid,.flogo-skel-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
  .flogo-lib-tile{height:92px}
  .flogo-pv-artifacts{grid-template-columns:repeat(2,minmax(0,1fr))}
}
@media (prefers-reduced-motion: reduce){
  .flogo-scope *,.flogo-scope *::before,.flogo-scope *::after{animation-duration:.01ms !important;animation-iteration-count:1 !important;transition-duration:.01ms !important}
  .flogo-spinner{animation:none !important;border-top-color:var(--flogo-accent);opacity:.7}
}
`
