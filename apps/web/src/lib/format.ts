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
