import { Injectable, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import type { BookingEvent } from '@mini/shared'

/** The "Notify" half of Booking & Notify: runs async, off the request path. */
@Injectable()
export class NotifyService {
  private readonly logger = new Logger('Notify')

  constructor(private readonly config: ConfigService) {}

  async notify(type: string, event: BookingEvent) {
    this.logger.log(
      `[${type}] booking ${event.bookingId}: ${event.quantity} x "${event.eventTitle}" -> ${event.status} (user ${event.userId})`,
    )
    const url = this.config.getOrThrow<string>('notifyWebhookUrl')
    if (!url) return
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ type, ...event, at: new Date().toISOString() }),
        signal: AbortSignal.timeout(5000),
      })
      if (!res.ok) this.logger.warn(`webhook responded ${res.status}`)
    } catch (err: any) {
      // a broken webhook must never affect bookings
      this.logger.warn(`webhook failed: ${err?.message}`)
    }
  }
}
