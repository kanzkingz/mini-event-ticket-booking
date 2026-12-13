'use client'

import type { EventDto } from '@mini/shared'
import Link from 'next/link'
import { useActionState } from 'react'

import { type FormState, saveEventAction } from '@/app/actions'
import { toLocalInput } from '@/lib/format'
import { ErrorBox } from './error-box'

const input = 'w-full rounded-lg border border-[var(--line)] bg-white px-3 py-2 outline-none focus:border-[var(--brand)]'

export function EventForm({ event }: { event?: EventDto }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveEventAction, {})
  const taken = event ? event.totalSeats - event.availableSeats : 0
  return (
    <form action={action} className="max-w-2xl space-y-4 rounded-2xl border border-[var(--line)] bg-[var(--card)] p-6">
      {event && <input type="hidden" name="id" value={event.id} />}
      <label className="block space-y-1 text-sm">
        <span>Title</span>
        <input name="title" required minLength={3} defaultValue={event?.title} className={input} />
      </label>
      <label className="block space-y-1 text-sm">
        <span>Description</span>
        <textarea name="description" rows={3} defaultValue={event?.description} className={input} />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-1 text-sm">
          <span>Venue</span>
          <input name="venue" required minLength={2} defaultValue={event?.venue} className={input} />
        </label>
        <label className="block space-y-1 text-sm">
          <span>Date & time (Bangkok)</span>
          <input name="date" type="datetime-local" required defaultValue={event && toLocalInput(event.date)} className={input} />
        </label>
        <label className="block space-y-1 text-sm">
          <span>Price (THB, 0 = free)</span>
          <input name="price" type="number" min={0} step="1" required defaultValue={event?.price ?? 0} className={input} />
        </label>
        <label className="block space-y-1 text-sm">
          <span>Total seats</span>
          <input name="totalSeats" type="number" min={Math.max(1, taken)} required defaultValue={event?.totalSeats ?? 100} className={input} />
          {event && <span className="text-xs text-[var(--muted)]">{taken} already taken: can&apos;t go lower</span>}
        </label>
      </div>
      <ErrorBox message={state.error} />
      <div className="flex gap-3">
        <button disabled={pending} className="rounded-lg bg-[var(--brand)] px-5 py-2 font-semibold text-[var(--brand-ink)] disabled:opacity-60">
          {pending ? 'Saving…' : event ? 'Save changes' : 'Create event'}
        </button>
        <Link href="/events" className="rounded-lg border border-[var(--line)] px-5 py-2">
          Cancel
        </Link>
      </div>
    </form>
  )
}
