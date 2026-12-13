export type Role = 'user' | 'admin';

export interface UserDto {
  id: string;
  email: string;
  name: string;
  role: Role;
}

export interface AuthResult {
  accessToken: string;
  user: UserDto;
}

export interface JwtPayload {
  sub: string;
  email: string;
  role: Role;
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
