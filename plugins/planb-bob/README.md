# Bob 示意建模与渲染（planb-bob）

把 [Bob](https://github.com/bndrwe/bob)——面向 AI 代理的单文件 3D 建模与路径追踪引擎——作为**外部工具**接进 iuniva：
用 `.pipe` 管道脚本快速生成示意级网格模型，导出 GLB / STL / OBJ，渲染 PNG / GIF，并返回水密、体积、包围盒等自检结果。

| 项 | 值 |
| --- | --- |
| 版本 | 0.1.0 |
| 宿主 | iuniva ≥ 0.2.0 |
| 依赖 | 用户自装的 `bob` 可执行文件（不随插件分发；macOS / Windows 经 Docker / WSL 运行） |
| 工具 | `bob_spec` / `bob_model` / `bob_inspect` |
| 命令 | /bob |
| 许可证边界 | 上游为 MIT；本插件只以子进程调用，不打包、不链接，见 NOTICE.md |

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

### 2.2 装 Bob 可执行文件

插件不下载、不打包上游二进制。官方安装方式：

Linux / macOS：

    curl -fsSL https://raw.githubusercontent.com/bndrwe/bob/main/tools/install.sh | sh

Windows（PowerShell）：

    irm https://raw.githubusercontent.com/bndrwe/bob/main/tools/install.ps1 | iex

Bob 的发行二进制是 Linux x86-64 单文件：Linux 直接原生运行；macOS 由安装脚本通过 Docker 运行（驱动 Docker Desktop / OrbStack / Colima，Apple Silicon 走 QEMU，不要启用 Rosetta 模拟）；Windows 通过 WSL 运行。也可以从 Releases 手动下载 `bob-linux-x86_64` 放进 PATH。

### 2.3 配置

设置 → 插件 → Bob 建模与渲染：

| 字段 | 说明 |
| --- | --- |
| 可执行文件 | 绝对路径；留空则依次尝试环境变量 PLANB_BOB_BIN 与 PATH（含 ~/.local/bin）中的 bob |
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

10 项断言：三工具注册、语法参考、四格式导出非空（stl/glb/obj/png）、GLB/PNG 文件头、
同一脚本两次导出 STL 字节一致、错误脚本回传行列信息且无交付物、空脚本报错且无交付物、
交付物落在工作区内、bob_inspect 返回结构化结果（封闭且 1 个通孔）。
找不到 bob 时退出码 2（缺依赖），与 iuniva 其它 verify-* 一致。

## 5. 已知限制

- 多面体内核，导出的是示意级网格，不是解析 B-rep；没有 STEP / 3MF / SVG 导出；
- 不支持导入编辑已有 STEP / STL；
- Bob 的管道语言与 Sculta-Pipe 兼容，但能力不是 Sculta 全集（无 NURBS、unwrap、remesh、decimate、bisect、group、pivot）；
- 渲染为 CPU 路径追踪，高分辨率 / 高采样 / 复杂场景耗时较长，受单次执行超时约束；
- macOS / Windows 需要 Docker / WSL 提供 Linux 运行环境，Apple Silicon 上不要启用 Docker 的 Rosetta 模拟；
- 只负责生成、渲染与自检，产物不回流到制造链路。

## 6. 文件结构

    planb-bob/
      plugin.json           清单（含 configFields / market）
      package.json          npm 元数据
      host/index.js         三个工具的宿主实现（子进程调用 + 失败原样回传）
      client/index.js       斜杠命令 /bob
      benchmark/verify/     验收脚本
      README.md / RELEASE.md / CHANGELOG.md / NOTICE.md

## 7. 发布

见 RELEASE.md；版本记录见 CHANGELOG.md。
