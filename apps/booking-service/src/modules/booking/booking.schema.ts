import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose'
import { HydratedDocument } from 'mongoose'
import type { BookingDto, BookingStatus } from '@mini/shared'

/** Denormalized copy of the event at booking time: history never calls event-service. */
@Schema({ _id: false })
export class EventSnapshot {
  @Prop({ required: true }) title: string
  @Prop({ required: true }) date: Date
  @Prop({ required: true }) price: number
  @Prop({ default: '' }) venue: string
}

@Schema({ collection: 'bookings', timestamps: true })
export class Booking {
  @Prop({ required: true, index: true })
  userId: string

  @Prop({ required: true })
  eventId: string

  @Prop({ type: SchemaFactory.createForClass(EventSnapshot), required: true })
  eventSnapshot: EventSnapshot

  @Prop({ required: true, min: 1 })
  quantity: number

  @Prop({ required: true, min: 0 })
  totalPrice: number

  @Prop({
    type: String,
    enum: ['PENDING', 'CONFIRMED', 'FAILED'],
    default: 'PENDING',
  })
  status: BookingStatus

  createdAt: Date
  updatedAt: Date
}

export type BookingDocument = HydratedDocument<Booking>
export const BookingSchema = SchemaFactory.createForClass(Booking)
BookingSchema.index({ userId: 1, createdAt: -1 })

export const toBookingDto = (b: BookingDocument): BookingDto => ({
  id: b._id.toString(),
  userId: b.userId,
  eventId: b.eventId,
  eventSnapshot: {
    title: b.eventSnapshot.title,
    date: b.eventSnapshot.date.toISOString(),
    price: b.eventSnapshot.price,
    venue: b.eventSnapshot.venue,
  },
  quantity: b.quantity,
  totalPrice: b.totalPrice,
  status: b.status,
  createdAt: b.createdAt.toISOString(),
  updatedAt: b.updatedAt.toISOString(),
})
