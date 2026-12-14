# 第三方组件与许可

本插件的客户端半部在构建期内联以下开源库，运行时不额外安装 npm 包：

| 组件 | 版本 | 许可 | 用途 |
| --- | --- | --- | --- |
| three.js | 0.187.x（仓库依赖） | MIT | 3D 折叠预览的 WebGL 渲染、板厚挤出、阴影与相机 |

three.js 的版权与许可见 <https://github.com/mrdoob/three.js/blob/dev/LICENSE>。构建产物 `client/index.js` 中包含其压缩代码。

结构库与排样算法的进一步集成（pacxio、OpenBox3D、SVGnest、jagua-rs）在 `docs/插件开发/包装印刷插件.md` 的「开源方案」章节说明；没有直接复制 GPL 代码。
