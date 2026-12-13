/** Request-response message patterns (TCP). */
export const AUTH = {
  REGISTER: 'auth.register',
  LOGIN: 'auth.login',
  PROFILE: 'auth.profile',
  LIST_USERS: 'auth.list_users',
  FIND_USERS: 'auth.find_users',
  SET_ROLES: 'auth.set_roles',
  UPDATE_PROFILE: 'auth.update_profile',
} as const;

export const EVENTS = {
  LIST: 'event.list',
  GET: 'event.get',
  CREATE: 'event.create',
  UPDATE: 'event.update',
  DELETE: 'event.delete',
  RESERVE_SEATS: 'event.reserve_seats',
  RELEASE_SEATS: 'event.release_seats',
} as const;

export const BOOKINGS = {
  CREATE: 'booking.create',
  LIST_MINE: 'booking.list_mine',
  GET: 'booking.get',
  PAY: 'booking.pay',
  LIST_ALL: 'booking.list_all',
  STATS: 'booking.stats',
} as const;

/** Fire-and-forget event patterns (Redis Pub/Sub). */
export const BOOKING_EVENTS = {
  CREATED: 'booking.created',
  CONFIRMED: 'booking.confirmed',
  FAILED: 'booking.failed',
} as const;

/** DI tokens for ClientProxy instances. */
export const CLIENTS = {
  AUTH: 'AUTH_SERVICE',
  EVENT: 'EVENT_SERVICE',
  BOOKING: 'BOOKING_SERVICE',
  BUS: 'EVENT_BUS',
  // RabbitMQ clients: the gateway sends writes (POST/PATCH/DELETE) here, reads go over TCP
  AUTH_RMQ: 'AUTH_SERVICE_RMQ',
  EVENT_RMQ: 'EVENT_SERVICE_RMQ',
  BOOKING_RMQ: 'BOOKING_SERVICE_RMQ',
} as const;

/** One RabbitMQ queue per service. */
export const QUEUES = {
  AUTH: 'auth_queue',
  EVENT: 'event_queue',
  BOOKING: 'booking_queue',
} as const;

/**
 * Must match on both sides (RabbitMQ rejects a queue re-declared with other args).
 * messageTtl = the gateway's RPC timeout: if a service is down, a write expires
 * instead of running later after the client already got a 504.
 */
export const RMQ_QUEUE_OPTIONS = { durable: true, messageTtl: 5000 } as const;
