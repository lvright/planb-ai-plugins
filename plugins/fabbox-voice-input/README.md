# 语音输入（fabbox-voice-input）

输入框里的本机语音输入插件：点麦克风录音，结束或 60 秒自动结束后，
调用本机 Whisper 转写，并把文本写进当前会话草稿。

- 客户端：`client/index.js` 注册 `conversation.input.toolbar.item`（麦克风按钮）与
  `conversation.input.overlay`（录音/转写状态），用 MediaRecorder 采集 webm/opus。
- 宿主：`host/index.js` 注册 `/voice/api/transcribe`、`/voice/api/status`、`/voice/api/ping.js`，
  把 base64 录音写成临时文件，交给常驻的 `host/worker.py`。worker 直接 `import whisper`
  （openai-whisper 第三方模块），模型只加载一次；只有找不到带 whisper 模块的 Python 时，
  才回退到 `whisper` CLI。
- 模型：默认 `small`，放在 `<FABBOX_HOME>/models/whisper`；首次使用时由 whisper 下载。
  模型存在时插件启动后会在后台预加载（配置 `prewarm`，可通过开关关闭）。
- 速度：热模型下几秒一句；冷启动或首次下载模型会明显更慢。
- 隐私：录音只在临时目录与本地模型之间流转，不上传云端。

## 依赖

```bash
brew install openai-whisper ffmpeg
```

`whisper` 与 `ffmpeg` 必须在 PATH 中，或在插件配置里填写 `whisperPath`。
首次使用 `small` 模型会下载约 461 MB；下载失败时会在输入框上方提示失败原因。

## 安装与启用

应用启动时会把 `plugins/fabbox/fabbox-voice-input` 同步到运行时插件目录，
在「设置 → 插件 → 已安装插件」里启用「语音输入」即可；修改插件代码后禁用再启用（或重启应用）。

## 配置

| 字段 | 默认 | 说明 |
| --- | --- | --- |
| `model` | `small` | `tiny` / `base` / `small` / `medium` |
| `prewarm` | 开 | 启动后后台加载模型；关闭可省约 1 GB 内存，但第一次转写会慢 |
| `language` | `zh` | 语言码；`auto` 交给 Whisper 判断 |
| `whisperPath` | 空 | 留空自动探测 Homebrew 与 PATH |
| `pythonPath` | 空 | 需要已安装 openai-whisper 模块的 Python；留空从 CLI shebang 与 PATH 探测 |
| `modelDir` | 空 | 留空使用 `<FABBOX_HOME>/models/whisper` |
| `timeoutSeconds` | 300 | 首次下载模型时可适当放宽 |

## 使用

1. 打开一个会话，点输入框右侧的麦克风；
2. 首次使用允许系统麦克风权限；
3. 说完再点一次（或等 60 秒自动结束）；
4. 转写完成会把文字追加到当前草稿，检查后自行发送。

## 验证

```bash
node --check plugins/fabbox/fabbox-voice-input/client/index.js
node --check plugins/fabbox/fabbox-voice-input/host/index.js
```

宿主转写可以用一段本地音频直接验证（模型目录可指向已下载的模型）：

```bash
node -e "const fs=require('fs');const {transcribeAudio}=require('./plugins/fabbox/fabbox-voice-input/host/index.js');transcribeAudio({audioBase64:fs.readFileSync('/tmp/demo.aiff').toString('base64'),mime:'audio/aiff'},{model:'small',modelDir:'/tmp/whisper-models',language:'zh'}).then(r=>console.log(r.text))"
```

## 已知边界

- 只支持桌面版：依赖宿主半部、麦克风权限与本机 Whisper；浏览器构建里按钮会提示宿主未就绪。
- 录音超过 60 秒会截断；超过 20 MB 的音频会被拒绝。
- 本机 CPU 转写速度取决于模型与机器：`small` 在 Apple Silicon 上一般数秒到数十秒。
- 模型下载需要网络；转写本身不联网。
