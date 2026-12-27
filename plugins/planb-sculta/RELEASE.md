# 发布说明（planb-sculta）

## 版本策略

修改 `plugin.json` 与 `package.json` 时保持版本一致。工具名、参数和产物路径的破坏性变化升次版本号，并同步更新 `CHANGELOG.md`。

## 发布前检查

```bash
PLANB_SCULTA_BIN=/path/to/sculta node benchmark/verify/verify-sculta.mjs
```

验收必须在有 Sculta 原生二进制的环境中通过。插件包不包含二进制、模型产物、缓存或本机绝对路径。

## 发布到 planb-ai-plugins

```bash
cp -R /path/to/planb-ai/plugins/planb/planb-sculta plugins/planb-sculta
git add plugins/planb-sculta
git commit -m "Release planb-sculta v0.2.0"
git push origin main
git tag planb-sculta-v0.2.0
git push origin planb-sculta-v0.2.0
```

Release 工作流会生成 `plugin-0.2.0.tgz`、校验文件和 `market-entry.json`。市场索引只读取 Release 产物，不读取应用仓库源码。

## 许可证边界

插件以外部进程调用 Sculta，不携带 Sculta 源码或二进制。上游 Sculta 使用 GPL-3.0-or-later，详见 `NOTICE.md`。
