/**
 * fabbox-sticky-notes —— 便签（轻量版）。
 *
 * 客户端半部：注册左侧菜单入口（sidebar.panellist）与整页便签墙（main）。
 * 便签纸风格包含纸张上色、胶带、轻微倾斜与内页横线；每张便签独立配色
 * （6 色纸）与字体（默认手写）。内容自动保存在本机 localStorage，无第三方
 * 依赖、无构建步骤；样式统一 .fbs- 前缀，只用宿主 token，明暗主题共用一套规则。
 */
window.__ModuleLoader__.load({
  id: 'fabbox-sticky-notes',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useCallback, useEffect, useMemo, useRef, useState } = React

    const PLUGIN_ID = 'fabbox-sticky-notes'
    const LABEL = '便签'
    const STORE_KEY = 'fabbox-sticky-notes.v1'
    const STYLE_ID = 'fabbox-sticky-notes-style'
    const MAX_TITLE = 80
    const MAX_BODY = 20000

    // 纸张色相：CSS 里用 color-mix 与 surface 混合，明暗主题自动适配。
    const COLORS = [
      { id: 'yellow', label: '柠檬黄' },
      { id: 'rose', label: '樱花粉' },
      { id: 'mint', label: '薄荷绿' },
      { id: 'sky', label: '天空蓝' },
      { id: 'lilac', label: '薰衣草' },
      { id: 'cream', label: '奶油橙' }
    ]
    const COLOR_IDS = COLORS.map((c) => c.id)

    const FONTS = [
      { id: 'hand', label: '手写', family: 'var(--fbs-font-hand)' },
      { id: 'kai', label: '楷体', family: 'var(--fbs-font-kai)' },
      { id: 'sans', label: '黑体', family: 'var(--font-sans)' },
      { id: 'mono', label: '等宽', family: 'var(--font-mono)' }
    ]
    const FONT_IDS = FONTS.map((f) => f.id)
    const DEFAULT_FONT = 'hand'

    function fontFamily(id) {
      for (let i = 0; i < FONTS.length; i++) if (FONTS[i].id === id) return FONTS[i].family
      return FONTS[0].family
    }

    function colorLabel(id) {
      for (let i = 0; i < COLORS.length; i++) if (COLORS[i].id === id) return COLORS[i].label
      return COLORS[0].label
    }

    function cls() {
      const out = []
      for (let i = 0; i < arguments.length; i++) if (arguments[i]) out.push(arguments[i])
      return out.join(' ')
    }

    function pad2(n) {
      return n < 10 ? '0' + n : String(n)
    }

    function fmtStamp(ts) {
      const d = new Date(Number(ts) || 0)
      if (Number.isNaN(d.getTime())) return ''
      const now = new Date()
      const clock = pad2(d.getHours()) + ':' + pad2(d.getMinutes())
      if (d.toDateString() === now.toDateString()) return '今天 ' + clock
      const yesterday = new Date(now.getTime() - 86400000)
      if (d.toDateString() === yesterday.toDateString()) return '昨天 ' + clock
      if (d.getFullYear() === now.getFullYear()) return d.getMonth() + 1 + '月' + d.getDate() + '日'
      return d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日'
    }

    function fmtClock(ts) {
      const d = new Date(Number(ts) || 0)
      if (Number.isNaN(d.getTime())) return ''
      return pad2(d.getHours()) + ':' + pad2(d.getMinutes())
    }

    /** 便签纸的轻微倾斜：同一个 id 永远得到同一个角度。 */
    function tiltOf(id) {
      const text = String(id || '')
      let hash = 0
      for (let i = 0; i < text.length; i++) hash = (hash * 31 + text.charCodeAt(i)) % 100007
      const step = (hash % 7) - 3
      return Math.round(step * 0.42 * 100) / 100
    }

    function makeId() {
      return 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
    }

    function clampText(value, max) {
      const text = typeof value === 'string' ? value : ''
      return text.length > max ? text.slice(0, max) : text
    }

    function normalizeNote(raw) {
      if (!raw || typeof raw !== 'object') return null
      const now = Date.now()
      const color = COLOR_IDS.indexOf(raw.color) >= 0 ? raw.color : 'yellow'
      const font = FONT_IDS.indexOf(raw.font) >= 0 ? raw.font : DEFAULT_FONT
      return {
        id: typeof raw.id === 'string' && raw.id ? raw.id : makeId(),
        title: clampText(raw.title, MAX_TITLE),
        body: clampText(raw.body, MAX_BODY),
        color: color,
        font: font,
        pinned: raw.pinned === true,
        createdAt: Number(raw.createdAt) || now,
        updatedAt: Number(raw.updatedAt) || now
      }
    }

    function readStore() {
      try {
        const raw = window.localStorage.getItem(STORE_KEY)
        if (!raw) return null
        const parsed = JSON.parse(raw)
        const list = parsed && Array.isArray(parsed.notes) ? parsed.notes : null
        if (!list) return null
        const notes = []
        for (let i = 0; i < list.length; i++) {
          const note = normalizeNote(list[i])
          if (note) notes.push(note)
        }
        return notes
      } catch (error) {
        return null
      }
    }

    function writeStore(notes) {
      try {
        window.localStorage.setItem(STORE_KEY, JSON.stringify({ version: 1, notes: notes }))
        return true
      } catch (error) {
        return false
      }
    }

    function seedNotes() {
      const now = Date.now()
      return [
        normalizeNote({
          id: 'seed-welcome',
          title: '便签小工具',
          body:
            '· 左侧菜单点「便签」就能回到这里\n' +
            '· 点一张便签开始写，Esc 回到便签墙\n' +
            '· 右上角「新建便签」，写完自动保存\n' +
            '· 每张纸可以单独换颜色和字体',
          color: 'yellow',
          font: 'hand',
          pinned: true,
          createdAt: now,
          updatedAt: now
        }),
        normalizeNote({
          id: 'seed-todo',
          title: '今日待办',
          body: '1. 核对 2U 机箱 BOM 与板厚\n2. 补 DFM 检查表签核项\n3. 回复供应商折弯半径问题',
          color: 'mint',
          font: 'hand',
          createdAt: now - 3600000,
          updatedAt: now - 3600000
        }),
        normalizeNote({
          id: 'seed-shop',
          title: '车间记一笔',
          body: '折弯半径 R0.5 以下的批量件，开模前先跟模具确认，避免试模返工。',
          color: 'rose',
          font: 'hand',
          createdAt: now - 86400000,
          updatedAt: now - 86400000
        })
      ].filter(Boolean)
    }

    function svg(children, size, extra) {
      const dimension = size || 16
      const props = {
        width: dimension,
        height: dimension,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.8,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': 'true',
        focusable: 'false'
      }
      if (extra) Object.assign(props, extra)
      return h('svg', props, children)
    }

    const PlusIcon = (p) => svg([h('path', { key: 'a', d: 'M12 5.5v13M5.5 12h13' })], p && p.size)
    const SearchIcon = (p) => svg([
      h('circle', { key: 'a', cx: 11, cy: 11, r: 6.2 }),
      h('path', { key: 'b', d: 'M15.6 15.6L20 20' })
    ], p && p.size)
    /** 置顶：向上箭头 + 顶部横线（比图钉更轻，贴近便签纸的随手感）。 */
    const PinIcon = (p) => svg([
      h('path', { key: 'a', d: 'M5 4.4h14' }),
      h('path', { key: 'b', d: 'M12 20V8.2' }),
      h('path', { key: 'c', d: 'M6.9 13.2L12 8.1l5.1 5.1' })
    ], p && p.size)
    /** 删除：轻量叉（两步确认，避免误删整张便签）。 */
    const TrashIcon = (p) => svg([
      h('path', { key: 'a', d: 'M6.5 6.5l11 11' }),
      h('path', { key: 'b', d: 'M17.5 6.5l-11 11' })
    ], p && p.size)
    const BackIcon = (p) => svg([h('path', { key: 'a', d: 'M19 12H5.6M10.4 6.6L5 12l5.4 5.4' })], p && p.size)
    /** 便签图标：24 网格的线性纸体，右上折角 + 两段笔记线，小尺寸用 1.7 描边避免发糊。 */
    const NoteIcon = (p) => {
      const dimension = p && typeof p.size === 'number' ? p.size : 16
      return svg(
        [
          h('path', { key: 'sheet', d: 'M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9Z' }),
          h('path', { key: 'fold', d: 'M14 3v6h6' }),
          h('path', { key: 'l1', d: 'M8 13h8' }),
          h('path', { key: 'l2', d: 'M8 17h5' })
        ],
        dimension,
        { viewBox: '0 0 24 24', strokeWidth: 1.7 }
      )
    }

    function SidebarEntry(props) {
      return NoteIcon({ size: props && props.size ? props.size : 16 })
    }

    function NoteCard(props) {
      const note = props.note
      const confirming = props.confirming
      const family = fontFamily(note.font)
      const preview = note.body ? note.body : '空白便签 · 点开写点什么'
      const stop = (event) => {
        event.stopPropagation()
      }
      return h(
        'article',
        {
          className: 'fbs-card fbs-tint' + (note.pinned ? ' is-pinned' : ''),
          'data-color': note.color,
          style: { '--fbs-tilt': tiltOf(note.id) + 'deg' },
          role: 'button',
          tabIndex: 0,
          'aria-label': (note.title || '未命名便签') + '，' + colorLabel(note.color),
          onClick: () => props.onOpen(note.id),
          onKeyDown: (event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault()
              props.onOpen(note.id)
            }
          }
        },
        h('span', { key: 'tape', className: 'fbs-tape', 'aria-hidden': 'true' }),
        h(
          'div',
          { key: 'head', className: 'fbs-card-head' },
          h(
            'h3',
            { className: 'fbs-card-title', style: { fontFamily: family } },
            note.title || '未命名便签'
          ),
          note.pinned
            ? h('span', { key: 'pin', className: 'fbs-card-pin', title: '已置顶' }, PinIcon({ size: 13 }))
            : null
        ),
        h('p', { key: 'body', className: 'fbs-card-body', style: { fontFamily: family } }, preview),
        h(
          'div',
          { key: 'foot', className: 'fbs-card-foot' },
          h('span', { key: 'time', className: 'fbs-card-time' }, fmtStamp(note.updatedAt)),
          h(
            'div',
            { key: 'actions', className: 'fbs-card-actions' },
            h(
              'button',
              {
                key: 'pin',
                type: 'button',
                className: cls('fbs-btn fbs-btn--icon fbs-btn--soft', note.pinned && 'is-on'),
                title: note.pinned ? '取消置顶' : '置顶',
                'aria-label': note.pinned ? '取消置顶' : '置顶',
                onClick: (event) => {
                  stop(event)
                  props.onPin(note.id)
                }
              },
              PinIcon({ size: 14 })
            ),
            confirming
              ? h(
                  'button',
                  {
                    key: 'del',
                    type: 'button',
                    className: 'fbs-btn fbs-btn--danger fbs-btn--tiny',
                    onClick: (event) => {
                      stop(event)
                      props.onDelete(note.id)
                    }
                  },
                  '确认删除'
                )
              : h(
                  'button',
                  {
                    key: 'del',
                    type: 'button',
                    className: 'fbs-btn fbs-btn--icon fbs-btn--soft',
                    title: '删除便签',
                    'aria-label': '删除便签',
                    onClick: (event) => {
                      stop(event)
                      props.onAskDelete(note.id)
                    }
                  },
                  TrashIcon({ size: 14 })
                )
          )
        )
      )
    }

    function NoteEditor(props) {
      const note = props.note
      const family = fontFamily(note.font)
      const titleRef = useRef(null)

      useEffect(() => {
        const timer = setTimeout(() => {
          if (titleRef.current && document.activeElement !== titleRef.current) {
            try {
              titleRef.current.focus()
            } catch (error) {}
          }
        }, 60)
        return () => clearTimeout(timer)
      }, [])

      return h(
        'aside',
        {
          key: 'editor',
          className: 'fbs-editor',
          onKeyDown: (event) => {
            if (event.key === 'Escape') {
              event.stopPropagation()
              props.onClose()
            }
          }
        },
        h(
          'div',
          { key: 'bar', className: 'fbs-editor-bar' },
          h(
            'button',
            { type: 'button', className: 'fbs-btn fbs-btn--ghost', onClick: props.onClose },
            BackIcon({ size: 15 }),
            '便签墙'
          ),
          h(
            'div',
            { key: 'right', className: 'fbs-editor-bar-right' },
            h(
              'button',
              {
                type: 'button',
                className: cls('fbs-btn fbs-btn--soft', note.pinned && 'is-on'),
                'aria-pressed': note.pinned,
                title: note.pinned ? '取消置顶' : '置顶',
                onClick: () => props.onPin(note.id)
              },
              PinIcon({ size: 14 }),
              note.pinned ? '已置顶' : '置顶'
            ),
            props.confirming
              ? h(
                  'button',
                  {
                    type: 'button',
                    className: 'fbs-btn fbs-btn--danger fbs-btn--soft',
                    onClick: () => props.onDelete(note.id)
                  },
                  '确认删除'
                )
              : h(
                  'button',
                  {
                    type: 'button',
                    className: 'fbs-btn fbs-btn--danger fbs-btn--soft',
                    onClick: () => props.onAskDelete(note.id)
                  },
                  TrashIcon({ size: 14 }),
                  '删除'
                )
          )
        ),
        h(
          'div',
          { key: 'tools', className: 'fbs-editor-tools' },
          h(
            'div',
            { className: 'fbs-swatches', role: 'group', 'aria-label': '便签颜色' },
            COLORS.map((color) =>
              h('button', {
                key: color.id,
                type: 'button',
                className: cls('fbs-sw fbs-tint', note.color === color.id && 'is-on'),
                'data-color': color.id,
                title: color.label,
                'aria-label': color.label,
                'aria-pressed': note.color === color.id,
                onClick: () => props.onChange({ color: color.id })
              })
            )
          ),
          h(
            'div',
            { className: 'fbs-seg', role: 'group', 'aria-label': '便签字体' },
            FONTS.map((font) =>
              h(
                'button',
                {
                  key: font.id,
                  type: 'button',
                  className: cls(note.font === font.id && 'is-on'),
                  'aria-pressed': note.font === font.id,
                  title: '字体 · ' + font.label,
                  onClick: () => props.onChange({ font: font.id })
                },
                h('span', { style: { fontFamily: font.family } }, font.label)
              )
            )
          )
        ),
        h(
          'div',
          { key: 'paper', className: 'fbs-paper fbs-tint', 'data-color': note.color },
          h('span', { key: 'tape', className: 'fbs-tape', 'aria-hidden': 'true' }),
          h('input', {
            key: 'title',
            ref: titleRef,
            className: 'fbs-paper-title',
            style: { fontFamily: family },
            value: note.title,
            maxLength: MAX_TITLE,
            placeholder: '便签标题',
            'aria-label': '便签标题',
            onChange: (event) => props.onChange({ title: clampText(event.target.value, MAX_TITLE) })
          }),
          h('textarea', {
            key: 'body',
            className: 'fbs-paper-body',
            style: { fontFamily: family },
            value: note.body,
            maxLength: MAX_BODY,
            placeholder: '写点什么…',
            'aria-label': '便签正文',
            spellCheck: false,
            onChange: (event) => props.onChange({ body: clampText(event.target.value, MAX_BODY) }),
            onKeyDown: (event) => {
              if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
                event.preventDefault()
                props.onClose()
              }
            }
          }),
          h(
            'div',
            { key: 'foot', className: 'fbs-paper-foot' },
            h('span', null, colorLabel(note.color) + ' · ' + note.body.length + ' 字'),
            h('span', null, '更新于 ' + fmtStamp(note.updatedAt))
          )
        )
      )
    }

    function EmptyState(props) {
      const filtered = props.filtered
      return h(
        'div',
        { className: 'fbs-empty' },
        h('div', { className: 'fbs-empty-icon', 'aria-hidden': 'true' }, NoteIcon({ size: 34 })),
        h('div', { className: 'fbs-empty-title' }, filtered ? '没有匹配的便签' : '还没有便签'),
        h(
          'div',
          { className: 'fbs-empty-text' },
          filtered
            ? '换个关键词，或者把颜色筛选切回「全部」。'
            : '点「新建便签」记一条，写完自动保存在本机，重启应用也不会丢。'
        ),
        filtered
          ? null
          : h(
              'button',
              { type: 'button', className: 'fbs-btn fbs-btn--primary', onClick: props.onCreate },
              PlusIcon({ size: 15 }),
              '新建便签'
            )
      )
    }

    function StickyNotesPage() {
      const [notes, setNotes] = useState(() => {
        const stored = readStore()
        return stored === null ? seedNotes() : stored
      })
      const [selectedId, setSelectedId] = useState(null)
      const [query, setQuery] = useState('')
      const [colorFilter, setColorFilter] = useState('all')
      const [confirmId, setConfirmId] = useState(null)
      const [savedAt, setSavedAt] = useState(0)
      const [storageOk, setStorageOk] = useState(true)

      // 任何一次 notes 变化都落本机，实现「自动保存」。
      useEffect(() => {
        const ok = writeStore(notes)
        setStorageOk(ok)
        if (ok) setSavedAt(Date.now())
      }, [notes])

      // 删除确认 4 秒后自动收起，避免误触状态滞留。
      useEffect(() => {
        if (!confirmId) return undefined
        const timer = setTimeout(() => setConfirmId(null), 4000)
        return () => clearTimeout(timer)
      }, [confirmId])

      const sorted = useMemo(() => {
        return notes.slice().sort((a, b) => {
          if (a.pinned !== b.pinned) return a.pinned ? -1 : 1
          return b.updatedAt - a.updatedAt
        })
      }, [notes])

      const filtered = useMemo(() => {
        const keyword = query.trim().toLowerCase()
        return sorted.filter((note) => {
          if (colorFilter !== 'all' && note.color !== colorFilter) return false
          if (!keyword) return true
          return (
            note.title.toLowerCase().indexOf(keyword) >= 0 ||
            note.body.toLowerCase().indexOf(keyword) >= 0
          )
        })
      }, [sorted, query, colorFilter])

      const counts = useMemo(() => {
        const map = { all: notes.length }
        for (let i = 0; i < COLOR_IDS.length; i++) map[COLOR_IDS[i]] = 0
        for (let i = 0; i < notes.length; i++) {
          if (map[notes[i].color] === undefined) map[notes[i].color] = 0
          map[notes[i].color] += 1
        }
        return map
      }, [notes])

      const selected = useMemo(() => {
        if (!selectedId) return null
        for (let i = 0; i < notes.length; i++) if (notes[i].id === selectedId) return notes[i]
        return null
      }, [notes, selectedId])

      const createNote = useCallback(() => {
        const note = normalizeNote({
          id: makeId(),
          title: '',
          body: '',
          color: COLOR_IDS[notes.length % COLOR_IDS.length],
          font: DEFAULT_FONT,
          createdAt: Date.now(),
          updatedAt: Date.now()
        })
        setNotes((prev) => [note].concat(prev))
        setQuery('')
        setColorFilter('all')
        setSelectedId(note.id)
        setConfirmId(null)
      }, [notes.length])

      const patchNote = useCallback((id, patch) => {
        setNotes((prev) =>
          prev.map((note) =>
            note.id === id ? Object.assign({}, note, patch, { updatedAt: Date.now() }) : note
          )
        )
      }, [])

      const togglePin = useCallback((id) => {
        setNotes((prev) =>
          prev.map((note) =>
            note.id === id ? Object.assign({}, note, { pinned: !note.pinned }) : note
          )
        )
      }, [])

      const removeNote = useCallback(
        (id) => {
          setNotes((prev) => prev.filter((note) => note.id !== id))
          setConfirmId(null)
          setSelectedId((current) => (current === id ? null : current))
        },
        []
      )

      const askDelete = useCallback((id) => {
        setConfirmId((current) => (current === id ? null : id))
      }, [])

      const closeEditor = useCallback(() => {
        setSelectedId(null)
        setConfirmId(null)
      }, [])

      const editing = Boolean(selected)
      const isFiltered = Boolean(query.trim()) || colorFilter !== 'all'

      let status = '自动保存在本机'
      if (!storageOk) status = '本机存储不可用，本次内容不会保留'
      else if (savedAt) status = '已保存 ' + fmtClock(savedAt)

      return h(
        'div',
        {
          className: 'fbs-root',
          onKeyDown: (event) => {
            if (event.key === 'Escape') {
              if (confirmId) setConfirmId(null)
              else if (editing) closeEditor()
            }
          }
        },
        h(
          'header',
          { key: 'head', className: 'fbs-head' },
          h(
            'div',
            { className: 'fbs-head-main' },
            h('h1', { className: 'fbs-title' }, LABEL),
            h(
              'div',
              { className: 'fbs-sub' },
              notes.length + ' 张便签 · ' + status
            )
          ),
          h(
            'div',
            { className: 'fbs-head-tools' },
            h(
              'label',
              { className: 'fbs-search' },
              SearchIcon({ size: 14 }),
              h('input', {
                type: 'search',
                value: query,
                placeholder: '搜索便签',
                'aria-label': '搜索便签',
                onChange: (event) => setQuery(event.target.value)
              })
            ),
            h(
              'button',
              { type: 'button', className: 'fbs-btn fbs-btn--primary', onClick: createNote },
              PlusIcon({ size: 15 }),
              '新建便签'
            )
          )
        ),
        h(
          'div',
          { key: 'chips', className: 'fbs-chips', role: 'group', 'aria-label': '按颜色筛选' },
          h(
            'button',
            {
              type: 'button',
              className: cls('fbs-chip', colorFilter === 'all' && 'is-on'),
              'aria-pressed': colorFilter === 'all',
              onClick: () => setColorFilter('all')
            },
            '全部',
            h('span', { className: 'fbs-chip-count' }, String(counts.all || 0))
          ),
          COLORS.map((color) =>
            h(
              'button',
              {
                key: color.id,
                type: 'button',
                className: cls('fbs-chip', colorFilter === color.id && 'is-on'),
                'aria-pressed': colorFilter === color.id,
                onClick: () => setColorFilter(colorFilter === color.id ? 'all' : color.id)
              },
              h('span', { className: 'fbs-dot fbs-tint', 'data-color': color.id, 'aria-hidden': 'true' }),
              color.label,
              h('span', { className: 'fbs-chip-count' }, String(counts[color.id] || 0))
            )
          )
        ),
        h(
          'div',
          { key: 'body', className: cls('fbs-body', editing && 'is-editing') },
          h(
            'div',
            { key: 'board', className: 'fbs-board-wrap' },
            filtered.length
              ? h(
                  'div',
                  { className: 'fbs-board' },
                  filtered.map((note) =>
                    h(NoteCard, {
                      key: note.id,
                      note: note,
                      confirming: confirmId === note.id,
                      onOpen: (id) => {
                        setSelectedId(id)
                        setConfirmId(null)
                      },
                      onPin: togglePin,
                      onAskDelete: askDelete,
                      onDelete: removeNote
                    })
                  )
                )
              : h(EmptyState, { filtered: isFiltered, onCreate: createNote })
          ),
          selected
            ? h(NoteEditor, {
                key: selected.id,
                note: selected,
                confirming: confirmId === selected.id,
                onChange: (patch) => patchNote(selected.id, patch),
                onPin: togglePin,
                onAskDelete: askDelete,
                onDelete: removeNote,
                onClose: closeEditor
              })
            : null
        ),
        storageOk
          ? null
          : h(
              'div',
              { key: 'warn', className: 'fbs-warn' },
              '当前环境禁用了本机存储，便签只在本页有效；导出前请勿关闭页面。'
            )
      )
    }

    const STYLE_TEXT = [
      '.fbs-root{',
      '  --fbs-font-hand:"Xingkai SC","Kaiti SC","STKaiti","KaiTi","LXGW WenKai","Bradley Hand","Segoe Print","Comic Sans MS",cursive;',
      '  --fbs-font-kai:"Kaiti SC","STKaiti","KaiTi","LXGW WenKai","Songti SC",serif;',
      '  container-type:inline-size;',
      '  box-sizing:border-box;',
      '  min-height:100%;',
      '  padding:22px 26px 48px;',
      '  color:var(--ink);',
      '  font-family:var(--font-sans);',
      '}',
      // 纸张色相：与 surface 混合，明暗主题自动成立。
      '.fbs-tint[data-color="yellow"]{--fbs-tint:#f2c12e}',
      '.fbs-tint[data-color="rose"]{--fbs-tint:#ef7fa4}',
      '.fbs-tint[data-color="mint"]{--fbs-tint:#39bf95}',
      '.fbs-tint[data-color="sky"]{--fbs-tint:#4894e6}',
      '.fbs-tint[data-color="lilac"]{--fbs-tint:#8f80f0}',
      '.fbs-tint[data-color="cream"]{--fbs-tint:#e9954a}',

      '.fbs-head{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;flex-wrap:wrap}',
      '.fbs-head-main{min-width:0}',
      '.fbs-title{margin:0;font-size:16px;font-weight:600;letter-spacing:-0.01em;color:var(--ink)}',
      '.fbs-sub{margin-top:4px;font-size:12px;color:var(--ink-3)}',
      '.fbs-head-tools{display:flex;align-items:center;gap:8px}',
      '.fbs-search{position:relative;display:flex;align-items:center;color:var(--ink-4)}',
      '.fbs-search>svg{position:absolute;left:9px;pointer-events:none}',
      '.fbs-search input{box-sizing:border-box;height:30px;width:180px;padding:0 10px 0 29px;border:1px solid var(--line);border-radius:8px;background:var(--surface-muted);color:var(--ink);font-family:inherit;font-size:12.5px;transition:border-color .15s,box-shadow .15s,background-color .15s}',
      '.fbs-search input::placeholder{color:var(--ink-4)}',
      '.fbs-search input:focus{outline:none;border-color:var(--accent);background:var(--surface);box-shadow:0 0 0 3px color-mix(in srgb,var(--accent) 18%,transparent)}',

      '.fbs-btn{box-sizing:border-box;display:inline-flex;align-items:center;gap:6px;height:30px;padding:0 11px;border:1px solid var(--line);border-radius:8px;background:var(--surface);color:var(--ink-2);font-family:inherit;font-size:12.5px;line-height:1;cursor:pointer;transition:background-color .15s,color .15s,border-color .15s}',
      '.fbs-btn:hover{background:var(--hover);color:var(--ink);border-color:var(--line-strong)}',
      '.fbs-btn:focus-visible{outline:none;box-shadow:0 0 0 3px color-mix(in srgb,var(--accent) 26%,transparent)}',
      '.fbs-btn--primary{background:var(--accent);border-color:var(--accent);color:var(--accent-ink);font-weight:500}',
      '.fbs-btn--primary:hover{background:var(--accent-strong);border-color:var(--accent-strong);color:var(--accent-ink)}',
      '.fbs-btn--ghost{background:transparent;border-color:transparent;color:var(--ink-3);padding:0 8px}',
      '.fbs-btn--ghost:hover{background:var(--hover);color:var(--ink);border-color:transparent}',
      '.fbs-btn--icon{width:28px;height:28px;padding:0;justify-content:center;background:transparent;border-color:transparent;color:var(--ink-3)}',
      '.fbs-btn--icon:hover{background:var(--hover);color:var(--ink);border-color:transparent}',
      '.fbs-btn--tiny{height:24px;padding:0 8px;font-size:11.5px}',
      '.fbs-btn--danger:hover{background:var(--danger-soft);color:var(--danger);border-color:color-mix(in srgb,var(--danger) 34%,var(--line))}',
      /**
       * 置顶态只改文字/图标色与描边、不占背景色，避免和悬浮态抢 background。
       */
      '.fbs-btn.is-on{background:transparent;border-color:color-mix(in srgb,var(--accent) 38%,var(--line));color:var(--accent-text)}',
      '.fbs-btn--icon.is-on{background:transparent;color:var(--accent-text)}',
      /**
       * 悬浮背景统一为 ink 10% 的黑色半透明；放在所有 is-on 规则之后，避免同特异性时被状态色压掉。
       */
      '.fbs-btn--soft:hover,.fbs-btn.is-on.fbs-btn--soft:hover,.fbs-btn--icon.is-on.fbs-btn--soft:hover{background:color-mix(in srgb,var(--ink) 10%,transparent);border-color:color-mix(in srgb,var(--ink) 12%,transparent);color:var(--ink)}',
      '.fbs-btn--danger.fbs-btn--soft:hover{background:color-mix(in srgb,var(--ink) 10%,transparent);border-color:color-mix(in srgb,var(--ink) 12%,transparent);color:var(--danger)}',

      '.fbs-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:16px}',
      '.fbs-chip{box-sizing:border-box;display:inline-flex;align-items:center;gap:6px;height:26px;padding:0 9px;border:1px solid var(--line);border-radius:999px;background:var(--surface);color:var(--ink-3);font-family:inherit;font-size:11.5px;cursor:pointer;transition:background-color .15s,color .15s,border-color .15s}',
      '.fbs-chip:hover{background:var(--hover);color:var(--ink-2)}',
      '.fbs-chip:focus-visible{outline:none;box-shadow:0 0 0 3px color-mix(in srgb,var(--accent) 22%,transparent)}',
      '.fbs-chip.is-on{background:var(--active);border-color:var(--line-strong);color:var(--ink);font-weight:500}',
      '.fbs-chip-count{color:var(--ink-4);font-variant-numeric:tabular-nums}',
      '.fbs-dot{display:inline-block;width:9px;height:9px;border-radius:50%;background:color-mix(in srgb,var(--fbs-tint) 78%,var(--surface));box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--ink) 16%,transparent)}',

      '.fbs-body{display:grid;grid-template-columns:minmax(0,1fr);gap:24px;margin-top:18px;align-items:start}',
      '.fbs-body.is-editing{grid-template-columns:minmax(0,1fr) 400px}',
      '.fbs-board-wrap{min-width:0}',
      '.fbs-board{display:grid;grid-template-columns:repeat(auto-fill,minmax(212px,1fr));gap:22px 16px;padding-top:10px}',

      '.fbs-card{position:relative;box-sizing:border-box;display:flex;flex-direction:column;gap:8px;min-height:172px;padding:24px 15px 12px;border:1px solid color-mix(in srgb,var(--fbs-tint) 30%,var(--line));border-radius:2px 2px 3px 4px;background-color:color-mix(in srgb,var(--fbs-tint) 19%,var(--surface));background-image:linear-gradient(165deg,color-mix(in srgb,var(--surface) 42%,transparent),transparent 62%);box-shadow:inset 0 1px 0 color-mix(in srgb,var(--surface) 55%,transparent),inset 0 -14px 18px -16px color-mix(in srgb,var(--ink) 22%,transparent),0 1px 1px color-mix(in srgb,var(--ink) 7%,transparent),0 12px 22px -18px color-mix(in srgb,var(--ink) 45%,transparent);transform:rotate(var(--fbs-tilt,0deg));transition:transform .18s ease,box-shadow .18s ease;cursor:pointer;text-align:left}',
      '.fbs-card:hover{transform:rotate(0deg) translateY(-2px);box-shadow:0 2px 3px color-mix(in srgb,var(--ink) 9%,transparent),0 18px 30px -20px color-mix(in srgb,var(--ink) 52%,transparent)}',
      '.fbs-card:focus-visible{outline:none;box-shadow:0 0 0 2px var(--accent),0 18px 30px -20px color-mix(in srgb,var(--ink) 52%,transparent)}',
      '.fbs-card.is-pinned{border-color:color-mix(in srgb,var(--fbs-tint) 46%,var(--line))}',
      '.fbs-tape{position:absolute;top:-9px;left:50%;width:56px;height:18px;transform:translateX(-50%) rotate(-2.2deg);border-radius:1px;background:color-mix(in srgb,var(--line-strong) 58%,transparent);box-shadow:0 1px 2px color-mix(in srgb,var(--ink) 12%,transparent);pointer-events:none}',
      '.fbs-card-head{display:flex;align-items:flex-start;gap:6px}',
      '.fbs-card-title{margin:0;flex:1;min-width:0;font-size:15px;font-weight:500;line-height:1.4;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.fbs-card-pin{display:inline-flex;flex-shrink:0;color:color-mix(in srgb,var(--ink) 46%,transparent);padding-top:2px}',
      '.fbs-card-body{margin:0;flex:1;min-height:0;font-size:12.5px;line-height:1.75;color:color-mix(in srgb,var(--ink) 78%,transparent);white-space:pre-wrap;word-break:break-word;overflow:hidden;display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical}',
      '.fbs-card-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:24px}',
      '.fbs-card-time{font-size:11px;color:color-mix(in srgb,var(--ink) 45%,transparent)}',
      '.fbs-card-actions{display:flex;align-items:center;gap:2px;opacity:0;transition:opacity .15s ease}',
      '.fbs-card:hover .fbs-card-actions,.fbs-card:focus-within .fbs-card-actions{opacity:1}',

      '.fbs-editor{display:flex;flex-direction:column;gap:10px;min-width:0}',
      '.fbs-editor-bar{display:flex;align-items:center;justify-content:space-between;gap:8px}',
      '.fbs-editor-bar-right{display:flex;align-items:center;gap:6px}',
      '.fbs-editor-tools{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}',
      '.fbs-swatches{display:flex;align-items:center;gap:6px}',
      '.fbs-sw{width:20px;height:20px;padding:0;border:1px solid color-mix(in srgb,var(--ink) 14%,transparent);border-radius:50%;background:color-mix(in srgb,var(--fbs-tint) 76%,var(--surface));cursor:pointer;transition:transform .12s ease,box-shadow .12s ease}',
      '.fbs-sw:hover{transform:scale(1.12)}',
      '.fbs-sw:focus-visible{outline:none;box-shadow:0 0 0 2px var(--surface),0 0 0 4px color-mix(in srgb,var(--accent) 60%,transparent)}',
      '.fbs-sw.is-on{box-shadow:0 0 0 2px var(--surface),0 0 0 3.5px color-mix(in srgb,var(--ink) 42%,transparent)}',
      '.fbs-seg{display:inline-flex;align-items:center;gap:1px;padding:2px;border:1px solid var(--line);border-radius:8px;background:var(--surface-muted)}',
      '.fbs-seg button{box-sizing:border-box;height:24px;padding:0 9px;border:0;border-radius:6px;background:transparent;color:var(--ink-3);font-family:inherit;font-size:11.5px;cursor:pointer;transition:background-color .15s,color .15s}',
      '.fbs-seg button:hover{color:var(--ink)}',
      '.fbs-seg button.is-on{background:var(--surface);color:var(--ink);box-shadow:var(--shadow-sm)}',
      '.fbs-seg button:focus-visible{outline:none;box-shadow:0 0 0 2px color-mix(in srgb,var(--accent) 40%,transparent)}',
      '.fbs-paper{position:relative;box-sizing:border-box;display:flex;flex-direction:column;gap:10px;min-height:420px;padding:26px 20px 14px;border:1px solid color-mix(in srgb,var(--fbs-tint) 32%,var(--line));border-radius:2px;background-color:color-mix(in srgb,var(--fbs-tint) 16%,var(--surface));background-image:linear-gradient(170deg,color-mix(in srgb,var(--surface) 44%,transparent),transparent 55%);box-shadow:inset 0 1px 0 color-mix(in srgb,var(--surface) 55%,transparent),0 1px 2px color-mix(in srgb,var(--ink) 8%,transparent),0 22px 40px -26px color-mix(in srgb,var(--ink) 55%,transparent),0 2px 0 color-mix(in srgb,var(--fbs-tint) 22%,var(--line))}',
      '.fbs-paper-title{box-sizing:border-box;width:100%;padding:0 0 8px;border:0;border-bottom:1px dashed color-mix(in srgb,var(--fbs-tint) 58%,var(--line-strong));background:transparent;color:var(--ink);font-size:18px;font-weight:500;line-height:1.4;outline:none}',
      '.fbs-paper-title::placeholder{color:color-mix(in srgb,var(--ink) 34%,transparent)}',
      '.fbs-paper-body{box-sizing:border-box;width:100%;flex:1 1 auto;min-height:300px;padding:0;border:0;background-color:transparent;background-image:repeating-linear-gradient(to bottom,transparent 0 27px,color-mix(in srgb,var(--ink) 20%,transparent) 27px 28px);background-attachment:local;color:var(--ink);font-size:14.5px;line-height:28px;outline:none;resize:none}',
      '.fbs-paper-body::placeholder{color:color-mix(in srgb,var(--ink) 34%,transparent)}',
      '.fbs-paper-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:11px;color:color-mix(in srgb,var(--ink) 48%,transparent)}',

      '.fbs-empty{display:flex;flex-direction:column;align-items:center;gap:10px;padding:64px 20px;border:1px dashed var(--line-strong);border-radius:12px;background:var(--surface-muted);text-align:center}',
      '.fbs-empty-icon{display:flex;color:var(--ink-4)}',
      '.fbs-empty-title{font-size:13.5px;font-weight:500;color:var(--ink-2)}',
      '.fbs-empty-text{max-width:320px;font-size:12px;line-height:1.75;color:var(--ink-3)}',
      '.fbs-warn{margin-top:16px;padding:10px 12px;border:1px solid color-mix(in srgb,var(--amber) 32%,var(--line));border-radius:8px;background:var(--amber-soft);color:var(--amber-strong);font-size:12px}',

      // 窄容器下编辑器独占，便签墙隐藏。
      '@container (max-width: 1000px){',
      '  .fbs-body.is-editing{grid-template-columns:minmax(0,1fr)}',
      '  .fbs-body.is-editing .fbs-board-wrap{display:none}',
      '}',
      '@container (max-width: 720px){',
      '  .fbs-root{padding:16px 14px 40px}',
      '  .fbs-board{grid-template-columns:repeat(auto-fill,minmax(158px,1fr));gap:18px 12px}',
      '  .fbs-search input{width:132px}',
      '  .fbs-card{min-height:152px}',
      '}'
    ].join('\n')

    function injectStyle(ctx) {
      const install = () => {
        if (typeof document === 'undefined' || !document.head) return () => {}
        let el = document.getElementById(STYLE_ID)
        if (!el) {
          el = document.createElement('style')
          el.id = STYLE_ID
          el.textContent = STYLE_TEXT
          document.head.appendChild(el)
        }
        return () => {
          if (el && el.parentNode) el.parentNode.removeChild(el)
        }
      }
      const run = () => {
        const remove = install()
        return () => {
          try {
            remove()
          } catch (error) {}
        }
      }
      if (ctx && typeof ctx.effect === 'function') {
        try {
          ctx.effect(run, 'sticky-notes-style')
          return null
        } catch (error) {
          return run()
        }
      }
      return run()
    }

    function apply(ctx) {
      const disposers = []
      const removeStyle = injectStyle(ctx)
      if (typeof removeStyle === 'function') disposers.push(removeStyle)

      const slots = ctx && ctx.slots
      if (slots && typeof slots.register === 'function') {
        const meta = { order: 30, label: LABEL }
        try {
          disposers.push(
            slots.register(
              Object.assign({}, meta, { name: 'sidebar.panellist', id: PLUGIN_ID, icon: 'pencil-line' }),
              SidebarEntry
            )
          )
        } catch (error) {
          // 侧栏入口不可用时仍保留整页。
        }
        try {
          disposers.push(
            slots.register(
              Object.assign({}, meta, { name: 'main', id: PLUGIN_ID + '-page', key: PLUGIN_ID }),
              StickyNotesPage
            )
          )
        } catch (error) {}
      }

      if (ctx && ctx.locale && typeof ctx.locale.register === 'function') {
        try {
          ctx.locale.register(PLUGIN_ID, {
            zh: { label: '便签' },
            en: { label: 'Notes' }
          })
        } catch (error) {}
      }

      if (ctx && ctx.logger && typeof ctx.logger.info === 'function') {
        try {
          ctx.logger.info('便签已就绪：左侧菜单入口 + 便签墙')
        } catch (error) {}
      }

      return () => {
        for (let i = 0; i < disposers.length; i++) {
          const dispose = disposers[i]
          if (typeof dispose !== 'function') continue
          try {
            dispose()
          } catch (error) {}
        }
      }
    }

    return { apply }
  }
})
