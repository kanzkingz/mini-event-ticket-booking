export const ALL_ROLES = ['user', 'admin'] as const;
export type Role = (typeof ALL_ROLES)[number];

export const hasRole = (u: { roles?: Role[] } | null | undefined, role: Role) =>
  !!u?.roles?.includes(role);

export interface UserDto {
  id: string;
  email: string;
  name: string;
  roles: Role[];
  mobile?: string;
  location?: string;
  /** data:image/... URL (small, resized in the browser) */
  avatar?: string;
  createdAt?: string;
}

export interface AuthResult {
  accessToken: string;
  user: UserDto;
}

export interface JwtPayload {
  sub: string;
  email: string;
  roles: Role[];
}

export interface EventDto {
  id: string;
  title: string;
  description: string;
  venue: string;
  date: string; // ISO
  price: number;
  totalSeats: number;
  availableSeats: number;
}

export type BookingStatus = 'PENDING' | 'CONFIRMED' | 'FAILED';

export interface EventSnapshot {
  title: string;
  date: string;
  price: number;
  venue: string;
}

export interface BookingDto {
  id: string;
  userId: string;
  eventId: string;
  eventSnapshot: EventSnapshot;
  quantity: number;
  totalPrice: number;
  status: BookingStatus;
  createdAt: string;
  updatedAt: string;
}

/* ---- message payloads ---- */
export interface RegisterPayload {
  email: string;
  password: string;
  name: string;
}
export interface LoginPayload {
  email: string;
  password: string;
}
export interface CreateEventPayload {
  title: string;
  description?: string;
  venue: string;
  date: string;
  price: number;
  totalSeats: number;
}
export interface ReserveSeatsPayload {
  eventId: string;
  quantity: number;
}
export interface CreateBookingPayload {
  userId: string;
  eventId: string;
  quantity: number;
}
export interface PayBookingPayload {
  userId: string;
  bookingId: string;
  success: boolean;
}

/** Body of booking.* events on the bus. */
export interface BookingEvent {
  bookingId: string;
  userId: string;
  eventId: string;
  quantity: number;
  status: BookingStatus;
  eventTitle: string;
}

/** Error shape every service throws inside RpcException. */
export interface RpcErrorBody {
  statusCode: number;
  message: string;
}

/* ---- admin ---- */
export interface Paginated<T> {
  items: T[]
  total: number
  page: number
  limit: number
}

export interface PageQuery {
  page?: number
  limit?: number
}

export interface ListUsersQuery extends PageQuery {
  search?: string
}

export interface ListBookingsQuery extends PageQuery {
  status?: BookingStatus
  eventId?: string
}

export interface UpdateEventPayload extends Partial<CreateEventPayload> {
  eventId: string
}

export interface StatusStat {
  count: number
  tickets: number
  revenue: number
}

export interface BookingStats {
  byStatus: Record<BookingStatus, StatusStat>
  /** last 14 days (Asia/Bangkok), oldest first */
  daily: { date: string; bookings: number; revenue: number }[]
  /** confirmed sales per event, best first */
  perEvent: { eventId: string; title: string; tickets: number; revenue: number }[]
}

export interface AdminOverview {
  users: number
  events: number
  totalSeats: number
  seatsTaken: number
  bookings: BookingStats
}

/** Admin booking row: booking + who made it (joined at the gateway, not in Mongo). */
export interface AdminBookingDto extends BookingDto {
  user: { name: string; email: string } | null
}

export interface SetRolesPayload {
  userId: string;
  roles: Role[];
  actorId: string;
}

/** Profile edit; an empty string clears mobile/location/avatar. */
export interface UpdateProfilePayload {
  userId: string;
  name?: string;
  email?: string;
  mobile?: string;
  location?: string;
  avatar?: string;
}
