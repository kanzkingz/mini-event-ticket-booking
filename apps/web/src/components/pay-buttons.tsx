'use client'

import { useState, useTransition } from 'react'

import { payAction } from '@/app/actions'
import { ErrorBox } from './error-box'

/** Stand-in for a payment gateway: pick the outcome. */
export function PayButtons({ bookingId }: { bookingId: string }) {
  const [pending, start] = useTransition()
  const [error, setError] = useState<string>()
  const pay = (success: boolean) =>
    start(async () => {
      const res = await payAction(bookingId, success)
      setError(res.error)
    })
  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <button
          disabled={pending}
          onClick={() => pay(true)}
          className="rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-60"
        >
          Simulate payment success
        </button>
        <button
          disabled={pending}
          onClick={() => pay(false)}
          className="rounded-lg border border-red-300 px-3 py-1.5 text-sm font-medium text-red-700 disabled:opacity-60"
        >
          Simulate failure
        </button>
      </div>
      <ErrorBox message={error} />
    </div>
  )
}
