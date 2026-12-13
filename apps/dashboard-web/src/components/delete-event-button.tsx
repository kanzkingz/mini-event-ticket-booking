'use client'

import { useTransition } from 'react'

import { deleteEventAction } from '@/app/actions'

export function DeleteEventButton({ id, title, disabled }: { id: string; title: string; disabled: boolean }) {
  const [pending, start] = useTransition()
  return (
    <button
      disabled={disabled || pending}
      title={disabled ? 'Seats are taken: it can no longer be deleted' : undefined}
      onClick={() => {
        if (!confirm(`Delete "${title}"? This cannot be undone.`)) return
        start(async () => {
          const res = await deleteEventAction(id)
          if (res.error) alert(res.error)
        })
      }}
      className="rounded-lg border border-red-200 px-3 py-1.5 text-sm text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
    >
      {pending ? '…' : 'Delete'}
    </button>
  )
}
