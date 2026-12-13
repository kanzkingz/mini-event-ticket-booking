import { Controller } from '@nestjs/common'
import { EventPattern, Payload } from '@nestjs/microservices'
import { BOOKING_EVENTS } from '@mini/shared'
import type { BookingEvent } from '@mini/shared'

import { NotifyService } from './notify.service'

@Controller()
export class NotifyMicroservice {
  constructor(private readonly notifyService: NotifyService) {}

  @EventPattern(BOOKING_EVENTS.CREATED)
  onCreated(@Payload() event: BookingEvent) {
    return this.notifyService.notify(BOOKING_EVENTS.CREATED, event)
  }

  @EventPattern(BOOKING_EVENTS.CONFIRMED)
  onConfirmed(@Payload() event: BookingEvent) {
    return this.notifyService.notify(BOOKING_EVENTS.CONFIRMED, event)
  }

  @EventPattern(BOOKING_EVENTS.FAILED)
  onFailed(@Payload() event: BookingEvent) {
    return this.notifyService.notify(BOOKING_EVENTS.FAILED, event)
  }
}
