# Sculta 示意建模（planb-sculta）

把 [Sculta](https://github.com/wrong-nebula/sculta)（原名 Forma）——纯 Rust 无头建模引擎——作为**外部工具**接进 iuniva：
用管道语言快速生成示意级网格模型，导出 STL / GLB / STEP / PNG，并在右侧 3D 预览里直接查看。

| 项 | 值 |
| --- | --- |
| 版本 | 0.1.0 |
| 宿主 | iuniva ≥ 0.2.0 |
| 依赖 | 用户自装的 `sculta` 可执行文件（不随插件分发） |
| 工具 | `sculta_spec` / `sculta_model` / `sculta_lint` |
| 命令 | /sculta |
| 许可证边界 | 上游为 GPL-3.0-or-later；本插件只以子进程调用，不打包、不链接，见 NOTICE.md |

## 1. 什么时候用它

适合：

- 想快速看一个形状，不做精确建模；
- 给装配 / 工装 / 包装做占位几何；
- 需要毫秒级出图的探索过程。

不适合：

- 制造交付（公差、解析曲面、GD&T）——仍走 cadquery_generate / drawing_reconstruct；
- 编辑已有 STEP（Sculta 面向从零生成，不能导入）。

实测边界：box + 圆柱孔的 STEP 导出保留解析面（6 平面 + 1 圆柱，体积与解析值一致）；
倒角 / 抽壳 / 细分曲面的件未验证，可能退化成面片。插件与文档都按「示意级」标注，不夸大。

## 2. 安装

### 2.1 装插件

设置 → 插件 → 添加插件 → 本地文件夹，选择本目录；或安装市场包后重启应用。

### 2.2 装 Sculta 可执行文件

插件不下载、不打包上游二进制。

macOS（官方 Release 只有 Linux 包，需要源码构建）：

    git clone https://github.com/wrong-nebula/sculta
    cd sculta && cargo build --release -p forma-cli
    # 产物 target/release/forma，复制或改名为 sculta

Linux：直接用 Releases 里的原生包（https://github.com/wrong-nebula/sculta/releases）。

最省事（WASM 版，慢约 10 倍）：

    npm i -g sculta-3d    # 或 npx -y sculta-3d

### 2.3 配置

设置 → 插件 → Sculta 网格建模：

| 字段 | 说明 |
| --- | --- |
| 可执行文件 | 绝对路径；留空则依次探测 PLANB_SCULTA_BIN → PATH → 本机插件配置 |
| 允许回退到 npx | 本机没装时用 npx -y sculta-3d（首次联网） |
| 单次执行超时 | 默认 60 s |
| 默认单位 | mm（上游原生按米） |

## 3. 使用

输入框输入 /sculta 会插入指令模板（写明示意级、不用于制造）。也可以直接说：
「用 sculta 建一个 60×40×10 的板，中间 Ø20 通孔」。

### 3.1 工具

| 工具 | 作用 | 关键参数 |
| --- | --- | --- |
| sculta_spec | 取管道语言参考（建模前先调） | — |
| sculta_model | 执行脚本并导出 | script、name、formats（默认 stl/glb/png）、unit、strict |
| sculta_lint | 几何检查 | file（工作区相对路径的 .sculta） |

### 3.2 产物

    <workspace>/sculta/<name>/
      model.sculta   源脚本，可重跑、可复核
      model.stl / model.glb / model.step / model.png / model.svg

插件返回 deliverables，右侧 3D 预览可直接打开 STL / GLB / STEP；
.sculta 脚本本身也能在预览里打开——宿主先转 STEP 再走 OCCT 网格化。

## 4. 验证

    node benchmark/verify/verify-sculta.mjs

9 项断言：三工具注册、语法参考、四格式导出非空、STEP 文件头、同一脚本两次导出 STL 字节一致、
空脚本报错且无交付物、交付物落在工作区内、lint 返回结构化结果。
找不到 sculta 时退出码 2（缺依赖），与 iuniva 其它 verify-* 一致。

## 5. 已知限制

- 多面体内核，导出 STEP 的曲面是面片化近似；
- 不支持导入编辑已有 STEP；
- 原生 0.4.6 的 spec 输出仍写作 Forma-Pipe（上游改名未同步），验收脚本对两种命名都兼容；
- 只负责生成 + 校验，产物不回流到制造链路。

## 6. 文件结构

    planb-sculta/
      plugin.json           清单（含 configFields / market）
      package.json          npm 元数据
      host/index.js         三个工具的宿主实现（子进程调用 + 失败原样回传）
      client/index.js       斜杠命令 /sculta
      benchmark/verify/     验收脚本
      README.md / RELEASE.md / CHANGELOG.md / NOTICE.md

## 7. 发布

见 RELEASE.md；版本记录见 CHANGELOG.md。
