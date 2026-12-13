import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose'
import { HydratedDocument } from 'mongoose'
import type { EventDto } from '@mini/shared'

@Schema({ collection: 'events', timestamps: true })
export class Event {
  @Prop({ required: true, trim: true })
  title: string

  @Prop({ default: '' })
  description: string

  @Prop({ required: true, trim: true })
  venue: string

  @Prop({ required: true, index: true })
  date: Date

  @Prop({ required: true, min: 0 })
  price: number

  @Prop({ required: true, min: 1 })
  totalSeats: number

  // never below 0: reservations use a conditional atomic $inc
  @Prop({ required: true, min: 0 })
  availableSeats: number
}

export type EventDocument = HydratedDocument<Event>
export const EventSchema = SchemaFactory.createForClass(Event)

export const toEventDto = (e: EventDocument): EventDto => ({
  id: e._id.toString(),
  title: e.title,
  description: e.description,
  venue: e.venue,
  date: e.date.toISOString(),
  price: e.price,
  totalSeats: e.totalSeats,
  availableSeats: e.availableSeats,
})
