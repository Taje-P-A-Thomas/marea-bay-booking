'use client'

import { useCallback, useEffect, useState } from 'react'

// The browser side of accounts: the session token lives in localStorage and goes out as
// `Authorization: Bearer …`. Every call has a timeout; a 503 means the accounts server is offline,
// and the site keeps working signed out (booking and "My booking" by reference still work).

export type Account = { id: number; email: string; name: string; role: 'guest' | 'owner'; demo: boolean }

const KEY = 'mb-session'
const EVENT = 'mb-session'

export const getToken = () => {
  try {
    return localStorage.getItem(KEY)
  } catch {
    return null
  }
}

function setToken(token: string | null) {
  try {
    if (token) localStorage.setItem(KEY, token)
    else localStorage.removeItem(KEY)
  } catch {}
  window.dispatchEvent(new Event(EVENT))
}

export class ApiError extends Error {
  readonly status: number
  constructor(status: number, code: string) {
    super(code)
    this.status = status
  }
}

/** JSON call to this site's API with the session attached; throws ApiError with the server's code. */
export async function api<T>(
  path: string,
  init: { method?: string; body?: unknown; timeoutMs?: number } = {},
): Promise<T> {
  const token = getToken()
  const headers: Record<string, string> = {}
  if (init.body !== undefined) headers['content-type'] = 'application/json'
  if (token) headers.authorization = `Bearer ${token}`
  let r: Response
  try {
    r = await fetch(path, {
      method: init.method ?? (init.body === undefined ? 'GET' : 'POST'),
      headers,
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      cache: 'no-store',
      signal: AbortSignal.timeout(init.timeoutMs ?? 12000),
    })
  } catch {
    throw new ApiError(0, 'offline')
  }
  if (r.status === 401 && token && path !== '/api/auth') setToken(null)
  const data = await r.json().catch(() => ({}))
  if (!r.ok) throw new ApiError(r.status, (data as { error?: string }).error || 'server')
  return data as T
}

/** Downloads a file from the API with the session attached (the owner's CSV). */
export async function download(path: string, filename: string) {
  const token = getToken()
  const r = await fetch(path, {
    headers: token ? { authorization: `Bearer ${token}` } : {},
    signal: AbortSignal.timeout(20000),
  })
  if (!r.ok) throw new ApiError(r.status, 'server')
  const url = URL.createObjectURL(await r.blob())
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

type AuthAnswer = { user: Account; token: string }

export const signUp = async (name: string, email: string, password: string) =>
  setToken((await api<AuthAnswer>('/api/auth', { body: { action: 'signup', name, email, password } })).token)
export const signIn = async (email: string, password: string) =>
  setToken((await api<AuthAnswer>('/api/auth', { body: { action: 'signin', email, password } })).token)
export const signInDemo = async (as: 'guest' | 'owner') =>
  setToken((await api<AuthAnswer>('/api/auth', { body: { action: 'demo', as } })).token)
export async function signOut() {
  await api('/api/auth', { body: { action: 'signout' } }).catch(() => {})
  setToken(null)
}

/**
 * The signed-in account, kept in step across components and tabs.
 * status: 'loading' | 'signed-out' | 'signed-in' | 'offline' (the accounts server can't be reached).
 */
export function useAccount() {
  const [account, setAccount] = useState<Account | null>(null)
  const [status, setStatus] = useState<'loading' | 'signed-out' | 'signed-in' | 'offline'>('loading')
  const load = useCallback(async () => {
    const token = getToken()
    try {
      const { user } = token ? await api<{ user: Account | null }>('/api/auth') : await Promise.resolve({ user: null })
      setAccount(user)
      setStatus(user ? 'signed-in' : 'signed-out')
      if (!user && token) setToken(null)
    } catch (e) {
      setStatus(e instanceof ApiError && e.status !== 503 && e.status !== 0 ? 'signed-out' : 'offline')
    }
  }, [])
  useEffect(() => {
    load()
    const on = () => load()
    window.addEventListener(EVENT, on)
    const onStorage = (e: StorageEvent) => e.key === KEY && load()
    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener(EVENT, on)
      window.removeEventListener('storage', onStorage)
    }
  }, [load])
  return { account, status, reload: load }
}
