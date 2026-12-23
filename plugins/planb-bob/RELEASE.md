# 发布说明（planb-bob）

本文件面向维护者：如何把本插件提交到 planb-ai-plugins 单仓库并发布 Release。

## 1. 版本策略

- 0.x 阶段：工具名、参数、产物路径一旦发布就保持兼容；破坏性改动升次版本号；
- 修改 plugin.json 的 version 与 package.json 的 version，两处必须一致；
- 行为变化写进 CHANGELOG.md，与本次发布一起提交。

## 2. 发布前检查

1. 本机安装最新源码后调用一次三个工具（bob_spec / bob_model / bob_inspect）；
2. 跑验收：node benchmark/verify/verify-bob.mjs，要求 10/10；
   没有安装 bob 时退出码 2 属正常跳过，但发布前必须在有二进制环境跑过一次通过；
3. 确认目录里没有本机绝对路径、没有二进制、没有生成物：
   - plugin.json / package.json / README 里不出现本机绝对路径（home 目录、临时目录都算）；
   - 没有 bob 二进制、没有 模型.stl 等产物；
4. 确认 plugin.json 的 market.minHostVersion 与应用最低版本一致；
5. 若改动了宿主调用方式，同步更新 docs 与应用仓库文档。

## 3. 提交到 planb-ai-plugins

    # 在 planb-ai-plugins 仓库根目录
    cp -R /path/to/planb-ai/plugins/planb/planb-bob plugins/planb-bob
    git add plugins/planb-bob
    git commit -m "Add planb-bob 0.1.0"
    git push origin main

提交内容：

    plugins/planb-bob/
      plugin.json  package.json  README.md  RELEASE.md  CHANGELOG.md  NOTICE.md  .gitignore
      host/index.js  client/index.js
      benchmark/verify/verify-bob.mjs

不要提交：node_modules、构建中间物、bob 二进制、任何生成模型。

## 4. 打 tag 与 Release

    git tag planb-bob-v0.1.0
    git push origin planb-bob-v0.1.0

planb-ai-plugins 的 Release 工作流会生成并上传：

    plugin-0.1.0.tgz
    plugin-0.1.0.tgz.sha256
    market-entry.json

工作流打包时会排除 benchmark / node_modules / .git / .github / Python 缓存；
验收脚本属于仓库内容，不进安装包。

## 5. Release 说明模板

    ## planb-bob 0.1.0

    Bob 示意建模与渲染接入：外部进程调用面向 AI 代理的单文件 3D 建模与路径追踪引擎，
    管道脚本生成示意级网格并导出 GLB / STL / OBJ、渲染 PNG / GIF。

    ### 新增
    - 工具：bob_spec（语法参考）、bob_model（生成导出 + 几何自检）、bob_inspect（网格检查）
    - 斜杠命令：/bob
    - 产物目录 <workspace>/bob/<name>/，可重跑
    - 验收脚本 benchmark/verify/verify-bob.mjs（10 项断言，含导出确定性与错误脚本行列信息）

    ### 依赖
    - 需要用户自行安装 bob 可执行文件；插件不打包、不下载上游二进制
    - macOS / Windows 通过 Docker / WSL 运行（Bob 官方二进制为 Linux x86-64）
    - 解析顺序：插件配置 → PLANB_BOB_BIN → PATH（含 ~/.local/bin）

    ### 边界
    - 多面体网格内核：产出为示意几何，不用于制造交付
    - 不产出 STEP / 3MF / SVG，不支持导入编辑已有模型
    - 渲染走 CPU 路径追踪，复杂场景较慢

    ### 许可证
    - 本插件代码：MIT
    - 上游 Bob：MIT，仅以子进程方式调用，不随包分发（见 NOTICE.md）

    ### 验证
    - node benchmark/verify/verify-bob.mjs → 10/10

## 6. 市场条目

工作流产出的 market-entry.json 应包含：

- id：planb-bob
- version：与 plugin.json 一致
- categories：CAD / 几何
- minHostVersion：0.2.0
- source：tarball + sha256（由工作流填写）

若手工核对，安装前应确认 sha256 与发布资产一致。

## 7. 回滚

- 市场索引保留版本历史：重新指向旧版本的 tarball 即可回滚；
- 用户端可在插件卡片里安装指定版本（市场支持版本历史）；
- 回滚后仍需确认宿主版本满足 minHostVersion。

## 8. gitignore 规则

插件目录（本仓库已带 .gitignore）：

    .DS_Store
    node_modules/
    build/
    *.tgz
    *.tgz.sha256
    benchmark/**/out/
    *.log

planb-ai-plugins 单仓库根建议包含（若尚未覆盖）：

    node_modules/
    .DS_Store
    *.tgz
    *.tgz.sha256
    build/
    benchmark/**/out/
    # 插件本地产物
    plugins/*/模型.stl
    plugins/*/模型.glb
    plugins/*/模型.png

原则：仓库只存源码与验收脚本；二进制、生成物、本机状态一律不入库。
