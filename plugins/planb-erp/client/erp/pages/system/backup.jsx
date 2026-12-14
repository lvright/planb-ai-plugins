/**
 * 备份恢复：立即备份、备份列表、恢复已有备份与自动备份策略。
 *
 * 恢复前宿主会先生成 pre-restore 备份；恢复完成后当前页面刷新 bootstrap，
 * 期间、公司信息与数据计数都会按新账套重新加载。
 */
import React, { useEffect, useState } from 'react'
import { api } from '../../api.js'
import { useErp, useQuery } from '../../hooks.js'
import { baseNameOf, bridgeAvailable, dirNameOf, pickFile, showItemInFolder } from '../../bridge.js'
import { Badge, Button, DataTable, ErrorBlock, Field, Input, LoadingBlock, PageHeader, RowActions, Section, Switch, Toolbar } from '../../ui.jsx'
import { Icon } from '../../icons.jsx'
import { dateTime } from '../../format.js'

function formatSize(bytes) {
  const value = Number(bytes) || 0
  if (value <= 0) return '0 B'
  if (value < 1024) return value + ' B'
  if (value < 1024 * 1024) return (value / 1024).toFixed(1) + ' KB'
  return (value / 1024 / 1024).toFixed(2) + ' MB'
}

export default function BackupPage() {
  const { bootstrap, toast, confirm, refreshBootstrap, navigate } = useErp()
  const storageQuery = useQuery('/storage')
  const storage = storageQuery.data ? storageQuery.data.storage : null
  const [dir, setDir] = useState('')
  const [name, setName] = useState('')
  const [restoreFile, setRestoreFile] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const listQuery = useQuery('/storage/backups', { dir }, { enabled: Boolean(dir) })

  useEffect(() => {
    if (!storage) return
    if (!dir) setDir(storage.backupDir || '')
    setName('')
  }, [storage, dir])

  if (storageQuery.error) return <div><PageHeader title="备份恢复" /><ErrorBlock error={storageQuery.error} onRetry={() => storageQuery.reload()} /></div>
  if (storageQuery.loading && !storage) return <div><PageHeader title="备份恢复" /><LoadingBlock label="正在读取备份配置…" rows={4} /></div>
  if (!storage) return <div><PageHeader title="备份恢复" /><ErrorBlock error="未返回存储信息" /></div>

  const backups = (listQuery.data && Array.isArray(listQuery.data.rows)) ? listQuery.data.rows : []

  const createBackup = async () => {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const result = await api.post('/storage/backup', { dir, name: name || undefined })
      setNotice('已创建备份：' + result.backup.file + '（' + formatSize(result.backup.size) + '）')
      toast('备份已创建', 'success')
      listQuery.reload()
      storageQuery.reload()
    } catch (err) {
      setError(err.message || '备份失败')
    } finally {
      setBusy(false)
    }
  }

  const chooseDir = async () => {
    const file = await pickFile()
    if (!file) {
      toast('当前环境不能打开系统文件选择器，请手动输入目录。', 'warning')
      return
    }
    setDir(dirNameOf(file) || file)
  }

  const chooseRestoreFile = async () => {
    const file = await pickFile()
    if (!file) {
      toast('当前环境不能打开系统文件选择器，请手动输入备份文件路径。', 'warning')
      return
    }
    setRestoreFile(file)
  }

  const restore = async () => {
    const file = String(restoreFile || '').trim()
    if (!file) {
      setError('请选择要恢复的备份文件。')
      return
    }
    const ok = await confirm({
      title: '恢复数据库',
      description: '将用「' + baseNameOf(file) + '」覆盖当前账套。恢复前宿主会自动创建 pre-restore 安全备份；当前页面会重新加载数据。',
      confirmText: '覆盖恢复',
      danger: true,
    })
    if (!ok) return
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await api.post('/storage/restore', { file })
      setNotice('已恢复：' + file + '，安全备份：' + baseNameOf((await api.get('/storage')).storage.lastBackupFile || ''))
      toast('数据库已恢复', 'success')
      refreshBootstrap()
      storageQuery.reload()
      listQuery.reload()
    } catch (err) {
      setError(err.message || '恢复失败')
    } finally {
      setBusy(false)
    }
  }

  const toggleAutoBackup = async (value) => {
    setBusy(true)
    try {
      await api.put('/storage', { autoBackup: value })
      toast(value ? '已开启自动备份' : '已关闭自动备份', 'success')
      storageQuery.reload()
      refreshBootstrap()
    } catch (err) {
      toast(err.message || '设置失败', 'danger')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <PageHeader
        title="备份恢复"
        subtitle="备份是 SQLite 在线快照，可直接复制到移动硬盘或云盘；恢复会用备份覆盖当前账套。"
        actions={(
          <>
            <Button icon="refresh" onClick={() => { storageQuery.reload(); listQuery.reload() }}>刷新</Button>
            <Button icon="hard-drive" onClick={() => navigate('storage')}>存储设置</Button>
          </>
        )}
      />
      {error ? <div className="erp-warning-box is-danger" style={{ marginBottom: 12 }}><Icon name="alert-circle" size={14} />{error}</div> : null}
      {notice ? <div className="erp-warning-box is-info" style={{ marginBottom: 12, wordBreak: 'break-all' }}><Icon name="check-circle" size={14} />{notice}</div> : null}
      <div className="erp-split-2">
        <Section title="创建备份" icon="database">
          <div className="erp-form-grid is-1">
            <Field label="备份目录">
              <Input value={dir} onChange={(event) => setDir(event.target.value)} placeholder={storage.backupDir} />
            </Field>
            <Field label="文件名备注（可选）" hint="不填则使用 planb-erp-backup-时间戳.sqlite。">
              <Input value={name} onChange={(event) => setName(event.target.value)} placeholder="如 结账前备份" />
            </Field>
          </div>
          <div className="erp-row" style={{ marginTop: 9 }}>
            <Button size="sm" icon="folder" onClick={chooseDir}>{bridgeAvailable() ? '选择目录' : '手动输入目录'}</Button>
            <span className="erp-tool-spacer" />
            <Button icon="download" variant="primary" onClick={createBackup} busy={busy}>立即备份</Button>
          </div>
          <div className="erp-divider" />
          <div className="erp-row is-between">
            <div>
              <div className="erp-strong" style={{ fontSize: 12.5 }}>自动备份</div>
              <div className="erp-small erp-muted">每天首次打开 ERP 时自动备份，保留最近 30 份。</div>
            </div>
            <Switch checked={Boolean(storage.autoBackup)} onChange={toggleAutoBackup} />
          </div>
        </Section>
        <Section title="恢复数据库" icon="rotate-ccw">
          <div className="erp-warning-box is-warn" style={{ marginBottom: 10 }}>
            <Icon name="alert-triangle" size={14} />
            <span>恢复是不可逆操作。恢复前会先备份当前账套，但页面上的筛选与选中状态会重置。</span>
          </div>
          <div className="erp-form-grid is-1">
            <Field label="备份文件路径">
              <Input value={restoreFile} onChange={(event) => setRestoreFile(event.target.value)} placeholder="/path/to/planb-erp-backup-xxx.sqlite" />
            </Field>
          </div>
          <div className="erp-row" style={{ marginTop: 9, justifyContent: 'flex-end' }}>
            <Button size="sm" icon="file-text" onClick={chooseRestoreFile}>{bridgeAvailable() ? '选择备份文件' : '手动输入路径'}</Button>
            <Button variant="danger" icon="rotate-ccw" onClick={restore} busy={busy}>恢复此备份</Button>
          </div>
        </Section>
      </div>

      <div style={{ marginTop: 14 }}>
        <Section title="备份列表" icon="history" extra={
          <div className="erp-row">
            <span className="erp-small erp-muted">{listQuery.data ? listQuery.data.dir : dir}</span>
            <Button size="xs" icon="refresh" onClick={() => listQuery.reload()}>刷新</Button>
          </div>
        } flush>
          {listQuery.error ? <div style={{ padding: 12 }}><ErrorBlock error={listQuery.error} onRetry={() => listQuery.reload()} /></div> : (
            <DataTable
              rows={backups}
              rowKey="path"
              loading={listQuery.loading}
              columns={[
                { key: 'name', title: '备份文件', render: (row) => <span className="erp-strong">{row.name}</span> },
                { key: 'size', title: '大小', width: 110, align: 'right', render: (row) => formatSize(row.size) },
                { key: 'mtime', title: '创建时间', width: 170, render: (row) => dateTime(row.mtime) },
                {
                  key: 'actions', title: '操作', width: 80, align: 'center',
                  render: (row) => {
                    const items = [
                      {
                        key: 'locate', icon: 'folder', label: '在文件夹中定位',
                        onClick: () => showItemInFolder(row.path).then((ok) => { if (!ok) toast('无法在文件夹中显示', 'warning') }),
                      },
                      {
                        key: 'restore', icon: 'rotate-ccw', label: '选择此备份用于恢复',
                        onClick: () => { setRestoreFile(row.path); toast('已选择恢复文件，请在右侧确认恢复', 'success') },
                      },
                    ]
                    return <RowActions items={items} />
                  },
                },
              ]}
              emptyTitle="目录里还没有备份"
              emptyDescription="点击「立即备份」创建第一份快照，或修改备份目录。"
              emptyAction={<Button size="sm" variant="primary" icon="download" onClick={createBackup} busy={busy}>立即备份</Button>}
            />
          )}
        </Section>
      </div>
    </div>
  )
}
