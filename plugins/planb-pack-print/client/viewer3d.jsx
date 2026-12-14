/**
 * 3D 折叠页入口：优先使用 three.js PBR 渲染；当前环境没有 WebGL（例如无 GPU 的
 * 远程桌面/截图环境）时自动降级到 Canvas 2D 软件渲染，功能与折叠控制保持一致。
 */
import React, { useState } from 'react'
import { Viewer3D as WebGLViewer } from './viewer3d-webgl.jsx'
import { Viewer3D as CanvasViewer } from './viewer3d-canvas.jsx'

export function Viewer3D({ scene }) {
  const [webglFailed, setWebglFailed] = useState(false)
  if (webglFailed) return <CanvasViewer scene={scene} />
  return <WebGLViewer scene={scene} onUnavailable={() => setWebglFailed(true)} />
}

export default Viewer3D
