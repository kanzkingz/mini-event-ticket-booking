import { Injectable, Logger, OnModuleInit } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { InjectModel } from '@nestjs/mongoose'
import { Model } from 'mongoose'
import type {
  CreateEventPayload,
  EventDto,
  ReserveSeatsPayload,
  UpdateEventPayload,
} from '@mini/shared'

import { assertObjectId, rpcError } from '../../utils/rpc-error'
import { Event, toEventDto } from './event.schema'
import { seedEvents } from './event.seed'

@Injectable()
export class EventService implements OnModuleInit {
  private readonly logger = new Logger(EventService.name)

  constructor(
    @InjectModel(Event.name) private readonly eventModel: Model<Event>,
    private readonly config: ConfigService,
  ) {}

  async onModuleInit() {
    if (!this.config.getOrThrow('seedEvents')) return
    if ((await this.eventModel.estimatedDocumentCount()) > 0) return
    const docs = seedEvents().map((e) => ({ ...e, availableSeats: e.totalSeats }))
    await this.eventModel.insertMany(docs)
    this.logger.log(`Seeded ${docs.length} events`)
  }

  async list(): Promise<EventDto[]> {
    const events = await this.eventModel.find().sort({ date: 1 })
    return events.map(toEventDto)
  }

  async get(eventId: string): Promise<EventDto> {
    assertObjectId(eventId, 'event id')
    const event = await this.eventModel.findById(eventId)
    if (!event) throw rpcError(404, 'Event not found')
    return toEventDto(event)
  }

  async create(payload: CreateEventPayload): Promise<EventDto> {
    const event = await this.eventModel.create({
      ...payload,
      date: new Date(payload.date),
      availableSeats: payload.totalSeats,
    })
    return toEventDto(event)
  }

  /**
   * Edit an event. Changing totalSeats keeps the seats already taken:
   * available = newTotal - taken, and it is refused if newTotal < taken.
   * Done as one pipeline update so a concurrent booking can't slip in between.
   */
  async update({ eventId, ...changes }: UpdateEventPayload): Promise<EventDto> {
    assertObjectId(eventId, 'event id')
    const set: Record<string, unknown> = {}
    for (const k of ['title', 'description', 'venue', 'price'] as const) {
      if (changes[k] !== undefined) set[k] = changes[k]
    }
    if (changes.date !== undefined) set.date = new Date(changes.date)

    const filter: Record<string, unknown> = { _id: eventId }
    const pipeline: Record<string, unknown>[] = Object.keys(set).length ? [{ $set: set }] : []
    if (changes.totalSeats !== undefined) {
      const total = changes.totalSeats
      const taken = { $subtract: ['$totalSeats', '$availableSeats'] }
      filter.$expr = { $gte: [total, taken] }
      // availableSeats first: it reads the old totalSeats
      pipeline.unshift(
        { $set: { availableSeats: { $subtract: [total, taken] } } },
        { $set: { totalSeats: total } },
      )
    }
    if (!pipeline.length) return this.get(eventId)
    const updated = await this.eventModel.findOneAndUpdate(filter, pipeline, { new: true })
    if (updated) return toEventDto(updated)
    const event = await this.eventModel.findById(eventId)
    if (!event) throw rpcError(404, 'Event not found')
    throw rpcError(
      409,
      `totalSeats can't go below the ${event.totalSeats - event.availableSeats} seat(s) already taken`,
    )
  }

  /** Only events with no seats held can be deleted (booking history keeps its snapshot). */
  async remove(eventId: string): Promise<{ deleted: true }> {
    assertObjectId(eventId, 'event id')
    const res = await this.eventModel.deleteOne({
      _id: eventId,
      $expr: { $eq: ['$availableSeats', '$totalSeats'] },
    })
    if (res.deletedCount) return { deleted: true }
    if (!(await this.eventModel.exists({ _id: eventId }))) throw rpcError(404, 'Event not found')
    throw rpcError(409, 'Event has seats taken: it can no longer be deleted')
  }

  /**
   * Atomic check-and-decrement: the filter only matches while enough seats are left,
   * so two concurrent requests can never both take the last seat (no overselling).
   */
  async reserveSeats({ eventId, quantity }: ReserveSeatsPayload): Promise<EventDto> {
    assertObjectId(eventId, 'event id')
    if (!Number.isInteger(quantity) || quantity < 1) {
      throw rpcError(400, 'quantity must be a positive integer')
    }
    const updated = await this.eventModel.findOneAndUpdate(
      { _id: eventId, availableSeats: { $gte: quantity } },
      { $inc: { availableSeats: -quantity } },
      { new: true },
    )
    if (updated) return toEventDto(updated)

    // tell "no such event" apart from "sold out"
    if (!(await this.eventModel.exists({ _id: eventId }))) {
      throw rpcError(404, 'Event not found')
    }
    throw rpcError(409, 'Not enough seats left (sold out)')
  }

  /** Compensation: give seats back, never above totalSeats. */
  async releaseSeats({ eventId, quantity }: ReserveSeatsPayload): Promise<void> {
    if (!eventId || quantity < 1) return
    const res = await this.eventModel.updateOne(
      {
        _id: eventId,
        $expr: { $lte: [{ $add: ['$availableSeats', quantity] }, '$totalSeats'] },
      },
      { $inc: { availableSeats: quantity } },
    )
    this.logger.log(
      `Released ${quantity} seat(s) on ${eventId} (${res.modifiedCount ? 'ok' : 'skipped'})`,
    )
  }
}
