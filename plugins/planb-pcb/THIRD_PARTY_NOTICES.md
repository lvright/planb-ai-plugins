# THIRD_PARTY NOTICES · planb-pcb

本插件在宿主侧内置一个构建期打包的 tscircuit 引擎（`host/engine/tscircuit.bundle.cjs.gz`），用于把电路代码转成
circuit-json 并自动布线，再转换为 KiCad 原生文件。引擎包包含以下 MIT 许可项目的代码，版权归各自作者所有：

- tscircuit / @tscircuit/eval / @tscircuit/autorouter / tscircuit core — MIT License — https://github.com/tscircuit/tscircuit
- circuit-json-to-kicad — MIT License — https://github.com/tscircuit/circuit-json-to-kicad
- circuit-json / 相关 tscircuit 工具链包 — MIT License
- circuit-json-to-gerber / circuit-json-to-bom-csv / circuit-json-to-pnp-csv / circuit-json-to-step — MIT License

## 立创EDA 专业版 eprj3 构建器（内置源码）

- easyeda-eprj3-skill — MIT License — https://github.com/easyeda/easyeda-eprj3-skill

以固定提交内置在 `host/eprj3/vendor/`（`scripts/`、`templates/`、`LICENSE`；版本与提交记录在
`host/eprj3/vendor/UPSTREAM.json`），由 `host/eprj3/write.js` 以子进程调用，**未修改上游源码**；
许可文本见 `host/eprj3/vendor/LICENSE`。更新：`node scripts/sync-eprj3-vendor.mjs --ref <提交>`，
同步后重跑 `pnpm run verify:pcb`。

客户端 3D 视图使用 Three.js：

- three — MIT License — https://github.com/mrdoob/three.js

## 工作台图标

- lucide-react — ISC / MIT — https://github.com/lucide-icons/lucide

```text
ISC License

Copyright (c) for portions of Lucide are held by Cole Bemis 2013-2023 as part of Feather (MIT). All other copyright (c) for Lucide are held by Lucide Contributors 2025.

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.

---

The MIT License (MIT) (for portions derived from Feather)

Copyright (c) 2013-2023 Cole Bemis

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## 运行时可选下载

- FreeRouting CLI — GPL-3.0 — https://github.com/freerouting/freerouting

FreeRouting 以两种方式提供：安装包内置对应平台 CLI（`native/freerouting/`，离线可用），
未内置的平台首次使用时从官方 GitHub Release 下载到本机缓存目录（约 23MB），由独立进程调用。
GPL-3.0 源码可从上游仓库获取，许可文本见 `native/freerouting/LICENSE`。

## KiCad 便携运行时

KiCad CLI 不是独立可执行文件。启用原生 ERC、DRC、铺铜重填和制造导出时，需要与 `kicad-cli` 同目录的动态库、KiCad 资源和平台依赖。为控制插件包大小，KiCad 运行时不默认随通用插件包分发。插件支持把完整运行时放入 `native/kicad/<平台>-<架构>/`，或放入 `PLANB_HOME/tools/kicad/<版本>/<平台>-<架构>/`、`PLANB_HOME/cache/kicad/<版本>/<平台>-<架构>/`，并由 `runtime.json` 声明入口、版本、平台、架构和 SHA-256。

KiCad 采用 GPL-3.0-or-later。运行时的分发者必须保留 KiCad 上游许可证、版权声明和源码获取方式。官方源码与发布包见 `https://gitlab.com/kicad/code/kicad` 和 `https://github.com/KiCad/kicad-source-mirror/releases`。`native/kicad/README.md` 与 `scripts/prepare-kicad-runtime.mjs` 说明了完整运行时的目录格式和准备方式。当前开发副本没有提交 KiCad 二进制或运行时资产。

完整许可文本可在对应 npm 包与仓库中获取；本项目只以构建产物（单文件 bundle）形式分发，未修改上游源码。

引擎重打包（维护者）：`node scripts/build-engine.mjs`（需要网络安装 tscircuit 依赖，产物为 host/engine/tscircuit.bundle.cjs.gz）。

## 电路仿真

- ngspice-47 — GPL（许可文本见 `native/ngspice/LICENSE`）— https://ngspice.sourceforge.io/

安装包内置 macOS arm64 的 ngspice CLI（`native/ngspice/darwin-arm64/ngspice`），由构建期从上游源码编译，
关闭 X11 / readline / FFTW / KLU / OpenMP，仅保留命令行批处理能力；其他平台优先使用系统 PATH 中的 ngspice，
也可用 `PLANB_NGSPICE` 指定可执行文件。上游源码可从 ngspice 官网获取；本插件未修改其源码。
