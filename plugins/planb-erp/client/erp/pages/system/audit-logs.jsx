/**
 * 操作日志：凭证、单据、备份与系统设置的审计记录。
 */
import React, { useState } from 'react'
import { useQuery } from '../../hooks.js'
import { useDebounced } from '../../hooks.js'
import { Badge, Button, DataTable, ErrorBlock, LoadingBlock, PageHeader, Pagination, SearchInput, Toolbar } from '../../ui.jsx'
import { dateTime } from '../../format.js'

const ACTION_LABELS = {
  'period.close': '期末结账',
  'basedata.create': '新增基础资料',
  'basedata.update': '修改基础资料',
  'basedata.delete': '删除基础资料',
  'company.update': '修改公司信息',
  'storage.backup': '创建备份',
  'storage.restore': '恢复数据库',
  'storage.switch': '切换存储',
  'storage.open': '打开数据库',
  'demo.reset': '重置演示数据',
  'api.error': '接口错误',
}

const ENTITY_LABELS = {
  customers: '客户',
  suppliers: '供应商',
  materials: '物料',
  warehouses: '仓库',
  departments: '部门',
  employees: '员工',
  accounts: '会计科目',
  currencies: '币别',
  bank_accounts: '银行账户',
  projects: '项目',
  users: '用户',
  company: '公司',
  storage: '存储',
  system: '系统',
  period: '会计期间',
  api: '接口',
}

export default function AuditLogsPage() {
  const [keyword, setKeyword] = useState('')
  const query = useDebounced(keyword)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(30)
  const listQuery = useQuery('/audit-logs', { q: query, page, pageSize })
  const rows = (listQuery.data && Array.isArray(listQuery.data.rows)) ? listQuery.data.rows : []
  const total = listQuery.data ? Number(listQuery.data.total) || 0 : 0

  return (
    <div>
      <PageHeader
        title="操作日志"
        subtitle="插件宿主写入的审计记录：结账、主数据维护、存储切换与备份恢复都会留痕。"
        actions={<Button icon="refresh" onClick={() => listQuery.reload()}>刷新</Button>}
      />
      <Toolbar left={(
        <>
          <SearchInput value={keyword} onChange={(event) => { setKeyword(event.target.value); setPage(1) }} placeholder="搜索动作、对象或内容" />
          <span className="erp-toolbar-label">共 {total} 条</span>
        </>
      )} />
      {listQuery.error ? <ErrorBlock error={listQuery.error} onRetry={() => listQuery.reload()} /> : listQuery.loading ? <LoadingBlock rows={8} /> : (
        <DataTable
          rows={rows}
          rowKey="id"
          columns={[
            { key: 'at', title: '时间', width: 168, render: (row) => dateTime(row.at) },
            { key: 'actor', title: '操作员', width: 90 },
            { key: 'action', title: '动作', width: 130, render: (row) => <Badge tone={row.action === 'api.error' ? 'danger' : row.action === 'period.close' ? 'accent' : 'neutral'}>{ACTION_LABELS[row.action] || row.action}</Badge> },
            { key: 'entity', title: '对象', width: 110, render: (row) => ENTITY_LABELS[row.entity] || row.entity || '—' },
            { key: 'entity_id', title: '对象标识', width: 130 },
            { key: 'detail', title: '内容', render: (row) => <span title={row.detail} style={{ display: 'inline-block', maxWidth: 520, overflow: 'hidden', textOverflow: 'ellipsis', verticalAlign: 'middle' }}>{row.detail || '—'}</span> },
          ]}
          footer={<Pagination page={page} pageSize={pageSize} total={total} onChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(1) }} />}
          emptyTitle="没有操作日志"
          emptyDescription="执行结账、保存基础资料或备份后，这里会出现记录。"
        />
      )}
    </div>
  )
}
