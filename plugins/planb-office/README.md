# planb-office · Office 文档

`planb-office` 0.4.0 为 iuniva 提供 7 个宿主工具。生成文件时无需安装 Office、WPS 或 LibreOffice，也不需要联网下载依赖。

| 工具 | 用途 |
| --- | --- |
| `office_pptx_create` | 按内容自动编排或按百分比自由摆放 PPT，支持原生图表、图片、表格、富文本、形状、连线和长内容续页 |
| `office_pptx_edit` | 读取已有 PPT 的页码和对象编号，按对象替换文字、调整位置尺寸和文字样式，并另存新稿 |
| `office_xlsx_create` | 生成多表工作簿，支持自动列宽、行高、冻结筛选、数据条、公式缓存和打印设置 |
| `office_docx_create` | 生成可编辑报告，支持分级标题、列表、提示框、表格、页眉页脚和页码域 |
| `office_pdf_create` | 用同类内容块排版 PDF 报告，支持可选中文本、自动分页、跨页表头和页码 |
| `office_read` | 将 DOCX、XLSX、PPTX 内容读回为 Markdown，包括 PPT 图片替代文本和图表缓存数据 |
| `office_validate` | 检查上述 Office 文件是否完整，包括内部组成、关联关系与内容声明 |

## 安装与配置

在 iuniva 的「插件 → 添加插件 → 本地文件夹」中选择包含 `plugin.json` 的 `plugins/planb/planb-office/`，安装后在「已安装插件」中启用。插件在全局生效。

- `font` 默认为 `Microsoft YaHei`，用于 Word、Excel 和 PPT 中文文字。缺少对应字体时，阅读器会替换字体，可能改变换行。
- `author` 默认为 `iuniva`，可在每次生成时传 `author` 覆盖。

以下 JSON 均为工具参数，数据仅用于演示。`path` 相对会话工作区，**主文件名必须包含中文**（例如 `工艺说明.docx`、`物料清单.xlsx`、`评审报告.pptx`、`检验报告.pdf`），扩展名保持标准写法；不含中文时工具会用中文报错并提示改用中文文件名。文件已存在时默认拒绝写入，仅在确认需要替换整个文件后传 `overwrite: true`。只读模式下可使用读取和校验工具。生成成功后会返回文件卡片；工具返回内容只说明生成结果、内容概要与下一步，不暴露程序实现细节。

## PowerPoint 内容驱动编排

将下面的参数传给 `office_pptx_create`。PPT 的版面由内容量和内容类型决定，适合评审、技术汇报、产品说明、数据复盘和已有设计规范的页面。`theme` 只提供兼容旧稿的基础配色，页面可以用 `background`、`color` 和 `accent` 覆盖，不会限制内容编排。顶层标题默认补封面，`autoCover: false` 可关闭。

```json
{
  "path": "机箱试制评审.pptx",
  "title": "2U 机箱试制评审",
  "subtitle": "首件合格率与折弯工艺",
  "theme": "industrial",
  "author": "制造工程部",
  "slides": [
    {
      "type": "kpi",
      "title": "第三批首检合格 98 件",
      "items": [
        { "value": "98%", "label": "首检合格率", "note": "第三批共检验 100 件" },
        { "value": "2 件", "label": "待返修", "note": "均为折弯角超差" }
      ]
    },
    {
      "type": "chart",
      "title": "首检合格率较首批提高 6 个百分点",
      "chart": {
        "kind": "line",
        "categories": ["第一批", "第二批", "第三批"],
        "series": [{ "name": "首检合格率", "values": [0.92, 0.95, 0.98] }],
        "showValues": true,
        "numberFormat": "0%"
      },
      "caption": "样本量为每批 100 件。",
      "takeaway": "下一批在折弯工序增加首件角度复测。",
      "notes": "说明每批检验数量和返修原因。"
    },
    {
      "type": "process",
      "title": "在折弯后增加一道复测",
      "steps": ["激光下料", "去毛刺", "折弯", "角度复测", "喷粉", "终检"]
    },
    {
      "type": "table",
      "title": "下批首件复测项目",
      "headers": ["项目", "目标值", "公差", "量具"],
      "rows": [["折弯角", "90°", "±0.5°", "角度尺"], ["安装孔径", "4.5 mm", "±0.1 mm", "塞规"]]
    },
    { "type": "closing", "title": "请确认复测方案", "subtitle": "批准后由质量组更新首件检验表。" }
  ]
}
```

`chart.kind` 可取 `column`（默认柱形图）、`bar`（条形图）、`line`（折线图）、`area`（面积图）、`pie`（饼图）或 `doughnut`（环形图）。每个系列的 `values` 都要与 `categories` 等长，数值请用数字。饼图和环形图限一个系列，数值非负且至少一项大于 0。`showValues` 默认关闭，开启后占比图显示百分比，其他图可用 `numberFormat` 控制数字格式。

`type: "auto"` 的 `blocks` 可以混排 `text`、`metric`、`image`、`chart` 和 `table`，插件会按可用空间选择单列、左右分栏或上下排列，内容过长时自动续页。需要完全控制页面时使用 `type: "canvas"`，`elements` 的 `x`、`y`、`w`、`h` 是页面百分比，元素可用 `text`、富文本 `runs`、`shape`、`line`、`image`、`chart` 和 `table`。文字框重叠会在生成结果中提示，坐标越界会直接拒绝生成。

```json
{
  "path": "试制复盘.pptx",
  "title": "试制复盘",
  "ratio": "16:9",
  "background": "F7F9FC",
  "slides": [{
    "type": "canvas",
    "elements": [
      { "type": "shape", "preset": "roundRect", "x": 6, "y": 12, "w": 28, "h": 22, "fill": "DCEBFF" },
      { "type": "text", "x": 9, "y": 16, "w": 22, "h": 8, "text": "首检合格率", "size": 20, "color": "31506D" },
      { "type": "text", "x": 9, "y": 24, "w": 22, "h": 8, "runs": [{ "text": "98%", "size": 42, "bold": true, "color": "0057B8" }] },
      { "type": "line", "x": 39, "y": 23, "w": 20, "h": 0, "stroke": "0057B8", "strokeWidth": 2, "arrow": "end" }
    ]
  }]
}
```

### 加入产品图片

先将实际的 PNG 或 JPEG 图片放入会话工作区，再将这条记录加入 `slides`，把 `image` 改为对应路径。图片等比放入可用区域。去掉 `bullets` 后，图片可占用整行。

```json
{
  "type": "image",
  "title": "折弯角复测位置",
  "image": "images/bend-check.png",
  "alt": "机箱侧板折弯边与底板之间的夹角",
  "caption": "图 1　侧板首件测量位置",
  "bullets": [
    { "title": "基准面", "note": "底板平面贴合检具。" },
    { "title": "验收范围", "note": "89.5° 至 90.5°。" }
  ]
}
```

`image` 使用工作区内的文件路径，单张图片上限 20 MB。插件不下载远程图片。`alt` 为替代文本，`caption` 为可见图注。封面、章节和结尾页也接受 `image` 和 `alt`。

### 兼容旧版式

旧稿仍可使用 `cover`、`agenda`、`section`、`bullets`、`cards`、`kpi`、`table`、`process`、`image`、`chart` 和 `closing`。`theme` 可取 `consulting`、`industrial`、`midnight`、`academic`，只作为默认配色，不决定页面内容和布局。

| `slides[].type` | 内容字段 | 分页与版面 |
| --- | --- | --- |
| `cover` | `title`、`subtitle`、`kicker`、`meta` | 可编辑封面，支持图片 |
| `agenda` | `items` | 每页最多 6 项，4 项起分两列 |
| `section` | `number`、`title`、`subtitle` | 章节号可省略 |
| `bullets` | `bullets`、`takeaway` | 每页最多 6 项，有结论条时最多 5 项 |
| `cards` | `cards` | 每页最多 4 张，4 张排成两行两列 |
| `kpi` | `items` 中的 `value`、`label`、`note` | 每页最多 4 项，第一项重点展示 |
| `process` | `steps` | 每页最多 5 步，续页连续编号 |
| `table` | `headers`、`rows`、`widths`、`note` | 按可用高度分行续页，重复表头，列宽可传正数比例 |
| `image` | `image`、`alt`、`caption`、`bullets`、`takeaway` | 每页最多 4 条旁注，续页重复图片 |
| `chart` | `chart`、`caption`、`takeaway` | 原生图表，分类过多时建议拆成多张图 |
| `closing` | `title`、`subtitle`、`contact` | 可写下一步决定或联系人 |

目录、要点、卡片和流程均支持字符串或 `{"title":"标题","note":"说明"}`。每页可传 `notes` 写演讲者备注。续页仅在第一页保留原备注。单个文本框或表格行过高时，请拆成多条、调整列宽或将细节放入备注。

页面比例支持 `16:9`、`4:3`、`9:16` 以及宽高比在 2:5 到 5:2 之间的自定义值。内容驱动页面和自由画布都按实际画布比例计算，不强制套用宽屏模板。

### 编辑已有 PPT

先用 `office_read` 传 `inspect: true` 获取页码、对象编号、名称、类型和页面百分比位置，再把修改项传给 `office_pptx_edit`。可以按 `slide` 和 `find` 替换文字，也可以按 `slide`、`id` 修改文本框的 `x`、`y`、`w`、`h`、`fontSize`、`color`、`bold` 和 `italic`。编辑始终另存到新路径，原稿、图片、图表、备注和未修改页面保持不变。

## Excel 物料清单

`office_xlsx_create` 的 `dataBars` 按从 0 开始的列索引添加原生数据条。此表第 1 行为标题，第 2 行为表头，公式从第 3 行引用数据。

```json
{
  "path": "机箱物料清单.xlsx",
  "sheets": [{
    "name": "BOM",
    "title": "2U 机箱 · 试制物料",
    "headers": ["序号", "料号", "数量", "单价（元）", "金额（元）"],
    "rows": [
      [1, "FB-2U-001", 2, 86.5, { "formula": "=C3*D3", "cached": 173 }],
      [2, "FB-2U-002", 1, 92, { "formula": "=C4*D4", "cached": 92 }]
    ],
    "formats": ["0", "@", "0", "#,##0.00", "#,##0.00"],
    "dataBars": [4]
  }]
}
```

- `widths` 指定的列宽优先，单位为字符。其余列按内容估算，自动宽度范围为 10 至 48 个字符。行高最多 409 磅，极长说明请拆行。
- 有表头时默认冻结并为数据行开启筛选，可设 `freezeHeader: false` 或 `autoFilter: false` 关闭。`merges` 接受 `"B3:C3"` 这类区域。打印使用 A4，按表宽选方向，宽度缩放至一页，跨页重复标题和表头。
- 公式也可直接传 `"=C3*D3"`。插件不计算公式，`cached` 可写入已知的数字、布尔值或文本，方便不重算的阅读器显示。Excel 或 WPS 打开时会请求重新计算。

## Word 与 PDF 报告

将下面的参数传给 `office_pdf_create`。需要可编辑版本时，将 `path` 改为 `"首件检验报告.docx"` 并调用 `office_docx_create`。两个工具独立排版，分页可能不同。

```json
{
  "path": "首件检验报告.pdf",
  "title": "2U 机箱首件检验报告",
  "subtitle": "第三批试制",
  "header": "制造工程部 · 质量记录",
  "footer": "内部评审",
  "pageNumbers": true,
  "page": { "size": "A4", "margins": "moderate" },
  "blocks": [
    { "type": "heading", "level": 1, "text": "复测结论" },
    { "type": "callout", "title": "待返修", "text": "2 件折弯角超差，返修后逐件复测。" },
    { "type": "paragraph", "text": "首检合格 98 件。下批在折弯后加测首件角度。" },
    {
      "type": "table",
      "caption": "表 1　检验数量",
      "headers": ["批次", "检验（件）", "合格（件）"],
      "numericColumns": [1, 2],
      "rows": [["第三批", 100, 98]]
    }
  ]
}
```

`blocks` 还支持 `bullets`、`numbers`、`pageBreak`、`spacer`。表格 `widths` 表示列宽比例，`numericColumns` 按从 0 开始的列索引右对齐。`page.size` 支持 `A4`、`A3`、`Letter`，`orientation` 可选 `portrait` 或 `landscape`。`margins` 可选 `normal`、`narrow`、`moderate` 或以厘米指定 `top/right/bottom/left`。页码默认显示，传 `pageNumbers: false` 关闭。

PDF 仅支持从内容块新建，无法转换已有 Office 文件。中文通过字符映射和阅读器的中文字体显示，文件不嵌入字体。罕见字的显示取决于阅读器，超出基本多文种平面的字符会报错。Word 和 PDF 内容块暂不支持图片。

## 验证与开发

在应用仓库根目录运行以下命令。改动 `host/pptx/` 下的版式源码后先重建引擎包，再运行回归。

```bash
node plugins/planb/planb-office/scripts/build-pptx.mjs
node plugins/planb/planb-office/benchmark/verify/verify-office.mjs
```

校验通过只说明文件内部结构完整。交付前请用目标阅读器检查换行、图例和打印分页。iuniva 内的 Office 预览另需系统安装 LibreOffice，直接生成 PDF 无此依赖。验收脚本同时检查中文主名校验与工具返回文案是否自然。

PowerPoint 生成使用 `@office-kit/pptx` 和 `fflate`，两者均采用 MIT 许可。许可全文见 [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md)。
