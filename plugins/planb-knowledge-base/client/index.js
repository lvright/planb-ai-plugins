// planb-knowledge-base —— 浏览器半部（由 client/client.jsx 构建，请勿直接编辑）。
// 构建：node plugins/planb/planb-knowledge-base/scripts/build-client.mjs
// 宿主协议：window.__ModuleLoader__.load({ id, factory(require) { return { apply } } })
window.__ModuleLoader__.load({
  id: 'planb-knowledge-base',
  factory: (require) => {
var __KB_ENTRY = (() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __require = /* @__PURE__ */ ((x) => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x, {
    get: (a, b) => (typeof require !== "undefined" ? require : a)[b]
  }) : x)(function(x) {
    if (typeof require !== "undefined") return require.apply(this, arguments);
    throw Error('Dynamic require of "' + x + '" is not supported');
  });
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
    mod
  ));
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // plugins/planb/planb-knowledge-base/client/client.jsx
  var client_exports = {};
  __export(client_exports, {
    KnowledgeBase: () => KnowledgeBase,
    apply: () => apply,
    default: () => client_default
  });
  var import_react11 = __toESM(__require("react"));

  // plugins/planb/planb-knowledge-base/client/styles.js
  var STYLE = `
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
`;

  // plugins/planb/planb-knowledge-base/client/ui.jsx
  var import_react2 = __toESM(__require("react"));

  // plugins/planb/planb-knowledge-base/client/markdown.jsx
  var import_react = __toESM(__require("react"));
  var import_jsx_runtime = __require("react/jsx-runtime");
  var SAFE_LINK = /^(https?:\/\/|mailto:)/i;
  var HR = /^\s*(-{3,}|\*{3,}|_{3,})\s*$/;
  var UL = /^\s*[-*+]\s+(.*)$/;
  var OL = /^\s*(\d+)[.)]\s+(.*)$/;
  var HEADING = /^(#{1,6})\s+(.*)$/;
  var QUOTE = /^>\s?(.*)$/;
  function renderInline(text, keyBase, citeMarks = false) {
    const input = String(text || "");
    const out = [];
    let buffer = "";
    let index = 0;
    let seq = 0;
    const flush = () => {
      if (buffer) {
        out.push(buffer);
        buffer = "";
      }
    };
    while (index < input.length) {
      const char = input[index];
      if (char === "`") {
        const end = input.indexOf("`", index + 1);
        if (end > index + 1) {
          flush();
          out.push(/* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", { children: input.slice(index + 1, end) }, keyBase + "-c" + (seq += 1)));
          index = end + 1;
          continue;
        }
      }
      if (input.startsWith("**", index) || input.startsWith("__", index)) {
        const mark = input.slice(index, index + 2);
        const end = input.indexOf(mark, index + 2);
        if (end > index + 2) {
          flush();
          out.push(
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: renderInline(input.slice(index + 2, end), keyBase + "-b" + seq, citeMarks) }, keyBase + "-b" + (seq += 1))
          );
          index = end + 2;
          continue;
        }
      }
      if (citeMarks && char === "[") {
        const cite = /^\[(\d{1,3})\]/.exec(input.slice(index));
        if (cite) {
          flush();
          out.push(
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "fkb-cite-mark", children: cite[0] }, keyBase + "-n" + (seq += 1))
          );
          index += cite[0].length;
          continue;
        }
      }
      if (char === "[") {
        const labelEnd = input.indexOf("](", index);
        const hrefEnd = labelEnd > -1 ? input.indexOf(")", labelEnd + 2) : -1;
        if (labelEnd > index && hrefEnd > labelEnd) {
          const label = input.slice(index + 1, labelEnd);
          const href = input.slice(labelEnd + 2, hrefEnd).trim();
          if (SAFE_LINK.test(href)) {
            flush();
            out.push(
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", { href, target: "_blank", rel: "noreferrer noopener", children: renderInline(label, keyBase + "-a" + seq, citeMarks) }, keyBase + "-a" + (seq += 1))
            );
            index = hrefEnd + 1;
            continue;
          }
        }
      }
      if (char === "*" || char === "_") {
        const end = input.indexOf(char, index + 1);
        if (end > index + 1) {
          const inner = input.slice(index + 1, end);
          if (!/^\s|\s$/.test(inner)) {
            flush();
            out.push(/* @__PURE__ */ (0, import_jsx_runtime.jsx)("em", { children: renderInline(inner, keyBase + "-i" + seq, citeMarks) }, keyBase + "-i" + (seq += 1)));
            index = end + 1;
            continue;
          }
        }
      }
      buffer += char;
      index += 1;
    }
    flush();
    return out;
  }
  function splitRow(line) {
    return line.replace(/^\s*\|/, "").replace(/\|\s*$/, "").split("|").map((cell) => cell.trim());
  }
  function isDividerRow(line) {
    if (!line || !line.includes("-")) return false;
    const cells = splitRow(line);
    return cells.length > 0 && cells.every((cell) => /^:?-{2,}:?$/.test(cell));
  }
  function parseBlocks(source, citeMarks = false) {
    const lines = String(source || "").replace(/\r\n?/g, "\n").split("\n");
    const blocks = [];
    let index = 0;
    let key = 0;
    while (index < lines.length) {
      const line = lines[index];
      if (/^```/.test(line)) {
        const body = [];
        index += 1;
        while (index < lines.length && !/^```/.test(lines[index])) {
          body.push(lines[index]);
          index += 1;
        }
        index += 1;
        blocks.push(
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("pre", { className: "fkb-md-pre", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", { children: body.join("\n") }) }, "pre" + (key += 1))
        );
        continue;
      }
      if (!line.trim()) {
        index += 1;
        continue;
      }
      if (HR.test(line)) {
        blocks.push(/* @__PURE__ */ (0, import_jsx_runtime.jsx)("hr", { className: "fkb-md-hr" }, "hr" + (key += 1)));
        index += 1;
        continue;
      }
      if (line.includes("|") && index + 1 < lines.length && isDividerRow(lines[index + 1])) {
        const head = splitRow(line);
        const rows = [];
        index += 2;
        while (index < lines.length && lines[index].includes("|") && lines[index].trim()) {
          rows.push(splitRow(lines[index]));
          index += 1;
        }
        blocks.push(
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "fkb-md-table-wrap", children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", { className: "fkb-md-table", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tr", { children: head.map((cell, cellIndex) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { children: renderInline(cell, "th" + cellIndex, citeMarks) }, "th" + cellIndex)) }) }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", { children: rows.map((row, rowIndex) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tr", { children: head.map((_, cellIndex) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: renderInline(row[cellIndex] || "", "td" + rowIndex + "-" + cellIndex, citeMarks) }, "td" + cellIndex)) }, "tr" + rowIndex)) })
          ] }) }, "tbl" + (key += 1))
        );
        continue;
      }
      const heading = HEADING.exec(line);
      if (heading) {
        const level = Math.min(6, heading[1].length + 2);
        const Tag2 = "h" + level;
        blocks.push(
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tag2, { className: "fkb-md-h fkb-md-h" + level, children: renderInline(heading[2], "h" + key, citeMarks) }, "h" + (key += 1))
        );
        index += 1;
        continue;
      }
      if (QUOTE.test(line)) {
        const body = [];
        while (index < lines.length && QUOTE.test(lines[index])) {
          body.push(QUOTE.exec(lines[index])[1]);
          index += 1;
        }
        blocks.push(
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("blockquote", { className: "fkb-md-quote", children: parseBlocks(body.join("\n"), citeMarks) }, "q" + (key += 1))
        );
        continue;
      }
      if (UL.test(line)) {
        const items = [];
        while (index < lines.length && UL.test(lines[index])) {
          items.push(UL.exec(lines[index])[1]);
          index += 1;
        }
        blocks.push(
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", { className: "fkb-md-ul", children: items.map((item, itemIndex) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: renderInline(item, "ul" + itemIndex, citeMarks) }, "li" + itemIndex)) }, "ul" + (key += 1))
        );
        continue;
      }
      if (OL.test(line)) {
        const items = [];
        while (index < lines.length && OL.test(lines[index])) {
          items.push(OL.exec(lines[index])[2]);
          index += 1;
        }
        blocks.push(
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ol", { className: "fkb-md-ol", children: items.map((item, itemIndex) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: renderInline(item, "ol" + itemIndex, citeMarks) }, "li" + itemIndex)) }, "ol" + (key += 1))
        );
        continue;
      }
      const paragraph = [];
      while (index < lines.length && lines[index].trim() && !HEADING.test(lines[index]) && !UL.test(lines[index]) && !OL.test(lines[index]) && !QUOTE.test(lines[index]) && !HR.test(lines[index]) && !/^```/.test(lines[index])) {
        paragraph.push(lines[index]);
        index += 1;
      }
      const paragraphKey = "p" + (key += 1);
      blocks.push(
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "fkb-md-p", children: paragraph.map((text, lineIndex) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_react.default.Fragment, { children: [
          lineIndex ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("br", {}) : null,
          renderInline(text, paragraphKey + "-" + lineIndex, citeMarks)
        ] }, paragraphKey + "-" + lineIndex)) }, paragraphKey)
      );
    }
    return blocks;
  }
  function Markdown({ text, className = "", citeMarks = false }) {
    const blocks = (0, import_react.useMemo)(() => parseBlocks(text, citeMarks), [text, citeMarks]);
    return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "fkb-md " + className, children: blocks });
  }

  // plugins/planb/planb-knowledge-base/client/ui.jsx
  var import_jsx_runtime2 = __require("react/jsx-runtime");
  var PATHS = {
    database: ["M12 3c4.97 0 9 1.34 9 3s-4.03 3-9 3-9-1.34-9-3 4.03-3 9-3Z", "M3 6v6c0 1.66 4.03 3 9 3s9-1.34 9-3V6", "M3 12v6c0 1.66 4.03 3 9 3s9-1.34 9-3v-6"],
    plus: ["M12 5v14", "M5 12h14"],
    search: ["M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14Z", "M20 20l-3.6-3.6"],
    folder: ["M3 7a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z"],
    file: ["M6 3h7l5 5v13H6V3Z", "M13 3v5h5"],
    drawing: ["M3 5h18v14H3V5Z", "M7 15l3.2-4 2.4 3 2-2.4L19 15", "M7 8h3"],
    close: ["M6 6l12 12", "M18 6L6 18"],
    chevronRight: ["M9 5l7 7-7 7"],
    chevronLeft: ["M15 5l-7 7 7 7"],
    chevronUp: ["M6 15l6-6 6 6"],
    chevronDown: ["M6 9l6 6 6-6"],
    trash: ["M4 7h16", "M9 7V4h6v3", "M6 7l1 13h10l1-13", "M10 11v6", "M14 11v6"],
    more: ["M6 12h.01", "M12 12h.01", "M18 12h.01"],
    send: ["M4 12l16-8-6 8 6 8-16-8Z"],
    arrowUp: ["M12 19V5", "M5.5 11.5 12 5l6.5 6.5"],
    refresh: ["M20 11a8 8 0 1 0-2.6 6", "M20 5v6h-6"],
    play: ["M8 6.2v11.6L18.4 12 8 6.2Z"],
    rotate: ["M4.5 12a7.5 7.5 0 0 1 12.8-5.3", "M17.3 3.2v3.9h-3.9", "M19.5 12a7.5 7.5 0 0 1-12.8 5.3", "M6.7 20.8v-3.9h3.9"],
    check: ["M4 12.5l5 5L20 6.5"],
    sparkle: ["M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z", "M18.5 15.5l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9.9-2.1Z"],
    upload: ["M12 16V4", "M7 9l5-5 5 5", "M4 20h16"],
    layers: ["M12 3l9 5-9 5-9-5 9-5Z", "M3 13l9 5 9-5"],
    clock: ["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z", "M12 7v5.5l3.5 2"],
    settings: ["M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z", "M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2V21a2 2 0 1 1-4 0v-.1A1.7 1.7 0 0 0 7 19.4a1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3 15a1.7 1.7 0 0 0-1.6-1H1.3a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 3 9a1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 9 3a1.7 1.7 0 0 0 1-1.6V1.3a2 2 0 1 1 4 0v.1A1.7 1.7 0 0 0 15 3a1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1A1.7 1.7 0 0 0 21 9v.1a1.7 1.7 0 0 0 1.6 1h.1a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.6 1Z"],
    alert: ["M12 4l9 16H3l9-16Z", "M12 10v4", "M12 17h.01"],
    info: ["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z", "M12 11v5", "M12 8h.01"],
    box: ["M3 8l9-5 9 5v8l-9 5-9-5V8Z", "M3 8l9 5 9-5", "M12 13v8"],
    eye: ["M2.5 12S6 6.5 12 6.5 21.5 12 21.5 12 18 17.5 12 17.5 2.5 12 2.5 12Z", "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z"],
    pencil: ["M4 20h4.2L20 8.2 15.8 4 4 15.8V20Z", "M14.6 5.2l4.2 4.2"],
    external: ["M14 4h6v6", "M20 4l-9.5 9.5", "M19 14.5V19a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h4.5"],
    folderPlus: ["M3 7a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z", "M12 11v6", "M9 14h6"],
    image: ["M3.5 5.5h17v13h-17Z", "M8.6 11a1.6 1.6 0 1 0 0-3.2 1.6 1.6 0 0 0 0 3.2Z", "M4.5 17l4.6-4.6 3.4 3 3-2.6 3.9 4.2"],
    network: ["M12 3.5a2.3 2.3 0 1 0 0 4.6 2.3 2.3 0 0 0 0-4.6Z", "M5 15.9a2.3 2.3 0 1 0 0 4.6 2.3 2.3 0 0 0 0-4.6Z", "M19 15.9a2.3 2.3 0 1 0 0 4.6 2.3 2.3 0 0 0 0-4.6Z", "M10.8 7.7 6.2 14.4", "M13.2 7.7l4.6 6.7", "M7.3 18.2h9.4"]
  };
  function Icon({ name, size = 16, stroke = 1.8, className = "" }) {
    const paths = PATHS[name] || PATHS.file;
    return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
      "svg",
      {
        className: "fkb-icon " + className,
        width: size,
        height: size,
        viewBox: "0 0 24 24",
        fill: "none",
        stroke: "currentColor",
        strokeWidth: stroke,
        strokeLinecap: "round",
        strokeLinejoin: "round",
        "aria-hidden": "true",
        children: paths.map((d, index) => /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("path", { d }, index))
      }
    );
  }
  var BTN_SIZE = {
    xs: { cls: " fkb-btn-xs", icon: 14 },
    sm: { cls: " fkb-btn-sm", icon: 16 },
    md: { cls: "", icon: 16 },
    lg: { cls: " fkb-btn-lg", icon: 16 }
  };
  function Button({ children, variant = "secondary", size = "md", icon, onClick, disabled, type = "button", title, ariaLabel }) {
    const spec = BTN_SIZE[size] || BTN_SIZE.md;
    return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { type, className: "fkb-btn fkb-btn-" + variant + spec.cls, onClick, disabled, title, "aria-label": ariaLabel || void 0, children: [
      icon ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Icon, { name: icon, size: spec.icon }) : null,
      children ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children }) : null
    ] });
  }
  var ICON_BTN_SIZE = { xs: " fkb-iconbtn-xs", sm: "", md: " fkb-iconbtn-md" };
  function IconButton({ icon, title, onClick, onPointerDown, tone = "default", size = "sm", disabled }) {
    return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
      "button",
      {
        type: "button",
        className: "fkb-iconbtn" + (ICON_BTN_SIZE[size] || "") + (tone === "danger" ? " fkb-iconbtn-danger" : ""),
        onClick,
        onPointerDown,
        disabled,
        title,
        "aria-label": title,
        children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Icon, { name: icon, size: size === "xs" ? 14 : 16 })
      }
    );
  }
  function Chip({ children, active, onClick, tone }) {
    return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", className: "fkb-chip" + (active ? " is-active" : "") + (tone ? " fkb-chip-" + tone : ""), onClick, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children }) });
  }
  function Segmented({ value, options, onChange, size = "sm" }) {
    return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "fkb-seg" + (size === "md" ? " is-md" : ""), role: "tablist", children: options.map((option) => /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
      "button",
      {
        type: "button",
        role: "tab",
        "aria-selected": value === option.value,
        className: "fkb-seg-item" + (value === option.value ? " is-active" : ""),
        onClick: () => onChange(option.value),
        children: option.label
      },
      option.value
    )) });
  }
  function Range({ value, min = 0, max = 100, step = 1, onChange, suffix = "%", ariaLabel }) {
    const span = max - min;
    const percent = span > 0 ? (value - min) / span * 100 : 0;
    return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "fkb-range-row", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
        "input",
        {
          className: "fkb-range",
          type: "range",
          min,
          max,
          step,
          value,
          "aria-label": ariaLabel,
          style: { "--fkb-fill": Math.max(0, Math.min(100, percent)) + "%" },
          onChange: (event) => onChange(Number(event.target.value))
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "fkb-range-val", children: [
        value,
        suffix
      ] })
    ] });
  }
  function Select({ value, onChange, options, size = "sm", selectClassName, ariaLabel }) {
    const numeric = options.length > 0 && typeof options[0].value === "number";
    return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "fkb-select" + (size === "xs" ? " is-xs" : size === "sm" ? " is-sm" : ""), children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
      "select",
      {
        className: selectClassName,
        value,
        "aria-label": ariaLabel,
        onChange: (event) => onChange(numeric ? Number(event.target.value) : event.target.value),
        children: options.map((option) => /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: option.value, children: option.label }, option.value))
      }
    ) });
  }
  function Field({ label, hint, children, inline }) {
    return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "fkb-field" + (inline ? " is-inline" : ""), children: [
      label ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "fkb-field-label", children: label }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "fkb-field-control", children }),
      hint ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "fkb-field-hint", children: hint }) : null
    ] });
  }
  function Tag({ children, tone = "muted", dot }) {
    return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "fkb-tag fkb-tag-" + tone, children: [
      dot ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("i", { className: "fkb-tag-dot" }) : null,
      children
    ] });
  }
  function Empty({ icon = "box", title, desc, action }) {
    return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "fkb-empty", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "fkb-empty-icon", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Icon, { name: icon, size: 20 }) }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "fkb-empty-title", children: title }),
      desc ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "fkb-empty-desc", children: desc }) : null,
      action
    ] });
  }
  function Bar({ value, max = 100, tone = "accent" }) {
    const percent = max > 0 ? Math.max(0, Math.min(100, Math.round(value / max * 100))) : 0;
    return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "fkb-bar", role: "progressbar", "aria-valuenow": percent, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("i", { className: "fkb-bar-fill fkb-bar-" + tone, style: { width: percent + "%" } }) });
  }
  function Drawer({ open, title, subtitle, subtitlePath, onClose, children, footer, width = 560 }) {
    if (!open) return null;
    return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "fkb-overlay", onMouseDown: (event) => {
      if (event.target === event.currentTarget) onClose();
    }, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("aside", { className: "fkb-drawer", style: { width }, role: "dialog", "aria-modal": "true", "aria-label": title, children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("header", { className: "fkb-drawer-head", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "fkb-drawer-titles", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "fkb-drawer-title", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: title }) }),
          subtitle ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "fkb-drawer-sub" + (subtitlePath ? " is-path" : ""), title: subtitle, children: subtitle }) : null
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(IconButton, { icon: "close", title: "关闭", onClick: onClose })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "fkb-drawer-body", children }),
      footer ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("footer", { className: "fkb-drawer-foot", children: footer }) : null
    ] }) });
  }
  function Modal({ open, title, children, onClose, footer }) {
    if (!open) return null;
    return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "fkb-overlay fkb-overlay-center", onMouseDown: (event) => {
      if (event.target === event.currentTarget) onClose();
    }, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "fkb-modal", role: "dialog", "aria-modal": "true", "aria-label": title, children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("header", { className: "fkb-modal-head", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: title }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(IconButton, { icon: "close", title: "关闭", onClick: onClose })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "fkb-modal-body", children }),
      footer ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("footer", { className: "fkb-modal-foot", children: footer }) : null
    ] }) });
  }
  function formatBytes(bytes) {
    const value = Number(bytes) || 0;
    if (value < 1024) return value + " B";
    if (value < 1024 * 1024) return (value / 1024).toFixed(value < 10240 ? 1 : 0) + " KB";
    if (value < 1024 * 1024 * 1024) return (value / 1024 / 1024).toFixed(1) + " MB";
    return (value / 1024 / 1024 / 1024).toFixed(2) + " GB";
  }
  function formatTime(value) {
    if (!value) return "未训练";
    const date = typeof value === "number" ? new Date(value) : new Date(value);
    if (Number.isNaN(date.getTime())) return "—";
    const pad = (n) => String(n).padStart(2, "0");
    return date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate()) + " " + pad(date.getHours()) + ":" + pad(date.getMinutes());
  }
  function fromNow(value) {
    if (!value) return "未训练";
    const date = typeof value === "number" ? new Date(value) : new Date(value);
    const diff = Date.now() - date.getTime();
    if (Number.isNaN(diff)) return "—";
    if (diff < 60 * 1e3) return "刚刚";
    if (diff < 3600 * 1e3) return Math.floor(diff / 6e4) + " 分钟前";
    if (diff < 24 * 3600 * 1e3) return Math.floor(diff / 36e5) + " 小时前";
    if (diff < 30 * 24 * 3600 * 1e3) return Math.floor(diff / 864e5) + " 天前";
    return formatTime(date);
  }
  function shortPath(value, max = 44) {
    const text = String(value || "");
    if (text.length <= max) return text;
    return "…" + text.slice(text.length - max + 1);
  }
  function highlight(text, terms) {
    const value = String(text || "");
    const usable = (terms || []).filter((term) => term && term.length > 1).sort((a, b) => b.length - a.length);
    if (!usable.length) return value;
    const escaped = usable.map((term) => term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    const pattern = new RegExp("(" + escaped.join("|") + ")", "gi");
    return value.split(pattern).map((part, index) => index % 2 === 1 ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("mark", { className: "fkb-hl", children: part }, index) : part);
  }
  function renderAnswer(text) {
    const value = String(text || "");
    if (!value.trim()) return null;
    return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Markdown, { text: value, className: "fkb-answer-md", citeMarks: true });
  }

  // plugins/planb/planb-knowledge-base/client/api.js
  var BASE = "/kb/api";
  var sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  var handshake = null;
  function waitHost(timeout = 9e3) {
    if (handshake) return handshake;
    const attempt = (async () => {
      const started = Date.now();
      let lastError = null;
      while (Date.now() - started < timeout) {
        try {
          const response = await fetch(BASE + "/state", { headers: { accept: "application/json" } });
          const contentType = response.headers.get("content-type") || "";
          if (response.ok && contentType.includes("json")) {
            const data = await response.json();
            if (data && data.ok) return data;
            lastError = new Error("宿主半部返回了无效响应");
          } else if (response.ok) {
            lastError = new Error("宿主半部路由尚未就绪（返回的是页面，不是接口数据）");
          } else {
            lastError = new Error("HTTP " + response.status);
          }
        } catch (error) {
          lastError = error;
        }
        await sleep(320);
      }
      throw lastError || new Error("宿主半部未就绪");
    })();
    handshake = attempt;
    attempt.catch(() => {
      if (handshake === attempt) handshake = null;
    });
    return attempt;
  }
  function resetHost() {
    handshake = null;
  }
  async function api(path, options = {}) {
    const { method = "GET", body } = options;
    const init = { method, headers: { accept: "application/json" } };
    if (body !== void 0) {
      init.headers["content-type"] = "application/json";
      init.body = JSON.stringify(body);
    }
    const response = await fetch(BASE + path, init);
    let data = null;
    try {
      data = await response.json();
    } catch {
      data = null;
    }
    if (!response.ok || !data || data.ok === false) {
      throw new Error(data && data.error || "请求失败（HTTP " + response.status + "）");
    }
    return data;
  }
  function appPreviewSupported() {
    try {
      const bridge = typeof window !== "undefined" ? window.__PLANB__ : null;
      const store = bridge && bridge.useApp && typeof bridge.useApp.getState === "function" ? bridge.useApp.getState() : null;
      return Boolean(store && typeof store.openPreviewDocument === "function");
    } catch {
      return false;
    }
  }
  async function openInAppPreview(absPath) {
    if (!absPath) return false;
    try {
      const bridge = typeof window !== "undefined" ? window.__PLANB__ : null;
      const store = bridge && bridge.useApp && typeof bridge.useApp.getState === "function" ? bridge.useApp.getState() : null;
      if (!store || typeof store.openPreviewDocument !== "function") return false;
      await store.openPreviewDocument(absPath);
      return true;
    } catch {
      return false;
    }
  }
  async function pickNativeFolders() {
    const bridge = typeof window !== "undefined" ? window.__PLANB__ : null;
    const host = bridge && bridge.host;
    const direct = typeof window !== "undefined" && window.planb && window.planb.files ? window.planb.files.pickFolder : null;
    if ((!host || typeof host.pickAttachmentFolders !== "function") && typeof direct !== "function") return [];
    let picked = [];
    try {
      picked = host && typeof host.pickAttachmentFolders === "function" ? await host.pickAttachmentFolders() : await direct();
    } catch (error) {
      throw new Error("无法打开文件夹选择窗口：" + (error && error.message || String(error)));
    }
    return (Array.isArray(picked) ? picked : []).map((item) => String(item && item.path || "")).filter(Boolean);
  }
  var kb = {
    state: () => api("/state"),
    browse: (dir) => api("/browse" + (dir ? "?path=" + encodeURIComponent(dir) : "")),
    dataset: (id) => api("/dataset?id=" + encodeURIComponent(id)),
    status: (id) => api("/status?id=" + encodeURIComponent(id)),
    file: (datasetId, filePath) => api("/file?dataset=" + encodeURIComponent(datasetId) + "&path=" + encodeURIComponent(filePath)),
    graph: (datasetId) => api("/graph?id=" + encodeURIComponent(datasetId)),
    search: (payload) => api("/search", { method: "POST", body: payload }),
    chat: (payload) => api("/chat", { method: "POST", body: payload }),
    create: (payload) => api("/dataset/create", { method: "POST", body: payload }),
    update: (payload) => api("/dataset/update", { method: "POST", body: payload }),
    remove: (id) => api("/dataset/delete", { method: "POST", body: { id } }),
    scan: (id, force) => api("/scan", { method: "POST", body: { id, force: Boolean(force) } }),
    removeFiles: (id, paths) => api("/files/remove", { method: "POST", body: { id, paths } }),
    renameFile: (id, filePath, name) => api("/files/rename", { method: "POST", body: { id, path: filePath, name } }),
    llm: () => api("/llm"),
    groups: (id) => api("/groups?id=" + encodeURIComponent(id)),
    createGroup: (id, parent, name) => api("/groups/create", { method: "POST", body: { id, parent, name } }),
    /** 缩略图/预览图走宿主 loopback 的 <img src>，由 web-apps 的 URL 重写接管。 */
    thumbUrl: (id, filePath) => BASE + "/thumb?dataset=" + encodeURIComponent(id) + "&path=" + encodeURIComponent(filePath),
    previewUrl: (id, filePath) => BASE + "/preview?dataset=" + encodeURIComponent(id) + "&path=" + encodeURIComponent(filePath)
  };

  // plugins/planb/planb-knowledge-base/client/views/list.jsx
  var import_react3 = __toESM(__require("react"));
  var import_jsx_runtime3 = __require("react/jsx-runtime");
  function DatasetCard({ dataset, onOpen, onEdit, onDelete }) {
    const [menu, setMenu] = (0, import_react3.useState)(false);
    const stats = dataset.stats || {};
    const status = dataset.status || {};
    const percent = status.total > 0 ? Math.round(status.done / status.total * 100) : 0;
    const indexing = Boolean(status.indexing);
    return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
      "div",
      {
        className: "fkb-card",
        role: "button",
        tabIndex: 0,
        onClick: () => onOpen(dataset.id),
        onKeyDown: (event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            onOpen(dataset.id);
          }
        },
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "fkb-card-top", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "fkb-card-icon", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: "database", size: 17 }) }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
              IconButton,
              {
                size: "sm",
                icon: "more",
                title: "更多操作",
                onClick: (event) => {
                  event.stopPropagation();
                  setMenu((value) => !value);
                }
              }
            )
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "fkb-card-name", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "fkb-card-title", title: dataset.name, children: dataset.name }),
            indexing ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Tag, { tone: "warn", dot: true, children: percent ? percent + "%" : "准备中" }) : stats.files ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Tag, { tone: "ok", dot: true, children: "已就绪" }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Tag, { children: "未训练" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "fkb-card-intro", children: dataset.intro || "还没有简介。点进来导入图纸与工艺文件，就能检索和问答了。" }),
          indexing ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "fkb-bar", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("i", { className: "fkb-bar-fill", style: { width: percent + "%" } }) }) : null,
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "fkb-card-foot", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { children: [
              stats.files || 0,
              " 文件 · ",
              stats.chunks || 0,
              " 分段"
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: fromNow(dataset.builtAt) })
          ] }),
          menu ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
              "div",
              {
                style: { position: "fixed", inset: 0, zIndex: 15 },
                onClick: (event) => {
                  event.stopPropagation();
                  setMenu(false);
                }
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "fkb-card-menu", onClick: (event) => event.stopPropagation(), children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("button", { type: "button", className: "fkb-pop", onClick: () => {
                setMenu(false);
                onEdit(dataset);
              }, children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: "pencil", size: 14 }),
                "编辑信息"
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("button", { type: "button", className: "fkb-pop is-danger", onClick: () => {
                setMenu(false);
                onDelete(dataset);
              }, children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: "trash", size: 14 }),
                "删除知识库"
              ] })
            ] })
          ] }) : null
        ]
      }
    );
  }
  function DirPicker({ open, start, home, onClose, onPick }) {
    const [dir, setDir] = (0, import_react3.useState)("");
    const [jump, setJump] = (0, import_react3.useState)("");
    const [listing, setListing] = (0, import_react3.useState)(null);
    const [loading, setLoading] = (0, import_react3.useState)(false);
    const [error, setError] = (0, import_react3.useState)("");
    (0, import_react3.useEffect)(() => {
      if (!open) return;
      setDir(start || home || "");
      setJump("");
      setListing(null);
      setError("");
    }, [open, start, home]);
    (0, import_react3.useEffect)(() => {
      if (!open || !dir) return void 0;
      let alive = true;
      setLoading(true);
      setError("");
      kb.browse(dir).then((result) => {
        if (alive) setListing(result);
      }).catch((browseError) => {
        if (alive) {
          setError(browseError.message);
          setListing(null);
        }
      }).finally(() => {
        if (alive) setLoading(false);
      });
      return () => {
        alive = false;
      };
    }, [open, dir]);
    const dirs = listing ? listing.items.filter((item) => item.type === "dir") : [];
    return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
      Modal,
      {
        open,
        title: "选择资料目录",
        onClose,
        footer: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Button, { onClick: onClose, children: "取消" }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Button, { variant: "primary", icon: "check", onClick: () => onPick(listing ? listing.dir : dir), disabled: !listing, children: "关联此目录" })
        ] }),
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "fkb-row", style: { marginBottom: 8 }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
              "input",
              {
                className: "fkb-input",
                placeholder: "输入任意本地目录的绝对路径（支持 ~），回车打开",
                "aria-label": "输入目录路径",
                value: jump,
                onChange: (event) => setJump(event.target.value),
                onKeyDown: (event) => {
                  if (event.key === "Enter" && jump.trim()) setDir(jump.trim());
                }
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Button, { size: "sm", icon: "chevronRight", onClick: () => {
              if (jump.trim()) setDir(jump.trim());
            }, children: "打开" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "fkb-browser", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "fkb-browser-head", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                IconButton,
                {
                  size: "sm",
                  icon: "chevronLeft",
                  title: "上一级",
                  disabled: !listing || !listing.parent,
                  onClick: () => {
                    if (listing && listing.parent) setDir(listing.parent);
                  }
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "fkb-browser-path", title: dir, children: dir }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Button, { size: "sm", variant: "ghost", icon: "database", onClick: () => home && setDir(home), disabled: !home, children: "工作区" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "fkb-browser-list", children: [
              loading ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "fkb-browser-empty", children: "读取中…" }) : null,
              !loading && error ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "fkb-browser-empty", children: error }) : null,
              !loading && !error && listing && dirs.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "fkb-browser-empty", children: "这个目录下没有子目录，直接点「关联此目录」即可。" }) : null,
              !loading && !error ? dirs.map((item) => /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "fkb-browser-row is-dir", onClick: () => setDir(item.path), children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: "folder", size: 14 }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "fkb-browser-name", title: item.name, children: item.name }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "fkb-browser-meta", children: [
                  item.items,
                  " 项"
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: "chevronRight", size: 13 })
              ] }, item.path)) : null
            ] })
          ] })
        ]
      }
    );
  }
  function shortRoot(workspace) {
    const text = String(workspace || "");
    if (!text) return "";
    const parts = text.split("/").filter(Boolean);
    return parts.length <= 2 ? text : "…/" + parts.slice(-2).join("/");
  }
  function ListView({ state, loading, error, onOpen, onRefresh, onNotify }) {
    const [query, setQuery] = (0, import_react3.useState)("");
    const [editing, setEditing] = (0, import_react3.useState)(null);
    const [removing, setRemoving] = (0, import_react3.useState)(null);
    const [picker, setPicker] = (0, import_react3.useState)(false);
    const [busy, setBusy] = (0, import_react3.useState)(false);
    const workspaceOptions = (0, import_react3.useMemo)(() => {
      const out = [];
      const push = (value, label) => {
        if (value && !out.some((item) => item.value === value)) out.push({ value, label });
      };
      const ws = state && state.workspace;
      if (ws) push(ws, "当前工作区 · " + shortRoot(ws));
      for (const item of state && state.datasets || []) {
        for (const root of item.roots || []) push(root, shortRoot(root));
      }
      return out;
    }, [state]);
    const editingRootOptions = (0, import_react3.useMemo)(() => {
      const current = editing && editing.root;
      if (current && !workspaceOptions.some((item) => item.value === current)) {
        return [{ value: current, label: shortRoot(current) + " · 自定义目录" }, ...workspaceOptions];
      }
      return workspaceOptions.length ? workspaceOptions : [{ value: "", label: "当前工作区" }];
    }, [editing, workspaceOptions]);
    const openCreate = () => setEditing({ name: "", intro: "", root: state && state.workspace || "" });
    async function pickNativeFolder() {
      try {
        const folders = await pickNativeFolders();
        if (!folders.length) return;
        setEditing((previous) => previous ? { ...previous, root: folders[0] } : previous);
        if (folders.length > 1) onNotify("已选 " + folders.length + " 个目录，这里使用第一个：" + folders[0]);
      } catch (error2) {
        onNotify(error2.message || String(error2), "error");
      }
    }
    const datasets = (0, import_react3.useMemo)(() => {
      const list = state && state.datasets || [];
      const keyword = query.trim().toLowerCase();
      if (!keyword) return list;
      return list.filter((item) => (item.name + " " + (item.intro || "")).toLowerCase().includes(keyword));
    }, [state, query]);
    const all = state && state.datasets || [];
    const indexing = all.filter((item) => item.status && item.status.indexing).length;
    async function submitEdit() {
      const name = (editing.name || "").trim();
      if (!name) {
        onNotify("请填写知识库名称", "error");
        return;
      }
      setBusy(true);
      try {
        if (editing.id) {
          await kb.update({ id: editing.id, name, intro: editing.intro });
          onNotify("已保存知识库信息");
        } else {
          const created = await kb.create({ name, intro: editing.intro, roots: editing.root ? [editing.root] : void 0 });
          kb.scan(created.dataset.id, false).catch(() => {
          });
          onNotify("已创建知识库，正在后台训练");
          onRefresh();
          setEditing(null);
          setBusy(false);
          onOpen(created.dataset.id);
          return;
        }
        setEditing(null);
        onRefresh();
      } catch (submitError) {
        onNotify(submitError.message, "error");
      } finally {
        setBusy(false);
      }
    }
    async function submitRemove() {
      if (!removing) return;
      setBusy(true);
      try {
        await kb.remove(removing.id);
        onNotify("已删除知识库「" + removing.name + "」");
        setRemoving(null);
        onRefresh();
      } catch (removeError) {
        onNotify(removeError.message, "error");
      } finally {
        setBusy(false);
      }
    }
    return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "fkb-scroll", children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "fkb-page", children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "fkb-chrome", children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "fkb-chrome-main", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: "database", size: 16 }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "fkb-chrome-title", children: "本地索引" }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "fkb-chrome-note", title: state && state.workspace ? state.workspace : "", children: [
              all.length ? all.length + " 个知识库" : "还没有知识库",
              indexing ? "，" + indexing + " 个训练中" : "",
              state && state.workspace ? " · " + shortRoot(state.workspace) : ""
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "fkb-chrome-tools", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "fkb-input-wrap fkb-list-search", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: "search", size: 14 }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
              "input",
              {
                className: "fkb-input",
                placeholder: "筛选知识库",
                value: query,
                onChange: (event) => setQuery(event.target.value),
                "aria-label": "筛选知识库"
              }
            )
          ] }) })
        ] }),
        error ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "fkb-error", children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: "alert", size: 15 }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: error })
        ] }) : null,
        loading && !state ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "fkb-grid", children: [0, 1, 2].map((key) => /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "fkb-skel fkb-shimmer", style: { height: 150, borderRadius: 12 } }, key)) }) : datasets.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          Empty,
          {
            icon: "database",
            title: query ? "没有匹配的知识库" : "还没有知识库",
            desc: query ? "换个关键词试试，或清空筛选查看全部知识库。" : "新建一个知识库，把工作区里的工艺文档、STEP/DXF 等图纸导进去，就能在页面里检索和问答。",
            action: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Button, { variant: "primary", icon: "plus", onClick: openCreate, children: "新建知识库" })
          }
        ) : /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "fkb-grid", children: [
          datasets.map((dataset) => /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
            DatasetCard,
            {
              dataset,
              onOpen,
              onEdit: (item) => setEditing({ id: item.id, name: item.name, intro: item.intro || "" }),
              onDelete: (item) => setRemoving(item)
            },
            dataset.id
          )),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("button", { type: "button", className: "fkb-card fkb-card-new", onClick: openCreate, children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "fkb-card-plus", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Icon, { name: "plus", size: 15 }) }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: "新建知识库" })
          ] })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
        Modal,
        {
          open: Boolean(editing),
          title: editing && editing.id ? "编辑知识库" : "新建知识库",
          onClose: () => setEditing(null),
          footer: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Button, { onClick: () => setEditing(null), children: "取消" }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Button, { variant: "primary", onClick: submitEdit, disabled: busy, children: busy ? "保存中…" : "保存" })
          ] }),
          children: editing ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Field, { label: "名称", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
              "input",
              {
                className: "fkb-input",
                placeholder: "例如：钣金工艺库 / 抽屉滑轨项目",
                value: editing.name,
                autoFocus: true,
                onChange: (event) => setEditing({ ...editing, name: event.target.value })
              }
            ) }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Field, { label: "简介", hint: "写清楚这个库收什么资料，检索时更容易判断范围。", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
              "textarea",
              {
                className: "fkb-textarea",
                rows: 3,
                placeholder: "例如：底板、侧板类零件的折弯与压铆工艺，含 DXF 二维图纸",
                value: editing.intro,
                onChange: (event) => setEditing({ ...editing, intro: event.target.value })
              }
            ) }),
            !editing.id ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(Field, { label: "资料目录", hint: "知识库只索引这个目录下的工艺文档与图纸；可选任意本地目录，创建后还能在「数据导入」里追加更多范围。", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                Select,
                {
                  size: "md",
                  ariaLabel: "资料目录",
                  value: editing.root || "",
                  onChange: (value) => setEditing({ ...editing, root: value }),
                  options: editingRootOptions
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Button, { icon: "folder", onClick: () => {
                void pickNativeFolder();
              }, children: "选择文件夹…" }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Button, { onClick: () => setPicker(true), children: "浏览…" })
            ] }) : null
          ] }) : null
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
        DirPicker,
        {
          open: picker,
          start: editing ? editing.root : "",
          home: state && state.workspace,
          onClose: () => setPicker(false),
          onPick: (dir) => {
            setEditing((previous) => previous ? { ...previous, root: dir } : previous);
            setPicker(false);
          }
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
        Modal,
        {
          open: Boolean(removing),
          title: "删除知识库",
          onClose: () => setRemoving(null),
          footer: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Button, { onClick: () => setRemoving(null), children: "取消" }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Button, { variant: "danger", onClick: submitRemove, disabled: busy, children: busy ? "删除中…" : "确认删除" })
          ] }),
          children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("p", { style: { margin: 0, color: "var(--ink-2)", fontSize: 14, lineHeight: 1.7 }, children: [
            "将删除「",
            removing ? removing.name : "",
            "」及其索引（",
            (removing && removing.stats ? removing.stats.chunks : 0) || 0,
            " 个分段）。 原始图纸和文档不会被删除。"
          ] })
        }
      )
    ] });
  }

  // plugins/planb/planb-knowledge-base/client/views/detail.jsx
  var import_react10 = __toESM(__require("react"));

  // plugins/planb/planb-knowledge-base/client/views/chat.jsx
  var import_react4 = __toESM(__require("react"));
  var import_jsx_runtime4 = __require("react/jsx-runtime");
  function CitationList({ message, onOpenFile }) {
    const [open, setOpen] = (0, import_react4.useState)(false);
    const citations = message.citations || [];
    (0, import_react4.useEffect)(() => {
      if (message.reason && message.reason !== "ok") setOpen(true);
    }, [message.reason]);
    if (!citations.length) return null;
    return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "fkb-cites", children: [
      /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("button", { type: "button", className: "fkb-cites-toggle", onClick: () => setOpen((value) => !value), children: [
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Icon, { name: open ? "chevronDown" : "chevronRight", size: 12 }),
        "引用 ",
        citations.length,
        " 条资料"
      ] }),
      open ? citations.map((cite) => /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("button", { type: "button", className: "fkb-cite-card", onClick: () => onOpenFile(cite.path, cite.index), children: [
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: "fkb-cite-n", children: cite.n }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "fkb-cite-main", children: [
          /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "fkb-cite-title", children: [
            cite.name,
            " · 分段 ",
            cite.index + 1,
            /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("span", { className: "fkb-muted", children: [
              "（相关度 ",
              cite.similarity,
              "%）"
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "fkb-cite-text", children: cite.snippet })
        ] })
      ] }, cite.n)) : null
    ] });
  }
  function ChatView({ dataset, onNotify, onOpenFile }) {
    const [messages, setMessages] = (0, import_react4.useState)([]);
    const [model, setModel] = (0, import_react4.useState)(null);
    const [input, setInput] = (0, import_react4.useState)("");
    const [sending, setSending] = (0, import_react4.useState)(false);
    const bodyRef = (0, import_react4.useRef)(null);
    const inputRef = (0, import_react4.useRef)(null);
    (0, import_react4.useEffect)(() => {
      setMessages([]);
      setInput("");
    }, [dataset.id]);
    (0, import_react4.useEffect)(() => {
      let alive = true;
      kb.llm().then((result) => {
        if (alive) setModel(result);
      }).catch(() => {
        if (alive) setModel({ present: false, available: false });
      });
      return () => {
        alive = false;
      };
    }, []);
    (0, import_react4.useEffect)(() => {
      const node = bodyRef.current;
      if (node) node.scrollTop = node.scrollHeight;
    }, [messages]);
    (0, import_react4.useEffect)(() => {
      const node = inputRef.current;
      if (!node) return;
      node.style.height = "auto";
      node.style.height = Math.min(node.scrollHeight, 160) + "px";
    }, [input]);
    async function send(text) {
      const question = (text !== void 0 ? text : input).trim();
      if (!question || sending) return;
      const history = messages.filter((item) => !item.pending).map((item) => ({ role: item.role, content: item.content }));
      const next = history.concat([{ role: "user", content: question }]);
      setMessages((previous) => previous.concat([
        { role: "user", content: question },
        { role: "assistant", content: "", pending: true }
      ]));
      setInput("");
      setSending(true);
      try {
        const result = await kb.chat({ id: dataset.id, messages: next, topK: dataset.config && dataset.config.topK || 6 });
        setMessages((previous) => {
          const copy = previous.slice();
          for (let index = copy.length - 1; index >= 0; index -= 1) {
            if (copy[index].pending) {
              copy[index] = {
                role: "assistant",
                content: result.answer || "",
                citations: result.citations || [],
                reason: result.reason,
                message: result.message,
                pending: false
              };
              break;
            }
          }
          return copy;
        });
      } catch (error) {
        setMessages((previous) => previous.map((item) => item.pending ? { role: "assistant", content: "", reason: "error", message: error.message } : item));
        onNotify(error.message, "error");
      } finally {
        setSending(false);
        if (inputRef.current) inputRef.current.focus();
      }
    }
    function onKeyDown(event) {
      if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        send();
      }
    }
    return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "fkb-chat", children: [
      /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "fkb-chat-body", ref: bodyRef, children: [
        model && !model.available ? /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "fkb-chat-warn", children: [
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Icon, { name: "alert", size: 14 }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { children: model.present ? "模型未就绪：宿主没有可用的 API Key，问答只会返回检索到的资料片段。" : "服务端没有提供模型服务（若是刚更新过插件，请完全退出应用再打开）。" })
        ] }) : null,
        /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "fkb-chat-inner" + (messages.length === 0 ? " is-empty" : ""), children: [
          messages.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "fkb-chat-empty", children: [
            /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "fkb-chat-brand", children: [
              /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Icon, { name: "database", size: 15 }),
              /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { children: "知识库" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("h3", { children: [
              "向「",
              dataset.name,
              "」提问"
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("p", { children: "只基于已训练的资料作答，并标注引用分段。" })
          ] }) : null,
          messages.map((message, index) => {
            if (message.role === "user") {
              return /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "fkb-msg fkb-msg-user", children: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "fkb-bubble", children: message.content }) }, index);
            }
            const failed = message.reason && message.reason !== "ok";
            return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "fkb-msg", children: [
              /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: "fkb-avatar", children: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Icon, { name: "sparkle", size: 15 }) }),
              /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "fkb-msg-body", children: [
                message.pending ? /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("span", { className: "fkb-typing", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("i", {}),
                  /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("i", {}),
                  /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("i", {})
                ] }) : message.content ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "fkb-answer", children: renderAnswer(message.content) }) : /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "fkb-notice fkb-notice-danger", style: { marginBottom: 8 }, children: [
                  /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Icon, { name: "alert", size: 15 }),
                  /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { children: message.message || "没有得到回答" })
                ] }),
                failed && message.content ? /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "fkb-row-wrap", style: { marginTop: 6 }, children: [
                  /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Tag, { tone: "warn", children: "未接入模型" }),
                  /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: "fkb-muted", children: message.message })
                ] }) : null,
                message.pending ? null : /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(CitationList, { message, onOpenFile })
              ] })
            ] }, index);
          })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "fkb-composer", children: [
        /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "fkb-composer-card", children: [
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
            "textarea",
            {
              ref: inputRef,
              rows: 1,
              "aria-label": "向知识库提问",
              placeholder: "向知识库提问，Enter 发送，Shift + Enter 换行",
              value: input,
              onChange: (event) => setInput(event.target.value),
              onKeyDown
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
            "button",
            {
              type: "button",
              className: "fkb-send",
              "aria-label": "发送",
              title: "发送",
              disabled: sending || !input.trim(),
              onClick: () => send(),
              children: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Icon, { name: "arrowUp", size: 16, stroke: 2 })
            }
          )
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "fkb-composer-hint", children: [
          "回答来自「",
          dataset.name,
          "」已训练的 ",
          dataset.stats && dataset.stats.chunks || 0,
          " 个分段；答案里的 [n] 对应引用资料。"
        ] })
      ] })
    ] });
  }

  // plugins/planb/planb-knowledge-base/client/drawers/search.jsx
  var import_react5 = __toESM(__require("react"));
  var import_jsx_runtime5 = __require("react/jsx-runtime");
  function SearchDrawer({ open, onClose, datasets, currentId, onOpenFile }) {
    const [ids, setIds] = (0, import_react5.useState)(currentId ? [currentId] : []);
    const [query, setQuery] = (0, import_react5.useState)("");
    const [topK, setTopK] = (0, import_react5.useState)(8);
    const [threshold, setThreshold] = (0, import_react5.useState)(0);
    const [kind, setKind] = (0, import_react5.useState)("all");
    const [result, setResult] = (0, import_react5.useState)(null);
    const [loading, setLoading] = (0, import_react5.useState)(false);
    const [error, setError] = (0, import_react5.useState)("");
    (0, import_react5.useEffect)(() => {
      if (!open) return;
      setIds(currentId ? [currentId] : datasets.map((item) => item.id));
      setResult(null);
      setError("");
    }, [open, currentId]);
    function toggle(id) {
      setIds((previous) => previous.includes(id) ? previous.filter((item) => item !== id) : previous.concat([id]));
    }
    async function run() {
      const text = query.trim();
      if (!text) {
        setError("请输入查询内容");
        return;
      }
      if (!ids.length) {
        setError("至少选一个知识库");
        return;
      }
      setLoading(true);
      setError("");
      try {
        const data = await kb.search({ ids, query: text, topK, threshold, kind });
        setResult(data);
      } catch (searchError) {
        setError(searchError.message);
      } finally {
        setLoading(false);
      }
    }
    return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
      Drawer,
      {
        open,
        onClose,
        title: "搜索测试",
        subtitle: "先看命中的分段，再决定要不要让模型回答",
        footer: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(import_jsx_runtime5.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "fkb-muted", children: result ? "命中 " + result.hits.length + " 段 · " + result.took + " ms" : "支持料号、材料、板厚、图层名、图纸文字" }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Button, { variant: "primary", icon: "search", onClick: run, disabled: loading, children: loading ? "检索中…" : "开始检索" })
        ] }),
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Field, { label: "知识库", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "fkb-hint-chips", children: datasets.map((dataset) => /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Chip, { active: ids.includes(dataset.id), onClick: () => toggle(dataset.id), children: dataset.name }, dataset.id)) }) }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Field, { label: "查询", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
            "input",
            {
              className: "fkb-input",
              placeholder: "例如：T301-main / 折弯半径 / M6 沉头孔 / HOLE 图层",
              value: query,
              autoFocus: true,
              onChange: (event) => setQuery(event.target.value),
              onKeyDown: (event) => {
                if (event.key === "Enter") run();
              }
            }
          ) }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "fkb-two", children: [
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Field, { label: "返回条数", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
              "input",
              {
                className: "fkb-input",
                type: "number",
                min: 1,
                max: 30,
                value: topK,
                onChange: (event) => setTopK(Math.max(1, Math.min(30, Number(event.target.value) || 1)))
              }
            ) }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Field, { label: "相关度阈值", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Range, { value: threshold, min: 0, max: 90, step: 5, onChange: setThreshold, ariaLabel: "相关度阈值" }) })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Field, { label: "类型", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
            Segmented,
            {
              size: "md",
              value: kind,
              onChange: setKind,
              options: [
                { value: "all", label: "全部" },
                { value: "doc", label: "文档" },
                { value: "drawing", label: "图纸" }
              ]
            }
          ) }),
          error ? /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "fkb-error", children: [
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Icon, { name: "alert", size: 16 }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { children: error })
          ] }) : null,
          result ? result.hits.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Empty, { icon: "search", title: "没有命中", desc: "换个检索词，或把相关度阈值调低一点。" }) : /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(import_jsx_runtime5.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "fkb-result-head", children: [
              /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("span", { children: [
                "命中 ",
                result.hits.length,
                " 段"
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("span", { children: [
                result.took,
                " ms"
              ] })
            ] }),
            result.hits.map((hit) => /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
              "button",
              {
                type: "button",
                className: "fkb-hit",
                onClick: () => onOpenFile(hit.datasetId, hit.path, hit.index),
                children: [
                  /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "fkb-hit-top", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("span", { className: "fkb-score" + (hit.similarity < 40 ? " is-low" : ""), children: [
                      hit.similarity,
                      "%"
                    ] }),
                    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Tag, { tone: hit.kind === "drawing" ? "drawing" : "doc", children: hit.ext.toUpperCase() }),
                    hit.match === "filename" ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Tag, { tone: "warn", children: "文件名" }) : null,
                    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("span", { className: "fkb-hit-file", children: [
                      hit.name,
                      " · 分段 ",
                      hit.index + 1
                    ] })
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "fkb-hit-text", children: highlight(hit.snippet, result.terms) }),
                  /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "fkb-hit-foot", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { children: hit.datasetName }),
                    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { children: "·" }),
                    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { children: hit.path })
                  ] })
                ]
              },
              hit.id
            ))
          ] }) : !error ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Empty, { icon: "sparkle", title: "还没有检索", desc: "输入一个查询词，看看知识库里最相关的分段长什么样。" }) : null
        ]
      }
    );
  }

  // plugins/planb/planb-knowledge-base/client/drawers/chunks.jsx
  var import_react6 = __toESM(__require("react"));

  // plugins/planb/planb-knowledge-base/client/ocr-state.js
  var UNAVAILABLE_REASON = /没有可 import|OCR 不可用|OCR 已在插件设置里关闭|OCR 模块未加载|找不到 OCR 脚本/;
  function ocrStateOf(meta) {
    if (!meta) return "none";
    if (meta.ocr) return "done";
    if (typeof meta.ocrState === "string" && meta.ocrState) return meta.ocrState;
    const reason = typeof meta.ocrReason === "string" ? meta.ocrReason : "";
    if (!reason) return "none";
    if (UNAVAILABLE_REASON.test(reason)) return "unavailable";
    if (reason.indexOf("未识别到文字") >= 0) return "empty";
    return "error";
  }
  function ocrMetaField(meta, withPages) {
    const state = ocrStateOf(meta);
    if (state === "done") {
      const suffix = withPages ? "，" + (meta.ocr.pages || 1) + " 页" : "";
      return ["OCR 识别", (meta.ocr.chars || 0) + " 字（" + (meta.ocr.engine || "macOS Vision") + suffix + "）"];
    }
    if (state === "empty") return ["OCR 未识别到文字", meta.ocrReason || "已执行 OCR，未识别到文字"];
    if (state === "unavailable") return ["OCR 不可用", meta.ocrReason || "OCR 不可用"];
    if (state === "error") return ["OCR 失败", meta.ocrReason || "OCR 执行失败"];
    if (state === "disabled") return ["OCR", "已在插件设置里关闭"];
    return [];
  }
  function ocrNotice(meta) {
    const state = ocrStateOf(meta);
    if (state === "done") return "已用 " + (meta.ocr.engine || "macOS Vision") + " OCR 识别 " + (meta.ocr.chars || 0) + " 字，图里的文字已进入检索；识别有误差，尺寸与材料以原图为准。";
    if (state === "unavailable") return "OCR 不可用，图片文字还没有进入检索：" + (meta.ocrReason || "未找到可用的 OCR 环境") + "。可以按文件名检索；装好依赖并重新训练后即可识别图里的文字。";
    if (state === "error") return "OCR 识别失败，图片文字还没有进入检索：" + (meta.ocrReason || "OCR 执行失败") + "。可以按文件名检索；修复后重新训练即可识别。";
    if (state === "empty") return "图片已做 OCR，但没有识别到文字；可能是纯图形/3D 渲染图，或文字过小、过模糊。可以按文件名检索，或补充同名 DXF/PDF 图纸。";
    if (state === "disabled") return "OCR 已在插件设置里关闭，图片文字还没有进入检索；开启 OCR 后重新训练即可识别。";
    return "图片已收录尺寸与元数据；图里的文字需要 OCR 可用才会进入检索。";
  }

  // plugins/planb/planb-knowledge-base/client/drawers/chunks.jsx
  var import_jsx_runtime6 = __require("react/jsx-runtime");
  var PREVIEWABLE = /* @__PURE__ */ new Set(["dxf", "dwg", "step", "stp", "iges", "igs", "stl", "svg", "pdf", "png", "jpg", "jpeg", "webp", "gif", "bmp"]);
  var PART_LABELS = {
    overview: "图纸概况",
    title: "标题栏",
    geometry: "几何轮廓",
    holes: "孔位",
    dimension: "尺寸公差",
    layer: "图层图块",
    process: "工艺路线",
    tech: "技术要求",
    text: "图纸文字",
    model: "模型结构",
    parts: "零件清单",
    image: "图片概况",
    product: "产品与零件",
    siblings: "同目录图纸",
    boundary: "解析边界",
    related: "同名文件",
    interpret: "图纸类型",
    meta: "文件信息",
    ai: "AI 解析",
    features: "加工特征",
    pcb: "PCB / EDA 概况",
    "pcb-parts": "PCB 器件",
    "pcb-nets": "PCB 网络",
    "pcb-stackup": "PCB 叠层",
    "pcb-routing": "PCB 布线",
    "pcb-text": "PCB 文字"
  };
  var META_LABELS = {
    units: "单位",
    size: "图幅",
    sizeMm: "外包尺寸",
    schema: "Schema",
    release: "版本",
    format: "格式",
    parts: "零件名",
    blocks: "图块",
    layers: "图层",
    layerCount: "图层数",
    triangles: "三角面片",
    bodies: "实体数",
    pages: "页数",
    sheets: "工作表",
    authors: "作者",
    preprocessor: "导出工具",
    originatingSystem: "来源系统",
    textCount: "文字数量",
    entityCount: "实体记录",
    title: "标题"
  };
  function stripExt(name, ext) {
    const suffix = "." + String(ext || "").toLowerCase();
    const text = String(name || "");
    if (suffix.length > 1 && text.toLowerCase().endsWith(suffix)) return text.slice(0, -suffix.length);
    return text;
  }
  function formatMeta(key, value) {
    if (value === void 0 || value === null || value === "") return "";
    if (key === "entities" && Array.isArray(value)) {
      return value.map((item) => Array.isArray(item) ? item[0] + " " + item[1] : String(item)).join("、");
    }
    if (Array.isArray(value)) return value.join("、");
    return String(value);
  }
  function ChunkDrawer({ open, datasetId, filePath, focusIndex, onClose, mode = "chunks", onNotify, onChanged }) {
    const [data, setData] = (0, import_react6.useState)(null);
    const [loading, setLoading] = (0, import_react6.useState)(false);
    const [error, setError] = (0, import_react6.useState)("");
    const [query, setQuery] = (0, import_react6.useState)("");
    const [renaming, setRenaming] = (0, import_react6.useState)(false);
    const [nameDraft, setNameDraft] = (0, import_react6.useState)("");
    const [savingName, setSavingName] = (0, import_react6.useState)(false);
    const [previewFailed, setPreviewFailed] = (0, import_react6.useState)(false);
    (0, import_react6.useEffect)(() => {
      if (!open || !datasetId || !filePath) return;
      let alive = true;
      setLoading(true);
      setError("");
      setPreviewFailed(false);
      setQuery("");
      kb.file(datasetId, filePath).then((result) => {
        if (!alive) return;
        setData(result);
        setNameDraft(result && result.file ? stripExt(result.file.name, result.file.ext) : "");
      }).catch((loadError) => {
        if (alive) setError(loadError.message);
      }).finally(() => {
        if (alive) setLoading(false);
      });
      return () => {
        alive = false;
      };
    }, [open, datasetId, filePath]);
    const chunks = (0, import_react6.useMemo)(() => {
      const list = data && data.chunks || [];
      const keyword = query.trim().toLowerCase();
      if (!keyword) return list;
      return list.filter((chunk) => (chunk.title + "\n" + chunk.text).toLowerCase().includes(keyword));
    }, [data, query]);
    const file = data && data.file;
    function reveal() {
      const api2 = typeof window !== "undefined" ? window.planb : null;
      if (!api2 || !api2.shell || typeof api2.shell.showItemInFolder !== "function") {
        if (onNotify) onNotify("当前环境不支持打开文件位置", "error");
        return;
      }
      if (!file || !file.abs) {
        if (onNotify) onNotify("拿不到文件的绝对路径（可能已被移动）", "error");
        return;
      }
      api2.shell.showItemInFolder(file.abs);
    }
    async function submitRename() {
      if (!nameDraft.trim()) return;
      setSavingName(true);
      try {
        const result = await kb.renameFile(datasetId, filePath, nameDraft);
        setRenaming(false);
        if (onNotify) onNotify(result.unchanged ? "文件名没有变化" : "已重命名为 " + result.name);
        if (onChanged) onChanged();
        onClose();
      } catch (renameError) {
        if (onNotify) onNotify(renameError.message, "error");
      } finally {
        setSavingName(false);
      }
    }
    const previewText = (0, import_react6.useMemo)(() => {
      const list = data && data.chunks || [];
      return list.slice().sort((a, b) => a.index - b.index).map((item) => String(item.text || "")).filter(Boolean).join("\n\n");
    }, [data]);
    const metaEntries = (0, import_react6.useMemo)(() => {
      if (!file || !file.meta) return [];
      const rows = [];
      const ai = file.meta.ai;
      if (ai) {
        const typeLabel = String(ai.documentType || "").trim();
        if (typeLabel) rows.push(["AI 资料类型", typeLabel + (ai.isManufacturing === false ? "（非制造资料）" : "")]);
        if (ai.graphicType) rows.push(["AI 图形类型", ai.graphicType]);
        if (ai.visualSummary) rows.push(["AI 画面描述", ai.visualSummary]);
        if (ai.summary) rows.push(["AI 内容摘要", ai.summary]);
      }
      const geometry = file.meta.modelGeometry;
      if (geometry && typeof geometry === "object") {
        if (Array.isArray(geometry.bboxMm) && geometry.bboxMm.length === 3) rows.push(["模型外包尺寸", geometry.bboxMm.join(" × ") + " mm"]);
        if (geometry.volumeMm3 !== void 0) rows.push(["模型体积", geometry.volumeMm3 + " mm³"]);
        if (geometry.areaMm2 !== void 0) rows.push(["模型表面积", geometry.areaMm2 + " mm²"]);
        if (geometry.solidCount !== void 0) rows.push(["拓扑数量", "实体 " + geometry.solidCount + " / 壳 " + geometry.shellCount + " / 面 " + geometry.faceCount + " / 边 " + geometry.edgeCount]);
        if (geometry.surfaceTypes && Object.keys(geometry.surfaceTypes).length) rows.push(["曲面类型", Object.entries(geometry.surfaceTypes).map(([key, value]) => key + " " + value).join("、")]);
        if (Array.isArray(geometry.holes) && geometry.holes.length) rows.push(["孔候选", geometry.holes.map((item) => "Φ" + item.diameterMm + " × " + item.count).join("、")]);
        if (geometry.featureCounts && Object.keys(geometry.featureCounts).length) {
          const featureLabels = { hole: "孔", pocket: "口袋/槽", step: "台阶", passage: "通道", chamfer: "倒角", fillet: "圆角" };
          rows.push(["加工特征", Object.entries(geometry.featureCounts).map(([key, count]) => (featureLabels[key] || key) + " " + count + " 个").join("、")]);
        }
      }
      const recognition = file.meta.recognition;
      if (recognition) {
        if (recognition.product) rows.push(["产品/图名", recognition.product]);
        if (recognition.drawingNo) rows.push(["图号/料号", recognition.drawingNo]);
        if (Array.isArray(recognition.parts) && recognition.parts.length) rows.push(["零件/部件", recognition.parts.slice(0, 12).join("、") + (recognition.parts.length > 12 ? " 等 " + recognition.parts.length + " 个" : "")]);
        if (Array.isArray(recognition.materials) && recognition.materials.length) rows.push(["材料", recognition.materials.join("、")]);
        if (Array.isArray(recognition.dimensions) && recognition.dimensions.length) rows.push(["关键尺寸", recognition.dimensions.slice(0, 10).join("、") + (recognition.dimensions.length > 10 ? " …" : "")]);
        if (recognition.size) rows.push(["外形尺寸", recognition.size]);
      }
      const ocrField = ocrMetaField(file.meta);
      if (ocrField.length) rows.push(ocrField);
      const pcb = file.meta.pcb;
      if (pcb && typeof pcb === "object") {
        if (pcb.format) rows.push(["工程格式", pcb.format]);
        if (pcb.title) rows.push(["工程 / 板名", pcb.title]);
        if (pcb.copperLayerCount) rows.push(["铜层数", String(pcb.copperLayerCount)]);
        if (pcb.thicknessMm !== void 0 && pcb.thicknessMm !== null) rows.push(["板厚", pcb.thicknessMm + " mm"]);
        if (Array.isArray(pcb.bboxMm)) rows.push(["板框尺寸", pcb.bboxMm.join(" × ") + " mm"]);
        if (pcb.footprintCount !== void 0) rows.push(["器件数", String(pcb.footprintCount)]);
        if (pcb.netCount !== void 0) rows.push(["网络数", String(pcb.netCount)]);
        if (pcb.holeCount !== void 0) rows.push(["钻孔数", String(pcb.holeCount)]);
      }
      const program = file.meta.program;
      if (program && typeof program === "object") {
        if (program.language) rows.push(["语言 / 格式", program.language]);
        if (program.programName) rows.push(["程序名", program.programName]);
        if (program.controller) rows.push(["控制器", program.controller]);
        if (Array.isArray(program.tools) && program.tools.length) rows.push(["刀具", program.tools.slice(0, 30).join("、")]);
        if (Array.isArray(program.workOffsets) && program.workOffsets.length) rows.push(["工件坐标系", program.workOffsets.join("、")]);
        if (program.ioCount !== void 0) rows.push(["IO 点", String(program.ioCount)]);
      }
      for (const [key, value] of Object.entries(file.meta)) {
        if (key === "entities") {
          const text2 = formatMeta("entities", value);
          if (text2) rows.push(["实体统计", text2]);
          continue;
        }
        const label = META_LABELS[key];
        const text = formatMeta(key, value);
        if (label && text) rows.push([label, text]);
      }
      return rows;
    }, [file]);
    return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(import_jsx_runtime6.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
        Drawer,
        {
          open,
          onClose,
          title: mode === "preview" ? "文件预览" : file ? file.name : "分段",
          subtitle: filePath,
          subtitlePath: true,
          width: 620,
          footer: /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(import_jsx_runtime6.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "fkb-muted", children: file ? file.ext.toUpperCase() + " · " + formatBytes(file.size) + (file.kind === "image" ? " · 图片" : "") + " · 共 " + (data && data.chunks || []).length + " 个分段" : "" }),
            /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("span", { className: "fkb-row", children: [
              mode === "preview" ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Button, { icon: "external", onClick: reveal, disabled: !file || !file.abs, children: "打开所在位置" }) : null,
              mode === "preview" ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
                Button,
                {
                  icon: "pencil",
                  disabled: !file,
                  onClick: () => {
                    setNameDraft(file ? stripExt(file.name, file.ext) : "");
                    setRenaming(true);
                  },
                  children: "重命名"
                }
              ) : null,
              /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Button, { onClick: onClose, children: "关闭" })
            ] })
          ] }),
          children: loading ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "fkb-skel-list", children: [0, 1, 2].map((key) => /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "fkb-skel fkb-shimmer" }, key)) }) : error ? /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "fkb-error", children: [
            /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Icon, { name: "alert", size: 15 }),
            /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { children: error })
          ] }) : file ? /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(import_jsx_runtime6.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "fkb-row-wrap", style: { marginBottom: 12 }, children: [
              /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Tag, { tone: file.kind === "drawing" ? "drawing" : "doc", children: file.kind === "drawing" ? "图纸" : file.kind === "image" ? "图片" : "文档" }),
              /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Tag, { children: file.extractor || file.ext.toUpperCase() }),
              /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(Tag, { tone: file.confidence === "low" ? "warn" : "ok", dot: true, children: [
                "抽取置信度 ",
                file.confidence === "high" ? "高" : file.confidence === "medium" ? "中" : "低"
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("span", { className: "fkb-muted", children: [
                "更新于 ",
                formatTime(file.mtime)
              ] })
            ] }),
            file.note ? /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "fkb-notice", children: [
              /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Icon, { name: "alert", size: 15 }),
              /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { children: file.note })
            ] }) : null,
            metaEntries.length ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "fkb-meta-grid", children: metaEntries.map(([label, value]) => /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "fkb-meta-item", children: [
              /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "fkb-meta-key", children: label }),
              /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "fkb-meta-val", title: value, children: value })
            ] }, label)) }) : null,
            PREVIEWABLE.has(file.ext) ? /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "fkb-preview-wrap fkb-pv-figure", children: [
              previewFailed ? /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "fkb-pv-figure-error", children: [
                /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Icon, { name: "image", size: 18 }),
                /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { children: "这个格式暂时生成不了内嵌预览，可点行末的「在右侧打开」用交互查看器打开。" })
              ] }) : /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
                "img",
                {
                  className: "fkb-preview-img fkb-pv-img",
                  src: kb.previewUrl(datasetId, file.path),
                  alt: file.name + " 预览",
                  loading: "lazy",
                  onError: () => setPreviewFailed(true)
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "fkb-pv-figure-note", children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { children: file.ext === "dxf" ? "DXF 自动生成的平面预览" : file.ext === "pdf" ? "PDF 第一页预览" : file.kind === "image" ? "图片预览" : file.ext === "stl" ? "STL 网格预览" : file.ext === "step" || file.ext === "stp" ? "STEP 模型预览" : file.ext === "iges" || file.ext === "igs" ? "IGES 模型预览" : "文件预览" }) })
            ] }) : null,
            file.kind === "image" ? /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "fkb-notice", children: [
              /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Icon, { name: "info", size: 15 }),
              /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { children: ocrNotice(file.meta || {}) })
            ] }) : null,
            mode === "preview" ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "fkb-preview-full", children: previewText ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Markdown, { text: previewText }) : /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Empty, { icon: "file", title: "没有可预览的内容", desc: "这个文件没有抽取到正文。" }) }) : /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(import_jsx_runtime6.Fragment, { children: [
              /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "fkb-input-wrap", style: { marginBottom: 12 }, children: [
                /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Icon, { name: "search", size: 14 }),
                /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
                  "input",
                  {
                    className: "fkb-input",
                    placeholder: "在当前文件的分段里查找",
                    value: query,
                    onChange: (event) => setQuery(event.target.value),
                    "aria-label": "在当前文件的分段里查找"
                  }
                )
              ] }),
              chunks.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Empty, { icon: "file", title: "没有匹配的分段", desc: "换个关键词试试。" }) : chunks.map((chunk) => {
                const focused = focusIndex === chunk.index;
                return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "fkb-chunk" + (focused ? " is-focused" : ""), children: [
                  /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "fkb-chunk-head", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("span", { className: "fkb-chunk-index", children: [
                      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Icon, { name: "layers", size: 13 }),
                      "分段 ",
                      chunk.index + 1,
                      chunk.part === "summary" ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Tag, { tone: "drawing", children: "图纸摘要" }) : null,
                      PART_LABELS[chunk.part] ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Tag, { tone: "drawing", children: PART_LABELS[chunk.part] }) : null
                    ] }),
                    /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("span", { className: "fkb-chunk-count", children: [
                      chunk.text.length,
                      " 字"
                    ] })
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "fkb-chunk-body", children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Markdown, { text: chunk.text }) })
                ] }, chunk.index);
              })
            ] })
          ] }) : null
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(
        Modal,
        {
          open: renaming,
          title: "重命名文件",
          onClose: () => setRenaming(false),
          footer: /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(import_jsx_runtime6.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Button, { onClick: () => setRenaming(false), children: "取消" }),
            /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Button, { variant: "primary", onClick: submitRename, disabled: savingName || !nameDraft.trim(), children: savingName ? "保存中…" : "保存" })
          ] }),
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("p", { className: "fkb-modal-note", children: "只改名称，后缀保持不变；改名会真实写入工作区，索引同步更新。" }),
            /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "fkb-field", children: [
              /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "fkb-field-label", children: "文件名" }),
              /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("span", { className: "fkb-rename-row", children: [
                /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
                  "input",
                  {
                    className: "fkb-input",
                    value: nameDraft,
                    onChange: (event) => setNameDraft(event.target.value),
                    onKeyDown: (event) => {
                      if (event.key === "Enter") submitRename();
                    },
                    "aria-label": "文件名（不含后缀）",
                    autoFocus: true
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "fkb-rename-ext", children: file && file.ext ? "." + file.ext : "" })
              ] })
            ] })
          ]
        }
      )
    ] });
  }

  // plugins/planb/planb-knowledge-base/client/drawers/preview.jsx
  var import_react7 = __toESM(__require("react"));
  var import_jsx_runtime7 = __require("react/jsx-runtime");
  var PREVIEWABLE2 = /* @__PURE__ */ new Set(["dxf", "dwg", "step", "stp", "iges", "igs", "stl", "svg", "pdf", "png", "jpg", "jpeg", "webp", "gif", "bmp"]);
  var APP_PREVIEWABLE = /* @__PURE__ */ new Set(["plc", "plcproj", "kicad_pro", "kicad_pcb", "kicad_sch", "eprj3", "esch2", "epcb2", "st", "il"]);
  function appPreviewLabel(ext) {
    if (ext === "pdf") return "PDF 预览";
    if (ext === "plc" || ext === "plcproj") return "PLC 工作台";
    if (["kicad_pro", "kicad_pcb", "kicad_sch", "eprj3", "esch2", "epcb2"].includes(ext)) return "PCB 工作台";
    if (ext === "st" || ext === "il") return "代码预览";
    return "图纸预览";
  }
  var PART_LABELS2 = {
    overview: "图纸概况",
    title: "标题栏",
    geometry: "几何轮廓",
    holes: "孔位",
    dimension: "尺寸公差",
    layer: "图层图块",
    process: "工艺路线",
    tech: "技术要求",
    text: "图纸文字",
    model: "模型结构",
    parts: "零件清单",
    image: "图片概况",
    product: "产品与零件",
    siblings: "同目录图纸",
    "image-text": "识别文字",
    product: "产品与零件",
    siblings: "同目录图纸",
    ocr: "OCR 说明",
    boundary: "解析边界",
    related: "同名文件",
    interpret: "图纸类型",
    meta: "文件信息",
    ai: "AI 解析",
    features: "加工特征",
    pcb: "PCB / EDA 概况",
    "pcb-parts": "PCB 器件",
    "pcb-nets": "PCB 网络",
    "pcb-stackup": "PCB 叠层",
    "pcb-routing": "PCB 布线",
    "pcb-text": "PCB 文字"
  };
  var FEATURE_LABELS = { hole: "孔", pocket: "口袋/槽", step: "台阶", passage: "通道", chamfer: "倒角", fillet: "圆角" };
  function featureSizeText(item) {
    const parts = [];
    if (item.diameterMm !== void 0 && item.diameterMm !== null) parts.push("Φ" + item.diameterMm + " mm");
    if (item.depthMm !== void 0 && item.depthMm !== null) parts.push("深 " + item.depthMm + " mm");
    return parts.join("，") || "—";
  }
  var ENTITY_HINTS = {
    LINE: "直线段，构成外轮廓、中心线与折断线",
    LWPOLYLINE: "多段线，通常是一段连续轮廓",
    POLYLINE: "多段线（旧版格式）",
    CIRCLE: "圆，常见于孔位、圆角、定位圆",
    ARC: "圆弧，常见于圆角与回转特征",
    TEXT: "单行文字，标题栏与技术要求",
    MTEXT: "多行文字，技术要求说明",
    DIMENSION: "尺寸标注",
    INSERT: "图块引用，对应零件或标准件",
    HATCH: "填充，表示剖面或封闭区域",
    ATTDEF: "图块属性定义",
    ATTRIB: "图块属性值",
    SPLINE: "样条曲线",
    ELLIPSE: "椭圆",
    POINT: "点",
    SOLID: "实体填充块",
    LEADER: "引线，指引标注",
    MLEADER: "多重引线"
  };
  var ENTITY_LABELS = {
    LINE: "直线",
    LWPOLYLINE: "多段线",
    POLYLINE: "多段线",
    CIRCLE: "圆",
    ARC: "圆弧",
    TEXT: "文字",
    MTEXT: "多行文字",
    DIMENSION: "尺寸标注",
    INSERT: "图块引用",
    HATCH: "填充",
    ATTDEF: "属性定义",
    ATTRIB: "属性值",
    SPLINE: "样条",
    ELLIPSE: "椭圆",
    POINT: "点",
    SOLID: "实体",
    LEADER: "引线",
    MLEADER: "引线"
  };
  var KIND_ICON = { drawing: "drawing", image: "image", doc: "file" };
  function stripExt2(name, ext) {
    const suffix = "." + String(ext || "").toLowerCase();
    const value = String(name || "");
    if (suffix.length > 1 && value.toLowerCase().endsWith(suffix)) return value.slice(0, -suffix.length);
    return value;
  }
  function PreviewDrawer({ open, datasetId, filePath, onClose, onNotify, onChanged }) {
    const [data, setData] = (0, import_react7.useState)(null);
    const [loading, setLoading] = (0, import_react7.useState)(false);
    const [error, setError] = (0, import_react7.useState)("");
    const [renaming, setRenaming] = (0, import_react7.useState)(false);
    const [nameDraft, setNameDraft] = (0, import_react7.useState)("");
    const [savingName, setSavingName] = (0, import_react7.useState)(false);
    const [openingPreview, setOpeningPreview] = (0, import_react7.useState)(false);
    const [previewFailed, setPreviewFailed] = (0, import_react7.useState)(false);
    (0, import_react7.useEffect)(() => {
      if (!open || !filePath) {
        setData(null);
        setError("");
        return void 0;
      }
      let alive = true;
      setLoading(true);
      setPreviewFailed(false);
      setError("");
      kb.file(datasetId, filePath).then((result) => {
        if (alive) setData(result);
      }).catch((loadError) => {
        if (alive) setError(loadError.message);
      }).finally(() => {
        if (alive) setLoading(false);
      });
      return () => {
        alive = false;
      };
    }, [open, datasetId, filePath]);
    const file = data && data.file;
    const recognition = file && file.meta && file.meta.recognition || null;
    const ai = file && file.meta && file.meta.ai || null;
    const modelGeometry = file && file.meta && file.meta.modelGeometry || null;
    const hasRecognition = Boolean(recognition && (recognition.product || recognition.drawingNo || recognition.size || recognition.parts && recognition.parts.length || recognition.materials && recognition.materials.length || recognition.dimensions && recognition.dimensions.length || recognition.related && recognition.related.length));
    const rows = (0, import_react7.useMemo)(() => {
      const meta = file && file.meta || {};
      const fields = meta.titleFields || {};
      const out = [];
      const push = (label, value) => {
        const text = value === void 0 || value === null ? "" : String(value).trim();
        if (text) out.push([label, text]);
      };
      if (!file) return out;
      const rec = meta.recognition;
      if (rec) {
        if (rec.product) push("识别产品", rec.product);
        if (rec.drawingNo) push("识别图号", rec.drawingNo);
        if (rec.materials && rec.materials.length) push("识别材料", rec.materials.join("、"));
        if (rec.parts && rec.parts.length) push("识别零件", rec.parts.slice(0, 12).join("、") + (rec.parts.length > 12 ? " 等 " + rec.parts.length + " 个" : ""));
        if (rec.size) push("外形尺寸", rec.size);
        if (rec.dimensions && rec.dimensions.length) push("关键尺寸", rec.dimensions.slice(0, 10).join("、") + (rec.dimensions.length > 10 ? " …" : ""));
        if (rec.confidence) push("识别置信度", rec.confidence === "high" ? "高" : rec.confidence === "medium" ? "中" : "低");
      }
      if (file.kind === "drawing") {
        push("零件/图名", fields.partName);
        push("图号", fields.partNo);
        push("材料", fields.material);
        push("比例", fields.scale);
        push("图幅", fields.sheet || meta.size);
        push("外包尺寸", meta.sizeMm);
        push("单位", meta.units);
        push("图层数", meta.layerCount);
        push("文字实体", meta.textCount);
        const geometry = meta.modelGeometry;
        if (geometry && typeof geometry === "object") {
          if (Array.isArray(geometry.bboxMm) && geometry.bboxMm.length === 3) push("模型外包尺寸", geometry.bboxMm.join(" × ") + " mm");
          if (geometry.volumeMm3 !== void 0) push("模型体积", geometry.volumeMm3 + " mm³");
          if (geometry.areaMm2 !== void 0) push("模型表面积", geometry.areaMm2 + " mm²");
          if (geometry.solidCount !== void 0) push("拓扑数量", "实体 " + geometry.solidCount + " / 壳 " + geometry.shellCount + " / 面 " + geometry.faceCount + " / 边 " + geometry.edgeCount);
          if (geometry.surfaceTypes && Object.keys(geometry.surfaceTypes).length) push("曲面类型", Object.entries(geometry.surfaceTypes).map(([key, value]) => key + " " + value).join("、"));
          if (Array.isArray(geometry.holes) && geometry.holes.length) push("孔候选", geometry.holes.map((item) => "Φ" + item.diameterMm + " × " + item.count).join("、"));
        }
        if (meta.interpretation && meta.interpretation.kind) push("图纸类型", meta.interpretation.kind);
        if (meta.blocks && meta.blocks.length) push("图块", meta.blocks.slice(0, 8).join("、"));
      } else if (file.kind === "image") {
        push("像素尺寸", meta.dimensions);
        push("格式", meta.format);
        const ocrField = ocrMetaField(meta);
        if (ocrField.length) push(ocrField[0], ocrField[1]);
      } else {
        push("标题", meta.title);
        push("页数", meta.pages);
        push("工作表", meta.sheets);
        push("段落", meta.paragraphs);
        const ocrField = ocrMetaField(meta, true);
        if (ocrField.length) push(ocrField[0], ocrField[1]);
      }
      if (meta.pcb && typeof meta.pcb === "object") {
        const pcb = meta.pcb;
        if (pcb.format) push("工程格式", pcb.format);
        if (pcb.title) push("工程 / 板名", pcb.title);
        if (pcb.copperLayerCount) push("铜层数", pcb.copperLayerCount);
        if (pcb.thicknessMm !== void 0 && pcb.thicknessMm !== null) push("板厚", pcb.thicknessMm + " mm");
        if (Array.isArray(pcb.bboxMm)) push("板框尺寸", pcb.bboxMm.join(" × ") + " mm");
        else if (pcb.sizeMm) push("板框尺寸", pcb.sizeMm);
        if (pcb.footprintCount !== void 0) push("器件数", pcb.footprintCount);
        else if (pcb.componentCount !== void 0) push("器件数", pcb.componentCount);
        if (pcb.netCount !== void 0) push("网络数", pcb.netCount);
        if (pcb.padCount !== void 0) push("焊盘数", pcb.padCount);
        if (pcb.segmentCount !== void 0) push("走线段数", pcb.segmentCount);
        if (pcb.viaCount !== void 0) push("过孔数", pcb.viaCount);
        if (pcb.holeCount !== void 0) push("钻孔数", pcb.holeCount);
        if (pcb.layerCount !== void 0 && !pcb.copperLayerCount) push("层数", pcb.layerCount);
      }
      if (meta.program && typeof meta.program === "object") {
        const program = meta.program;
        if (program.category) push("程序类别", program.category === "plc" ? "PLC" : "CNC");
        if (program.language) push("语言 / 格式", program.language);
        if (program.programName) push("程序名", program.programName);
        if (program.programNumber) push("程序号", program.programNumber);
        if (program.controller) push("控制器", program.controller);
        if (Array.isArray(program.tools) && program.tools.length) push("刀具", program.tools.slice(0, 30).join("、"));
        if (Array.isArray(program.workOffsets) && program.workOffsets.length) push("工件坐标系", program.workOffsets.join("、"));
        if (Array.isArray(program.feedRates) && program.feedRates.length) push("进给 F", program.feedRates.slice(0, 20).join("、"));
        if (Array.isArray(program.spindleSpeeds) && program.spindleSpeeds.length) push("主轴转速 S", program.spindleSpeeds.slice(0, 20).join("、"));
        if (program.ioCount !== void 0) push("IO 点", program.ioCount);
        if (program.rungCount !== void 0) push("梯形图支路", program.rungCount);
      }
      return out;
    }, [file]);
    const entities = (0, import_react7.useMemo)(() => {
      const meta = file && file.meta || {};
      return Array.isArray(meta.entities) ? meta.entities.slice(0, 12) : [];
    }, [file]);
    const layers = (0, import_react7.useMemo)(() => {
      const meta = file && file.meta || {};
      return Array.isArray(meta.layerStats) ? meta.layerStats.slice(0, 10) : [];
    }, [file]);
    const chunks = (0, import_react7.useMemo)(() => {
      const list = data && data.chunks || [];
      return list.slice().sort((a, b) => a.index - b.index);
    }, [data]);
    const fullText = (0, import_react7.useMemo)(() => {
      return chunks.map((item) => String(item.text || "")).filter(Boolean).join("\n\n");
    }, [chunks]);
    async function openPreviewInApp() {
      if (!file || !file.abs) {
        if (onNotify) onNotify("拿不到文件的绝对路径，无法在右侧预览", "error");
        return;
      }
      setOpeningPreview(true);
      const opened = await openInAppPreview(file.abs);
      setOpeningPreview(false);
      if (!opened && onNotify) onNotify("当前环境不支持右侧图纸预览，可用「打开所在位置」交给系统程序打开", "info");
    }
    function reveal() {
      const api2 = typeof window !== "undefined" ? window.planb : null;
      if (!api2 || !api2.shell || typeof api2.shell.showItemInFolder !== "function") {
        if (onNotify) onNotify("当前环境不支持打开文件位置", "error");
        return;
      }
      if (!file || !file.abs) {
        if (onNotify) onNotify("拿不到文件的绝对路径", "error");
        return;
      }
      api2.shell.showItemInFolder(file.abs);
    }
    async function submitRename() {
      setSavingName(true);
      try {
        const result = await kb.renameFile(datasetId, filePath, nameDraft);
        setRenaming(false);
        if (onNotify) onNotify(result.unchanged ? "文件名没有变化" : "已重命名为 " + result.name);
        if (onChanged) onChanged();
        onClose();
      } catch (renameError) {
        if (onNotify) onNotify(renameError.message, "error");
      } finally {
        setSavingName(false);
      }
    }
    return /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)(import_jsx_runtime7.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
        Drawer,
        {
          open,
          onClose,
          title: "文件预览",
          subtitle: filePath,
          subtitlePath: true,
          width: 660,
          footer: /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)(import_jsx_runtime7.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { className: "fkb-muted", children: file ? file.ext.toUpperCase() + " · " + formatBytes(file.size) : "" }),
            /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("span", { className: "fkb-row", children: [
              file && (PREVIEWABLE2.has(file.ext) || APP_PREVIEWABLE.has(file.ext)) && appPreviewSupported() ? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Button, { variant: "primary", icon: "eye", onClick: openPreviewInApp, disabled: openingPreview || !file.abs, children: openingPreview ? "打开中…" : file.kind === "image" ? "图片预览" : appPreviewLabel(file.ext) }) : null,
              /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Button, { icon: "external", onClick: reveal, disabled: !file || !file.abs, children: "打开所在位置" }),
              /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
                Button,
                {
                  icon: "pencil",
                  disabled: !file,
                  onClick: () => {
                    setNameDraft(file ? stripExt2(file.name, file.ext) : "");
                    setRenaming(true);
                  },
                  children: "重命名"
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Button, { onClick: onClose, children: "关闭" })
            ] })
          ] }),
          children: loading ? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { className: "fkb-skel-list", children: [0, 1, 2].map((key) => /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { className: "fkb-skel fkb-shimmer" }, key)) }) : error ? /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "fkb-error", children: [
            /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Icon, { name: "alert", size: 15 }),
            /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { children: error })
          ] }) : file ? /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "fkb-pv", children: [
            /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "fkb-pv-head", children: [
              /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("span", { className: "fkb-pv-name", children: [
                /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Icon, { name: KIND_ICON[file.kind] || "file", size: 15 }),
                /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("strong", { children: file.name })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("span", { className: "fkb-pv-badges", children: [
                /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Tag, { tone: file.kind === "drawing" ? "drawing" : "doc", children: file.ext.toUpperCase() }),
                /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { className: "fkb-muted", children: formatTime(file.mtime) })
              ] })
            ] }),
            file.note ? /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "fkb-notice", children: [
              /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Icon, { name: "info", size: 15 }),
              /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { children: file.note })
            ] }) : null,
            file && PREVIEWABLE2.has(file.ext) ? /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "fkb-pv-figure", children: [
              previewFailed ? /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "fkb-pv-figure-error", children: [
                /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Icon, { name: "image", size: 18 }),
                /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { children: "这个格式暂时生成不了内嵌预览，可点下面的「在右侧打开」用交互查看器打开。" })
              ] }) : /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
                "img",
                {
                  className: "fkb-pv-img",
                  src: kb.previewUrl(datasetId, file.path),
                  alt: file.name + " 预览",
                  loading: "lazy",
                  onError: () => setPreviewFailed(true)
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "fkb-pv-figure-note", children: [
                /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { children: file.ext === "dxf" ? "DXF 自动生成的平面预览" : file.ext === "pdf" ? "PDF 第一页预览" : file.kind === "image" ? "图片预览" : file.ext === "stl" ? "STL 网格预览" : file.ext === "step" || file.ext === "stp" ? "STEP 模型预览" : file.ext === "iges" || file.ext === "igs" ? "IGES 模型预览" : "文件预览" }),
                file.meta && file.meta.recognition && file.meta.recognition.confidence === "low" ? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("em", { children: "识别置信度低" }) : null
              ] })
            ] }) : null,
            ai ? /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "fkb-pv-card", children: [
              /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { className: "fkb-pv-card-title", children: "AI 内容分析" }),
              /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "fkb-pv-recog", children: [
                ai.documentType ? /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "fkb-pv-recog-main", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { children: "资料类型" }),
                  /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("strong", { children: ai.documentType })
                ] }) : null,
                ai.graphicType ? /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "fkb-pv-recog-main", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { children: "图形类型" }),
                  /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("strong", { children: ai.graphicType })
                ] }) : null,
                ai.visualSummary ? /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "fkb-pv-recog-main", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { children: "画面描述" }),
                  /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("strong", { children: ai.visualSummary })
                ] }) : null,
                typeof ai.isManufacturing === "boolean" ? /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "fkb-pv-recog-main", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { children: "制造资料" }),
                  /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("strong", { children: ai.isManufacturing ? "是" : "否" })
                ] }) : null,
                ai.summary ? /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "fkb-pv-recog-main", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { children: "内容摘要" }),
                  /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("strong", { children: ai.summary })
                ] }) : null,
                ai.process && ai.process.length ? /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "fkb-pv-tags", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { children: "工艺/工序" }),
                  /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { children: ai.process.map((item) => /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Tag, { tone: "doc", children: item }, item)) })
                ] }) : null,
                ai.features && ai.features.length ? /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "fkb-pv-tags", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { children: "结构/特征" }),
                  /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { children: ai.features.map((item) => /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Tag, { tone: "doc", children: item }, item)) })
                ] }) : null,
                ai.notes && ai.notes.length ? /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "fkb-pv-tags", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { children: "说明" }),
                  /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { children: ai.notes.map((item) => /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Tag, { tone: "warn", children: item }, item)) })
                ] }) : null,
                /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "fkb-pv-recog-main", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { children: "解析置信度" }),
                  /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("strong", { children: ai.confidence === "high" ? "高" : ai.confidence === "medium" ? "中" : "低" })
                ] })
              ] })
            ] }) : null,
            hasRecognition ? /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "fkb-pv-card", children: [
              /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { className: "fkb-pv-card-title", children: file.kind === "drawing" || file.kind === "image" || file.ext === "pdf" ? "图纸识别：产品 / 零件 / 尺寸" : "内容识别" }),
              /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "fkb-pv-recog", children: [
                recognition.product ? /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "fkb-pv-recog-main", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { children: "产品/图名" }),
                  /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("strong", { children: recognition.product })
                ] }) : null,
                recognition.drawingNo ? /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "fkb-pv-recog-main", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { children: "图号/料号" }),
                  /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("strong", { children: recognition.drawingNo })
                ] }) : null,
                recognition.size ? /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "fkb-pv-recog-main", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { children: "外形尺寸" }),
                  /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("strong", { children: recognition.size })
                ] }) : null,
                recognition.parts && recognition.parts.length ? /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "fkb-pv-tags", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { children: "零件" }),
                  /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { children: recognition.parts.slice(0, 24).map((item) => /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Tag, { tone: "doc", children: item }, item)) })
                ] }) : null,
                recognition.materials && recognition.materials.length ? /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "fkb-pv-tags", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { children: "材料" }),
                  /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { children: recognition.materials.map((item) => /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Tag, { tone: "drawing", children: item }, item)) })
                ] }) : null,
                recognition.dimensions && recognition.dimensions.length ? /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "fkb-pv-tags", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { children: "尺寸" }),
                  /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { children: recognition.dimensions.slice(0, 30).map((item) => /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Tag, { tone: "doc", children: item }, item)) })
                ] }) : null,
                recognition.related && recognition.related.length ? /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "fkb-pv-tags", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { children: "同目录相关" }),
                  /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { children: recognition.related.slice(0, 16).map((item) => /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Tag, { tone: "doc", children: item }, item)) })
                ] }) : null
              ] })
            ] }) : null,
            modelGeometry && (Array.isArray(modelGeometry.features) || modelGeometry.featureCounts) ? /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "fkb-pv-card", children: [
              /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { className: "fkb-pv-card-title", children: "加工特征清单（OCP 几何规则识别）" }),
              /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "fkb-pv-recog", children: [
                modelGeometry.featureCounts && Object.keys(modelGeometry.featureCounts).length ? /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "fkb-pv-recog-main", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { children: "特征统计" }),
                  /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("strong", { children: Object.entries(modelGeometry.featureCounts).map(([key, count]) => (FEATURE_LABELS[key] || key) + " " + count + " 个").join("、") })
                ] }) : null,
                modelGeometry.featureWarnings && modelGeometry.featureWarnings.length ? /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "fkb-pv-recog-main", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { children: "识别说明" }),
                  /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("strong", { children: modelGeometry.featureWarnings.slice(0, 4).join("；") })
                ] }) : null
              ] }),
              Array.isArray(modelGeometry.features) && modelGeometry.features.length ? /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("table", { className: "fkb-pv-table", children: [
                /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("tr", { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("th", { children: "特征" }),
                  /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("th", { children: "主要尺寸" }),
                  /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("th", { children: "外廓 (mm)" }),
                  /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("th", { children: "置信度" })
                ] }) }),
                /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("tbody", { children: modelGeometry.features.slice(0, 100).map((item, index) => /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("tr", { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("td", { children: FEATURE_LABELS[item.class] || item.class }),
                  /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("td", { children: featureSizeText(item) }),
                  /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("td", { children: Array.isArray(item.extentMm) ? item.extentMm.join(" × ") : "—" }),
                  /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("td", { children: item.confidence === "high" ? "高" : item.confidence === "medium" ? "中" : "低" })
                ] }, index)) })
              ] }) : /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { className: "fkb-muted", style: { marginTop: 6 }, children: "未识别到孔 / 口袋 / 台阶 / 通道 / 倒角 / 圆角特征。" }),
              Array.isArray(modelGeometry.features) && modelGeometry.features.length > 100 ? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { className: "fkb-muted", style: { marginTop: 6 }, children: "仅显示前 100 个特征。" }) : null
            ] }) : null,
            file && (PREVIEWABLE2.has(file.ext) || APP_PREVIEWABLE.has(file.ext)) && appPreviewSupported() ? /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "fkb-pv-previewbar", children: [
              /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Button, { variant: "primary", icon: "eye", onClick: openPreviewInApp, disabled: openingPreview || !file.abs, children: openingPreview ? "打开中…" : "在右侧打开" + appPreviewLabel(file.ext) }),
              /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { className: "fkb-muted", children: "交给 App 自带查看器：DXF 可交互、STEP/STL 可旋转、PDF 分页、图片可放大；DWG 依赖同名 DXF/PDF，PCB/PLC 工程由对应插件的工作台打开。" })
            ] }) : null,
            rows.length ? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { className: "fkb-pv-card", children: rows.map(([label, value]) => /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "fkb-pv-kv", children: [
              /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { children: label }),
              /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("strong", { title: value, children: value })
            ] }, label)) }) : null,
            file.kind === "drawing" && file.meta && file.meta.interpretation ? /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "fkb-pv-verdict", children: [
              /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Icon, { name: "info", size: 15 }),
              /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { children: file.meta.interpretation.summary })
            ] }) : null,
            entities.length ? /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "fkb-pv-card", children: [
              /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { className: "fkb-pv-card-title", children: "图形结构" }),
              /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("table", { className: "fkb-pv-table", children: [
                /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("tr", { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("th", { children: "实体" }),
                  /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("th", { children: "数量" }),
                  /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("th", { children: "含义" })
                ] }) }),
                /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("tbody", { children: entities.map(([key, count]) => /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("tr", { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("td", { children: (ENTITY_LABELS[key] || key) + " " + key }),
                  /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("td", { className: "fkb-pv-num", children: count }),
                  /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("td", { className: "fkb-muted", children: ENTITY_HINTS[key] || "" })
                ] }, key)) })
              ] }),
              layers.length ? /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "fkb-pv-layers", children: [
                "图层分布：",
                layers.map(([name, count]) => name + " " + count).join("、")
              ] }) : null
            ] }) : null,
            chunks.length ? /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "fkb-pv-card", children: [
              /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "fkb-pv-card-title", children: [
                "分段（",
                chunks.length,
                "）"
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { className: "fkb-pv-chunks", children: chunks.map((chunk) => /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("details", { className: "fkb-pv-chunk", children: [
                /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("summary", { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Tag, { tone: "drawing", children: PART_LABELS2[chunk.part] || chunk.part || "分段" }),
                  /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { className: "fkb-pv-chunk-title", title: chunk.title, children: chunk.title }),
                  /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("em", { children: [
                    String(chunk.text || "").length,
                    " 字"
                  ] })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { className: "fkb-pv-chunk-body", children: String(chunk.text || "").slice(0, 1600) })
              ] }, chunk.index)) })
            ] }) : null,
            fullText ? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { className: "fkb-pv-body", children: /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Markdown, { text: fullText }) }) : file.kind === "image" ? null : /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Empty, { icon: "file", title: "没有可显示的正文", desc: "这个文件没有抽取到文本内容。" })
          ] }) : null
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)(
        Modal,
        {
          open: renaming,
          title: "重命名文件",
          onClose: () => {
            if (!savingName) setRenaming(false);
          },
          footer: /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)(import_jsx_runtime7.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Button, { onClick: () => setRenaming(false), disabled: savingName, children: "取消" }),
            /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Button, { variant: "primary", onClick: submitRename, disabled: savingName || !nameDraft.trim(), children: savingName ? "保存中…" : "保存" })
          ] }),
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("p", { className: "fkb-modal-note", children: "只改名称，后缀保持不变；工作区里的文件会真实改名，索引同步更新。" }),
            /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "fkb-field", children: [
              /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { className: "fkb-field-label", children: "文件名" }),
              /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("span", { className: "fkb-rename-row", children: [
                /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
                  "input",
                  {
                    className: "fkb-input",
                    value: nameDraft,
                    onChange: (event) => setNameDraft(event.target.value),
                    "aria-label": "文件名（不含后缀）",
                    autoFocus: true
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("span", { className: "fkb-rename-ext", children: [
                  ".",
                  file ? file.ext : ""
                ] })
              ] })
            ] })
          ]
        }
      )
    ] });
  }

  // plugins/planb/planb-knowledge-base/client/drawers/import.jsx
  var import_react8 = __toESM(__require("react"));
  var import_jsx_runtime8 = __require("react/jsx-runtime");
  function ImportDrawer({ open, onClose, dataset, workspace, onDone, onNotify }) {
    const [roots, setRoots] = (0, import_react8.useState)([]);
    const [dir, setDir] = (0, import_react8.useState)("");
    const [jump, setJump] = (0, import_react8.useState)("");
    const [listing, setListing] = (0, import_react8.useState)(null);
    const [loading, setLoading] = (0, import_react8.useState)(false);
    const [error, setError] = (0, import_react8.useState)("");
    const [manual, setManual] = (0, import_react8.useState)("");
    const [force, setForce] = (0, import_react8.useState)(false);
    const [busy, setBusy] = (0, import_react8.useState)(false);
    (0, import_react8.useEffect)(() => {
      if (!open) return;
      setRoots(Array.isArray(dataset.roots) ? dataset.roots.slice() : []);
      setDir(dataset.roots && dataset.roots[0] || workspace || "");
      setJump("");
      setError("");
      setManual("");
      setForce(false);
    }, [open, dataset.id]);
    (0, import_react8.useEffect)(() => {
      if (!open || !dir) return;
      let alive = true;
      setLoading(true);
      setError("");
      kb.browse(dir).then((result) => {
        if (alive) setListing(result);
      }).catch((browseError) => {
        if (alive) {
          setError(browseError.message);
          setListing(null);
        }
      }).finally(() => {
        if (alive) setLoading(false);
      });
      return () => {
        alive = false;
      };
    }, [open, dir]);
    function addRoot(value) {
      const target = String(value || "").trim();
      if (!target) return;
      setRoots((previous) => previous.includes(target) ? previous : previous.concat([target]));
    }
    async function chooseNativeFolders() {
      try {
        const folders = await pickNativeFolders();
        if (!folders.length) return;
        setRoots((previous) => {
          const next = previous.slice();
          for (const folder of folders) if (!next.includes(folder)) next.push(folder);
          return next;
        });
        if (folders[0]) setDir(folders[0]);
        onNotify("已加入 " + folders.length + " 个资料目录");
      } catch (error2) {
        onNotify(error2.message || String(error2), "error");
      }
    }
    async function train() {
      setBusy(true);
      try {
        await kb.update({ id: dataset.id, roots });
        await kb.scan(dataset.id, force);
        onNotify("已开始训练：" + roots.length + " 个资料目录");
        onDone();
        onClose();
      } catch (trainError) {
        onNotify(trainError.message, "error");
      } finally {
        setBusy(false);
      }
    }
    return /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)(
      Drawer,
      {
        open,
        onClose,
        title: "数据导入",
        subtitle: dataset.name,
        width: 600,
        footer: /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)(import_jsx_runtime8.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("label", { className: "fkb-row", style: { fontSize: 14, color: "var(--ink-2)", cursor: "pointer" }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("input", { className: "fkb-check", type: "checkbox", checked: force, onChange: (event) => setForce(event.target.checked) }),
            "忽略缓存，全量重抽"
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "fkb-row", children: [
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Button, { onClick: onClose, children: "取消" }),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Button, { variant: "primary", icon: "refresh", onClick: train, disabled: busy || !roots.length, children: busy ? "提交中…" : "保存范围并训练" })
          ] })
        ] }),
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Field, { label: "资料范围（" + roots.length + "）", hint: "可以选整个目录，也可以只挑几个文件；训练时按目录递归扫描，跳过隐藏目录与 node_modules 等构建产物。", children: /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { style: { width: "100%" }, children: [
            roots.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("div", { className: "fkb-field-hint", children: "还没有添加资料范围。" }) : null,
            roots.map((root) => /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "fkb-rootrow", children: [
              /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Icon, { name: "folder", size: 14 }),
              /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("span", { title: root, children: root }),
              /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(IconButton, { size: "sm", tone: "danger", icon: "close", title: "移除", onClick: () => setRoots(roots.filter((item) => item !== root)) })
            ] }, root))
          ] }) }),
          /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "fkb-row", style: { width: "100%", marginBottom: 16 }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Button, { icon: "folder", onClick: () => {
              void chooseNativeFolders();
            }, children: "选择文件夹…" }),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("span", { className: "fkb-field-hint", children: "从系统窗口选任意本地目录（可多选）" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Field, { label: "目录浏览器", hint: workspace ? "工作区：" + workspace : void 0, children: /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "fkb-browser", style: { width: "100%" }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "fkb-browser-head", children: [
              /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(IconButton, { size: "sm", icon: "chevronLeft", title: "上一级", disabled: !listing || !listing.parent, onClick: () => listing && listing.parent && setDir(listing.parent) }),
              /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(IconButton, { size: "sm", icon: "database", title: "工作区", onClick: () => workspace && setDir(workspace) }),
              /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("span", { className: "fkb-browser-path", title: dir, children: dir }),
              /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Button, { size: "sm", variant: "soft", onClick: () => addRoot(dir), disabled: !dir, children: "加入此目录" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "fkb-browser-jump", children: [
              /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
                "input",
                {
                  className: "fkb-input fkb-input-sm",
                  placeholder: "输入任意本地目录的绝对路径（支持 ~），回车打开",
                  "aria-label": "输入目录路径",
                  value: jump,
                  onChange: (event) => setJump(event.target.value),
                  onKeyDown: (event) => {
                    if (event.key === "Enter" && jump.trim()) setDir(jump.trim());
                  }
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Button, { size: "sm", icon: "chevronRight", onClick: () => {
                if (jump.trim()) setDir(jump.trim());
              }, children: "前往" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "fkb-browser-list", children: [
              loading ? /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("div", { className: "fkb-browser-empty", children: "读取中…" }) : null,
              !loading && error ? /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("div", { className: "fkb-browser-empty", children: error }) : null,
              !loading && !error && listing && listing.items.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("div", { className: "fkb-browser-empty", children: "这个目录里没有可索引的文件。" }) : null,
              !loading && !error && listing ? listing.items.map((item) => /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)(
                "div",
                {
                  className: "fkb-browser-row" + (item.type === "dir" ? " is-dir" : ""),
                  onClick: () => item.type === "dir" ? setDir(item.path) : addRoot(item.path),
                  children: [
                    /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Icon, { name: item.type === "dir" ? "folder" : item.kind === "drawing" ? "drawing" : "file", size: 14 }),
                    /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("span", { className: "fkb-browser-name", title: item.name, children: item.name }),
                    /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("span", { className: "fkb-browser-meta", children: item.type === "dir" ? item.items + " 项" : formatBytes(item.size) }),
                    item.type === "dir" ? /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Icon, { name: "chevronRight", size: 13 }) : /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Tag, { tone: item.kind === "drawing" ? "drawing" : "doc", children: item.ext.toUpperCase() })
                  ]
                },
                item.path
              )) : null
            ] })
          ] }) }),
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Field, { label: "手动添加路径", children: /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "fkb-row", style: { width: "100%" }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
              "input",
              {
                className: "fkb-input",
                placeholder: "绝对路径，或工作区内的相对目录（如 图纸/钣金）",
                value: manual,
                onChange: (event) => setManual(event.target.value),
                onKeyDown: (event) => {
                  if (event.key === "Enter") {
                    addRoot(manual);
                    setManual("");
                  }
                }
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Button, { icon: "plus", onClick: () => {
              addRoot(manual);
              setManual("");
            }, children: "添加" })
          ] }) }),
          roots.length ? /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: "fkb-notice", children: [
            /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Icon, { name: "info", size: 15 }),
            /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("span", { children: [
              "训练会重新扫描以上范围：",
              roots.map((root) => shortPath(root, 34)).join("、"),
              "。未变化的文件走缓存，只重抽新增、改动过的文件，以及上次没做成 OCR 的图片。"
            ] })
          ] }) : /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(Empty, { icon: "folder", title: "先添加资料范围", desc: "用上面的目录浏览器进入项目目录，点「加入此目录」。" })
        ]
      }
    );
  }

  // plugins/planb/planb-knowledge-base/client/views/graph.jsx
  var import_react9 = __toESM(__require("react"));
  var import_jsx_runtime9 = __require("react/jsx-runtime");
  var WIDTH = 1280;
  var HEIGHT = 760;
  function productName() {
    try {
      return window.__PLANB__.useApp.getState().settings.brand.name || "iuniva";
    } catch (error) {
      return "iuniva";
    }
  }
  var MAX_VISIBLE = 240;
  var MIN_ZOOM = 0.45;
  var MAX_ZOOM = 2.6;
  var ZOOM_FACTOR = 1.16;
  var POP_GAP = 14;
  var POP_MARGIN = 10;
  var MAX_POP_PROPS = 14;
  var MAX_POP_DOCS = 5;
  var MAX_POP_LINKS = 18;
  var TYPES = [
    { id: "product", label: "产品" },
    { id: "part", label: "零件" },
    { id: "bom", label: "BOM" },
    { id: "drawing", label: "图纸" },
    { id: "material", label: "材料" },
    { id: "process", label: "工艺" },
    { id: "feature", label: "特征" },
    { id: "doc", label: "文档" }
  ];
  var TYPE_LABEL = Object.fromEntries(TYPES.map((item) => [item.id, item.label]));
  var TYPE_CLASS = Object.fromEntries(TYPES.map((item) => [item.id, "is-" + item.id]));
  var TYPE_ORDER = new Map(TYPES.map((item, index) => [item.id, index]));
  var DEFAULT_TYPE_IDS = ["product", "part", "drawing", "material", "bom"];
  var DEFAULT_TYPES = new Set(DEFAULT_TYPE_IDS);
  var RING = {
    product: 0.16,
    part: 0.42,
    bom: 0.5,
    material: 0.62,
    drawing: 0.82,
    process: 0.7,
    feature: 0.9,
    doc: 0.55
  };
  var RADIUS = {
    product: 14,
    bom: 10,
    part: 9,
    drawing: 9,
    material: 9,
    process: 7,
    feature: 6,
    doc: 6
  };
  var ALWAYS_LABEL = /* @__PURE__ */ new Set(["product", "part", "drawing", "material"]);
  var NOISE_EDGE_TYPES = /* @__PURE__ */ new Set(["next", "requires", "same_as", "has_feature"]);
  var PROP_LABELS = {
    partNo: "图号",
    material: "材料",
    qty: "数量",
    unit: "单位",
    equipment: "设备",
    note: "备注",
    source: "来源",
    count: "数量",
    detail: "详情",
    role: "角色",
    scale: "比例",
    sheet: "图幅",
    drawing: "图纸",
    format: "格式",
    extra: "规格/表面",
    kind: "类别",
    seq: "工序号",
    time: "工时",
    params: "参数",
    process: "工艺",
    version: "版本",
    supplier: "供应商",
    name: "名称",
    partName: "零件名",
    supply: "供应类型",
    rows: "行数",
    header: "表头",
    entities: "图元",
    size: "尺寸",
    units: "单位",
    confidence: "置信度"
  };
  var EMPTY_GRAPH = { nodes: [], edges: [], stats: { nodes: 0, edges: 0, types: {} } };
  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }
  function truncateLabel(value, max = 12) {
    const chars = Array.from(String(value || ""));
    return chars.length > max ? chars.slice(0, max).join("") + "…" : chars.join("");
  }
  function nodeText(node) {
    return [node.label, node.id].concat(
      node.props && typeof node.props === "object" ? Object.values(node.props).filter((item) => typeof item === "string" || typeof item === "number").map(String) : []
    ).join(" ").toLowerCase();
  }
  function formatPropValue(value) {
    if (Array.isArray(value)) {
      return value.map((item) => {
        if (Array.isArray(item)) return item.filter((part) => part !== "" && part !== null && part !== void 0).join(" ");
        if (item && typeof item === "object") return JSON.stringify(item);
        return String(item);
      }).filter(Boolean).join("、");
    }
    if (value && typeof value === "object") return JSON.stringify(value);
    return String(value);
  }
  function propEntries(props) {
    if (!props || typeof props !== "object") return [];
    const entries = [];
    for (const [key, value] of Object.entries(props)) {
      if (value === "" || value === null || value === void 0) continue;
      if (Array.isArray(value) && value.length === 0) continue;
      entries.push([key, PROP_LABELS[key] || key, formatPropValue(value)]);
      if (entries.length >= MAX_POP_PROPS) break;
    }
    return entries;
  }
  function degreeMap(edges) {
    const map = /* @__PURE__ */ new Map();
    for (const edge of edges) {
      map.set(edge.source, (map.get(edge.source) || 0) + 1);
      map.set(edge.target, (map.get(edge.target) || 0) + 1);
    }
    return map;
  }
  function layoutGraph(nodes, edges) {
    const positions = /* @__PURE__ */ new Map();
    if (!nodes.length) return positions;
    const centerX = WIDTH / 2;
    const centerY = HEIGHT / 2;
    const spread = nodes.length <= 24 ? 1.45 : nodes.length <= 60 ? 1.22 : nodes.length <= 120 ? 1.08 : nodes.length <= 180 ? 1 : 0.9;
    const radiusX = WIDTH * 0.38;
    const radiusY = HEIGHT * 0.38;
    const byType = /* @__PURE__ */ new Map();
    for (const node of nodes) {
      const list = byType.get(node.type) || [];
      list.push(node);
      byType.set(node.type, list);
    }
    const anchors = /* @__PURE__ */ new Map();
    for (const [type, list] of byType) {
      const coefficient = RING[type] === void 0 ? 0.78 : RING[type];
      const offset = (TYPE_ORDER.get(type) || 0) * 2.399;
      list.forEach((node, index) => {
        const angle = index / Math.max(1, list.length) * Math.PI * 2 + offset;
        const spot = {
          x: centerX + Math.cos(angle) * radiusX * coefficient * spread,
          y: centerY + Math.sin(angle) * radiusY * coefficient * spread
        };
        positions.set(node.id, { ...spot, vx: 0, vy: 0 });
        anchors.set(node.id, spot);
      });
    }
    const visible = new Set(nodes.map((node) => node.id));
    const links = edges.filter((edge) => visible.has(edge.source) && visible.has(edge.target));
    const iterations = 80;
    const repulsion = nodes.length > 160 ? 3200 : 1500;
    const natural = 100;
    const boundary = 52;
    for (let step = 0; step < iterations; step += 1) {
      for (const node of nodes) {
        const point = positions.get(node.id);
        point.vx *= 0.82;
        point.vy *= 0.82;
      }
      for (let i = 0; i < nodes.length; i += 1) {
        const a = positions.get(nodes[i].id);
        for (let j = i + 1; j < nodes.length; j += 1) {
          const b = positions.get(nodes[j].id);
          let dx = a.x - b.x;
          let dy = a.y - b.y;
          let distance2 = dx * dx + dy * dy;
          if (distance2 < 1) {
            dx = (i % 2 === 0 ? 1 : -1) * 0.5;
            dy = (j % 2 === 0 ? 1 : -1) * 0.5;
            distance2 = 0.25;
          }
          if (distance2 > 320 * 320) continue;
          const force = repulsion / distance2;
          const distance = Math.sqrt(distance2);
          a.vx += dx / distance * force;
          a.vy += dy / distance * force;
          b.vx -= dx / distance * force;
          b.vy -= dy / distance * force;
        }
      }
      for (const edge of links) {
        const a = positions.get(edge.source);
        const b = positions.get(edge.target);
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const distance = Math.sqrt(dx * dx + dy * dy) || 1;
        const force = (distance - natural) * 2e-3;
        a.vx += dx / distance * force;
        a.vy += dy / distance * force;
        b.vx -= dx / distance * force;
        b.vy -= dy / distance * force;
      }
      for (const node of nodes) {
        const point = positions.get(node.id);
        const anchor = anchors.get(node.id);
        point.vx += (anchor.x - point.x) * 0.05;
        point.vy += (anchor.y - point.y) * 0.05;
        if (point.x < boundary) point.vx += (boundary - point.x) * 0.08;
        if (point.x > WIDTH - boundary) point.vx -= (point.x - (WIDTH - boundary)) * 0.08;
        if (point.y < boundary) point.vy += (boundary - point.y) * 0.08;
        if (point.y > HEIGHT - boundary) point.vy -= (point.y - (HEIGHT - boundary)) * 0.08;
        point.vx = clamp(point.vx, -8, 8);
        point.vy = clamp(point.vy, -8, 8);
        point.x = clamp(point.x + point.vx, 20, WIDTH - 20);
        point.y = clamp(point.y + point.vy, 20, HEIGHT - 20);
      }
    }
    return positions;
  }
  function GraphView({ datasetId, onOpenFile, onNotify }) {
    const [data, setData] = (0, import_react9.useState)(null);
    const [loading, setLoading] = (0, import_react9.useState)(true);
    const [error, setError] = (0, import_react9.useState)("");
    const [query, setQuery] = (0, import_react9.useState)("");
    const [activeTypes, setActiveTypes] = (0, import_react9.useState)(() => new Set(DEFAULT_TYPE_IDS));
    const [relationMode, setRelationMode] = (0, import_react9.useState)("key");
    const [selectedId, setSelectedId] = (0, import_react9.useState)(null);
    const [zoom, setZoom] = (0, import_react9.useState)(1);
    const [pan, setPan] = (0, import_react9.useState)({ x: 0, y: 0 });
    const [canvasSize, setCanvasSize] = (0, import_react9.useState)({ width: 0, height: 0 });
    const [popupSize, setPopupSize] = (0, import_react9.useState)({ width: 0, height: 0 });
    const canvasRef = (0, import_react9.useRef)(null);
    const popupRef = (0, import_react9.useRef)(null);
    const dragRef = (0, import_react9.useRef)(null);
    const movedRef = (0, import_react9.useRef)(false);
    const loadSeq = (0, import_react9.useRef)(0);
    const load = (0, import_react9.useCallback)(async () => {
      const seq = loadSeq.current + 1;
      loadSeq.current = seq;
      setLoading(true);
      setError("");
      try {
        const result = await kb.graph(datasetId);
        if (seq !== loadSeq.current) return;
        const next = result.graph || {};
        setData({
          nodes: Array.isArray(next.nodes) ? next.nodes : [],
          edges: Array.isArray(next.edges) ? next.edges : [],
          stats: next.stats || { nodes: 0, edges: 0, types: {} }
        });
      } catch (loadError) {
        if (seq !== loadSeq.current) return;
        const message = loadError instanceof Error ? loadError.message : String(loadError);
        setError(message.includes("404") ? "宿主半部还是旧版本：没有 /kb/api/graph 路由。请彻底退出 " + productName() + "（不是只关窗口）后重新启动；如果用的是已打包应用，需要重新打包插件资源。" : message);
      } finally {
        if (seq === loadSeq.current) setLoading(false);
      }
    }, [datasetId]);
    (0, import_react9.useEffect)(() => {
      void load();
    }, [load]);
    (0, import_react9.useEffect)(() => {
      setSelectedId(null);
      setQuery("");
      setRelationMode("key");
      setActiveTypes(new Set(DEFAULT_TYPE_IDS));
      setZoom(1);
      setPan({ x: 0, y: 0 });
    }, [datasetId]);
    const graph = data || EMPTY_GRAPH;
    const nodeCount = graph.nodes.length;
    (0, import_react9.useEffect)(() => {
      const node = canvasRef.current;
      if (!node) return void 0;
      const sync = () => {
        const width = node.clientWidth;
        const height = node.clientHeight;
        setCanvasSize((previous) => previous.width === width && previous.height === height ? previous : { width, height });
      };
      sync();
      if (typeof ResizeObserver === "undefined") {
        window.addEventListener("resize", sync);
        return () => window.removeEventListener("resize", sync);
      }
      const observer = new ResizeObserver(sync);
      observer.observe(node);
      return () => observer.disconnect();
    }, [loading, error, nodeCount]);
    const degrees = (0, import_react9.useMemo)(() => degreeMap(graph.edges || []), [graph.edges]);
    const nodeById = (0, import_react9.useMemo)(() => new Map((graph.nodes || []).map((node) => [node.id, node])), [graph.nodes]);
    const typeStats = graph.stats && graph.stats.types || {};
    const existingTypes = (0, import_react9.useMemo)(() => TYPES.filter((type) => typeStats[type.id]), [typeStats]);
    const totalNodes = graph.stats && graph.stats.nodes || nodeCount;
    const totalEdges = graph.stats && graph.stats.edges || (graph.edges || []).length;
    const visibleNodes = (0, import_react9.useMemo)(() => {
      const keyword = query.trim().toLowerCase();
      let nodes = (graph.nodes || []).filter((node) => activeTypes.has(node.type));
      if (keyword) {
        const matched = new Set(nodes.filter((node) => nodeText(node).includes(keyword)).map((node) => node.id));
        const expanded = new Set(matched);
        for (const edge of graph.edges || []) {
          if (matched.has(edge.source)) expanded.add(edge.target);
          if (matched.has(edge.target)) expanded.add(edge.source);
        }
        nodes = nodes.filter((node) => expanded.has(node.id));
      }
      if (nodes.length > MAX_VISIBLE) {
        nodes = nodes.slice().sort((a, b) => {
          const priority = (node) => node.type === "product" ? 2 : node.type === "bom" ? 1 : 0;
          return priority(b) - priority(a) || (degrees.get(b.id) || 0) - (degrees.get(a.id) || 0);
        }).slice(0, MAX_VISIBLE);
      }
      return nodes;
    }, [graph.nodes, graph.edges, activeTypes, query, degrees]);
    const visibleIds = (0, import_react9.useMemo)(() => new Set(visibleNodes.map((node) => node.id)), [visibleNodes]);
    const structuralEdges = (0, import_react9.useMemo)(
      () => (graph.edges || []).filter((edge) => visibleIds.has(edge.source) && visibleIds.has(edge.target)),
      [graph.edges, visibleIds]
    );
    const positions = (0, import_react9.useMemo)(() => layoutGraph(visibleNodes, structuralEdges), [visibleNodes, structuralEdges]);
    const renderedEdges = (0, import_react9.useMemo)(() => structuralEdges.filter((edge) => {
      const related = selectedId && (edge.source === selectedId || edge.target === selectedId);
      if (related) return true;
      return relationMode === "all" || !NOISE_EDGE_TYPES.has(edge.type);
    }), [structuralEdges, relationMode, selectedId]);
    const selectedNode = selectedId ? nodeById.get(selectedId) || null : null;
    const selectedPoint = selectedNode ? positions.get(selectedNode.id) : null;
    const selectedProps = (0, import_react9.useMemo)(() => selectedNode ? propEntries(selectedNode.props) : [], [selectedNode]);
    const selectedDocs = selectedNode && Array.isArray(selectedNode.docPaths) ? selectedNode.docPaths : [];
    const neighbors = (0, import_react9.useMemo)(() => {
      if (!selectedNode) return [];
      const seen = /* @__PURE__ */ new Set([selectedNode.id]);
      const list = [];
      for (const edge of graph.edges || []) {
        if (edge.source !== selectedNode.id && edge.target !== selectedNode.id) continue;
        const otherId = edge.source === selectedNode.id ? edge.target : edge.source;
        if (seen.has(otherId)) continue;
        const node = nodeById.get(otherId);
        if (!node) continue;
        seen.add(otherId);
        list.push({ node, edge });
      }
      return list;
    }, [selectedNode, graph.edges, nodeById]);
    const drawNodes = (0, import_react9.useMemo)(() => {
      if (!selectedId) return visibleNodes;
      const focus = visibleNodes.find((node) => node.id === selectedId);
      if (!focus) return visibleNodes;
      return visibleNodes.filter((node) => node.id !== selectedId).concat([focus]);
    }, [visibleNodes, selectedId]);
    const compactActive = existingTypes.length > 0 && existingTypes.every((type) => activeTypes.has(type.id) === DEFAULT_TYPES.has(type.id));
    const allActive = existingTypes.length > 0 && existingTypes.every((type) => activeTypes.has(type.id));
    (0, import_react9.useEffect)(() => {
      if (selectedId && !visibleIds.has(selectedId)) setSelectedId(null);
    }, [selectedId, visibleIds]);
    (0, import_react9.useLayoutEffect)(() => {
      const node = popupRef.current;
      if (!node) return;
      const width = node.offsetWidth;
      const height = node.offsetHeight;
      setPopupSize((previous) => previous.width === width && previous.height === height ? previous : { width, height });
    }, [selectedId, canvasSize]);
    (0, import_react9.useEffect)(() => {
      const node = canvasRef.current;
      if (!node) return void 0;
      const onWheel = (event) => {
        if (popupRef.current && event.target && popupRef.current.contains(event.target)) return;
        event.preventDefault();
        const factor = event.deltaY > 0 ? 1 / ZOOM_FACTOR : ZOOM_FACTOR;
        const next = clamp(zoom * factor, MIN_ZOOM, MAX_ZOOM);
        if (next === zoom) return;
        const ratio = next / zoom;
        setPan((previous) => ({
          x: WIDTH / 2 - (WIDTH / 2 - previous.x) * ratio,
          y: HEIGHT / 2 - (HEIGHT / 2 - previous.y) * ratio
        }));
        setZoom(next);
      };
      node.addEventListener("wheel", onWheel, { passive: false });
      return () => node.removeEventListener("wheel", onWheel);
    }, [zoom, loading, nodeCount]);
    (0, import_react9.useEffect)(() => {
      if (!selectedId) return void 0;
      const onKeyDown = (event) => {
        if (event.key === "Escape") setSelectedId(null);
      };
      window.addEventListener("keydown", onKeyDown);
      return () => window.removeEventListener("keydown", onKeyDown);
    }, [selectedId]);
    const applyZoom = (factor) => {
      const next = clamp(zoom * factor, MIN_ZOOM, MAX_ZOOM);
      if (next === zoom) return;
      const ratio = next / zoom;
      setPan((previous) => ({
        x: WIDTH / 2 - (WIDTH / 2 - previous.x) * ratio,
        y: HEIGHT / 2 - (HEIGHT / 2 - previous.y) * ratio
      }));
      setZoom(next);
    };
    const resetView = () => {
      setZoom(1);
      setPan({ x: 0, y: 0 });
    };
    const focusNode = (0, import_react9.useCallback)((nodeId) => {
      const node = nodeById.get(nodeId);
      if (!node) return;
      if (!activeTypes.has(node.type)) {
        setActiveTypes((previous) => {
          const next = new Set(previous);
          next.add(node.type);
          return next;
        });
      }
      if (query.trim() && !visibleIds.has(nodeId)) setQuery("");
      setSelectedId(nodeId);
    }, [nodeById, activeTypes, query, visibleIds]);
    const toggleType = (type) => {
      setActiveTypes((previous) => {
        const next = new Set(previous);
        if (next.has(type)) next.delete(type);
        else next.add(type);
        if (!next.size) return previous;
        return next;
      });
    };
    const applyCompact = () => setActiveTypes(new Set(DEFAULT_TYPE_IDS));
    const applyAll = () => setActiveTypes(new Set(existingTypes.map((type) => type.id)));
    const openDoc = (docPath) => {
      if (typeof onOpenFile === "function") {
        onOpenFile(docPath);
        return;
      }
      if (typeof onNotify === "function") onNotify("当前环境无法打开文件：" + docPath, "error");
    };
    const onPointerDown = (event) => {
      if (event.button !== 0) return;
      movedRef.current = false;
      dragRef.current = { x: event.clientX, y: event.clientY, pan };
    };
    const onPointerMove = (event) => {
      const drag = dragRef.current;
      if (!drag) return;
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 4) movedRef.current = true;
      setPan({ x: drag.pan.x + dx, y: drag.pan.y + dy });
    };
    const onPointerUp = () => {
      dragRef.current = null;
    };
    const onCanvasClick = () => {
      if (movedRef.current) {
        movedRef.current = false;
        return;
      }
      setSelectedId(null);
    };
    const edgeTitle = (edge) => {
      const from = nodeById.get(edge.source);
      const to = nodeById.get(edge.target);
      return (edge.label || edge.type) + "：" + (from ? from.label : edge.source) + " → " + (to ? to.label : edge.target);
    };
    const popup = (0, import_react9.useMemo)(() => {
      if (!selectedNode || !selectedPoint) return null;
      if (!canvasSize.width || !canvasSize.height) return null;
      const scale = Math.min(canvasSize.width / WIDTH, canvasSize.height / HEIGHT);
      if (!scale) return null;
      const offsetX = (canvasSize.width - WIDTH * scale) / 2;
      const offsetY = (canvasSize.height - HEIGHT * scale) / 2;
      const anchorX = offsetX + (selectedPoint.x * zoom + pan.x) * scale;
      const anchorY = offsetY + (selectedPoint.y * zoom + pan.y) * scale;
      const width = Math.min(popupSize.width || 304, Math.max(180, canvasSize.width - POP_MARGIN * 2));
      const height = Math.min(popupSize.height || 300, Math.max(140, canvasSize.height - POP_MARGIN * 2));
      let left = anchorX + POP_GAP;
      if (left + width > canvasSize.width - POP_MARGIN) left = anchorX - POP_GAP - width;
      left = clamp(left, POP_MARGIN, Math.max(POP_MARGIN, canvasSize.width - POP_MARGIN - width));
      let top = anchorY - height / 2;
      if (top + height > canvasSize.height - POP_MARGIN) top = anchorY - POP_GAP - height;
      top = clamp(top, POP_MARGIN, Math.max(POP_MARGIN, canvasSize.height - POP_MARGIN - height));
      return { left: Math.round(left), top: Math.round(top), width: Math.round(width) };
    }, [selectedNode, selectedPoint, zoom, pan, canvasSize, popupSize]);
    if (loading) {
      return /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { className: "fkb-graph-empty", children: "正在读取图谱…" });
    }
    if (error) {
      return /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "fkb-graph-empty is-error", children: [
        "读取图谱失败：",
        error,
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Button, { size: "sm", onClick: () => void load(), children: "重试" })
      ] });
    }
    if (!graph.nodes || !graph.nodes.length) {
      return /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
        Empty,
        {
          title: "还没有图谱数据",
          desc: "先在「训练」里重建索引，插件会把 BOM、图纸特征、材料与工艺路线抽成节点。"
        }
      );
    }
    return /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "fkb-graph", children: [
      /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "fkb-graph-toolbar", children: [
        /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "fkb-input-wrap fkb-graph-search", children: [
          /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Icon, { name: "search", size: 14 }),
          /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
            "input",
            {
              className: "fkb-input",
              value: query,
              onChange: (event) => setQuery(event.target.value),
              placeholder: "搜索产品、零件、工序或特征",
              "aria-label": "搜索图谱节点"
            }
          )
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("span", { className: "fkb-graph-count", children: [
          visibleNodes.length,
          " / ",
          totalNodes,
          " 节点 · ",
          renderedEdges.length,
          " / ",
          totalEdges,
          " 关系"
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "fkb-graph-actions", children: [
          /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("span", { className: "fkb-graph-zoom", children: [
            /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Button, { size: "sm", variant: "ghost", title: "缩小", ariaLabel: "缩小", onClick: () => applyZoom(1 / ZOOM_FACTOR), children: "−" }),
            /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Button, { size: "sm", variant: "ghost", title: "放大", ariaLabel: "放大", onClick: () => applyZoom(ZOOM_FACTOR), children: "+" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Button, { size: "sm", variant: "ghost", onClick: resetView, children: "重置视图" }),
          /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Button, { size: "sm", variant: "ghost", onClick: () => {
            setSelectedId(null);
            void load();
          }, children: "刷新" })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "fkb-graph-tools", children: [
        /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "fkb-graph-mode", role: "group", "aria-label": "节点范围", children: [
          /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("button", { type: "button", className: compactActive ? "is-on" : "", "aria-pressed": compactActive, onClick: applyCompact, children: "精简视图" }),
          /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("button", { type: "button", className: allActive ? "is-on" : "", "aria-pressed": allActive, onClick: applyAll, children: "全部类型" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "fkb-graph-mode", role: "group", "aria-label": "关系范围", children: [
          /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("button", { type: "button", className: relationMode === "key" ? "is-on" : "", "aria-pressed": relationMode === "key", onClick: () => setRelationMode("key"), children: "关键关系" }),
          /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("button", { type: "button", className: relationMode === "all" ? "is-on" : "", "aria-pressed": relationMode === "all", onClick: () => setRelationMode("all"), children: "全部关系" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { className: "fkb-graph-sep" }),
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { className: "fkb-graph-types", children: existingTypes.map((type) => {
          const active = activeTypes.has(type.id);
          const count = typeStats[type.id] || 0;
          return /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(
            "button",
            {
              type: "button",
              className: "fkb-graph-type " + TYPE_CLASS[type.id] + (active ? " is-on" : ""),
              "aria-pressed": active,
              title: (active ? "隐藏" : "显示") + type.label + "节点（" + count + "）",
              onClick: () => toggleType(type.id),
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { className: "fkb-graph-dot" }),
                type.label,
                /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("em", { children: count })
              ]
            },
            type.id
          );
        }) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "fkb-graph-canvas", ref: canvasRef, children: [
        /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(
          "svg",
          {
            className: "fkb-graph-svg",
            viewBox: "0 0 " + WIDTH + " " + HEIGHT,
            preserveAspectRatio: "xMidYMid meet",
            onPointerDown,
            onPointerMove,
            onPointerUp,
            onPointerCancel: onPointerUp,
            onPointerLeave: onPointerUp,
            onClick: onCanvasClick,
            role: "group",
            "aria-label": "知识图谱",
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("rect", { x: "0", y: "0", width: "100%", height: "100%", fill: "transparent" }),
              /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("g", { transform: "translate(" + pan.x + " " + pan.y + ") scale(" + zoom + ")", children: [
                renderedEdges.map((edge) => {
                  const a = positions.get(edge.source);
                  const b = positions.get(edge.target);
                  if (!a || !b) return null;
                  const related = Boolean(selectedId) && (edge.source === selectedId || edge.target === selectedId);
                  const className = "fkb-graph-edge" + (related ? " is-active" : "") + (!related && selectedId ? " is-dim" : "") + (!related && !selectedId && relationMode === "all" ? " is-faint" : "");
                  return /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
                    "line",
                    {
                      className,
                      x1: a.x,
                      y1: a.y,
                      x2: b.x,
                      y2: b.y,
                      children: /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("title", { children: edgeTitle(edge) })
                    },
                    edge.source + "|" + edge.type + "|" + edge.target
                  );
                }),
                drawNodes.map((node) => {
                  const point = positions.get(node.id);
                  if (!point) return null;
                  const radius = RADIUS[node.type] || 8;
                  const degree = degrees.get(node.id) || 0;
                  const isSelected = selectedId === node.id;
                  const quiet = !ALWAYS_LABEL.has(node.type) && !isSelected && degree < 4;
                  const dim = Boolean(selectedId) && !isSelected;
                  return /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(
                    "g",
                    {
                      className: "fkb-graph-node " + (TYPE_CLASS[node.type] || "") + (isSelected ? " is-selected" : "") + (dim ? " is-dim" : "") + (quiet ? " is-quiet" : ""),
                      transform: "translate(" + point.x + " " + point.y + ")",
                      onClick: (event) => {
                        event.stopPropagation();
                        if (movedRef.current) return;
                        focusNode(node.id);
                      },
                      onKeyDown: (event) => {
                        if (event.key !== "Enter" && event.key !== " ") return;
                        event.preventDefault();
                        event.stopPropagation();
                        focusNode(node.id);
                      },
                      role: "button",
                      tabIndex: 0,
                      "aria-label": node.label + "（" + (TYPE_LABEL[node.type] || node.type) + "）",
                      "aria-pressed": isSelected,
                      children: [
                        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("title", { children: node.label + " · " + (TYPE_LABEL[node.type] || node.type) + " · " + degree + " 条关系" }),
                        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("circle", { className: "fkb-graph-halo", r: radius + 5 }),
                        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("g", { className: "fkb-graph-core", children: /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("circle", { className: "fkb-graph-pin", r: radius }) }),
                        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("text", { className: "fkb-graph-label", y: radius + 12, children: truncateLabel(node.label) })
                      ]
                    },
                    node.id
                  );
                })
              ] })
            ]
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { className: "fkb-graph-legend", children: "滚轮缩放 · 拖拽平移 · 点击节点看详情 · Esc 关闭弹层" }),
        !visibleNodes.length ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { className: "fkb-graph-void", children: "当前筛选下没有节点 · 试试「全部类型」或清空搜索" }) : null,
        popup && selectedNode ? /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(
          "div",
          {
            ref: popupRef,
            className: "fkb-graph-pop",
            style: { left: popup.left, top: popup.top, width: popup.width },
            role: "dialog",
            "aria-label": "节点详情：" + selectedNode.label,
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "fkb-graph-pop-head", children: [
                /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "fkb-graph-pop-heading", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { className: "fkb-graph-badge " + (TYPE_CLASS[selectedNode.type] || ""), children: TYPE_LABEL[selectedNode.type] || selectedNode.type }),
                  /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("strong", { title: selectedNode.label, children: selectedNode.label })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("button", { type: "button", className: "fkb-graph-pop-close", "aria-label": "关闭节点详情", title: "关闭（Esc）", onClick: () => setSelectedId(null), children: /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Icon, { name: "close", size: 13 }) })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "fkb-graph-pop-body", children: [
                selectedProps.length ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { className: "fkb-graph-pop-props", children: selectedProps.map(([key, label, value]) => /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(import_react9.default.Fragment, { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { title: key, children: label }),
                  /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("b", { title: value, children: value })
                ] }, key)) }) : /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("p", { className: "fkb-graph-pop-empty", children: "没有额外属性。" }),
                selectedDocs.length ? /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(import_jsx_runtime9.Fragment, { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { className: "fkb-graph-pop-section", children: "来源文件" }),
                  /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { className: "fkb-graph-pop-docs", children: selectedDocs.slice(0, MAX_POP_DOCS).map((docPath) => /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("button", { type: "button", className: "fkb-graph-pop-doc", title: docPath, onClick: () => openDoc(docPath), children: [
                    /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Icon, { name: "file", size: 12 }),
                    /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { children: docPath })
                  ] }, docPath)) })
                ] }) : null,
                /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "fkb-graph-pop-section", children: [
                  "关联（",
                  neighbors.length,
                  "）"
                ] }),
                neighbors.length ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { className: "fkb-graph-pop-links", children: neighbors.slice(0, MAX_POP_LINKS).map(({ node, edge }) => /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(
                  "button",
                  {
                    type: "button",
                    className: "fkb-graph-pop-link",
                    title: "跳到 " + node.label,
                    onClick: () => focusNode(node.id),
                    children: [
                      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { className: "fkb-graph-dot " + (TYPE_CLASS[node.type] || "") }),
                      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { className: "fkb-graph-pop-link-label", children: node.label }),
                      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("em", { children: edge.label || edge.type })
                    ]
                  },
                  node.id + "|" + edge.type
                )) }) : /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("p", { className: "fkb-graph-pop-empty", children: "这个节点还没有关联。" })
              ] })
            ]
          }
        ) : null
      ] })
    ] });
  }

  // plugins/planb/planb-knowledge-base/client/views/detail.jsx
  var import_jsx_runtime10 = __require("react/jsx-runtime");
  var PAGE_SIZES = [10, 20, 50];
  var APP_PREVIEW_EXTS = /* @__PURE__ */ new Set([
    "dxf",
    "dwg",
    "step",
    "stp",
    "iges",
    "igs",
    "stl",
    "svg",
    "pdf",
    "png",
    "jpg",
    "jpeg",
    "webp",
    "gif",
    "bmp",
    "plc",
    "plcproj",
    "kicad_pro",
    "kicad_pcb",
    "kicad_sch",
    "eprj3",
    "esch2",
    "epcb2",
    "st",
    "il"
  ]);
  var BUILD_STAMP = false ? "" : "2026-12-28 19:19";
  function pageList(current, total) {
    if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1);
    const out = [1];
    const start = Math.max(2, current - 1);
    const end = Math.min(total - 1, current + 1);
    if (start > 2) out.push("…");
    for (let page = start; page <= end; page += 1) out.push(page);
    if (end < total - 1) out.push("…");
    out.push(total);
    return out;
  }
  function FileThumb({ file, datasetId }) {
    const [failed, setFailed] = (0, import_react10.useState)(false);
    if (file.kind === "image" && !failed) {
      return /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
        "img",
        {
          className: "fkb-thumb",
          src: kb.thumbUrl(datasetId, file.path),
          alt: "",
          loading: "lazy",
          onError: () => setFailed(true)
        }
      );
    }
    const icon = file.kind === "drawing" ? "drawing" : file.kind === "image" ? "image" : "file";
    const tone = file.kind === "drawing" ? "is-drawing" : file.kind === "image" ? "is-image" : "is-doc";
    return /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "fkb-file-ico " + tone, children: /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Icon, { name: icon, size: 14 }) });
  }
  function Pager({ page, pageCount, pageSize, total, shownFrom, shownTo, onPage, onSize }) {
    if (!total) return null;
    return /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "fkb-pager", children: [
      /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("span", { className: "fkb-pager-info", children: [
        "共 ",
        total,
        " 个文件 · 当前 ",
        shownFrom,
        "-",
        shownTo
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "fkb-pager-ctrl", children: [
        /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
          Select,
          {
            size: "xs",
            selectClassName: "fkb-pager-size",
            value: pageSize,
            onChange: onSize,
            options: PAGE_SIZES.map((size) => ({ value: size, label: "每页 " + size }))
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("span", { className: "fkb-pager-btns", children: [
          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("button", { type: "button", className: "fkb-pager-btn", disabled: page <= 1, onClick: () => onPage(page - 1), title: "上一页", "aria-label": "上一页", children: /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Icon, { name: "chevronLeft", size: 14 }) }),
          pageList(page, pageCount).map((item, index) => item === "…" ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "fkb-pager-gap", children: "…" }, "gap" + index) : /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
            "button",
            {
              type: "button",
              className: "fkb-pager-btn" + (item === page ? " is-current" : ""),
              onClick: () => onPage(item),
              children: item
            },
            item
          )),
          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("button", { type: "button", className: "fkb-pager-btn", disabled: page >= pageCount, onClick: () => onPage(page + 1), title: "下一页", "aria-label": "下一页", children: /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Icon, { name: "chevronRight", size: 14 }) })
        ] })
      ] })
    ] });
  }
  function DetailView({ datasetId, datasets, workspace, onBack, onNotify, onRefreshList }) {
    const [detail, setDetail] = (0, import_react10.useState)(null);
    const [loading, setLoading] = (0, import_react10.useState)(true);
    const [error, setError] = (0, import_react10.useState)("");
    const [tab, setTab] = (0, import_react10.useState)("files");
    const [query, setQuery] = (0, import_react10.useState)("");
    const [kind, setKind] = (0, import_react10.useState)("all");
    const [page, setPage] = (0, import_react10.useState)(1);
    const [pageSize, setPageSize] = (0, import_react10.useState)(20);
    const [picked, setPicked] = (0, import_react10.useState)([]);
    const [confirmRemove, setConfirmRemove] = (0, import_react10.useState)(false);
    const [removing, setRemoving] = (0, import_react10.useState)(false);
    const [searchOpen, setSearchOpen] = (0, import_react10.useState)(false);
    const [importOpen, setImportOpen] = (0, import_react10.useState)(false);
    const [chunk, setChunk] = (0, import_react10.useState)({ open: false, path: "", index: null });
    const openChunk = (next) => {
      setPreview({ open: false, path: "" });
      setChunk(next);
    };
    const openPreview = (path) => {
      setChunk({ open: false, path: "", index: null });
      setPreview({ open: true, path });
    };
    const openFileInAppPreview = async (file) => {
      if (!file || !file.abs) {
        onNotify("拿不到文件的绝对路径，无法在右侧预览", "error");
        return;
      }
      const opened = await openInAppPreview(file.abs);
      if (!opened) onNotify("当前环境不支持右侧预览，可用「预览文件」查看文件信息", "info");
    };
    const [preview, setPreview] = (0, import_react10.useState)({ open: false, path: "" });
    const [runtime, setRuntime] = (0, import_react10.useState)(null);
    const chatHostRef = (0, import_react10.useRef)(null);
    const [chatHeight, setChatHeight] = (0, import_react10.useState)(0);
    const [groups, setGroups] = (0, import_react10.useState)([]);
    const [group, setGroup] = (0, import_react10.useState)("all");
    const [groupOpen, setGroupOpen] = (0, import_react10.useState)(false);
    const [groupForm, setGroupForm] = (0, import_react10.useState)({ parent: "", name: "" });
    const [groupSaving, setGroupSaving] = (0, import_react10.useState)(false);
    const [form, setForm] = (0, import_react10.useState)({ name: "", intro: "", chunkSize: 720, overlap: 120, aiEnabled: true });
    const [saving, setSaving] = (0, import_react10.useState)(false);
    const scrollRef = (0, import_react10.useRef)(null);
    const tabOffsets = (0, import_react10.useRef)({ files: 0, train: 0, graph: 0, chat: 0, settings: 0 });
    const switchTab = (next) => {
      if (next === tab) return;
      const node = scrollRef.current;
      if (node) tabOffsets.current[tab] = node.scrollTop;
      setTab(next);
    };
    const load = (0, import_react10.useCallback)(async (silent) => {
      try {
        if (!silent) setLoading(true);
        const data = await kb.dataset(datasetId);
        setDetail(data);
        setError("");
        kb.groups(datasetId).then((result) => setGroups(result.groups || [])).catch(() => setGroups([]));
        setForm({
          name: data.dataset.name,
          intro: data.dataset.intro || "",
          chunkSize: data.dataset.config && data.dataset.config.chunkSize || 720,
          overlap: data.dataset.config && data.dataset.config.overlap || 120,
          aiEnabled: !data.dataset.config || data.dataset.config.aiEnabled !== false
        });
      } catch (loadError) {
        setError(loadError.message);
      } finally {
        setLoading(false);
      }
    }, [datasetId]);
    (0, import_react10.useEffect)(() => {
      setDetail(null);
      setTab("files");
      setQuery("");
      setKind("all");
      setGroup("all");
      setPage(1);
      setPicked([]);
      setPreview({ open: false, path: "" });
      tabOffsets.current = { files: 0, chat: 0, settings: 0 };
      load(false);
    }, [load]);
    const indexing = Boolean(detail && detail.status && detail.status.indexing);
    (0, import_react10.useEffect)(() => {
      if (!indexing) return void 0;
      const timer = setInterval(async () => {
        try {
          const status2 = await kb.status(datasetId);
          setDetail((previous) => previous ? { ...previous, status: status2 } : previous);
          if (!status2.indexing) {
            load(true);
            onRefreshList();
          }
        } catch {
        }
      }, 900);
      return () => clearInterval(timer);
    }, [indexing, datasetId, load, onRefreshList]);
    async function train(force) {
      try {
        await kb.scan(datasetId, force);
        setDetail((previous) => previous ? { ...previous, status: { ...previous.status, indexing: true, done: 0, total: 0 } } : previous);
        onNotify(force ? "已开始全量重训" : "已开始增量训练");
      } catch (trainError) {
        onNotify(trainError.message, "error");
      }
    }
    async function saveSettings() {
      setSaving(true);
      try {
        const previousConfig = detail && detail.dataset && detail.dataset.config || {};
        const chunkChanged = Number(form.chunkSize) !== (previousConfig.chunkSize || 720) || Number(form.overlap) !== (previousConfig.overlap === void 0 ? 120 : previousConfig.overlap);
        const aiChanged = Boolean(form.aiEnabled) !== (previousConfig.aiEnabled !== false);
        await kb.update({ id: datasetId, name: form.name, intro: form.intro, config: { chunkSize: Number(form.chunkSize), overlap: Number(form.overlap), aiEnabled: Boolean(form.aiEnabled) } });
        await load(true);
        onRefreshList();
        onNotify("配置已保存" + (chunkChanged || aiChanged ? "，重新训练后生效" : ""));
      } catch (saveError) {
        onNotify(saveError.message, "error");
      } finally {
        setSaving(false);
      }
    }
    async function removeDataset() {
      try {
        await kb.remove(datasetId);
        onNotify("知识库已删除");
        onRefreshList();
        onBack();
      } catch (removeError) {
        onNotify(removeError.message, "error");
      }
    }
    async function removePicked() {
      if (!picked.length) return;
      setRemoving(true);
      try {
        const result = await kb.removeFiles(datasetId, picked);
        setPicked([]);
        setConfirmRemove(false);
        await load(true);
        onRefreshList();
        onNotify("已从知识库移除 " + result.removed + " 个文件，磁盘文件未删除");
      } catch (removeError) {
        onNotify(removeError.message, "error");
      } finally {
        setRemoving(false);
      }
    }
    const files = (0, import_react10.useMemo)(() => {
      const list = detail && detail.files || [];
      const keyword = query.trim().toLowerCase();
      return list.filter((file) => {
        if (kind === "doc" || kind === "drawing" || kind === "image") {
          if (file.kind !== kind) return false;
        } else if (kind.startsWith("ext:")) {
          if (file.ext !== kind.slice(4)) return false;
        }
        if (group !== "all") {
          const dir = file.dir || "";
          if (group === "") {
            if (dir) return false;
          } else if (!(dir === group || dir.startsWith(group + "/"))) return false;
        }
        if (!keyword) return true;
        return (file.name + " " + file.path).toLowerCase().includes(keyword);
      });
    }, [detail, query, kind, group]);
    const typeOptions = (0, import_react10.useMemo)(() => {
      const exts = Array.from(new Set((detail && detail.files || []).map((file) => file.ext))).sort();
      return [
        { value: "all", label: "全部类型" },
        { value: "doc", label: "文档" },
        { value: "drawing", label: "图纸 / 模型" },
        { value: "image", label: "图片" },
        ...exts.map((ext) => ({ value: "ext:" + ext, label: ext.toUpperCase() }))
      ];
    }, [detail]);
    const groupOptions = (0, import_react10.useMemo)(() => [
      { value: "all", label: "全部分组" },
      { value: "", label: "未分组（根目录）" },
      ...groups.map((item) => ({
        value: item.path,
        label: "　".repeat(Math.max(0, (item.depth || 1) - 1)) + item.name + "（" + (item.count || 0) + "）"
      })),
      { value: "__new__", label: "＋ 新建分组…" }
    ], [groups]);
    const pageCount = Math.max(1, Math.ceil(files.length / pageSize));
    const safePage = Math.min(page, pageCount);
    const shownFrom = files.length === 0 ? 0 : (safePage - 1) * pageSize + 1;
    const shownTo = Math.min(files.length, safePage * pageSize);
    const pageFiles = (0, import_react10.useMemo)(() => files.slice((safePage - 1) * pageSize, safePage * pageSize), [files, safePage, pageSize]);
    const allPicked = pageFiles.length > 0 && pageFiles.every((file) => picked.includes(file.path));
    const toggleAll = () => setPicked((previous) => allPicked ? previous.filter((item) => !pageFiles.some((file) => file.path === item)) : Array.from(new Set(previous.concat(pageFiles.map((file) => file.path)))));
    const toggleOne = (path) => setPicked((previous) => previous.includes(path) ? previous.filter((item) => item !== path) : previous.concat(path));
    (0, import_react10.useEffect)(() => {
      setPage(1);
      setPicked([]);
    }, [query, kind, group, pageSize]);
    async function createGroup() {
      setGroupSaving(true);
      try {
        const result = await kb.createGroup(datasetId, groupForm.parent, groupForm.name);
        const next = await kb.groups(datasetId);
        setGroups(next.groups || []);
        setGroup(result.path);
        setGroupOpen(false);
        setGroupForm({ parent: "", name: "" });
        onNotify("分组已创建：" + result.name + "（已在工作区建立同名文件夹）");
      } catch (groupError) {
        onNotify(groupError.message, "error");
      } finally {
        setGroupSaving(false);
      }
    }
    (0, import_react10.useEffect)(() => {
      if (tab !== "settings") return void 0;
      let alive = true;
      kb.llm().then((result) => {
        if (alive) setRuntime(result);
      }).catch(() => {
        if (alive) setRuntime({ present: false, available: false, hostBuild: "" });
      });
      return () => {
        alive = false;
      };
    }, [tab]);
    (0, import_react10.useEffect)(() => {
      const node = scrollRef.current;
      if (!node) return;
      const max = Math.max(0, node.scrollHeight - node.clientHeight);
      node.scrollTop = Math.min(tabOffsets.current[tab] || 0, max);
    }, [tab]);
    (0, import_react10.useEffect)(() => {
      if (tab !== "chat") return void 0;
      const node = scrollRef.current;
      const host = chatHostRef.current;
      if (!node || !host) return void 0;
      const measure = () => {
        const offset = host.getBoundingClientRect().top - node.getBoundingClientRect().top + node.scrollTop;
        const available = Math.round(node.clientHeight - offset - 12);
        setChatHeight(Math.max(380, Math.min(available, node.clientHeight)));
      };
      measure();
      if (typeof ResizeObserver === "undefined") return void 0;
      const observer = new ResizeObserver(measure);
      observer.observe(node);
      return () => observer.disconnect();
    }, [tab, loading]);
    (0, import_react10.useEffect)(() => {
      if (page > pageCount) setPage(pageCount);
    }, [page, pageCount]);
    if (loading && !detail) {
      return /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "fkb-scroll", children: /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "fkb-page is-detail", children: [
        /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "fkb-row", style: { gap: 12, marginBottom: 22 }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "fkb-skel fkb-shimmer", style: { width: 28, height: 28 } }),
          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "fkb-skel fkb-shimmer", style: { width: 32, height: 32, borderRadius: 9 } }),
          /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { style: { flex: 1 }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "fkb-skel fkb-shimmer", style: { height: 14, width: 180, marginBottom: 6 } }),
            /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "fkb-skel fkb-shimmer", style: { height: 12, width: 260 } })
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "fkb-skel-list", children: [0, 1, 2, 3].map((key) => /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "fkb-skel fkb-shimmer" }, key)) })
      ] }) });
    }
    if (error && !detail) {
      return /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "fkb-scroll", children: /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "fkb-page is-detail", children: [
        /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "fkb-chrome", children: /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Button, { icon: "chevronLeft", onClick: onBack, children: "返回知识库" }) }),
        /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "fkb-error", children: [
          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Icon, { name: "alert", size: 15 }),
          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { children: error })
        ] })
      ] }) });
    }
    const dataset = detail.dataset;
    const status = detail.status || {};
    const stats = dataset.stats || {};
    const percent = status.total > 0 ? Math.round(status.done / status.total * 100) : 0;
    const roots = dataset.roots || [];
    return /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "fkb-scroll", ref: scrollRef, children: [
      /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "fkb-page is-detail" + (tab === "files" ? " is-files" : ""), children: [
        /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("header", { className: "fkb-dhead", children: [
          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("button", { type: "button", className: "fkb-back", onClick: onBack, title: "返回知识库列表", "aria-label": "返回知识库列表", children: /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Icon, { name: "chevronLeft", size: 16 }) }),
          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "fkb-dhead-icon", children: /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Icon, { name: "database", size: 17 }) }),
          /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "fkb-dhead-main", children: [
            /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "fkb-dhead-title", children: [
              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("h2", { title: dataset.intro ? dataset.intro : dataset.name, children: dataset.name }),
              indexing ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Tag, { tone: "warn", dot: true, children: status.total ? percent + "%" : "准备中" }) : stats.files ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Tag, { tone: "ok", dot: true, children: "已就绪" }) : /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Tag, { children: "未训练" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "fkb-dhead-sub", title: roots.join("\n"), children: /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("span", { children: [
              stats.files || 0,
              " 文件 · ",
              stats.docs || 0,
              " 文档 · ",
              stats.drawings || 0,
              " 图纸",
              stats.pcbs ? "（含 PCB 工程 " + stats.pcbs + "）" : "",
              stats.programs ? " · PLC/CNC 程序 " + stats.programs : "",
              " · ",
              stats.chunks || 0,
              " 分段 · ",
              formatBytes(stats.bytes || 0),
              " · ",
              roots.length,
              " 个资料范围 · 上次训练 ",
              fromNow(dataset.builtAt)
            ] }) })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "fkb-dhead-actions", children: [
            /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Button, { icon: "search", ariaLabel: "搜索测试", onClick: () => setSearchOpen(true), title: "检索测试", children: "搜索测试" }),
            /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Button, { icon: "upload", ariaLabel: "数据导入", onClick: () => setImportOpen(true), title: "选择资料目录", children: "数据导入" }),
            /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Button, { icon: "play", variant: "primary", ariaLabel: "开始训练", onClick: () => train(false), disabled: indexing, children: indexing ? "训练中…" : "开始训练" })
          ] })
        ] }),
        indexing ? /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "fkb-trainrow", children: [
          /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("span", { className: "fkb-train-pct", children: [
            percent,
            "%"
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Bar, { value: status.done, max: status.total || status.done || 1 }),
          /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("span", { className: "fkb-trainfile", title: status.current, children: [
            status.done,
            "/",
            status.total || "?",
            " · ",
            status.current || "扫描目录…"
          ] })
        ] }) : null,
        status.error ? /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "fkb-notice fkb-notice-danger", children: [
          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Icon, { name: "alert", size: 15 }),
          /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("span", { children: [
            "上次训练失败：",
            status.error
          ] })
        ] }) : null,
        !indexing && stats.files === 0 ? /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "fkb-notice", children: [
          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Icon, { name: "info", size: 15 }),
          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { children: "这个库还没有训练。用「数据导入」选好图纸与工艺文件目录，再开始训练。" })
        ] }) : null,
        /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "fkb-tabs", role: "tablist", children: [
          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("button", { type: "button", role: "tab", "aria-selected": tab === "files", className: "fkb-tab" + (tab === "files" ? " is-active" : ""), onClick: () => switchTab("files"), children: "文件列表" }),
          /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("button", { type: "button", role: "tab", "aria-selected": tab === "train", className: "fkb-tab" + (tab === "train" ? " is-active" : ""), onClick: () => switchTab("train"), children: [
            "训练",
            indexing ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "fkb-tab-dot" }) : null
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("button", { type: "button", role: "tab", "aria-selected": tab === "graph", className: "fkb-tab" + (tab === "graph" ? " is-active" : ""), onClick: () => switchTab("graph"), children: "图谱" }),
          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("button", { type: "button", role: "tab", "aria-selected": tab === "chat", className: "fkb-tab" + (tab === "chat" ? " is-active" : ""), onClick: () => switchTab("chat"), children: "问答测试" }),
          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("button", { type: "button", role: "tab", "aria-selected": tab === "settings", className: "fkb-tab" + (tab === "settings" ? " is-active" : ""), onClick: () => switchTab("settings"), children: "设置" })
        ] }),
        tab === "files" ? /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(import_jsx_runtime10.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "fkb-toolbar" + (picked.length ? " is-selecting" : ""), children: [
            /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "fkb-input-wrap fkb-grow", children: [
              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Icon, { name: "search", size: 14 }),
              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
                "input",
                {
                  className: "fkb-input",
                  placeholder: "搜索文件名或路径",
                  value: query,
                  onChange: (event) => setQuery(event.target.value),
                  "aria-label": "搜索文件名或路径"
                }
              )
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
              Select,
              {
                size: "md",
                ariaLabel: "文件分组",
                value: group,
                onChange: (value) => {
                  if (value === "__new__") {
                    setGroupForm({ parent: group === "all" ? "" : group, name: "" });
                    setGroupOpen(true);
                    return;
                  }
                  setGroup(value);
                },
                options: groupOptions
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
              Select,
              {
                size: "md",
                ariaLabel: "文件类型",
                value: kind,
                onChange: setKind,
                options: typeOptions
              }
            ),
            picked.length ? /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "fkb-selbar", children: [
              /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("span", { className: "fkb-selbar-count", children: [
                "已选 ",
                picked.length
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("button", { type: "button", className: "fkb-link", onClick: () => setPicked([]), children: "取消" }),
              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Button, { variant: "danger", icon: "trash", onClick: () => setConfirmRemove(true), children: "移除" })
            ] }) : null
          ] }),
          files.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
            Empty,
            {
              icon: "file",
              title: stats.files ? "没有匹配的文件" : "还没有文件",
              desc: stats.files ? "换个关键词或类型筛选。" : "通过「数据导入」选择工艺文件与图纸所在目录，然后开始训练。",
              action: /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Button, { variant: "primary", icon: "upload", onClick: () => setImportOpen(true), children: "数据导入" })
            }
          ) : /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(import_jsx_runtime10.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "fkb-table", children: [
              /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "fkb-tr fkb-tr-head", children: [
                /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "fkb-check-cell", children: /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
                  "input",
                  {
                    className: "fkb-check",
                    type: "checkbox",
                    checked: allPicked,
                    onChange: toggleAll,
                    "aria-label": "全选当前页文件"
                  }
                ) }),
                /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { children: "文件名" }),
                /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { children: "分组" }),
                /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { children: "类型" }),
                /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { children: "大小" }),
                /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { children: "分段" }),
                /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { children: "更新时间" }),
                /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", {})
              ] }),
              pageFiles.map((file) => /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(
                "div",
                {
                  className: "fkb-tr fkb-tr-body",
                  role: "button",
                  tabIndex: 0,
                  onClick: (event) => {
                    const node = event.target;
                    if (node && node.closest && (node.closest(".fkb-check-cell") || node.closest(".fkb-row-actions"))) return;
                    openChunk({ open: true, path: file.path, index: null });
                  },
                  onKeyDown: (event) => {
                    if (event.key === "Enter") openChunk({ open: true, path: file.path, index: null });
                  },
                  children: [
                    /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
                      "div",
                      {
                        className: "fkb-check-cell",
                        onClick: (event) => event.stopPropagation(),
                        onKeyDown: (event) => event.stopPropagation(),
                        children: /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
                          "input",
                          {
                            className: "fkb-check",
                            type: "checkbox",
                            checked: picked.includes(file.path),
                            onChange: () => toggleOne(file.path),
                            "aria-label": "选择 " + file.name
                          }
                        )
                      }
                    ),
                    /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "fkb-file-cell", children: [
                      /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(FileThumb, { file, datasetId: dataset.id }),
                      /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "fkb-file-name", children: /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("strong", { title: file.path, children: file.name }) })
                    ] }),
                    /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(
                      "span",
                      {
                        className: "fkb-cell-group" + (file.dir ? "" : " is-root"),
                        title: file.dir ? "分组：" + file.dir : "未分组（资料根目录）",
                        children: [
                          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Icon, { name: "folder", size: 11 }),
                          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { children: file.dir || "未分组" })
                        ]
                      }
                    ),
                    /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "fkb-cell-tags", children: [
                      /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Tag, { tone: file.kind === "drawing" ? "drawing" : "doc", children: file.ext.toUpperCase() }),
                      file.confidence === "low" ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Tag, { tone: "warn", children: "低置信" }) : null
                    ] }),
                    /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "fkb-cell-muted", children: formatBytes(file.size) }),
                    /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "fkb-cell-muted", children: file.chunks }),
                    /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "fkb-cell-muted", children: formatTime(file.mtime) }),
                    /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "fkb-row-actions", children: [
                      appPreviewSupported() && APP_PREVIEW_EXTS.has(file.ext) && file.abs ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
                        IconButton,
                        {
                          size: "xs",
                          icon: "external",
                          title: "在右侧打开图纸预览",
                          onPointerDown: (event) => event.stopPropagation(),
                          onClick: (event) => {
                            if (event && event.stopPropagation) event.stopPropagation();
                            void openFileInAppPreview(file);
                          }
                        }
                      ) : null,
                      /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
                        IconButton,
                        {
                          size: "xs",
                          icon: "eye",
                          title: "预览文件",
                          onPointerDown: (event) => event.stopPropagation(),
                          onClick: (event) => {
                            if (event && event.stopPropagation) event.stopPropagation();
                            openPreview(file.path);
                          }
                        }
                      )
                    ] })
                  ]
                },
                file.path
              ))
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
              Pager,
              {
                page: safePage,
                pageCount,
                pageSize,
                total: files.length,
                shownFrom,
                shownTo,
                onPage: setPage,
                onSize: setPageSize
              }
            )
          ] })
        ] }) : null,
        tab === "train" ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(TrainPanel, { status, stats, dataset, onTrain: train }) : null,
        tab === "graph" ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(GraphView, { datasetId, onOpenFile: (path) => openPreview(path), onNotify }) : null,
        tab === "chat" ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
          "div",
          {
            className: "fkb-chat-host",
            ref: chatHostRef,
            style: chatHeight ? { "--fkb-chat-h": chatHeight + "px" } : void 0,
            children: /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
              ChatView,
              {
                dataset,
                onNotify,
                onOpenFile: (path, index) => openChunk({ open: true, path, index })
              }
            )
          }
        ) : null,
        tab === "settings" ? /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(import_jsx_runtime10.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "fkb-panel", children: [
            /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "fkb-panel-head", children: [
              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "fkb-panel-title", children: "基本信息" }),
              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "fkb-panel-desc", children: "名称与简介会显示在列表卡片上" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "fkb-form-grid", children: [
              /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "fkb-field", children: [
                /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "fkb-field-label", children: "名称" }),
                /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("input", { className: "fkb-input", value: form.name, onChange: (event) => setForm({ ...form, name: event.target.value }) })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "fkb-field", children: [
                /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "fkb-field-label", children: "资料范围" }),
                /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("input", { className: "fkb-input", value: roots.join("; "), readOnly: true })
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "fkb-field", children: [
              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "fkb-field-label", children: "简介" }),
              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("textarea", { className: "fkb-textarea", rows: 2, value: form.intro, onChange: (event) => setForm({ ...form, intro: event.target.value }) })
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "fkb-panel", children: [
            /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "fkb-panel-head", children: [
              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "fkb-panel-title", children: "分块配置" }),
              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "fkb-panel-desc", children: "默认 720 / 120 适合工艺文档与图纸文字" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "fkb-form-grid", children: [
              /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "fkb-field", children: [
                /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "fkb-field-label", children: "分段长度（字）" }),
                /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("input", { className: "fkb-input", type: "number", min: 200, max: 2400, value: form.chunkSize, onChange: (event) => setForm({ ...form, chunkSize: event.target.value }) })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "fkb-field", children: [
                /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "fkb-field-label", children: "重叠（字）" }),
                /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("input", { className: "fkb-input", type: "number", min: 0, max: 600, value: form.overlap, onChange: (event) => setForm({ ...form, overlap: event.target.value }) })
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "fkb-field-hint", children: "改动分段长度后需要重新训练才会生效。" }),
            /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "fkb-panel-foot", children: [
              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Button, { variant: "primary", onClick: saveSettings, disabled: saving, children: saving ? "保存中…" : "保存配置" }),
              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Button, { icon: "rotate", onClick: () => train(true), disabled: indexing, children: "全量重训" })
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "fkb-panel", children: [
            /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "fkb-panel-head", children: [
              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "fkb-panel-title", children: "AI 内容分析" }),
              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "fkb-panel-desc", children: "训练时让模型按格式判断资料类型、抽取要点并生成语义分段，图片/PDF 首页可结合视觉模型识图" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("label", { className: "fkb-row", style: { fontSize: 14, color: "var(--ink-2)", cursor: "pointer" }, children: [
              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
                "input",
                {
                  className: "fkb-check",
                  type: "checkbox",
                  checked: Boolean(form.aiEnabled),
                  onChange: (event) => setForm({ ...form, aiEnabled: event.target.checked })
                }
              ),
              "训练时用 AI 模型分析识别内容"
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "fkb-field-hint", children: !runtime ? "正在检查模型状态…" : runtime.available ? "模型可用：图纸、3D 模型、图片与文档会按各自格式分析后再分切存储；普通截图/图标会被标记为非制造资料。" + (runtime.vision ? "图形分析模型：" + runtime.vision.name + "（图片与 PDF 首页会附带图像）。" : "当前未找到支持图片输入的模型，图片/PDF 只做 OCR 与文字分析。") : "当前没有可用模型（" + (runtime.present ? "未配置 API Key" : "宿主未提供模型服务") + "），开启后也会自动回退到规则抽取；改动后需要重新训练。" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "fkb-danger", children: [
            /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "fkb-danger-text", children: [
              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "fkb-danger-title", children: "删除这个知识库" }),
              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "fkb-danger-desc", children: "索引与分段会一并清除，不可恢复；磁盘上的原始文件不受影响。" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Button, { variant: "danger", size: "sm", icon: "trash", onClick: removeDataset, children: "删除" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "fkb-build", children: [
            /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("span", { children: [
              "客户端 ",
              BUILD_STAMP || "未知"
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "fkb-build-sep", children: "·" }),
            /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("span", { children: [
              "服务端 ",
              runtime ? runtime.hostBuild || "未知" : "…"
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "fkb-build-sep", children: "·" }),
            /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("span", { className: runtime && runtime.available ? "fkb-build-ok" : "fkb-build-warn", children: [
              "模型 ",
              !runtime ? "…" : runtime.available ? "可用" : runtime.present ? "未配置 API Key" : "未提供"
            ] })
          ] })
        ] }) : null
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(
        Modal,
        {
          open: confirmRemove,
          title: "从知识库移除文件",
          onClose: () => setConfirmRemove(false),
          footer: /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(import_jsx_runtime10.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Button, { onClick: () => setConfirmRemove(false), children: "取消" }),
            /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Button, { variant: "danger", onClick: removePicked, disabled: removing, children: removing ? "移除中…" : "移除 " + picked.length + " 个文件" })
          ] }),
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("p", { className: "fkb-modal-note", children: [
              "将把这 ",
              picked.length,
              " 个文件从索引里移除，并加入排除列表：之后的增量训练也不会再收回来。",
              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("strong", { children: "磁盘上的原始图纸和文档不会被删除。" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("ul", { className: "fkb-remove-list", children: [
              picked.slice(0, 8).map((path) => /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("li", { title: path, children: path }, path)),
              picked.length > 8 ? /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("li", { children: [
                "…还有 ",
                picked.length - 8,
                " 个"
              ] }) : null
            ] })
          ]
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(
        Modal,
        {
          open: groupOpen,
          title: "新建分组",
          onClose: () => setGroupOpen(false),
          footer: /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(import_jsx_runtime10.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Button, { onClick: () => setGroupOpen(false), children: "取消" }),
            /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Button, { variant: "primary", onClick: createGroup, disabled: groupSaving || !groupForm.name.trim(), children: groupSaving ? "创建中…" : "创建分组" })
          ] }),
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("p", { className: "fkb-modal-note", children: "分组就是工作区里的真实文件夹：创建后可以直接在系统里往里放图纸和文档，训练时会被收录。" }),
            /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "fkb-field", children: [
              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "fkb-field-label", children: "上级目录" }),
              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
                Select,
                {
                  size: "md",
                  ariaLabel: "上级目录",
                  value: groupForm.parent,
                  onChange: (value) => setGroupForm({ ...groupForm, parent: value }),
                  options: [{ value: "", label: "资料范围根目录" }, ...groups.map((item) => ({
                    value: item.path,
                    label: "　".repeat(Math.max(0, (item.depth || 1) - 1)) + item.name
                  }))]
                }
              )
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "fkb-field", children: [
              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "fkb-field-label", children: "分组名称" }),
              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
                "input",
                {
                  className: "fkb-input",
                  placeholder: "例如：钣金图纸",
                  value: groupForm.name,
                  onChange: (event) => setGroupForm({ ...groupForm, name: event.target.value }),
                  "aria-label": "分组名称",
                  autoFocus: true
                }
              )
            ] })
          ]
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
        SearchDrawer,
        {
          open: searchOpen,
          onClose: () => setSearchOpen(false),
          datasets,
          currentId: dataset.id,
          onOpenFile: (id, path, index) => openChunk({ open: true, path, index, datasetId: id })
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
        ImportDrawer,
        {
          open: importOpen,
          onClose: () => setImportOpen(false),
          dataset,
          workspace,
          onNotify,
          onDone: () => {
            load(true);
            onRefreshList();
          }
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
        ChunkDrawer,
        {
          open: chunk.open,
          datasetId: chunk.datasetId || dataset.id,
          filePath: chunk.path,
          focusIndex: chunk.index,
          onClose: () => setChunk({ open: false, path: "", index: null })
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
        PreviewDrawer,
        {
          open: preview.open,
          datasetId: dataset.id,
          filePath: preview.path,
          onNotify,
          onChanged: () => {
            load(true);
            onRefreshList();
            kb.groups(datasetId).then((result) => setGroups(result.groups || [])).catch(() => {
            });
          },
          onClose: () => setPreview({ open: false, path: "" })
        }
      )
    ] });
  }
  var SKIP_REASON_LABELS = {
    tooLarge: "超过单文件大小上限",
    tooMany: "超过单库文件数量上限",
    unreadable: "读不到目录",
    empty: "空文件",
    unsupported: "格式不支持"
  };
  function skipReasonText(stats) {
    const reasons = stats && stats.skippedReasons || {};
    return Object.entries(reasons).filter(([, count]) => Number(count) > 0).map(([key, count]) => (SKIP_REASON_LABELS[key] || key) + " " + count).join("、");
  }
  function TrainPanel({ status, stats, dataset, onTrain }) {
    const running = Boolean(status && status.indexing);
    const total = Number(status && status.total) || 0;
    const done = Number(status && status.done) || 0;
    const percent = total ? Math.min(100, Math.round(done / total * 100)) : 0;
    const logs = status && status.logs || [];
    const elapsed = running && status.startedAt ? Math.max(0, Math.round((Date.now() - status.startedAt) / 1e3)) : 0;
    return /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "fkb-trainpanel", children: [
      /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "fkb-panel", children: [
        /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "fkb-panel-head", children: [
          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "fkb-panel-title", children: "训练任务" }),
          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "fkb-panel-desc", children: "训练在宿主后台运行：可以切页签、看文件、关掉抽屉，回来还能接着看进度。" })
        ] }),
        running ? /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(import_jsx_runtime10.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "fkb-train-now", children: [
            /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "fkb-train-pct", children: total ? percent + "%" : "准备中" }),
            /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Bar, { value: done, max: total || 1 })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "fkb-train-meta", children: [
            status.phase || "处理中",
            " · ",
            done,
            "/",
            total || "?",
            " · 当前 ",
            status.current || "扫描目录…",
            elapsed ? " · 已用 " + elapsed + "s" : "",
            status.force ? " · 本次为全量重训" : ""
          ] })
        ] }) : /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "fkb-train-meta", children: status && status.error ? "上次训练失败：" + status.error : "当前没有运行中的训练。" }),
        /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "fkb-train-actions", children: [
          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Button, { icon: "play", variant: "primary", onClick: () => onTrain(false), disabled: running, children: "开始训练" }),
          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Button, { icon: "rotate", onClick: () => onTrain(true), disabled: running, children: "全量重训" })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "fkb-panel", children: [
        /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "fkb-panel-head", children: [
          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "fkb-panel-title", children: "训练日志" }),
          /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "fkb-panel-desc", children: [
            "最近 ",
            logs.length,
            " 条，最新的在最上面。"
          ] })
        ] }),
        logs.length ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "fkb-train-log", children: logs.slice().reverse().map((item, index) => /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "fkb-train-line", children: [
          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "fkb-train-time", children: formatTime(item.at) }),
          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { title: item.text, children: item.text })
        ] }, index)) }) : /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "fkb-panel-desc", children: "还没有日志。开始一次训练就能看到每个文件的处理过程。" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "fkb-panel", children: [
        /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "fkb-panel-title", children: "上次训练结果" }),
        /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "fkb-kv", children: [
          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { children: "完成时间" }),
          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("strong", { children: dataset.builtAt ? formatTime(dataset.builtAt) : "未训练" }),
          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { children: "用时" }),
          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("strong", { children: status && status.durationMs ? Math.max(1, Math.round(status.durationMs / 1e3)) + " 秒" : "—" }),
          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { children: "收录文件" }),
          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("strong", { children: stats.files || 0 }),
          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { children: "生成分段" }),
          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("strong", { children: stats.chunks || 0 }),
          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { children: "图谱节点" }),
          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("strong", { children: stats.graphNodes || 0 }),
          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { children: "图谱关系" }),
          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("strong", { children: stats.graphEdges || 0 }),
          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { children: "跳过文件" }),
          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("strong", { children: stats.skipped || 0 }),
          skipReasonText(stats) ? /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(import_jsx_runtime10.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { children: "跳过原因" }),
            /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("strong", { children: skipReasonText(stats) })
          ] }) : null
        ] }),
        stats.skippedLarge && stats.skippedLarge.length ? /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "fkb-panel-desc", style: { marginTop: 8 }, children: [
          "超过大小上限未入索引：",
          stats.skippedLarge.map((item) => item.name + "（" + item.sizeMb + " MB）").join("、"),
          "。 可在 CAD 里另存小体积版本，或把这类大图纸单独建一个知识库。"
        ] }) : null
      ] })
    ] });
  }

  // plugins/planb/planb-knowledge-base/client/client.jsx
  var import_jsx_runtime11 = __require("react/jsx-runtime");
  var ID = "planb-knowledge-base";
  function DatabaseIcon({ size = 15 }) {
    return /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)(
      "svg",
      {
        width: size,
        height: size,
        viewBox: "0 0 24 24",
        fill: "none",
        stroke: "currentColor",
        strokeWidth: "1.7",
        strokeLinecap: "round",
        strokeLinejoin: "round",
        "aria-hidden": "true",
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("ellipse", { cx: "12", cy: "5.5", rx: "8", ry: "3" }),
          /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("path", { d: "M4 5.5v13c0 1.66 3.58 3 8 3s8-1.34 8-3v-13" }),
          /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("path", { d: "M4 12c0 1.66 3.58 3 8 3s8-1.34 8-3" })
        ]
      }
    );
  }
  function Toast({ toast }) {
    if (!toast) return null;
    return /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "fkb-toast" + (toast.tone === "error" ? " is-error" : ""), role: "status", children: [
      /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Icon, { name: toast.tone === "error" ? "alert" : "check", size: 14 }),
      /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { children: toast.text })
    ] });
  }
  function KnowledgeBase() {
    const [boot, setBoot] = (0, import_react11.useState)("loading");
    const [state, setState] = (0, import_react11.useState)(null);
    const [bootError, setBootError] = (0, import_react11.useState)("");
    const [datasetId, setDatasetId] = (0, import_react11.useState)(null);
    const [loading, setLoading] = (0, import_react11.useState)(false);
    const [toast, setToast] = (0, import_react11.useState)(null);
    const toastTimer = (0, import_react11.useRef)(null);
    const notify = (0, import_react11.useCallback)((text, tone = "ok") => {
      setToast({ text, tone });
      if (toastTimer.current) clearTimeout(toastTimer.current);
      toastTimer.current = setTimeout(() => setToast(null), 2600);
    }, []);
    const refresh = (0, import_react11.useCallback)(async () => {
      setLoading(true);
      try {
        const data = await kb.state();
        setState(data);
        setBoot("ready");
        setBootError("");
      } catch (error) {
        setBoot("error");
        setBootError(error.message || "宿主半部没有响应");
      } finally {
        setLoading(false);
      }
    }, []);
    const start = (0, import_react11.useCallback)(async () => {
      try {
        const data = await waitHost();
        setState(data);
        setBoot("ready");
        setBootError("");
      } catch (error) {
        setBoot("error");
        setBootError(error.message || "宿主半部没有响应");
      }
    }, []);
    (0, import_react11.useEffect)(() => {
      start();
      return () => {
        if (toastTimer.current) clearTimeout(toastTimer.current);
      };
    }, [start]);
    const anyIndexing = Boolean(state && state.datasets.some((item) => item.status && item.status.indexing));
    (0, import_react11.useEffect)(() => {
      if (!anyIndexing || datasetId) return void 0;
      const timer = setInterval(() => {
        refresh();
      }, 1200);
      return () => clearInterval(timer);
    }, [anyIndexing, datasetId, refresh]);
    if (boot === "loading") {
      return /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("div", { className: "fkb-root", children: /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "fkb-loading", children: [
        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Icon, { name: "refresh", size: 15, className: "fkb-spin" }),
        "正在连接知识库宿主…"
      ] }) });
    }
    if (boot === "error") {
      return /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("div", { className: "fkb-root", children: /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("div", { className: "fkb-scroll", children: /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "fkb-page", children: [
        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("div", { className: "fkb-chrome", children: /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "fkb-chrome-main", children: [
          /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Icon, { name: "database", size: 15 }),
          /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { children: "本地索引" }),
          /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { className: "fkb-chrome-sep", children: "·" }),
          /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { className: "fkb-chrome-note", children: "宿主半部未连接" })
        ] }) }),
        /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "fkb-error", children: [
          /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Icon, { name: "alert", size: 15 }),
          /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("span", { children: [
            "宿主半部没有就绪：",
            bootError,
            "。确认插件已在「设置 → 插件」里启用（全局作用域），必要时重启应用。"
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Button, { variant: "primary", icon: "refresh", onClick: () => {
          resetHost();
          setBoot("loading");
          start();
        }, children: "重试连接" })
      ] }) }) });
    }
    const datasets = state ? state.datasets : [];
    return /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "fkb-root", children: [
      datasetId ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
        DetailView,
        {
          datasetId,
          datasets,
          workspace: state.workspace,
          onBack: () => setDatasetId(null),
          onNotify: notify,
          onRefreshList: refresh
        },
        datasetId
      ) : /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
        ListView,
        {
          state,
          loading,
          error: bootError,
          onOpen: (id) => setDatasetId(id),
          onRefresh: refresh,
          onNotify: notify
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Toast, { toast })
    ] });
  }
  function injectStyle() {
    if (typeof document === "undefined") return () => {
    };
    const existing = document.querySelector('style[data-planb-plugin-style="' + ID + '"]');
    if (existing) existing.remove();
    const style = document.createElement("style");
    style.setAttribute("data-planb-plugin", ID);
    style.setAttribute("data-planb-plugin-style", ID);
    style.textContent = STYLE;
    document.head.appendChild(style);
    return () => {
      try {
        style.remove();
      } catch {
      }
    };
  }
  function safeToken(value) {
    return String(value || "").toLowerCase().replace(/[^\p{L}\p{N}_-]+/gu, "-").replace(/^-+|-+$/g, "");
  }
  function registerCommands(ctx, disposers) {
    const api2 = ctx && ctx.commands && typeof ctx.commands.register === "function" ? ctx.commands : null;
    if (!api2) return;
    let disposed = false;
    const commandDisposers = [];
    let datasetDisposers = [];
    const disposeCommands = () => {
      for (const dispose of commandDisposers.splice(0)) {
        try {
          dispose();
        } catch {
        }
      }
    };
    const disposeDatasetCommands = () => {
      for (const dispose of datasetDisposers.splice(0)) {
        try {
          dispose();
        } catch {
        }
      }
    };
    disposers.push(() => {
      disposed = true;
    });
    disposers.push(disposeCommands);
    disposers.push(disposeDatasetCommands);
    const register = (definition, target) => {
      if (disposed) return null;
      try {
        const dispose = api2.register(definition);
        if (typeof dispose === "function") target.push(dispose);
        return dispose;
      } catch (error) {
        console.warn("[kb] 注册斜杠命令失败：" + definition.id, error);
        return null;
      }
    };
    register({
      id: "知识库",
      label: "知识库检索",
      description: "在对话中检索知识库；不跳转页面",
      keywords: ["kb", "knowledge", "knowledgebase", "rag", "zhishiku", "zsk", "知识库", "检索"],
      icon: "database",
      run(helpers) {
        helpers.insertText("请使用知识库检索并回答：");
        helpers.toast("已插入知识库检索请求", "info");
      }
    }, commandDisposers);
    const loadDatasetCommands = async () => {
      let state = null;
      try {
        state = await waitHost();
      } catch {
        return;
      }
      if (disposed) return;
      const datasets = Array.isArray(state && state.datasets) ? state.datasets : [];
      disposeDatasetCommands();
      const used = /* @__PURE__ */ new Set(["知识库"]);
      for (const dataset of datasets) {
        if (!dataset || !dataset.id) continue;
        const name = String(dataset.name || dataset.id);
        const datasetId = String(dataset.id);
        const base = "知识库-" + (safeToken(name) || safeToken(datasetId) || "dataset");
        let token = base;
        let suffix = 2;
        while (used.has(token)) token = base + "-" + suffix++;
        used.add(token);
        register({
          id: token,
          label: "知识库：" + name,
          description: "在对话中检索「" + name + "」（id: " + datasetId + "）",
          keywords: ["kb", "knowledge", "rag", "zhishiku", "dataset", datasetId, name],
          icon: "database",
          run(helpers) {
            helpers.insertText("请使用知识库「" + name + "」（id: " + datasetId + "）检索并回答：");
            helpers.toast("已插入知识库「" + name + "」的提问前缀", "info");
          }
        }, datasetDisposers);
      }
    };
    void loadDatasetCommands();
  }
  function apply(ctx) {
    const disposers = [];
    const slot = ctx && ctx.slots;
    if (slot && typeof slot.register === "function") {
      disposers.push(slot.register({ name: "sidebar.panellist", id: ID, order: 20, label: "知识库" }, DatabaseIcon));
      disposers.push(slot.register({ name: "main", id: ID + "-page", key: ID, order: 20, label: "知识库" }, KnowledgeBase));
    }
    if (ctx && ctx.locale && typeof ctx.locale.register === "function") {
      try {
        ctx.locale.register(ID, {
          zh: { label: "知识库", searchTest: "搜索测试", chatTest: "问答测试", importData: "数据导入", train: "开始训练" },
          en: { label: "Knowledge Base", searchTest: "Search test", chatTest: "Chat test", importData: "Import data", train: "Train" }
        });
      } catch {
      }
    }
    try {
      registerCommands(ctx, disposers);
    } catch (error) {
      console.warn("[kb] 斜杠命令初始化失败", error);
    }
    const removeStyle = injectStyle();
    disposers.push(removeStyle);
    if (ctx && typeof ctx.effect === "function") {
      try {
        ctx.effect(() => removeStyle);
      } catch {
      }
    }
    return () => {
      for (const dispose of disposers) {
        try {
          if (typeof dispose === "function") dispose();
        } catch {
        }
      }
    };
  }
  var client_default = { apply };
  return __toCommonJS(client_exports);
})();

    return __KB_ENTRY
  },
})
