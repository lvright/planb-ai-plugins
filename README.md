# fabbox-plugins

Fabbox 第一方插件单仓库。所有插件都在 `plugins/<id>/`，每个插件独立打 tag、独立发 Release。

## 发布

```bash
# 只改一个插件目录
git tag fabbox-cnc-sim-v3.0.1
git push origin fabbox-cnc-sim-v3.0.1
```

Tag 格式：

```text
<插件 id>-v<版本>
```

工作流会：

1. 根据 tag 找到 `plugins/<id>/`；
2. 校验 `plugin.json` 的 version；
3. 打包 `plugin-<version>.tgz`（排除 benchmark、缓存与 .git）；
4. 生成 `.sha256` 与 `market-entry.json`；
5. 创建 GitHub Release。

## 市场

索引仓库：https://github.com/lvright/fabbox-market

`fabbox-market/plugins.json` 只需要登记本仓库：

```json
{
  "plugins": [
    { "repo": "lvright/fabbox-plugins" }
  ]
}
```

市场 Action 会读取本仓库的所有 Release，按 `market-entry.json` 的 id 聚合各插件版本历史。

## 目录

```text
plugins/
  fabbox-sticky-notes/
  fabbox-trajectory/
  fabbox-context/
  fabbox-team/
  fabbox-cadquery/
  fabbox-cad-convert/
  fabbox-image-cad/
  fabbox-cnc-sim/
  fabbox-injection-mold/
  fabbox-hardware-mold/
  fabbox-office/
  fabbox-plc/
  fabbox-pcb/
  fabbox-knowledge-base/
  fabbox-voice-input/
scripts/build-market-entry.mjs
.github/workflows/release.yml
```

注塑模、五金模、CNC 与 CAD 转换依赖 `fabbox-cadquery`。
