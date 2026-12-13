import { Controller } from '@nestjs/common'
import { MessagePattern, Payload } from '@nestjs/microservices'
import { BOOKINGS } from '@mini/shared'
import type { CreateBookingPayload, ListBookingsQuery, PayBookingPayload } from '@mini/shared'

import { BookingService } from './booking.service'

@Controller()
export class BookingMicroservice {
  constructor(private readonly bookingService: BookingService) {}

  @MessagePattern(BOOKINGS.CREATE)
  create(@Payload() payload: CreateBookingPayload) {
    return this.bookingService.create(payload)
  }

  @MessagePattern(BOOKINGS.LIST_MINE)
  listMine(@Payload() payload: { userId: string }) {
    return this.bookingService.listMine(payload.userId)
  }

  @MessagePattern(BOOKINGS.GET)
  get(@Payload() payload: { userId: string; bookingId: string }) {
    return this.bookingService.get(payload.userId, payload.bookingId)
  }

  @MessagePattern(BOOKINGS.PAY)
  pay(@Payload() payload: PayBookingPayload) {
    return this.bookingService.pay(payload)
  }

  @MessagePattern(BOOKINGS.LIST_ALL)
  listAll(@Payload() query: ListBookingsQuery) {
    return this.bookingService.listAll(query)
  }

  @MessagePattern(BOOKINGS.STATS)
  stats() {
    return this.bookingService.stats()
  }
}
