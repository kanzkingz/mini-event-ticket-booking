import { Booking, BookingSchema } from './modules/booking/booking.schema'

export const mongooseModels = [{ name: Booking.name, schema: BookingSchema }]
