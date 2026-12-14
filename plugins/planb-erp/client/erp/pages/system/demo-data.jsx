/**
 * 演示数据：当前账套规模、种子说明与一键重置。
 */
import React, { useState } from 'react'
import { api } from '../../api.js'
import { useErp, useQuery } from '../../hooks.js'
import { Badge, Button, DataTable, ErrorBlock, LoadingBlock, PageHeader, Section } from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { dateTime } from '../../format.js'

const COUNT_LABELS = [
  ['customers', '客户'], ['suppliers', '供应商'], ['materials', '物料'], ['vouchers', '凭证'],
  ['receivables', '应收单'], ['payables', '应付单'], ['sales_orders', '销售订单'],
  ['purchase_orders', '采购订单'], ['work_orders', '生产工单'], ['assets', '固定资产'],
]

export default function DemoDataPage() {
  const { bootstrap, refreshBootstrap, toast, confirm } = useErp()
  const settingsQuery = useQuery('/settings')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const counts = (settingsQuery.data && settingsQuery.data.counts) || bootstrap.counts || {}
  const seededAt = settingsQuery.data ? settingsQuery.data.seededAt : ''
  const periods = (settingsQuery.data && Array.isArray(settingsQuery.data.periods)) ? settingsQuery.data.periods : (bootstrap.periods || [])
  const closed = periods.filter((item) => item.status === 'closed').length

  const reset = async () => {
    const ok = await confirm({
      title: '重置演示数据',
      description: '会删除当前账套中的全部业务数据（凭证、单据、主数据与设置），并重新生成一份演示账套。此操作不可撤销，请确认已经备份。',
      confirmText: '确认重置',
      danger: true,
    })
    if (!ok) return
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await api.post('/demo/reset', { confirm: true })
      setNotice('演示账套已重新生成。')
      toast('演示数据已重置', 'success')
      settingsQuery.reload()
      refreshBootstrap()
    } catch (err) {
      setError(err.message || '重置失败')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <PageHeader
        title="演示数据"
        subtitle="本插件第一次打开时会生成一家智能控制设备制造企业的完整账套，用于体验各模块；正式使用前请重置并维护自己的基础资料。"
        actions={<Button icon="refresh" onClick={() => settingsQuery.reload()}>刷新</Button>}
      />
      {settingsQuery.error ? <ErrorBlock error={settingsQuery.error} onRetry={() => settingsQuery.reload()} /> : null}
      {error ? <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}><Icon name="alert-circle" size={14} />{error}</div> : null}
      {notice ? <div className="erp-warning-box is-info" style={{ marginBottom: 12 }}><Icon name="check-circle" size={14} />{notice}</div> : null}
      <div className="erp-split-2">
        <Section title="演示账套" icon="database">
          <dl className="erp-desc">
            <dt>公司</dt><dd>{bootstrap.company ? bootstrap.company.name : '—'}</dd>
            <dt>启用期间</dt><dd>{bootstrap.company ? bootstrap.company.start_period : '—'}</dd>
            <dt>当前期间</dt><dd>{bootstrap.currentPeriod || '—'}（已结账 {closed} 期）</dd>
            <dt>种子时间</dt><dd>{dateTime(seededAt)}</dd>
            <dt>数据库</dt><dd style={{ wordBreak: 'break-all' }}>{bootstrap.storage ? bootstrap.storage.dbPath : '—'}</dd>
          </dl>
          <div className="erp-divider" />
          <div className="erp-small erp-muted" style={{ lineHeight: 1.8 }}>
            演示数据覆盖 2026 年 1 至 11 月的已结账历史业务，以及 12 月的销售、采购、库存、生产与财务当前业务。
            总账、报表、应收应付账龄与库存金额由同一组凭证与单据生成，能够互相勾稽。
          </div>
          <div className="erp-row" style={{ marginTop: 12, justifyContent: 'flex-end' }}>
            <Button variant="danger" icon="refresh" onClick={reset} busy={busy}>重置演示数据</Button>
          </div>
        </Section>
        <Section title="数据规模" icon="layers">
          <div className="erp-grid-2">
            {COUNT_LABELS.map(([key, label]) => (
              <div key={key} className="erp-list-row" style={{ padding: '7px 2px' }}>
                <span className="erp-list-main"><b style={{ fontWeight: 500 }}>{label}</b></span>
                <b className="erp-num">{counts[key] || 0}</b>
              </div>
            ))}
          </div>
          <div className="erp-divider" />
          <div className="erp-warning-box is-warn">
            <Icon name="alert-triangle" size={14} />
            <span>重置会清空当前账套文件并重新写入演示数据。正式账套请先到「备份恢复」创建备份。</span>
          </div>
        </Section>
      </div>
    </div>
  )
}
