# 轨迹

Fabbox 第一方客户端插件，注册 `conversation.view` 槽位并渲染宿主提供的 轨迹 页面组件。

- 插件 ID：`fabbox-trajectory`
- 视图槽位：`conversation.view`
- 入口：`client/index.js`
- 宿主组件：`window.__FABBOX_TRAJECTORY_VIEW__`

页面组件由渲染层实现，插件只负责注册视图、标签与生命周期；这样同一份页面在桌面、Web 与截图驱动中保持一致。
