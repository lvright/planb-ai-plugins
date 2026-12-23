/**
 * ERP 工作台样式：全部规则都限制在 .erp- 前缀内，只消费宿主设计 token。
 *
 * 版式参考制造业 ERP 的密集数据台：48px 顶部工具带、216px 内部导航、
 * 12.5px 表格正文、右对齐等宽数字、1px 发丝线；明暗主题共用一套规则。
 */
export const STYLE_TEXT = `
.erp-root {
  --erp-nav-w: 216px;
  --erp-top-h: 48px;
  position: relative;
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  background: var(--bg);
  color: var(--ink);
  font-family: var(--font-sans);
  font-size: 14px;
  line-height: 1.5;
  container-type: inline-size;
}
.erp-root *, .erp-root *::before, .erp-root *::after { box-sizing: border-box; }
.erp-root button, .erp-root input, .erp-root select, .erp-root textarea { font: inherit; color: inherit; }
.erp-icon { display: block; flex-shrink: 0; }
.erp-mark { display: block; flex-shrink: 0; }

.erp-topbar {
  display: flex; align-items: center; gap: 10px;
  height: var(--erp-top-h); flex: 0 0 var(--erp-top-h);
  padding: 0 16px;
  background: var(--surface);
  border-bottom: 1px solid var(--line);
  /* 宿主侧栏 z-index 40 且调宽手柄探出 6px；插件顶栏必须低于侧栏层，
     否则顶栏会在侧栏右缘压住拖动手柄 */
  position: relative; z-index: 30;
}
.erp-brand { display: flex; align-items: center; gap: 9px; padding-right: 8px; flex-shrink: 0; }
.erp-brand-name b, .erp-brand-name span { white-space: nowrap; }
/* 左上角品牌标记只保留图标本身，不加圆角方块底；图标使用当前主色 */
.erp-brand-mark {
  display: flex; align-items: center; justify-content: center;
  width: 22px; height: 22px; border-radius: 0;
  background: none; border: 0; box-shadow: none;
  color: var(--primary);
}
.erp-brand-mark svg { width: 22px; height: 22px; }
.erp-brand-name { display: flex; flex-direction: column; gap: 1px; line-height: 1.15; }
.erp-brand-name b { font-size: 14px; font-weight: 600; letter-spacing: 0.01em; }
.erp-brand-name span { font-size: 12px; color: var(--ink-3); letter-spacing: 0.08em; }
.erp-top-divider { width: 1px; height: 22px; background: var(--line); margin: 0 4px; }
.erp-company-switch {
  display: flex; align-items: center; gap: 7px; height: 30px; padding: 0 10px;
  border-radius: 8px; border: 1px solid transparent; background: transparent;
  color: var(--ink-2); cursor: pointer; transition: background 140ms ease, border-color 140ms ease;
  flex-shrink: 1; min-width: 0;
}
.erp-company-switch b, .erp-company-switch .erp-sub { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.erp-company-switch b { max-width: 168px; }
.erp-company-switch { flex-shrink: 0; max-width: 260px; }
.erp-company-switch:hover { background: var(--hover); border-color: var(--line); color: var(--ink); }
.erp-company-switch b { font-weight: 500; font-size: 14px; }
.erp-company-switch .erp-sub { font-size: 12px; color: var(--ink-3); }
.erp-top-spacer { flex: 1 1 auto; min-width: 0; }
@media (max-width: 1500px) { .erp-user-name { display: none; } }
.erp-search, .erp-top-pill, .erp-topbar > .erp-btn, .erp-topbar > .erp-icon-btn, .erp-avatar { flex-shrink: 0; }
.erp-search {
  display: flex; align-items: center; gap: 7px;
  height: 32px; width: 260px; padding: 0 10px;
  border-radius: 8px; border: 1px solid var(--input);
  background: var(--background); color: var(--muted-foreground);
  cursor: pointer; transition: border-color 140ms ease, background 140ms ease;
}
.erp-search:hover { border-color: var(--line-strong); background: var(--surface); }
.erp-search span { font-size: 14px; flex: 1 1 auto; text-align: left; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.erp-search kbd {
  font-family: var(--font-sans); font-size: 12px; color: var(--ink-3);
  border: 1px solid var(--line); border-bottom-width: 2px; border-radius: 4px;
  padding: 0 4px; background: var(--surface);
}
.erp-top-icon { position: relative; display: inline-flex; align-items: center; justify-content: center; width: 32px; height: 32px; border: 1px solid transparent; border-radius: 8px; background: transparent; color: var(--ink-2); cursor: pointer; flex-shrink: 0; }
.erp-top-icon:hover { background: var(--hover); border-color: transparent; color: var(--ink); }
.erp-top-icon.is-open { color: var(--success); border-color: color-mix(in srgb, var(--success) 28%, var(--line)); background: color-mix(in srgb, var(--success) 8%, var(--surface)); }
.erp-top-icon.is-closed { color: var(--ink-3); }
.erp-top-icon-badge { position: absolute; top: -5px; right: -5px; min-width: 16px; height: 16px; padding: 0 4px; border-radius: 999px; background: var(--surface); color: var(--success); border: 1px solid color-mix(in srgb, var(--success) 40%, var(--line)); font-size: 12px; line-height: 14px; text-align: center; font-variant-numeric: tabular-nums; }
.erp-top-icon-badge.is-danger { background: var(--danger); color: #fff; border-color: var(--danger); font-weight: 600; }
.erp-user-pill { display: inline-flex; align-items: center; justify-content: center; width: 32px; height: 32px; padding: 0; border: 1px solid transparent; border-radius: 999px; background: transparent; color: var(--ink-2); cursor: pointer; flex-shrink: 0; }
.erp-user-pill:hover { background: var(--hover); border-color: var(--line-strong); }
.erp-user-pill .erp-avatar { width: 24px; height: 24px; font-size: 12px; border: 0; }
.erp-top-pill {
  display: inline-flex; align-items: center; gap: 6px; max-width: 132px;
  height: 28px; padding: 0 10px; border-radius: 999px;
  border: 1px solid var(--line); background: var(--surface-muted);
  color: var(--ink-2); font-size: 12px; cursor: pointer; white-space: nowrap;
  transition: background 140ms ease, border-color 140ms ease;
}
.erp-top-pill:hover { background: var(--hover); border-color: var(--line-strong); }
.erp-top-pill.is-open { color: var(--success); border-color: color-mix(in srgb, var(--success) 28%, var(--line)); background: color-mix(in srgb, var(--success) 8%, var(--surface)); }
.erp-top-pill.is-closed { color: var(--ink-3); }
.erp-avatar {
  display: inline-flex; align-items: center; justify-content: center;
  width: 28px; height: 28px; border-radius: 999px;
  background: var(--accent-soft); color: var(--accent-strong);
  font-size: 12px; font-weight: 600; border: 1px solid color-mix(in srgb, var(--accent) 20%, transparent);
}

.erp-body { display: flex; min-height: 0; flex: 1 1 auto; }
.erp-nav {
  width: var(--erp-nav-w); flex: 0 0 var(--erp-nav-w);
  display: flex; flex-direction: column; min-height: 0;
  background: var(--sidebar);
  border-right: 1px solid var(--line);
  transition: width 160ms ease, flex-basis 160ms ease;
}
.erp-nav-scroll { flex: 1 1 auto; min-height: 0; overflow-y: auto; padding: 8px 8px 14px; scrollbar-width: thin; }
.erp-nav-group { margin-bottom: 3px; }
.erp-nav-group-head {
  display: flex; align-items: center; gap: 8px; width: 100%;
  height: 36px; padding: 0 9px; border: 0; border-radius: 10px;
  background: transparent; color: var(--ink-2); cursor: pointer;
  font-size: 14px; font-weight: 500; text-align: left;
  transition: background 120ms ease, color 120ms ease;
}
.erp-nav-group-head:hover { background: var(--hover); color: var(--ink); }
.erp-nav-group-head.is-active {
  color: var(--sidebar-accent-foreground);
  background: var(--sidebar-accent);
}
.erp-nav-group-head > .erp-icon { color: var(--ink-3); }
.erp-nav-group-head.is-active > .erp-icon { color: var(--accent-strong); }
.erp-nav-group-head .erp-chev { margin-left: auto; color: var(--ink-4); transition: transform 140ms ease; }
.erp-nav-group-head.is-open .erp-chev { transform: rotate(90deg); }
.erp-nav-items {
  display: flex; flex-direction: column; gap: 1px;
  margin: 2px 0 6px 15px; padding: 2px 0 3px 9px;
  border-left: 1px solid color-mix(in srgb, var(--line-strong) 72%, transparent);
}
.erp-nav-section {
  padding: 6px 7px 2px 3px;
  font-size: 12px; color: var(--ink-4); letter-spacing: 0.05em;
}
.erp-nav-item {
  display: flex; align-items: center; gap: 8px;
  height: 32px; margin-left: 0; padding: 0 8px 0 6px;
  border: 0; border-radius: 8px; background: transparent;
  color: var(--ink-2); font-size: 14px; text-align: left; cursor: pointer;
  position: relative;
  transition: background 120ms ease, color 120ms ease;
}
.erp-nav-item > .erp-icon { color: var(--ink-4); }
.erp-nav-item:hover { background: var(--hover); color: var(--ink); }
.erp-nav-item:hover > .erp-icon { color: var(--ink-2); }
.erp-nav-item.is-active {
  background: var(--sidebar-accent); color: var(--sidebar-accent-foreground); font-weight: 500;
  box-shadow: none;
}
.erp-nav-item.is-active > .erp-icon { color: var(--sidebar-accent-foreground); }
.erp-nav-item .erp-nav-badge {
  margin-left: auto; font-size: 12px; color: var(--ink-3);
  background: var(--surface-muted); border: 1px solid var(--line);
  border-radius: 999px; padding: 0 5px; line-height: 15px;
}
.erp-nav-item.is-active .erp-nav-badge { color: var(--accent-strong); border-color: color-mix(in srgb, var(--accent) 25%, var(--line)); background: var(--accent-soft); }
.erp-nav-foot {
  flex: 0 0 auto; border-top: 1px solid var(--line);
  padding: 8px; display: flex; flex-direction: column; gap: 4px;
  max-height: 55%; overflow-y: auto;
}
.erp-nav.is-collapsed .erp-nav-foot { padding: 2px; gap: 0; }
.erp-nav.is-collapsed .erp-storage-chip,
.erp-nav.is-collapsed .erp-backup-chip { height: 22px; border-radius: 8px; }
.erp-nav.is-collapsed .erp-nav-collapse { height: 28px; }
.erp-storage-chip {
  display: flex; align-items: center; gap: 7px; width: 100%;
  border: 1px solid var(--line); border-radius: 8px; background: var(--surface-muted);
  padding: 6px 8px; color: var(--ink-3); font-size: 12px; text-align: left; cursor: pointer;
}
.erp-storage-chip:hover { background: var(--hover); color: var(--ink-2); }
.erp-storage-chip b { color: var(--ink-2); font-weight: 500; font-size: 12px; }
.erp-mini-label { display: none; }
.erp-storage-chip .erp-dot { width: 6px; height: 6px; border-radius: 999px; background: var(--success); flex: 0 0 auto; }
.erp-storage-chip.is-error .erp-dot { background: var(--danger); }
.erp-nav-collapse {
  display: flex; align-items: center; gap: 7px; height: 26px; padding: 0 8px;
  border: 0; border-radius: 8px; background: transparent; color: var(--ink-3);
  font-size: 12px; cursor: pointer;
}
.erp-nav-collapse:hover { background: var(--hover); color: var(--ink-2); }
.erp-backup-chip {
  display: flex; align-items: center; gap: 7px; width: 100%;
  border: 1px solid var(--line); border-radius: 8px; background: transparent;
  padding: 5px 8px; color: var(--ink-3); font-size: 12px; text-align: left; cursor: pointer;
}
.erp-backup-chip:hover { background: var(--hover); color: var(--ink-2); }
.erp-backup-chip > .erp-icon { color: var(--ink-4); flex: 0 0 auto; }
.erp-backup-chip b { display: block; color: var(--ink-2); font-weight: 500; font-size: 12px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.erp-backup-chip span { display: block; font-size: 12px; color: var(--ink-3); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.erp-backup-chip .erp-backup-time { margin-left: auto; color: var(--ink-3); font-variant-numeric: tabular-nums; }

.erp-tabbar-shell { display: flex; align-items: center; flex: 0 0 auto; width: 100%; min-width: 0; overflow: hidden; min-height: 44px; background: var(--surface); border-bottom: 1px solid var(--line); padding-right: 8px; }
.erp-tabbar-more { flex: 0 0 auto; width: 28px; height: 28px; border: 1px solid transparent; border-radius: 8px; background: transparent; color: var(--ink-3); cursor: pointer; display: inline-flex; align-items: center; justify-content: center; }
.erp-tabbar-more:hover { background: var(--hover); color: var(--ink); border-color: var(--line); }
.erp-tabbar {
  display: flex; align-items: center; gap: 4px;
  flex: 1 1 0; min-width: 0; width: 0; min-height: 44px;
  padding: 6px 12px;
  background: var(--surface);
  overflow-x: auto; overflow-y: hidden; scrollbar-width: none; -ms-overflow-style: none;
  -webkit-mask-image: linear-gradient(to right, transparent 0, #000 18px, #000 calc(100% - 18px), transparent 100%);
  mask-image: linear-gradient(to right, transparent 0, #000 18px, #000 calc(100% - 18px), transparent 100%);
}
.erp-tabbar::-webkit-scrollbar { display: none; height: 0; width: 0; }
.erp-tab-menu { position: fixed; z-index: 1000; width: 176px; padding: 5px; background: var(--surface); border: 1px solid var(--line-strong); border-radius: 10px; box-shadow: var(--shadow-lg); max-height: min(420px, calc(100vh - 16px)); overflow-y: auto; }
.erp-tab-menu-item { display: flex; align-items: center; justify-content: space-between; width: 100%; height: 32px; padding: 0 9px; border: 0; border-radius: 8px; background: transparent; color: var(--ink-2); font-size: 12px; text-align: left; cursor: pointer; white-space: nowrap; }
.erp-tab-menu-item:hover:not(:disabled) { background: var(--hover); color: var(--ink); }
.erp-tab-menu-item:disabled { color: var(--ink-4); cursor: not-allowed; }
.erp-tab-menu-hint { font-size: 12px; color: var(--ink-4); margin-left: 8px; }
.erp-tabbar-item {
  display: inline-flex; align-items: center; gap: 6px;
  height: 32px; padding: 0 6px 0 9px; flex: 0 0 auto;
  border: 1px solid transparent; border-radius: 8px;
  background: transparent; color: var(--ink-3);
  font-size: 14px; cursor: pointer; user-select: none; white-space: nowrap;
}
.erp-tabbar-item:hover { color: var(--ink-2); background: var(--hover); }
.erp-tabbar-item.is-active {
  background: var(--muted); color: var(--ink); font-weight: 500;
  border-color: transparent;
}
.erp-tabbar-item > .erp-icon { color: var(--ink-4); }
.erp-tabbar-item.is-active > .erp-icon { color: var(--ink); }
.erp-tabbar-close {
  display: inline-flex; align-items: center; justify-content: center;
  width: 16px; height: 16px; border: 0; border-radius: 4px;
  background: transparent; color: var(--ink-4); cursor: pointer; padding: 0;
}
.erp-tabbar-close:hover { background: var(--active); color: var(--ink); }
.erp-tabbar-item.is-active .erp-tabbar-close:hover { background: var(--surface-muted); }
.erp-table th.erp-align-center, .erp-table td.erp-align-center { white-space: nowrap; }
.erp-table th:first-child, .erp-table td:first-child { padding-left: 12px; }
.erp-table th:last-child, .erp-table td:last-child { padding-right: 12px; }
.erp-voucher-lines th:first-child, .erp-voucher-lines td:first-child { padding-left: 12px; }
.erp-voucher-lines th:last-child, .erp-voucher-lines td:last-child { padding-right: 12px; }
.erp-report-table th:first-child, .erp-report-table td:first-child { padding-left: 12px; }
.erp-report-table th:last-child, .erp-report-table td:last-child { padding-right: 12px; }
.erp-row-actions { display: inline-flex; align-items: center; justify-content: center; gap: 1px; flex-wrap: nowrap; vertical-align: middle; }
.erp-row-text {
  appearance: none; border: 0; background: transparent; color: var(--ink-2);
  height: 24px; padding: 0 5px; border-radius: 8px; font-size: 12px; line-height: 1;
  cursor: pointer; white-space: nowrap; font-family: inherit;
}
.erp-row-text:hover { background: var(--hover); color: var(--ink); }
.erp-row-text:focus-visible { outline: 2px solid var(--accent); outline-offset: 1px; }
.erp-row-text.is-danger { color: var(--danger); }
.erp-row-text.is-danger:hover { background: var(--danger-soft, #fdecea); }
.erp-row-text:disabled { color: var(--ink-4); cursor: not-allowed; background: transparent; }
.erp-table td.erp-align-center { white-space: normal; }
.erp-table td.erp-align-center .erp-row-actions { justify-content: center; flex-wrap: wrap; }

.erp-main { flex: 1 1 auto; min-width: 0; min-height: 0; display: flex; flex-direction: column; background: var(--bg); }
.erp-main-scroll { flex: 1 1 auto; min-height: 0; overflow-y: auto; padding: 20px 24px 32px; }
.erp-main-inner { max-width: 1560px; margin: 0 auto; width: 100%; }
/* 列表页不再在表格上方堆统计卡；看板/车间看板保留 KPI。 */
.erp-main-inner > [data-page]:not([data-page="dashboard"]):not([data-page="mes-dashboard"]):has(.erp-table-wrap) .erp-kpi-grid { display: none !important; }

.erp-page-head { display: flex; align-items: flex-start; gap: 16px; margin-bottom: 16px; }
.erp-page-head-main { min-width: 0; flex: 1 1 auto; }
.erp-breadcrumb { display: flex; align-items: center; gap: 5px; font-size: 12px; color: var(--ink-3); margin-bottom: 4px; }
.erp-breadcrumb .erp-bc-sep { color: var(--ink-4); }
.erp-page-title { font-size: 18px; font-weight: 600; letter-spacing: 0.005em; line-height: 1.3; margin: 0; display: flex; align-items: center; gap: 8px; }
.erp-title-badge { display: inline-flex; align-items: center; font-weight: 400; }
.erp-page-sub { margin-top: 3px; font-size: 14px; color: var(--ink-3); }
.erp-page-actions { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; justify-content: flex-end; }

.erp-toolbar {
  display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center;
  gap: 6px 10px; padding: 8px 10px; margin-bottom: 12px;
  background: var(--surface); border: 1px solid var(--line); border-radius: 10px;
}
.erp-toolbar .erp-tool-spacer { display: none; }
.erp-toolbar-left {
  display: flex; align-items: center; gap: 6px 8px; flex-wrap: wrap; min-width: 0;
  padding: 1px 0;
}
.erp-toolbar-right { display: flex; align-items: center; justify-content: flex-end; gap: 6px; flex-shrink: 0; white-space: nowrap; }
.erp-toolbar .erp-select { width: auto; min-width: 96px; }
.erp-toolbar-label { font-size: 12px; color: var(--ink-3); white-space: nowrap; }
.erp-toolbar .erp-btn { height: 32px; }
.erp-toolbar .erp-input { height: 28px; }
.erp-toolbar .erp-search { width: 230px; height: 32px; }
@media (max-width: 900px) {
  .erp-toolbar { grid-template-columns: minmax(0, 1fr); }
  .erp-toolbar-left { flex-wrap: wrap; }
  .erp-toolbar-right { justify-content: flex-start; }
}

.erp-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  height: 30px; padding: 0 12px; border-radius: 8px; border: 1px solid transparent;
  background: transparent; color: var(--ink-2); font-size: 14px; font-weight: 500; line-height: 1;
  cursor: pointer; white-space: nowrap; user-select: none;
  transition: background 130ms ease, border-color 130ms ease, color 130ms ease, transform 130ms ease;
}
.erp-btn:active { transform: translateY(0.5px); }
.erp-btn:disabled { opacity: 0.5; cursor: not-allowed; }
.erp-btn:focus-visible { outline: none; box-shadow: 0 0 0 3px color-mix(in srgb, var(--ring) 50%, transparent); }
.erp-btn > span:not(.erp-spinner) { display: inline; margin: 0; color: inherit; font-size: inherit; line-height: inherit; }
.erp-btn.is-primary { background: var(--accent); color: var(--accent-ink); box-shadow: var(--shadow-sm); }
.erp-btn.is-primary:hover { background: var(--accent-strong); }
.erp-btn.is-secondary { background: var(--background); border-color: var(--line); color: var(--ink);; box-shadow: var(--shadow-xs); }
.erp-btn.is-secondary:hover { background: var(--hover); border-color: var(--line-strong); color: var(--ink); }
.erp-btn.is-ghost { color: var(--ink-2); }
.erp-btn.is-ghost:hover { background: var(--hover); color: var(--ink); }
.erp-btn.is-outline { border-color: var(--line); color: var(--ink); background: var(--background); }
.erp-btn.is-outline:hover { background: var(--hover); color: var(--ink); }
.erp-btn.is-danger { background: var(--danger); color: #fff; }
.erp-btn.is-danger:hover { background: color-mix(in srgb, var(--danger) 86%, #000); }
.erp-btn.is-soft { background: var(--accent-soft); color: var(--accent-strong); border-color: color-mix(in srgb, var(--accent) 18%, transparent); }
.erp-btn.is-soft:hover { background: color-mix(in srgb, var(--accent-soft) 72%, var(--accent) 8%); }
.erp-btn.is-success { background: var(--success); color: #fff; }
.erp-btn.is-warning { background: var(--amber-soft); color: var(--amber); border-color: color-mix(in srgb, var(--amber) 26%, transparent); }
.erp-btn.is-xs { height: 24px; padding: 0 8px; font-size: 12px; border-radius: 8px; }
.erp-btn.is-sm { height: 28px; padding: 0 10px; font-size: 12px; }
.erp-btn.is-lg { height: 36px; padding: 0 15px; font-size: 14px; }
.erp-btn.is-link { height: auto; padding: 0; border: 0; background: transparent; color: var(--accent-strong); }
.erp-btn.is-link:hover { text-decoration: underline; }
.erp-icon-btn {
  display: inline-flex; align-items: center; justify-content: center;
  width: 28px; height: 28px; border-radius: 8px; border: 1px solid transparent;
  background: transparent; color: var(--ink-3); cursor: pointer;
  transition: background 120ms ease, color 120ms ease;
}
.erp-icon-btn:hover { background: var(--hover); color: var(--ink); }
.erp-icon-btn.is-danger:hover { background: var(--danger-soft, color-mix(in srgb, var(--danger) 10%, transparent)); color: var(--danger); }

.erp-input, .erp-select, .erp-textarea {
  width: 100%; height: 32px; padding: 0 9px;
  border: 1px solid var(--input); border-radius: 8px;
  background: var(--surface); color: var(--ink);
  font-size: 14px; outline: none;
  transition: border-color 130ms ease, box-shadow 130ms ease;
}
.erp-input::placeholder, .erp-textarea::placeholder { color: var(--ink-4); }
.erp-input:focus, .erp-select:focus, .erp-textarea:focus {
  border-color: var(--ring);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--ring) 50%, transparent);
}
.erp-input:disabled, .erp-select:disabled { background: var(--surface-muted); color: var(--ink-3); cursor: not-allowed; }
.erp-textarea { height: auto; min-height: 64px; padding: 7px 9px; resize: vertical; line-height: 1.55; }
.erp-select {
  appearance: none; padding-right: 26px;
  background-image: linear-gradient(45deg, transparent 50%, var(--ink-3) 50%), linear-gradient(135deg, var(--ink-3) 50%, transparent 50%);
  background-position: calc(100% - 14px) calc(50% - 1px), calc(100% - 10px) calc(50% - 1px);
  background-size: 4px 4px; background-repeat: no-repeat;
}
.erp-input[type="number"]::-webkit-inner-spin-button, .erp-input[type="number"]::-webkit-outer-spin-button { -webkit-appearance: none; margin: 0; }
.erp-input[type="number"] { -moz-appearance: textfield; appearance: textfield; }
.erp-voucher-lines .erp-input, .erp-voucher-lines .erp-select { min-width: 0; padding-left: 6px; padding-right: 6px; }
.erp-voucher-lines .erp-select { padding-right: 22px; }
.erp-input.is-num { text-align: right; font-variant-numeric: tabular-nums; }
.erp-input.is-sm { height: 28px; font-size: 12px; }
.erp-search-input { position: relative; }
.erp-search-input .erp-icon { position: absolute; left: 8px; top: 50%; transform: translateY(-50%); color: var(--ink-3); pointer-events: none; }
.erp-search-input .erp-input { padding-left: 28px; width: 200px; }
.erp-check { display: inline-flex; align-items: center; gap: 6px; font-size: 14px; color: var(--ink-2); cursor: pointer; user-select: none; }
.erp-check input { width: 14px; height: 14px; accent-color: var(--accent); }

.erp-field { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.erp-field-label { font-size: 14px; color: var(--ink); display: flex; align-items: center; gap: 3px;; font-weight: 500; }
.erp-field-label .erp-req { color: var(--danger); }
.erp-field-hint { font-size: 12px; color: var(--ink-3); }
.erp-form-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
.erp-form-grid.is-3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.erp-form-grid.is-1 { grid-template-columns: minmax(0, 1fr); }
.erp-span-2 { grid-column: span 2; }
.erp-span-3 { grid-column: span 3; }

.erp-card { background: var(--surface); border: 1px solid var(--line); border-radius: 14px; padding: 20px; min-width: 0;; box-shadow: var(--shadow-sm); }
.erp-card.is-flush { padding: 0; overflow: hidden; }
.erp-card-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 16px; }
.erp-card-title { font-size: 16px; font-weight: 600; display: flex; align-items: center; gap: 7px; }
.erp-card-title .erp-icon { color: var(--ink-3); }
.erp-card-extra { font-size: 12px; color: var(--ink-3); }
.erp-grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
.erp-grid-3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; }
.erp-grid-4 { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; }
.erp-stack { display: flex; flex-direction: column; gap: 14px; }
.erp-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.erp-row.is-between { justify-content: space-between; }
.erp-muted { color: var(--ink-3); }
.erp-dim { color: var(--ink-4); }
.erp-small { font-size: 12px; }
.erp-strong { font-weight: 600; }
.erp-num { font-variant-numeric: tabular-nums; }
.erp-right { text-align: right; }
.erp-add { color: var(--success); }
.erp-sub { color: var(--danger); }
.erp-divider { height: 1px; background: var(--line); margin: 12px 0; }

.erp-kpi-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(172px, 1fr)); gap: 10px; }
.erp-kpi { background: var(--surface); border: 1px solid var(--line); border-radius: 14px; padding: 16px; position: relative; overflow: hidden; }
.erp-kpi-label { font-size: 12px; color: var(--ink-3); display: flex; align-items: center; gap: 6px; }
.erp-kpi-value { margin-top: 8px; font-size: 24px; font-weight: 600; letter-spacing: -0.01em; font-variant-numeric: tabular-nums; line-height: 1.15; }
.erp-kpi-foot { margin-top: 5px; font-size: 12px; color: var(--ink-3); display: flex; align-items: center; gap: 6px; }
.erp-kpi-icon { position: absolute; right: 11px; top: 11px; color: var(--ink-4); opacity: 0.8; }
.erp-kpi.is-accent { border-color: color-mix(in srgb, var(--accent) 24%, var(--line)); background: linear-gradient(180deg, color-mix(in srgb, var(--accent) 5%, var(--surface)), var(--surface)); }
.erp-kpi.is-warn { border-color: color-mix(in srgb, var(--amber) 26%, var(--line)); background: linear-gradient(180deg, color-mix(in srgb, var(--amber) 7%, var(--surface)), var(--surface)); }

.erp-badge {
  display: inline-flex; align-items: center; justify-content: center; gap: 4px; vertical-align: middle;
  height: 22px; padding: 0 8px; border-radius: 999px;
  font-size: 12px; font-weight: 500; line-height: 1; white-space: nowrap;
  border: 1px solid transparent;
}
.erp-badge.is-neutral { background: var(--surface-muted); color: var(--ink-2); border-color: var(--line); }
.erp-badge.is-accent { background: var(--accent-soft); color: var(--accent-strong); border-color: color-mix(in srgb, var(--accent) 18%, transparent); }
.erp-badge.is-success { background: color-mix(in srgb, var(--success) 10%, var(--surface)); color: var(--success); border-color: color-mix(in srgb, var(--success) 24%, transparent); }
.erp-badge.is-danger { background: color-mix(in srgb, var(--danger) 10%, var(--surface)); color: var(--danger); border-color: color-mix(in srgb, var(--danger) 24%, transparent); }
.erp-badge.is-amber { background: var(--amber-soft); color: var(--amber); border-color: color-mix(in srgb, var(--amber) 26%, transparent); }
.erp-badge.is-sky { background: color-mix(in srgb, var(--sky, var(--accent)) 10%, var(--surface)); color: var(--sky, var(--accent-strong)); border-color: color-mix(in srgb, var(--sky, var(--accent)) 22%, transparent); }
.erp-badge.is-violet { background: color-mix(in srgb, var(--violet, #7c5cff) 10%, var(--surface)); color: var(--violet, #6d4de0); border-color: color-mix(in srgb, var(--violet, #7c5cff) 22%, transparent); }
.erp-badge .erp-badge-dot { width: 5px; height: 5px; border-radius: 999px; background: currentColor; }

.erp-table-wrap { background: var(--surface); border: 1px solid var(--line); border-radius: 14px; overflow: hidden; min-width: 0; padding: 0; box-shadow: var(--shadow-sm); }
.erp-batch-bar { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 6px 12px; padding: 8px 12px; background: var(--accent-soft); border-bottom: 1px solid color-mix(in srgb, var(--accent) 18%, var(--line)); }
.erp-filter-inline { display: flex; align-items: center; flex-wrap: wrap; gap: 4px 8px; }
.erp-filter-focus { display: inline-flex; align-items: center; gap: 3px; height: 20px; padding: 0 6px; border-radius: 999px; background: var(--accent-soft); color: var(--accent-strong); font-size: 12px; }
.erp-filter-focus button { border: 0; background: transparent; color: inherit; cursor: pointer; padding: 0 1px; line-height: 1; }
.erp-filter-count { font-size: 12px; color: var(--ink-3); font-variant-numeric: tabular-nums; }
.erp-filter-panel { display: flex; flex-direction: column; gap: 6px; padding: 8px 10px 10px; background: var(--surface-muted); border-bottom: 1px solid var(--line); }
.erp-filter-row { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; }
.erp-filter-row .erp-select { width: 150px; }
.erp-filter-row .erp-input { width: 160px; }
.erp-filter-preset-bar { display: flex; align-items: center; flex-wrap: wrap; gap: 5px; padding-bottom: 4px; border-bottom: 1px dashed var(--line); }
.erp-filter-preset-title { font-size: 12px; color: var(--ink-4); margin-right: 2px; }
.erp-filter-presets { display: inline-flex; align-items: center; flex-wrap: wrap; gap: 4px; }
.erp-filter-preset-chip { display: inline-flex; align-items: center; height: 24px; border: 1px solid var(--line); border-radius: 999px; background: var(--surface); overflow: hidden; }
.erp-filter-preset-chip > button:first-child { border: 0; background: transparent; color: var(--ink-2); font-size: 12px; padding: 0 7px; height: 100%; cursor: pointer; max-width: 110px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.erp-filter-preset-chip > button:first-child:hover { color: var(--accent-strong); background: var(--accent-soft); }
.erp-filter-preset-remove { border: 0; border-left: 1px solid var(--line); background: transparent; color: var(--ink-4); font-size: 12px; line-height: 1; width: 20px; height: 100%; cursor: pointer; }
.erp-filter-preset-remove:hover { color: var(--danger); background: var(--danger-soft, #fdecea); }
.erp-filter-preset-bar .erp-input { width: 126px; height: 24px; }
.erp-filter-actions { display: flex; align-items: center; gap: 6px; }
.erp-search-select-wrap { position: relative; min-width: 0; }
.erp-toolbar .erp-search-select-wrap { min-width: 150px; }
.erp-filter-row .erp-search-select-wrap { width: 150px; }
.erp-search-select { display: inline-flex; align-items: center; justify-content: space-between; gap: 6px; width: 100%; padding-right: 9px; background-image: none !important; text-align: left; cursor: pointer; }
.erp-search-select > span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.erp-search-select.is-open { border-color: var(--accent); box-shadow: 0 0 0 2px var(--accent-soft); }
.erp-search-select.is-disabled { cursor: not-allowed; color: var(--ink-3); }
.erp-search-select-pop { position: fixed; z-index: 1000; max-width: 360px; padding: 4px; background: var(--surface); border: 1px solid var(--line); border-radius: 10px; box-shadow: var(--shadow-lg); }
.erp-search-select-search { display: flex; align-items: center; gap: 6px; height: 32px; padding: 0 7px; margin-bottom: 4px; border: 1px solid var(--input); border-radius: 8px; color: var(--ink-3); }
.erp-search-select-search input { flex: 1; min-width: 0; height: 100%; border: 0; outline: 0; background: transparent; color: var(--ink); font-size: 12px; }
.erp-search-select-options { max-height: 240px; overflow: auto; }
.erp-search-select-option { display: block; width: 100%; padding: 8px; border: 0; border-radius: 8px; background: transparent; color: var(--ink-2); text-align: left; font-size: 14px; cursor: pointer; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.erp-search-select-option:hover, .erp-search-select-option.is-active { background: var(--hover); color: var(--ink); }
.erp-search-select-empty { padding: 12px 8px; color: var(--ink-4); font-size: 12px; text-align: center; }
.erp-material-select { position: relative; width: 100%; min-width: 0; }
.erp-material-trigger { display: flex; align-items: center; justify-content: space-between; gap: 5px; width: 100%; height: 32px; padding: 0 7px; border: 1px solid var(--line); border-radius: 8px; background: var(--surface); color: var(--ink); font-size: 14px; text-align: left; cursor: pointer; }
.erp-material-trigger.is-sm { height: 27px; font-size: 12px; }
.erp-voucher-lines .erp-material-trigger { border-color: transparent; background: transparent; }
.erp-voucher-lines .erp-material-trigger:hover { border-color: var(--line); background: var(--surface); }
.erp-material-trigger > span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.erp-material-picker-search { display: flex; align-items: center; gap: 7px; height: 34px; padding: 0 9px; margin-bottom: 8px; border: 1px solid var(--line-strong); border-radius: 8px; color: var(--ink-3); }
.erp-material-picker-search input { flex: 1; min-width: 0; height: 100%; border: 0; outline: 0; background: transparent; color: var(--ink); font-size: 14px; }
.erp-material-picker-list { max-height: min(52vh, 430px); overflow: auto; border: 1px solid var(--line); border-radius: 8px; }
.erp-material-option { display: grid; grid-template-columns: 116px minmax(120px, 1fr) 160px 46px; align-items: center; gap: 8px; width: 100%; min-height: 34px; padding: 0 9px; border: 0; border-bottom: 1px solid var(--line); background: transparent; color: var(--ink-2); text-align: left; font-size: 12px; cursor: pointer; }
.erp-material-option:last-child { border-bottom: 0; }
.erp-material-option:hover, .erp-material-option.is-active { background: var(--accent-soft); color: var(--accent-strong); }
.erp-material-option.is-checked { background: color-mix(in srgb, var(--accent) 8%, var(--surface)); }
.erp-material-picker-list.is-multi .erp-material-option { grid-template-columns: 20px 112px minmax(120px, 1fr) 160px 46px; }
.erp-material-check { display: inline-flex; align-items: center; justify-content: center; width: 15px; height: 15px; border: 1px solid var(--line-strong); border-radius: 3px; color: #fff; font-size: 12px; }
.erp-material-option.is-checked .erp-material-check { background: var(--accent); border-color: var(--accent); }
.erp-material-option-code { font-weight: 500; color: var(--ink); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.erp-material-option-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.erp-material-option-spec, .erp-material-option-unit { color: var(--ink-3); font-size: 12px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.erp-material-picker-empty { padding: 24px 12px; color: var(--ink-4); font-size: 12px; text-align: center; }

/* 选单控件与选单弹窗：核心单据先从确认态源订单选单，再带入明细，交互与物料选择一致。 */
.erp-doc-picker { min-width: 0; }
.erp-doc-picker-field { display: flex; align-items: center; gap: 6px; min-width: 0; }
.erp-doc-picker-trigger {
  display: flex; align-items: center; gap: 7px; flex: 1 1 auto; min-width: 0; height: 32px;
  padding: 0 9px; border: 1px solid var(--line); border-radius: 8px;
  background: var(--surface); color: var(--ink-3); font-size: 14px; text-align: left; cursor: pointer;
}
.erp-doc-picker-trigger:hover { border-color: var(--line-strong); background: var(--surface-muted); }
.erp-doc-picker-trigger:focus-visible { outline: 2px solid var(--accent); outline-offset: 1px; }
.erp-doc-picker-trigger:disabled { cursor: not-allowed; color: var(--ink-4); }
.erp-doc-picker-trigger.is-selected {
  color: var(--ink);
  border-color: color-mix(in srgb, var(--accent) 32%, var(--line));
  background: color-mix(in srgb, var(--accent) 5%, var(--surface));
}
.erp-doc-picker-trigger > .erp-icon { flex: 0 0 auto; color: var(--ink-4); }
.erp-doc-picker-trigger.is-selected > .erp-icon { color: var(--accent); }
.erp-doc-picker-trigger-text { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.erp-doc-picker-trigger.is-selected .erp-doc-picker-trigger-text { font-weight: 500; }
.erp-doc-picker-trigger-action {
  flex: 0 0 auto; height: 20px; padding: 0 7px; border-radius: 999px;
  border: 1px solid var(--line); background: var(--surface-muted);
  color: var(--ink-3); font-size: 12px; line-height: 18px; white-space: nowrap;
}
.erp-doc-picker-trigger:hover .erp-doc-picker-trigger-action { border-color: var(--line-strong); color: var(--ink-2); }
.erp-doc-picker-note { margin-top: 4px; font-size: 12px; line-height: 1.6; color: var(--ink-4); }
.erp-doc-picker-search { display: flex; align-items: center; gap: 10px; margin-bottom: 9px; }
.erp-doc-picker-search .erp-search-input { flex: 1 1 auto; min-width: 0; }
.erp-doc-picker-search .erp-search-input .erp-input { width: 100%; }
.erp-doc-picker-hint { display: inline-flex; align-items: center; gap: 4px; flex: 0 0 auto; color: var(--ink-4); font-size: 12px; }
.erp-doc-picker-table { border: 1px solid var(--line); border-radius: 10px; overflow: hidden; }
.erp-doc-picker-table .erp-table-wrap { border: 0; border-radius: 0; box-shadow: none; }
.erp-doc-picker-modal .erp-modal-body { padding: 20px; }
.erp-doc-picker-selected {
  display: flex; align-items: center; gap: 6px; flex: 1 1 auto; min-width: 0;
  margin-right: auto; font-size: 12px; color: var(--ink-2);
}
.erp-doc-picker-selected .erp-icon { flex: 0 0 auto; color: var(--success); }
.erp-doc-picker-selected b { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 500; color: var(--ink); }
.erp-doc-picker-selected.is-empty { color: var(--ink-4); }
.erp-input.is-xs, .erp-select.is-xs { height: 28px; font-size: 12px; padding-top: 0; padding-bottom: 0; }
.erp-batch-count { font-size: 12px; color: var(--accent-strong); }
.erp-batch-count b { font-variant-numeric: tabular-nums; }
.erp-batch-actions { display: flex; align-items: center; flex-wrap: wrap; gap: 5px; margin-left: auto; }
.erp-col-select { width: 40px; text-align: center !important; padding-left: 10px !important; padding-right: 4px !important; }
.erp-checkbox { width: 14px; height: 14px; accent-color: var(--accent); cursor: pointer; vertical-align: middle; }
.erp-card:has(> .erp-table-wrap) { background: transparent; border: 0; padding: 0; border-radius: 0; }
.erp-card:has(> .erp-table-wrap) > .erp-card-head { padding: 0 2px 8px !important; margin-bottom: 0 !important; }
.erp-table-scroll { overflow: auto; max-width: 100%; max-height: none; scrollbar-width: thin; scrollbar-color: var(--scrollbar-thumb, var(--line-strong)) transparent; }
.erp-table-scroll::-webkit-scrollbar { height: 9px; width: 9px; }
.erp-table-scroll::-webkit-scrollbar-thumb { background: var(--scrollbar-thumb, var(--line-strong)); border-radius: 999px; border: 2px solid var(--surface); }
.erp-table-scroll::-webkit-scrollbar-thumb:hover { background: var(--scrollbar-thumb-hover, var(--line-strong)); }
.erp-table-scroll::-webkit-scrollbar-track { background: transparent; }
.erp-table { width: 100%; table-layout: fixed; border-collapse: separate; border-spacing: 0; font-size: 14px; }
.erp-table th {
  position: sticky; top: 0; z-index: 2;
  height: 38px; padding: 0 8px; text-align: left; overflow: hidden; text-overflow: ellipsis;
  background: var(--surface); color: var(--muted-foreground);
  font-size: 12px; font-weight: 500; white-space: nowrap;
  border-bottom: 1px solid var(--line);
}
/* 单元格溢出：省略号 + 悬停滚动；全文浮层由 DataTable 统一渲染。 */
.erp-cell-clip { display: block; min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.erp-cell-track { display: block; width: 100%; min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.erp-cell-clip.is-scrolling .erp-cell-track { width: max-content; min-width: 100%; overflow: visible; text-overflow: clip; animation: erp-cell-marquee var(--erp-cell-duration, 4s) ease-in-out infinite alternate; }
@keyframes erp-cell-marquee {
  from { transform: translateX(0); }
  to { transform: translateX(var(--erp-cell-shift, 0px)); }
}
.erp-cell-tip {
  position: fixed; z-index: 260; padding: 6px 9px; border-radius: 8px;
  background: var(--accent); color: var(--accent-ink);
  box-shadow: 0 8px 24px var(--shadow-md, rgba(15, 23, 42, 0.18));
  font-size: 12px; line-height: 1.5; white-space: normal; overflow-wrap: anywhere;
  pointer-events: none;
}
.erp-copy-cell .erp-cell-clip { overflow: hidden; }
.erp-table td {
  height: 38px; padding: 0 8px;
  border-bottom: 1px solid var(--line);
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: var(--ink);
  font-size: 12px; font-variant-numeric: tabular-nums; letter-spacing: -0.1px;
}
.erp-table tbody tr:last-child td { border-bottom: 0; }
.erp-table tbody tr { transition: background 100ms ease; }
.erp-table tbody tr:hover { background: var(--hover); }
.erp-table tbody tr.is-clickable { cursor: pointer; }
.erp-table tbody tr.is-selected { background: var(--accent-soft); }
.erp-table .erp-th-num, .erp-table .erp-td-num { text-align: right; font-variant-numeric: tabular-nums; }
.erp-table .erp-td-muted { color: var(--ink-3); }
.erp-table .erp-td-strong { font-weight: 500; }
.erp-table .erp-cell-wrap { white-space: normal; line-height: 1.4; padding-top: 6px; padding-bottom: 6px; }
/* 编码复制：hover / 键盘聚焦才浮出复制按钮，按钮压住文本尾部但不常驻占宽；提示在单元格内浮出，不撑开行高。 */
.erp-copy-cell { position: relative; display: block; min-width: 0; }
.erp-copy-value { display: block; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.erp-copy-btn {
  position: absolute; top: 50%; right: 0; transform: translateY(-50%);
  display: inline-flex; align-items: center; justify-content: center;
  width: 17px; height: 17px; padding: 0; border: 0; border-radius: 4px;
  background: var(--hover); color: var(--ink-4); cursor: pointer;
  opacity: 0; transition: opacity 120ms ease, color 120ms ease;
}
.erp-copy-cell:hover .erp-copy-btn, .erp-copy-cell:focus-within .erp-copy-btn { opacity: 1; }
.erp-copy-btn:hover { color: var(--accent-strong); background: var(--active); }
.erp-copy-btn:focus-visible { opacity: 1; outline: 2px solid var(--accent); outline-offset: 1px; }
.erp-copy-flash {
  position: absolute; top: 50%; right: 19px; transform: translateY(-50%);
  padding: 0 5px; border-radius: 4px; background: var(--accent); color: var(--accent-ink);
  font-size: 12px; line-height: 16px; white-space: nowrap; pointer-events: none;
}
/* 明细导入：文件选择器隐藏；提示、预览、错误与状态条都在弹层内。 */
.erp-file-input { display: none; }
.erp-line-note { display: inline-flex; align-items: center; height: 22px; padding: 0 8px; border-radius: 999px; font-size: 12px; }
.erp-line-note.is-success { background: color-mix(in srgb, var(--success) 10%, var(--surface)); color: var(--success); }
.erp-line-note.is-warning { background: var(--amber-soft); color: var(--amber); }
.erp-line-note.is-danger { background: color-mix(in srgb, var(--danger) 10%, var(--surface)); color: var(--danger); }
.erp-import-hint { display: flex; gap: 7px; align-items: flex-start; padding: 8px 10px; margin-bottom: 9px; border-radius: 10px; background: var(--surface-muted); color: var(--ink-3); font-size: 12px; line-height: 1.6; }
.erp-import-empty { padding: 24px 14px; text-align: center; color: var(--ink-4); font-size: 12px; }
.erp-import-empty b { display: block; margin-bottom: 4px; color: var(--ink-2); font-size: 14px; font-weight: 500; }
.erp-import-empty span { display: block; line-height: 1.65; }
.erp-import-summary { display: flex; align-items: center; flex-wrap: wrap; gap: 4px 12px; padding: 7px 10px; margin: 8px 0; border-radius: 10px; background: var(--surface-muted); color: var(--ink-2); font-size: 12px; }
.erp-import-summary b { font-variant-numeric: tabular-nums; }
.erp-import-summary.is-success { background: color-mix(in srgb, var(--success) 8%, var(--surface)); color: var(--success); }
.erp-import-summary.is-danger { background: color-mix(in srgb, var(--danger) 8%, var(--surface)); color: var(--danger); }
.erp-import-warnings, .erp-import-errors { max-height: 132px; overflow: auto; margin: 0 0 9px; padding: 6px 10px; border-radius: 10px; font-size: 12px; line-height: 1.65; list-style: none; }
.erp-import-warnings { background: var(--amber-soft); color: color-mix(in srgb, var(--amber) 82%, var(--ink)); }
.erp-import-errors { background: color-mix(in srgb, var(--danger) 7%, var(--surface)); color: var(--danger); }
.erp-import-preview { max-height: 210px; overflow: auto; border: 1px solid var(--line); border-radius: 10px; }
.erp-import-preview table { width: 100%; border-collapse: collapse; font-size: 12px; }
.erp-import-preview th { position: sticky; top: 0; z-index: 1; padding: 5px 8px; border-bottom: 1px solid var(--line); background: var(--surface-muted); color: var(--ink-3); font-weight: 500; text-align: left; white-space: nowrap; }
.erp-import-preview td { max-width: 220px; padding: 5px 8px; border-bottom: 1px solid color-mix(in srgb, var(--line) 70%, transparent); color: var(--ink-2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.erp-import-preview tr:last-child td { border-bottom: 0; }
.erp-import-preview .erp-right { text-align: right; font-variant-numeric: tabular-nums; }
.erp-table .erp-link { color: var(--accent-strong); cursor: pointer; }
.erp-doc-link { display: block; border: 0; background: transparent; padding: 0; text-align: left; font: inherit; color: inherit; cursor: pointer; min-width: 0; }
.erp-doc-link:hover b, .erp-doc-link:hover span { color: var(--accent-strong); }
.erp-table .erp-link:hover { text-decoration: underline; }
.erp-table.is-ledger td { font-variant-numeric: tabular-nums; }
.erp-table-foot { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 6px 10px; padding: 8px 11px; border-top: 1px solid var(--line); color: var(--ink-3); font-size: 12px; background: var(--surface); }
.erp-table-summary { display: flex; gap: 18px; flex-wrap: wrap; flex: 1 1 auto; min-width: 0; }
.erp-table-summary b { color: var(--ink); font-weight: 500; font-variant-numeric: tabular-nums; }
.erp-table-empty { padding: 40px 20px; text-align: center; }
.erp-table-empty .erp-empty-icon { margin: 0 auto 10px; color: var(--ink-4); }
.erp-table-empty b { display: block; font-size: 14px; font-weight: 500; margin-bottom: 4px; }
.erp-table-empty > span { display: block; font-size: 12px; color: var(--ink-3); margin-bottom: 12px; }
.erp-table-empty .erp-btn { display: inline-flex; align-items: center; justify-content: center; }
.erp-table-empty .erp-btn > span { display: inline; margin: 0; color: inherit; font-size: inherit; line-height: inherit; }

.erp-pagination { display: flex; align-items: center; flex-wrap: wrap; justify-content: flex-end; gap: 4px; white-space: nowrap; }
.erp-pagination > * { flex: 0 0 auto; }
.erp-pagination .erp-select { height: 25px; padding: 0 22px 0 7px; text-align: center; text-align-last: center; }
.erp-pagination button {
  min-width: 25px; height: 25px; padding: 0 6px; border-radius: 8px;
  border: 1px solid transparent; background: transparent; color: var(--ink-2);
  font-size: 12px; cursor: pointer;
  display: inline-flex; align-items: center; justify-content: center; line-height: 1;
}
.erp-pagination button:hover { background: var(--hover); }
.erp-pagination button.is-active { background: var(--accent-soft); color: var(--accent-strong); border-color: color-mix(in srgb, var(--accent) 20%, transparent); font-weight: 500; }
.erp-pagination button:disabled { opacity: 0.4; cursor: not-allowed; }

.erp-tabs { display: flex; align-items: center; gap: 2px; border-bottom: 1px solid var(--line); margin-bottom: 12px; }
/* 表格状态页签保持扁平工具条，不再套白色卡片 */
.erp-card:has(> .erp-tabs) { background: transparent; border: 0; box-shadow: none; border-radius: 0; padding: 0 !important; margin-bottom: 10px !important; }
.erp-card:has(> .erp-tabs) .erp-tabs { margin-bottom: 0; }
.erp-tab {
  position: relative; height: 32px; padding: 0 11px;
  border: 0; background: transparent; color: var(--ink-3);
  font-size: 14px; cursor: pointer; white-space: nowrap;
  display: inline-flex; align-items: center; justify-content: center; gap: 2px; line-height: 1;
}
.erp-tab:hover { color: var(--ink); }
.erp-tab.is-active { color: var(--ink); font-weight: 500; }
.erp-tab.is-active::after {
  content: ''; position: absolute; left: 9px; right: 9px; bottom: -1px; height: 2px;
  border-radius: 2px; background: var(--accent);
}
.erp-tab .erp-tab-count { margin-left: 5px; font-size: 12px; color: var(--ink-3); }

.erp-empty { padding: 48px 24px; text-align: center; color: var(--ink-3); }
.erp-empty .erp-empty-icon { display: inline-flex; width: 44px; height: 44px; align-items: center; justify-content: center; border-radius: 14px; background: var(--surface-muted); color: var(--ink-4); margin-bottom: 10px; border: 1px solid var(--line); }
.erp-empty b { display: block; color: var(--ink-2); font-size: 14px; font-weight: 500; margin-bottom: 4px; }
.erp-empty p { margin: 0 0 12px; font-size: 12px; }
.erp-loading { display: flex; align-items: center; justify-content: center; gap: 9px; padding: 40px 20px; color: var(--ink-3); font-size: 12px; }
.erp-spinner { width: 15px; height: 15px; border-radius: 999px; border: 2px solid var(--line-strong); border-top-color: var(--accent); animation: erp-spin 0.8s linear infinite; }
@keyframes erp-spin { to { transform: rotate(360deg); } }
.erp-error { border: 1px solid color-mix(in srgb, var(--danger) 28%, var(--line)); background: color-mix(in srgb, var(--danger) 6%, var(--surface)); border-radius: 10px; padding: 13px 14px; display: flex; gap: 10px; align-items: flex-start; }
.erp-error .erp-icon { color: var(--danger); margin-top: 1px; }
.erp-error b { display: block; font-size: 14px; margin-bottom: 3px; }
.erp-error span { font-size: 12px; color: var(--ink-2); word-break: break-all; }
.erp-skeleton { background: linear-gradient(90deg, var(--surface-muted), var(--hover), var(--surface-muted)); background-size: 200% 100%; animation: erp-shimmer 1.4s ease infinite; border-radius: 8px; }
@keyframes erp-shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }
.erp-skeleton-row { height: 12px; margin: 8px 0; }

.erp-mask { position: fixed; inset: 0; z-index: 90; background: rgb(0 0 0 / 0.5); display: flex; align-items: center; justify-content: center; padding: 24px; }
.erp-mask.is-drawer { align-items: stretch; justify-content: flex-end; padding: 0; }
.erp-modal {
  display: flex; flex-direction: column; width: 520px; max-width: 100%; max-height: 86vh;
  background: var(--surface); border-radius: 14px; box-shadow: var(--shadow-lg);
  border: 1px solid var(--line); overflow: hidden;
}
.erp-modal.is-sm { width: 420px; }
.erp-modal.is-lg { width: 760px; }
.erp-modal.is-xl { width: 980px; }
.erp-modal-head { display: flex; align-items: center; gap: 10px; padding: 16px; border-bottom: 1px solid var(--line); }
.erp-modal-title { font-size: 16px; font-weight: 600; flex: 1 1 auto; }
.erp-modal-body { padding: 18px; overflow-y: auto; min-height: 0; }
.erp-modal-foot { display: flex; align-items: center; justify-content: flex-end; gap: 8px; padding: 12px 16px; border-top: 1px solid var(--line); background: var(--surface); }
.erp-drawer {
  display: flex; flex-direction: column; width: 560px; max-width: 94vw; height: 100%;
  background: var(--surface); border-left: 1px solid var(--line); box-shadow: var(--shadow-lg);
}
.erp-drawer.is-wide { width: 880px; }
.erp-drawer.is-xl { width: 1080px; }
.erp-drawer-head { display: flex; align-items: center; gap: 10px; padding: 16px; border-bottom: 1px solid var(--line); }
.erp-drawer-body { flex: 1 1 auto; overflow-y: auto; padding: 20px; }
.erp-drawer-foot { display: flex; align-items: center; justify-content: flex-end; gap: 8px; padding: 12px 16px; border-top: 1px solid var(--line); background: var(--surface); }

.erp-toast-host { position: fixed; right: 18px; bottom: 18px; z-index: 120; display: flex; flex-direction: column; gap: 8px; pointer-events: none; }
.erp-toast {
  min-width: 220px; max-width: 380px; padding: 10px 13px; border-radius: 10px;
  background: var(--surface); border: 1px solid var(--line-strong); box-shadow: var(--shadow-md);
  color: var(--ink); font-size: 12px; display: flex; align-items: center; gap: 8px;
  pointer-events: auto; animation: erp-toast-in 160ms ease;
}
.erp-toast.is-success .erp-icon { color: var(--success); }
.erp-toast.is-danger .erp-icon { color: var(--danger); }
.erp-toast.is-warning .erp-icon { color: var(--amber); }
@keyframes erp-toast-in { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }

.erp-command-mask { position: fixed; inset: 0; z-index: 110; background: color-mix(in srgb, var(--ink) 26%, transparent); display: flex; align-items: flex-start; justify-content: center; padding-top: 12vh; }
.erp-command { width: 560px; max-width: 92vw; background: var(--surface); border-radius: 14px; border: 1px solid var(--line-strong); box-shadow: var(--shadow-lg); overflow: hidden; }
.erp-command input { width: 100%; height: 44px; border: 0; border-bottom: 1px solid var(--line); padding: 0 14px; outline: none; background: transparent; font-size: 14px; }
.erp-command-list { max-height: 360px; overflow-y: auto; padding: 6px; }
.erp-command-item { display: flex; align-items: center; gap: 9px; width: 100%; padding: 8px 10px; border: 0; border-radius: 8px; background: transparent; color: var(--ink-2); font-size: 14px; cursor: pointer; text-align: left; }
.erp-command-item:hover, .erp-command-item.is-active { background: var(--accent-soft); color: var(--accent-strong); }
.erp-command-item .erp-cmd-hint { margin-left: auto; font-size: 12px; color: var(--ink-4); }
.erp-command-empty { padding: 22px; text-align: center; color: var(--ink-3); font-size: 12px; }

.erp-tabs-panel { min-height: 0; }
.erp-desc { display: grid; grid-template-columns: 84px minmax(0, 1fr); gap: 7px 12px; font-size: 12px; }
.erp-desc dt { color: var(--ink-3); }
.erp-desc dd { margin: 0; color: var(--ink); }
/* 单据详情的父级（表头）信息按列排布：第一列放基础字段，第二列放金额 / 状态，避免单列过长 */
.erp-desc-columns { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 4px 26px; align-items: start; min-width: 0; }
@media print { .erp-desc-columns { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; } }
.erp-desc-columns .erp-desc { grid-template-columns: minmax(64px, max-content) minmax(0, 1fr); }
.erp-desc-columns .erp-desc dd { overflow-wrap: anywhere; }
.erp-approval-progress { display: flex; align-items: stretch; gap: 0; overflow-x: auto; padding: 2px 0 4px; }
.erp-approval-node { flex: 1 1 0; min-width: 116px; }
.erp-approval-node-head { display: flex; align-items: center; height: 22px; }
.erp-approval-dot { width: 20px; height: 20px; border-radius: 999px; display: inline-flex; align-items: center; justify-content: center; flex: 0 0 auto; color: #fff; font-size: 12px; font-weight: 600; }
.erp-approval-line { flex: 1 1 auto; height: 2px; margin-left: 6px; border-radius: 999px; }
.erp-approval-node-body { padding: 5px 12px 0 0; min-width: 0; }
.erp-approval-node-title { font-size: 12px; font-weight: 500; color: var(--ink); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.erp-approval-node-meta { margin-top: 2px; font-size: 12px; color: var(--ink-3); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.erp-approval-node-state { display: flex; align-items: center; gap: 6px; margin-top: 4px; flex-wrap: wrap; }
.erp-approval-progress.is-compact .erp-approval-node-meta { display: none; }
.erp-approval-progress.is-compact .erp-approval-node { min-width: 96px; }
.erp-approval-progress.is-compact .erp-approval-node-body { padding-top: 3px; }
/* 流程向导：大模块串联与等宽环节轨道，避免环节多时卡片左右错位 */
.erp-guide-modules { display: flex; flex-wrap: wrap; align-items: stretch; gap: 6px 8px; padding: 2px 0 6px; }
.erp-guide-module {
  flex: 1 1 132px; min-width: 132px; display: flex; align-items: center; gap: 8px;
  padding: 9px 10px; border: 1px solid var(--line); border-radius: 10px;
  background: var(--surface); color: var(--ink); text-align: left; cursor: pointer;
  transition: border-color 140ms ease, background 140ms ease;
}
.erp-guide-module:hover { border-color: var(--line-strong); background: var(--surface-muted); }
.erp-guide-module:focus-visible { outline: 2px solid color-mix(in srgb, var(--accent) 38%, transparent); outline-offset: 2px; }
.erp-guide-module-icon { width: 26px; height: 26px; border-radius: 8px; display: inline-flex; align-items: center; justify-content: center; flex: 0 0 auto; background: var(--accent-soft); color: var(--accent-strong); }
.erp-guide-module-main { min-width: 0; display: flex; flex-direction: column; gap: 1px; }
.erp-guide-module-main b { font-size: 12px; font-weight: 600; white-space: nowrap; }
.erp-guide-module-main span { font-size: 12px; color: var(--ink-3); line-height: 1.3; overflow-wrap: anywhere; }
.erp-guide-module-arrow { flex: 0 0 auto; display: inline-flex; align-items: center; color: var(--ink-4); }
.erp-guide-chain { display: flex; flex-direction: column; gap: 7px; padding: 14px 16px; }
.erp-guide-chain-head { display: flex; align-items: center; justify-content: space-between; gap: 8px 12px; flex-wrap: wrap; }
.erp-guide-chain-title { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; min-width: 0; }
.erp-guide-chain-title b { font-size: 14px; font-weight: 600; }
.erp-guide-chain-icon { width: 24px; height: 24px; border-radius: 8px; display: inline-flex; align-items: center; justify-content: center; background: var(--accent-soft); color: var(--accent-strong); flex: 0 0 auto; }
.erp-guide-chain-desc { font-size: 12px; color: var(--ink-3); line-height: 1.6; overflow-wrap: anywhere; }
.erp-guide-chain-focus { font-size: 12px; color: var(--ink-3); line-height: 1.6; }
.erp-guide-chain-focus b { color: var(--ink); font-weight: 500; }
.erp-guide-steps-wrap { container: guide-steps / inline-size; margin-top: 5px; }
.erp-guide-steps { display: flex; flex-wrap: wrap; align-items: stretch; gap: 6px; min-width: 0; }
.erp-guide-step-arrow { display: inline-flex; align-items: center; justify-content: center; flex: 0 0 auto; color: var(--ink-4); }
.erp-guide-step-btn {
  flex: 1 1 88px; min-width: 88px; min-height: 54px; display: flex; flex-direction: column; align-items: flex-start;
  justify-content: center; gap: 4px; padding: 8px 9px; border-radius: 10px; border: 1px solid var(--line);
  background: var(--surface-muted); color: var(--ink); text-align: left; cursor: pointer;
  transition: border-color 140ms ease, transform 140ms ease;
}
@container guide-steps (max-width: 1000px) {
  .erp-guide-step-arrow { display: none; }
}
.erp-guide-step-btn:hover { border-color: var(--line-strong); transform: translateY(-1px); }
.erp-guide-step-btn:focus-visible { outline: 2px solid color-mix(in srgb, var(--accent) 38%, transparent); outline-offset: 1px; }
.erp-guide-step-title { font-size: 12px; font-weight: 500; color: var(--ink); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 100%; }
.erp-guide-step-metric { font-size: 12px; font-variant-numeric: tabular-nums; }
.erp-guide-relations { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 340px), 1fr)); gap: 10px; }
.erp-guide-relation { display: flex; flex-direction: column; gap: 6px; padding: 11px 12px; border: 1px solid var(--line); border-radius: 10px; background: var(--surface); min-width: 0; }
.erp-guide-relation-head { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
@container (max-width: 980px) {
  .erp-guide-module-arrow { display: none; }
}
@container (max-width: 760px) {
  .erp-guide-module { flex: 1 1 128px; }
  .erp-guide-step-btn { flex: 1 1 88px; min-width: 88px; }
}
/* 经营看板：收入利润下方的经营结构与资金库存摘要 */
.erp-dash-insight-head { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; flex-wrap: wrap; margin-bottom: 8px; }
.erp-dash-structure-bar { display: flex; gap: 2px; height: 8px; border-radius: 999px; overflow: hidden; background: var(--surface-muted); }
.erp-dash-structure-bar > span { height: 100%; min-width: 0; }
.erp-dash-structure-bar > .is-cost { background: var(--amber); }
.erp-dash-structure-bar > .is-expense { background: var(--accent); }
.erp-dash-structure-bar > .is-profit { background: var(--success); }
.erp-dash-structure-legend { display: flex; gap: 14px; flex-wrap: wrap; margin-top: 7px; font-size: 12px; color: var(--ink-3); }
.erp-dash-structure-legend span { display: inline-flex; align-items: center; gap: 5px; }
.erp-dash-structure-legend i { width: 7px; height: 7px; border-radius: 2px; display: inline-block; }
.erp-dash-structure-legend i.is-cost { background: var(--amber); }
.erp-dash-structure-legend i.is-expense { background: var(--accent); }
.erp-dash-structure-legend i.is-profit { background: var(--success); }
.erp-dash-metrics { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; margin-top: 12px; }
.erp-dash-metric { display: flex; flex-direction: column; gap: 2px; min-width: 0; padding: 8px 10px; border: 1px solid var(--line); border-radius: 10px; background: var(--surface-muted); }
.erp-dash-metric > span { font-size: 12px; color: var(--ink-3); }
.erp-dash-metric > b { font-size: 16px; font-weight: 600; color: var(--ink); font-variant-numeric: tabular-nums; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.erp-dash-metric > small { font-size: 12px; color: var(--ink-4); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
@container (max-width: 520px) {
  .erp-dash-metrics { grid-template-columns: minmax(0, 1fr); }
}

/* 智能仓储：库区规划、库位卡与未规划物料 */
.erp-wh-planning { display: grid; grid-template-columns: minmax(0, 1fr) minmax(260px, 320px); gap: 12px; align-items: start; }
.erp-wh-zones { display: flex; flex-direction: column; gap: 12px; min-width: 0; }
.erp-wh-side { display: flex; flex-direction: column; gap: 10px; position: sticky; top: 12px; min-width: 0; }
.erp-wh-zone-title { display: inline-flex; align-items: center; gap: 7px; flex-wrap: wrap; }
.erp-wh-zone-dot { width: 10px; height: 10px; border-radius: 3px; display: inline-block; flex: 0 0 auto; }
.erp-wh-zone-extra { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; justify-content: flex-end; }
.erp-wh-locations { display: grid; grid-template-columns: repeat(auto-fill, minmax(148px, 1fr)); gap: 8px; }
.erp-wh-loc { display: flex; flex-direction: column; gap: 5px; min-height: 104px; padding: 8px 9px; border: 1px solid var(--line); border-radius: 10px; background: var(--surface); cursor: pointer; transition: border-color 140ms ease, background 140ms ease; }
.erp-wh-loc:hover { border-color: var(--line-strong); background: var(--surface-muted); }
.erp-wh-loc:focus-visible { outline: 2px solid color-mix(in srgb, var(--accent) 38%, transparent); outline-offset: 1px; }
.erp-wh-loc.is-empty { border-style: dashed; }
.erp-wh-loc.is-warn { border-color: color-mix(in srgb, var(--amber) 48%, var(--line)); background: color-mix(in srgb, var(--amber) 3%, var(--surface)); }
.erp-wh-loc.is-over { border-color: color-mix(in srgb, var(--danger) 48%, var(--line)); background: color-mix(in srgb, var(--danger) 4%, var(--surface)); }
.erp-wh-loc-head { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
.erp-wh-loc-head b { font-size: 12px; font-family: var(--font-mono); color: var(--ink); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.erp-wh-loc-tools { display: inline-flex; align-items: center; gap: 4px; flex: 0 0 auto; }
.erp-wh-loc-tools button { height: 18px; padding: 0 4px; border: 0; border-radius: 4px; background: transparent; color: var(--ink-4); font-size: 12px; cursor: pointer; }
.erp-wh-loc-tools button:hover { background: var(--hover); color: var(--ink-2); }
.erp-wh-loc-materials { display: flex; flex-direction: column; gap: 2px; min-height: 30px; }
.erp-wh-empty { font-size: 12px; color: var(--ink-4); padding: 4px 0; }
.erp-wh-material { display: flex; align-items: center; gap: 4px; min-width: 0; font-size: 12px; color: var(--ink-2); }
.erp-wh-material-code { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.erp-wh-material-qty { flex: 0 0 auto; font-family: var(--font-mono); font-size: 12px; color: var(--ink); }
.erp-wh-material button { width: 15px; height: 15px; padding: 0; border: 0; border-radius: 3px; background: transparent; color: var(--ink-4); font-size: 12px; line-height: 1; cursor: pointer; }
.erp-wh-material button:hover { background: var(--danger-soft); color: var(--danger); }
.erp-wh-loc-foot { display: flex; align-items: center; justify-content: space-between; gap: 6px; font-size: 12px; color: var(--ink-3); }
.erp-wh-loc-foot span:first-child { font-family: var(--font-mono); }
.erp-wh-zone-empty { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 12px; border: 1px dashed var(--line-strong); border-radius: 10px; color: var(--ink-3); font-size: 12px; }
.erp-wh-zone-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin: 8px 0 4px; font-size: 12px; color: var(--ink-3); }
.erp-wh-unassigned { max-height: 560px; overflow-y: auto; padding: 2px 10px 8px; }
.erp-wh-unassigned-item { display: flex; align-items: center; gap: 8px; padding: 7px 0; border-bottom: 1px solid var(--line); }
.erp-wh-unassigned-item:last-child { border-bottom: 0; }
.erp-wh-unassigned-main { display: flex; flex-direction: column; gap: 1px; min-width: 0; flex: 1 1 auto; }
.erp-wh-unassigned-main .erp-small { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.erp-wh-unassigned-side { display: flex; align-items: center; gap: 6px; flex: 0 0 auto; }
.erp-wh-legend { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; padding: 2px; font-size: 12px; color: var(--ink-3); }
.erp-wh-legend i { display: inline-block; width: 8px; height: 8px; border-radius: 2px; margin-right: 4px; }
.erp-wh-legend i.is-ok { background: var(--success); }
.erp-wh-legend i.is-warn { background: var(--amber); }
.erp-wh-legend i.is-over { background: var(--danger); }
@container (max-width: 1100px) {
  .erp-wh-planning { grid-template-columns: minmax(0, 1fr); }
  .erp-wh-side { position: static; }
  .erp-wh-unassigned { max-height: 300px; }
}
@container (max-width: 700px) {
  .erp-wh-locations { grid-template-columns: repeat(auto-fill, minmax(132px, 1fr)); }
}

/* 8D 报告：列表进度与八步编辑卡 */
.erp-8d-title { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.erp-8d-title > span:first-child { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.erp-8d-title > span:last-child { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.erp-8d-progress { display: flex; align-items: center; gap: 8px; min-width: 0; }
.erp-8d-progress > :first-child { flex: 1 1 auto; min-width: 60px; }
.erp-8d-progress > span { flex: 0 0 auto; font-family: var(--font-mono); }
.erp-8d-progress-big { display: flex; align-items: center; gap: 10px; margin: 10px 0 2px; }
.erp-8d-progress-big > :first-child { flex: 1 1 auto; }
.erp-8d-step { border: 1px solid var(--line); border-radius: 10px; padding: 11px 12px; background: var(--surface); }
.erp-8d-step.is-done { border-color: color-mix(in srgb, var(--success) 32%, var(--line)); background: color-mix(in srgb, var(--success) 3%, var(--surface)); }
.erp-8d-step-head { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 4px; }
.erp-8d-step-head b { font-size: 14px; color: var(--ink); }
.erp-8d-step-phase { display: inline-flex; align-items: center; justify-content: center; min-width: 34px; height: 22px; padding: 0 7px; border-radius: 8px; background: var(--accent-soft); color: var(--accent-strong); font-size: 12px; font-weight: 600; font-family: var(--font-mono); }
.erp-8d-step-meta { display: grid; grid-template-columns: minmax(120px, 180px) minmax(130px, 190px) auto auto; align-items: end; gap: 8px; margin-top: 8px; }
@container (max-width: 980px) {
  .erp-8d-step-meta { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
  .erp-8d-step-meta > .erp-btn { justify-self: start; }
}
/* 工控机风格的扫码报工现场操作台 */
.erp-mono-num { font-family: var(--font-mono); font-variant-numeric: tabular-nums; letter-spacing: 0.01em; }
.erp-mes-scan { display: flex; align-items: center; justify-content: space-between; gap: 10px 16px; flex-wrap: wrap; padding: 10px 12px; border: 1px solid var(--line-strong); border-radius: 10px; background: var(--surface); margin-bottom: 12px; }
.erp-mes-scan-input { display: flex; align-items: center; gap: 8px; flex: 1 1 420px; min-width: 0; }
.erp-mes-scan-icon { width: 34px; height: 34px; border-radius: 10px; display: inline-flex; align-items: center; justify-content: center; flex: 0 0 auto; background: var(--accent-soft); color: var(--accent-strong); }
.erp-mes-scan-field.erp-input { height: 38px; font-family: var(--font-mono); font-size: 14px; letter-spacing: 0.02em; }
.erp-mes-scan-meta { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; color: var(--ink-3); font-size: 12px; }
.erp-mes-lamp { display: inline-flex; align-items: center; gap: 6px; padding: 5px 9px; border: 1px solid var(--line); border-radius: 999px; background: var(--surface-muted); color: var(--ink-2); white-space: nowrap; }
.erp-mes-lamp.is-on { border-color: color-mix(in srgb, var(--success) 28%, var(--line)); background: color-mix(in srgb, var(--success) 8%, var(--surface)); color: var(--success); }
.erp-mes-lamp i { width: 7px; height: 7px; border-radius: 999px; background: currentColor; display: inline-block; box-shadow: 0 0 0 3px color-mix(in srgb, currentColor 16%, transparent); }
.erp-mes-layout { display: grid; grid-template-columns: minmax(280px, 330px) minmax(0, 1fr); gap: 12px; align-items: start; }
.erp-mes-queue { display: flex; flex-direction: column; gap: 7px; padding: 10px 12px 12px; max-height: 560px; overflow-y: auto; }
.erp-mes-order { display: flex; flex-direction: column; gap: 5px; width: 100%; padding: 10px 11px; border: 1px solid var(--line); border-radius: 10px; background: var(--surface); color: var(--ink); text-align: left; cursor: pointer; transition: border-color 140ms ease, background 140ms ease; }
.erp-mes-order:hover { border-color: var(--line-strong); background: var(--surface-muted); }
.erp-mes-order.is-active { border-color: color-mix(in srgb, var(--accent) 45%, var(--line)); background: var(--accent-soft); box-shadow: inset 3px 0 0 var(--accent); }
.erp-mes-order:focus-visible { outline: 2px solid color-mix(in srgb, var(--accent) 38%, transparent); outline-offset: 1px; }
.erp-mes-order-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.erp-mes-order-top b { font-size: 14px; font-weight: 600; }
.erp-mes-order-mat { font-size: 12px; color: var(--ink-2); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.erp-mes-order-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 12px; color: var(--ink-3); }
.erp-mes-order-foot b { color: var(--ink); font-size: 12px; }
.erp-mes-alert { margin-top: 10px; }
.erp-mes-idle { min-height: 420px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; color: var(--ink-3); text-align: center; }
.erp-mes-idle b { font-size: 16px; color: var(--ink); }
.erp-mes-idle-icon { width: 62px; height: 62px; border-radius: 14px; display: inline-flex; align-items: center; justify-content: center; background: var(--surface-muted); border: 1px solid var(--line); color: var(--ink-4); }
.erp-mes-orderbar { display: flex; align-items: flex-end; justify-content: space-between; gap: 12px 18px; flex-wrap: wrap; padding: 11px 13px; border: 1px solid var(--line); border-radius: 10px; background: var(--surface-muted); }
.erp-mes-orderbar-main { min-width: 0; display: flex; flex-direction: column; gap: 3px; }
.erp-mes-orderbar-number { font-size: 20px; font-weight: 600; color: var(--ink); line-height: 1.2; }
.erp-mes-orderbar-mat { font-size: 12px; color: var(--ink-2); }
.erp-mes-orderbar-sub { font-size: 12px; color: var(--ink-3); }
.erp-mes-stats { display: flex; align-items: flex-end; gap: 20px; margin-left: auto; }
.erp-mes-stats div { display: flex; flex-direction: column; align-items: flex-end; gap: 2px; }
.erp-mes-stats span { font-size: 12px; color: var(--ink-3); }
.erp-mes-stats b { font-size: 24px; font-weight: 600; color: var(--ink); line-height: 1.1; }
.erp-mes-stats .is-amber b { color: var(--amber); }
.erp-mes-optiles { display: flex; gap: 7px; overflow-x: auto; padding: 10px 0 4px; }
.erp-mes-optile { flex: 0 0 auto; min-width: 132px; display: flex; flex-direction: column; gap: 2px; padding: 8px 10px; border: 1px solid var(--line); border-radius: 10px; background: var(--surface); }
.erp-mes-optile.is-current { border-color: color-mix(in srgb, var(--amber) 45%, var(--line)); background: var(--amber-soft); box-shadow: 0 0 0 2px color-mix(in srgb, var(--amber) 18%, transparent); }
.erp-mes-optile.is-done { border-color: color-mix(in srgb, var(--success) 35%, var(--line)); }
.erp-mes-optile-seq { font-size: 12px; color: var(--ink-4); font-family: var(--font-mono); }
.erp-mes-optile-name { font-size: 12px; font-weight: 500; color: var(--ink); }
.erp-mes-optile-meta { font-size: 12px; color: var(--ink-3); white-space: nowrap; }
.erp-mes-entry { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; margin-top: 8px; }
.erp-mes-qtybox { display: flex; flex-direction: column; gap: 7px; padding: 11px 12px; border: 1px solid var(--line-strong); border-radius: 10px; background: var(--surface); }
.erp-mes-qtybox.is-good { border-top: 3px solid var(--success); }
.erp-mes-qtybox.is-defect { border-top: 3px solid var(--danger); }
.erp-mes-qty-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 14px; font-weight: 500; color: var(--ink); }
.erp-mes-qty-control { display: flex; align-items: stretch; gap: 7px; }
.erp-mes-step { width: 44px; flex: 0 0 auto; border: 1px solid var(--line-strong); border-radius: 10px; background: var(--surface-muted); color: var(--ink-2); font-size: 20px; line-height: 1; cursor: pointer; }
.erp-mes-step:hover:not(:disabled) { background: var(--hover); color: var(--ink); }
.erp-mes-step:disabled { opacity: 0.5; cursor: not-allowed; }
.erp-mes-qty-input.erp-input { height: 52px; text-align: center; font-family: var(--font-mono); font-size: 30px; font-weight: 600; letter-spacing: 0.03em; }
.erp-mes-qty-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; font-size: 12px; color: var(--ink-4); }
.erp-mes-quick { display: inline-flex; align-items: center; gap: 4px; }
.erp-mes-quick button { height: 22px; padding: 0 7px; border: 1px solid var(--line); border-radius: 8px; background: transparent; color: var(--ink-3); font-size: 12px; cursor: pointer; }
.erp-mes-quick button:hover { background: var(--hover); color: var(--ink-2); border-color: var(--line-strong); }
.erp-mes-shortcut { font-size: 12px; color: var(--ink-4); white-space: nowrap; }
.erp-mes-quick-input { display: flex; align-items: center; gap: 6px; }
.erp-mes-quick-input .erp-input { flex: 1 1 auto; min-width: 0; }
.erp-quick-chip { flex: 0 0 auto; height: 28px; padding: 0 8px; border: 1px solid var(--line-strong); border-radius: 8px; background: var(--surface-muted); color: var(--ink-2); font-size: 12px; cursor: pointer; white-space: nowrap; }
.erp-quick-chip:hover { background: var(--hover); }
.erp-mes-defect { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; margin-top: 12px; padding: 11px 12px; border: 1px solid color-mix(in srgb, var(--danger) 24%, var(--line)); border-radius: 10px; background: color-mix(in srgb, var(--danger) 4%, var(--surface)); }
.erp-mes-extra { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; margin-top: 12px; }
.erp-mes-submitbar { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin-top: 14px; padding-top: 12px; border-top: 1px solid var(--line); }
.erp-mes-wage { display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; font-size: 12px; color: var(--ink-3); }
.erp-mes-wage b { font-size: 24px; font-weight: 600; color: var(--accent-strong); }
.erp-mes-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
@container (max-width: 1180px) {
  .erp-mes-layout { grid-template-columns: minmax(0, 1fr); }
  .erp-mes-queue { max-height: 300px; }
  .erp-mes-extra { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@container (max-width: 900px) {
  .erp-mes-entry, .erp-mes-defect, .erp-mes-extra { grid-template-columns: minmax(0, 1fr); }
  .erp-mes-scan-input { flex: 1 1 100%; }
  .erp-mes-stats { margin-left: 0; }
}
@container (max-width: 640px) {
  .erp-mes-stats { gap: 12px; }
  .erp-mes-stats b { font-size: 20px; }
  .erp-mes-orderbar-number { font-size: 16px; }
}
.erp-divider-list { display: flex; flex-direction: column; }
.erp-list-row { display: flex; align-items: center; gap: 10px; padding: 9px 2px; border-bottom: 1px solid var(--line); font-size: 12px; }
.erp-list-row:last-child { border-bottom: 0; }
.erp-list-row .erp-list-main { flex: 1 1 auto; min-width: 0; }
.erp-list-row b { display: block; font-weight: 500; font-size: 12px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.erp-list-row span { display: block; color: var(--ink-3); font-size: 12px; }
.erp-dot-badge { width: 7px; height: 7px; border-radius: 999px; background: var(--amber); flex: 0 0 auto; }

.erp-tree { font-size: 14px; }
.erp-tree-row { display: flex; align-items: center; gap: 6px; min-height: 29px; padding: 0 6px; border-radius: 8px; cursor: pointer; }
.erp-tree-row:hover { background: var(--hover); }
.erp-tree-row.is-active { background: var(--accent-soft); color: var(--accent-strong); }
.erp-tree-row .erp-tree-label { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.erp-tree-row .erp-tree-num { font-variant-numeric: tabular-nums; color: var(--ink-3); }
.erp-tree-toggle { width: 16px; display: inline-flex; justify-content: center; color: var(--ink-3); }

.erp-chart { width: 100%; display: block; overflow: visible; }
.erp-chart text { font-family: var(--font-sans); }
.erp-legend { display: flex; flex-wrap: wrap; gap: 10px; font-size: 12px; color: var(--ink-3); }
.erp-legend span { display: inline-flex; align-items: center; gap: 5px; }
.erp-legend i { width: 8px; height: 8px; border-radius: 2px; display: inline-block; }
.erp-progress { height: 6px; border-radius: 999px; background: var(--surface-muted); overflow: hidden; }
.erp-progress > i { display: block; height: 100%; border-radius: inherit; background: var(--accent); }

.erp-report-paper { background: var(--surface); border: 1px solid var(--line); border-radius: 10px; padding: 26px 30px 32px; }
.erp-report-title { text-align: center; font-size: 18px; font-weight: 600; letter-spacing: 0.02em; }
.erp-report-meta { display: flex; justify-content: space-between; gap: 16px; margin: 9px 0 14px; font-size: 12px; color: var(--ink-3); }
.erp-report-table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 12px; border: 1px solid var(--line-strong); border-radius: 10px; overflow: hidden; background: var(--surface); box-shadow: var(--shadow-sm); }
.erp-report-table th { height: 33px; padding: 0 8px; border: 0; border-bottom: 1px solid var(--line-strong); background: var(--surface-muted); font-weight: 500; white-space: nowrap; }
.erp-trial-balance-table { min-width: 1030px; }
.erp-trial-balance-table td:nth-child(2) { white-space: normal; }
.erp-report-table td { height: 32px; padding: 0 8px; border: 0; border-bottom: 1px solid color-mix(in srgb, var(--line) 70%, transparent); }
.erp-report-table tbody tr:last-child td { border-bottom: 0; }
.erp-report-table td.is-num { text-align: right; font-variant-numeric: tabular-nums; }
.erp-report-table tr.is-total td, .erp-report-table tr.is-total th { font-weight: 600; background: var(--surface-muted); }
.erp-report-table tr.is-section td { font-weight: 600; background: color-mix(in srgb, var(--surface-muted) 70%, transparent); }
.erp-report-table .erp-indent-1 { padding-left: 20px; }
.erp-report-table .erp-indent-2 { padding-left: 32px; }
.erp-report-sign { display: flex; justify-content: space-between; margin-top: 22px; font-size: 12px; color: var(--ink-3); }
.erp-inspection-report-section { margin: 14px 0 6px; font-size: 12px; font-weight: 600; color: var(--ink); }
.erp-inspection-report-paper { padding: 20px 24px 24px; }
.erp-inspection-report-paper .erp-report-title { font-size: 20px; letter-spacing: 0.08em; margin-bottom: 2px; }
.erp-inspection-report-paper .erp-report-table { box-shadow: none; }
.erp-inspection-conclusion { border: 1px solid var(--line-strong); border-left-width: 4px; border-radius: 10px; padding: 10px 12px; background: var(--surface-muted); }
.erp-inspection-conclusion.is-success { border-left-color: var(--success); }
.erp-inspection-conclusion.is-danger { border-left-color: var(--danger); }
.erp-inspection-conclusion.is-amber { border-left-color: var(--amber); }
.erp-inspection-conclusion.is-neutral { border-left-color: var(--ink-4); }
.erp-inspection-conclusion-head { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; flex-wrap: wrap; font-size: 12px; }
.erp-inspection-conclusion-head b { font-size: 14px; color: var(--ink); }
.erp-inspection-conclusion-head span { font-size: 12px; color: var(--ink-3); }
.erp-inspection-conclusion p { margin: 6px 0 0; font-size: 12px; line-height: 1.7; color: var(--ink-2); }

.erp-tag-list { display: flex; flex-wrap: wrap; gap: 5px; }
.erp-warning-box { border-radius: 10px; padding: 9px 11px; font-size: 12px; display: flex; gap: 8px; align-items: flex-start; }
.erp-warning-box.is-warn { background: var(--amber-soft); color: color-mix(in srgb, var(--amber) 80%, var(--ink)); }
.erp-warning-box.is-info { background: var(--accent-soft); color: var(--accent-strong); }
.erp-warning-box.is-danger { background: color-mix(in srgb, var(--danger) 8%, var(--surface)); color: var(--danger); }

.erp-voucher-lines { width: 100%; table-layout: auto; border-collapse: separate; border-spacing: 0; font-size: 12px; border: 1px solid var(--line-strong); border-radius: 10px; overflow: hidden; background: var(--surface); box-shadow: var(--shadow-sm); }
.erp-voucher-lines th { height: 33px; background: var(--surface-muted); border: 0; border-bottom: 1px solid var(--line); padding: 0 8px; color: var(--ink-3); font-weight: 500; font-size: 12px; white-space: nowrap; }
.erp-voucher-lines td { border: 0; border-bottom: 1px solid color-mix(in srgb, var(--line) 70%, transparent); padding: 3px 6px; vertical-align: middle; }
.erp-voucher-lines tbody tr:last-child td { border-bottom: 0; }
.erp-table-wrap > .erp-voucher-lines,
.erp-table-wrap .erp-voucher-lines { border: 0; border-radius: 0; box-shadow: none; }
.erp-voucher-lines .erp-input, .erp-voucher-lines .erp-select { height: 27px; border-color: transparent; background: transparent; }
.erp-voucher-lines .erp-input:hover, .erp-voucher-lines .erp-select:hover { border-color: var(--line); }
.erp-voucher-lines .erp-input:focus, .erp-voucher-lines .erp-select:focus { border-color: var(--accent); background: var(--surface); }
.erp-voucher-lines .erp-input.is-num { text-align: right; }
.erp-voucher-paper { max-width: 1120px; margin: 0 auto; background: #fff; border: 1px solid var(--line-strong); box-shadow: var(--shadow-md); padding: 26px 32px 20px; color: #0f172a; }
.erp-voucher-paper-head { position: relative; padding-bottom: 10px; border-bottom: 2px solid var(--ink-2); }
.erp-voucher-company { font-size: 12px; color: var(--ink-3); letter-spacing: 0.02em; }
.erp-voucher-title { margin-top: 2px; text-align: center; font-size: 24px; font-weight: 600; letter-spacing: 10px; color: var(--ink); }
.erp-voucher-paper-status { position: absolute; right: 0; top: 0; display: flex; align-items: center; gap: 6px; }
.erp-voucher-meta-row { display: flex; align-items: center; flex-wrap: wrap; gap: 8px 20px; margin-top: 14px; font-size: 12px; color: var(--ink-2); }
.erp-voucher-meta-row label { display: inline-flex; align-items: center; gap: 6px; white-space: nowrap; }
.erp-voucher-meta-row label > span:first-child { color: var(--ink-3); }
.erp-voucher-meta-number { margin-left: auto; color: var(--ink-3); font-variant-numeric: tabular-nums; }
.erp-voucher-paper .erp-input, .erp-voucher-paper .erp-select { height: 28px; border-color: transparent; background: transparent; padding: 0 5px; color: var(--ink); }
.erp-voucher-paper .erp-input:hover, .erp-voucher-paper .erp-select:hover { border-color: var(--line); background: var(--surface); }
.erp-voucher-paper .erp-input:focus, .erp-voucher-paper .erp-select:focus { border-color: var(--accent); background: var(--surface); }
.erp-voucher-summary-line { display: flex; align-items: center; gap: 10px; padding: 7px 0; border-bottom: 1px solid var(--line); }
.erp-voucher-summary-line > span { flex: 0 0 64px; font-size: 12px; color: var(--ink-3); }
.erp-voucher-summary-line .erp-input { flex: 1 1 auto; }
.erp-voucher-paper .erp-voucher-paper-table { margin-top: 10px; border: 1px solid var(--line-strong); border-radius: 2px; box-shadow: none; }
.erp-voucher-paper .erp-voucher-lines th { height: 35px; border-right: 1px solid var(--line); border-bottom: 1px solid var(--line-strong); background: var(--surface-muted); font-size: 12px; }
.erp-voucher-paper .erp-voucher-lines td { height: 36px; border-right: 1px solid var(--line); border-bottom: 1px solid var(--line); padding: 2px 4px; }
.erp-voucher-paper .erp-voucher-lines th:last-child, .erp-voucher-paper .erp-voucher-lines td:last-child { border-right: 0; }
.erp-voucher-paper .erp-voucher-lines tbody tr:last-child td { border-bottom: 1px solid var(--line); }
.erp-voucher-paper .erp-voucher-lines tfoot td { height: 36px; border-right: 1px solid var(--line); border-top: 1px solid var(--line-strong); border-bottom: 0; padding: 0 8px; background: var(--surface-muted); font-size: 12px; }
.erp-voucher-paper .erp-voucher-lines tfoot td:last-child { border-right: 0; }
.erp-voucher-paper .erp-voucher-cell-input, .erp-voucher-paper .erp-voucher-cell-select { width: 100%; border-color: transparent; background: transparent; }
.erp-voucher-paper .erp-voucher-cell-input:hover, .erp-voucher-paper .erp-voucher-cell-select:hover { border-color: var(--line); background: var(--surface-muted); }
.erp-voucher-paper .erp-voucher-cell-input:focus, .erp-voucher-paper .erp-voucher-cell-select:focus { border-color: var(--accent); background: #fff; }
.erp-voucher-row-no { text-align: center; color: var(--ink-3); font-size: 12px; }
.erp-voucher-aux-cell { text-align: center; }
.erp-voucher-aux { display: inline-flex; align-items: center; justify-content: center; gap: 3px; min-width: 34px; height: 24px; padding: 0 5px; border: 1px solid var(--line); border-radius: 8px; background: transparent; color: var(--ink-3); cursor: pointer; font-size: 12px; }
.erp-voucher-aux:hover { color: var(--ink); background: var(--hover); }
.erp-voucher-aux.is-on { color: var(--accent-strong); background: var(--accent-soft); border-color: color-mix(in srgb, var(--accent) 30%, var(--line)); }
.erp-voucher-addline-row td { padding: 3px 6px !important; border-right: 0 !important; }
.erp-voucher-addline { display: inline-flex; align-items: center; gap: 4px; height: 25px; padding: 0 7px; border: 1px dashed var(--line-strong); border-radius: 8px; background: transparent; color: var(--ink-3); font-size: 12px; cursor: pointer; }
.erp-voucher-addline:hover { color: var(--accent-strong); border-color: var(--accent); background: var(--accent-soft); }
.erp-voucher-total-row td { font-weight: 600; color: var(--ink); }
.erp-voucher-total-row td.is-num { font-variant-numeric: tabular-nums; }
.erp-voucher-balance { font-size: 12px; color: var(--danger); }
.erp-voucher-balance.is-balanced { color: var(--success); }
.erp-voucher-amount-words { margin-top: 8px; padding: 4px 2px 0; font-size: 12px; color: var(--ink-2); }
.erp-voucher-print-text { flex: 1 1 auto; min-height: 28px; padding: 4px 6px; font-size: 14px; color: var(--ink); border-bottom: 1px solid transparent; }
.erp-voucher-account-code { margin-right: 4px; color: var(--ink-3); font-size: 12px; font-variant-numeric: tabular-nums; }
.erp-voucher-print-area { max-width: 1120px; margin: 0 auto; }
.erp-voucher-paper.is-readonly { max-width: 100%; }
.erp-voucher-paper.is-readonly .erp-voucher-paper-table tbody tr:hover { background: transparent; }
@media print {
  .erp-voucher-print-area { display: block !important; }
  .erp-voucher-paper { max-width: none !important; border: 0 !important; box-shadow: none !important; padding: 0 !important; }
  .erp-voucher-paper .erp-voucher-paper-table { page-break-inside: auto; }
  .erp-voucher-paper .erp-voucher-paper-table tr { page-break-inside: avoid; }
}
.erp-voucher-hidden-title { position: absolute !important; width: 1px !important; height: 1px !important; margin: -1px !important; padding: 0 !important; overflow: hidden !important; clip: rect(0 0 0 0) !important; white-space: nowrap !important; border: 0 !important; }
.erp-voucher-entry-page { padding-bottom: 16px; }
.erp-voucher-entry-sheet { max-width: 1500px; margin: 0 auto; min-height: calc(100vh - 170px); background: #fff; border: 1px solid var(--line-strong); box-shadow: var(--shadow-sm); padding: 20px 24px 18px; }
.erp-voucher-entry-table-wrap { margin-top: 12px; overflow-x: auto; }
.erp-voucher-entry-title { text-align: center; font-size: 24px; font-weight: 600; letter-spacing: 2px; color: var(--ink); margin: 2px 0 10px; }
.erp-voucher-entry-toolbar { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.erp-voucher-entry-tools, .erp-voucher-entry-nav { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.erp-voucher-entry-tools > .erp-btn, .erp-voucher-entry-tools .erp-voucher-entry-menu-wrap { flex: 0 0 auto; }
.erp-voucher-entry-menu-wrap { position: relative; flex: 0 0 auto; }
.erp-voucher-entry-menu-wrap > .erp-btn { white-space: nowrap; }
.erp-voucher-template-btn { min-width: 86px; }
.erp-voucher-template-btn > span:not(.erp-spinner) { display: inline-flex; align-items: center; gap: 4px; }
.erp-voucher-template-btn .erp-icon { display: block; }
.erp-voucher-entry-menu { position: absolute; top: calc(100% + 4px); left: 0; z-index: 40; width: 224px; padding: 5px; background: var(--surface); border: 1px solid var(--line-strong); border-radius: 10px; box-shadow: var(--shadow-lg); }
.erp-voucher-entry-menu-title { padding: 5px 8px; color: var(--ink-4); font-size: 12px; }
.erp-voucher-entry-menu-item { display: block; width: 100%; padding: 7px 8px; border: 0; border-radius: 8px; background: transparent; color: var(--ink-2); text-align: left; font-size: 12px; cursor: pointer; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.erp-voucher-entry-menu-item:hover:not(:disabled) { background: var(--hover); color: var(--ink); }
.erp-voucher-entry-menu-item:disabled { color: var(--ink-4); cursor: not-allowed; }
.erp-voucher-entry-menu-item.is-danger { color: var(--danger); }
.erp-voucher-entry-menu-empty { padding: 8px; color: var(--ink-4); font-size: 12px; }
.erp-voucher-page-arrow { display: inline-flex; align-items: center; justify-content: center; width: 30px; height: 28px; border: 1px solid var(--line-strong); border-radius: 8px; background: var(--surface); color: var(--ink-2); cursor: pointer; }
.erp-voucher-page-arrow:hover:not(:disabled) { background: var(--hover); color: var(--ink); }
.erp-voucher-page-arrow:disabled { color: var(--ink-4); cursor: not-allowed; }
.erp-voucher-entry-meta { display: flex; align-items: center; flex-wrap: wrap; gap: 8px 12px; margin-top: 14px; padding-bottom: 10px; border-bottom: 1px solid var(--line); font-size: 14px; color: var(--ink-2); }
.erp-voucher-entry-meta .erp-voucher-word-select { width: 58px; height: 30px; }
.erp-voucher-entry-meta .erp-voucher-number { font-weight: 600; color: var(--ink); font-variant-numeric: tabular-nums; }
.erp-voucher-meta-sep { color: var(--ink-3); }
.erp-voucher-date { display: inline-flex; align-items: center; gap: 6px; white-space: nowrap; }
.erp-voucher-date .erp-input { width: 132px; height: 30px; }
.erp-voucher-entry-hint { color: var(--amber); font-size: 12px; }
.erp-voucher-attach { display: inline-flex; align-items: center; gap: 5px; margin-left: auto; white-space: nowrap; color: var(--ink-2); }
.erp-voucher-attach .erp-input { width: 54px; height: 30px; text-align: center; }
.erp-voucher-entry-table { width: 100%; min-width: 860px; margin-top: 0; border-collapse: collapse; table-layout: fixed; font-size: 14px; color: var(--ink); }
.erp-voucher-entry-table th, .erp-voucher-entry-table td { border: 1px solid var(--line-strong); padding: 0; height: 34px; }
.erp-voucher-entry-table thead th { background: var(--surface-muted); color: var(--ink-2); font-size: 12px; font-weight: 500; text-align: center; }
.erp-voucher-entry-table thead th.erp-voucher-th-summary { text-align: left; padding-left: 8px; }
.erp-voucher-entry-table thead th.erp-voucher-th-index { width: 44px; }
.erp-voucher-digit-head { font-size: 12px !important; font-weight: 400 !important; color: var(--ink-3) !important; padding: 0 !important; height: 26px !important; }
.erp-voucher-entry-table tbody td { height: 44px; vertical-align: middle; }
.erp-voucher-row-index { position: relative; text-align: center; color: var(--ink-3); font-size: 12px; }
.erp-voucher-row-remove { position: absolute; right: 2px; top: 2px; display: inline-flex; align-items: center; justify-content: center; width: 15px; height: 15px; padding: 0; border: 0; border-radius: 3px; background: transparent; color: var(--ink-4); cursor: pointer; opacity: 0; }
.erp-voucher-entry-table tbody tr:hover .erp-voucher-row-remove { opacity: 1; }
.erp-voucher-row-remove:hover { background: var(--danger-soft, #fdecea); color: var(--danger); }
.erp-voucher-summary-cell .erp-input, .erp-voucher-account-cell .erp-select { width: 100%; height: 42px; border: 0; border-radius: 0; background: transparent; padding: 0 7px; font-size: 14px; }
.erp-voucher-summary-cell .erp-input:focus, .erp-voucher-account-cell .erp-select:focus { background: #fff; box-shadow: inset 0 0 0 1px var(--accent); }
.erp-voucher-account-cell { position: relative; }
.erp-voucher-account-cell .erp-select { padding-right: 52px; }
.erp-voucher-aux-link { position: absolute; right: 4px; top: 50%; transform: translateY(-50%); height: 21px; padding: 0 5px; border: 1px solid transparent; border-radius: 4px; background: transparent; color: var(--ink-4); font-size: 12px; cursor: pointer; }
.erp-voucher-aux-link:hover { color: var(--ink); background: var(--hover); border-color: var(--line); }
.erp-voucher-aux-link.is-on { color: var(--accent-strong); background: var(--accent-soft); }
.erp-voucher-amount-group { position: relative; padding: 0 !important; }
.erp-voucher-digit-grid { position: absolute; inset: 0; display: grid; grid-template-columns: repeat(11, 1fr); }
.erp-voucher-digit { display: flex; align-items: center; justify-content: center; border-right: 1px solid color-mix(in srgb, var(--line) 75%, transparent); font-size: 12px; font-variant-numeric: tabular-nums; color: var(--ink); }
.erp-voucher-digit:last-child { border-right: 0; }
.erp-voucher-digit.is-wan { color: var(--accent-strong); }
.erp-voucher-digit.is-yuan { color: var(--danger); }
.erp-voucher-amount-native { position: absolute; inset: 0; z-index: 1; width: 100%; height: 100%; padding: 0; border: 0; outline: 0; background: transparent; color: transparent; caret-color: transparent; cursor: text; font-size: 16px; }
.erp-voucher-amount-native::selection { background: transparent; }
.erp-voucher-amount-group:focus-within { background: var(--accent-soft); box-shadow: inset 0 0 0 1px var(--accent); }
.erp-voucher-amount-group.is-locked { background: var(--surface-muted); }
.erp-voucher-entry-total td { height: 38px !important; padding: 0 8px !important; background: var(--surface-muted); border-top: 1px solid var(--line-strong); font-size: 14px; font-weight: 600; }
.erp-voucher-entry-total td.is-balanced { color: var(--success); font-weight: 500; }
.erp-voucher-entry-total td.is-unbalanced { color: var(--danger); font-weight: 500; }
.erp-voucher-entry-under { display: flex; align-items: center; gap: 12px; padding: 7px 0 0; }
.erp-voucher-addline { display: inline-flex; align-items: center; gap: 4px; height: 26px; padding: 0 8px; border: 1px dashed var(--line-strong); border-radius: 8px; background: transparent; color: var(--ink-3); font-size: 12px; cursor: pointer; }
.erp-voucher-addline:hover:not(:disabled) { color: var(--accent-strong); border-color: var(--accent); background: var(--accent-soft); }
.erp-voucher-entry-foot { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px; margin-top: 22px; padding-top: 14px; border-top: 1px dashed var(--line-strong); }
.erp-voucher-maker { display: inline-flex; align-items: center; gap: 6px; color: var(--ink-2); font-size: 14px; }
.erp-voucher-maker span { color: var(--ink); font-weight: 500; }
.erp-voucher-entry-foot-actions { display: flex; align-items: center; gap: 8px; }
@media (max-width: 900px) {
  .erp-voucher-entry-sheet { padding: 12px; }
  .erp-voucher-entry-table { min-width: 860px; }
  .erp-voucher-entry-hint { display: none; }
  .erp-voucher-entry-title { font-size: 20px; }
}
.erp-voucher-sign { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 10px; margin-top: 20px; padding-top: 12px; border-top: 1px dashed var(--line-strong); font-size: 12px; color: var(--ink-2); }
@media (max-width: 900px) {
  .erp-voucher-paper { padding: 16px 14px; }
  .erp-voucher-title { font-size: 20px; letter-spacing: 6px; }
  .erp-voucher-meta-number { margin-left: 0; width: 100%; }
  .erp-voucher-paper .erp-voucher-lines { min-width: 720px; }
  .erp-voucher-paper { overflow-x: auto; }
}
.erp-voucher-total { display: flex; align-items: center; justify-content: flex-end; flex-wrap: wrap; gap: 8px 22px; padding: 0; border: 0; background: transparent; font-size: 12px; border-radius: 0; width: 100%; }
.erp-voucher-total > .erp-btn { margin-left: auto; }
.erp-voucher-total b { font-variant-numeric: tabular-nums; font-size: 14px; }
.erp-voucher-total .erp-balance-warn { color: var(--danger); }

.erp-detail-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 14px; }
.erp-doc-title { font-size: 16px; font-weight: 600; }
.erp-doc-no { font-size: 12px; color: var(--ink-3); font-variant-numeric: tabular-nums; }
.erp-mini-bars { display: flex; flex-direction: column; gap: 7px; }
.erp-mini-bar-row { display: grid; grid-template-columns: 92px minmax(0, 1fr) 76px; align-items: center; gap: 8px; font-size: 12px; }
.erp-mini-bar-row span:first-child { color: var(--ink-2); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.erp-mini-bar-row span:last-child { text-align: right; font-variant-numeric: tabular-nums; color: var(--ink-2); }
.erp-mini-bar { height: 7px; border-radius: 999px; background: var(--surface-muted); overflow: hidden; }
.erp-mini-bar > i { display: block; height: 100%; border-radius: inherit; background: var(--accent); }
.erp-mini-bar > i.is-warn { background: var(--amber); }
.erp-mini-bar > i.is-danger { background: var(--danger); }
.erp-mini-bar > i.is-success { background: var(--success); }

.erp-split-2 { display: grid; grid-template-columns: minmax(0, 1.72fr) minmax(0, 1fr); gap: 14px; align-items: start; }
.erp-split-3 { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr); gap: 14px; align-items: start; }

.erp-nav.is-collapsed { width: 54px; flex-basis: 54px; }
.erp-nav.is-collapsed .erp-nav-label, .erp-nav.is-collapsed .erp-nav-group-head span, .erp-nav.is-collapsed .erp-chev { display: none; }
.erp-nav.is-collapsed .erp-nav-item { justify-content: center; padding: 0; margin-left: 0; }
.erp-nav.is-collapsed .erp-nav-group-head { justify-content: center; padding: 0; }
.erp-nav.is-collapsed .erp-nav-section { display: none; }
.erp-nav.is-collapsed .erp-nav-badge { display: none; }
.erp-nav.is-collapsed .erp-nav-items { display: flex; }
.erp-nav.is-collapsed .erp-nav-group-head .erp-chev { display: none; }
.erp-nav.is-collapsed .erp-storage-chip { justify-content: center; padding: 5px 0; gap: 5px; }
.erp-nav.is-collapsed .erp-storage-chip .erp-storage-detail,
.erp-nav.is-collapsed .erp-backup-chip .erp-backup-detail { display: none; }
.erp-nav.is-collapsed .erp-backup-chip { justify-content: center; padding: 5px 0; gap: 5px; }
.erp-nav.is-collapsed .erp-mini-label { display: inline; font-size: 12px; color: var(--ink-3); line-height: 1; }
.erp-nav.is-collapsed .erp-nav-collapse span { display: none; }

/** 统一规格：页头、工具条、表格与表单在同一套尺寸节奏上 */
.erp-main-inner > div { min-width: 0; }
.erp-card { min-width: 0; }
.erp-card.is-flush { padding: 0 12px 12px; }
.erp-card.is-flush > .erp-card-head { padding-left: 4px !important; padding-right: 4px !important; }
.erp-card.is-flush > .erp-table-wrap { margin: 0; }
.erp-card.is-flush > .erp-toolbar { margin-left: 0; margin-right: 0; }
.erp-card.is-flush > .erp-kpi-grid { padding: 0; }

/* 标签与状态徽标统一垂直居中，长标签不挤压行高 */
.erp-badge, .erp-tag { display: inline-flex; align-items: center; justify-content: center; line-height: 1; vertical-align: middle; }
.erp-list-row .erp-badge, .erp-list-row .erp-tag { display: inline-flex; align-items: center; justify-content: center; align-self: center; vertical-align: middle; font-size: 12px; }
.erp-list-row .erp-badge *, .erp-list-row .erp-tag * { display: inline-flex; align-items: center; }
.erp-table td .erp-badge { align-self: center; vertical-align: middle; }
.erp-tag-list { display: flex; align-items: center; flex-wrap: wrap; gap: 4px; }

.erp-nav-foot { background: var(--sidebar); position: relative; z-index: 5; }
.erp-storage-chip b, .erp-backup-chip b { color: var(--ink-2); }
.erp-backup-chip b { font-size: 12px; }
.erp-nav.is-collapsed .erp-nav-foot:hover {
  position: absolute; left: 0; bottom: 0; width: 224px;
  background: var(--surface); border: 1px solid var(--line);
  border-radius: 10px; box-shadow: var(--shadow-lg); padding: 8px;
}
.erp-nav.is-collapsed .erp-nav-foot:hover .erp-storage-chip b,
.erp-nav.is-collapsed .erp-nav-foot:hover .erp-storage-chip span,
.erp-nav.is-collapsed .erp-nav-foot:hover .erp-backup-chip b,
.erp-nav.is-collapsed .erp-nav-foot:hover .erp-backup-chip span { display: block; }
.erp-nav.is-collapsed .erp-nav-foot:hover .erp-storage-chip,
.erp-nav.is-collapsed .erp-nav-foot:hover .erp-backup-chip { justify-content: flex-start; }
.erp-nav.is-collapsed .erp-nav-foot:hover .erp-mini-label { display: none; }
.erp-nav.is-collapsed .erp-nav-foot:hover .erp-nav-collapse span { display: inline; }
.erp-assistant-btn {
  height: 28px; padding: 0 9px; flex: 0 0 auto; border-radius: 8px;
  border: 1px solid var(--line); background: var(--surface-muted); color: var(--ink-2);
  cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 5px;
  font-size: 12px; font-weight: 500; line-height: 1; white-space: nowrap;
  transition: background 140ms ease, border-color 140ms ease, color 140ms ease;
}
.erp-assistant-btn:hover { background: var(--surface); border-color: var(--line-strong); color: var(--ink); }
.erp-assistant-btn:focus-visible { outline: 2px solid color-mix(in srgb, var(--accent) 38%, transparent); outline-offset: 2px; }
.erp-assistant-btn svg { flex: 0 0 auto; }
.erp-ai-layer { position: absolute; inset: var(--erp-top-h) 0 0 0; z-index: 80; display: flex; }
.erp-ai-mask { position: absolute; inset: 0; background: color-mix(in srgb, var(--ink) 16%, transparent); }
.erp-ai-panel { position: relative; z-index: 1; display: flex; width: min(760px, 94%); height: 100%; background: var(--surface); border-right: 1px solid var(--line-strong); box-shadow: var(--shadow-lg); min-width: 0; }
.erp-ai-tasks { width: 224px; flex: 0 0 224px; min-width: 0; display: flex; flex-direction: column; background: var(--surface-muted); border-right: 1px solid var(--line); }
.erp-ai-tasks-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; padding: 14px 12px 10px; }
.erp-ai-tasks-head b { display: block; font-size: 14px; color: var(--ink); }
.erp-ai-tasks-head span { display: block; margin-top: 2px; font-size: 12px; color: var(--ink-4); }
.erp-ai-new { margin: 0 10px 8px; }
.erp-ai-task-list { flex: 1 1 auto; min-height: 0; overflow-y: auto; padding: 0 7px 8px; }
.erp-ai-task { display: flex; align-items: flex-start; gap: 7px; width: 100%; padding: 8px; border: 1px solid transparent; border-radius: 8px; background: transparent; color: var(--ink-2); text-align: left; cursor: pointer; }
.erp-ai-task:hover { background: var(--hover); }
.erp-ai-task.is-active { background: var(--accent-soft); border-color: color-mix(in srgb, var(--accent) 18%, var(--line)); color: var(--accent-strong); }
.erp-ai-task-icon { margin-top: 2px; color: var(--ink-4); flex-shrink: 0; }
.erp-ai-task.is-active .erp-ai-task-icon { color: var(--accent-strong); }
.erp-ai-task-main { flex: 1; min-width: 0; }
.erp-ai-task-main b { display: block; font-size: 12px; font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.erp-ai-task-main span { display: block; margin-top: 3px; font-size: 12px; color: var(--ink-4); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.erp-ai-task-dot { width: 5px; height: 5px; margin-top: 5px; border-radius: 999px; background: var(--accent); flex-shrink: 0; }
.erp-ai-task-loading, .erp-ai-task-empty { padding: 12px 8px; font-size: 12px; color: var(--ink-4); display: flex; align-items: center; gap: 6px; }
.erp-ai-tasks-foot { flex: 0 0 auto; display: flex; flex-direction: column; gap: 4px; padding: 9px 11px; border-top: 1px solid var(--line); color: var(--ink-4); font-size: 12px; }
.erp-ai-tasks-foot span { display: inline-flex; align-items: center; gap: 4px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.erp-ai-chat { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; background: var(--surface); }
.erp-ai-chat-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 11px 14px; border-bottom: 1px solid var(--line); flex: 0 0 auto; }
.erp-ai-chat-title { display: flex; align-items: center; gap: 8px; min-width: 0; }
.erp-ai-mark { display: inline-flex; align-items: center; justify-content: center; width: 27px; height: 27px; border-radius: 10px; background: var(--accent-soft); color: var(--accent-strong); flex-shrink: 0; }
.erp-ai-mark.is-large { width: 42px; height: 42px; border-radius: 14px; }
.erp-ai-chat-title b { display: block; font-size: 14px; color: var(--ink); }
.erp-ai-chat-title span { display: block; margin-top: 2px; font-size: 12px; color: var(--ink-4); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 340px; }
.erp-ai-chat-actions { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }
.erp-ai-full-link { display: inline-flex; align-items: center; gap: 3px; border: 0; background: transparent; color: var(--ink-3); font-size: 12px; cursor: pointer; }
.erp-ai-full-link:hover { color: var(--accent-strong); }
.erp-ai-body { flex: 1 1 auto; min-height: 0; overflow-y: auto; padding: 14px; display: flex; flex-direction: column; gap: 10px; }
.erp-ai-welcome { display: flex; flex-direction: column; align-items: flex-start; gap: 9px; padding: 22px 4px; }
.erp-ai-welcome b { font-size: 16px; color: var(--ink); }
.erp-ai-welcome p { margin: 0; font-size: 12px; line-height: 1.7; color: var(--ink-2); }
.erp-ai-suggestions { display: flex; flex-direction: column; gap: 5px; width: 100%; margin-top: 4px; }
.erp-ai-suggestions button { display: flex; align-items: flex-start; gap: 6px; width: 100%; padding: 7px 9px; border: 1px solid var(--line); border-radius: 8px; background: var(--surface); color: var(--ink-2); font-size: 12px; text-align: left; cursor: pointer; }
.erp-ai-suggestions button:hover { border-color: var(--accent); color: var(--accent-strong); background: var(--accent-soft); }
.erp-ai-suggestions .erp-icon { margin-top: 2px; flex-shrink: 0; }
.erp-ai-permission { display: inline-flex; align-items: center; gap: 5px; margin-top: 5px; padding: 6px 8px; border-radius: 8px; background: var(--surface-muted); color: var(--ink-4); font-size: 12px; }
.erp-ai-msg { display: flex; flex-direction: column; gap: 5px; max-width: 92%; }
.erp-ai-msg.is-user { align-self: flex-end; align-items: flex-end; }
.erp-ai-msg-head { display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--ink-4); }
.erp-ai-tools { display: inline-flex; align-items: center; gap: 3px; color: var(--accent-strong); }
.erp-ai-text { padding: 8px 10px; border-radius: 10px; background: var(--surface-muted); color: var(--ink); font-size: 12px; line-height: 1.7; white-space: pre-wrap; word-break: break-word; }
.erp-ai-msg.is-user .erp-ai-text { background: var(--accent); color: #fff; }
.erp-ai-typing { display: inline-flex; gap: 3px; padding: 9px 10px; border-radius: 10px; background: var(--surface-muted); }
.erp-ai-typing i { width: 4px; height: 4px; border-radius: 999px; background: var(--ink-4); animation: erp-ai-blink 1.2s infinite; }
.erp-ai-typing i:nth-child(2) { animation-delay: 0.15s; }
.erp-ai-typing i:nth-child(3) { animation-delay: 0.3s; }
@keyframes erp-ai-blink { 0%, 60%, 100% { opacity: 0.35; } 30% { opacity: 1; } }
.erp-ai-compose { flex: 0 0 auto; padding: 10px 12px 11px; border-top: 1px solid var(--line); }
.erp-ai-compose textarea { width: 100%; min-height: 54px; max-height: 140px; resize: vertical; padding: 8px 9px; border: 1px solid var(--line); border-radius: 10px; background: var(--surface); color: var(--ink); font-size: 12px; line-height: 1.5; outline: none; }
.erp-ai-compose textarea:focus { border-color: var(--accent); box-shadow: 0 0 0 2px var(--accent-soft); }
.erp-ai-compose-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 6px; color: var(--ink-4); font-size: 12px; }
.erp-ai-unavailable { padding: 30px; width: 100%; }
@container (max-width: 980px) { .erp-ai-panel { width: 96%; } .erp-ai-tasks { width: 190px; flex-basis: 190px; } }
@media (max-width: 700px) { .erp-ai-panel { width: 100%; } .erp-ai-tasks { display: none; } }
.erp-modal.erp-trace-modal { width: min(1180px, 95vw); }
.erp-trace-layout { display: flex; gap: 12px; min-height: 420px; }
.erp-trace-canvas { flex: 1 1 auto; min-width: 0; overflow: auto; background: var(--surface-muted); border: 1px solid var(--line); border-radius: 10px; padding: 8px; }
.erp-trace-graph { position: relative; margin: 0 auto; }
.erp-trace-edges { position: absolute; inset: 0; pointer-events: none; overflow: visible; }
.erp-trace-legend { display: flex; align-items: center; gap: 13px; padding: 4px 8px 8px; color: var(--ink-3); font-size: 12px; }
.erp-trace-legend span { display: inline-flex; align-items: center; gap: 4px; }
.erp-trace-legend i { width: 7px; height: 7px; border-radius: 999px; display: inline-block; }
.erp-trace-legend i.is-source { background: var(--amber); }
.erp-trace-legend i.is-current { background: var(--accent); }
.erp-trace-legend i.is-upstream { background: #2c9aab; }
.erp-trace-legend i.is-downstream { background: var(--ink-3); }
.erp-trace-node { position: absolute; display: flex; flex-direction: column; justify-content: center; align-items: flex-start; gap: 1px; padding: 5px 9px; border: 1px solid var(--line-strong); border-left-width: 3px; border-radius: 10px; background: var(--surface); color: var(--ink-2); text-align: left; cursor: pointer; box-shadow: var(--shadow-sm); overflow: hidden; }
.erp-trace-node:hover { border-color: var(--accent); box-shadow: var(--shadow-md); }
.erp-trace-node.is-source { border-left-color: var(--amber); }
.erp-trace-node.is-current { border-left-color: var(--accent); background: var(--accent-soft); }
.erp-trace-node.is-upstream { border-left-color: #2c9aab; }
.erp-trace-node.is-downstream { border-left-color: var(--ink-3); }
.erp-trace-node.is-related { border-left-color: var(--ink-4); }
.erp-trace-node.is-active { outline: 2px solid color-mix(in srgb, var(--accent) 45%, transparent); outline-offset: 1px; }
.erp-trace-node-type { font-size: 12px; color: var(--ink-4); line-height: 1.2; }
.erp-trace-node b { display: block; width: 100%; font-size: 12px; font-weight: 600; color: var(--ink); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.erp-trace-node-title { display: block; width: 100%; font-size: 12px; color: var(--ink-3); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.erp-trace-detail { flex: 0 0 286px; min-width: 0; overflow-y: auto; padding: 10px 12px; border: 1px solid var(--line); border-radius: 10px; background: var(--surface); }
.erp-trace-detail-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 9px; }
.erp-trace-detail-title { font-size: 14px; font-weight: 600; color: var(--ink); word-break: break-all; }
.erp-trace-detail-sub { margin: 3px 0 10px; font-size: 12px; color: var(--ink-3); }
.erp-trace-detail .erp-desc { grid-template-columns: 78px minmax(0, 1fr); }
@media (max-width: 900px) { .erp-trace-layout { flex-direction: column; } .erp-trace-detail { flex: 1 1 auto; } }
.erp-assistant-layer { position: absolute; inset: 0; z-index: 80; }
.erp-assistant-mask { position: absolute; inset: 0; background: rgba(11, 21, 38, 0.22); }
.erp-assistant {
  position: absolute; right: 0; top: 0; bottom: 0; width: min(430px, 100%);
  background: var(--surface); border-left: 1px solid var(--line-strong);
  display: flex; flex-direction: column; min-height: 0; box-shadow: var(--shadow-lg);
}
.erp-assistant-head {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  padding: 12px 14px; border-bottom: 1px solid var(--line); flex: 0 0 auto;
}
.erp-assistant-title { display: flex; align-items: center; gap: 9px; min-width: 0; }
.erp-assistant-title > div { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.erp-assistant-title b { font-size: 14px; font-weight: 600; }
.erp-assistant-title span { font-size: 12px; color: var(--ink-3); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.erp-assistant-mark {
  display: inline-flex; align-items: center; justify-content: center; flex: 0 0 auto;
  width: 28px; height: 28px; border-radius: 10px; background: var(--accent-soft); color: var(--accent-strong);
}
.erp-assistant-mark.is-large { width: 38px; height: 38px; border-radius: 10px; }
.erp-assistant-head-actions { display: flex; align-items: center; gap: 6px; flex: 0 0 auto; }
.erp-assistant-state { display: inline-flex; align-items: center; gap: 4px; font-size: 12px; color: var(--ink-3); }
.erp-assistant-state i { width: 6px; height: 6px; border-radius: 999px; background: var(--success); }
.erp-assistant-state.is-running i { background: var(--amber); }
.erp-assistant-body { flex: 1 1 auto; overflow-y: auto; padding: 14px; display: flex; flex-direction: column; gap: 12px; min-height: 0; }
.erp-assistant-body.is-empty { align-items: center; justify-content: center; }
.erp-assistant-welcome { display: flex; flex-direction: column; align-items: flex-start; gap: 8px; padding: 8px 2px; }
.erp-assistant-welcome b { font-size: 14px; }
.erp-assistant-welcome p { margin: 0; font-size: 12px; line-height: 1.6; color: var(--ink-3); }
.erp-assistant-prompts { display: flex; flex-direction: column; gap: 6px; width: 100%; margin-top: 6px; }
.erp-assistant-prompt {
  display: flex; align-items: flex-start; gap: 6px; width: 100%; text-align: left;
  border: 1px solid var(--line); background: var(--surface-muted); border-radius: 10px;
  padding: 8px 9px; font-size: 12px; color: var(--ink-2); cursor: pointer;
}
.erp-assistant-prompt:hover { border-color: var(--line-strong); background: var(--hover); }
.erp-assistant-msg { display: flex; flex-direction: column; gap: 4px; max-width: 100%; }
.erp-assistant-msg.is-user { align-items: flex-end; }
.erp-assistant-msg.is-user .erp-assistant-text { background: var(--accent-soft); border-color: transparent; color: var(--ink); }
.erp-assistant-msg-head { display: flex; align-items: center; gap: 8px; font-size: 12px; color: var(--ink-4); }
.erp-assistant-text {
  max-width: 100%; border: 1px solid var(--line); border-radius: 10px;
  background: var(--surface-muted); padding: 8px 10px;
  font-size: 12px; line-height: 1.65; white-space: pre-wrap; word-break: break-word;
}
.erp-assistant-tools { display: inline-flex; align-items: center; gap: 3px; }
.erp-assistant-typing { display: flex; gap: 3px; padding: 6px 10px; }
.erp-assistant-typing i { width: 5px; height: 5px; border-radius: 999px; background: var(--ink-4); animation: erp-dot 1s infinite; }
.erp-assistant-quick { display: flex; gap: 6px; overflow-x: auto; padding: 8px 12px 0; flex: 0 0 auto; border-top: 1px solid var(--line); }
.erp-assistant-quick button {
  white-space: nowrap; border: 1px solid var(--line); background: transparent; border-radius: 999px;
  padding: 4px 9px; font-size: 12px; color: var(--ink-3); cursor: pointer;
}
.erp-assistant-quick button:hover { background: var(--hover); color: var(--ink-2); }
.erp-assistant-quick button:disabled { opacity: 0.45; cursor: not-allowed; }
.erp-assistant-compose { flex: 0 0 auto; display: flex; flex-direction: column; gap: 7px; padding: 9px 12px 12px; }
.erp-assistant-compose textarea {
  width: 100%; resize: none; border: 1px solid var(--line); border-radius: 10px;
  background: var(--surface); padding: 8px 9px; font-size: 12px; line-height: 1.5; outline: none;
}
.erp-assistant-compose textarea:focus { border-color: var(--accent); box-shadow: 0 0 0 2px var(--accent-soft); }
.erp-assistant-compose-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.erp-assistant-compose-foot > span { font-size: 12px; color: var(--ink-4); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.erp-assistant-compose-actions { display: flex; align-items: center; gap: 6px; flex: 0 0 auto; }
.erp-assistant-full {
  display: inline-flex; align-items: center; gap: 4px; border: 0; background: transparent;
  color: var(--ink-3); font-size: 12px; cursor: pointer; padding: 4px 5px; border-radius: 8px;
}
.erp-assistant-full:hover { background: var(--hover); color: var(--ink-2); }
.erp-assistant-error { font-size: 12px; color: var(--danger); background: var(--danger-soft, #fdecea); border-radius: 8px; padding: 5px 7px; }
@keyframes erp-dot { 0%, 80%, 100% { opacity: 0.35; } 40% { opacity: 1; } }
.erp-page-actions { flex-shrink: 0; gap: 6px; }
.erp-page-actions .erp-btn { height: 32px; font-size: 14px; padding: 0 12px; }
.erp-page-actions .erp-btn.is-xs { height: 24px; font-size: 12px; }
.erp-modal-foot .erp-btn, .erp-drawer-foot .erp-btn { height: 32px; min-width: 64px; }
.erp-toolbar .erp-btn { height: 32px; font-size: 14px; }
.erp-toolbar .erp-input, .erp-toolbar .erp-select { height: 32px; font-size: 14px; }
.erp-toolbar .erp-search-input { width: 230px; flex: 0 1 230px; min-width: 170px; }
.erp-toolbar .erp-search-input .erp-input { height: 32px; width: 100%; }
.erp-toolbar-left { gap: 6px; }
.erp-tabs { overflow-x: auto; overflow-y: hidden; scrollbar-width: none; }
.erp-tabs::-webkit-scrollbar { display: none; }
.erp-tab { flex: 0 0 auto; }
.erp-table th { height: 38px; }
.erp-table td { height: 38px; vertical-align: middle; }
.erp-table td .erp-row { flex-wrap: nowrap; }
.erp-table .erp-icon-btn { width: 28px; height: 28px; }
.erp-table td:first-child, .erp-table th:first-child {
  position: sticky; left: 0; z-index: 2; background: var(--surface);
  box-shadow: 1px 0 0 var(--line);
}
.erp-table th:first-child { background: var(--surface); z-index: 4; }
.erp-table tbody tr:hover td:first-child { background: var(--hover); }
.erp-table tbody tr.is-selected td:first-child { background: var(--accent-soft); }
.erp-table th.erp-align-center, .erp-table td.erp-align-center { text-align: center; }
.erp-table td.erp-align-center .erp-row { justify-content: center !important; }
.erp-table td.erp-align-center .erp-tag-list { justify-content: center; }
.erp-table td.erp-col-sticky-right, .erp-table th.erp-col-sticky-right {
  position: sticky; right: 0; z-index: 2; background: var(--surface);
  box-shadow: -1px 0 0 var(--line);
}
.erp-table th.erp-col-sticky-right { background: var(--surface); z-index: 4; }
.erp-table tbody tr:hover td.erp-col-sticky-right { background: var(--hover); }
.erp-table tbody tr.is-selected td.erp-col-sticky-right { background: var(--accent-soft); }
.erp-table-wrap { width: 100%; }
.erp-table-scroll { max-width: 100%; max-height: calc(100vh - 320px); }
.erp-table-scroll.is-auto-height { max-height: none; }
.erp-grid-2 > .erp-card, .erp-grid-3 > .erp-card, .erp-grid-4 > .erp-card, .erp-split-2 > .erp-card, .erp-split-3 > .erp-card { min-height: 100%; }
.erp-kpi-grid { grid-template-columns: repeat(auto-fit, minmax(168px, 1fr)); gap: 12px; }
.erp-kpi-grid.is-3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.erp-kpi-grid.is-4 { grid-template-columns: repeat(4, minmax(0, 1fr)); }
.erp-kpi-value { font-size: 24px; }
.erp-split-2.is-equal { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.erp-quick-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(78px, 1fr)); gap: 7px; }
.erp-report-paper { min-width: 0; max-width: 100%; overflow-x: auto; }

@container (max-width: 1120px) {
  .erp-split-2, .erp-split-2.is-equal { grid-template-columns: minmax(0, 1fr); }
}
@container (max-width: 1080px) {
  .erp-grid-4 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .erp-grid-3 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .erp-split-3 { grid-template-columns: minmax(0, 1fr); }
  .erp-kpi-grid.is-4 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@container (max-width: 1420px) {
  .erp-approval-label { display: none; }
  .erp-period-status { display: none; }
  .erp-user-name { display: none; }
  /* AI 助手入口始终保留「AI 助手」文字，不随容器宽度收成纯图标 */
  .erp-search { width: 232px; }
}
@container (max-width: 1180px) {
  .erp-search { width: 32px; height: 32px; padding: 0; justify-content: center; background: transparent; border-color: transparent; }
  .erp-search-label, .erp-search kbd { display: none; }
  .erp-brand-name span { display: none; }
  .erp-user-name { display: none; }
}
@container (max-width: 1000px) {
  .erp-search { width: 164px; }
  .erp-search kbd { display: none; }
  .erp-nav { --erp-nav-w: 196px; }
  .erp-main-scroll { padding: 16px 20px 24px; }
  .erp-kpi-value { font-size: 20px; }
  .erp-company-switch .erp-sub { display: none; }
  .erp-company-code { display: none; }
  .erp-brand-name { display: none; }
}
@container (max-width: 900px) {
  .erp-search { width: 32px; height: 32px; padding: 0; justify-content: center; background: transparent; border-color: transparent; }
  .erp-search span, .erp-search kbd { display: none; }
  .erp-brand-name span { display: none; }
  .erp-page-head { flex-direction: column; gap: 8px; }
  .erp-page-actions { width: 100%; justify-content: flex-start; }
  .erp-page-title { font-size: 16px; }
  .erp-grid-3, .erp-grid-4 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .erp-desc-columns { grid-template-columns: minmax(0, 1fr) !important; }
  .erp-form-grid, .erp-form-grid.is-3 { grid-template-columns: minmax(0, 1fr); }
  .erp-span-2, .erp-span-3 { grid-column: auto; }
  .erp-toolbar { padding: 8px; }
  .erp-toolbar-left { width: 100%; }
  .erp-toolbar .erp-search-input { width: auto; flex: 1 1 200px; max-width: 100%; }
  .erp-toolbar .erp-tool-spacer { display: none; }
  .erp-main-scroll { padding: 12px 12px 20px; }
  .erp-kpi-grid { grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); }
  .erp-modal { width: calc(100vw - 1rem); max-width: 100%; }
  .erp-drawer { width: 100%; max-width: 100%; }
  .erp-report-paper { padding: 16px 14px; }
  .erp-card { padding: 12px; }
  .erp-page-sub { font-size: 12px; }
  .erp-mini-bar-row { grid-template-columns: 76px minmax(0, 1fr) 66px; }
}
@container (max-width: 760px) {
  .erp-brand-name { display: none; }
}
@container (max-width: 680px) {
  .erp-kpi-grid.is-3 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@container (max-width: 640px) {
  .erp-topbar { padding: 0 10px; gap: 7px; }
  .erp-topbar .erp-top-divider { display: none; }
  .erp-company-switch b { max-width: 92px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .erp-new-btn { width: 30px; padding: 0; }
  .erp-new-btn span { display: none; }
  .erp-period-status { display: none; }
  .erp-avatar { display: none; }
  .erp-kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
  .erp-page-actions .erp-btn { flex: 0 0 auto; }
  .erp-kpi-value { font-size: 18px; }
  .erp-table th, .erp-table td { padding: 0 8px; }
  .erp-table { font-size: 12px; }
  .erp-toolbar .erp-search-input { flex: 1 1 100%; }
  .erp-main-scroll { padding: 8px 8px 14px; }
  .erp-grid-2, .erp-grid-3, .erp-grid-4, .erp-split-3 { grid-template-columns: minmax(0, 1fr); }
  .erp-modal-body, .erp-drawer-body { padding: 16px; }
  .erp-command-mask { padding-top: 8vh; }
  .erp-report-meta { flex-direction: column; gap: 4px; }
}
@container (max-width: 470px) {
  .erp-kpi-grid, .erp-kpi-grid.is-3 { grid-template-columns: minmax(0, 1fr); }
  .erp-page-actions .erp-btn { flex: 0 1 auto; }
  .erp-tab { padding: 0 8px; }
}

@media (prefers-reduced-motion: reduce) {
  .erp-root *, .erp-root *::before, .erp-root *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; }
}

.erp-print { background: #fff; }

@media print {
  .erp-root { position: fixed !important; inset: 0 !important; height: auto !important; overflow: visible !important; background: #fff !important; }
  .erp-topbar, .erp-nav, .erp-toolbar, .erp-pagination, .erp-page-actions, .erp-no-print, .erp-table-foot, .erp-tab-menu, .erp-date-pop, .erp-search-select-pop { display: none !important; }
  .erp-body, .erp-main, .erp-main-scroll { overflow: visible !important; height: auto !important; padding: 0 !important; }
  .erp-report-paper, .erp-card { border: 0 !important; box-shadow: none !important; padding: 0 !important; }
}

/* 登录页：品牌说明 + 账号卡片，沿用工作台的 token 与紧凑排版 */
.erp-login-root {
  display: flex; align-items: center; justify-content: center;
  padding: 28px 20px; overflow: auto;
  background:
    radial-gradient(circle at 12% 8%, color-mix(in srgb, var(--accent) 9%, transparent), transparent 42%),
    radial-gradient(circle at 88% 92%, color-mix(in srgb, var(--accent) 6%, transparent), transparent 46%),
    var(--bg);
}
.erp-login-shell {
  display: grid; grid-template-columns: minmax(0, 340px) minmax(0, 420px);
  gap: 18px; width: 100%; max-width: 820px; align-items: stretch;
  animation: erp-login-in 200ms cubic-bezier(0.2, 0.7, 0.2, 1);
}
@keyframes erp-login-in {
  from { opacity: 0; transform: translateY(6px); }
  to { opacity: 1; transform: translateY(0); }
}
.erp-login-brand {
  display: flex; flex-direction: column; gap: 12px;
  padding: 26px 24px; border-radius: 14px;
  border: 1px solid var(--line);
  background: linear-gradient(160deg, color-mix(in srgb, var(--accent) 9%, var(--surface)), var(--surface) 62%);
  box-shadow: var(--shadow-sm);
}
.erp-login-mark {
  display: inline-flex; align-items: center; justify-content: center;
  width: 42px; height: 42px; border-radius: 14px;
  background: linear-gradient(145deg, var(--accent), var(--accent-strong)); color: #fff;
  border: 1px solid color-mix(in srgb, var(--accent-strong) 65%, transparent);
  box-shadow: 0 3px 10px color-mix(in srgb, var(--accent) 28%, transparent);
}
.erp-login-brand-name { display: flex; flex-direction: column; line-height: 1.15; gap: 2px; }
.erp-login-brand-name b { font-size: 16px; font-weight: 600; letter-spacing: 0.01em; }
.erp-login-brand-name span { font-size: 12px; letter-spacing: 0.12em; color: var(--ink-3); }
.erp-login-brand h1 {
  margin: 6px 0 0; font-size: 20px; line-height: 1.4; font-weight: 600; letter-spacing: -0.01em;
}
.erp-login-brand > p { margin: 0; font-size: 12px; line-height: 1.8; color: var(--ink-2); }
.erp-login-points { list-style: none; margin: 6px 0 0; padding: 0; display: flex; flex-direction: column; gap: 9px; }
.erp-login-points li {
  display: flex; align-items: flex-start; gap: 8px;
  font-size: 12px; line-height: 1.6; color: var(--ink-2);
}
.erp-login-points li svg { margin-top: 2px; color: var(--accent-strong); }
.erp-login-brand-foot {
  margin-top: auto; padding-top: 14px;
  font-size: 12px; letter-spacing: 0.04em; color: var(--ink-4);
  border-top: 1px solid var(--line);
}
.erp-login-card {
  display: flex; flex-direction: column; justify-content: center;
  padding: 26px 26px 22px; border-radius: 14px;
  border: 1px solid var(--line);
  background: var(--surface);
  box-shadow: var(--shadow-md);
}
.erp-login-form { display: flex; flex-direction: column; gap: 12px; }
.erp-login-head h2 { margin: 0; font-size: 18px; font-weight: 600; letter-spacing: -0.01em; }
.erp-login-head p { margin: 4px 0 2px; font-size: 12px; color: var(--ink-3); }
.erp-login-form .erp-field { margin: 0; }
.erp-login-form .erp-btn { width: 100%; margin-top: 2px; }
.erp-login-org {
  display: flex; align-items: center; gap: 7px;
  height: 32px; padding: 0 10px; border-radius: 10px;
  border: 1px solid var(--line); background: var(--surface-muted);
  font-size: 12px; color: var(--ink-2);
}
.erp-login-org svg { color: var(--ink-3); }
.erp-login-org span { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.erp-login-password { position: relative; display: flex; align-items: center; }
.erp-login-password .erp-input { padding-right: 34px; }
.erp-login-eye {
  position: absolute; right: 4px; top: 50%; transform: translateY(-50%);
  display: inline-flex; align-items: center; justify-content: center;
  width: 26px; height: 26px; border: 0; border-radius: 8px;
  background: transparent; color: var(--ink-3); cursor: pointer;
}
.erp-login-eye:hover { background: var(--hover); color: var(--ink); }
.erp-login-demo { display: flex; flex-direction: column; gap: 6px; }
.erp-login-demo-title { font-size: 12px; color: var(--ink-3); letter-spacing: 0.02em; }
.erp-login-demo-list { display: flex; flex-wrap: wrap; gap: 6px; }
.erp-login-demo-user {
  display: flex; flex-direction: column; align-items: flex-start; gap: 1px;
  padding: 5px 9px; border-radius: 8px;
  border: 1px solid var(--line); background: var(--surface-muted);
  color: var(--ink-2); cursor: pointer; text-align: left;
  transition: border-color 120ms ease, background 120ms ease;
}
.erp-login-demo-user:hover { border-color: var(--line-strong); background: var(--surface); }
.erp-login-demo-user.is-active { border-color: color-mix(in srgb, var(--accent) 45%, var(--line)); background: var(--accent-soft); }
.erp-login-demo-user b { font-size: 12px; font-weight: 600; color: var(--ink); }
.erp-login-demo-user span { font-size: 12px; color: var(--ink-2); }
.erp-login-demo-user em { font-style: normal; font-size: 12px; color: var(--ink-3); }
.erp-login-foot {
  font-size: 12px; line-height: 1.7; color: var(--ink-4);
  border-top: 1px solid var(--line); padding-top: 10px;
}
.erp-login-empty {
  padding: 10px 12px; border-radius: 10px;
  border: 1px dashed var(--line-strong); background: var(--surface-muted);
  font-size: 12px; line-height: 1.7; color: var(--ink-3);
}
.erp-login-boot {
  width: 100%; max-width: 420px; padding: 24px;
  border-radius: 14px; border: 1px solid var(--line); background: var(--surface); box-shadow: var(--shadow-md);
}

/* 顶栏用户菜单：当前用户、角色/部门/组织、用户管理与退出登录 */
.erp-user-menu {
  position: absolute; right: 0; top: 36px; z-index: 60; width: 300px;
  background: var(--surface); border: 1px solid var(--line-strong); border-radius: 10px;
  box-shadow: var(--shadow-lg); padding: 6px;
}
.erp-user-menu-head { display: flex; align-items: center; gap: 10px; padding: 8px 8px 6px; }
.erp-user-menu-name { font-size: 14px; font-weight: 600; color: var(--ink); }
.erp-user-menu-sub { font-size: 12px; color: var(--ink-3); line-height: 1.5; }
.erp-user-menu-meta { display: flex; flex-direction: column; gap: 4px; padding: 4px 10px 10px; }
.erp-user-menu-meta > div { display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--ink-2); }
.erp-user-menu-meta svg { color: var(--ink-4); }
.erp-user-menu-divider { height: 1px; background: var(--line); margin: 4px 0; }
.erp-user-menu-item {
  display: flex; align-items: center; gap: 8px; width: 100%; padding: 7px 9px;
  border: 0; border-radius: 8px; background: transparent;
  color: var(--ink-2); cursor: pointer; font-size: 12px; text-align: left;
}
.erp-user-menu-item:hover { background: var(--hover); color: var(--ink); }
.erp-user-menu-item.is-danger { color: var(--danger); }
.erp-user-menu-item.is-danger:hover { background: color-mix(in srgb, var(--danger) 8%, var(--surface)); color: var(--danger); }

/* 角色权限矩阵卡片 */
.erp-role-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 10px; }
.erp-role-card {
  display: flex; flex-direction: column; gap: 8px; padding: 12px;
  border: 1px solid var(--line); border-radius: 10px;
  background: var(--surface-muted);
}
.erp-role-card-head { display: flex; align-items: center; gap: 7px; }
.erp-role-code {
  font-size: 12px; color: var(--ink-3); letter-spacing: 0.04em;
  padding: 1px 5px; border-radius: 4px; border: 1px solid var(--line);
}
.erp-role-perms { display: flex; flex-wrap: wrap; gap: 5px; }

@media (max-width: 820px) {
  .erp-login-shell { grid-template-columns: minmax(0, 1fr); max-width: 460px; }
  .erp-login-brand { padding: 20px; }
  .erp-login-brand-foot { display: none; }
  .erp-login-points { display: none; }
}

/* 库区 3D 视图：SVG 等轴投影 + 右侧编辑面板 */
.erp-wh-view-switch { display: inline-flex; align-items: center; gap: 6px; }
.erp-wh3d-layout { display: flex; flex-direction: column; gap: 10px; }
.erp-wh3d-main { min-width: 0; display: flex; flex-direction: column; gap: 8px; }
.erp-wh3d-scene { position: relative; }
.erp-wh3d-float { position: absolute; top: 10px; right: 10px; z-index: 7; width: min(318px, calc(100% - 20px)); max-height: calc(100% - 20px); overflow: auto; padding: 10px; background: var(--surface); border: 1px solid var(--line-strong); border-radius: 12px; box-shadow: var(--shadow-lg); }
.erp-wh3d-float .erp-card { border: 0; box-shadow: none; background: transparent; }
.erp-wh3d-float .erp-card-head { padding: 0 20px 8px 0 !important; margin-bottom: 8px !important; }
.erp-wh3d-float-close { position: absolute; top: 7px; right: 7px; z-index: 8; width: 24px; height: 24px; border: 1px solid var(--line); border-radius: 7px; background: var(--surface); color: var(--ink-3); font-size: 16px; line-height: 20px; cursor: pointer; }
.erp-wh3d-float-close:hover { color: var(--ink); border-color: var(--line-strong); background: var(--surface-muted); }
.erp-wh3d-below { min-width: 0; }
.erp-wh3d-below .erp-wh-unassigned { max-height: 220px; }
.erp-wh3d-side { display: none; }
.erp-wh3d { border: 1px solid var(--line); border-radius: 12px; background: var(--surface); overflow: hidden; }
.erp-wh3d-bar { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; padding: 8px 10px; border-bottom: 1px solid var(--line); background: var(--surface-muted); }
.erp-wh3d-stage { padding: 6px 8px 2px; background: radial-gradient(circle at 50% 28%, color-mix(in srgb, var(--accent) 7%, var(--surface)) 0%, var(--surface) 62%); cursor: grab; touch-action: none; user-select: none; }
.erp-wh3d-stage:active { cursor: grabbing; }
.erp-wh3d-stage > svg { display: block; width: 100%; height: auto; max-height: 560px; overflow: visible; }
.erp-wh3d .erp-wh-legend { padding: 6px 12px 10px; border-top: 1px solid var(--line); }
.erp-wh3d-empty { display: flex; align-items: center; justify-content: center; gap: 10px; min-height: 180px; padding: 20px; border: 1px dashed var(--line-strong); border-radius: 12px; color: var(--ink-3); font-size: 13px; }
.erp-wh3d-inspector { display: flex; flex-direction: column; gap: 8px; }
.erp-wh3d-inspector-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; }
.erp-wh3d-inspector-title { font-size: 14px; font-weight: 650; color: var(--ink); }
.erp-wh3d-inspector-sub { font-size: 12px; color: var(--ink-3); margin-top: 2px; }
.erp-wh3d-meta { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; }
.erp-wh3d-meta-item { padding: 7px 8px; border: 1px solid var(--line); border-radius: 8px; background: var(--surface-muted); min-width: 0; }
.erp-wh3d-meta-item span { display: block; font-size: 12px; color: var(--ink-3); }
.erp-wh3d-meta-item b { display: block; font-size: 12.5px; color: var(--ink); margin-top: 2px; line-height: 1.35; overflow-wrap: anywhere; }
.erp-wh3d-actions { display: flex; flex-wrap: wrap; gap: 6px; }
.erp-wh3d-materials { display: flex; flex-direction: column; gap: 4px; }
.erp-wh3d-material { display: flex; align-items: center; gap: 6px; padding: 6px 8px; border: 1px solid var(--line); border-radius: 8px; background: var(--surface); font-size: 12px; }
.erp-wh3d-material-main { flex: 1 1 auto; min-width: 0; }
.erp-wh3d-material-main b { display: block; color: var(--ink); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.erp-wh3d-material-main span { display: block; color: var(--ink-3); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; }
.erp-wh3d-material-qty { flex: 0 0 auto; font-family: var(--font-mono); font-size: 12px; color: var(--ink); }
.erp-wh3d-hint { padding: 12px; border: 1px dashed var(--line-strong); border-radius: 10px; font-size: 12px; color: var(--ink-3); line-height: 1.7; }
.erp-wh3d-side .erp-wh-unassigned { max-height: 340px; }
@container (max-width: 760px) {
  .erp-wh3d-float { position: relative; width: auto; max-height: none; margin-top: 8px; }
}
@media (max-width: 1080px) {
  .erp-wh3d-float { position: relative; width: auto; max-height: none; margin-top: 8px; }
}
.erp-wh-zonebar { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; padding: 2px; }
.erp-wh-chip { display: inline-flex; align-items: center; gap: 4px; height: 26px; padding: 0 7px; border: 1px solid var(--line); border-radius: 999px; background: var(--surface); color: var(--ink-2); font-size: 12px; cursor: pointer; transition: border-color 140ms ease, background 140ms ease; }
.erp-wh-chip:hover { border-color: var(--line-strong); background: var(--surface-muted); }
.erp-wh-chip.is-active { border-color: var(--accent); background: var(--accent-soft); color: var(--accent-strong); }
.erp-wh-chip i { width: 8px; height: 8px; border-radius: 3px; display: inline-block; flex: 0 0 auto; }
.erp-wh-chip em { font-style: normal; font-family: var(--font-mono); font-size: 11px; color: var(--ink-3); }
.erp-wh3d-unassign { flex: 0 0 auto; white-space: nowrap; height: 22px; padding: 0 7px; border: 1px solid var(--line); border-radius: 6px; background: var(--surface); color: var(--ink-3); font-size: 12px; cursor: pointer; }
.erp-wh3d-unassign:hover { border-color: var(--danger); color: var(--danger); background: var(--danger-soft); }
.erp-wh-viewbar { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; margin-bottom: 8px; }

/* 财务报表正式打印：A4 纸面预览与打印隔离 */
.erp-fin-print-mask { padding: 16px; }
.erp-fin-print-dialog { width: min(1180px, 100%); max-height: 94vh; display: flex; flex-direction: column; background: var(--surface); border: 1px solid var(--line); border-radius: 14px; box-shadow: var(--shadow-lg); overflow: hidden; }
.erp-fin-print-head { display: flex; align-items: center; gap: 10px; padding: 12px 16px; border-bottom: 1px solid var(--line); flex: 0 0 auto; }
.erp-fin-print-head-main { flex: 1 1 auto; min-width: 0; }
.erp-fin-print-head-title { font-size: 14px; font-weight: 600; }
.erp-fin-print-head-sub { margin-top: 2px; font-size: 12px; color: var(--ink-3); }
.erp-fin-print-tools { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; padding: 8px 16px; border-bottom: 1px solid var(--line); background: var(--surface-muted); flex: 0 0 auto; }
.erp-fin-print-tools-label { font-size: 12px; color: var(--ink-3); }
.erp-fin-print-tools-hint { margin-left: auto; font-size: 12px; color: var(--ink-3); }
.erp-fin-print-error { padding: 8px 16px; color: var(--danger); background: var(--danger-soft); font-size: 12px; }
.erp-fin-print-preview { flex: 1 1 auto; min-height: 0; overflow: auto; padding: 16px; background: var(--surface-muted); }
.erp-fin-print-foot { display: flex; align-items: center; justify-content: flex-end; gap: 8px; padding: 11px 16px; border-top: 1px solid var(--line); background: var(--surface-muted); flex: 0 0 auto; }
.erp-fin-print-foot-hint { margin-right: auto; font-size: 12px; color: var(--ink-3); }
.erp-fin-print-sheet { background: #fff; color: #111; box-sizing: border-box; margin: 0 auto; padding: 12mm 13mm; border: 1px solid #e3e8ef; box-shadow: var(--shadow-md); font-family: "宋体", "SimSun", var(--font-sans); font-size: 12px; line-height: 1.5; print-color-adjust: exact; -webkit-print-color-adjust: exact; }
.erp-fin-print-sheet.is-landscape { width: 297mm; min-height: 210mm; }
.erp-fin-print-sheet.is-portrait { width: 210mm; min-height: 297mm; }
.erp-fin-sheet-company { text-align: center; font-size: 15px; font-weight: 600; letter-spacing: 0.08em; }
.erp-fin-sheet-title { text-align: center; font-size: 22px; font-weight: 700; letter-spacing: 0.18em; margin: 8px 0 8px; font-family: "黑体", "SimHei", var(--font-sans); }
.erp-fin-sheet-meta { display: flex; flex-wrap: wrap; gap: 4px 24px; font-size: 11.5px; color: #333; margin-bottom: 8px; }
.erp-fin-sheet-kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 6px; margin: 6px 0 10px; }
.erp-fin-sheet-kpi { border: 1px solid #b8c2ce; padding: 5px 8px; background: #f7f9fc; }
.erp-fin-sheet-kpi span { display: block; color: #555; font-size: 10.5px; }
.erp-fin-sheet-kpi b { display: block; font-size: 14px; margin-top: 2px; font-weight: 700; }
.erp-fin-sheet-kpi em { display: block; color: #666; font-size: 10px; font-style: normal; margin-top: 1px; }
.erp-fin-sheet-block { margin-top: 10px; }
.erp-fin-sheet-subtitle { font-size: 12.5px; font-weight: 600; margin: 8px 0 4px; }
.erp-fin-sheet-table { width: 100%; border-collapse: collapse; font-size: 11.5px; table-layout: auto; }
.erp-fin-sheet-table th, .erp-fin-sheet-table td { border: 1px solid #7b8794; padding: 3px 6px; vertical-align: middle; word-break: break-word; }
.erp-fin-sheet-table th { background: #eef3f9; font-weight: 600; text-align: center; }
.erp-fin-sheet-table td.is-num, .erp-fin-sheet-table th.is-num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
.erp-fin-sheet-table td.is-center { text-align: center; }
.erp-fin-sheet-table td.is-indent { padding-left: 18px; }
.erp-fin-sheet-table tr.is-section td { background: #f1f3f6; font-weight: 600; }
.erp-fin-sheet-table tr.is-total td { background: #e8f1fe; font-weight: 700; }
.erp-fin-sheet-table thead { display: table-header-group; }
.erp-fin-sheet-table tr { break-inside: avoid; }
.erp-fin-sheet-sign { display: flex; justify-content: space-between; gap: 16px; flex-wrap: wrap; margin-top: 26px; font-size: 11.5px; }
.erp-fin-sheet-foot { display: flex; justify-content: space-between; gap: 16px; margin-top: 14px; padding-top: 6px; border-top: 1px dashed #aab4c0; color: #555; font-size: 10.5px; }
.erp-fin-print-ancestor { padding: 0 !important; margin: 0 !important; overflow: visible !important; background: #fff !important; border: 0 !important; }
@media print {
  .erp-fin-print-hidden, .erp-doc-print-hidden { display: none !important; }
  .erp-root { position: static !important; height: auto !important; overflow: visible !important; background: #fff !important; }
  .erp-fin-print-mask { position: static !important; inset: auto !important; display: block !important; padding: 0 !important; background: #fff !important; min-height: 0 !important; }
  .erp-fin-print-dialog { width: auto !important; max-width: none !important; max-height: none !important; border: 0 !important; border-radius: 0 !important; box-shadow: none !important; overflow: visible !important; background: #fff !important; display: block !important; }
  .erp-fin-print-chrome, .erp-fin-print-error { display: none !important; }
  .erp-fin-print-preview { overflow: visible !important; padding: 0 !important; background: #fff !important; }
  .erp-fin-print-sheet { width: auto !important; min-height: auto !important; padding: 0 !important; margin: 0 !important; border: 0 !important; box-shadow: none !important; font-size: 10.5px; }
  .erp-fin-sheet-table { font-size: 10px; }
  .erp-fin-sheet-table th { print-color-adjust: exact; -webkit-print-color-adjust: exact; }
  .erp-fin-sheet-sign, .erp-fin-sheet-foot { break-inside: avoid; }
}

/* 库区 3D 数字孪生：货架细节、悬停明细与场景 HUD */
.erp-wh3d-stage { position: relative; background: radial-gradient(circle at 50% 18%, color-mix(in srgb, var(--accent) 9%, var(--surface)) 0%, var(--surface) 58%, var(--surface-muted) 100%); }
.erp-wh3d-stage::after { content: ''; position: absolute; inset: 0; pointer-events: none; background: linear-gradient(180deg, rgba(255,255,255,0.28), transparent 22%, transparent 78%, rgba(15,23,42,0.05)); }
.erp-wh3d-divider { width: 1px; height: 16px; background: var(--line); margin: 0 2px; }
.erp-wh3d-zoom { min-width: 38px; text-align: center; font-family: var(--font-mono); font-size: 12px; color: var(--ink-2); }
.erp-wh3d-tip { position: absolute; z-index: 8; width: 252px; padding: 9px 10px; border: 1px solid var(--line-strong); border-radius: 10px; background: var(--surface); box-shadow: var(--shadow-md); pointer-events: none; font-size: 12px; color: var(--ink-2); }
.erp-wh3d-tip-head { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; padding-bottom: 5px; border-bottom: 1px solid var(--line); margin-bottom: 5px; }
.erp-wh3d-tip-head b { font-size: 12.5px; font-family: var(--font-mono); color: var(--ink); }
.erp-wh3d-tip-head span { color: var(--ink-3); }
.erp-wh3d-tip-head em { margin-left: auto; font-style: normal; font-size: 11px; font-weight: 700; color: #fff; background: var(--danger); border-radius: 4px; padding: 0 5px; line-height: 17px; }
.erp-wh3d-tip-row { display: flex; justify-content: space-between; gap: 8px; padding: 2px 0; }
.erp-wh3d-tip-row span { color: var(--ink-3); }
.erp-wh3d-tip-row b { font-family: var(--font-mono); color: var(--ink); }
.erp-wh3d-tip-materials { margin-top: 5px; padding-top: 5px; border-top: 1px dashed var(--line); display: flex; flex-direction: column; gap: 3px; }
.erp-wh3d-tip-materials > div { display: flex; align-items: center; gap: 5px; min-width: 0; }
.erp-wh3d-tip-materials i { width: 7px; height: 7px; border-radius: 2px; flex: 0 0 auto; }
.erp-wh3d-tip-materials span { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.erp-wh3d-tip-materials b { flex: 0 0 auto; font-family: var(--font-mono); font-size: 11.5px; color: var(--ink); }
.erp-wh3d-tip-more { color: var(--ink-3); font-size: 11px; justify-content: flex-start; }
.erp-wh3d-tip-empty { padding: 5px 0 2px; color: var(--ink-3); }
.erp-wh3d-tip-foot { margin-top: 6px; padding-top: 5px; border-top: 1px dashed var(--line); color: var(--ink-3); font-size: 11px; }
.erp-wh3d-hud { position: absolute; left: 12px; top: 10px; display: flex; align-items: center; gap: 6px; flex-wrap: wrap; pointer-events: none; z-index: 4; }
.erp-wh3d-hud-chip { display: inline-flex; align-items: center; gap: 5px; height: 23px; padding: 0 8px; border: 1px solid var(--line); border-radius: 999px; background: color-mix(in srgb, var(--surface) 86%, transparent); color: var(--ink-2); font-size: 11.5px; backdrop-filter: blur(4px); }
.erp-wh3d-hud-chip i { width: 6px; height: 6px; border-radius: 999px; display: inline-block; }
.erp-wh3d-hud-chip i.is-live { background: var(--success); box-shadow: 0 0 0 3px color-mix(in srgb, var(--success) 22%, transparent); }
.erp-wh3d-compass { position: absolute; right: 14px; bottom: 12px; width: 30px; height: 30px; border-radius: 999px; border: 1px solid var(--line-strong); background: color-mix(in srgb, var(--surface) 90%, transparent); display: flex; align-items: center; justify-content: center; z-index: 4; pointer-events: none; }
.erp-wh3d-compass span { display: inline-flex; flex-direction: column; align-items: center; font-size: 11px; font-weight: 700; color: var(--ink-2); line-height: 1; }
.erp-wh3d-compass span::before { content: ''; width: 0; height: 0; border-left: 4px solid transparent; border-right: 4px solid transparent; border-bottom: 8px solid var(--danger); margin-bottom: 2px; }
.erp-wh3d .erp-wh-legend { gap: 10px; }
.erp-wh-chip b { flex: 0 0 auto; font-size: 11px; font-weight: 700; color: #fff; background: var(--danger); border-radius: 999px; padding: 1px 6px; line-height: 16px; }

/* 全局打印品牌：Logo + 公司抬头 + 信息项 + 页脚，供财务 / 单据 / 凭证 / 报表 / 生产纸面共用 */
.erp-print-brand { display: flex; align-items: center; justify-content: center; gap: 14px; margin: 0 0 6px; color: #0f172a; text-align: center; break-inside: avoid; }
.erp-print-brand-logo { flex: 0 0 auto; display: block; width: auto; height: auto; max-width: 190px; max-height: 48px; object-fit: contain; }
.erp-print-brand-main { min-width: 0; }
.erp-print-brand-name { font-size: 16px; font-weight: 700; letter-spacing: 0.08em; line-height: 1.35; overflow-wrap: anywhere; }
.erp-print-brand-info { display: flex; flex-wrap: wrap; justify-content: center; gap: 2px 14px; margin-top: 2px; font-size: 10.5px; line-height: 1.55; color: #555; }
.erp-print-brand-info span { overflow-wrap: anywhere; }
.erp-print-brand-footer { margin-top: 10px; padding-top: 6px; border-top: 1px dashed #b6bfca; font-size: 10.5px; line-height: 1.55; color: #555; white-space: pre-line; break-inside: avoid; }
.erp-fin-print-sheet .erp-print-brand { margin-bottom: 2px; gap: 12px; }
.erp-fin-print-sheet .erp-print-brand-logo { max-height: 44px; max-width: 170px; }
.erp-fin-print-sheet .erp-print-brand-name { font-size: 15px; letter-spacing: 0.08em; }
.erp-fin-print-sheet .erp-print-brand-info { font-size: 10px; gap: 1px 12px; color: #444; }
.erp-doc-print-company .erp-print-brand { margin-bottom: 0; gap: 12px; }
.erp-doc-print-company .erp-print-brand-logo { max-height: 52px; max-width: 180px; }
.erp-doc-print-company .erp-print-brand-name { font-size: 1.4em; letter-spacing: 0.06em; }
.erp-doc-print-company .erp-print-brand-info { font-size: 0.72em; gap: 2px 12px; margin-top: 3px; color: #555; }
.erp-doc-print-sheet.is-a5 .erp-print-brand-logo { max-height: 36px; max-width: 120px; }
.erp-doc-print-sheet.is-a5 .erp-print-brand { gap: 8px; }
.erp-report-paper .erp-print-brand { margin-bottom: 8px; }
.erp-report-paper .erp-print-brand-logo { max-height: 44px; max-width: 170px; }
.erp-report-paper .erp-print-brand-name { font-size: 14.5px; }
.erp-report-paper .erp-print-brand-info { font-size: 11px; }
.erp-inspection-report-paper .erp-print-brand { margin-bottom: 6px; }
.erp-voucher-paper .erp-voucher-brand { padding-right: 150px; }
.erp-voucher-paper .erp-print-brand-voucher { justify-content: flex-start; text-align: left; gap: 10px; margin-bottom: 4px; }
.erp-voucher-paper .erp-print-brand-voucher .erp-print-brand-logo { max-height: 38px; max-width: 140px; }
.erp-voucher-paper .erp-print-brand-voucher .erp-print-brand-name { font-size: 14px; letter-spacing: 0.04em; }
.erp-voucher-paper .erp-print-brand-voucher .erp-print-brand-info { justify-content: flex-start; font-size: 10.5px; gap: 1px 10px; }
.erp-voucher-paper .erp-print-brand-footer { margin-top: 10px; }
.erp-print-brand-left { justify-content: flex-start; text-align: left; }
.erp-print-brand-left .erp-print-brand-info { justify-content: flex-start; }

/* 打印设置页：Logo 上传、显示开关、公司信息项与实时预览 */
.erp-print-settings-meta { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; margin-bottom: 10px; font-size: 12px; color: var(--ink-3); }
.erp-print-settings-meta > span { display: inline-flex; align-items: center; gap: 5px; min-width: 0; }
.erp-print-settings-layout { display: grid; grid-template-columns: minmax(0, 1fr) minmax(300px, 340px); gap: 12px; align-items: start; }
.erp-print-settings-main, .erp-print-settings-side { display: flex; flex-direction: column; gap: 10px; min-width: 0; }
.erp-print-settings-side { position: sticky; top: 12px; }
.erp-print-settings-toggles { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 20px; margin-bottom: 10px; }
.erp-print-logo-row { display: flex; align-items: flex-start; gap: 12px; padding: 10px; border: 1px solid var(--line); border-radius: 10px; background: var(--surface-muted); }
.erp-print-logo-box { flex: 0 0 180px; height: 84px; border: 1px dashed var(--line-strong); border-radius: 8px; background: #fff; display: flex; align-items: center; justify-content: center; overflow: hidden; }
.erp-print-logo-box.has-logo { border-style: solid; }
.erp-print-logo-box img { display: block; max-width: 100%; max-height: 100%; width: auto; height: auto; object-fit: contain; padding: 6px; box-sizing: border-box; }
.erp-print-logo-empty { display: flex; flex-direction: column; align-items: center; gap: 4px; color: var(--ink-3); font-size: 12px; }
.erp-print-logo-actions { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: 6px; }
.erp-print-logo-file { display: inline-flex; align-items: center; gap: 4px; font-size: 11.5px; color: var(--success); overflow-wrap: anywhere; }
.erp-print-logo-error { display: inline-flex; align-items: center; gap: 4px; font-size: 11.5px; color: var(--danger); overflow-wrap: anywhere; }
.erp-print-logo-input { display: none; }
.erp-print-info-list { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px 12px; margin-top: 12px; }
.erp-print-info-row { min-width: 0; }
.erp-print-info-row.is-span-2 { grid-column: 1 / -1; }
.erp-print-info-row-head { margin-bottom: 4px; }
.erp-print-info-row-head .erp-check { font-size: 12px; font-weight: 500; color: var(--ink-2); }
.erp-print-info-row-hint { margin-top: 3px; font-size: 11px; line-height: 1.5; color: var(--ink-3); overflow-wrap: anywhere; }
.erp-print-settings-foot-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; margin-top: 12px; }
.erp-print-scope { display: flex; flex-direction: column; gap: 8px; }
.erp-print-scope > div { display: grid; grid-template-columns: 104px minmax(0, 1fr); gap: 8px; font-size: 12px; line-height: 1.65; }
.erp-print-scope b { color: var(--ink); font-weight: 600; }
.erp-print-scope span { color: var(--ink-3); }
.erp-print-preview-card { border: 1px solid var(--line); border-radius: 12px; background: var(--surface); overflow: hidden; }
.erp-print-preview-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; padding: 10px 12px; border-bottom: 1px solid var(--line); background: var(--surface-muted); }
.erp-print-preview-title { font-size: 13px; font-weight: 600; color: var(--ink); }
.erp-print-preview-sub { margin-top: 2px; font-size: 11.5px; color: var(--ink-3); }
.erp-print-preview-sheet { margin: 12px; padding: 14px 14px 12px; background: #fff; color: #111; border: 1px solid #dbe2eb; border-radius: 6px; box-shadow: var(--shadow-sm); font-family: "宋体", "SimSun", var(--font-sans); }
.erp-print-preview-sheet .erp-print-brand { flex-direction: column; justify-content: center; margin-bottom: 8px; gap: 6px; }
.erp-print-preview-sheet .erp-print-brand-logo { max-height: 34px; max-width: 150px; }
.erp-print-preview-sheet .erp-print-brand-name { font-size: 13px; letter-spacing: 0.04em; }
.erp-print-preview-sheet .erp-print-brand-info { font-size: 9.5px; gap: 2px 10px; }
.erp-print-preview-empty { margin-bottom: 8px; padding: 6px 4px 8px; border-bottom: 1px dashed #cbd5e1; text-align: center; font-size: 11.5px; color: #666; }
.erp-print-preview-doc-title { margin: 2px 0 8px; text-align: center; font-size: 17px; font-weight: 700; letter-spacing: 0.22em; font-family: "黑体", "SimHei", var(--font-sans); }
.erp-print-preview-meta { display: flex; flex-wrap: wrap; gap: 2px 12px; margin-bottom: 8px; font-size: 9.5px; color: #444; }
.erp-print-preview-table { border-top: 1px solid #7b8794; border-left: 1px solid #7b8794; font-size: 9.5px; }
.erp-print-preview-tr { display: grid; grid-template-columns: minmax(0, 1.6fr) 58px 88px; border-bottom: 1px solid #aab4c0; }
.erp-print-preview-tr span { padding: 4px 6px; border-right: 1px solid #aab4c0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.erp-print-preview-tr span:nth-child(2), .erp-print-preview-tr span:nth-child(3) { text-align: right; font-variant-numeric: tabular-nums; }
.erp-print-preview-tr.is-head { background: #eef3f9; font-weight: 600; }
.erp-print-preview-tr.is-total { background: #e8f1fe; font-weight: 700; }
.erp-print-preview-footer { margin-top: 10px; padding-top: 5px; font-size: 9px; }
.erp-print-preview-printtime { margin-top: 4px; text-align: right; font-size: 8.5px; color: #666; }
.erp-print-company-desc { grid-template-columns: 86px minmax(0, 1fr); }
.erp-print-company-desc dd { overflow-wrap: anywhere; }
@container (max-width: 780px) {
  .erp-print-settings-layout { grid-template-columns: minmax(0, 1fr); }
  .erp-print-settings-side { position: static; }
}
@container (max-width: 560px) {
  .erp-print-info-list { grid-template-columns: minmax(0, 1fr); }
  .erp-print-logo-row { flex-direction: column; }
  .erp-print-logo-box { width: 100%; flex-basis: auto; }
  .erp-print-scope > div { grid-template-columns: minmax(0, 1fr); gap: 2px; }
}
@media print {
  .erp-print-brand { break-inside: avoid; }
  .erp-print-brand-logo { print-color-adjust: exact; -webkit-print-color-adjust: exact; }
  .erp-print-brand-footer { break-inside: avoid; }
}

/* 全局日期输入：年-月-日顺序的自定义控件与日历面板（替代原生 date 的 locale 格式） */
.erp-date-field { display: inline-flex; align-items: center; width: 100%; min-width: 0; height: 32px; box-sizing: border-box; border: 1px solid var(--input); border-radius: 8px; background: var(--surface); color: var(--ink); transition: border-color 130ms ease, box-shadow 130ms ease; }
.erp-date-field:hover:not(.is-disabled) { border-color: var(--line-strong); }
.erp-date-field.is-focused, .erp-date-field.is-open { border-color: var(--ring); box-shadow: 0 0 0 3px color-mix(in srgb, var(--ring) 50%, transparent); }
.erp-date-field.is-sm { height: 28px; }
.erp-date-field.is-disabled { background: var(--surface-muted); color: var(--ink-3); cursor: not-allowed; }
.erp-date-input { flex: 1 1 auto; min-width: 0; height: 100%; border: 0; background: transparent; padding: 0 0 0 9px; font: inherit; font-size: 14px; color: inherit; outline: none; text-overflow: ellipsis; }
.erp-date-field.is-sm .erp-date-input { font-size: 12px; padding-left: 8px; }
.erp-date-input::placeholder { color: var(--ink-4); }
.erp-date-input:disabled { cursor: not-allowed; }
.erp-date-trigger { flex: 0 0 auto; width: 26px; height: 100%; padding: 0 6px 0 2px; border: 0; background: transparent; color: var(--ink-3); display: inline-flex; align-items: center; justify-content: center; cursor: pointer; border-radius: 0 8px 8px 0; }
.erp-date-field.is-sm .erp-date-trigger { width: 24px; padding-right: 5px; }
.erp-date-trigger:hover:not(:disabled) { color: var(--accent); }
.erp-date-trigger:focus-visible { outline: none; color: var(--accent); box-shadow: inset 0 0 0 2px color-mix(in srgb, var(--ring) 45%, transparent); }
.erp-date-trigger:disabled { cursor: not-allowed; opacity: .55; }
.erp-toolbar .erp-date-field { height: 32px; }
.erp-toolbar .erp-date-input { font-size: 14px; }
.erp-filter-row .erp-date-field { width: 160px; }
.erp-voucher-date .erp-date-field { width: 132px; height: 30px; }
.erp-voucher-date .erp-date-input { font-size: 12px; padding-left: 7px; }
.erp-voucher-date .erp-date-trigger { width: 23px; padding-right: 4px; }
.erp-date-pop { position: fixed; z-index: 1200; box-sizing: border-box; padding: 10px; background: var(--surface); border: 1px solid var(--line-strong); border-radius: 12px; box-shadow: var(--shadow-lg); color: var(--ink); font-size: 12px; user-select: none; }
.erp-date-pop-head { display: flex; align-items: center; gap: 4px; margin-bottom: 6px; }
.erp-date-nav { flex: 0 0 auto; width: 26px; height: 26px; border: 1px solid transparent; border-radius: 7px; background: transparent; color: var(--ink-2); display: inline-flex; align-items: center; justify-content: center; cursor: pointer; }
.erp-date-nav:hover { background: var(--surface-muted); border-color: var(--line); color: var(--ink); }
.erp-date-select { height: 26px; border: 1px solid var(--input); border-radius: 7px; background: var(--surface); color: var(--ink); font-size: 12px; padding: 0 4px; outline: none; }
.erp-date-select:focus { border-color: var(--ring); box-shadow: 0 0 0 2px color-mix(in srgb, var(--ring) 40%, transparent); }
.erp-date-select.is-year { flex: 1 1 auto; min-width: 0; }
.erp-date-select.is-month { flex: 0 0 68px; width: 68px; }
.erp-date-weekdays { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 2px; margin: 4px 0 2px; }
.erp-date-weekdays span { height: 22px; display: flex; align-items: center; justify-content: center; font-size: 11px; color: var(--ink-3); }
.erp-date-grid { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 2px; }
.erp-date-day { height: 30px; border: 0; border-radius: 7px; background: transparent; color: var(--ink-2); font-size: 12px; font-variant-numeric: tabular-nums; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; }
.erp-date-day:hover:not(:disabled) { background: var(--surface-muted); color: var(--ink); }
.erp-date-day.is-outside { color: var(--ink-4); }
.erp-date-day.is-today { box-shadow: inset 0 0 0 1px var(--accent); color: var(--accent-strong); font-weight: 600; }
.erp-date-day.is-selected { background: var(--accent); color: #fff; font-weight: 600; box-shadow: none; }
.erp-date-day.is-selected:hover:not(:disabled) { background: var(--accent-strong); color: #fff; }
.erp-date-day:disabled { opacity: .35; cursor: not-allowed; }
.erp-date-day:focus-visible { outline: none; box-shadow: 0 0 0 2px color-mix(in srgb, var(--ring) 55%, transparent); }
.erp-date-pop-foot { display: flex; align-items: center; gap: 12px; margin-top: 8px; padding-top: 8px; border-top: 1px solid var(--line); }
.erp-date-link { border: 0; background: transparent; padding: 2px 0; font-size: 12px; color: var(--ink-3); cursor: pointer; }
.erp-date-link:hover { color: var(--ink); }
.erp-date-link.is-primary { color: var(--accent-strong); font-weight: 500; }
.erp-date-pop-hint { margin-left: auto; font-size: 11px; color: var(--ink-4); }
`
