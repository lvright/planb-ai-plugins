/**
 * 数据存储：SQLite 文件位置、迁移/打开已有账套、备份目录与自动备份。
 *
 * 默认数据库位于 iuniva 数据目录的 erp/data 下；迁移会先自动备份当前库，
 * 再通过 SQLite 在线备份 API 复制到新位置，复制期间的写入不会产生半截文件。
 */
import React, { useEffect, useState } from 'react'
import { api } from '../../api.js'
import { useErp, useQuery } from '../../hooks.js'
import { baseNameOf, bridgeAvailable, dirNameOf, pickFile, showItemInFolder } from '../../bridge.js'
import { Badge, Button, ErrorBlock, Field, Input, LoadingBlock, PageHeader, Section, Select, Switch, Toolbar } from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { dateTime, plain } from '../../format.js'

function formatSize(bytes) {
  const value = Number(bytes) || 0
  if (value <= 0) return '0 B'
  if (value < 1024) return value + ' B'
  if (value < 1024 * 1024) return (value / 1024).toFixed(1) + ' KB'
  if (value < 1024 * 1024 * 1024) return (value / 1024 / 1024).toFixed(2) + ' MB'
  return (value / 1024 / 1024 / 1024).toFixed(2) + ' GB'
}

export default function StoragePage() {
  const { toast, confirm, refreshBootstrap, navigate } = useErp()
  const query = useQuery('/storage')
  const storage = query.data ? query.data.storage : null
  const [form, setForm] = useState({ dbPath: '', mode: 'move', backupDir: '', autoBackup: true })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    if (!storage) return
    setForm({
      dbPath: storage.dbPath || '',
      mode: 'move',
      backupDir: storage.backupDir || '',
      autoBackup: Boolean(storage.autoBackup),
    })
  }, [storage])

  if (query.error) return <div><PageHeader title="数据存储" /><ErrorBlock error={query.error} onRetry={() => query.reload()} /></div>
  if (query.loading && !storage) return <div><PageHeader title="数据存储" /><LoadingBlock label="正在读取存储信息…" rows={5} /></div>
  if (!storage) return <div><PageHeader title="数据存储" /><ErrorBlock error="未返回存储信息" /></div>

  const pickDirForDb = async () => {
    const file = await pickFile()
    if (!file) {
      toast('当前环境不能打开系统文件选择器，请手动输入目录路径。', 'warning')
      return
    }
    setForm({ ...form, dbPath: dirNameOf(file) || file })
    toast('已定位目录：' + (dirNameOf(file) || file), 'success')
  }

  const pickExistingDb = async () => {
    const file = await pickFile()
    if (!file) {
      toast('当前环境不能打开系统文件选择器，请手动输入 .sqlite 文件路径。', 'warning')
      return
    }
    setForm({ ...form, dbPath: file, mode: 'open' })
    toast('已选择数据库文件：' + baseNameOf(file), 'success')
  }

  const saveSettings = async () => {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await api.put('/storage', { backupDir: form.backupDir, autoBackup: form.autoBackup })
      toast('存储设置已保存', 'success')
      query.reload()
      refreshBootstrap()
    } catch (err) {
      setError(err.message || '保存失败')
    } finally {
      setBusy(false)
    }
  }

  const switchDatabase = async () => {
    const target = String(form.dbPath || '').trim()
    if (!target) {
      setError('请填写新的数据库路径。')
      return
    }
    const isOpen = form.mode === 'open'
    const ok = await confirm({
      title: isOpen ? '打开已有数据库' : '迁移数据库到新位置',
      description: isOpen
        ? '将关闭当前账套并打开「' + target + '」。该文件必须是本插件的 SQLite 账套；打开前会修改当前存储设置。'
        : '将当前账套复制到「' + target + '」并切换过去。迁移前会自动备份当前数据库，源文件保留在原处作为快照。',
      confirmText: isOpen ? '打开数据库' : '开始迁移',
      danger: false,
    })
    if (!ok) return
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const result = await api.put('/storage', { path: target, mode: form.mode })
      setNotice(result.changed ? '存储位置已切换，当前账套：' + result.storage.dbPath : '存储位置未变化。')
      toast('存储位置已切换', 'success')
      query.reload()
      refreshBootstrap()
    } catch (err) {
      setError(err.message || '切换失败')
    } finally {
      setBusy(false)
    }
  }

  const openFolder = async () => {
    const ok = await showItemInFolder(storage.dbPath)
    if (!ok) toast('无法打开文件夹，可手动复制路径到访达或资源管理器。', 'warning')
  }

  return (
    <div>
      <PageHeader
        title="数据存储"
        subtitle="账套保存在本机 SQLite 文件中；可迁移到其他磁盘、打开已有账套，并配置自动备份目录。"
        actions={(
          <>
            <Button icon="refresh" onClick={() => query.reload()}>刷新</Button>
            <Button icon="database" onClick={() => navigate('backup')}>备份恢复</Button>
          </>
        )}
      />
      {error ? <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}><Icon name="alert-circle" size={14} />{error}</div> : null}
      {notice ? <div className="erp-warning-box is-info" style={{ marginBottom: 12 }}><Icon name="check-circle" size={14} />{notice}</div> : null}

      <div className="erp-kpi-grid" style={{ marginBottom: 12 }}>
        <div className="erp-card" style={{ padding: 13 }}>
          <div className="erp-kpi-label">当前数据库</div>
          <div style={{ marginTop: 6, fontSize: 12, wordBreak: 'break-all', lineHeight: 1.5 }}>{storage.dbPath}</div>
          <div className="erp-kpi-foot">{formatSize(storage.size)} · SQLite WAL · {storage.exists ? '在线' : '未创建'}</div>
        </div>
        <div className="erp-card" style={{ padding: 13 }}>
          <div className="erp-kpi-label">存储根目录</div>
          <div style={{ marginTop: 6, fontSize: 12, wordBreak: 'break-all' }}>{storage.root}</div>
          <div className="erp-kpi-foot">配置、备份与导出的默认位置</div>
        </div>
        <div className="erp-card" style={{ padding: 13 }}>
          <div className="erp-kpi-label">备份目录</div>
          <div style={{ marginTop: 6, fontSize: 12, wordBreak: 'break-all' }}>{storage.backupDir}</div>
          <div className="erp-kpi-foot">{storage.autoBackup ? '每天首次打开自动备份' : '自动备份已关闭'}</div>
        </div>
        <div className="erp-card" style={{ padding: 13 }}>
          <div className="erp-kpi-label">最近备份</div>
          <div style={{ marginTop: 6, fontSize: 12, wordBreak: 'break-all' }}>{storage.lastBackupFile ? baseNameOf(storage.lastBackupFile) : '尚未备份'}</div>
          <div className="erp-kpi-foot">{storage.lastBackupAt ? dateTime(storage.lastBackupAt) : '可在备份恢复页立即创建'}</div>
        </div>
      </div>

      <div className="erp-split-2">
        <Section title="数据库位置" icon="hard-drive">
          <div className="erp-form-grid is-1">
            <Field label="数据库文件或目录路径">
              <Input value={form.dbPath} onChange={(event) => setForm({ ...form, dbPath: event.target.value })} placeholder={storage.defaultDbPath} />
            </Field>
          </div>
          <div className="erp-row" style={{ marginTop: 8 }}>
            <Button size="sm" icon="folder" onClick={pickDirForDb}>{bridgeAvailable() ? '选择目录' : '手动输入目录'}</Button>
            <Button size="sm" icon="file-text" onClick={pickExistingDb}>{bridgeAvailable() ? '选择已有账套' : '输入已有账套路径'}</Button>
          </div>
          <div className="erp-divider" />
          <div className="erp-form-grid">
            <Field label="操作方式" hint="迁移会复制当前账套并切换；打开已有账套会直接使用目标文件。">
              <Select
                value={form.mode}
                onChange={(event) => setForm({ ...form, mode: event.target.value })}
                options={[{ value: 'move', label: '迁移当前账套到新位置' }, { value: 'open', label: '打开已有账套文件' }]}
              />
            </Field>
            <Field label="当前文件大小"><Input value={formatSize(storage.size)} disabled /></Field>
          </div>
          <div className="erp-row" style={{ justifyContent: 'flex-end', marginTop: 12 }}>
            <Button icon="hard-drive" onClick={openFolder}>在文件夹中显示</Button>
            <Button icon="arrow-right" variant="primary" onClick={switchDatabase} busy={busy}>
              {form.mode === 'open' ? '打开数据库' : '迁移并切换'}
            </Button>
          </div>
          <div className="erp-warning-box is-warn" style={{ marginTop: 12 }}>
            <Icon name="alert-triangle" size={14} />
            <span>迁移前会自动生成 pre-switch 备份。请勿同时用其他程序写入同一个 .sqlite 文件，避免锁冲突。</span>
          </div>
        </Section>

        <Section title="备份策略" icon="database">
          <div className="erp-form-grid is-1">
            <Field label="备份目录">
              <Input value={form.backupDir} onChange={(event) => setForm({ ...form, backupDir: event.target.value })} placeholder={storage.defaultBackupDir} />
            </Field>
            <Field label="自动备份" hint="每天首次打开 ERP 时备份一次，保留最近 30 份自动备份。">
              <Switch checked={form.autoBackup} onChange={(value) => setForm({ ...form, autoBackup: value })} label={form.autoBackup ? '开启' : '关闭'} />
            </Field>
          </div>
          <div className="erp-row" style={{ justifyContent: 'flex-end', marginTop: 10 }}>
            <Button icon="save" variant="primary" onClick={saveSettings} busy={busy}>保存设置</Button>
          </div>
          <div className="erp-divider" />
          <div className="erp-list-row">
            <div className="erp-list-main">
              <b>数据库引擎</b>
              <span>SQLite（node:sqlite，WAL 模式，外键约束开启）</span>
            </div>
            <Badge tone="accent">本地文件</Badge>
          </div>
          <div className="erp-list-row">
            <div className="erp-list-main">
              <b>账套文件</b>
              <span>{baseNameOf(storage.dbPath)}</span>
            </div>
            <Badge tone={storage.exists ? 'success' : 'danger'}>{storage.exists ? '已就绪' : '缺失'}</Badge>
          </div>
          <div className="erp-list-row">
            <div className="erp-list-main">
              <b>WAL 附属文件</b>
              <span>{storage.wal ? '存在（正在写入或上次未完全检查点）' : '无'}</span>
            </div>
            <Badge tone="neutral">{storage.wal ? 'WAL' : '正常'}</Badge>
          </div>
        </Section>
      </div>
    </div>
  )
}
