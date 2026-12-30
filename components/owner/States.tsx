'use client'

import type { OwnerDict } from '@/lib/dict/owner'

/** Loading, error (with retry) and empty states shared by the owner tabs. */
export function Loading({ text }: { text: string }) {
  return (
    <p className="py-6 text-ink/70" role="status">
      {text}
    </p>
  )
}

export function Failed({ o, code, retry }: { o: OwnerDict; code: string; retry: () => void }) {
  return (
    <div className="notice notice-error my-4" role="alert">
      {o.errors[code] ?? o.errors.server}{' '}
      <button className="font-semibold underline" onClick={retry}>
        ↻
      </button>
    </div>
  )
}

export function Empty({ text }: { text: string }) {
  return <p className="notice notice-info my-4">{text}</p>
}
