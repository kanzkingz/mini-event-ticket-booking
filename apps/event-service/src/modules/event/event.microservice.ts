import { Controller } from '@nestjs/common'
import { EventPattern, MessagePattern, Payload } from '@nestjs/microservices'
import { BOOKING_EVENTS, EVENTS } from '@mini/shared'
import type {
  BookingEvent,
  CreateEventPayload,
  ReserveSeatsPayload,
} from '@mini/shared'

import { EventService } from './event.service'

@Controller()
export class EventMicroservice {
  constructor(private readonly eventService: EventService) {}

  @MessagePattern(EVENTS.LIST)
  list() {
    return this.eventService.list()
  }

  @MessagePattern(EVENTS.GET)
  get(@Payload() payload: { eventId: string }) {
    return this.eventService.get(payload.eventId)
  }

  @MessagePattern(EVENTS.CREATE)
  create(@Payload() payload: CreateEventPayload) {
    return this.eventService.create(payload)
  }

  @MessagePattern(EVENTS.RESERVE_SEATS)
  reserveSeats(@Payload() payload: ReserveSeatsPayload) {
    return this.eventService.reserveSeats(payload)
  }

  @MessagePattern(EVENTS.RELEASE_SEATS)
  releaseSeats(@Payload() payload: ReserveSeatsPayload) {
    return this.eventService.releaseSeats(payload)
  }

  /** Payment failed -> seats go back on sale (Redis Pub/Sub). */
  @EventPattern(BOOKING_EVENTS.FAILED)
  onBookingFailed(@Payload() event: BookingEvent) {
    return this.eventService.releaseSeats(event)
  }
}
