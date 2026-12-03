# fabbox-office · Office 文档

生成、读取与校验 Word（`.docx`）、Excel（`.xlsx`）、PowerPoint（`.pptx`）。

- **Word / Excel**：只用 Node 标准库直接写 OOXML（ZIP + XML）；
- **PowerPoint**：用 MIT 许可的 `@office-kit/pptx` 引擎生成原生可编辑 PPTX，构建期由
  esbuild 打进 `host/pptx/pptx.bundle.cjs`，**运行时不安装任何 npm 依赖**；
- 两种路径都**不需要 Microsoft Office、WPS 或 LibreOffice**，也不启动外部进程。

## 工具

| 工具 | 作用 |
| --- | --- |
| `office_docx_create` | 标题 / 副标题 / 段落 / 项目符号 / 编号 / 表格 / 分页；A3/A4/Letter、纵横向、页边距 |
| `office_xlsx_create` | 多工作表、大标题、表头、列宽、数字格式、合并单元格、冻结表头、自动筛选、公式 |
| `office_pptx_create` | 16:9 九种版式：封面 / 目录 / 章节 / 要点 / 卡片 / KPI / 表格 / 流程 / 结尾；三套主题；演讲者备注 |
| `office_read` | 把 OOXML 读回 Markdown：段落、标题、列表、表格、工作表、幻灯片、表格与要点 |
| `office_validate` | 包结构校验：ZIP 完整性、XML 成形、内容类型覆盖、关系目标存在 |

生成工具在落盘前自动做结构自检，不通过就拒绝写文件；返回结果带交付物卡片
（`docx` / `xlsx` / `pptx`），可直接 `present`。

## 安装与启用

插件在 `plugins/fabbox/fabbox-office/`，属于宿主侧第一方插件：

```bash
pnpm run plugins:sync     # 同步到 .fabbox-dsh-runtime/home/plugins/
```

重启 Fabbox 后生效。也可以在 设置 → 插件 → 添加插件 → **本地文件夹**，选择该目录并设为全局作用域。

配置项（设置 → 插件 → Office 文档）：

| 字段 | 默认 | 说明 |
| --- | --- | --- |
| `font` | `Microsoft YaHei` | 写入 Word / Excel 的字体；本机没有时由 Office 替换 |
| `author` | `Fabbox` | 文档属性作者；工具参数 `author` 优先 |

## 用法示例

Word：

```json
{
  "path": "docs/工艺说明.docx",
  "title": "2U 机架式服务器机箱 工艺说明",
  "subtitle": "版本 vB",
  "blocks": [
    { "type": "heading", "text": "1 适用范围", "level": 1 },
    { "type": "paragraph", "text": "适用于钣金件下料、折弯、焊接与表处。" },
    { "type": "bullets", "items": ["材料 SGCC 1.0 mm", { "text": "折弯半径 R0.5", "level": 1 }] },
    { "type": "table", "caption": "表 1 关键尺寸", "headers": ["工序", "尺寸", "公差"], "rows": [["折弯", "90°", "±0.5°"]] }
  ]
}
```

Excel：

```json
{
  "path": "bom/BOM.xlsx",
  "sheets": [{
    "name": "BOM",
    "title": "BOM（vB）",
    "headers": ["序号", "料号", "数量", "金额", "占比"],
    "rows": [[1, "FB-2U-001", 1, "=C2*86.5", 0.32]],
    "widths": [6, 16, 8, 12, 10],
    "formats": ["0", "@", "0", "#,##0.00", "0.0%"]
  }]
}
```

PowerPoint：

```json
{
  "path": "评审.pptx",
  "title": "2U 机架式服务器机箱",
  "theme": "consulting",
  "slides": [
    { "type": "cover", "title": "2U 机架式服务器机箱", "subtitle": "结构工艺与量产可行性评审", "kicker": "工艺评审 · 2026", "meta": ["Fabbox · 制造工程部", "2026-11-24"] },
    { "type": "agenda", "title": "本次评审的四个部分", "items": [{ "title": "零件构成", "note": "四个核心钣金件" }, { "title": "关键尺寸", "note": "折弯与孔位" }] },
    { "type": "section", "number": "01", "title": "零件构成", "subtitle": "主体结构说明" },
    { "type": "bullets", "kicker": "01 · 零件构成", "title": "主体结构由四个钣金件组成", "bullets": [{ "title": "顶盖与底板", "note": "1.0 mm SGCC" }], "takeaway": "侧板孔位是关键控制点。" },
    { "type": "cards", "title": "工艺要点", "cards": [{ "title": "顶盖", "note": "激光下料 + 折弯" }, { "title": "底板", "note": "加强筋 2 道" }] },
    { "type": "kpi", "title": "关键指标", "items": [{ "value": "±0.1", "label": "孔位公差", "note": "mm" }] },
    { "type": "table", "title": "关键尺寸", "headers": ["工序", "尺寸", "公差"], "rows": [["折弯", "90°", "±0.5°"]] },
    { "type": "process", "title": "工艺路线", "steps": [{ "title": "下料", "note": "激光" }, { "title": "折弯", "note": "AMADA" }] },
    { "type": "closing", "title": "谢谢", "subtitle": "欢迎质询", "notes": "结束语" }
  ]
}
```

主题：`consulting`（商务白）、`midnight`（深色路演）、`academic`（学术青）。
首页不是封面且提供了 `title` 时会自动补封面；不需要时传 `autoCover: false`。
每页都可以带 `notes` 写演讲者备注。

## 实现要点

- `host/zip.js`：ZIP 读写 + CRC32（`node:zlib`），支持 STORE / DEFLATE，遇 ZIP64 与加密明确报错。
- `host/xml.js`：XML 转义与小型解析器；文本与子节点保持交错顺序。
- `host/package.js`：`[Content_Types].xml`、关系、`docProps` 的公共骨架。
- `host/docx.js` / `xlsx.js`：Word 用显式样式表与编号，Excel 用 inlineStr + `fullCalcOnLoad`。
- `host/pptx/render.js`：主题令牌、网格、九种版式；调用引擎画形状、文本、表格、备注。
- `host/pptx/pptx.bundle.cjs`：esbuild 打包的引擎（`@office-kit/pptx` + `fflate`），入库，
  运行时 `require` 不解析 npm。改动版式后必须重跑：

  ```bash
  node plugins/fabbox/fabbox-office/scripts/build-pptx.mjs
  ```

- `host/validate.js`：包结构自检（生成前与 `office_validate` 共用）。
- `host/index.js`：工具定义、路径与权限约束、交付物返回。

路径一律相对会话工作区，绝对路径也必须落在工作区内（含符号链接解析）；目标存在时默认不覆盖，
需显式 `overwrite: true`；只读权限下生成工具直接拒绝。

## 能力边界

- **不做渲染**：没有 PDF 导出、缩略图、版式截图。Fabbox 内置预览仍走系统 LibreOffice
  （应用既有行为，与本插件无关）。
- **不做编辑**：这一版只新建文件；追加段落、改单元格、换版式属于后续能力。
- **元素范围**：Word 无图片、页眉页脚、脚注、目录；Excel 无图表、透视表、条件格式、日期序列转换；
  PPT 无图片与图表（表格、备注已支持）。
- **公式**：只写公式不写缓存值，打开时由 Excel/WPS 重算；不装 Office 的第三方读取器可能显示为空。
- **字体**：`font` 指向本机字体，缺失时由 Office 替换，字宽会变化。
- **版式**：PPT 要点过多会溢出文本框（不做自动分页）；建议每页不超过 6 条要点、每张卡片不超过 3 行。

## 验证

```bash
node plugins/fabbox/fabbox-office/benchmark/verify/verify-office.mjs
# 保留样本：
node plugins/fabbox/fabbox-office/benchmark/verify/verify-office.mjs --out /tmp/office-samples
```

自检覆盖：三种格式的包结构、读回内容断言、PPT 表格与备注页、公式保留、运行时无 npm 解析。
开发时还可选做外部交叉验证（不属于运行依赖）：macOS `qlmanage -t` 出图看版式，
`officecli validate` 做 OpenXML schema 校验。

## 第三方组件

PowerPoint 生成使用 [`@office-kit/pptx`](https://github.com/office-kit/pptx)（MIT）及其
`fflate` 依赖（MIT）。完整许可文本见 [`THIRD_PARTY_NOTICES.md`](./THIRD_PARTY_NOTICES.md)。

## 文件结构

```text
fabbox-office/
  plugin.json                    第一方清单
  package.json                   npm workspace / 运行清单（@office-kit/pptx 为 devDependency）
  THIRD_PARTY_NOTICES.md         引擎与依赖的 MIT 许可
  host/
    index.js                     工具注册与文件/权限约束
    zip.js  xml.js  package.js   OOXML 基础设施
    docx.js  xlsx.js             直写 OOXML
    pptx.js                      PPT 门面（生成 + 读取）
    pptx/render.js               主题、版式与引擎调用
    pptx/pptx.bundle.cjs         构建产物（esbuild，不入 npm）
    pptx-read.js                 PPT 文本/表格读回
    validate.js                  包结构校验
  scripts/build-pptx.mjs         重建 PPT 引擎 bundle
  benchmark/verify/
    verify-office.mjs            端到端自检
```
