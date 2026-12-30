'use client'

import { useCallback, useEffect, useState } from 'react'
import { api, ApiError } from '@/lib/client/session'

/**
 * Loads one API path, again whenever it changes. `loading` is true until the current path has an
 * answer; a reload keeps showing the last answer until the new one arrives.
 */
export function useApiData<T>(path: string | null) {
  const [state, setState] = useState<{ path: string | null; data: T | null; error: string | null }>({
    path: null,
    data: null,
    error: null,
  })
  const load = useCallback(async () => {
    if (!path) return
    try {
      const data = await api<T>(path)
      setState({ path, data, error: null })
    } catch (e) {
      setState({ path, data: null, error: e instanceof ApiError ? e.message : 'server' })
    }
  }, [path])
  useEffect(() => {
    load()
  }, [load])
  const current = state.path === path
  return { data: current ? state.data : null, error: current ? state.error : null, loading: !current, reload: load }
}
