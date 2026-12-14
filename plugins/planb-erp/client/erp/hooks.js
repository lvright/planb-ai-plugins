/**
 * 客户端共享 hooks 与 ERP 上下文。
 *
 * useErp 提供全局状态（公司、期间、导航、提示、确认框）；useQuery 负责
 * 带参数的只读请求与重取。页面不直接操作宿主窗口状态。
 */
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { api } from './api.js'

export const ErpContext = createContext(null)

export function useErp() {
  const value = useContext(ErpContext)
  if (!value) throw new Error('ERP 页面必须在 ErpContext 内渲染。')
  return value
}

export function useQuery(path, params = {}, options = {}) {
  const enabled = options.enabled === undefined ? true : Boolean(options.enabled)
  const [tick, setTick] = useState(0)
  const [state, setState] = useState({ data: null, loading: enabled, error: null })
  const key = useMemo(() => JSON.stringify(params || {}), [JSON.stringify(params || {})])
  const aliveRef = useRef(true)
  useEffect(() => {
    aliveRef.current = true
    return () => { aliveRef.current = false }
  }, [])
  useEffect(() => {
    if (!enabled) {
      setState((prev) => ({ ...prev, loading: false }))
      return undefined
    }
    let cancelled = false
    setState((prev) => ({ ...prev, loading: true, error: null }))
    api.get(path, params)
      .then((data) => {
        if (cancelled) return
        setState({ data, loading: false, error: null })
      })
      .catch((error) => {
        if (cancelled) return
        setState({ data: null, loading: false, error })
      })
    return () => { cancelled = true }
  }, [path, key, enabled, tick])
  const reload = useCallback(() => setTick((value) => value + 1), [])
  return { ...state, reload }
}

export function useMemoObject(value) {
  const ref = useRef(value)
  const text = JSON.stringify(value)
  if (JSON.stringify(ref.current) !== text) ref.current = value
  return ref.current
}

export function useDebounced(value, delay = 260) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])
  return debounced
}

export function useBusy() {
  const [busy, setBusy] = useState(false)
  const run = useCallback(async (task) => {
    setBusy(true)
    try {
      return await task()
    } finally {
      setBusy(false)
    }
  }, [])
  return { busy, run }
}

/** 把数组按字段聚合成下拉选项，避免每页重复写 map。 */
export function optionsOf(rows, valueKey, labelKey, extra) {
  return (Array.isArray(rows) ? rows : []).map((row) => {
    const item = { value: row[valueKey], label: row[labelKey] }
    if (extra) Object.assign(item, extra(row))
    return item
  })
}

export function useLocalState(key, initial) {
  const [value, setValue] = useState(() => {
    try {
      const saved = window.localStorage.getItem(key)
      return saved === null ? initial : JSON.parse(saved)
    } catch {
      return initial
    }
  })
  const update = useCallback((next) => {
    setValue((prev) => {
      const result = typeof next === 'function' ? next(prev) : next
      try { window.localStorage.setItem(key, JSON.stringify(result)) } catch { /* 存储不可用时只保留内存状态 */ }
      return result
    })
  }, [key])
  return [value, update]
}
