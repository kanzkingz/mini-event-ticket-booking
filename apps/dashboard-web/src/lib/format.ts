export const formatDate = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Bangkok',
  })

export const formatPrice = (thb: number) =>
  thb === 0 ? 'Free' : `฿${thb.toLocaleString('en-US')}`

export const formatNumber = (n: number) => n.toLocaleString('en-US')

/** ISO -> value for <input type="datetime-local"> in Bangkok time. */
export const toLocalInput = (iso: string) =>
  new Date(new Date(iso).getTime() + 7 * 3_600_000).toISOString().slice(0, 16)

/** <input type="datetime-local"> value (Bangkok) -> ISO. */
export const fromLocalInput = (v: string) => new Date(`${v}:00+07:00`).toISOString()
