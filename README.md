# planb-ai-plugins

iuniva 第一方插件单仓库。应用仓库是 [planb-ai](https://github.com/lvright/planb-ai)，本仓库保存可发布的插件源码；
每个插件独立打 tag、独立发 Release，市场索引只登记仓库与版本。

## 发布

```bash
# 只改一个插件目录
git tag planb-erp-v1.20.0
git push origin planb-erp-v1.20.0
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

发布前先同步 `plugin.json` / `package.json` 版本，并把应用仓库的插件开发副本
（`planb-ai/plugins/planb/<id>/`）同步到本仓库 `plugins/<id>/`；两边内容以应用仓库为准。

## 市场

索引仓库：https://github.com/lvright/planb-ai-market

`planb-ai-market/plugins.json` 只需要登记本仓库：

```json
{
  "plugins": [
    { "repo": "lvright/planb-ai-plugins" }
  ]
}
```

市场 Action 会读取本仓库的所有 Release，按 `market-entry.json` 的 id 聚合各插件版本历史。

## 目录

```text
plugins/
  planb-cad-convert/       2D ↔ 3D 图纸转换
  planb-cadquery/          自然语言 CADQuery 建模与图纸集流水线
  planb-context/           上下文会话视图
  planb-erp/               AI MOM 制造运营管理系统
  planb-hardware-mold/     五金冷冲压模具工程
  planb-image-cad/         图片 → 草图特征
  planb-injection-mold/    注塑模具工程
  planb-knowledge-base/    本地知识库 RAG
  planb-office/            Word / Excel / PowerPoint 读写
  planb-pack-print/        包装印刷与刀模
  planb-pcb/               PCB 工程（KiCad / 立创EDA .eprj3）
  planb-plc/               PLC 梯形图与离线仿真
  planb-sculta/            Sculta 无头建模引擎接入
  planb-team/              团队会话视图
  planb-trajectory/        轨迹会话视图
  planb-voice-input/       本机 Whisper 语音输入
scripts/build-market-entry.mjs
.github/workflows/release.yml
```

## 第三方代码

- `planb-pcb/host/eprj3/vendor`：立创EDA 官方 eprj3 构建器（MIT，固定提交，见 `UPSTREAM.json` 与 `THIRD_PARTY_NOTICES.md`），由 `scripts/sync-eprj3-vendor.mjs` 同步；
- `planb-pcb/native`：ngspice 与 FreeRouting 的可执行文件，许可见各自目录下的 LICENSE。
