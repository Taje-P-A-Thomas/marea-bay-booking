'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

// Fetch JSON and refresh it every `ms` while the tab is visible: the page
// always shows what is free right now.
export function useLive<T>(url: string | null, ms = 15000) {
  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(false)
  const [updatedAt, setUpdatedAt] = useState<number | null>(null)
  const current = useRef(url)
  current.current = url

  const load = useCallback(async () => {
    if (!url) return
    setLoading(true)
    try {
      const r = await fetch(url, { cache: 'no-store' })
      if (r.ok && current.current === url) {
        setData(await r.json())
        setUpdatedAt(Date.now())
      }
    } finally {
      setLoading(false)
    }
  }, [url])

  useEffect(() => {
    setData(null)
    load()
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') load()
    }, ms)
    return () => clearInterval(id)
  }, [load, ms])

  return { data, loading, updatedAt, reload: load }
}
