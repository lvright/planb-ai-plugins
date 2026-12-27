# planb-pcb · PCB 工程 0.10.0（本地开发版）

把 KiCad 原生工程（`.kicad_pro` / `.kicad_sch` / `.kicad_pcb`）与立创EDA 专业版 `.eprj3` 工程接进 iuniva：工作区里点击这些文件，右侧预览面板
打开 PCB 工作台，可浏览布局、原理图、3D、层叠、BOM 和网络，还可进行图板核对、检查、报价和电气测试。
对话工具用 **tscircuit 引擎**从电路描述生成真实连接与自动布线的原生工程；页面不显示工程路径与工作区。

契约与数据模型见 `docs/插件开发/PCB工程插件.md`。

## 源、发布与市场（先看这里）

| 用途 | 唯一地址 |
| --- | --- |
| 开发源码（本仓库） | `plugins/planb/planb-pcb` |
| 发布源码与 Release | `https://github.com/lvright/planb-ai-plugins` |
| 市场索引 | `https://lvright.github.io/planb-ai-market/index.json` |
| 应用实际加载的安装副本 | `PLANB_HOME/plugins/planb-pcb` |

市场源只填 **index.json**，不要填 `github.com/.../planb-ai-plugins` 仓库首页；后者是源码仓库，不是索引，市场会解析失败。

版本同步顺序是：开发源码 `plugin.json` → 发布仓库 tag（`planb-pcb-vX.Y.Z`）→ Release 资产与市场索引 → 应用安装副本。四者不一致时，市场仍会显示旧版本；只提交主仓库不会改变市场版本。

## 安装

在「插件 → 添加插件 → 本地文件夹」选择 `plugins/planb/planb-pcb` 并启用。修改开发副本后重新构建客户端并重新安装。应用启动时不会同步此目录。正式发行由 `planb-ai-plugins` 仓库经 GitHub Releases 发布到插件市场，本轮仅更新本地开发副本。

修改 `client/*.jsx` 后需重新构建客户端：

```bash
node plugins/planb/planb-pcb/scripts/build-client.mjs
```

## 预览注册

- 客户端半部只注册预览 provider：`ctx.preview.register({ id:'pcb-workbench', kinds:['pcb'], render })`；
- 宿主把 `.kicad_pro` / `.kicad_pcb` / `.kicad_sch` / `.eprj3` / `.esch2` / `.epcb2` 映射为 `pcb` kind（只回传路径，不回传原生文本）；
- 不注册 `sidebar.panellist` / `main`，没有独立整页入口。

## AI 电路生成（tscircuit 引擎）

`pcb_circuit_generate`：给板框、器件与连接关系（或直接给 tscircuit TSX 代码），宿主内执行 tscircuit → circuit-json
（包含自动布线 `pcb_trace`）→ KiCad 三件套。支持 2/4/6/8 层板，重新布线会用到内层。

结构化生成时按连接关系、封装实测包络和焊盘偏移放置器件。密集板默认启用紧凑布局，分别尝试优先摆放大件和就近摆放相连器件，并用最大连续空区、交叉和去耦距离参与评分。传 `compactLayout: true` 可在小板开启，传 `compactLayout: false` 关闭。指定的 `pcbX` 和 `pcbY` 各自固定，机械锚点、封装安装空间和板框仍须按实物复核。
器件类型覆盖电阻/电容/电感/二极管/LED/保险丝/排针/按键/开关/电池/晶振/电位器/三极管/MOS/运放/测试点/芯片（需 pins）/连接器（USB、JST 等）。
生成后会校验：器件是否真的创建成功、是否有封装/焊盘、引脚选择器是否有效、自动布线是否被跳过——有问题直接报错而不是悄悄简化；两脚器件缺封装会自动用 0603/sod123 等默认封装。连接器默认按 pinN 连线，想用 VBUS/GND 等名字要传 `pinLabels`。板面偏空时会提示，固定板框不擅自缩小。布线后可再用 `pcb_route` 优化，`compare: true` 会用两组参数跑分取最优；新布线连通性不如原布线时会保留原布线。引擎在构建期打包成 `host/engine/tscircuit.bundle.cjs.gz`，
运行时解压加载，不在用户机器上装 npm 包；首次调用约 1–2 秒解压加载，tscircuit 评估约 5–10 秒。
芯片必须填写真实型号或明确的 `manufacturerPartNumber`。对内置脚序表的 TJA1050、AMS1117-5.0 会在生成前核对引脚名，脚序冲突直接拒绝生成。旧工程缺少型号时只提示待核对，不根据封装猜测可生产性。

## 立创EDA 工程（.eprj3）读写

`.eprj3` 是立创EDA 专业版的文件夹工程：索引文件 + `sch/<原理图>/<页>.esch2` + `pcb/<PCB>.epcb2`，
每条记录是「外层 JSON || 内层 JSON」加 `|` 换行，坐标用 mil（原理图是 10 mil）且 y 轴向上。
本插件内置官方构建器（`host/eprj3/vendor`，MIT，固定提交，见 `THIRD_PARTY_NOTICES.md`），**不需要安装立创EDA 桌面客户端**：

- **打开与检查**。点击 `.eprj3` 或工程里的 `.esch2`、`.epcb2` 打开工作台，扫描、BOM、网络表、检查、报价与 KiCad 工程共用同一套模型。
- 立创 EDA 专业版补线要求单个 `.eprj3` 索引和单个 `.epcb2`、正面器件及完整的封装和网络映射。支持单个闭合直线外环（含凹板）及互不相交的内槽，总计最多 2048 条边。副本保留索引和原生工程文件，向板文件追加 `LINE` 和按需生成的 `VIA`，经内置格式校验后回读网络、坐标和过孔尺寸。
- **写**：`pcb_eprj3_export` 把含 `circuit.json` 的 tscircuit 工程转成 `.eprj3`：原理图按网格摆放器件、每个引脚拉一段带网络名的短导线（同名网络按标签相连）；PCB 沿用 tscircuit 的器件坐标，走线/过孔优先取工程里 `.kicad_pcb` 的回灌结果（`pcb_route` 只写 KiCad 文件），没有时才用 `circuit.json` 的原始自动布线。产物在 `pcb/eprj3/<名字>/`。
- **同网络合并**：tscircuit 常把一个物理网络拆成多条两两相连的 trace，导出前会按端口并查集合并，避免同一网络在原理图/PCB 上出现多个名字。
- **DRC 选项**：默认 DRC 有 error 就不导出；外部回灌走线确有间距问题时传 `allowDrc: true`，报告会列出每条 DRC 发现并标注“投板前必须修正”。
- **校验**：生成后跑官方格式校验（validate）、lint、DRC 与原理图↔PCB 网表比对，结果写进 `<名字>-立创工程说明.md`。
- **边界**：原理图是自动生成的网格 + 网络标签，不是手工绘制的漂亮图；DRC 是官方构建器的本地简化规则（默认按 0.15 mm 走线/6 mil 间距校准），不等于厂商 DFM；投板前仍要在立创EDA 里复核层叠、孔位与制造文件。

维护：`node plugins/planb/planb-pcb/scripts/sync-eprj3-vendor.mjs --ref <提交>` 更新内置构建器（默认按 `UPSTREAM.json` 记录提交拉取），同步后重跑 `pnpm run verify:pcb`。

## 电气测试与 SPICE（可选）

页面「电气测试」页签内置直流铜路径压降/铜损估算，并保留受限的 ngspice（macOS arm64 随插件分发，其他平台用系统 ngspice 或 `PLANB_NGSPICE`），
对 PlanB 生成的工程（含 `circuit.json`）做原理图级 SPICE 仿真：

- 分析：工作点、瞬态、AC 扫描、DC 扫描；激励源支持直流/AC、正弦、脉冲，端子写 `U1.VIN` 或节点名
- 直流测试要求填写负载电流、铜厚、孔壁铜厚和压降上限，结果显示路径电阻、压降与铜损。SPICE 页面会拒绝缺少激励或端子映射的结果，并在芯片没有厂商模型时明确列出跳过项
- 芯片、连接器、按键没有 SPICE 模型时会被跳过，仿真只覆盖无源片段；要仿真完整电路需先导入厂商 `.lib/.subckt` 并绑定器件
- 支持器件：电阻 / 电容 / 电感 / 二极管 / LED / 保险丝；芯片、连接器、按键没有 SPICE 模型时会被列出并跳过
- **厂商模型导入**：页面可直接导入 `.lib/.mod/.subckt`，解析子电路并把芯片/连接器绑定到子电路（按引脚顺序映射）后再仿真；`pcb_sim_model_import` 工具也支持从工作区导入
- **波形交互**：AC 幅值/相位切换、鼠标游标读数（点击固定）、导出波形表（文件名为 `<工程名>-仿真-<分析类型>.csv`，物料清单下载为 `<工程名>-物料清单.csv`）
- **响应式布局**：宽容器左右分栏，窄窗口自动改为上下堆叠
- 产物：`sim/仿真报告.md`（内部计算文件 `sim/netlist.cir`、`sim/sim-result.raw`、`sim/ngspice.log` 与 `sim/models/` 保留在工程内，不作为交付物）
- 边界：只做原理图级 SPICE，不做 PCB 走线寄生、SI/PI/EMC、热仿真；IC 需要厂商子电路模型，绑定按引脚顺序映射，不保证与厂商封装引脚定义一致（需人工核对）

## 立创元件库（可选）

器件库放在运行时 `PLANB_HOME` 下（开发环境是 `.planb-dsh-runtime/home/plugins/planb-pcb/data/parts`，
正式安装版是 `~/.planb-dsh/...`），导入一次后跨启动复用；导出的 KiCad 库在 `<库目录>/kicad/`。
可用环境变量 `PLANB_PARTS_DIR` 覆盖到工作区/共享盘。

`pcb_part_search` 按型号/料号搜索立创商城元件，`pcb_part_import` 导入本地器件库（名称/封装/品牌/价格/库存 +
EasyEDA 符号/封装原始数据）；网络不可用时给 `files` 传立创EDA 导出的元件 JSON 文件（文件/文件夹均可）离线导入。生成 PCB 时给器件写 `lcscId`（如 `"lcscId": "C25744"`），会自动套用封装并输出
`立创物料清单.csv` 与工程说明里的料号表。`pcb_part_export` 可把本地器件库导出为 KiCad 封装库
（`立创元件封装库.pretty/*.kicad_mod`，EasyEDA 封装转焊盘/丝印/外框；`立创元件符号库.kicad_sym`，EasyEDA 符号转矩形/引脚；附 `元件库说明.md`），供 KiCad 或立创EDA 导入。符号为简化转换（无引脚名/圆弧/多单元），建议在 KiCad 里复核。
数据来自嘉立创/立创公开接口，仅本地缓存，商用请遵守其条款。

## 重新布线（可选）

内置自动布线来自 tscircuit；如果对走线质量不满意，可用 `pcb_route` 工具（或生成时传 `router: 'freerouting'`）：
导出 Specctra DSN → 开源优化布线器布线 → 把走线/过孔回灌到 `.kicad_pcb`，并做引脚连通性检查与线长/线宽统计。
DSN 规则按 0.25 mm 线宽、0.2 mm 间距、0.8 mm 过孔外径写出。焊盘的角度取自板坐标，横竖方向分别计算宽高，斜放、长圆和圆角矩形焊盘用外包矩形避让。紧密排列时可能少算可布线空间。
网络和焊盘在 DSN 中各自编号，保留同号焊盘的实际位置。回读 SES 时按文件精度换算坐标，按原板使用编号或名称引用网络。插件只替换板文件顶层的直线走线和过孔。发现锁定走线或过孔、未知网络或层、检查不完整、同网已连通焊盘被拆开时停止。成功后保留 `routing/run-*/` 下的备份和报告。未连接的网络仍需核对，不会因为回写成功而自动消失。
当前平台若已内置布线组件则离线可用（`native/freerouting/`）；未内置的平台首次使用会下载约 23MB（GPL-3.0）。
自动重布线只生成贯通孔。遇到盲孔、埋孔、微孔或特殊孔叠层，会在启动布线器前停止并保留原板。此时可用手工补线保留钻孔层对。自动布线只处理几何连接，不做 ERC/DFM。
（布线器名称与许可见 THIRD_PARTY_NOTICES.md。）

## 制造文件与版本核对

`pcb_fab_export` 的 `project` 指向待加工的 `.kicad_pcb`。KiCad 补线后请指定新副本，可用 `step=true` 一并导出板级 STEP。立创 EDA 工程请在专业版客户端中复核并导出制造文件。

| engine | 数据源与检查 |
| --- | --- |
| `auto`（默认） | 优先使用插件内置或 `PLANB_HOME` 缓存的 KiCad 便携运行时，其次查找系统 KiCad CLI。已调用 CLI 后，检查或导出失败会停止。缺少 CLI 时仅对可回算的生成工程尝试原型导出。 |
| `kicad` | 使用当前板与同名工程规则。需要 KiCad CLI 9 或更新版本，含铺铜时需要 10 或更新版本以重填。通过便携运行时目录、PATH、常见安装目录或 `PLANB_KICAD_CLI` 绝对路径查找。 |
| `prototype` | 用 `circuit.json` 回算板文件并比对，拒绝导出已改线的旧铜层。未执行原生 DRC。`pcb_circuit_generate` 默认尝试此路径，传 `fabrication=false` 可关闭。 |

KiCad CLI 可通过便携运行时使用，不需要在系统中安装 KiCad。运行时必须是完整目录，包含 `kicad-cli`、动态库和 `share/kicad` 资源，并在目录根放置 `runtime.json`。插件会按当前平台和架构依次查找 `native/kicad/<平台>-<架构>/`、`PLANB_HOME/tools/kicad/<版本>/<平台>-<架构>/`、`PLANB_HOME/cache/kicad/<版本>/<平台>-<架构>/`，最后才查找系统 PATH。使用 `node scripts/prepare-kicad-runtime.mjs` 可为已解包的官方运行时生成清单和 SHA-256。完整目录格式与许可证要求见 `native/kicad/README.md` 和 `THIRD_PARTY_NOTICES.md`。

原生导出检查设计规则检查结果，发现错误、关键警告、排除项、未连接或关键规则被禁用时停止。普通警告见 `设计规则检查.json`。物料清单取自板上封装并排除不贴装和禁止加入物料清单的器件，坐标为双面毫米制、绝对原点。原生 `板级模型.step` 仅含裸板，原型板级模型使用简化器件。

存在同名 `.kicad_sch` 时，原生导出会把主图及工程内通过相对路径引用的子图复制到临时目录，运行 `pcb drc --schematic-parity`。原理图引用缺失、越界、循环或含符号链接，报告缺少一致性结果或列出差异，都会阻止导出。没有同名主图时允许仅按板检查，结果 `drc.schematicParity` 为 `no-schematic`。通过图板一致性检查时为 `checked`。完整电气规则仍需另做 ERC。

通过检查后，`fab/` 包含 Gerber、Excellon、`物料清单`、`坐标文件`、`制造说明.md`、`设计规则检查.json`、`电气规则检查.json` 与 `制造清单.json`（输入输出校验信息）。旧包保留在 `fab-previous-*`。KiCad 10.0.9 已实测四层板重填铺铜和制造导出。请核对目标板的设计规则检查结果、制造层和网表，再交板厂复核工艺。
存在主原理图时，制造导出还会在临时副本运行多页原生 ERC，并对已知型号执行脚序核对。未排除的 ERC 错误、关键规则禁用或已知型号脚序冲突都会阻止生成制造包，旧包保持不变。没有主原理图时报告会明确标记 `no-schematic`。

## 3D 预览

预览页签的「3D」按成品板思路渲染：板框从 Edge.Cuts 拟合（支持弧线、圆孔与挖空），板体按叠层厚度挤出并区分阻焊面与 FR-4 板边；
成品模式可选绿/蓝/黑/红/白/紫阻焊，顶层/底层走线压在阻焊层下、焊盘镀金、钻孔与孔壁可见，丝印线/框/圆/文字按图元渲染；
器件按封装与焊盘分布程序化建模（贴片电阻/电容/钽电容/电感/保险丝/LED/二极管、SOIC/SOT/QFN 等 IC 与引脚、电解电容、晶振、
按键、排针、JST/端子/USB 连接器、安装孔；背面器件按底面镜像），配 Studio 环境反射、阴影与地面。

多层与高亮：

- **成品**：阻焊成品外观，点击铜箔/焊盘可高亮对应网络；
- **图层**：板体变半透明，按层显示全部铜层（F.Cu、In*.Cu、B.Cu）与丝印；左侧面板逐层显隐、仅看一层、开关器件；
- **分层**：各铜层垂直拉开并带层名标签，过孔孔壁贯穿各层，网络高亮时过孔以跨层亮柱显示；从顶/底视切入会自动回到等轴测；
- **网络高亮**：左侧下拉或直接点击画布铜箔选择网络，高亮该网络在各层的走线、焊盘、铺铜（半透明）与过孔，其余铜层变暗并做呼吸脉冲；
  与 2D 布局、网络页签的高亮联动；
- 视角：等轴测/顶视/底视/适配、左键旋转、右键平移、滚轮缩放、双击复位；底面单独补光，底视可看阻焊、丝印与器件。

3D 数据来自解析后的工程模型（内层走线、盲埋孔起止层、焊盘所属器件 ref、F.Silkscreen/B.Silkscreen 与 F.SilkS 两种丝印层名均兼容）。
分层视图按每个过孔实际跨越的铜层控制孔壁显隐，隐藏无关层时保留盲孔与埋孔。单层查看保留本层孔环。非金属化安装孔按孔径标示，仅含这类孔的封装不计入安装器件。长槽暂按槽宽示意。
丝印文字与器件模型不设固定条数上限：文字按需打包进 1024×1024 字图集（最多 48 页），器件几何随数量线性增长；
使用 Three.js（随客户端构建内联）；器件与丝印文字是程序化几何与画布贴图，不是厂商官方 3D 模型库。

## 工具

| 工具 | 作用 | 产物（`<工作区>/pcb/<工程名>/`） |
| --- | --- | --- |
| `pcb_circuit_generate` | tscircuit 电路 → 真实连接 + 自动布线 → 原生三件套 | `<名字>.kicad_pro`、`<名字>.kicad_pcb`、`<名字>.kicad_sch`、`工程说明.md`、`立创物料清单.csv`（内部生成数据不交付） |
| `pcb_project_generate` | 占位骨架，无电气连接 | 原生三件套与 `工程说明.md` |
| `pcb_eprj3_export` | 电路工程 → 立创EDA 专业版 `.eprj3` 工程（原理图 + PCB + 走线），内置官方构建器 | `pcb/eprj3/<名字>/<名字>.eprj3`、`<名字>-立创工程说明.md` |
| `pcb_project_scan` | 扫描工作区 KiCad / eprj3 工程 | — |
| `pcb_project_inspect` | 解析工程（KiCad 或 .eprj3）并生成摘要 | `工程报告.md` |
| `pcb_part_search` | 搜索立创商城/嘉立创元件（料号/型号/参数） | — |
| `pcb_part_import` | 导入立创元件到本地器件库：在线按料号拉取，或网络不可用时导入本地 EasyEDA JSON | 本地器件库（快照不交付） |
| `pcb_part_export` | 把本地器件库导出为 KiCad 元件库：封装 `.kicad_mod` + 符号 `.kicad_sym` | `立创元件封装库.pretty/`、`立创元件符号库.kicad_sym`、`元件库说明.md` |
| `pcb_bom_health` | 刷新物料清单料号库存/价格，标出偏低/缺货并给同参数替代料 | `物料清单健康报告.md` |
| `pcb_simulate` | 内置电路仿真：工作点 / 瞬态 / AC / DC 扫描，出波形 | `sim/仿真报告.md` |
| `pcb_sim_model_import` | 导入厂商仿真模型（.lib/.mod/.subckt）并解析子电路 | `sim/models/`（内部模型索引不交付） |
| `pcb_fab_export` | 原生或原型制造文件，支持可选板级模型 | `fab/` 目录与制造清单 |
| `pcb_route` | 各封装实例按实际焊盘位置布线。回写前核对源板版本、铜层、板框及各网络断点 | `routing/run-*/布线优化报告.md` 与备份 |
| `pcb_bom` | 物料清单（分组 + 不贴装标记） | `物料清单.csv`、`物料清单.md` |
| `pcb_netlist` | 网络表 | `网络表.md` |
| `pcb_check` | 设计检查 | `检查报告.md` |
| `pcb_quote` | 规则化报价 | `报价单.md`、`报价明细.csv` |

## 生成工程

对话里说“生成一个 120×60mm、4 层的 PD 充电器 PCB，分 POWER/CONTROL 区”即可触发 `pcb_project_generate`：
写出 `.kicad_pro` / `.kicad_pcb` / `.kicad_sch` 三件套到 `pcb/<名字>/`，并附 `工程说明.md` 说明假设；默认工程名为 `电路板工程`（电路生成默认 `电路板`）。
生成的是**工程骨架**：占位封装、未布线、原理图未连网络；点击 `.kicad_pcb` 或 `.kicad_sch` 可在右侧预览，
正式设计需在 EDA 工具里补全封装、连线与规则检查。自动布局会保持连接器、芯片和安装空间，示意板可能比实际轿厢通讯板稀疏。器件数量、密度和“能否使用”必须以真实网表、接口、料号、ERC/DRC、协议和板厂 DFM 为准，不能从预览外观推断与迅达原厂板兼容。

## 权限说明

`plugin.json` 的权限按实际能力声明：`filesystem: write`（工程与报告写入工作区）、`network: true`（立创元件/库存接口）、
`shell: true`（调用内置 eprj3 构建器、ngspice、优化布线器等子进程）。宿主当前只把权限清单用于展示与审计，
**不做强制校验**；安装第三方插件前仍需确认来源与能力。

## 检查与手工补线

### 装配与可制造性检查（0.8.7）

`pcb_check` 在电气铜检查之外新增一组装配/DFM 规则，发现问题会直接出现在「检查」页和 `检查报告.md`：

| 规则 | 检查内容 | 默认阈值 |
| --- | --- | --- |
| 模组下方铜 | 识别 ESP32/WROOM/WROVER/ESP8266 等射频模组，检查其本体投影内的同层信号走线与信号过孔；同时检查模组离板边距离 | 本体投影内不允许信号铜；距板边 > 6 mm 提示天线净空风险 |
| 过孔到焊盘 | 过孔孔环边缘到焊盘边缘；落在焊盘内直接报错，过近提示焊锡沿孔壁流走 | 0.25 mm |
| 走线到焊盘 | 不同网络走线到焊盘边缘的装配间距，避免焊锡/助焊剂桥连 | 0.20 mm |
| 电源线宽 | 按网络名识别 VBUS/5V、3.3V、VIN/VCC 等电源，检查最窄走线 | USB 5V 0.8 mm，3.3V 0.6 mm，其他电源 0.5 mm |
| 连接器返修 | 连接器丝印外框到附近阻容的间距，避免插拔或更换时干涉 | 2.0 mm |
| 位号位置 | 位号落在器件丝印/庭院框内、压住焊盘、离器件过远 | 外框外侧且不超过 4 mm |
| 异层走线 | 底层走线从顶层焊盘正下方穿过（或相反），二维视图会遮住焊盘 | 提示级，不阻断 |
| 地平面 | 2 层及以下没有 GND 铺铜，QFN/USB/RJ45/晶振缺少连续回流 | 警告；建议 4 层或 B.Cu 完整 GND |
| QFN 散热孔 | QFN/DFN 的大散热焊盘内没有地过孔 | 警告；建议 3×3 或 4×4 |
| 晶振布局 | 晶振离主芯片过远，或本体投影下有信号走线 | 警告；晶振应贴近时钟脚并有地 guard |
| 连接器靠边 | USB/RJ45/JST/端子离最近板边过远 | 超过 2.5 mm 警告 |

规则来源与完整口径见 [`docs/插件开发/PCB设计规则.md`](../../../docs/插件开发/PCB设计规则.md)。规则思路参考 IPC-2221/2222、IPC-7351、IPC-A-610、Espressif ESP32-S3 布局指南、USB 2.0/Type-C 规范、JLCPCB 工艺能力，以及 KiStack、pcba-design-skills 的布局审查流程；外部内容只作参考，不复制代码。

插件还内置了一份 17 块 KiCad demo 板的行业画像：其中 15 块使用 GND 铺铜，线宽中位数约 0.43 mm，过孔外径/钻孔中位数约 0.889/0.6 mm。画像用于校准提示口径，不作为强制限值；手焊/返修仍采用更保守的间距。

多层生成：`pcb_circuit_generate` 的 `board.layers` 接受 2–32；10 层以上先按 tscircuit 支持的 10 层生成，再把 `In9.Cu`… 扩进 KiCad 铜层表。默认堆叠：4 层为 In1 GND / In2 PWR；6 层以上为 In1/InN GND、中心层 PWR。默认 `autoPlanes:true` 会在有 GND 网络的 4 层以上板自动加入内层 GND/PWR zone，并用 KiCad 重新填铜；如果原生 DRC 错误/未连接数变差，会自动回退原板。缝合过孔暂不自动生成（自动摆放容易产生 via_dangling/短路，需后续专用放置器）。

叠层与回流：`stackup-checks.js` 从内层 zone 网络推断 GND/PWR/signal 角色，检查 `reference-plane-missing`、`return-path-uncontrolled-<layer>`、`blind-via-aspect-ratio-*`、`blind-via-stackup-undefined`；报告显示叠层角色与盲/埋/微/通孔数量。当前没有 UI 叠层编辑器。

原理图渲染：解析 KiCad `title_block` / `paper` / 层次 sheet 端口 / 总线与总线入口；画布新增图纸边框、行列号、标题栏、层次 sheet 端口标记和蓝色总线。CM5 顶层可显示 A4 图框、标题栏和 7 个层次图。

PCB 2D 预览：工具栏新增 `网络着色`（走线/焊盘/过孔/铺铜按网络稳定配色）、图层面板新增 `叠层透明度` 100% / 70% / 45%；zone 支持孔洞 evenodd、未填轮廓和网络高亮。

快照自检：新增 `pcb_snapshot` 工具，写 SVG/PNG 快照与指标 JSON，并按 `compare` 生成 `自检对比-*.md`、并排图与像素差异图；用于改前/改后的闭环对比。

生成规则对齐：生成后把 `.kicad_pro` netclass 与设计规则对齐插件阈值（0.15 mm 间距等），给连接生成稳定网络名并让原理图标签与 PCB net 同名；生成完成后回写合并原生 DRC 的 `checks.json`/`检查报告.md`。

## 从零合同生成（0.9.0）

`pcb_contract_generate` 面向 Thor 级载板的块级从零生成：合同 JSON 先声明 `sourcePolicy=from-scratch-public-specs-only`、器件、连接、`expectedNets` 和验收阈值；生成后逐焊盘核对合同网络、板框、器件、错误、飞线、图板一致性，并写 `合同核对.md` / `合同核对.json`。首个 M2.1 例：5V→3.3V LDO（AMS1117-3.3 + 10uF/22uF），合同网络 3/3 通过、0 飞线、0 原生 DRC 违规。示例合同：`benchmark/contracts/ldo-3v3.block.json`；方案见 `docs/插件开发/PCB从零生成合同.md`。

M2.2 例：24V→5V BUCK（LM2596S-5.0，62×50 mm 2 层），4/4 合同网络通过、0 错误、0 飞线、原生 DRC 0 违规；3 个警告（过孔到焊盘、无 GND 铺铜、板面偏空）。示例合同：`benchmark/contracts/buck-24v-5v.block.json`。

核心层（0.9.6）：`netlist-preflight` 在任何 PCB 后端前把 `connections` 解析成焊盘网表并逐组对照 `expectedNets`；`pcb_compiler_capabilities` 报告合同/网表/生成/选型库/布局/布线/DRC/SI 层能力，并探测 SKiDL、atopile、EasyEDA CLI、Vulcan's Trials、FreeRouting、KiCad CLI、openEMS。能力是通用的，Thor 只是数据。

SKiDL 网表（0.9.6）：`pcb_skidl_netlist` 把合同生成 SKiDL ad-hoc 块代码，跑 ERC、导出 KiCad 网表并逐组对照 `expectedNets`；需要 `python3` 可 import `skidl`（`pip install skidl` 或 `PLANB_SKIDL_PYTHONPATH`）。同时 `pcb_contract_generate` 增加 LCSC 物料证据门禁：每器件必须有 `lcscId` + `lcscEvidence`（model/package/stock/checkedAt）；footprint 与 LCSC 封装不一致会告警。

布局候选适配器（0.9.6）：`pcb_placement_candidate` 通过 `PLANB_VULCAN_TRIALS` 调用 Vulcan's Trials，对板副本跑 place/route/both，比较布局指标并跑 KiCad 原生 DRC，不改源板、不自动采用。

候选采用门禁（0.9.6）：`pcb_candidate_gate` 把候选、源板与合同三方对账；exact expectedNets + DRC 0 错误 + 0 未连接 + 0 图板差异 + **同规则族警告数不增加** 才可采纳。Vulcan both 候选因图板差异被拒，route-lockall 候选因警告回退被拒。

DRC 自动修复循环（0.9.6）：`pcb_drc_repair_loop` 自动加宽功率线、移动过近过孔、轻移走线拐点，每次改动复检；BUCK route-lockall 候选 DFM 警告 7 → 2，重跑采用门禁 → 可采纳。

布局质量：自动布局使用 Espressif 官方尺寸（ESP32-S3-MINI-1 为 15.4×20.5 mm），并降低地网络布局引力权重，让去耦/RC 电容靠近所连 IC；新增 `layout-sparse`、`layout-routing-complexity`、`decoupling-far-*` 告警，分别检测板面过空、走线碎段过多、电容离 IC 过远。`module-footprint-mismatch` 会拦截“模组封装外框显著小于官方尺寸”的情况（例如 9.125×9.125 mm / 53 脚 的 ESP32-S3-MINI-1 误用通用芯片封装）。

原生 DRC：`pcb_circuit_generate` 默认在本机找到 KiCad CLI 时，生成后自动运行一次 KiCad 原生 DRC（含 `--schematic-parity`、铺铜重填）并把结果合并进检查摘要；`pcb_check` 也接受 `nativeDrc` 和 `drcReport`（导入已有 KiCad DRC JSON）。原生 DRC 与内置检查是两层独立检查，不能互相替代。

文件格式：生成后默认调用 `kicad-cli pcb upgrade --force` 和 `kicad-cli sch upgrade --force` 把 KiCad 9 格式升级到本机当前版本（KiCad 10.0.9 实测为 PCB 20260206 / 原理图 20260306），避免打开时出现“此文件由较旧版本的 KiCad 创建”的提示；升级后可导出原生制造文件。

装配 profile：插件配置 `assemblyProfile` 支持 `hand`（手焊/返修，默认）和 `machine`（机器贴装/高密度）。机器 profile 采用 0.075 mm 孔环、0.10 mm 过孔到焊盘、0.10 mm 走线到焊盘等口径；切换时只替换仍保持手焊默认值的字段，手动覆盖的阈值优先。

这些阈值可在插件配置里调整；检查仍不是厂商 DFM 认证。设计时优先按以下公开准则处理：

- **射频模组**：天线端伸出板边或靠近板边，天线前方至少 15 mm 净空；模组下方保留完整地平面，信号线从焊盘外侧扇出后换层（[Espressif ESP32-S3 PCB Layout Design](https://docs.espressif.com/projects/esp-hardware-design-guidelines/en/latest/esp32s3/pcb-layout-design.html)）。
- **电源**：ESP32-S3 主 3.3 V 走线不小于 25 mil，VDD3P3 不小于 20 mil；USB 5V/VBUS 按实际电流加宽，USB 差分对按 90 Ω 并保留连续参考地。
- **过孔与焊盘**：普通过孔不要放在焊盘内；过孔盖油/塞孔可降低焊锡沿孔壁流走的风险。孔环、孔到焊盘间距按板厂能力和 IPC-2221/IPC-7351 复核。
- **连接器与返修**：USB、JST、排针等连接器周围预留插拔和返修空间，阻容不要紧贴连接器本体；具体间距按装配方式和外壳复核。
- **丝印位号**：位号放在器件外框外侧、靠近器件且避开焊盘/过孔；器件贴装后仍应可读。
- **板厂能力**：线宽/间距、孔环、孔到铜、阻焊开窗等最终以目标板厂工艺能力为准，例如 [JLCPCB PCB capabilities](https://jlcpcb.com/capabilities/pcb-capabilities)；插件默认值只用于早期发现明显风险。

生成侧也会同步执行这些约束：结构化生成默认过孔盖油、禁止盘中孔、提高过孔/走线到焊盘间距；识别到射频模组时自动加顶层禁布区并按模组尺寸预留布局空间；VBUS/5V、3.3V、GND 等网络按连接关系自动加宽；连接器和模组优先靠板边摆放，并与阻容拉开返修间距。自动布线器仍可能因板框、封装或空间不足无法满足全部约束，投板前必须用检查页和原生 DRC 复核。

在「检查」按严重度筛选，点击带位置的问题回到 PCB 布局。可切换飞线、点选图元查看属性，或使用测距选择两点。飞线表示本地检查发现的未连接关系。

选择铜层和线宽，从带网络的焊盘或过孔中心起线。布线中按 `V` 或点击「放置过孔」，设置目标铜层、过孔外径和钻孔直径，再点击画布放孔。普通过孔贯穿整块板，目标层决定下一段走线所在的铜层。可多次换层、撤销和重做，最后点选当前层同网络的焊盘或过孔中心结束。

KiCad 的 4 至 32 层偶数板可选盲孔或埋孔，内层编号须连续。盲孔连接一个外层和一个内层，埋孔连接两个内层。当前层和目标层决定实际钻孔跨度，回读时核对类型和层对。微孔、叠孔或不完整的过孔叠层不支持写入。立创工程只允许新增贯通孔。加工前须向板厂确认压合顺序、可钻层对和深径比。

预检会核对孔径、孔环、同网焊盘或过孔重叠、异网铜间距、板边间距与终点所在层。源板变更、检查不完整或新增图元引起错误时会阻止保存。另存后回读工程目录下的 `routed-*/` 副本，源板保持不变。KiCad 补线副本保留同名主图和实际引用的工程内子图，复制后再次核对引用路径。子图缺失、越界、循环或含符号链接时停止。差分预检使用 `POST /pcb/api/pair-route`，另存复用 `POST /pcb/api/route-copy`。单页原理图另存使用 `POST /pcb/api/schematic-copy`。

插件预检默认线宽、异网间距各 0.15 mm，孔径 0.20 mm，孔环 0.10 mm，铜到板边 0.30 mm。结构化生成默认采用线宽 0.20 mm、间距 0.25 mm、钻孔 0.30 mm、外径 0.60 mm、孔环 0.15 mm，并把过孔到焊盘、走线到焊盘的建议间距分别提高到 0.30 mm。更严格的设置会在布线前生效。生成时按唯一位号用带焊盘的实际封装补齐原理图实例空字段。自定义 TSX 需自行配置，布线结果均须回读检查。

立创多层板按层表保留启用的 2 至 32 个偶数铜层，包括尚未布线的内层。普通过孔贯通顶底层，内层走线可参与补线。拼板、盲埋孔、弧线板框、嵌套槽、停用层走线、未知图元、缺失封装或网络映射的工程只读。KiCad 的盲孔、埋孔和微孔可以在分层视图及手工补线中查看，自动重布线遇到这类孔会停止以保护层对。请另行核对压合材料与介质厚度。

KiCad 多层禁布区按层检查走线、过孔、焊盘与填充铜是否进入禁止区域。支持直线多边形内孔。未填充的铺铜、未识别的区域边界或规则会限制检查范围。请在原生编辑器中重填并复核放置约束。

差分布线面板可选择各有两个焊盘且无已有走线、过孔和铺铜的两个网络。设置图层、线宽、净距和长度公差，可指定目标长度并用蛇形走线补长。预检按写入精度核对实际长度、长度差与净距，另存后用副本中的铜线复算。当前不支持差分换层、复杂障碍绕行或全波阻抗求解。

开启「阻抗控制」后，按叠层输入单侧介质厚度、铜厚和介电常数 Er，设置目标 10 至 300 Ω、容差 0.1% 至 20%。板文件已提供的实值优先，均分板厚的默认值不参与计算。面板显示估算阻抗并可采用建议线宽。预检和副本回读使用实际平行主干的宽度与间距，超差会阻止保存。经验式仅适用于外层微带线与内层对称带状线，假定相邻层是连续参考面。扇出、补长、阻焊、铜箔粗糙度、蚀刻和参考面开窗未计入，生产前需按板厂叠层复核。

原理图页签支持 KiCad 单页与层次图副本编辑，按相对路径保留关联图页。共享实例页、含总线的图页和无法完整解析的图页只读。连线仅接受水平或垂直线段，支持端点吸附、局部标签、器件数值和撤销重做。另存到 `schematic-*/` 后回读修改内容，副本中的 PCB 保留原样。

打开包含同名 PCB 和单页原理图的 KiCad 工程，先保存或撤销草稿，再进入「图板核对」。按位号、器件值或网络筛选差异，也可从引脚差异定位 PCB。选择「原理图 → PCB」或「PCB → 原理图」，勾选 1 至 128 个可确认的位号，点击「另存同步副本」。`sync-*/` 仅更新所选器件的 `Value`，保留原网络和走线。重复位号、缺失器件、封装或实例不匹配等问题需人工处理。网络核对限匹配器件的可见引脚，隐藏引脚需按原生网表复核。

提供 KiCad CLI 9 或更新版本的便携运行时后，可在工程临时副本上执行原生 ERC 和导出网表。原生检查按页实例核对层次图，保留错误、警告、已排除项和忽略规则。网表同步从原理图指向 PCB，先预览引脚与焊盘差异，再另存 `network-*/` 副本。器件与封装须匹配，焊盘和引脚须能唯一对应。已有铜的网络仅允许整组一一对应改名，禁止自动拆网或并网。网络变更保留铜层几何，仍须核对飞线、补线并执行 DRC。

`pnpm run verify:pcb` 覆盖 25 个工具、16 条回环路由、快照对比、从零合同生成和故障样板。`demo-buck` 预期检出 9 处异网接触、7 条飞线。

将 `PLANB_KICAD_RUNTIME` 设置为完整便携运行时目录，或将 `PLANB_KICAD_CLI` 设置为工作区外真实 KiCad 10 的 `kicad-cli` 绝对路径后，运行同一命令可增加原生验收。KiCad CLI 10.0.9 实测四层差分板和铺铜板均为 0 错误、0 未连接、各 2 警告。三器件板为 0 项图板差异、0 错误、0 未连接，仍需复核 3 条封装库警告。立创 EDA 图形客户端与板厂 DFM 尚未实测。

## 验证

```bash
node plugins/planb/planb-pcb/benchmark/verify/verify-pcb.mjs
node plugins/planb/planb-pcb/scripts/build-client.mjs && node --check plugins/planb/planb-pcb/client/index.js
```

## 第三方许可

见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)：tscircuit 全家桶、circuit-json-to-kicad、Three.js 均为 MIT。

引擎重打包（维护者）：`node scripts/build-engine.mjs`（需网络）。

## 边界

KiCad 和符合条件的立创 EDA 工程支持手工补线和贯通过孔换层。另行运行 `pcb_route` 会回写 KiCad 板文件并备份，盲埋孔和微孔工程会在启动自动布线前停止。原生制造导出现在会用临时副本运行 KiCad CLI 重填铺铜、DRC、ERC 和导出，源板不会修改。自动布线、差分预检和厂商工艺仍需复核。报价为规则化估算。生成流程未通过原生 ERC、DRC、图板一致性或关键装配检查时只保留诊断草稿。
3D 预览是程序化近似：板框/铜层/丝印/焊盘/过孔与多层显隐、网络跨层高亮基于解析后的几何，器件外观按封装近似；
不含外壳干涉、热/EMC、SI/PI 或结构仿真，也不提供 JLCEDA 的完整编辑、DRC/DFM 与在线模型库能力。


## 0.10.0 新增质量门和知识库

- 生成流程回读最终工程，使用同一版本的原生 ERC、DRC 和图板一致性报告。错误、飞线、关键规则警告、排除项、规则禁用和检查不完整都会阻止交付。`strict: true` 会继续阻止全部警告。
- 新生成工程建立工程专属符号库、封装库及库表，避免临时 `tscircuit` 库在另一台机器上产生库缺失问题。
- `pcb_design_knowledge` 查询去耦、供电回流、过孔净距、连接器返修、差分阻抗、芯片脚序和 ERC 门禁。知识条目给出依据和边界，不替代具体器件数据手册、板厂 DFM 或整机安全评审。
- 旧的通用波形仿真页签改为“电气测试”。直流压降结果按实际同网铜路径计算，受限 SPICE 仍要求厂商模型和明确端子绑定。
