import type { EventDto } from '@mini/shared'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { BookForm } from '@/components/book-form'
import { SeatsBadge } from '@/components/seats-badge'
import { ApiError, api } from '@/lib/api'
import { formatDate, formatPrice } from '@/lib/format'

export default async function EventPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  let event: EventDto
  try {
    event = await api<EventDto>(`/events/${id}`)
  } catch (e) {
    if (e instanceof ApiError && (e.status === 404 || e.status === 400)) notFound()
    throw e
  }

  return (
    <div className="space-y-6">
      <Link href="/" className="text-sm text-[var(--muted)] hover:text-[var(--brand)]">
        ← All events
      </Link>
      <div className="grid gap-6 md:grid-cols-[1fr_320px]">
        <section className="space-y-4 rounded-2xl bg-[var(--card)] p-7">
          <h1 className="text-3xl font-bold">{event.title}</h1>
          <p className="text-[var(--muted)]">
            {formatDate(event.date)} · {event.venue}
          </p>
          <SeatsBadge available={event.availableSeats} total={event.totalSeats} />
          <p className="leading-relaxed">{event.description}</p>
        </section>
        <aside className="h-fit space-y-4 rounded-2xl bg-[var(--card)] p-6">
          <p className="text-2xl font-bold text-[var(--brand)]">
            {formatPrice(event.price)}
            {event.price > 0 && <span className="text-sm font-normal text-[var(--muted)]"> / ticket</span>}
          </p>
          <BookForm eventId={event.id} price={event.price} available={event.availableSeats} />
        </aside>
      </div>
    </div>
  )
}
