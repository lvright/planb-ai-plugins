# KiCad 便携运行时

此目录只存放按平台打包的完整 KiCad CLI 运行时，不存放单独的 `kicad-cli` 文件或占位文件。完整运行时需要同时包含 KiCad 的动态库、资源目录和平台依赖。插件安装包默认不携带运行时，避免三平台运行时超过插件包大小限制。插件首次启用时会按当前平台从 KiCad 官方发布页下载并校验便携运行时，用户无需单独安装 KiCad。

## 目录格式

按 `平台-架构` 建目录，例如 `darwin-arm64`、`darwin-x64`、`linux-x64`、`win32-x64`。目录内必须有 `runtime.json`，并包含以下字段：

```json
{
  "schema": "planb-pcb/kicad-runtime@1",
  "version": "9.0.0",
  "platform": "darwin",
  "arch": "arm64",
  "entry": "KiCad.app/Contents/MacOS/kicad-cli",
  "sha256": "官方运行时中 kicad-cli 文件的 SHA-256"
}
```

`entry` 必须指向当前目录内的可执行文件。macOS 运行时需要保留 `KiCad.app/Contents/Frameworks` 和 `KiCad.app/Contents/SharedSupport`。Linux 运行时需要保留 AppImage 解包后的 `usr/bin`、`usr/lib` 与 `usr/share/kicad`。Windows 运行时需要保留 `bin`、DLL 和 `share` 目录。

## 准备目录

维护者可以从 KiCad 官方发布包或已解包的便携目录生成运行时目录：

```bash
node plugins/planb/planb-pcb/scripts/prepare-kicad-runtime.mjs \
  --source /path/to/unpacked-kicad-runtime \
  --platform darwin-arm64 \
  --version 9.0.0
```

脚本只复制并校验已经准备好的目录，不下载 KiCad，也不修改系统安装。发布前应从 KiCad 官方仓库核对版本、平台、架构、许可证和发布包校验值。运行时可放到 `PLANB_HOME/tools/kicad/<版本>/<平台-架构>/`，或作为平台专用插件资产放在本目录。运行时管理器会优先读取插件内置目录，再读取 `PLANB_HOME/tools/kicad` 和 `PLANB_HOME/cache/kicad`。

KiCad 采用 GPL-3.0-or-later。随运行时分发时必须保留上游许可证、版权声明和对应源码获取方式，详见插件根目录的 `THIRD_PARTY_NOTICES.md`。
