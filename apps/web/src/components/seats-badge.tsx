export function SeatsBadge({ available, total }: { available: number; total: number }) {
  if (available === 0)
    return <span className="rounded-full bg-zinc-200 px-2.5 py-1 text-xs font-medium text-zinc-600">Sold out</span>
  const low = available / total <= 0.2
  return (
    <span
      className={`rounded-full px-2.5 py-1 text-xs font-medium ${
        low ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
      }`}
    >
      {available} / {total} seats left
    </span>
  )
}
