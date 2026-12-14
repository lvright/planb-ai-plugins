# planb-pcb · PCB 工程

把 KiCad 原生工程（`.kicad_pro` / `.kicad_sch` / `.kicad_pcb`）与立创EDA 专业版 `.eprj3` 工程接进 iuniva：工作区里点击这些文件，右侧预览面板
打开 PCB 工作台（PCB 布局 / 原理图 / **3D** / 层叠 / BOM / 网络 / 检查 / 报价）。
对话工具用 **tscircuit 引擎**从电路描述生成真实连接与自动布线的原生工程；页面不显示工程路径与工作区。

契约与数据模型见 `docs/插件开发/PCB工程插件.md`。

## 安装

1. `pnpm run build`（仓库根）后，`node apps/server/scripts/plugins/sync-planb-cad-plugins.mjs --sync` 同步宿主副本
   （插件已列入同步清单）；
2. 或设置 → 插件 → 添加插件 → 本地文件夹，选择 `plugins/planb/planb-pcb`；
3. 启用后对话工具前缀 `pcb_`；工作区里的 `.kicad_*` / `.eprj3` 文件点击即打开右侧预览。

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
（包含自动布线 `pcb_trace`）→ KiCad 三件套。器件没给 `pcbX/pcbY` 时按网表关系做谱排序自动布局
（相连器件尽量相邻），并按器件尺寸留边、检查封装是否超出板框；支持 2/4/6/8 层板，重新布线会用到内层。
器件类型覆盖电阻/电容/电感/二极管/LED/保险丝/排针/按键/开关/电池/晶振/电位器/三极管/MOS/运放/测试点/芯片（需 pins）/连接器（USB、JST 等）。
生成后会校验：器件是否真的创建成功、是否有封装/焊盘、引脚选择器是否有效、自动布线是否被跳过——有问题直接报错而不是悄悄简化；两脚器件缺封装会自动用 0603/sod123 等默认封装。连接器默认按 pinN 连线，想用 VBUS/GND 等名字要传 `pinLabels`。板面偏空时会提示，传 `compactLayout: true` 可重新紧凑排列。布线后可再用 `pcb_route` 优化，`compare: true` 会用两组参数跑分取最优；新布线连通性不如原布线时会保留原布线。引擎在构建期打包成 `host/engine/tscircuit.bundle.cjs.gz`，
运行时解压加载，不在用户机器上装 npm 包；首次调用约 1–2 秒解压加载，tscircuit 评估约 5–10 秒。

## 立创EDA 工程（.eprj3）读写

`.eprj3` 是立创EDA 专业版的文件夹工程：索引文件 + `sch/<原理图>/<页>.esch2` + `pcb/<PCB>.epcb2`，
每条记录是「外层 JSON || 内层 JSON」加 `|` 换行，坐标用 mil（原理图是 10 mil）且 y 轴向上。
本插件内置官方构建器（`host/eprj3/vendor`，MIT，固定提交，见 `THIRD_PARTY_NOTICES.md`），**不需要安装立创EDA 桌面客户端**：

- **读**：`.eprj3`（或工程里的 `.esch2` / `.epcb2`）点击即打开工作台；扫描、`pcb_project_inspect`、BOM、网络表、检查、报价与 KiCad 工程共用同一套模型。
- **写**：`pcb_eprj3_export` 把含 `circuit.json` 的 tscircuit 工程转成 `.eprj3`：原理图按网格摆放器件、每个引脚拉一段带网络名的短导线（同名网络按标签相连）；PCB 沿用 tscircuit 的器件坐标，走线/过孔优先取工程里 `.kicad_pcb` 的回灌结果（`pcb_route` 只写 KiCad 文件），没有时才用 `circuit.json` 的原始自动布线。产物在 `pcb/eprj3/<名字>/`。
- **同网络合并**：tscircuit 常把一个物理网络拆成多条两两相连的 trace，导出前会按端口并查集合并，避免同一网络在原理图/PCB 上出现多个名字。
- **DRC 选项**：默认 DRC 有 error 就不导出；外部回灌走线确有间距问题时传 `allowDrc: true`，报告会列出每条 DRC 发现并标注“投板前必须修正”。
- **校验**：生成后跑官方格式校验（validate）、lint、DRC 与原理图↔PCB 网表比对，结果写进 `<名字>-eprj3.md`。
- **边界**：原理图是自动生成的网格 + 网络标签，不是手工绘制的漂亮图；DRC 是官方构建器的本地简化规则（默认按 0.15 mm 走线/6 mil 间距校准），不等于厂商 DFM；投板前仍要在立创EDA 里复核层叠、孔位与制造文件。

维护：`node plugins/planb/planb-pcb/scripts/sync-eprj3-vendor.mjs --ref <提交>` 更新内置构建器（默认按 `UPSTREAM.json` 记录提交拉取），同步后重跑 `pnpm run verify:pcb`。

## 电路仿真（可选）

页面「仿真」页签内置 ngspice（macOS arm64 随插件分发，其他平台用系统 ngspice 或 `PLANB_NGSPICE`），
对 PlanB 生成的工程（含 `circuit.json`）做原理图级 SPICE 仿真：

- 分析：工作点、瞬态、AC 扫描、DC 扫描；激励源支持直流/AC、正弦、脉冲，端子写 `U1.VIN` 或节点名
- 默认激励源是 5V 脉冲（0↔5V、1kHz），并优先落在可仿真的无源器件端子上；切换工程会重置默认源。直流源 + 瞬态只会得到平直线，页面会提示改用脉冲/正弦或 AC/DC 扫描
- 芯片、连接器、按键没有 SPICE 模型时会被跳过，仿真只覆盖无源片段；要仿真完整电路需先导入厂商 `.lib/.subckt` 并绑定器件
- 支持器件：电阻 / 电容 / 电感 / 二极管 / LED / 保险丝；芯片、连接器、按键没有 SPICE 模型时会被列出并跳过
- **厂商模型导入**：页面可直接导入 `.lib/.mod/.subckt`，解析子电路并把芯片/连接器绑定到子电路（按引脚顺序映射）后再仿真；`pcb_sim_model_import` 工具也支持从工作区导入
- **波形交互**：AC 幅值/相位切换、鼠标游标读数（点击固定）、导出 CSV
- **响应式布局**：宽容器左右分栏，窄窗口自动改为上下堆叠
- 产物：`sim/netlist.cir`、`sim/report.md`、`sim/sim-result.raw`、`sim/ngspice.log`、`sim/models/`
- 边界：只做原理图级 SPICE，不做 PCB 走线寄生、SI/PI/EMC、热仿真；IC 需要厂商子电路模型，绑定按引脚顺序映射，不保证与厂商封装引脚定义一致（需人工核对）

## 立创元件库（可选）

器件库放在运行时 `PLANB_HOME` 下（开发环境是 `.planb-dsh-runtime/home/plugins/planb-pcb/data/parts`，
正式安装版是 `~/.planb-dsh/...`），导入一次后跨启动复用；导出的 KiCad 库在 `<库目录>/kicad/`。
可用环境变量 `PLANB_PARTS_DIR` 覆盖到工作区/共享盘。

`pcb_part_search` 按型号/料号搜索立创商城元件，`pcb_part_import` 导入本地器件库（名称/封装/品牌/价格/库存 +
EasyEDA 符号/封装原始数据）；网络不可用时给 `files` 传立创EDA 导出的元件 JSON 文件（文件/文件夹均可）离线导入。生成 PCB 时给器件写 `lcscId`（如 `"lcscId": "C25744"`），会自动套用封装并输出
`bom-lcsc.csv` 与 README 料号表。`pcb_part_export` 可把本地器件库导出为 KiCad 封装库
（`parts-kicad.pretty/*.kicad_mod`，EasyEDA 封装转焊盘/丝印/外框；`parts-kicad.kicad_sym`，EasyEDA 符号转矩形/引脚），供 KiCad 或立创EDA 导入。符号为简化转换（无引脚名/圆弧/多单元），建议在 KiCad 里复核。
数据来自嘉立创/立创公开接口，仅本地缓存，商用请遵守其条款。

## 重新布线（可选）

内置自动布线来自 tscircuit；如果对走线质量不满意，可用 `pcb_route` 工具（或生成时传 `router: 'freerouting'`）：
导出 Specctra DSN → 开源优化布线器布线 → 把走线/过孔回灌到 `.kicad_pcb`，并做引脚连通性检查与线长/线宽统计。
DSN 规则按 0.25 mm 线宽 / 0.2 mm 间距、过孔铜环 0.8 mm 写出（过孔直径曾写成 0.4 mm，导致回灌铜与真实过孔重叠）；
工程里存在「不属于任何网络的焊盘」时（如 Type-C 的 CC 机械焊盘），布线器仍可能从旁边经过，DRC 会报 D001，需要在 EDA 里处理。
当前平台若已内置布线组件则离线可用（`native/freerouting/`）；未内置的平台首次使用会下载约 23MB（GPL-3.0）。
失败时保留原有走线。自动布线只处理几何连接，不做 ERC/DFM。
（布线器名称与许可见 THIRD_PARTY_NOTICES.md。）

## 制造文件导出（原型级）

`pcb_circuit_generate` 默认同时导出制造包到 `<工程目录>/fab/`：
Gerber/Excellon（`fab/gerber/`）、BOM CSV、坐标(PnP) CSV。
也可用 `pcb_fab_export` 重新导出；需要 CAD/结构用板级 STEP 时加 `step=true`（`<name>-board.step`，简化几何，**和预览 3D 页签不是同一套渲染**）。输出是原型级，投板前必须在 EDA/DFM 工具里复核。

## 3D 预览

预览页签新增「3D」：板体按板厚挤出，渲染顶层/底层走线、焊盘与钻孔、丝印线与位号；器件按类型程序化建模
（电阻/电容/电感/保险丝的本体+金属端子、LED/二极管、排针的壳体和金属针、IC 本体与引脚），不是简单包围盒。
支持拖拽旋转、滚轮缩放、等轴测/顶视/底视/适配，含阴影与地面；显示模式可在「成品外观」
（铜箔压在阻焊层下、带油墨噪点质感）与「铜层视图」（顶层红/底层蓝）之间切换。使用 Three.js（随客户端构建内联）。

## 工具

| 工具 | 作用 | 产物（`<工作区>/pcb/<工程名>/`） |
| --- | --- | --- |
| `pcb_circuit_generate` | tscircuit 电路 → 真实连接 + 自动布线 → 原生三件套 | `<名字>.kicad_pro`、`<名字>.kicad_pcb`、`<名字>.kicad_sch`、`circuit.json`、`README.md` |
| `pcb_project_generate` | 占位骨架（板框/层数/器件/分区/安装孔/网络，无电气连接） | 同上 + `README.md` |
| `pcb_eprj3_export` | circuit.json → 立创EDA 专业版 `.eprj3` 工程（原理图 + PCB + 走线），内置官方构建器 | `pcb/eprj3/<名字>/<名字>.eprj3`、`<名字>-eprj3.md` |
| `pcb_project_scan` | 扫描工作区 KiCad / eprj3 工程 | — |
| `pcb_project_inspect` | 解析工程（KiCad 或 .eprj3）并生成摘要 | `project.json`、`report.md` |
| `pcb_part_search` | 搜索立创商城/嘉立创元件（料号/型号/参数） | — |
| `pcb_part_import` | 导入立创元件到本地器件库：在线按料号拉取，或网络不可用时导入本地 EasyEDA JSON | 本地器件库 + `library.json` |
| `pcb_part_export` | 把本地器件库导出为 KiCad 元件库：封装 `.kicad_mod` + 符号 `.kicad_sym` | `parts-kicad.pretty/`、`parts-kicad.kicad_sym` |
| `pcb_bom_health` | 刷新 BOM 料号库存/价格，标出偏低/缺货并给同参数替代料 | `bom-health.md` |
| `pcb_simulate` | 内置 ngspice 电路仿真：工作点 / 瞬态 / AC / DC 扫描，出波形 | `sim/report.md`、`sim/netlist.cir` |
| `pcb_sim_model_import` | 导入厂商 SPICE 模型（.lib/.mod/.subckt）并解析子电路 | `sim/models/`、`sim/models.json` |
| `pcb_fab_export` | 导出制造包（Gerber/Excellon、BOM CSV、坐标 CSV、板级 STEP） | `fab/` 目录 |
| `pcb_bom` | BOM（分组 + DNP） | `bom.csv`、`bom.md` |
| `pcb_netlist` | 网络表 | `netlist.md` |
| `pcb_check` | 设计检查 | `checks.md`、`checks.json` |
| `pcb_quote` | 规则化报价 | `quote.md`、`quote.csv` |

## 生成工程

对话里说“生成一个 120×60mm、4 层的 PD 充电器 PCB，分 POWER/CONTROL 区”即可触发 `pcb_project_generate`：
写出 `.kicad_pro` / `.kicad_pcb` / `.kicad_sch` 三件套到 `pcb/<名字>/`，并附 README 说明假设。
生成的是**工程骨架**：占位封装、未布线、原理图未连网络；点击 `.kicad_pcb` 或 `.kicad_sch` 可在右侧预览，
正式设计需在 EDA 工具里补全封装、连线与规则检查。

## 权限说明

`plugin.json` 的权限按实际能力声明：`filesystem: write`（工程与报告写入工作区）、`network: true`（立创元件/库存接口）、
`shell: true`（调用内置 eprj3 构建器、ngspice、优化布线器等子进程）。宿主当前只把权限清单用于展示与审计，
**不做强制校验**；安装第三方插件前仍需确认来源与能力。

## 启用与重启

第一方宿主插件由 `pnpm run plugins:sync` 同步到运行时 home（`.planb-dsh-runtime/home/plugins/`），
不在源码目录直接加载。同步后必须重启 iuniva（`pnpm run restart:packaged` 或重新 `pnpm start`）才会加载；
重启后在 设置 → 插件 里确认「PCB 工程」已启用。

## 预览面板

点击工作区里的 `.kicad_pro` / `.kicad_pcb` / `.kicad_sch` / `.eprj3`：左侧画布显示 PCB 布局或原理图（层显隐、缩放平移、
适配、坐标与比例尺），右侧按视图显示概览/层叠/BOM/网络/检查/报价。开发期可用 `?mock=1` 在宿主不可用时加载夹具（仅界面联调）。

## 验收结果（2026-11-29）

- `node plugins/planb/planb-pcb/benchmark/verify/verify-pcb.mjs` 通过：夹具解析、6 个工具链、产物写入、目录形态；
- 10 个原生工程回归通过（含 88 器件 / 1874 图元的大板）；
- 宿主激活日志确认 6 个 `pcb_*` 工具与 `/pcb/api` 回环路由就绪；
- 预览在独立 Electron 验收台截图核验（见 `docs/插件开发/PCB工程插件.md` 第 9 节）。

## 验证

```bash
node plugins/planb/planb-pcb/benchmark/verify/verify-pcb.mjs
node plugins/planb/planb-pcb/scripts/build-client.mjs && node --check plugins/planb/planb-pcb/client/index.js
```

## 第三方许可

见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)：tscircuit 全家桶、circuit-json-to-kicad、Three.js 均为 MIT。

引擎重打包（维护者）：`node scripts/build-engine.mjs`（需网络）。

## 边界

不修改已有原生工程；生成目录为新增文件。没有 EDA 编辑器、Gerber/坐标文件导出与 DRC/ERC 全量校验（自动布线≠DRC 通过）；报价为规则化估算。本插件不是 OpenPE 本体。
