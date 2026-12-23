/**
 * Bob 插件客户端：注册斜杠命令 /bob。
 *
 * 命令只负责把「要建什么」的指令模板插进输入框；真正的建模由宿主工具
 * bob_model 执行（脚本、超时、失败明细都在宿主侧，界面不伪造结果）。
 */
window.__ModuleLoader__.load({
  id: 'planb-bob',
  factory: () => ({
    apply(ctx) {
      const disposers = []
      try {
        if (ctx.commands && typeof ctx.commands.register === 'function') {
          disposers.push(ctx.commands.register({
            id: 'bob',
            label: 'Bob 示意建模',
            description: '用 Bob 管道脚本生成示意级网格模型与渲染图；不是制造级几何',
            keywords: ['bob', 'pipe', '网格', '示意', '快速建模', '渲染', 'mesh'],
            icon: 'box',
            run: ({ insertText, toast }) => {
              insertText(
                '用 bob 插件生成一个示意级 3D 模型：\n'
                + '零件描述：\n'
                + '尺寸（按米填写，例如 60 mm 写成 0.06）：\n'
                + '（先调用 bob_spec 取管道语法，再调用 bob_model；明确说明这是示意几何、不用于制造）',
              )
              toast('已插入 Bob 指令模板，补充零件与尺寸后发送', 'info')
            },
          }))
        }
      } catch (error) {
        console.warn('[bob] 注册斜杠命令失败：' + String(error && error.message ? error.message : error))
      }
      return () => {
        for (const dispose of disposers.splice(0)) {
          try {
            if (typeof dispose === 'function') dispose()
          } catch {}
        }
      }
    },
  }),
})
