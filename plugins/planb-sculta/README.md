# Sculta 结构建模与分析（planb-sculta）

把 [Sculta](https://github.com/wrong-nebula/sculta)（原名 Forma）作为外部工具接入 iUniva，用于快速结构方案、机械特征探索和装配关系检查。
插件不携带 Sculta 二进制，只通过子进程调用用户本机安装的程序。

| 项目 | 值 |
| --- | --- |
| 版本 | 0.2.0 |
| 工具 | `sculta_spec` / `sculta_model` / `sculta_lint` / `sculta_inspect` |
| 命令 | `/sculta` |
| 默认单位 | mm |
| 产物 | STEP / GLB / STL / OBJ / 3MF / PNG / SVG |
| 上游许可 | GPL-3.0-or-later，见 `NOTICE.md` |

## 定位

Sculta 适合快速看结构形状、比较孔位与壁厚、放置装配占位件、检查零件之间的贴合或干涉。它的 STEP 导出在简单平面和圆柱孔上可以保留解析面，复杂变形或网格导入结果仍可能退化为面片。

以下任务继续使用其它插件：

- 产品外观、材质、灯光、路径追踪和装配动画使用 `planb-bob`
- 公差、制造级精确 STEP、工程图纸和图纸还原使用 `planb-cadquery` 与 `planb-cad-convert`
- Sculta 结果没有经过材料、加工、公差和工程图纸校核，不能直接用于制造交付

## 安装

1. 在 iUniva 中打开「设置 → 插件 → 添加插件」，安装 `planb-sculta`
2. 从 [Sculta Releases](https://github.com/wrong-nebula/sculta/releases) 安装当前平台的可执行文件
3. 留空插件配置时，宿主按「插件配置 → `PLANB_SCULTA_BIN` → PATH 中的 `sculta` 或 `forma`」查找
4. 如果没有放入 PATH，在「设置 → 插件 → Sculta 结构建模与分析」填写可执行文件绝对路径

插件不会自动联网下载引擎。macOS、Windows 和 Linux 的 Release 资产以 Sculta 上游页面为准。

## 使用

输入框输入 `/sculta` 会插入结构探索模板。也可以直接描述「用 Sculta 建一个 60×40×10 mm 的板，中间有 Ø20 通孔」。代理应先调用 `sculta_spec`，再生成脚本并调用 `sculta_model`。

### 工具

| 工具 | 用途 |
| --- | --- |
| `sculta_spec` | 读取管道语言参考，可查询 `deform`、`curves`、`uv`、`remesh`、`scene`、`stdlib`、`limits` |
| `sculta_model` | 生成结构方案并导出文件，默认 STEP、GLB、PNG，可选 STL、OBJ、3MF、SVG |
| `sculta_lint` | 检查 `.sculta` 脚本的封闭性、实体干涉和装配接触关系 |
| `sculta_inspect` | 分析 GLB、GLTF、STL、OBJ 或 3MF 的外形、平面、圆柱孔、壁厚和网格封闭性 |

`sculta_model` 的 `scene=true` 会导出全部命名零件。生成目录为当前会话工作区内的 `sculta/<名称>/`，文件使用中文主文件名：

```text
sculta/<名称>/
  模型.sculta
  模型.step
  模型.glb
  模型.png
```

宿主会拒绝空脚本、未知格式、工作区外路径、指向工作区外的符号链接和脚本中的外部文件加载。生成失败时不会把部分文件当作成功交付。

## 验证

```bash
PLANB_SCULTA_BIN=/path/to/sculta node benchmark/verify/verify-sculta.mjs
```

验收覆盖客户端命令、四个宿主工具、STEP 解析面、GLB/PNG、多格式导出、确定性、网格特征、装配接触、实体干涉、错误输入、工作区边界、符号链接、外部文件加载拦截和卸载清理，共 31 项检查。

## 限制

- Sculta 是快速结构探索工具，不是完整的参数化制造 CAD
- 复杂曲面、变形或网格导入的 STEP 结果可能是面片近似
- `sculta_inspect` 给出网格特征估算，不能代替尺寸检验、公差分析或加工判定
- 引擎由用户自行安装，插件不打包、不修改、不链接 Sculta 二进制
