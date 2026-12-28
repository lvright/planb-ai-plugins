/**
 * 知识库样式 —— 与 iuniva 控件层逐像素对齐。
 *
 * 标尺来源（宿主源码，不是估计值）：
 *   components/ui/Button.tsx   尺寸 xs24/sm28/md32/lg36；圆角 6/7/8/9；字号 11.5/12/12.5/13
 *                              图标 16（xs 14）strokeWidth 1.8；默认 size=md=32
 *                              variant: primary / secondary / ghost / outline / danger / soft
 *                              禁用 opacity-45；primary 阴影 0 1px 2px rgba(11,21,38,.14)
 *   components/ui/Input.tsx    高 32、圆角 7、px 10、字号 12.5；focus 边框 accent/60 + ring accent/15
 *   components/ui/Tabs.tsx     underline：gap 16、文字 12.5/500、pb 8、2px 下划线；计数徽标 12px mono
 *                              segment：容器 r8/p2，item 24px/r6/12px
 *   components/ui/Badge.tsx    r999、px6、py1、12px、leading 17、tracking .01em、状态点 4px
 *   components/ui/Misc.tsx     EmptyState 图标块 40/r12/18px/stroke1.6；IconTile 34/r10/半尺寸图标
 *                              Progress h4 轨道 ink8%
 *   components/ui/Dialog.tsx   r14、遮罩 ink/24%、shadow-md、无 backdrop-filter
 *   globals.css                --r-xs 5 / --r-sm 7 / --r-md 9 / --r-lg 12 / --r-xl 16
 *                              .t-fast = 120ms ease（bg/color/border/opacity/transform）
 *                              全局滚动条已是细圆角，不重复实现
 *
 * 约定：一屏之内的控件高度只允许取 24 / 28 / 32 / 36 之一，且同一行必须同高。
 * 所有颜色走 token，不写死 rgb/rgba，不重复定义自造颜色变量。
 */

export const STYLE = `
/* 基础 */
.fkb-root{
  display:flex;flex-direction:column;height:100%;min-height:0;
  background:var(--surface);color:var(--ink);
  font-family:var(--font-sans);font-size: 14px;line-height:1.6;
  -webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;
}
.fkb-root *{box-sizing:border-box}
.fkb-root :where(button,input,textarea,select){font-family:inherit;font-size:inherit;color:inherit}
.fkb-root :where(button){background:none;border:0;padding:0;margin:0;cursor:pointer}
.fkb-root :focus-visible{outline:none}
.fkb-root ::selection{background:color-mix(in srgb,var(--accent) 24%,transparent)}
.fkb-icon{display:block;flex:0 0 auto}

.fkb-scroll{flex:1;min-height:0;overflow-y:auto;scrollbar-gutter:stable}
/* 页面骨架对齐「自动化任务」：max-w 1000、py 36 / px 32 */
.fkb-page{width:100%;max-width:1000px;margin:0 auto;padding:36px 32px}
.fkb-page.is-detail{padding-top:24px}
/* 文件页签：底部内边距让给吸底分页，否则 sticky 会被 36px 内边距顶起来 */
.fkb-page.is-files{padding-bottom:0}

.fkb-grow{flex:1;min-width:0}
.fkb-row{display:flex;align-items:center;gap:8px}
.fkb-row-wrap{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.fkb-two{display:grid;grid-template-columns:1fr 1fr;gap:0 14px}
.fkb-muted{color:var(--ink-3);font-size: 12px}
.fkb-mono{font-variant-numeric:tabular-nums;color:var(--ink-2);font-size: 14px}
.fkb-sr{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}

/* 页面 chrome 行 */
/* 宿主 TopBar 已显示「知识库」，页面内不再重复大标题。
 * 这一行与 AutomationsPage 顶部一致：16px 图标 + 13px ink-3 标签 + 12px ink-4 说明。 */
.fkb-chrome{display:flex;align-items:center;gap:16px;margin-bottom:20px}
.fkb-chrome-main{display:flex;align-items:center;gap:8px;min-width:0;color:var(--ink-3);font-size: 14px}
.fkb-chrome-main svg{flex:0 0 auto;color:var(--ink-3)}
.fkb-chrome-sep{color:var(--line-strong);flex:0 0 auto}
.fkb-chrome-title{flex:0 0 auto;color:var(--ink-3)}
.fkb-chrome-note{color:var(--ink-4);font-size: 12px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fkb-chrome-tools{display:flex;align-items:center;gap:8px;flex:0 0 auto;margin-left:auto}
.fkb-list-search{width:220px;max-width:100%}

/* 按钮 */
/* 基准 = 宿主 md：32px / px12 / 12.5px / r8 / gap6 */
.fkb-btn{
  display:inline-flex;align-items:center;justify-content:center;gap:6px;
  height:32px;padding:0 12px;border:1px solid transparent;border-radius: 10px;
  font-size: 14px;font-weight:500;line-height:1;white-space:nowrap;
  transition:background-color 120ms ease,color 120ms ease,border-color 120ms ease,box-shadow 120ms ease,opacity 120ms ease;
}
.fkb-btn>span{display:block;white-space:nowrap}
.fkb-btn:focus-visible{box-shadow:0 0 0 2px color-mix(in srgb,var(--accent) 50%,transparent)}
.fkb-btn:active:not(:disabled){transform:translateY(.5px)}
.fkb-btn:disabled{cursor:not-allowed;opacity:.45}
.fkb-btn-xs{height:24px;padding:0 8px;gap:4px;border-radius: 8px;font-size: 12px}
.fkb-btn-sm{height:28px;padding:0 10px;gap:6px;border-radius: 8px;font-size: 12px}
.fkb-btn-lg{height:36px;padding:0 16px;gap:8px;border-radius: 10px;font-size: 14px}

.fkb-btn-secondary{background:var(--surface);border-color:var(--line);color:var(--ink)}
.fkb-btn-secondary:hover:not(:disabled){background:var(--hover)}
.fkb-btn-ghost{background:transparent;color:var(--ink-2)}
.fkb-btn-ghost:hover:not(:disabled){background:var(--hover);color:var(--ink)}
.fkb-btn-outline{background:transparent;border-color:var(--line-strong);color:var(--ink)}
.fkb-btn-outline:hover:not(:disabled){background:var(--hover)}
.fkb-btn-primary{background:var(--accent);border-color:var(--accent);color:var(--accent-ink);box-shadow:0 1px 2px color-mix(in srgb,var(--ink) 14%,transparent)}
.fkb-btn-primary:hover:not(:disabled){background:var(--accent-strong);border-color:var(--accent-strong)}
.fkb-btn-soft{background:var(--accent-soft);color:var(--accent-text)}
.fkb-btn-soft:hover:not(:disabled){background:color-mix(in srgb,var(--accent) 14%,transparent)}
.fkb-btn-danger{background:var(--danger);border-color:var(--danger);color:#fff}
.fkb-btn-danger:hover:not(:disabled){opacity:.9}
.fkb-btn-text{height:24px;padding:0 6px;gap:4px;border-radius: 8px;font-size: 12px;color:var(--accent-text)}
.fkb-btn-text:hover:not(:disabled){background:var(--accent-soft)}

.fkb-iconbtn{
  display:inline-flex;align-items:center;justify-content:center;
  width:28px;height:28px;flex:0 0 auto;border-radius: 8px;border:1px solid transparent;
  background:transparent;color:var(--ink-3);
  transition:background-color 120ms ease,color 120ms ease;
}
.fkb-iconbtn:hover:not(:disabled){background:var(--hover);color:var(--ink)}
.fkb-iconbtn:focus-visible{box-shadow:0 0 0 2px color-mix(in srgb,var(--accent) 50%,transparent)}
.fkb-iconbtn:disabled{opacity:.4;cursor:not-allowed}
.fkb-iconbtn-xs{width:24px;height:24px;border-radius: 8px}
.fkb-iconbtn-md{width:32px;height:32px;border-radius: 10px}
.fkb-iconbtn-danger:hover:not(:disabled){background:var(--danger-soft);color:var(--danger)}

/* 输入 */
.fkb-input{
  width:100%;height:32px;padding:0 10px;border:1px solid var(--line);border-radius: 8px;
  background:var(--surface);color:var(--ink);font-size: 14px;line-height:1.5;outline:none;
  transition:border-color 120ms ease,box-shadow 120ms ease,background-color 120ms ease;
}
.fkb-input::placeholder{color:var(--ink-4)}
.fkb-input:hover:not(:disabled):not([readonly]){border-color:var(--line-strong)}
.fkb-input:focus{border-color:color-mix(in srgb,var(--accent) 60%,transparent);box-shadow:0 0 0 2px color-mix(in srgb,var(--accent) 15%,transparent)}
.fkb-input-sm{height:28px;padding:0 9px;font-size: 12px}
.fkb-input[readonly]{background:var(--surface-muted);color:var(--ink-3);cursor:default}
.fkb-input[type=number]{-moz-appearance:textfield;appearance:textfield}
.fkb-input[type=number]::-webkit-outer-spin-button,.fkb-input[type=number]::-webkit-inner-spin-button{-webkit-appearance:none;margin:0}

.fkb-input-wrap{
  display:flex;align-items:center;gap:6px;height:32px;padding:0 10px;
  border:1px solid var(--line);border-radius: 8px;background:var(--surface);color:var(--ink-3);
  transition:border-color 120ms ease,box-shadow 120ms ease;
}
.fkb-input-wrap.is-sm{height:28px;padding:0 9px}
.fkb-input-wrap:hover{border-color:var(--line-strong)}
.fkb-input-wrap:focus-within{border-color:color-mix(in srgb,var(--accent) 60%,transparent);box-shadow:0 0 0 2px color-mix(in srgb,var(--accent) 15%,transparent)}
.fkb-input-wrap>svg{flex:0 0 auto}
.fkb-input-wrap .fkb-input{height:100%;padding:0;border:0;background:transparent;box-shadow:none}
.fkb-input-wrap .fkb-input:hover{border:0}
.fkb-input-wrap .fkb-input:focus{box-shadow:none}

.fkb-textarea{
  width:100%;padding:8px 10px;border:1px solid var(--line);border-radius: 8px;
  background:var(--surface);color:var(--ink);font-size: 14px;line-height:1.7;
  resize:vertical;outline:none;
  transition:border-color 120ms ease,box-shadow 120ms ease;
}
.fkb-textarea::placeholder{color:var(--ink-4)}
.fkb-textarea:hover:not(:disabled){border-color:var(--line-strong)}
.fkb-textarea:focus{border-color:color-mix(in srgb,var(--accent) 60%,transparent);box-shadow:0 0 0 2px color-mix(in srgb,var(--accent) 15%,transparent)}

/* select：外观自绘，箭头用伪元素画，跨平台一致 */
.fkb-select{position:relative;display:inline-flex;align-items:center;flex:0 0 auto;max-width:100%}
.fkb-select>select{
  appearance:none;-webkit-appearance:none;-moz-appearance:none;
  height:32px;padding:0 28px 0 10px;border:1px solid var(--line);border-radius: 8px;
  background:var(--surface);color:var(--ink);font-size: 14px;cursor:pointer;outline:none;
  transition:border-color 120ms ease,box-shadow 120ms ease,background-color 120ms ease;
}
.fkb-select>select:hover{border-color:var(--line-strong)}
.fkb-select>select:focus-visible{border-color:color-mix(in srgb,var(--accent) 60%,transparent);box-shadow:0 0 0 2px color-mix(in srgb,var(--accent) 15%,transparent)}
.fkb-select::after{
  content:'';position:absolute;right:11px;top:calc(50% - 3px);
  width:5px;height:5px;pointer-events:none;
  border-right:1.5px solid var(--ink-3);border-bottom:1.5px solid var(--ink-3);
  transform:rotate(45deg);
}
.fkb-select.is-sm>select{height:28px;padding:0 24px 0 9px;font-size: 12px;border-radius: 8px}
.fkb-select.is-sm::after{right:9px}
.fkb-select.is-xs>select{height:24px;padding:0 22px 0 8px;font-size: 12px;border-radius: 8px}
.fkb-select.is-xs::after{right:8px;top:calc(50% - 3px)}

/* 滑动调节：自绘轨道 + 拇指，填充比例由 --fkb-fill 控制 */
.fkb-range-row{display:flex;align-items:center;gap:10px;width:100%;min-width:0}
.fkb-range{
  -webkit-appearance:none;appearance:none;flex:1;min-width:0;height:20px;
  background:transparent;cursor:pointer;outline:none;
}
.fkb-range::-webkit-slider-runnable-track{
  height:6px;border-radius: 999px;
  background:linear-gradient(90deg,var(--accent) 0 var(--fkb-fill,0%),color-mix(in srgb,var(--ink) 10%,transparent) var(--fkb-fill,0%) 100%);
}
.fkb-range::-webkit-slider-thumb{
  -webkit-appearance:none;appearance:none;width:14px;height:14px;margin-top:-4px;
  border-radius: 999px;border:2px solid var(--accent);background:var(--surface);
  box-shadow:var(--shadow-sm);transition:box-shadow 120ms ease;
}
.fkb-range:hover::-webkit-slider-thumb{box-shadow:0 0 0 4px color-mix(in srgb,var(--accent) 12%,transparent)}
.fkb-range:focus-visible::-webkit-slider-thumb{box-shadow:0 0 0 3px color-mix(in srgb,var(--accent) 30%,transparent)}
.fkb-range::-moz-range-track{height:6px;border-radius: 999px;background:color-mix(in srgb,var(--ink) 10%,transparent)}
.fkb-range::-moz-range-progress{height:6px;border-radius: 999px;background:var(--accent)}
.fkb-range::-moz-range-thumb{width:12px;height:12px;border-radius: 999px;border:2px solid var(--accent);background:var(--surface);box-shadow:var(--shadow-sm)}
.fkb-range-val{
  flex:0 0 auto;min-width:34px;text-align:right;
  color:var(--ink-2);font-size: 12px;font-variant-numeric:tabular-nums;
}

.fkb-check{
  appearance:none;-webkit-appearance:none;position:relative;flex:0 0 auto;
  width:15px;height:15px;margin:0;border:1px solid var(--line-strong);border-radius: 4px;
  background:var(--surface);cursor:pointer;transition:background-color 120ms ease,border-color 120ms ease;
}
.fkb-check:checked{background:var(--accent);border-color:var(--accent)}
.fkb-check:checked::after{
  content:'';position:absolute;left:4px;top:1px;width:4px;height:8px;
  border-right:1.5px solid var(--accent-ink);border-bottom:1.5px solid var(--accent-ink);
  transform:rotate(45deg);
}
.fkb-check:focus-visible{box-shadow:0 0 0 2px color-mix(in srgb,var(--accent) 30%,transparent)}

/* 分段控件 / 胶囊 */
.fkb-seg{
  display:inline-flex;align-items:center;gap:2px;padding:2px;border-radius: 10px;flex:0 0 auto;
  background:color-mix(in srgb,var(--ink) 5%,transparent);
}
.fkb-seg-item{
  display:inline-flex;align-items:center;justify-content:center;gap:5px;
  height:24px;padding:0 9px;border-radius: 8px;background:transparent;
  color:var(--ink-3);font-size: 12px;font-weight:500;line-height:1;white-space:nowrap;
  transition:background-color 120ms ease,color 120ms ease,box-shadow 120ms ease;
}
.fkb-seg-item:hover{color:var(--ink-2)}
.fkb-seg-item.is-active{background:var(--surface);color:var(--ink);box-shadow:var(--shadow-sm)}
.fkb-seg-item:focus-visible{box-shadow:0 0 0 2px color-mix(in srgb,var(--accent) 40%,transparent)}
/* 与 32px 输入框同排时用 md（item 28 → 总高 32） */
.fkb-seg.is-md .fkb-seg-item{height:28px;padding:0 11px;border-radius: 8px;font-size: 12px}

.fkb-chip{
  display:inline-flex;align-items:center;gap:5px;height:26px;padding:0 10px;
  border-radius: 999px;border:1px solid var(--line);background:var(--surface);
  color:var(--ink-2);font-size: 12px;font-weight:400;line-height:1;max-width:100%;
  transition:background-color 120ms ease,border-color 120ms ease,color 120ms ease;
}
.fkb-chip:hover{border-color:var(--line-strong);background:var(--hover);color:var(--ink)}
.fkb-chip:focus-visible{box-shadow:0 0 0 2px color-mix(in srgb,var(--accent) 40%,transparent)}
.fkb-chip.is-active{background:var(--accent-soft);border-color:color-mix(in srgb,var(--accent) 40%,transparent);color:var(--accent-text);font-weight:500}
.fkb-chip span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}

/* 徽标：宿主 Badge 几何（19px 高、px6、12px/17px、圆点 4px） */
.fkb-tag{
  display:inline-flex;align-items:center;gap:4px;height:19px;padding:0 6px;flex:0 0 auto;
  border-radius: 999px;border:1px solid transparent;white-space:nowrap;
  font-size: 12px;font-weight:500;line-height:17px;letter-spacing:.01em;
  background:var(--hover);color:var(--ink-2);
}
.fkb-tag-dot{width:4px;height:4px;border-radius: 999px;background:currentColor;flex:0 0 auto}
.fkb-tag-doc{background:color-mix(in srgb,var(--file-doc) 12%,transparent);color:var(--file-doc)}
.fkb-tag-drawing{background:color-mix(in srgb,var(--file-drawing) 12%,transparent);color:var(--file-drawing)}
.fkb-tag-ok{background:var(--success-soft);color:var(--success)}
.fkb-tag-warn{background:var(--amber-soft);color:var(--amber-strong)}
.fkb-tag-accent{background:var(--accent-soft);color:var(--accent-text)}
.fkb-tag-muted{background:var(--hover);color:var(--ink-3)}

/* 知识库卡片 */
.fkb-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(268px,1fr));gap:12px}
.fkb-card{
  position:relative;display:flex;flex-direction:column;gap:10px;
  padding:16px;border:1px solid var(--line);border-radius: 14px;background:var(--surface);
  cursor:pointer;text-align:left;
  transition:border-color 120ms ease,box-shadow 120ms ease,background-color 120ms ease;
}
.fkb-card:hover{border-color:var(--line-strong);box-shadow:var(--shadow-sm)}
.fkb-card:focus-visible{border-color:color-mix(in srgb,var(--accent) 55%,var(--line));box-shadow:0 0 0 2px color-mix(in srgb,var(--accent) 30%,transparent)}
.fkb-card-top{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:34px}
/* 图标块：宿主 IconTile 34 / r10 / 半尺寸图标 */
.fkb-card-icon,.fkb-dhead-icon{
  display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;flex:0 0 auto;
  border-radius: 10px;border:1px solid color-mix(in srgb,var(--accent) 20%,transparent);
  background:var(--accent-soft);color:var(--accent-text);
}
.fkb-card-name{display:flex;align-items:center;gap:6px;min-width:0;
  font-size: 14px;font-weight:600;line-height:1.4;color:var(--ink)}
.fkb-card-title{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fkb-card-intro{
  color:var(--ink-3);font-size: 14px;line-height:1.6;height:40px;
  display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;
}
.fkb-card-foot{
  display:flex;align-items:center;justify-content:space-between;gap:8px;
  margin-top:auto;padding-top:10px;border-top:1px solid var(--line);
  color:var(--ink-3);font-size: 12px;font-variant-numeric:tabular-nums;
}
.fkb-card-foot span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fkb-card-menu{
  position:absolute;top:44px;right:12px;z-index:20;min-width:150px;padding:4px;
  border:1px solid var(--line);border-radius: 14px;background:var(--surface);
  box-shadow:var(--shadow-md);animation:fbk-pop 120ms ease both;
}
@keyframes fbk-pop{from{opacity:0;transform:scale(.97) translateY(-2px)}to{opacity:1;transform:none}}
.fkb-pop{
  display:flex;align-items:center;gap:8px;width:100%;height:32px;padding:0 8px;
  border-radius: 8px;background:transparent;color:var(--ink-2);
  font-size: 14px;text-align:left;
  transition:background-color 120ms ease,color 120ms ease;
}
.fkb-pop:hover{background:var(--hover);color:var(--ink)}
.fkb-pop.is-danger{color:var(--danger)}
.fkb-pop.is-danger:hover{background:var(--danger-soft);color:var(--danger)}
.fkb-card-new{
  display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;
  min-height:152px;padding:16px;border:1px dashed var(--line-strong);border-radius: 14px;
  background:var(--surface-muted);color:var(--ink-3);font-size: 14px;
  transition:border-color 120ms ease,color 120ms ease,background-color 120ms ease;
}
.fkb-card-new:hover{border-color:color-mix(in srgb,var(--accent) 50%,var(--line-strong));background:var(--surface);color:var(--accent-text)}
.fkb-card-plus{
  display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;
  border-radius: 999px;border:1px solid var(--line-strong);background:var(--surface);color:currentColor;
}

/* 详情页头部 */
.fkb-dhead{display:flex;align-items:center;gap:12px;padding-bottom:14px}
.fkb-back{
  display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;flex:0 0 auto;
  border:1px solid transparent;border-radius: 10px;background:transparent;color:var(--ink-3);
  transition:background-color 120ms ease,color 120ms ease;
}
.fkb-back:hover{background:var(--hover);color:var(--ink)}
.fkb-back:focus-visible{box-shadow:0 0 0 2px color-mix(in srgb,var(--accent) 50%,transparent)}
.fkb-dhead-main{min-width:0;flex:1}
.fkb-dhead-title{display:flex;align-items:center;gap:8px;min-width:0}
.fkb-dhead-title h2{
  margin:0;font-size: 16px;font-weight:600;line-height:1.35;color:var(--ink);
  overflow:hidden;text-overflow:ellipsis;white-space:nowrap;
}
.fkb-dhead-sub{
  display:flex;align-items:center;gap:6px;margin-top:3px;min-width:0;
  color:var(--ink-3);font-size: 12px;line-height:1.5;
}
.fkb-dhead-sub span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fkb-dhead-actions{display:flex;align-items:center;gap:8px;flex:0 0 auto}

/* 训练进度：一条安静的细行 */
.fkb-trainrow{
  display:flex;align-items:center;gap:10px;margin:0 0 12px;padding:8px 12px;
  border:1px solid color-mix(in srgb,var(--accent) 22%,var(--line));border-radius: 10px;
  background:var(--accent-soft);color:var(--ink-2);font-size: 12px;
}
.fkb-trainrow .fkb-bar{flex:0 0 160px}
.fkb-trainfile{
  flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;
  color:var(--ink-3);font-size: 12px;
}
.fkb-train-pct{flex:0 0 auto;color:var(--accent-text);font-size: 12px;font-weight:600;font-variant-numeric:tabular-nums}

/* 页签 */
/* 宿主 underline 公式：容器一条底边，tab 用 pb 撑高、下划线压线 */
.fkb-tabs{display:flex;align-items:center;gap:16px;border-bottom:1px solid var(--line);margin:0 0 16px}
.fkb-tab{
  position:relative;display:inline-flex;align-items:center;gap:6px;
  padding:0 0 8px;background:transparent;color:var(--ink-3);
  font-size: 14px;font-weight:500;line-height:1.5;white-space:nowrap;
  transition:color 120ms ease;
}
.fkb-tab:hover{color:var(--ink-2)}
.fkb-tab.is-active{color:var(--ink)}
.fkb-tab::after{
  content:'';position:absolute;left:0;right:0;bottom:-1px;height:2px;
  border-radius: 999px;background:transparent;
}
.fkb-tab.is-active::after{background:var(--accent)}
.fkb-tab:focus-visible::after{background:color-mix(in srgb,var(--accent) 40%,transparent)}
.fkb-tab-count{
  display:inline-flex;align-items:center;justify-content:center;min-width:18px;height:18px;padding:0 6px;
  border-radius: 999px;background:color-mix(in srgb,var(--ink) 7%,transparent);color:var(--ink-3);
  font-family:var(--font-mono);font-size: 12px;font-weight:500;line-height:1;
  font-variant-numeric:tabular-nums;
}
.fkb-tab.is-active .fkb-tab-count{color:var(--ink-2)}

/* 表格 */
.fkb-toolbar{display:flex;align-items:center;gap:8px;margin-bottom:10px;flex-wrap:wrap}
.fkb-toolbar .fkb-input-wrap{flex:1 1 120px;min-width:110px}
.fkb-toolbar .fkb-select{flex:0 0 auto}
.fkb-toolbar .fkb-select>select{width:132px}
.fkb-toolbar .fkb-select:first-of-type>select{width:150px}
.fkb-table{border:1px solid var(--line);border-radius: 10px;overflow:hidden;background:var(--surface)}
.fkb-tr{
  --fkb-cols:26px minmax(0,1fr) 130px 88px 76px 56px 100px 56px;
  display:grid;grid-template-columns:var(--fkb-cols);align-items:center;gap:12px;
  padding:0 14px;min-height:44px;
}
.fkb-tr-head{min-height:32px;background:var(--surface-muted);border-bottom:1px solid var(--line);
  color:var(--ink-3);font-size: 12px;font-weight:500}
.fkb-tr-body{cursor:pointer;border-bottom:1px solid var(--line);transition:background-color 120ms ease}
.fkb-tr-body:last-child{border-bottom:0}
.fkb-tr-body:hover{background:var(--hover)}
.fkb-tr-body:focus-visible{background:var(--hover);box-shadow:inset 2px 0 0 var(--accent)}
.fkb-file-cell{display:flex;align-items:center;gap:10px;min-width:0}
.fkb-file-ico{
  display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;flex:0 0 auto;
  border:1px solid var(--line);border-radius: 10px;background:var(--surface-muted);color:var(--ink-3);
}
.fkb-file-ico.is-doc{color:var(--file-doc);background:color-mix(in srgb,var(--file-doc) 10%,transparent);border-color:color-mix(in srgb,var(--file-doc) 20%,transparent)}
.fkb-file-ico.is-drawing{color:var(--file-drawing);background:color-mix(in srgb,var(--file-drawing) 10%,transparent);border-color:color-mix(in srgb,var(--file-drawing) 20%,transparent)}
.fkb-file-name{display:flex;align-items:center;min-width:0}
.fkb-file-name strong{font-weight:500;font-size: 14px;color:var(--ink);
  overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fkb-file-ico.is-image{color:var(--ink-2);background:var(--surface-muted);border-color:var(--line)}
/* 图片用真实缩略图，尺寸与类型图标严格一致 */
.fkb-thumb{
  display:block;width:28px;height:28px;flex:0 0 auto;border-radius: 10px;
  border:1px solid var(--line);background:var(--surface-muted);object-fit:cover;
}
.fkb-cell-tags{display:flex;align-items:center;gap:4px;flex-wrap:wrap;min-width:0}
.fkb-cell-muted{color:var(--ink-3);font-size: 12px;font-variant-numeric:tabular-nums;white-space:nowrap}
/* 分组列：显示文件所属分组（资料根目录下的相对目录），根目录显示「未分组」 */
.fkb-cell-group{display:flex;align-items:center;gap:5px;min-width:0;font-size: 12px;color:var(--ink-3)}
.fkb-cell-group>svg{flex:0 0 auto;color:var(--ink-4)}
.fkb-cell-group>span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fkb-cell-group.is-root{color:var(--ink-4)}
.fkb-row-actions{position:relative;z-index:2;display:flex;align-items:center;justify-content:flex-end}
.fkb-build{display:flex;align-items:center;flex-wrap:wrap;gap:5px;margin:2px 0 0;font-family:var(--font-mono);font-size: 12px;color:var(--ink-4)}
.fkb-build-sep{color:var(--line-strong)}
.fkb-build-ok{color:var(--success)}
.fkb-build-warn{color:var(--danger)}
.fkb-chat-warn{display:flex;align-items:flex-start;gap:8px;margin:0 0 12px;padding:9px 12px;border:1px solid var(--line);border-radius: 10px;background:var(--hover);color:var(--ink-2);font-size: 12px;line-height:1.6}
.fkb-chat-warn svg{flex:0 0 auto;margin-top:1px;color:var(--danger)}
.fkb-check-cell{display:flex;align-items:center;justify-content:center;min-width:0}

/* 批量选择条：和搜索、筛选挤在同一行，用一条分隔线收口 */
.fkb-selbar{
  display:flex;align-items:center;gap:6px;flex:0 0 auto;margin-left:4px;
}
.fkb-selbar-count{color:var(--ink-2);font-size: 14px;font-weight:500;font-variant-numeric:tabular-nums;white-space:nowrap}
.fkb-selbar-gap{flex:1;min-width:0}
.fkb-link{
  height:32px;padding:0 8px;border-radius: 10px;color:var(--ink-3);font-size: 14px;
  transition:background-color 120ms ease,color 120ms ease;
}
.fkb-link:hover{background:var(--hover);color:var(--ink)}
.fkb-preview-full{
  padding:14px 16px;border:1px solid var(--line);border-radius: 10px;background:var(--surface-muted);
}
.fkb-preview-wrap{
  margin:12px 0;padding:12px;border:1px solid var(--line);border-radius: 14px;
  background:var(--surface-muted);display:flex;align-items:center;justify-content:center;
}
.fkb-preview-img{
  display:block;max-width:100%;max-height:44vh;border-radius: 10px;object-fit:contain;
  box-shadow:var(--shadow-sm);background:var(--surface);
}
.fkb-modal-note{margin:0;color:var(--ink-2);font-size: 14px;line-height:1.7}
.fkb-remove-list{
  margin:10px 0 0;padding:8px 10px;list-style:none;max-height:150px;overflow-y:auto;
  border:1px solid var(--line);border-radius: 10px;background:var(--surface-muted);
  color:var(--ink-3);font-size: 12px;line-height:1.7;
}
.fkb-remove-list li{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}

/* 分页 */
/* 吸底：滚动文件表时分页始终贴住可视区底部 */
.fkb-pager{
  position:sticky;bottom:14px;z-index:5;
  display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;
  width:calc(100% - 16px);margin:12px 8px 14px;padding:6px 12px;
  border:1px solid var(--line);border-radius: 14px;background:var(--surface);
  box-shadow:var(--shadow-md);
  color:var(--ink-3);font-size: 12px;
}
.fkb-pager-info{font-variant-numeric:tabular-nums}
.fkb-pager-ctrl{display:flex;align-items:center;gap:2px}
.fkb-pager-btn{
  display:inline-flex;align-items:center;justify-content:center;min-width:24px;height:24px;padding:0 6px;
  border:1px solid transparent;border-radius: 8px;background:transparent;color:var(--ink-3);
  font-size: 12px;font-variant-numeric:tabular-nums;
  transition:background-color 120ms ease,color 120ms ease,box-shadow 120ms ease;
}
.fkb-pager-btn:hover:not(:disabled){background:var(--hover);color:var(--ink)}
.fkb-pager-btn:disabled{opacity:.4;cursor:not-allowed}
.fkb-pager-btn.is-current{background:var(--accent-soft);color:var(--accent-text);font-weight:600}
.fkb-pager-btn:focus-visible{box-shadow:0 0 0 2px color-mix(in srgb,var(--accent) 40%,transparent)}
.fkb-pager-gap{color:var(--ink-4);padding:0 2px;font-size: 12px}
.fkb-pager-btns{display:flex;align-items:center;gap:2px;margin-left:8px}

/* 提示 / 空态 */
.fkb-notice{
  display:flex;align-items:flex-start;gap:8px;padding:10px 12px;margin-bottom:12px;
  border:1px solid var(--line);border-radius: 10px;background:var(--surface-muted);
  color:var(--ink-2);font-size: 14px;line-height:1.6;
  min-width:0;overflow-wrap:anywhere;word-break:break-word;
}
.fkb-notice>span{flex:1 1 auto;min-width:0}
.fkb-notice>svg{flex:0 0 auto;margin-top:2px;color:var(--ink-3)}
.fkb-notice-danger{border-color:color-mix(in srgb,var(--danger) 28%,transparent);background:var(--danger-soft);color:var(--danger)}
.fkb-notice-danger>svg{color:var(--danger)}
.fkb-notice-accent{border-color:color-mix(in srgb,var(--accent) 24%,transparent);background:var(--accent-soft);color:var(--ink-2)}
.fkb-notice-accent>svg{color:var(--accent-text)}
.fkb-error{
  display:flex;align-items:center;gap:8px;padding:10px 12px;margin-bottom:12px;
  border:1px solid color-mix(in srgb,var(--danger) 28%,transparent);border-radius: 10px;
  background:var(--danger-soft);color:var(--danger);font-size: 14px;
  min-width:0;overflow-wrap:anywhere;word-break:break-word;
}
.fkb-error>span{flex:1 1 auto;min-width:0}
.fkb-error>svg{flex:0 0 auto}

/* 空态：宿主 EmptyState 几何（图标块 40/r12、标题 13、描述 12/320、py56） */
.fkb-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;padding:56px 24px;text-align:center}
.fkb-empty-icon{
  display:inline-flex;align-items:center;justify-content:center;width:40px;height:40px;
  margin-bottom:12px;border:1px solid var(--line);border-radius: 14px;
  background:var(--surface);color:var(--ink-3);box-shadow:var(--shadow-sm);
}
.fkb-empty-title{margin:0;font-size: 14px;font-weight:500;line-height:1.5;color:var(--ink)}
.fkb-empty-desc{margin:4px 0 0;max-width:320px;color:var(--ink-3);font-size: 12px;line-height:1.7}
.fkb-empty .fkb-btn{margin-top:16px}

.fkb-bar{
  display:block;height:4px;border-radius: 999px;overflow:hidden;
  background:color-mix(in srgb,var(--ink) 8%,transparent);
}
.fkb-bar-fill{display:block;height:100%;border-radius: 999px;background:var(--accent);transition:width 300ms ease}
.fkb-bar-ok,.fkb-bar-success{background:var(--success)}
.fkb-bar-info{background:var(--accent)}

.fkb-hl{border-radius: 3px;padding:0 1px;background:color-mix(in srgb,var(--amber) 30%,transparent);color:inherit}
.fkb-shimmer{
  background:linear-gradient(90deg,var(--surface-muted) 25%,var(--hover) 37%,var(--surface-muted) 63%);
  background-size:400% 100%;animation:fbk-sh 1.4s ease infinite;
}
@keyframes fbk-sh{0%{background-position:100% 50%}100%{background-position:0 50%}}
.fkb-skel{height:32px;border-radius: 10px}
.fkb-skel-list{display:flex;flex-direction:column;gap:8px}
.fkb-loading{display:flex;align-items:center;justify-content:center;gap:8px;
  padding:64px 0;color:var(--ink-3);font-size: 14px}
.fkb-spin{animation:fbk-rot 900ms linear infinite}
@keyframes fbk-rot{to{transform:rotate(360deg)}}

/* 抽屉 / 弹窗 */
.fkb-overlay{
  position:fixed;inset:0;z-index:60;display:flex;justify-content:flex-end;
  background:color-mix(in srgb,var(--ink) 24%,transparent);
}
.fkb-overlay-center{align-items:center;justify-content:center;padding:24px}
.fkb-drawer{
  display:flex;flex-direction:column;width:min(560px,94vw);height:100%;
  background:var(--surface);border-left:1px solid var(--line);box-shadow:var(--shadow-lg);
  animation:fbk-slide 140ms ease both;
}
@keyframes fbk-slide{from{transform:translateX(10px);opacity:0}to{transform:none;opacity:1}}
.fkb-drawer-head{
  display:flex;align-items:flex-start;justify-content:space-between;gap:12px;
  padding:16px 20px 14px;border-bottom:1px solid var(--line);flex:0 0 auto;
}
.fkb-drawer-titles{min-width:0}
.fkb-drawer-title{display:flex;align-items:center;gap:8px;min-width:0;
  font-size: 14px;font-weight:600;line-height:1.4;color:var(--ink)}
.fkb-drawer-title>span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fkb-drawer-sub{
  margin-top:3px;color:var(--ink-3);font-size: 12px;line-height:1.5;
  overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%;
}
.fkb-drawer-sub.is-path{direction:rtl;text-align:left;unicode-bidi:plaintext}
.fkb-drawer-body{flex:1;min-height:0;overflow-y:auto;padding:16px 20px 20px}
.fkb-drawer-foot{
  display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;
  padding:12px 20px;border-top:1px solid var(--line);background:var(--surface);flex:0 0 auto;
}
.fkb-drawer-foot>.fkb-btn,.fkb-drawer-foot>.fkb-row{flex:0 0 auto}

.fkb-modal{
  width:min(480px,92vw);max-height:calc(100vh - 48px);display:flex;flex-direction:column;
  border:1px solid var(--line);border-radius: 14px;background:var(--surface);
  box-shadow:var(--shadow-md);overflow:hidden;
}
.fkb-modal-head{display:flex;align-items:center;justify-content:space-between;gap:10px;
  padding:16px 20px 12px;font-size: 14px;font-weight:600;line-height:1.4;color:var(--ink)}
.fkb-modal-body{padding:0 20px 4px;overflow-y:auto}
.fkb-modal-foot{display:flex;align-items:center;justify-content:flex-end;gap:8px;
  padding:16px 20px;border-top:1px solid var(--line);margin-top:16px}

/* 表单 */
.fkb-field{display:flex;flex-direction:column;gap:6px;margin-bottom:16px}
.fkb-field:last-child{margin-bottom:0}
.fkb-field-label{color:var(--ink-2);font-size: 12px;font-weight:500;line-height:1.5}
.fkb-field-control{display:flex;align-items:center;gap:8px;min-width:0}
/* 字段里的下拉占满剩余宽度（例如「关联工作区」+ 浏览按钮） */
.fkb-field-control>.fkb-select{flex:1;min-width:0}
.fkb-field-control>.fkb-select>select{width:100%}
.fkb-field-hint{color:var(--ink-4);font-size: 12px;line-height:1.7}
.fkb-form-grid{display:grid;grid-template-columns:1fr 1fr;gap:0 16px}

.fkb-panel{
  border:1px solid var(--line);border-radius: 14px;background:var(--surface);
  padding:16px 18px 18px;margin-bottom:12px;
}
.fkb-panel-head{display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin-bottom:14px}
.fkb-panel-title{font-size: 14px;font-weight:600;line-height:1.4;color:var(--ink)}
.fkb-panel-desc{color:var(--ink-3);font-size: 12px;line-height:1.5}
/* 危险操作收成设置页底部的一行：细线分隔 + 小号按钮，不做红底红框 */
.fkb-danger{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;
  margin-top:10px;padding:14px 2px 0;border-top:1px solid var(--line)}
.fkb-danger-text{display:flex;flex-direction:column;gap:2px;min-width:0}
.fkb-danger-title{font-size: 14px;font-weight:500;line-height:1.5;color:var(--ink-2)}
.fkb-danger-desc{font-size: 12px;line-height:1.6;color:var(--ink-4)}
.fkb-panel-foot{display:flex;align-items:center;gap:8px;margin-top:16px}

/* 搜索测试 */
.fkb-result-head{display:flex;align-items:center;justify-content:space-between;gap:8px;
  padding:4px 0 10px;color:var(--ink-3);font-size: 12px;font-variant-numeric:tabular-nums}
.fkb-hit{
  display:block;width:100%;text-align:left;padding:12px;margin-bottom:8px;
  border:1px solid var(--line);border-radius: 10px;background:var(--surface);
  transition:border-color 120ms ease,background-color 120ms ease,box-shadow 120ms ease;
}
.fkb-hit:hover{border-color:var(--line-strong);box-shadow:var(--shadow-sm)}
.fkb-hit:focus-visible{border-color:color-mix(in srgb,var(--accent) 55%,var(--line));box-shadow:0 0 0 2px color-mix(in srgb,var(--accent) 28%,transparent)}
.fkb-hit-top{display:flex;align-items:center;gap:6px;margin-bottom:8px;flex-wrap:wrap}
.fkb-score{
  display:inline-flex;align-items:center;height:19px;padding:0 6px;border-radius: 999px;flex:0 0 auto;
  background:var(--accent-soft);color:var(--accent-text);
  font-size: 12px;font-weight:600;font-variant-numeric:tabular-nums;
}
.fkb-score.is-low{background:var(--hover);color:var(--ink-3)}
.fkb-hit-file{color:var(--ink-3);font-size: 12px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fkb-hit-text{
  margin:0;font-size: 14px;line-height:1.7;color:var(--ink-2);
  white-space:pre-wrap;word-break:break-word;
  display:-webkit-box;-webkit-line-clamp:5;-webkit-box-orient:vertical;overflow:hidden;
}
.fkb-hit-foot{display:flex;align-items:center;gap:6px;margin-top:8px;min-width:0;
  color:var(--ink-4);font-size: 12px}
.fkb-hit-foot span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fkb-hint-chips{display:flex;flex-wrap:wrap;gap:6px}

/* 分块 */
.fkb-chunk{
  border:1px solid var(--line);border-radius: 10px;background:var(--surface);
  padding:12px 14px;margin-bottom:8px;
  transition:border-color 120ms ease,box-shadow 120ms ease;
}
.fkb-chunk.is-focus,.fkb-chunk.is-focused{
  border-color:color-mix(in srgb,var(--accent) 50%,var(--line));
  box-shadow:0 0 0 2px color-mix(in srgb,var(--accent) 15%,transparent);
}
.fkb-chunk-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}
.fkb-chunk-index{display:inline-flex;align-items:center;gap:6px;color:var(--ink-3);
  font-size: 12px;font-weight:600;letter-spacing:.01em;font-variant-numeric:tabular-nums}
.fkb-chunk-count{color:var(--ink-4);font-size: 12px;font-variant-numeric:tabular-nums;flex:0 0 auto}
.fkb-chunk-body{margin:0}

/* 分段 Markdown */
.fkb-md{font-size: 14px;line-height:1.8;color:var(--ink-2);word-break:break-word}
.fkb-md>*:first-child{margin-top:0}
.fkb-md>*:last-child{margin-bottom:0}
.fkb-md-p{margin:0 0 8px}
.fkb-md-h{margin:14px 0 6px;font-weight:600;line-height:1.5;color:var(--ink)}
.fkb-md-h3{font-size: 14px}
.fkb-md-h4{font-size: 14px}
.fkb-md-h5{font-size: 14px}
.fkb-md-h6{font-size: 14px;color:var(--ink-2)}
.fkb-md-ul,.fkb-md-ol{margin:6px 0 8px;padding-left:20px}
.fkb-md-ul{list-style:disc}
.fkb-md-ol{list-style:decimal}
.fkb-md-ul li,.fkb-md-ol li{margin:3px 0}
.fkb-md-ul li::marker,.fkb-md-ol li::marker{color:var(--ink-4)}
.fkb-md code{
  padding:1px 5px;border-radius: 8px;border:1px solid var(--line);background:var(--surface-muted);
  font-family:var(--font-mono);font-size: 12px;color:var(--ink);
}
.fkb-md-pre{
  margin:8px 0;padding:10px 12px;border:1px solid var(--line);border-radius: 10px;
  background:var(--surface-muted);overflow:auto;
}
.fkb-md-pre code{padding:0;border:0;background:none;font-size: 12px;line-height:1.65;white-space:pre}
.fkb-md-quote{margin:8px 0;padding:2px 0 2px 10px;border-left:2px solid var(--line-strong);color:var(--ink-3)}
.fkb-md-hr{margin:12px 0;border:0;border-top:1px solid var(--line)}
.fkb-md a{color:var(--accent-text);text-decoration:underline;text-underline-offset:2px}
.fkb-md-table-wrap{margin:8px 0;overflow-x:auto}
.fkb-md-table{border-collapse:collapse;width:100%;font-size: 12px}
.fkb-md-table th,.fkb-md-table td{padding:5px 9px;border:1px solid var(--line);text-align:left;vertical-align:top}
.fkb-md-table th{background:var(--surface-muted);color:var(--ink-2);font-weight:600;white-space:nowrap}

/* 重命名：输入主名，后缀固定 */
.fkb-rename-row{display:flex;align-items:center;gap:6px;flex:1;min-width:0}
.fkb-rename-row .fkb-input{flex:1;min-width:0}
.fkb-rename-ext{font-family:var(--font-mono);font-size: 12px;color:var(--ink-3);white-space:nowrap;padding:0 2px}
.fkb-meta-grid{
  display:grid;grid-template-columns:repeat(auto-fill,minmax(148px,1fr));gap:12px 16px;
  padding:14px;margin-bottom:14px;border:1px solid var(--line);border-radius: 10px;
  background:var(--surface-muted);
}
.fkb-meta-item{min-width:0}
.fkb-meta-key{color:var(--ink-4);font-size: 12px;line-height:1.6}
.fkb-meta-val{color:var(--ink-2);font-size: 12px;line-height:1.6;
  overflow:hidden;text-overflow:ellipsis;white-space:nowrap}

/* 数据导入 */
.fkb-rootrow{
  display:flex;align-items:center;gap:6px;min-width:0;margin-bottom:6px;
  padding:4px 4px 4px 10px;border:1px solid var(--line);border-radius: 10px;background:var(--surface-muted);
}
.fkb-rootrow>svg{flex:0 0 auto;color:var(--ink-3)}
.fkb-rootrow span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;
  font-size: 12px;color:var(--ink-2)}
.fkb-browser{border:1px solid var(--line);border-radius: 10px;overflow:hidden;background:var(--surface)}
.fkb-browser-head{display:flex;align-items:center;gap:4px;padding:4px 6px;min-width:0;
  background:var(--surface-muted);border-bottom:1px solid var(--line)}
.fkb-browser-jump{display:flex;align-items:center;gap:6px;padding:6px 8px;border-bottom:1px solid var(--line)}
.fkb-browser-jump .fkb-input{flex:1;min-width:0}
.fkb-browser-path{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;
  font-size: 12px;color:var(--ink-3);direction:rtl;text-align:left;unicode-bidi:plaintext}
.fkb-browser-list{max-height:260px;overflow-y:auto}
.fkb-browser-row{
  display:flex;align-items:center;gap:8px;width:100%;padding:6px 10px;
  border-bottom:1px solid var(--line);background:transparent;color:var(--ink-2);
  font-size: 14px;text-align:left;transition:background-color 120ms ease;
}
.fkb-browser-row:last-child{border-bottom:0}
.fkb-browser-row:hover{background:var(--hover)}
.fkb-browser-row>svg{flex:0 0 auto;color:var(--ink-3)}
.fkb-browser-name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fkb-browser-meta{color:var(--ink-4);font-size: 12px;font-variant-numeric:tabular-nums;flex:0 0 auto}
.fkb-browser-empty{padding:16px;color:var(--ink-3);font-size: 14px}

/* 问答 */
/* 高度由 detail.jsx 实测「头部+页签以下的剩余空间」写入 --fkb-chat-h，
   兜底用 dvh 估算；两者都不会超过一屏 */
.fkb-chat-host{display:flex;flex-direction:column;min-height:0}
.fkb-chat{display:flex;flex-direction:column;min-height:0;
  height:var(--fkb-chat-h,clamp(460px,calc(100dvh - 320px),900px));
  border:1px solid var(--line);border-radius: 14px;background:var(--surface);overflow:hidden}
.fkb-chat-body{flex:1;min-height:0;overflow-y:auto;padding:24px 20px}
.fkb-chat-inner{max-width:720px;margin:0 auto;display:flex;flex-direction:column;gap:18px}
.fkb-chat-inner.is-empty{display:flex;flex-direction:column;justify-content:center;min-height:100%}
.fkb-chat-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:24px 12px;text-align:center}
.fkb-chat-brand{display:inline-flex;align-items:center;gap:6px;height:26px;padding:0 10px;border-radius: 999px;background:var(--hover);color:var(--ink-3);font-size: 12px;font-weight:500}
.fkb-chat-brand svg{color:var(--accent-text)}
.fkb-chat-empty h3{margin:2px 0 0;font-size: 14px;font-weight:600;line-height:1.5;color:var(--ink)}
.fkb-chat-empty p{margin:0;max-width:340px;color:var(--ink-3);font-size: 14px;line-height:1.7}
.fkb-msg{display:flex;gap:10px;align-items:flex-start}
.fkb-msg-user{justify-content:flex-end}
.fkb-bubble{
  max-width:78%;padding:8px 12px;border-radius: 14px 12px 4px 12px;
  background:var(--accent-soft);color:var(--ink);font-size: 14px;line-height:1.65;
  white-space:pre-wrap;word-break:break-word;
}
.fkb-avatar{
  display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;flex:0 0 auto;
  border:1px solid var(--line);border-radius: 10px;background:var(--surface-muted);color:var(--ink-3);
}
.fkb-msg-body{min-width:0;flex:1}
.fkb-answer{font-size: 14px;line-height:1.8;color:var(--ink);word-break:break-word}
.fkb-answer .fkb-md{font-size: 14px;line-height:1.8;color:var(--ink)}
.fkb-answer .fkb-md-h{margin:12px 0 6px}
.fkb-answer .fkb-md-p:last-child{margin-bottom:0}
.fkb-cites{margin-top:10px}
.fkb-cites-toggle{
  display:inline-flex;align-items:center;gap:4px;height:24px;padding:0 8px;
  border:1px solid var(--line);border-radius: 999px;background:var(--surface-muted);
  color:var(--ink-3);font-size: 12px;line-height:1;
  transition:color 120ms ease,border-color 120ms ease,background-color 120ms ease;
}
.fkb-cites-toggle:hover{color:var(--ink);border-color:var(--line-strong);background:var(--hover)}
.fkb-cite-card{
  display:flex;gap:10px;width:100%;text-align:left;padding:10px;margin-top:6px;
  border:1px solid var(--line);border-radius: 10px;background:var(--surface);
  transition:border-color 120ms ease,background-color 120ms ease;
}
.fkb-cite-card:hover{border-color:var(--line-strong);background:var(--surface-muted)}
.fkb-cite-n{
  display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;flex:0 0 auto;
  border-radius: 8px;background:var(--accent-soft);color:var(--accent-text);
  font-size: 12px;font-weight:600;line-height:1;
}
.fkb-cite-main{min-width:0;flex:1}
.fkb-cite-title{color:var(--ink-3);font-size: 12px;line-height:1.6;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fkb-cite-text{margin:2px 0 0;font-size: 12px;line-height:1.65;color:var(--ink-2);
  display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.fkb-cite-mark{color:var(--accent-text);font-size: 12px;font-weight:600}
.fkb-composer{border-top:1px solid var(--line);background:var(--surface);padding:12px 20px 14px;flex:0 0 auto}
.fkb-composer-card{
  max-width:720px;margin:0 auto;display:flex;align-items:flex-end;gap:8px;
  padding:8px 8px 8px 12px;border:1px solid var(--line);border-radius: 14px;
  background:var(--surface);box-shadow:var(--shadow-sm);
  transition:border-color 120ms ease,box-shadow 120ms ease;
}
.fkb-composer-card:hover{border-color:var(--line-strong)}
.fkb-composer-card:focus-within{
  border-color:color-mix(in srgb,var(--accent) 40%,transparent);box-shadow:var(--shadow-md);
}
.fkb-composer textarea{
  flex:1;min-height:36px;max-height:160px;padding:6px 0;resize:none;outline:none;border:0;
  background:transparent;color:var(--ink);font-size: 14px;line-height:1.7;overflow-y:auto;
}
.fkb-composer textarea::placeholder{color:var(--ink-4)}
.fkb-send{
  width:28px;height:28px;flex:0 0 auto;border-radius: 999px;
  display:inline-flex;align-items:center;justify-content:center;
  background:var(--accent);color:var(--accent-ink);box-shadow:var(--shadow-sm);
  transition:background-color 120ms ease,transform 120ms ease,opacity 120ms ease;
}
.fkb-send:hover:not(:disabled){background:var(--accent-strong)}
.fkb-send:active:not(:disabled){transform:scale(.95)}
.fkb-send:disabled{background:var(--hover);color:var(--ink-3);box-shadow:none;cursor:default}
.fkb-composer-hint{margin:8px auto 0;max-width:720px;color:var(--ink-4);font-size: 12px;line-height:1.6;text-align:right}
.fkb-typing{display:inline-flex;gap:4px;align-items:center;padding:6px 0}
.fkb-typing i{width:5px;height:5px;border-radius: 999px;background:var(--ink-4);animation:fbk-tp 1s ease-in-out infinite}
.fkb-typing i:nth-child(2){animation-delay:.15s}
.fkb-typing i:nth-child(3){animation-delay:.3s}
@keyframes fbk-tp{0%,100%{opacity:.3;transform:translateY(0)}50%{opacity:1;transform:translateY(-2px)}}

/* 提示条 */
.fkb-toast{
  position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:80;
  display:flex;align-items:center;gap:8px;max-width:min(520px,84vw);
  padding:8px 12px;border:1px solid var(--line);border-radius: 10px;
  background:var(--surface);color:var(--ink);font-size: 12px;
  box-shadow:var(--shadow-lg);animation:fbk-toast 140ms ease both;
}
.fkb-toast>svg{flex:0 0 auto;color:var(--success)}
.fkb-toast.is-error>svg{color:var(--danger)}
.fkb-toast span{min-width:0;overflow:hidden;text-overflow:ellipsis}

/* 窄容器 */
/* 主画布可能被侧栏、分栏或独立窗口压窄，而窗口本身仍很宽；
   阈值按页面所在容器的宽度判断，不能只看视口。 */
@container (max-width:1080px){
  .fkb-toolbar .fkb-select>select{width:112px}
  .fkb-toolbar .fkb-select:first-of-type>select{width:124px}
}

@container (max-width:900px){
  .fkb-page{padding:22px 20px 32px}
  .fkb-chrome{flex-wrap:wrap;align-items:flex-start}
  .fkb-chrome-tools{margin-left:0;width:100%}
  .fkb-two,.fkb-form-grid{grid-template-columns:1fr}
  .fkb-dhead{flex-wrap:nowrap}
  .fkb-dhead-actions .fkb-btn{padding:0;width:32px}
  .fkb-dhead-actions .fkb-btn>span{display:none}
  .fkb-tr{--fkb-cols:26px minmax(0,1fr) 118px 84px 56px}
  .fkb-tr>span:nth-child(5),.fkb-tr>span:nth-child(6),.fkb-tr>span:nth-child(7){display:none}
}

@container (max-width:720px){
  .fkb-page{padding:18px 14px 28px}
  .fkb-page.is-detail{padding-top:14px}
  .fkb-grid{grid-template-columns:1fr}
  .fkb-chrome-note{display:none}
  .fkb-list-search{width:100%}
  .fkb-toolbar .fkb-input-wrap{flex:1 1 100%}
  .fkb-toolbar .fkb-select{flex:1 1 0;min-width:0}
  .fkb-toolbar .fkb-select>select,
  .fkb-toolbar .fkb-select:first-of-type>select{width:100%}
  .fkb-selbar{flex:1 1 100%;margin-left:0;justify-content:flex-end}
  .fkb-tr{--fkb-cols:26px minmax(0,1fr) 52px 56px;gap:8px;padding:0 10px}
  .fkb-cell-group,.fkb-tr>span:nth-child(3),.fkb-tr>span:nth-child(5),.fkb-tr>span:nth-child(6),.fkb-tr>span:nth-child(7){display:none}
  .fkb-pager{width:100%;margin:10px 0 12px;padding:8px 10px;gap:6px 10px}
  .fkb-pager-info{width:100%}
  .fkb-pager-ctrl{width:100%;justify-content:space-between;flex-wrap:wrap;row-gap:6px}
  .fkb-pager-btns{margin-left:0;flex-wrap:wrap}
  .fkb-composer-hint{text-align:left}
}

@container (max-width:420px){
  .fkb-page{padding-left:12px;padding-right:12px}
  .fkb-dhead{flex-wrap:wrap;gap:8px}
  .fkb-dhead-icon{display:none}
  .fkb-dhead-actions{width:100%;justify-content:flex-end;margin-top:2px}
  .fkb-tabs{gap:12px}
  .fkb-pager-btn{min-width:22px;padding:0 4px}
}

/* 抽屉始终铺满视口，按视口而不是容器收窄。 */
@media (max-width:720px){
  .fkb-drawer{width:100vw}
}

/* 训练面板 */
.fkb-trainpanel{display:flex;flex-direction:column;gap:12px}
.fkb-train-now{display:flex;align-items:center;gap:10px;margin:10px 0 6px}
.fkb-train-pct{min-width:52px;font-size: 14px;font-weight:600;color:var(--ink)}
.fkb-train-meta{margin-top:4px;font-size: 12px;line-height:1.7;color:var(--ink-3);word-break:break-all}
.fkb-train-actions{display:flex;gap:8px;margin-top:12px}
.fkb-train-log{max-height:260px;overflow-y:auto;padding:8px 10px;border:1px solid var(--line);border-radius: 10px;background:var(--surface-muted)}
.fkb-train-line{display:flex;gap:10px;font-size: 12px;line-height:1.8;color:var(--ink-2)}
.fkb-train-line>span:last-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fkb-train-time{flex:0 0 auto;font-family:var(--font-mono);color:var(--ink-4)}
.fkb-kv{display:grid;grid-template-columns:96px minmax(0,1fr);gap:6px 12px;margin-top:10px;font-size: 14px}
.fkb-kv>span{color:var(--ink-3)}
.fkb-kv>strong{font-weight:500;color:var(--ink)}
.fkb-tab-dot{display:inline-block;width:5px;height:5px;margin-left:5px;border-radius: 999px;background:var(--accent);vertical-align:middle}

/* 文件预览抽屉 */
.fkb-pv{display:flex;flex-direction:column;gap:12px}
.fkb-pv-head{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
.fkb-pv-name{display:inline-flex;align-items:center;gap:7px;min-width:0;font-size: 14px;color:var(--ink)}
.fkb-pv-name svg{color:var(--ink-3)}
.fkb-pv-name strong{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600}
.fkb-pv-badges{display:inline-flex;align-items:center;gap:8px;font-size: 12px;color:var(--ink-4)}
.fkb-pv-img{display:block;width:100%;max-height:52vh;object-fit:contain;border:1px solid var(--line);border-radius: 14px;background:var(--surface-muted)}
.fkb-pv-card{padding:12px 14px;border:1px solid var(--line);border-radius: 14px;background:var(--surface)}
.fkb-pv-card-title{margin-bottom:8px;font-size: 12px;font-weight:600;color:var(--ink-2)}
.fkb-pv-kv{display:grid;grid-template-columns:88px minmax(0,1fr);gap:6px 12px;font-size: 14px}
.fkb-pv-kv>span{color:var(--ink-3)}
.fkb-pv-kv>strong{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:500;color:var(--ink)}
.fkb-pv-table{width:100%;border-collapse:collapse;font-size: 12px}
.fkb-pv-table th,.fkb-pv-table td{padding:5px 8px;border-bottom:1px solid var(--line);text-align:left;vertical-align:top}
.fkb-pv-table th{background:var(--surface-muted);color:var(--ink-3);font-weight:500}
.fkb-pv-table tr:last-child td{border-bottom:0}
.fkb-pv-num{text-align:right;font-family:var(--font-mono);color:var(--ink)}
.fkb-pv-layers{margin-top:9px;font-size: 12px;line-height:1.7;color:var(--ink-3);word-break:break-all}
.fkb-pv-verdict{display:flex;align-items:flex-start;gap:8px;padding:10px 12px;border:1px solid var(--line);border-radius: 10px;background:var(--surface-muted);font-size: 14px;line-height:1.7;color:var(--ink-2)}
.fkb-pv-verdict svg{flex:0 0 auto;margin-top:2px;color:var(--accent-text)}
.fkb-pv-body{padding:14px 16px;border:1px solid var(--line);border-radius: 14px;background:var(--surface)}
.fkb-pv-previewbar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:10px 12px;border:1px solid var(--line);border-radius: 14px;background:var(--surface-muted)}
.fkb-pv-previewbar .fkb-muted{font-size: 12px;line-height:1.6;color:var(--ink-3);flex:1 1 220px;min-width:0}
.fkb-pv-figure{display:flex;flex-direction:column;gap:6px}
.fkb-pv-figure-error{display:flex;align-items:center;gap:8px;padding:20px 14px;border:1px dashed var(--line-strong);border-radius: 14px;background:var(--surface-muted);color:var(--ink-3);font-size: 12px;line-height:1.6}
.fkb-pv-figure-error svg{flex:0 0 auto;color:var(--ink-4)}
.fkb-pv-figure-note{display:flex;align-items:center;justify-content:space-between;gap:10px;font-size: 12px;color:var(--ink-4)}
.fkb-pv-figure-note em{font-style:normal;color:var(--amber)}
.fkb-pv-recog{display:flex;flex-direction:column;gap:8px}
.fkb-pv-recog-main{display:grid;grid-template-columns:78px minmax(0,1fr);gap:10px;font-size: 14px;line-height:1.55}
.fkb-pv-recog-main span{color:var(--ink-3)}
.fkb-pv-recog-main strong{font-weight:500;color:var(--ink);word-break:break-word}
.fkb-pv-tags{display:grid;grid-template-columns:78px minmax(0,1fr);gap:10px;align-items:start;font-size: 12px}
.fkb-pv-tags>span{padding-top:3px;color:var(--ink-3)}
.fkb-pv-tags>div{display:flex;flex-wrap:wrap;gap:4px;min-width:0}
.fkb-pv-chunks{display:flex;flex-direction:column;gap:5px}
.fkb-pv-chunk{border:1px solid var(--line);border-radius: 10px;background:var(--surface-muted);overflow:hidden}
.fkb-pv-chunk>summary{display:flex;align-items:center;gap:8px;min-height:30px;padding:5px 9px;cursor:pointer;list-style:none;font-size: 12px;color:var(--ink-2)}
.fkb-pv-chunk>summary::-webkit-details-marker{display:none}
.fkb-pv-chunk>summary:hover{background:var(--hover)}
.fkb-pv-chunk-title{min-width:0;flex:1 1 auto;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--ink)}
.fkb-pv-chunk>summary em{flex:0 0 auto;font-style:normal;font-family:var(--font-mono);color:var(--ink-4)}
.fkb-pv-chunk-body{padding:9px 11px;border-top:1px solid var(--line);background:var(--surface);font-size: 12px;line-height:1.7;color:var(--ink-2);white-space:pre-wrap;word-break:break-word;max-height:320px;overflow:auto}

/* 知识图谱 */
.fkb-graph{display:flex;flex-direction:column;gap:9px;min-height:0}
.fkb-graph-toolbar{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.fkb-graph-search{width:280px;max-width:100%}
.fkb-graph-count{font-size: 12px;color:var(--ink-4);font-variant-numeric:tabular-nums}
.fkb-graph-actions{margin-left:auto;display:flex;align-items:center;gap:2px}
.fkb-graph-zoom{display:inline-flex;align-items:center;gap:2px}
.fkb-graph-tools{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.fkb-graph-mode{display:inline-flex;align-items:center;gap:2px;height:24px;padding:2px;border:1px solid var(--line);border-radius: 999px;background:var(--surface-muted)}
.fkb-graph-mode button{display:inline-flex;align-items:center;justify-content:center;height:18px;padding:0 8px;border-radius: 999px;color:var(--ink-3);font-size: 12px;line-height:1;white-space:nowrap;transition:background-color 120ms ease,color 120ms ease,box-shadow 120ms ease}
.fkb-graph-mode button:hover{color:var(--ink-2)}
.fkb-graph-mode button.is-on{background:var(--surface);color:var(--ink);font-weight:500;box-shadow:var(--shadow-sm)}
.fkb-graph-mode button:focus-visible{box-shadow:0 0 0 2px color-mix(in srgb,var(--accent) 45%,transparent)}
.fkb-graph-sep{width:1px;height:14px;background:var(--line);flex:0 0 auto}
.fkb-graph-types{display:flex;flex-wrap:wrap;gap:6px}
.fkb-graph-type{display:inline-flex;align-items:center;gap:5px;height:24px;padding:0 8px;border:1px solid var(--line);border-radius: 999px;background:var(--surface);color:var(--ink-3);font-size: 12px;cursor:pointer;transition:background-color 120ms ease,border-color 120ms ease,color 120ms ease}
.fkb-graph-type em{font-style:normal;font-size: 12px;color:var(--ink-4);font-variant-numeric:tabular-nums}
.fkb-graph-type:hover{border-color:var(--line-strong);color:var(--ink-2)}
.fkb-graph-type.is-on{background:var(--surface-muted);border-color:var(--line-strong);color:var(--ink)}
.fkb-graph-type.is-on em{color:var(--ink-3)}
.fkb-graph-type:not(.is-on) .fkb-graph-dot{opacity:.4}
.fkb-graph-type:focus-visible{box-shadow:0 0 0 2px color-mix(in srgb,var(--accent) 45%,transparent)}
.fkb-graph-dot{width:7px;height:7px;border-radius:50%;background:var(--ink-4);flex:0 0 auto}
.fkb-graph-type.is-product .fkb-graph-dot,.fkb-graph-dot.is-product{background:var(--accent)}
.fkb-graph-type.is-part .fkb-graph-dot,.fkb-graph-dot.is-part{background:var(--sky)}
.fkb-graph-type.is-bom .fkb-graph-dot,.fkb-graph-dot.is-bom{background:var(--amber)}
.fkb-graph-type.is-drawing .fkb-graph-dot,.fkb-graph-dot.is-drawing{background:var(--violet)}
.fkb-graph-type.is-process .fkb-graph-dot,.fkb-graph-dot.is-process{background:var(--success)}
.fkb-graph-type.is-feature .fkb-graph-dot,.fkb-graph-dot.is-feature{background:var(--danger)}
.fkb-graph-type.is-material .fkb-graph-dot,.fkb-graph-dot.is-material{background:var(--ink-3)}
.fkb-graph-type.is-doc .fkb-graph-dot,.fkb-graph-dot.is-doc{background:var(--ink-4)}
.fkb-graph-canvas{position:relative;width:100%;height:min(66vh,680px);min-height:440px;border:1px solid var(--line);border-radius: 14px;background:radial-gradient(circle at 50% 45%,color-mix(in srgb,var(--surface-muted) 75%,transparent),var(--surface));overflow:hidden}
.fkb-graph-svg{display:block;width:100%;height:100%;touch-action:none;cursor:grab;user-select:none}
.fkb-graph-svg:active{cursor:grabbing}
.fkb-graph-legend{position:absolute;left:10px;bottom:8px;z-index:1;max-width:calc(100% - 20px);padding:2px 7px;border:1px solid var(--line);border-radius: 999px;background:color-mix(in srgb,var(--surface) 88%,transparent);color:var(--ink-4);font-size: 12px;line-height:1.6;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;pointer-events:none}
.fkb-graph-void{position:absolute;inset:0;z-index:1;display:flex;align-items:center;justify-content:center;padding:24px;color:var(--ink-4);font-size: 12px;text-align:center;pointer-events:none}
.fkb-graph-edge{stroke:var(--line-strong);stroke-width:1;opacity:.55;transition:opacity 140ms ease,stroke 140ms ease}
.fkb-graph-edge.is-faint{opacity:.35}
.fkb-graph-edge.is-dim{opacity:.1}
.fkb-graph-edge.is-active{stroke:var(--accent);stroke-width:1.8;opacity:.95}
.fkb-graph-node{cursor:pointer;outline:none;transition:opacity 140ms ease}
.fkb-graph-node.is-dim{opacity:.3}
.fkb-graph-node.is-dim:hover{opacity:1}
.fkb-graph-core{transform-box:fill-box;transform-origin:center;transition:transform 140ms cubic-bezier(.2,.7,.2,1)}
.fkb-graph-node:hover .fkb-graph-core{transform:scale(1.16)}
.fkb-graph-halo{fill:none;stroke:transparent;stroke-width:2;transition:stroke 120ms ease}
.fkb-graph-pin{fill:var(--ink-4);stroke:var(--surface);stroke-width:2;transition:stroke 120ms ease,filter 120ms ease}
.fkb-graph-node:hover .fkb-graph-pin{stroke:var(--ink);stroke-width:2.5;filter:drop-shadow(0 2px 3px color-mix(in srgb,var(--ink) 30%,transparent))}
.fkb-graph-node.is-selected .fkb-graph-halo{stroke:var(--accent);stroke-width:2.5}
.fkb-graph-node.is-selected .fkb-graph-pin{stroke:var(--ink);stroke-width:2.5}
.fkb-graph-node:focus-visible .fkb-graph-halo{stroke:var(--accent);stroke-width:2.5}
.fkb-graph-node.is-product .fkb-graph-pin{fill:var(--accent)}
.fkb-graph-node.is-part .fkb-graph-pin{fill:var(--sky)}
.fkb-graph-node.is-bom .fkb-graph-pin{fill:var(--amber)}
.fkb-graph-node.is-drawing .fkb-graph-pin{fill:var(--violet)}
.fkb-graph-node.is-process .fkb-graph-pin{fill:var(--success)}
.fkb-graph-node.is-feature .fkb-graph-pin{fill:var(--danger)}
.fkb-graph-node.is-material .fkb-graph-pin{fill:var(--ink-3)}
.fkb-graph-node.is-doc .fkb-graph-pin{fill:var(--ink-4)}
.fkb-graph-label{fill:var(--ink-3);font-family:var(--font-sans);font-size: 12px;text-anchor:middle;paint-order:stroke;stroke:var(--surface);stroke-width:3px;stroke-linejoin:round}
.fkb-graph-node.is-selected .fkb-graph-label{fill:var(--ink);font-weight:600}
.fkb-graph-node.is-quiet .fkb-graph-label{display:none}
.fkb-graph-node.is-quiet:hover .fkb-graph-label,.fkb-graph-node.is-quiet:focus-visible .fkb-graph-label{display:block}
.fkb-graph-badge{flex:0 0 auto;padding:1px 6px;border:1px solid var(--line);border-radius: 999px;background:var(--surface);color:var(--ink-3);font-size: 12px;line-height:1.6}
.fkb-graph-badge.is-product{color:var(--accent)}
.fkb-graph-badge.is-part{color:var(--sky)}
.fkb-graph-badge.is-bom{color:var(--amber)}
.fkb-graph-badge.is-drawing{color:var(--violet)}
.fkb-graph-badge.is-process{color:var(--success)}
.fkb-graph-badge.is-feature{color:var(--danger)}
.fkb-graph-badge.is-material{color:var(--ink-3)}
.fkb-graph-badge.is-doc{color:var(--ink-4)}
.fkb-graph-pop{position:absolute;z-index:2;display:flex;flex-direction:column;width:304px;max-width:calc(100% - 20px);max-height:calc(100% - 20px);border:1px solid var(--line-strong);border-radius:var(--r-md);background:var(--surface);box-shadow:var(--shadow-md);overflow:hidden;font-size: 12px}
.fkb-graph-pop-head{display:flex;align-items:center;gap:6px;flex:0 0 auto;padding:8px 8px 8px 11px;border-bottom:1px solid var(--line);background:var(--surface-muted)}
.fkb-graph-pop-heading{display:flex;align-items:center;gap:6px;flex:1;min-width:0}
.fkb-graph-pop-heading strong{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--ink);font-size: 14px;font-weight:600}
.fkb-graph-pop-close{display:inline-flex;align-items:center;justify-content:center;flex:0 0 auto;width:22px;height:22px;border-radius: 8px;color:var(--ink-3);transition:background-color 120ms ease,color 120ms ease}
.fkb-graph-pop-close:hover{background:var(--hover);color:var(--ink)}
.fkb-graph-pop-close:focus-visible{box-shadow:0 0 0 2px color-mix(in srgb,var(--accent) 45%,transparent)}
.fkb-graph-pop-body{display:flex;flex-direction:column;gap:7px;min-height:0;padding:9px 11px 11px;overflow:auto}
.fkb-graph-pop-props{display:grid;grid-template-columns:64px minmax(0,1fr);gap:3px 10px;font-size: 12px;line-height:1.55}
.fkb-graph-pop-props span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--ink-4)}
.fkb-graph-pop-props b{min-width:0;color:var(--ink-2);font-weight:500;word-break:break-word}
.fkb-graph-pop-section{margin-top:1px;color:var(--ink-4);font-size: 12px;font-weight:600;letter-spacing:.02em}
.fkb-graph-pop-docs{display:flex;flex-direction:column;gap:2px;max-height:96px;overflow:auto}
.fkb-graph-pop-doc{display:flex;align-items:center;gap:6px;min-width:0;padding:4px 6px;border-radius: 8px;color:var(--ink-2);font-size: 12px;text-align:left;transition:background-color 120ms ease,color 120ms ease}
.fkb-graph-pop-doc svg{flex:0 0 auto;color:var(--ink-3)}
.fkb-graph-pop-doc span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fkb-graph-pop-doc:hover{background:var(--hover);color:var(--accent-text)}
.fkb-graph-pop-doc:focus-visible,.fkb-graph-pop-link:focus-visible{box-shadow:0 0 0 2px color-mix(in srgb,var(--accent) 45%,transparent)}
.fkb-graph-pop-links{display:flex;flex-direction:column;gap:2px;max-height:176px;overflow:auto}
.fkb-graph-pop-link{display:flex;align-items:center;gap:6px;min-width:0;padding:4px 6px;border-radius: 8px;color:var(--ink-2);font-size: 12px;text-align:left;transition:background-color 120ms ease,color 120ms ease}
.fkb-graph-pop-link:hover{background:var(--hover);color:var(--ink)}
.fkb-graph-pop-link-label{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fkb-graph-pop-link em{flex:0 0 auto;margin-left:auto;color:var(--ink-4);font-style:normal;font-size: 12px}
.fkb-graph-pop-empty{margin:0;color:var(--ink-4);font-size: 12px;line-height:1.7}
.fkb-graph-empty{display:flex;align-items:center;justify-content:center;gap:8px;padding:56px 24px;color:var(--ink-3);font-size: 14px}
.fkb-graph-empty.is-error{color:var(--danger)}
@container (max-width:900px){
  .fkb-graph-search{width:100%}
  .fkb-graph-actions{margin-left:0}
  .fkb-graph-canvas{height:54vh;min-height:360px}
  .fkb-graph-legend{white-space:normal;line-height:1.5}
}
@media (prefers-reduced-motion:reduce){
  .fkb-graph-node,.fkb-graph-core,.fkb-graph-halo,.fkb-graph-pin,.fkb-graph-label,.fkb-graph-edge,.fkb-graph-mode button,.fkb-graph-type{transition:none}
  .fkb-graph-node:hover .fkb-graph-core{transform:none}
}
`
