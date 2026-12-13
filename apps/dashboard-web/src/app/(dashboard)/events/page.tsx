import type { EventDto } from '@mini/shared'
import Link from 'next/link'

import { Progress } from '@/components/charts'
import { DeleteEventButton } from '@/components/delete-event-button'
import { ButtonLink, Card, PageHeader, td, th } from '@/components/ui'
import { api } from '@/lib/api'
import { formatDate, formatPrice } from '@/lib/format'

export default async function EventsPage() {
  const events = await api<EventDto[]>('/events')
  return (
    <div className="space-y-6">
      <PageHeader title="Events" subtitle={`${events.length} events`} action={<ButtonLink href="/events/new">+ New event</ButtonLink>} />
      <Card className="overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[var(--line)]">
              <th className={th}>Event</th>
              <th className={th}>Date</th>
              <th className={`${th} text-right`}>Price</th>
              <th className={th}>Seats taken</th>
              <th className={th} />
            </tr>
          </thead>
          <tbody>
            {events.map((e) => {
              const taken = e.totalSeats - e.availableSeats
              return (
                <tr key={e.id} className="border-b border-[var(--line)] last:border-0">
                  <td className={td}>
                    <p className="font-medium">{e.title}</p>
                    <p className="text-xs text-[var(--muted)]">{e.venue}</p>
                  </td>
                  <td className={`${td} whitespace-nowrap`}>{formatDate(e.date)}</td>
                  <td className={`${td} text-right`}>{formatPrice(e.price)}</td>
                  <td className={td}>
                    <p className="mb-1 text-xs">{taken} / {e.totalSeats}</p>
                    <Progress value={taken} max={e.totalSeats} />
                  </td>
                  <td className={`${td} whitespace-nowrap text-right`}>
                    <div className="flex justify-end gap-2">
                      <Link href={`/bookings?eventId=${e.id}`} className="rounded-lg border border-[var(--line)] px-3 py-1.5">Bookings</Link>
                      <Link href={`/events/${e.id}/edit`} className="rounded-lg border border-[var(--line)] px-3 py-1.5">Edit</Link>
                      <DeleteEventButton id={e.id} title={e.title} disabled={taken > 0} />
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </Card>
    </div>
  )
}
