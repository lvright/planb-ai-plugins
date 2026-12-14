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

## 运行时可选下载

- FreeRouting CLI — GPL-3.0 — https://github.com/freerouting/freerouting

FreeRouting 以两种方式提供：安装包内置对应平台 CLI（`native/freerouting/`，离线可用），
未内置的平台首次使用时从官方 GitHub Release 下载到本机缓存目录（约 23MB），由独立进程调用。
GPL-3.0 源码可从上游仓库获取，许可文本见 `native/freerouting/LICENSE`。

完整许可文本可在对应 npm 包与仓库中获取；本项目只以构建产物（单文件 bundle）形式分发，未修改上游源码。

引擎重打包（维护者）：`node scripts/build-engine.mjs`（需要网络安装 tscircuit 依赖，产物为 host/engine/tscircuit.bundle.cjs.gz）。

## 电路仿真

- ngspice-47 — GPL（许可文本见 `native/ngspice/LICENSE`）— https://ngspice.sourceforge.io/

安装包内置 macOS arm64 的 ngspice CLI（`native/ngspice/darwin-arm64/ngspice`），由构建期从上游源码编译，
关闭 X11 / readline / FFTW / KLU / OpenMP，仅保留命令行批处理能力；其他平台优先使用系统 PATH 中的 ngspice，
也可用 `PLANB_NGSPICE` 指定可执行文件。上游源码可从 ngspice 官网获取；本插件未修改其源码。
