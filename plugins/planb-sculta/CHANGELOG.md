# 变更记录（planb-sculta）

## 0.2.0 — 2026-12-27

### 新增

- 恢复 Sculta 结构建模与分析插件，并与 Bob、CADQuery 的任务边界分开
- 增加 `sculta_inspect`，返回网格外形、平面、圆柱孔、壁厚和封闭性特征
- `sculta_lint` 增加装配接触与实体干涉检查
- `sculta_model` 默认按毫米生成 STEP、GLB、PNG，支持 STL、OBJ、3MF、SVG 和 `scene=true`
- 所有产物改用中文主文件名，增加工作区和符号链接边界校验
- 增加 31 项端到端验收，覆盖结构、格式、安全和卸载路径

### 说明

- 插件只以外部进程调用 Sculta，不分发、不修改、不链接 Sculta 二进制
- 结果用于结构方案探索，不替代 CADQuery / OCCT 的制造级建模与工程图纸

## 0.1.0 — 2026-12-11

首个 Sculta 外部接入版本，已由 Bob 替代，后在 0.2.0 恢复为独立的结构探索插件。
