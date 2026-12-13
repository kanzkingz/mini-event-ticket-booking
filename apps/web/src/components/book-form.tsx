'use client'

import { useActionState } from 'react'

import { type FormState, bookAction } from '@/app/actions'
import { ErrorBox } from './error-box'

export function BookForm({ eventId, price, available }: { eventId: string; price: number; available: number }) {
  const [state, action, pending] = useActionState<FormState, FormData>(bookAction, {})
  const max = Math.min(10, available)
  if (available === 0) return <p className="font-medium text-[var(--muted)]">This event is sold out.</p>
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="eventId" value={eventId} />
      <label className="block space-y-1 text-sm">
        <span>Tickets</span>
        <select
          name="quantity"
          defaultValue={1}
          className="w-full rounded-lg border border-[var(--line)] bg-white px-3 py-2"
        >
          {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
            <option key={n} value={n}>
              {n} × {price === 0 ? 'Free' : `฿${price.toLocaleString('en-US')}`}
            </option>
          ))}
        </select>
      </label>
      <ErrorBox message={state.error} />
      <button
        disabled={pending}
        className="w-full rounded-lg bg-[var(--brand)] py-3 font-semibold text-[var(--brand-ink)] disabled:opacity-60"
      >
        {pending ? 'Reserving…' : 'Book now'}
      </button>
    </form>
  )
}
