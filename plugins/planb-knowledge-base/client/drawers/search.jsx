import React, { useEffect, useState } from 'react'
import { Icon, Button, Chip, Drawer, Field, Segmented, Range, Empty, Tag, highlight } from '../ui.jsx'
import { kb } from '../api.js'

export function SearchDrawer({ open, onClose, datasets, currentId, onOpenFile }) {
  const [ids, setIds] = useState(currentId ? [currentId] : [])
  const [query, setQuery] = useState('')
  const [topK, setTopK] = useState(8)
  const [threshold, setThreshold] = useState(0)
  const [kind, setKind] = useState('all')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    setIds(currentId ? [currentId] : datasets.map((item) => item.id))
    setResult(null)
    setError('')
  }, [open, currentId])

  function toggle(id) {
    setIds((previous) => (previous.includes(id) ? previous.filter((item) => item !== id) : previous.concat([id])))
  }

  async function run() {
    const text = query.trim()
    if (!text) { setError('请输入查询内容'); return }
    if (!ids.length) { setError('至少选一个知识库'); return }
    setLoading(true)
    setError('')
    try {
      const data = await kb.search({ ids, query: text, topK, threshold, kind })
      setResult(data)
    } catch (searchError) {
      setError(searchError.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title="搜索测试"
      subtitle="先看命中的分段，再决定要不要让模型回答"
      footer={(
        <>
          <span className="fkb-muted">
            {result ? '命中 ' + result.hits.length + ' 段 · ' + result.took + ' ms' : '支持料号、材料、板厚、图层名、图纸文字'}
          </span>
          <Button variant="primary" icon="search" onClick={run} disabled={loading}>{loading ? '检索中…' : '开始检索'}</Button>
        </>
      )}
    >
      <Field label="知识库">
        <div className="fkb-hint-chips">
          {datasets.map((dataset) => (
            <Chip key={dataset.id} active={ids.includes(dataset.id)} onClick={() => toggle(dataset.id)}>
              {dataset.name}
            </Chip>
          ))}
        </div>
      </Field>

      <Field label="查询">
        <input
          className="fkb-input"
          placeholder="例如：T301-main / 折弯半径 / M6 沉头孔 / HOLE 图层"
          value={query}
          autoFocus
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => { if (event.key === 'Enter') run() }}
        />
      </Field>

      <div className="fkb-two">
        <Field label="返回条数">
          <input
            className="fkb-input"
            type="number"
            min={1}
            max={30}
            value={topK}
            onChange={(event) => setTopK(Math.max(1, Math.min(30, Number(event.target.value) || 1)))}
          />
        </Field>
        <Field label="相关度阈值">
          <Range value={threshold} min={0} max={90} step={5} onChange={setThreshold} ariaLabel="相关度阈值" />
        </Field>
      </div>

      <Field label="类型">
        <Segmented
          size="md"
          value={kind}
          onChange={setKind}
          options={[
            { value: 'all', label: '全部' },
            { value: 'doc', label: '文档' },
            { value: 'drawing', label: '图纸' },
          ]}
        />
      </Field>

      {error ? <div className="fkb-error"><Icon name="alert" size={16} /><span>{error}</span></div> : null}

      {result ? (
        result.hits.length === 0 ? (
          <Empty icon="search" title="没有命中" desc="换个检索词，或把相关度阈值调低一点。" />
        ) : (
          <>
            <div className="fkb-result-head">
              <span>命中 {result.hits.length} 段</span>
              <span>{result.took} ms</span>
            </div>
            {result.hits.map((hit) => (
              <button
                key={hit.id}
                type="button"
                className="fkb-hit"
                onClick={() => onOpenFile(hit.datasetId, hit.path, hit.index)}
              >
                <div className="fkb-hit-top">
                  <span className={'fkb-score' + (hit.similarity < 40 ? ' is-low' : '')}>{hit.similarity}%</span>
                  <Tag tone={hit.kind === 'drawing' ? 'drawing' : 'doc'}>{hit.ext.toUpperCase()}</Tag>
                  {hit.match === 'filename' ? <Tag tone="warn">文件名</Tag> : null}
                  <span className="fkb-hit-file">{hit.name} · 分段 {hit.index + 1}</span>
                </div>
                <div className="fkb-hit-text">{highlight(hit.snippet, result.terms)}</div>
                <div className="fkb-hit-foot">
                  <span>{hit.datasetName}</span>
                  <span>·</span>
                  <span>{hit.path}</span>
                </div>
              </button>
            ))}
          </>
        )
      ) : (
        !error ? (
          <Empty icon="sparkle" title="还没有检索" desc="输入一个查询词，看看知识库里最相关的分段长什么样。" />
        ) : null
      )}
    </Drawer>
  )
}
