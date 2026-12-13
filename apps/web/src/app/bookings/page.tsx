import type { BookingDto } from '@mini/shared'
import Link from 'next/link'
import { redirect } from 'next/navigation'

import { PayButtons } from '@/components/pay-buttons'
import { StatusBadge } from '@/components/status-badge'
import { ApiError, api } from '@/lib/api'
import { formatDate, formatPrice } from '@/lib/format'

export default async function BookingsPage({
  searchParams,
}: {
  searchParams: Promise<{ highlight?: string }>
}) {
  const { highlight } = await searchParams
  let bookings: BookingDto[]
  try {
    bookings = await api<BookingDto[]>('/bookings')
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) redirect('/login?next=/bookings')
    throw e
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">My bookings</h1>
      {bookings.length === 0 && (
        <p className="text-[var(--muted)]">
          No bookings yet.{' '}
          <Link href="/" className="text-[var(--brand)] underline">
            Browse events
          </Link>
        </p>
      )}
      <ul className="space-y-3">
        {bookings.map((b) => (
          <li
            key={b.id}
            className={`space-y-3 rounded-2xl border bg-[var(--card)] p-5 ${
              b.id === highlight ? 'border-[var(--brand)] ring-2 ring-[var(--brand)]/20' : 'border-[var(--line)]'
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                {/* eventSnapshot: no call to event-service needed for history */}
                <Link href={`/events/${b.eventId}`} className="text-lg font-semibold hover:text-[var(--brand)]">
                  {b.eventSnapshot.title}
                </Link>
                <p className="text-sm text-[var(--muted)]">
                  {formatDate(b.eventSnapshot.date)} · {b.eventSnapshot.venue}
                </p>
              </div>
              <StatusBadge status={b.status} />
            </div>
            <p className="text-sm">
              {b.quantity} × {formatPrice(b.eventSnapshot.price)} ={' '}
              <span className="font-semibold">{formatPrice(b.totalPrice)}</span>
              <span className="text-[var(--muted)]"> · booked {formatDate(b.createdAt)}</span>
            </p>
            {b.status === 'PENDING' && <PayButtons bookingId={b.id} />}
            {b.status === 'FAILED' && (
              <p className="text-sm text-[var(--muted)]">Payment failed: the seats went back on sale.</p>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
