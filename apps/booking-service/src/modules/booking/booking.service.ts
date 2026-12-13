import { Inject, Injectable, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { ClientProxy } from '@nestjs/microservices'
import { InjectModel } from '@nestjs/mongoose'
import { Model } from 'mongoose'
import { firstValueFrom, timeout } from 'rxjs'
import { BOOKING_EVENTS, CLIENTS, EVENTS } from '@mini/shared'
import type {
  BookingDto,
  BookingEvent,
  CreateBookingPayload,
  EventDto,
  PayBookingPayload,
} from '@mini/shared'

import { RPC_TIMEOUT_MS } from '../../constants'
import { assertObjectId, rethrowRpc, rpcError } from '../../utils/rpc-error'
import { Booking, BookingDocument, toBookingDto } from './booking.schema'

@Injectable()
export class BookingService {
  private readonly logger = new Logger(BookingService.name)

  constructor(
    @InjectModel(Booking.name) private readonly bookingModel: Model<Booking>,
    @Inject(CLIENTS.EVENT) private readonly eventClient: ClientProxy,
    @Inject(CLIENTS.BUS) private readonly bus: ClientProxy,
    private readonly config: ConfigService,
  ) {}

  async create({ userId, eventId, quantity }: CreateBookingPayload): Promise<BookingDto> {
    assertObjectId(eventId, 'event id')
    const max = this.config.getOrThrow<number>('maxTicketsPerBooking')
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > max) {
      throw rpcError(400, `quantity must be between 1 and ${max}`)
    }

    // 1) take the seats atomically in event-service (404 / 409 bubble up to the gateway)
    const event = await this.callEvent<EventDto>(EVENTS.RESERVE_SEATS, { eventId, quantity })

    // 2) record the booking as PENDING with a snapshot of the event
    let booking: BookingDocument
    try {
      booking = await this.bookingModel.create({
        userId,
        eventId,
        quantity,
        totalPrice: event.price * quantity,
        eventSnapshot: {
          title: event.title,
          date: new Date(event.date),
          price: event.price,
          venue: event.venue,
        },
      })
    } catch (e) {
      // compensate: seats were taken but nothing was saved
      this.eventClient
        .send(EVENTS.RELEASE_SEATS, { eventId, quantity })
        .subscribe({ error: (err) => this.logger.error(`release failed: ${err?.message}`) })
      throw e
    }

    this.publish(BOOKING_EVENTS.CREATED, booking)
    return toBookingDto(booking)
  }

  async listMine(userId: string): Promise<BookingDto[]> {
    const bookings = await this.bookingModel.find({ userId }).sort({ createdAt: -1 })
    return bookings.map(toBookingDto)
  }

  async get(userId: string, bookingId: string): Promise<BookingDto> {
    assertObjectId(bookingId, 'booking id')
    const booking = await this.bookingModel.findOne({ _id: bookingId, userId })
    if (!booking) throw rpcError(404, 'Booking not found')
    return toBookingDto(booking)
  }

  /** Simulated payment: PENDING -> CONFIRMED | FAILED, exactly once. */
  async pay({ userId, bookingId, success }: PayBookingPayload): Promise<BookingDto> {
    assertObjectId(bookingId, 'booking id')
    const status = success ? 'CONFIRMED' : 'FAILED'
    const booking = await this.bookingModel.findOneAndUpdate(
      { _id: bookingId, userId, status: 'PENDING' },
      { $set: { status } },
      { new: true },
    )
    if (!booking) {
      const existing = await this.bookingModel.findOne({ _id: bookingId, userId })
      if (!existing) throw rpcError(404, 'Booking not found')
      throw rpcError(409, `Booking is already ${existing.status}`)
    }
    // FAILED is picked up by event-service, which puts the seats back on sale
    this.publish(success ? BOOKING_EVENTS.CONFIRMED : BOOKING_EVENTS.FAILED, booking)
    return toBookingDto(booking)
  }

  private publish(pattern: string, b: BookingDocument) {
    const event: BookingEvent = {
      bookingId: b._id.toString(),
      userId: b.userId,
      eventId: b.eventId,
      quantity: b.quantity,
      status: b.status,
      eventTitle: b.eventSnapshot.title,
    }
    this.bus.emit(pattern, event).subscribe({
      error: (err) => this.logger.error(`emit ${pattern} failed: ${err?.message}`),
    })
  }

  private async callEvent<T>(pattern: string, data: unknown): Promise<T> {
    try {
      return await firstValueFrom(
        this.eventClient.send<T>(pattern, data).pipe(timeout(RPC_TIMEOUT_MS)),
      )
    } catch (err) {
      rethrowRpc(err, 'event-service')
    }
  }
}
