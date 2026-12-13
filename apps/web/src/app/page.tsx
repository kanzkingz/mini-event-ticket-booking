import type { EventDto } from '@mini/shared'
import Link from 'next/link'

import { ErrorBox } from '@/components/error-box'
import { SeatsBadge } from '@/components/seats-badge'
import { ApiError, api } from '@/lib/api'
import { formatDate, formatPrice } from '@/lib/format'

export const dynamic = 'force-dynamic'

/** Server Component: fetched on the server, through the gateway, on every request. */
export default async function EventsPage() {
  let events: EventDto[] = []
  let error: string | undefined
  try {
    events = await api<EventDto[]>('/events')
  } catch (e) {
    error = e instanceof ApiError ? e.message : 'Could not load events'
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Upcoming events</h1>
        <p className="text-[var(--muted)]">Pick an event and grab your seats before they are gone.</p>
      </div>
      <ErrorBox message={error} />
      <ul className="grid gap-4 sm:grid-cols-2">
        {events.map((e) => (
          <li key={e.id}>
            <Link
              href={`/events/${e.id}`}
              className="block h-full space-y-3 rounded-2xl border border-[var(--line)] bg-[var(--card)] p-5 transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-lg font-semibold">{e.title}</h2>
                <span className="shrink-0 font-semibold text-[var(--brand)]">{formatPrice(e.price)}</span>
              </div>
              <p className="text-sm text-[var(--muted)]">
                {formatDate(e.date)} · {e.venue}
              </p>
              <SeatsBadge available={e.availableSeats} total={e.totalSeats} />
            </Link>
          </li>
        ))}
      </ul>
      {!error && events.length === 0 && <p className="text-[var(--muted)]">No events yet.</p>}
    </div>
  )
}
