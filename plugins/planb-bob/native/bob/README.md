# 内置 Bob v1.3.1

本目录随 planb-bob 插件一起分发，安装插件后无需另行下载 Bob。
二进制来自 https://github.com/bndrwe/bob/releases/tag/v1.3.1 ，原样分发、未修改。
许可证为 MIT，全文见同目录 LICENSE；文件 SHA-256 见 SHA256SUMS。

| 内置路径 | 上游资产 | 适用平台 |
| --- | --- | --- |
| darwin-arm64/bob | bob-macos-arm64 | macOS，Apple Silicon |
| darwin-x64/bob | bob-macos-x86_64 | macOS，Intel |
| win32-x64/bob.exe | bob-windows-x86_64.exe | Windows x64（支持 AVX2） |
| win32-x64/bob-noavx.exe | bob-windows-x86_64-noavx.exe | Windows x64（无 AVX2） |
| linux-x64/bob | bob-linux-x86_64 | Linux x86-64（支持 AVX2） |
| linux-x64/bob-noavx | bob-linux-x86_64-noavx | Linux x86-64（无 AVX2） |

查找顺序：插件配置 bobPath → 环境变量 PLANB_BOB_BIN → 内置文件（先用主版本，主版本无法运行时再用 noavx）→ PATH。
Linux ARM64 等没有内置文件的平台，仍可自行安装 Bob 并把路径填到插件配置或 PLANB_BOB_BIN。

同目录 SHA256SUMS 是重命名后的本地校验清单；原始资产名与哈希的对应关系见上表，哈希与上游 v1.3.1 的 SHA256SUMS 一致。
