# iUniva Logo 设计插件使用说明

本插件完整内置「Logo 设计」技能的流程、参考知识与工具脚本，并把它们接到 iUniva 的宿主工具、工作区文件和右侧预览中。
请把本说明与技能正文 `SKILL.md` 一起使用：技能正文负责设计方法与工艺标准，本说明负责 iUniva 中的工具、路径、交付和边界。

## 工作模式

- **新标识设计（Design）**：从简报、品类研究、概念、构建与测试开始；先给概念提案，用户选定后再做完整套件。
- **标识评审（Critique）**：读取 `references/critique.md`，按评分表与问题清单评审已有标识，给出可执行修改建议。
- **改版/换标（Redesign）**：读取 `references/redesign.md`，先做资产审计，再按设计流程推进。
- **品牌系统（System）**：读取 `references/identity-system.md`，处理子品牌、图形系统、动态标识与规范。
- **标识资产（Assets）**：已有主 SVG 时，直接用 `logo_export_variants` 导出反白、单色、方形头像、站点图标与应用图标。

## 工具清单

| 工具 | 用途 |
| --- | --- |
| `logo_guide` | 读取技能正文、参考章节与模板；开始任何阶段前先按需加载 |
| `logo_library` | 检索 1,432 个真实 Logo 参考库（按类型/技法/几何/行业/色彩/气质/主题）、汇总品类惯例、读取单个 SVG 源码 |
| `logo_status` | 检查 Python、渲染后端、参考库、视觉模型与当前工作区是否就绪 |
| `logo_audit` | 对 SVG 做规则化审查：活文字、位图、滤镜、颜色数、微小细节、角度、留白、白块假镂空、复杂度与对比度 |
| `logo_render` | 把 SVG/HTML 渲染为 PNG（尺寸、留白、背景、后端、ico），用于查看与交付 |
| `logo_preview_sheet` | 生成 HTML 测试页：尺寸阶梯、16/32px、深浅底、单色/反白、镜像/旋转、场景、货架对比 |
| `logo_concept_sheet` | 生成一页概念提案（大图 + 64/32/16px 真实尺寸 + 名称/一句创意/推荐），输出 PNG 与 SVG |
| `logo_presentation_board` | 按 JSON 规格生成客户提案 HTML（含行业 mockup、对比、推荐），可同时导出每页 PNG |
| `logo_export_variants` | 从主 SVG 导出单色黑/反白/品牌单色/方形头像/站点图标/应用图标，可附 PNG 与完整 Web 图标集 |
| `logo_visual_review` | 调用宿主配置的视觉模型审阅渲染图，给出小尺寸、可读性、平衡、交叉与同质化的具体建议 |
| `logo_project_save` | 把概念或完整套件保存为可交互的 `.logo` 方案与中文设计说明，供右侧工作台预览与交付 |

允许用内置 `write_file` 写 SVG、简报或规范文本；不要直接调用插件目录里的 Python 脚本，统一走上面的工具，才能得到路径校验、超时与交付物登记。

## 标准流程

1. **读取指南与环境**：`logo_guide` 读取正文；首次使用或渲染失败时 `logo_status` 确认环境。
2. **简报**：优先用 `ask_user_question` 一次问清不超过 5 个关键问题（名称准确拼写、业务/受众、3–5 个品牌形容词、竞品与约束、使用场景），或明确列出假设后按快速通道推进。用户要求立刻出结果时可跳过提问，先给三个概念。
3. **研究**：用 `logo_library(action="summary", industry=...)` 看品类惯例，再用 `logo_library(action="search", ...)` 找 3–5 个可学习样例，并用 `logo_library(action="read", file=...)` 研究构造。参考库仅用于研究，禁止复制、描摹或改写为自家标识。
4. **概念**：先写 8–12 条一句话概念，覆盖至少两种标识类型，筛出最不同的 3 个；把黑白 SVG 写入 `<工作区>/logo-design/<品牌>/`（建议中文文件名：`概念A-符号.svg`、`概念A-横版.svg`）。最终标识不得含 `<text>`、位图、滤镜或遮罩。
5. **测试与打磨**：每个概念至少运行 `logo_audit` 并修正 FAIL/WARN，渲染检查（`logo_render`），生成 `logo_preview_sheet`；需要看图时调用 `logo_visual_review`；按技能要求至少迭代两轮。
6. **概念检查点**：`logo_concept_sheet` 生成 `概念提案.png`，`logo_project_save(stage="concepts", ...)` 生成 `.logo` 与 `方案说明书.md`。用 `present` 展示概念提案图和方案文件，给出三个概念的一句话说明与推荐，**等待用户选择方向**。除非用户明确说“不用确认，直接交付完整套件”，不要越过检查点。
7. **完整套件（用户确认后）**：完善最终几何与光学修正；确定 1–2 个主色与单色/反白版本、字体与组合（横版/竖版/符号/字标）；用 `logo_export_variants` 导出变体与 Web 图标集；用 `logo_presentation_board` 生成行业 mockup 提案（先 `listMockups: true` 查看可用场景）；按 `templates/brand-guidelines-template.md` 写 `品牌使用规范.md`；最后 `logo_project_save(stage="kit", ...)` 更新方案，并用 `present` 一次列出全部交付文件。

## 文件与命名

- 产物统一写入当前会话工作区；默认项目目录 `logo-design/<品牌>/`（可在插件设置修改输出子目录）。禁止创建 `deliverables/` 或写入插件安装目录。
- 所有面向用户的交付文件使用中文主文件名：`概念提案.png`、`测试页.html`、`品牌提案.html`、`方案说明书.md`、`品牌使用规范.md`、`<品牌>.logo`。SVG 主文件与变体也优先中文命名；`favicon.ico`、`icon-192.png`、`site.webmanifest` 等 Web 标准文件名保持原样，否则浏览器无法识别。
- 所有工具路径都相对当前工作区；不要传绝对路径、`~` 或 `..`。主 SVG、概念图与引用图必须先真实存在，再交给下游工具。
- 交付文档只写结果、参数、依据、假设、风险与下一步，不写代码、命令、JSON 字段或插件内部实现。

## 自检与诚实边界

- `logo_audit` 是规则化建议，不是商标检索或设计定论；有意的光学修正可在说明里解释理由。
- 视觉检查优先用 `logo_visual_review`（依赖宿主配置的视觉模型）；若返回未配置/不可用，必须如实告诉用户未能做视觉复核，不能声称已看图或已通过测试。
- 只能声称真实运行过的检查与真实得到的结论；不要编造渲染结果、对比度、商标可注册性或字体授权。
- 不保证商标可注册性；商用前建议做专业商标检索与近似标识排查。字体须有可用于标识的授权；成品使用转曲路径，不依赖本机字体。
- 参考库中的 1,432 个 Logo 是各自权利人的商标，仅作构造与品类研究，不得复制、描摹或直接用于任何设计；详见插件根目录 `TRADEMARKS.md` 与 `THIRD_PARTY_NOTICES.md`。

## 插件设置

- **Python 解释器**：留空自动探测 `python3` / `python` / `py`；OCR 以外的审查、渲染、导出脚本只需要 Python 3.8+ 标准库，PNG 渲染与幻灯片导出还需要本机浏览器或 SVG 渲染器（详见 `logo_status`）。
- **输出子目录**：`logo_project_save` 默认项目目录的上级子目录，默认 `logo-design`。
