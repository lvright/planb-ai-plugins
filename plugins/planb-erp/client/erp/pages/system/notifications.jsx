/**
 * 消息中心：审批待办、审批结论与系统通知的站内消息。
 *
 * 列表、未读数与已读动作由 /notifications 驱动；顶栏消息角标与审批待办角标并列。
 * 点击审批消息先写入审批中心的一次性定位（审批申请 id），再切到审批中心直接打开详情；
 * 已读状态只影响当前操作员本人的消息。
 */
import React, { useMemo, useState } from 'react'
import { api } from '../../api.js'
import { useErp, useQuery } from '../../hooks.js'
import {
  Badge, Button, DataTable, ErrorBlock, PageHeader, Pagination, RowActions, Select, Tabs, Toolbar,
} from '../../ui.jsx'
import { dateTime } from '../../format.js'
import { PAGES } from '../../nav.js'

/** 审批中心读取的一次性定位键：与 pages/system/approvals.jsx 的 FOCUS_KEY 保持一致。 */
export const APPROVAL_FOCUS_KEY = 'planb-erp.approvals.focus'

const TYPE_OPTIONS = [
  { value: '', label: '全部类型' },
  { value: 'approval', label: '待审批' },
  { value: 'submit', label: '提交回执' },
  { value: 'approve', label: '审批通过' },
  { value: 'reject', label: '审批驳回' },
  { value: 'cancel', label: '审批撤销' },
  { value: 'system', label: '系统通知' },
]

const LEVEL_META = {
  info: { label: '提示', tone: 'accent' },
  warning: { label: '关注', tone: 'amber' },
  danger: { label: '预警', tone: 'danger' },
}

const TABS = [
  { key: '', label: '全部' },
  { key: 'unread', label: '未读' },
]

/** 审批消息跳转：写入审批中心的一次性定位后切页，审批中心挂载时消费并打开申请详情。 */
export function openApprovalFocus(linkId, navigate) {
  const id = Number(linkId)
  if (!Number.isFinite(id) || id < 1) return false
  try {
    window.localStorage.setItem(APPROVAL_FOCUS_KEY, JSON.stringify({ id, at: Date.now() }))
  } catch (error) {
    return false
  }
  if (typeof navigate === 'function') navigate('approvals')
  return true
}

function linkLabelOf(row) {
  const page = row.link_page ? PAGES[row.link_page] : null
  if (!page) return row.link_page || '—'
  return row.link_id ? page.label + ' · ' + row.link_id : page.label
}

export default function NotificationsPage() {
  const { toast, navigate, refreshBootstrap } = useErp()
  const [tab, setTab] = useState('')
  const [type, setType] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [marking, setMarking] = useState(false)
  const listQuery = useQuery('/notifications', {
    unread: tab === 'unread' ? 1 : '',
    type,
    page,
    pageSize,
  })
  const rows = (listQuery.data && Array.isArray(listQuery.data.rows)) ? listQuery.data.rows : []
  const total = listQuery.data ? Number(listQuery.data.total) || 0 : 0
  const unreadCount = listQuery.data ? Number(listQuery.data.unread_count) || 0 : 0
  const loading = listQuery.loading && !listQuery.data

  const refreshShell = () => {
    try { refreshBootstrap() } catch (error) { /* 角标刷新失败不阻塞页面 */ }
  }

  const markRead = async (row) => {
    if (!row || row.is_read) return
    try {
      await api.post('/notifications/' + row.id + '/read')
      toast('消息已标为已读', 'success')
      listQuery.reload()
      refreshShell()
    } catch (error) {
      toast(error && error.message ? error.message : '标记已读失败', 'danger')
    }
  }

  const openSource = async (row) => {
    if (!row) return
    if (row.link_page === 'approvals' && row.link_id) {
      if (!row.is_read) {
        try {
          await api.post('/notifications/' + row.id + '/read')
          refreshShell()
        } catch (error) {
          // 已读失败不阻塞跳转，消息仍可在消息中心重新标记
        }
      }
      openApprovalFocus(row.link_id, navigate)
      return
    }
    if (row.link_page && PAGES[row.link_page]) navigate(row.link_page)
  }

  const markAll = async () => {
    if (marking) return
    setMarking(true)
    try {
      const result = await api.post('/notifications/read-all')
      const updated = Number(result && result.updated) || 0
      toast(updated ? '已将 ' + updated + ' 条消息标为已读' : '当前没有未读消息', updated ? 'success' : 'warning')
      listQuery.reload()
      refreshShell()
    } catch (error) {
      toast(error && error.message ? error.message : '全部标记已读失败', 'danger')
    } finally {
      setMarking(false)
    }
  }

  const columns = useMemo(() => [
    {
      key: 'level', title: '级别', width: 66,
      render: (row) => {
        const meta = LEVEL_META[row.level] || { label: row.level_label || row.level || '提示', tone: 'neutral' }
        return <Badge tone={meta.tone}>{meta.label}</Badge>
      },
    },
    {
      key: 'title', title: '标题 / 内容',
      render: (row) => (
        <div style={{ minWidth: 0 }}>
          <div style={{ fontWeight: row.is_read ? 400 : 600 }}>{row.title || '—'}</div>
          {row.content ? (
            <div
              className="erp-small erp-muted"
              title={row.content}
              style={{ maxWidth: 560, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
            >
              {row.content}
            </div>
          ) : null}
        </div>
      ),
    },
    { key: 'type', title: '类型', width: 92, render: (row) => <Badge tone="neutral">{row.type_label || row.type}</Badge> },
    {
      key: 'source', title: '来源单据', width: 148,
      render: (row) => (row.link_page
        ? <span className="erp-small">{linkLabelOf(row)}</span>
        : <span className="erp-dim">—</span>),
    },
    { key: 'created_at', title: '时间', width: 146, render: (row) => <span className="erp-small erp-muted">{dateTime(row.created_at)}</span> },
    {
      key: 'status', title: '状态', width: 66,
      render: (row) => (row.is_read ? <span className="erp-dim erp-small">已读</span> : <Badge tone="amber">未读</Badge>),
    },
    {
      key: 'actions', title: '操作', width: 150, align: 'center',
      render: (row) => {
        const items = []
        if (row.link_page === 'approvals' && row.link_id) {
          items.push({ key: 'source', label: '查看审批单', icon: 'eye', onClick: () => openSource(row) })
        } else if (row.link_page && PAGES[row.link_page]) {
          items.push({ key: 'source', label: '查看来源', icon: 'eye', onClick: () => openSource(row) })
        }
        if (!row.is_read) items.push({ key: 'read', label: '标为已读', icon: 'check', onClick: () => markRead(row) })
        if (!items.length) return <span className="erp-dim">—</span>
        return <div onClick={(event) => event.stopPropagation()}><RowActions items={items} /></div>
      },
    },
  ], [rows, marking])

  return (
    <div>
      <PageHeader
        title="消息中心"
        subtitle="审批待办、提交回执与审批结论的站内消息：未读筛选、类型筛选、单条或全部已读；点击审批消息直接定位审批中心的对应申请。"
        actions={(
          <>
            <Button icon="check-circle" onClick={markAll} busy={marking} disabled={!unreadCount}>全部已读</Button>
            <Button icon="refresh" onClick={() => listQuery.reload()}>刷新</Button>
          </>
        )}
      />

      <div className="erp-card" style={{ padding: '6px 10px 0', marginBottom: 10 }}>
        <Tabs
          items={TABS}
          value={tab}
          onChange={(value) => { setTab(value); setPage(1) }}
        />
      </div>

      <Toolbar
        left={(
          <>
            <Select
              value={type}
              onChange={(event) => { setType(event.target.value); setPage(1) }}
              options={TYPE_OPTIONS}
              ariaLabel="通知类型筛选"
              size="sm"
            />
            <span className="erp-small erp-muted">共 {total} 条 · 未读 {unreadCount} 条</span>
          </>
        )}
        right={(
          <span className="erp-small erp-muted">审批待办角标与这里按同一未读口径统计</span>
        )}
      />

      {listQuery.error ? <ErrorBlock error={listQuery.error} onRetry={() => listQuery.reload()} /> : (
        <DataTable
          dense
          rows={rows}
          rowKey="id"
          columns={columns}
          loading={loading}
          onRowClick={(row) => { if (row.link_page) openSource(row) }}
          footer={total > 0 ? (
            <Pagination
              page={page}
              pageSize={pageSize}
              total={total}
              onChange={setPage}
              onPageSizeChange={(size) => { setPageSize(size); setPage(1) }}
            />
          ) : undefined}
          emptyTitle={tab === 'unread' ? '没有未读消息' : '还没有站内消息'}
          emptyDescription={tab === 'unread'
            ? '切换到「全部」查看已读消息，或在审批中心提交 / 处理审批后产生新的待办提醒。'
            : '发起审批、审批通过 / 驳回 / 撤销后，对应角色与申请人会在这里收到消息。'}
        />
      )}
    </div>
  )
}
