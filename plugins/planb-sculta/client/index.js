/**
 * Sculta 插件客户端：注册斜杠命令 /sculta。
 *
 * 命令只负责把「要建什么」的指令模板插进输入框；真正的建模由宿主工具
 * sculta_model 执行（脚本、超时、失败明细都在宿主侧，界面不伪造结果）。
 */
window.__ModuleLoader__.load({
  id: 'planb-sculta',
  factory: () => ({
    apply(ctx) {
      const disposers = []
      try {
        if (ctx.commands && typeof ctx.commands.register === 'function') {
          disposers.push(ctx.commands.register({
            id: 'sculta',
            label: 'Sculta 示意建模',
            description: '用 Sculta（原 Forma）管道语言生成示意级网格模型；不是制造级几何',
            keywords: ['sculta', 'forma', '网格', '示意', '快速建模', 'mesh'],
            icon: 'box',
            run: ({ insertText, toast }) => {
              insertText(
                '用 sculta 插件生成一个示意级 3D 模型：\n'
                + '零件描述：\n'
                + '尺寸：\n'
                + '（先调用 sculta_spec 取管道语法，再调用 sculta_model；明确说明这是示意几何、不用于制造）',
              )
              toast('已插入 Sculta 指令模板，补充零件与尺寸后发送', 'info')
            },
          }))
        }
      } catch (error) {
        console.warn('[sculta] 注册斜杠命令失败：' + String(error && error.message ? error.message : error))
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
