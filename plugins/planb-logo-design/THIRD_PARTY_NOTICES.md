# 第三方组件与许可

本插件把开源 **Logo Design Skill** 的流程、参考知识与脚本完整内置到 iUniva 的插件体系中，并在宿主工具、工作台、视觉复核与 `.logo` 预览上做了集成。

## 内置的 Logo Design Skill

| 项目 | 内容 |
| --- | --- |
| 名称 | Logo Design Skill（`logo-design`） |
| 作者 | Kaan Kızıltuğ（kaankiziltug） |
| 来源 | <https://github.com/kaankiziltug/logo-design-skill> |
| 内置版本 | 提交 `9e92d677c1c4b971c13f492d62d81a3de7d27442` |
| 许可 | MIT License（见插件根目录 `LICENSE`） |
| 内置位置 | `host/skill/`（`SKILL.md`、`references/`、`templates/`、`scripts/`、`assets/library/`） |

上游 MIT 许可全文：

```text
MIT License

Copyright (c) 2026 kaankiziltug

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

### 本插件的改动

- 保持上游 `SKILL.md`、参考章节、模板、脚本与参考库文件原样，不修改脚本逻辑与分类数据；
- 新增 iUniva 宿主入口、`logo_*` 工具封装、工作区路径与权限校验、`.logo` 方案与中文设计说明生成；
- 新增插件工作台（设计简报、运行环境、最近方案、参考库浏览、流程说明）与 `.logo` 右侧预览；
- 新增基于宿主配置视觉模型的 `logo_visual_review` 与 `logo_project_save`；
- 把变体 SVG/PNG 重命名为中文交付名，Web 标准文件名保持通用名称；上游脚本本身不在此列。

## 参考库中的商标

`host/skill/assets/library/svg/` 中的 1,432 个 Logo 是各自权利人的商标或注册商标，**仅作为参考材料**收录，用于研究标识构造、类型与品类惯例。它们**不在 MIT 许可范围内**，本插件与上游均不授予对这些标识的任何使用权。详见插件根目录 `TRADEMARKS.md`。

- 参考库禁止用于复制、描摹、改写或直接用于任何设计、产品与营销；
- 本插件在工作台参考库、审查工具与交付说明中均显示该边界提示；
- 若权利人希望移除某个参考标识，请按上游 `TRADEMARKS.md` 的说明联系维护者。

## 运行环境中的外部工具

插件本身不捆绑 Python 包、浏览器或 SVG 渲染器；以下工具由用户本机提供，按其各自许可使用，不随插件分发：

- Python 3.8+（仅使用标准库执行审查、检索、渲染调度与变体导出脚本）；
- 可选 PNG 渲染后端：`rsvg-convert`、Inkscape、`cairosvg`（Python 包）、Chrome/Chromium/Edge/Brave，或 macOS Quick Look；完整 Web 图标集与幻灯片 PNG 需要 Chrome/Chromium 或兼容的 headless 浏览器；
- 可选 `Pillow` 用于 Quick Look 透明通道还原。

宿主模型服务、视觉模型与网络访问由 iUniva 宿主提供和管理；插件自身不直接发起网络请求。
