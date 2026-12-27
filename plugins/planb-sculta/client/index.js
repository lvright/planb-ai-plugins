/**
 * Sculta 客户端只注册输入框指令，建模和检查由宿主工具执行。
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
            label: 'Sculta 结构探索',
            description: '用 Sculta 管道语言生成快速结构方案并检查机械特征；不是制造级几何',
            keywords: ['sculta', 'forma', '结构', '方案', '特征', '装配', 'mesh'],
            icon: 'box',
            run: ({ insertText, toast }) => {
              insertText(
                '用 Sculta 插件生成一个结构探索模型：\n'
                + '零件描述：\n'
                + '尺寸与孔位：\n'
                + '（先调用 sculta_spec 取管道语法，再调用 sculta_model；结果用于结构方案探索，不直接用于制造）',
              )
              toast('已插入 Sculta 结构探索模板，补充零件与尺寸后发送', 'info')
            },
          }))
        }
      } catch (error) {
        console.warn('[sculta] 注册斜杠命令失败：' + String(error && error.message ? error.message : error))
      }
      return () => {
        for (const dispose of disposers.splice(0)) {
          try { if (typeof dispose === 'function') dispose() } catch {}
        }
      }
    },
  }),
})
