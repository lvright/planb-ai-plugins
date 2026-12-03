# 便签（fabbox-sticky-notes）

一个轻量的便签小工具：左侧菜单一个入口，整页便签墙，写完就存。

## 功能

- **便签纸感**：纸张上色 + 半透明胶带 + 轻微倾斜（悬停回正）+ 纸边高光与投影，编辑页内页还有横线纸。
- **每张便签不同颜色**：柠檬黄 / 樱花粉 / 薄荷绿 / 天空蓝 / 薰衣草 / 奶油橙，可整张换色，也可按颜色筛选。
- **默认手写字体**：`--fbs-font-hand`（Xingkai SC → Kaiti SC → STKaiti → KaiTi → Segoe Print …），单张便签还能切楷体 / 黑体 / 等宽。
- **自动保存**：内容写在本机 `localStorage`（键 `fabbox-sticky-notes.v1`），不需要账号、不联网。
- **置顶 / 搜索 / 删除**：置顶排在便签墙最前；删除是两步确认（卡片上出现「确认删除」，4 秒后自动收起）。
- **明暗主题与窄窗口**：颜色由 `color-mix()` 与宿主 `--surface` / `--ink` 混合推导，暗色自动成立；容器查询在窄窗口下让编辑器独占一列。

## 实现

| 项 | 值 |
| --- | --- |
| 包名 | `fabbox-sticky-notes` |
| 槽位 | `sidebar.panellist`（入口图标）+ `main`（整页，`key: fabbox-sticky-notes`） |
| 入口 | `client/index.js`（经典脚本，`window.__ModuleLoader__.load`，无构建步骤） |
| 依赖 | 无（`require('react')` 由宿主提供） |
| 样式 | 全部 `.fbs-` 前缀，注入单个 `<style id="fabbox-sticky-notes-style">`，只用宿主 token |

数据模型（每条便签）：

```json
{ "id": "n…", "title": "标题", "body": "正文", "color": "yellow|rose|mint|sky|lilac|cream",
  "font": "hand|kai|sans|mono", "pinned": false, "createdAt": 0, "updatedAt": 0 }
```

首次运行会写入三条示例便签；删除全部后显示空状态。存储损坏或不可用时安全回落到示例便签，并在页面底部给出提示。

## 安装

设置 → 插件 → 添加插件 → 本地文件夹，选择本目录（或已安装目录），作用域选全局。
修改包内容后需在插件列表里禁用再启用（或重启应用）才会重新加载。

## 自检

```bash
# 结构 / 存储回落 / 槽位注册（Node + React 19 服务端渲染）
node smoke.test.cjs

# 真实 Chromium 离屏渲染 + 截图 + 字体/对比度/几何审计
cd .. && node /path/to/fabbox-dsh/node_modules/electron/dist/Electron.app/Contents/MacOS/Electron \
  checks/sticky-notes-preview/main.cjs
```

## 已知限制

- 便签只在本机浏览器存储里，不跨设备同步，也没有导出（如需要可以再加 JSON / Markdown 导出）。
- 不支持拖拽排序；置顶 + 更新时间排序已经够用。
- `localStorage` 有 ~5 MB 上限，正文单条限 2 万字。
- 手写字体依赖系统字库：macOS 有 Xingkai SC / Kaiti SC，Windows 回落到 KaiTi 或 Segoe Print。

## 图标

侧栏入口是自绘 SVG（`NoteIcon`）：折角便签纸造型，图形画满 24 网格的 3.4–20.6，
宿主把 svg 固定成 16px 后视觉占位约 12.8×12.4px、描边 ≈1.4px、纸体 14% 淡填充。
空状态插图复用同一图形（≥28px 时描边降到 1.9，避免过大过粗）。
