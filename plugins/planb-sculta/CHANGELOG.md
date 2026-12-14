# 变更记录（planb-sculta）

## 0.1.0 — 2026-12-11

首个版本。

### 新增

- 三个宿主工具：sculta_spec（取管道语法）、sculta_model（执行并导出 stl/glb/step/obj/3mf/png/svg）、sculta_lint（lint --json）
- 斜杠命令 /sculta，插入示意级建模指令模板
- 产物落在 <workspace>/sculta/<name>/，同时返回 deliverables 供右侧 3D 预览打开
- 验收脚本 benchmark/verify/verify-sculta.mjs：9 项断言，含两次导出 STL 字节一致
- 配套：应用仓库新增 .sculta 文件在右侧 3D 预览中转 STEP 显示

### 说明

- 上游为 GPL-3.0-or-later，仅以子进程调用，不打包、不链接（见 NOTICE.md）
- 多面体内核：产物为示意级几何，不用于制造交付
- 原生 0.4.6 的 spec 输出仍为 Forma-Pipe，验收脚本兼容两种命名
