# 发布说明（planb-bob）

本文件面向维护者：如何把本插件提交到 planb-ai-plugins 单仓库并发布 Release。

## 1. 版本策略

- 0.x 阶段：工具名、参数、产物路径一旦发布就保持兼容；破坏性改动升次版本号；
- 修改 plugin.json 的 version 与 package.json 的 version，两处必须一致；
- 行为变化写进 CHANGELOG.md，与本次发布一起提交。

## 2. 发布前检查

1. 本机用插件源码调用一次三个工具（bob_spec / bob_model / bob_inspect）；
2. 跑验收：node benchmark/verify/verify-bob.mjs，要求 12/12（内置文件不齐或校验失败时退出码 2）；
3. 确认没有本机绝对路径、生成物或本机状态：
   - plugin.json / package.json / README 里不出现本机绝对路径（home 目录、临时目录都算）；
   - 没有 模型.stl 等生成物，没有 node_modules、.DS_Store；
4. 确认 native/bob/SHA256SUMS 的六个 SHA-256 与上游 v1.3.1 发布资产一致，LICENSE 存在；
5. 确认 plugin.json 的 market.minHostVersion 与应用最低版本一致；
6. 若改动了宿主调用方式，同步更新 docs 与应用仓库文档。

## 3. 内置 Bob 二进制

`native/bob/` 随插件包分发的是 Bob 官方 Release 的原样二进制（当前 v1.3.1，MIT）：

    darwin-arm64/bob          bob-macos-arm64
    darwin-x64/bob            bob-macos-x86_64
    win32-x64/bob.exe         bob-windows-x86_64.exe
    win32-x64/bob-noavx.exe   bob-windows-x86_64-noavx.exe
    linux-x64/bob             bob-linux-x86_64
    linux-x64/bob-noavx       bob-linux-x86_64-noavx

不要修改二进制。升级时从 https://github.com/bndrwe/bob/releases 下载对应资产，核对官方
SHA256SUMS，再更新 native/bob/SHA256SUMS、native/bob/README.md 与 CHANGELOG。
`native/bob/LICENSE` 是 MIT 许可证原文，必须随包保留。

## 4. 提交到 planb-ai-plugins

    # 在 planb-ai-plugins 仓库根目录
    cp -R /path/to/planb-ai/plugins/planb/planb-bob plugins/planb-bob
    git add plugins/planb-bob
    git commit -m "Release planb-bob 0.2.0"
    git push origin main

提交内容：

    plugins/planb-bob/
      plugin.json  package.json  README.md  RELEASE.md  CHANGELOG.md  NOTICE.md  .gitignore
      host/index.js  client/index.js
      native/bob/  六平台二进制 + LICENSE + SHA256SUMS + README.md
      benchmark/verify/verify-bob.mjs

不要提交：node_modules、构建中间物、任何生成模型。

## 5. 打 tag 与 Release

    git tag planb-bob-v0.2.0
    git push origin planb-bob-v0.2.0

planb-ai-plugins 的 Release 工作流会生成并上传：

    plugin-0.2.0.tgz
    plugin-0.2.0.tgz.sha256
    market-entry.json

工作流打包时会排除 benchmark / node_modules / .git / .github / Python 缓存；
验收脚本属于仓库内容，不进安装包；native/bob/ 会进安装包。

## 6. Release 说明模板

    ## planb-bob 0.2.0

    内置 Bob 1.3.1 原生程序（macOS arm64/x64、Windows x64、Linux x64，含 no-AVX 备用版），
    装好插件即可用。管道脚本生成示意级网格并导出 GLB / STL / OBJ、渲染 PNG / GIF。

    ### 新增
    - 随插件内置 Bob，无需另装，也不需要 Docker / WSL
    - 查找顺序：插件配置 → PLANB_BOB_BIN → 内置 Bob → PATH
    - .pipe 文件预览也使用内置 Bob

    ### 边界
    - 多面体网格内核：产出为示意几何，不用于制造交付
    - 不产出 STEP / 3MF / SVG，不支持导入编辑已有模型
    - 渲染走 CPU 路径追踪，复杂场景较慢

    ### 许可证
    - 本插件代码：MIT
    - 上游 Bob：MIT，随包原样分发；许可证与来源见 native/bob/

    ### 验证
    - node benchmark/verify/verify-bob.mjs → 12/12

## 7. 市场条目

工作流产出的 market-entry.json 应包含：

- id：planb-bob
- version：与 plugin.json 一致
- categories：CAD / 几何
- minHostVersion：0.2.0
- source：tarball + sha256（由工作流填写）

若手工核对，安装前应确认 sha256 与发布资产一致。

## 8. 回滚

- 市场索引保留版本历史：重新指向旧版本的 tarball 即可回滚；
- 用户端可在插件卡片里安装指定版本（市场支持版本历史）；
- 回滚后仍需确认宿主版本满足 minHostVersion。

## 9. gitignore 规则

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

原则：仓库只存源码、验收脚本与随包内置的 Bob 二进制；生成物、本机状态不入库。
