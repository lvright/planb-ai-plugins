/**
 * 轨迹（fabbox-trajectory）—— 客户端半部
 *
 * 只注册 conversation.view 槽位；页面组件由宿主在插件加载前通过
 * window.__FABBOX_TRAJECTORY_VIEW__ 提供，避免插件层重复实现设计系统与宿主数据适配。
 */
window.__ModuleLoader__.load({
  id: 'fabbox-trajectory',
  factory: function (require) {
    var React = require('react')
    var h = React.createElement

    function Fallback() {
      return h('div', {
        style: {
          display: 'flex', height: '100%', alignItems: 'center', justifyContent: 'center',
          padding: '48px 24px', color: 'var(--ink-3)', fontFamily: 'var(--font-sans)',
          fontSize: '13px',
        },
      }, '轨迹视图暂不可用')
    }

    function View() {
      var view = typeof window !== 'undefined' ? window.__FABBOX_TRAJECTORY_VIEW__ : null
      if (!view || (typeof view !== 'function' && typeof view !== 'object')) return h(Fallback, null)
      return h(view, null)
    }

    return {
      apply: function (ctx) {
        var disposers = []
        disposers.push(ctx.slots.register({
          name: 'conversation.view',
          id: 'fabbox-trajectory',
          order: 10,
          label: '轨迹',
        }, View))
        var log = ctx && ctx.logger ? ctx.logger : null
        if (log && typeof log.info === 'function') log.info('轨迹视图已注册')
        return function () {
          for (var i = disposers.length - 1; i >= 0; i--) {
            try { if (typeof disposers[i] === 'function') disposers[i]() } catch (error) {
              if (log && typeof log.warn === 'function') log.warn('轨迹视图清理失败', error)
            }
          }
          disposers.length = 0
        }
      }
    }
  }
})
