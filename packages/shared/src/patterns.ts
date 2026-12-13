/** Request-response message patterns (TCP). */
export const AUTH = {
  REGISTER: 'auth.register',
  LOGIN: 'auth.login',
  PROFILE: 'auth.profile',
  LIST_USERS: 'auth.list_users',
  FIND_USERS: 'auth.find_users',
  SET_ROLES: 'auth.set_roles',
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
} as const;
