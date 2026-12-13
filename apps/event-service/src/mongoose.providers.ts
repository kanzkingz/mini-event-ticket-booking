import { Event, EventSchema } from './modules/event/event.schema'

export const mongooseModels = [{ name: Event.name, schema: EventSchema }]
