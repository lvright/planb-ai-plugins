# 第三方声明（NOTICE）

## Sculta / Forma

- 项目：https://github.com/wrong-nebula/sculta
- 许可证：GPL-3.0-or-later
- 使用方式：**外部进程调用**。本插件通过子进程执行用户自行安装的 sculta 可执行文件，
  经 stdin/stdout 与文件交换数据；不链接、不嵌入、不随插件或应用分发其二进制与源码。

因此本插件代码为 MIT，而 Sculta 本身仍受 GPL-3.0-or-later 约束；
用户如需再分发 Sculta，须自行遵守其许可证。

## 名称说明

Sculta 前身为 Forma；本插件与上游项目无隶属关系，仅做工具接入。
上游二进制在 0.4.6 中仍输出 Forma-Pipe 字样，插件与文档保留其原始输出，不做替换。
