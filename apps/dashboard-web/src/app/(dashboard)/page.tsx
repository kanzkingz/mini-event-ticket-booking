import type { AdminOverview } from '@mini/shared'
import Link from 'next/link'

import { BarChart, StackedBar } from '@/components/charts'
import { Card, PageHeader, StatCard, td, th } from '@/components/ui'
import { api } from '@/lib/api'
import { formatNumber, formatPrice } from '@/lib/format'

export default async function OverviewPage() {
  const o = await api<AdminOverview>('/admin/overview')
  const { PENDING, CONFIRMED, FAILED } = o.bookings.byStatus
  const occupancy = o.totalSeats ? Math.round((o.seatsTaken / o.totalSeats) * 100) : 0
  const short = (d: string) => d.slice(8) + '/' + d.slice(5, 7)

  return (
    <div className="space-y-6">
      <PageHeader title="Overview" subtitle="Sales and bookings across all events" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Revenue (confirmed)" value={formatPrice(CONFIRMED.revenue)} hint={`${formatPrice(PENDING.revenue)} still pending`} />
        <StatCard label="Tickets sold" value={formatNumber(CONFIRMED.tickets)} hint={`${CONFIRMED.count} confirmed bookings`} />
        <StatCard label="Seat occupancy" value={`${occupancy}%`} hint={`${formatNumber(o.seatsTaken)} of ${formatNumber(o.totalSeats)} seats · ${o.events} events`} />
        <StatCard label="Users" value={formatNumber(o.users)} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="mb-4 font-semibold">Bookings per day (last 14 days)</h2>
          <BarChart data={o.bookings.daily.map((d) => ({ label: short(d.date), value: d.bookings }))} />
        </Card>
        <Card>
          <h2 className="mb-4 font-semibold">Confirmed revenue per day</h2>
          <BarChart data={o.bookings.daily.map((d) => ({ label: short(d.date), value: d.revenue }))} format={formatPrice} />
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_2fr]">
        <Card>
          <h2 className="mb-4 font-semibold">Bookings by status</h2>
          <StackedBar
            parts={[
              { label: 'Confirmed', value: CONFIRMED.count, color: 'bg-emerald-500' },
              { label: 'Pending', value: PENDING.count, color: 'bg-amber-400' },
              { label: 'Failed', value: FAILED.count, color: 'bg-red-400' },
            ]}
          />
          <Link href="/bookings?status=PENDING" className="mt-4 inline-block text-sm text-[var(--brand)] underline">
            See pending bookings →
          </Link>
        </Card>
        <Card className="overflow-x-auto p-0">
          <h2 className="px-5 pt-5 font-semibold">Top events</h2>
          <table className="mt-2 w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--line)]">
                <th className={th}>Event</th>
                <th className={`${th} text-right`}>Tickets</th>
                <th className={`${th} text-right`}>Revenue</th>
              </tr>
            </thead>
            <tbody>
              {o.bookings.perEvent.map((e) => (
                <tr key={e.eventId} className="border-b border-[var(--line)] last:border-0">
                  <td className={td}>
                    <Link href={`/bookings?eventId=${e.eventId}`} className="hover:text-[var(--brand)]">{e.title}</Link>
                  </td>
                  <td className={`${td} text-right`}>{formatNumber(e.tickets)}</td>
                  <td className={`${td} text-right font-medium`}>{formatPrice(e.revenue)}</td>
                </tr>
              ))}
              {o.bookings.perEvent.length === 0 && (
                <tr><td className={`${td} text-[var(--muted)]`} colSpan={3}>No confirmed sales yet.</td></tr>
              )}
            </tbody>
          </table>
        </Card>
      </div>
    </div>
  )
}
