# Logo 设计（iUniva 插件）

把完整的 **Logo 设计技能**（流程、参考知识、1,432 个真实标识参考库、审查/渲染/提案脚本）做成 iUniva 插件：在对话里用 `logo_*` 工具完成从简报到交付的流程，在左侧「Logo 设计」工作台查看环境、参考库与最近方案，在右侧打开 `.logo` 方案工作台。

## 能做什么

- **新标识设计**：简报 → 品类研究 → 8–12 条概念 → 3 个黑白 SVG 概念 → 规则审查、渲染与测试页 → **概念检查点**（先确认方向）→ 完整套件（色彩、字体、组合、变体、行业提案与使用规范）。
- **标识评审 / 改版 / 品牌系统 / 标识资产**：按对应参考章节执行；已有主 SVG 可直接导出反白、单色、方形头像、站点图标、应用图标与完整 Web 图标集。
- **参考库**：按类型、行业、颜色、关键词筛选浏览 1,432 个真实 Logo；模型侧可读取品类统计与 SVG 源码研究构造。参考标识仅用于研究，禁止复制、描摹或改用于自家设计。
- **自检**：`logo_audit` 做活文字、位图、滤镜、颜色、微小细节、角度、留白、白块假镂空与对比度审查；`logo_render` / `logo_preview_sheet` / `logo_concept_sheet` 产出真实渲染；`logo_visual_review` 在宿主配置了视觉模型时调用视觉复核。
- **交互方案**：`logo_project_save` 生成 `.logo` 方案、`方案说明书.md` 与 `品牌使用规范.md`；点击 `.logo` 在右侧打开只读预览（概览 / 概念 / 品牌系统 / 交付文件 / 检查记录）。

## 安装与启用

1. 从 iUniva 市场安装，或「插件 → 已安装 → 添加插件 → 本地文件夹」选择 `plugins/planb/planb-logo-design`；
2. 在「设置 → 插件 → Logo 设计」按需填写 Python 路径与输出子目录；
3. 打开左侧「Logo 设计」工作台，或直接在对话里用 `/logo` 斜杠命令、或提出 Logo 设计需求。

应用实际加载的是已安装副本，不是仓库源码；源码改动后请重新安装/启用插件。

## 宿主工具（11 个）

| 工具 | 作用 |
| --- | --- |
| `logo_guide` | 读取插件说明、技能正文、参考章节与模板 |
| `logo_library` | 参考库搜索 / 品类统计 / SVG 源码 / 可用筛选值 |
| `logo_status` | Python、渲染后端、视觉模型、工作区与输出目录 |
| `logo_audit` | SVG 规则化审查与修改建议 |
| `logo_render` | SVG / HTML → PNG（尺寸、留白、背景、后端、ico） |
| `logo_preview_sheet` | HTML 测试页（尺寸阶梯、单色、背景、场景、货架对比） |
| `logo_concept_sheet` | 概念提案总览 PNG + SVG |
| `logo_presentation_board` | 客户提案 HTML + 每页 PNG |
| `logo_export_variants` | 单色/反白/头像/站点/应用图标变体与 Web 图标集 |
| `logo_visual_review` | 用宿主视觉模型审阅渲染图并给出修改建议 |
| `logo_project_save` | 生成 `.logo` 方案、设计说明与品牌使用规范 |

工具路径都相对当前工作区，写操作限制在工作区内；只读权限下会拒绝写入类工具。

## 工作台与预览

- **设计工作台**：模式选择、品牌简报表单、快捷形容词、打开 AI 助手并预填任务、运行环境、最近方案。
- **参考库**：搜索与筛选、深浅底预览、详情与在右侧查看原图；空数据 / 加载 / 失败重试状态齐全。
- **流程与说明**：七步流程、11 个工具、边界与第三方声明。
- **`.logo` 预览**：只读解析 `planb-logo/v1`，用数据 URI 展示内联 SVG；不执行方案内脚本。方案缺失数据时给出下一步，不伪造内容。

左侧菜单、`.logo` 预览与 `/logo` 指令由 `client/index.js` 注册；`client/` 下是 JSX 源码，修改后运行：

```bash
node plugins/planb/planb-logo-design/scripts/build-client.mjs
```

## 产物与命名

- 默认项目目录：`<工作区>/logo-design/<项目名>/`（输出子目录可在插件设置修改）；
- 方案：`<项目名>.logo`、`方案说明书.md`、`品牌使用规范.md`；
- 推荐交付名：`概念提案.png`、`概念提案.svg`、`测试页.html`、`品牌提案.html`、`幻灯片/slide-01.png`、主 SVG 与中文变体（`<名称>-单色黑.svg`、`<名称>-反白.svg` 等）；
- `favicon.ico`、`favicon-16.png`、`apple-touch-icon.png`、`icon-192.png`、`icon-512.png`、`maskable-512.png`、`site.webmanifest` 等 Web 标准文件名保持通用名称；
- `提案配置.json`、`审阅渲染/` 等为内部过程文件，不作为交付物展示。

## 环境依赖

- Node.js ≥ 22（宿主内置）；
- Python 3.8+ 仅用标准库运行技能脚本；可在插件设置中指定 `pythonPath`，留空自动探测 `python3` / `python` / `py`；
- PNG 渲染需要任一后端：`rsvg-convert`、Inkscape、`cairosvg`、Chrome/Chromium/Edge/Brave 或 macOS Quick Look；幻灯片 PNG 主要依赖 Chrome/Chromium；
- 视觉复核需要宿主配置支持图片输入的可用模型；未配置时工具返回明确错误，不伪造看图结论；
- 插件自身无 npm 运行时依赖、不发起网络请求。

## 验收

```bash
pnpm run verify:logo-design
```

脚本会构建客户端并验证：清单与上游资产完整性、11 个工具注册与回环路由、指南/参考库/审查/渲染/测试页/概念提案/客户提案/变体导出/视觉复核（模拟模型）/方案保存、路径越界与只读拒绝、回环 API、`.logo` 预览类型与宿主提示词接入。

## 边界与声明

- 不保证商标可注册性，也不替代专业商标检索、近似标识排查与法务审查；
- 参考库仅用于研究构造与品类惯例，禁止复制、描摹或改用于自家设计；详见 `TRADEMARKS.md`；
- 字体须有可用于标识的授权，成品使用转曲路径；
- 规则化审查是建议而非设计定论；视觉复核与测试页不能替代人工评审、真实物料打样与法务审查；
- 未配置视觉模型、缺少渲染后端或 Python 时，相关能力不可用并会明确告知；不会生成虚假的渲染或检查结果。

## 第三方声明

上游技能与参考库的许可、商标声明、内置改动和外部工具说明见 [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md)、[TRADEMARKS.md](./TRADEMARKS.md) 与 [LICENSE](./LICENSE)。
