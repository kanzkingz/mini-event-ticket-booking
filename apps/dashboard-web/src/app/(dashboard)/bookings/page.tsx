import type { AdminBookingDto, EventDto, Paginated } from '@mini/shared'

import { StatusBadge } from '@/components/status-badge'
import { Card, PageHeader, Pagination, td, th } from '@/components/ui'
import { api } from '@/lib/api'
import { formatDate, formatPrice } from '@/lib/format'

type Search = { status?: string; eventId?: string; page?: string }

export default async function BookingsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const { status, eventId, page = '1' } = await searchParams
  const q = new URLSearchParams({ page, limit: '20' })
  if (status) q.set('status', status)
  if (eventId) q.set('eventId', eventId)
  const [data, events] = await Promise.all([
    api<Paginated<AdminBookingDto>>(`/admin/bookings?${q}`),
    api<EventDto[]>('/events'),
  ])
  const select = 'rounded-lg border border-[var(--line)] bg-white px-3 py-2 text-sm'

  return (
    <div className="space-y-6">
      <PageHeader title="Bookings" subtitle="Every booking from every user" />
      <form className="flex flex-wrap gap-3">
        <select name="status" defaultValue={status ?? ''} className={select}>
          <option value="">All statuses</option>
          <option value="PENDING">Pending</option>
          <option value="CONFIRMED">Confirmed</option>
          <option value="FAILED">Failed</option>
        </select>
        <select name="eventId" defaultValue={eventId ?? ''} className={`${select} max-w-xs`}>
          <option value="">All events</option>
          {events.map((e) => (
            <option key={e.id} value={e.id}>{e.title}</option>
          ))}
        </select>
        <button className="rounded-lg bg-[var(--ink)] px-4 py-2 text-sm font-medium text-white">Filter</button>
      </form>
      <Card className="overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[var(--line)]">
              <th className={th}>Booked</th>
              <th className={th}>Event</th>
              <th className={th}>User</th>
              <th className={`${th} text-right`}>Qty</th>
              <th className={`${th} text-right`}>Total</th>
              <th className={th}>Status</th>
            </tr>
          </thead>
          <tbody>
            {data.items.map((b) => (
              <tr key={b.id} className="border-b border-[var(--line)] last:border-0">
                <td className={`${td} whitespace-nowrap`}>{formatDate(b.createdAt)}</td>
                <td className={td}>{b.eventSnapshot.title}</td>
                <td className={td}>
                  {b.user ? (
                    <>
                      <p>{b.user.name}</p>
                      <p className="text-xs text-[var(--muted)]">{b.user.email}</p>
                    </>
                  ) : (
                    <span className="font-mono text-xs text-[var(--muted)]">{b.userId}</span>
                  )}
                </td>
                <td className={`${td} text-right`}>{b.quantity}</td>
                <td className={`${td} text-right font-medium`}>{formatPrice(b.totalPrice)}</td>
                <td className={td}><StatusBadge status={b.status} /></td>
              </tr>
            ))}
            {data.items.length === 0 && (
              <tr><td className={`${td} text-[var(--muted)]`} colSpan={6}>No bookings match.</td></tr>
            )}
          </tbody>
        </table>
      </Card>
      <Pagination page={data.page} limit={data.limit} total={data.total} params={{ status, eventId }} />
    </div>
  )
}
