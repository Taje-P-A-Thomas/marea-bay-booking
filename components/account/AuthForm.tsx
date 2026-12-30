'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import type { Locale } from '@/lib/catalog'
import { accountText } from '@/lib/dict/account'
import { ApiError, signIn, signInDemo, signUp } from '@/lib/client/session'

// Sign in, create an account, or step into a shared demo account with one tap.
export default function AuthForm({ locale, offline }: { locale: Locale; offline: boolean }) {
  const a = accountText[locale]
  const router = useRouter()
  const [mode, setMode] = useState<'signin' | 'signup'>('signin')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState<null | 'form' | 'guest' | 'owner'>(null)
  const [err, setErr] = useState('')

  const message = (e: unknown) => a.errors[e instanceof ApiError ? e.message : 'server'] ?? a.errors.server

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setErr('')
    if (mode === 'signup' && password.length < 8) return setErr(a.errors.bad_password)
    setBusy('form')
    try {
      if (mode === 'signup') await signUp(name, email, password)
      else await signIn(email, password)
    } catch (e) {
      setErr(message(e))
    } finally {
      setBusy(null)
    }
  }

  async function demo(as: 'guest' | 'owner') {
    setErr('')
    setBusy(as)
    try {
      await signInDemo(as)
      if (as === 'owner') router.push(`/${locale}/owner`)
    } catch (e) {
      setErr(message(e))
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="card-shadow mx-auto max-w-md rounded-3xl bg-white p-6 sm:p-8">
      {offline && <p className="notice notice-pending mb-5">{a.errors.offline}</p>}
      <div className="mb-6 grid grid-cols-2 gap-1 rounded-full bg-sand p-1" role="tablist">
        {(['signin', 'signup'] as const).map((m) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={mode === m}
            onClick={() => {
              setMode(m)
              setErr('')
            }}
            className={`min-h-11 rounded-full text-sm font-semibold transition ${mode === m ? 'bg-white shadow' : 'text-ink/70'}`}
          >
            {m === 'signin' ? a.signIn : a.signUp}
          </button>
        ))}
      </div>
      <form onSubmit={submit} className="grid gap-4" noValidate>
        {mode === 'signup' && (
          <label>
            <span className="label">{a.name}</span>
            <input
              className="field"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
              required
              minLength={2}
              maxLength={80}
            />
          </label>
        )}
        <label>
          <span className="label">{a.email}</span>
          <input
            className="field"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
            maxLength={120}
          />
        </label>
        <label>
          <span className="label">{a.password}</span>
          <input
            className="field"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
            required
            minLength={mode === 'signup' ? 8 : 1}
            maxLength={200}
            aria-describedby={mode === 'signup' ? 'pw-hint' : undefined}
          />
          {mode === 'signup' && (
            <span id="pw-hint" className="mt-1 block text-xs text-ink/70">
              {a.passwordHint}
            </span>
          )}
        </label>
        {err && (
          <p className="notice notice-error" role="alert">
            {err}
          </p>
        )}
        <button className="btn btn-primary" disabled={busy !== null || !email || !password}>
          {busy === 'form' ? a.loading : mode === 'signup' ? a.signUpCta : a.signInCta}
        </button>
      </form>
      <p className="my-5 text-center text-xs font-semibold uppercase tracking-wider text-ink/70">{a.or}</p>
      <div className="grid gap-3">
        <button type="button" className="btn btn-line min-h-11" onClick={() => demo('guest')} disabled={busy !== null}>
          {busy === 'guest' ? a.loading : a.demoGuest}
        </button>
        <button type="button" className="btn btn-line min-h-11" onClick={() => demo('owner')} disabled={busy !== null}>
          {busy === 'owner' ? a.loading : a.demoOwner}
        </button>
      </div>
      <p className="mt-3 text-xs text-ink/70">{a.demoNote}</p>
    </div>
  )
}
