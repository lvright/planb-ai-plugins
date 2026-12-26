# 变更记录（planb-bob）

## 0.2.0 — 2026-12-26

### 新增

- 随插件内置 Bob 1.3.1 官方原生程序：macOS arm64 / x64、Windows x64、Linux x64，后两者另带 no-AVX 备用版；装好插件即可用，无需另装 Bob，也不需要 Docker / WSL
- 查找顺序：插件配置 → 环境变量 PLANB_BOB_BIN → 内置 Bob → PATH；主版本无法运行时尝试 no-AVX 版本
- `.pipe` 文件预览也使用内置 Bob

### 更新

- 验收扩充到 12 项：内置六平台文件 SHA-256 校验、配置留空时使用内置 Bob
- 更新文档：去掉「macOS / Windows 需要 Docker / WSL」的旧说明，补上内置二进制来源与许可证

## 0.1.0 — 2026-12-20

首个版本，替代原 Sculta 示意建模插件（planb-sculta）。

### 新增

- 三个宿主工具：bob_spec（取管道语法）、bob_model（执行脚本并导出 glb/stl/obj/png/gif，返回水密/体积/包围盒与警告）、bob_inspect（检查导出的 STL/OBJ 网格）
- 斜杠命令 /bob，插入示意级建模指令模板
- 产物落在 <workspace>/bob/<name>/，同时返回 deliverables 供右侧 3D 预览打开
- 验收脚本 benchmark/verify/verify-bob.mjs：10 项断言，含两次导出 STL 字节一致与错误脚本回传行列信息
- 配套：应用仓库新增 .pipe 文件在右侧 3D 预览中经宿主调用 Bob 导出 GLB 显示

### 说明

- 上游为 MIT，仅以子进程调用，不打包、不链接（见 NOTICE.md）
- 多面体网格内核：产物为示意级几何，不用于制造交付；导出格式仅 GLB / STL / OBJ 与 PNG / GIF 渲染
- Bob 按米建模、Z 向上、角度用度；不提供 Sculta 的 STEP / 3MF / SVG 导出
