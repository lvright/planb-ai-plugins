# Bob 示意建模与渲染（planb-bob）

把 [Bob](https://github.com/bndrwe/bob)——面向 AI 代理的单文件 3D 建模与路径追踪引擎——作为**外部工具**接进 iuniva：
用 `.pipe` 管道脚本快速生成示意级网格模型，导出 GLB / STL / OBJ，渲染 PNG / GIF，并返回水密、体积、包围盒等自检结果。

| 项 | 值 |
| --- | --- |
| 版本 | 0.2.0 |
| 宿主 | iuniva ≥ 0.2.0 |
| 依赖 | 无（已内置 Bob 1.3.1：macOS arm64/x64、Windows x64、Linux x64） |
| 工具 | `bob_spec` / `bob_model` / `bob_inspect` |
| 命令 | /bob |
| 许可证边界 | 上游为 MIT；本插件经子进程调用随包原样分发的 Bob（见 NOTICE.md 与 native/bob/LICENSE），不静态链接 |

本插件替代原 Sculta 示意建模插件（planb-sculta）。

## 1. 什么时候用它

适合：

- 想快速看一个形状，不做精确建模；
- 给装配 / 工装 / 包装做占位几何；
- 需要带灯光、材质与相机渲染图的草模（CPU 路径追踪）；
- 需要毫秒级建模、并让代理按水密 / 体积 / 包围盒自检结果自行修正。

不适合：

- 制造交付（公差、解析曲面、GD&T）——仍走 cadquery_generate / drawing_reconstruct；
- 需要 STEP / 3MF / SVG 的场合——Bob 只导出 GLB / STL / OBJ 与 PNG / GIF / Y4M 渲染；
- 需要 NURBS、unwrap、remesh、decimate、bisect 等 Sculta 专有能力（Bob 尚未实现）。

实测边界：Bob 输出多面体网格，零件的封闭性、通孔数、分离体数与体积都会在生成结果中返回；
渲染走 CPU 路径追踪，复杂场景与高采样可能较慢。插件与文档都按「示意级」标注，不夸大。

## 2. 安装

### 2.1 装插件

设置 → 插件 → 添加插件 → 本地文件夹，选择本目录；或安装市场包后重启应用。

### 2.2 内置 Bob 可执行文件

插件已内置 Bob 1.3.1 的官方原生程序，装好插件即可用，不需要另行下载，也不需要 Docker 或 WSL：

| 平台 | 内置文件 |
| --- | --- |
| macOS Apple Silicon | native/bob/darwin-arm64/bob |
| macOS Intel | native/bob/darwin-x64/bob |
| Windows x64 | native/bob/win32-x64/bob.exe（另有 bob-noavx.exe 备用） |
| Linux x64 | native/bob/linux-x64/bob（另有 bob-noavx 备用） |

内置文件原样来自 https://github.com/bndrwe/bob/releases/tag/v1.3.1 ，SHA-256 见 native/bob/SHA256SUMS，许可证见 native/bob/LICENSE，来源说明见 native/bob/README.md。
Linux ARM64 等未内置的平台，仍可按上游说明自行安装 Bob，然后在插件配置里填写路径。

查找顺序：插件配置「可执行文件」→ 环境变量 PLANB_BOB_BIN → 内置 Bob → PATH（含 ~/.local/bin）。
内置文件按当前平台 / 架构选取；主版本无法运行（例如老 CPU 不支持 AVX2）时改用 noavx 版本。

### 2.3 配置

设置 → 插件 → Bob 建模与渲染：

| 字段 | 说明 |
| --- | --- |
| 可执行文件 | 可选。留空则依次尝试环境变量 PLANB_BOB_BIN、内置 Bob 与 PATH（含 ~/.local/bin）；填写时优先使用指定的绝对路径 |
| 单次执行超时 | 默认 180 s；CPU 路径追踪渲染较慢时可调高，只导出模型通常不到 1 秒 |

## 3. 使用

输入框输入 /bob 会插入指令模板（写明示意级、不用于制造）。也可以直接说：
「用 bob 建一个 60×40×10 mm 的板，中间 Ø20 通孔」。

Bob 按米建模、Z 向上、角度用度：60 mm 在脚本里写成 0.06。示例脚本：

    plate = box(0.06, 0.04, 0.01)
      | cut(cyl(0.01, 0.02, segs=32))
    camera((0.12, -0.14, 0.09), (0, 0, 0), fov=34)
    render(size=(1280, 720), spp=64)

### 3.1 工具

| 工具 | 作用 | 关键参数 |
| --- | --- | --- |
| bob_spec | 取管道语言参考（建模前先调） | topic：materials / scene / anim / sculta / cli / all |
| bob_model | 执行脚本并导出 / 渲染，返回几何自检 | script、name、formats（默认 glb/stl/png）、preview、scene |
| bob_inspect | 检查导出的 STL / OBJ 网格 | file（工作区相对路径） |

`bob_model` 返回的几何自检包含每个零件的封闭性、通孔数、分离体数、体积、包围盒与材质，
以及 Bob 给出的警告；有未封闭零件或「需修正」提示时应修改脚本重跑。
`preview=true` 时按 Bob 的快速预览渲染（400 像素宽、8 采样），适合反复看形；成品渲染按脚本里的 `render(...)` 质量设置。

### 3.2 产物

    <workspace>/bob/<name>/
      模型.pipe   源脚本，可重跑、可复核
      模型.glb / 模型.stl / 模型.obj / 模型.png / 模型.gif

未指定名称时默认目录名为「示意模型」，产物默认使用中文主文件名「模型」。插件返回 deliverables，右侧 3D 预览可直接打开 STL / GLB；
`.pipe` 脚本本身也能在预览里打开——宿主先用 Bob 把脚本导出为临时 GLB，再交给现有 GLB 查看器。

## 4. 验证

    node benchmark/verify/verify-bob.mjs
    # 或
    pnpm run verify:bob

12 项断言：内置六平台文件哈希、配置留空时使用内置 Bob、三工具注册、语法参考、四格式导出非空（stl/glb/obj/png）、GLB/PNG 文件头、
同一脚本两次导出 STL 字节一致、错误脚本回传行列信息且无交付物、空脚本报错且无交付物、
交付物落在工作区内、bob_inspect 返回结构化结果（封闭且 1 个通孔）。
连内置 Bob 也找不到时退出码 2，与 iuniva 其它 verify-* 一致。

## 5. 已知限制

- 多面体内核，导出的是示意级网格，不是解析 B-rep；没有 STEP / 3MF / SVG 导出；
- 不支持导入编辑已有 STEP / STL；
- Bob 的管道语言与 Sculta-Pipe 兼容，但能力不是 Sculta 全集（无 NURBS、unwrap、remesh、decimate、bisect、group、pivot）；
- 渲染为 CPU 路径追踪，高分辨率 / 高采样 / 复杂场景耗时较长，受单次执行超时约束；
- Linux ARM64 等没有内置 Bob 的平台，需要自行安装并把路径告诉插件；
- 只负责生成、渲染与自检，产物不回流到制造链路。

## 6. 文件结构

    planb-bob/
      plugin.json           清单（含 configFields / market）
      package.json          npm 元数据
      host/index.js         三个工具的宿主实现（子进程调用 + 失败原样回传）
      client/index.js       斜杠命令 /bob
      native/bob/           内置 Bob 1.3.1 六平台原生程序、LICENSE、SHA256SUMS、来源 README
      benchmark/verify/     验收脚本
      README.md / RELEASE.md / CHANGELOG.md / NOTICE.md

## 7. 发布

见 RELEASE.md；版本记录见 CHANGELOG.md。
