import { Body, Controller, Get, Inject, Param, Patch, Query } from '@nestjs/common'
import { ClientProxy } from '@nestjs/microservices'
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger'
import { AUTH, BOOKINGS, CLIENTS, EVENTS } from '@mini/shared'
import type {
  AdminBookingDto,
  AdminOverview,
  BookingDto,
  BookingStats,
  EventDto,
  JwtPayload,
  Paginated,
  UserDto,
} from '@mini/shared'

import { CurrentUser, Roles } from '../../decorators/auth.decorator'
import { call } from '../../utils/rpc'
import { ListBookingsQueryDto, ListUsersQueryDto, SetRolesDto } from './dto/admin.dto'

/** Admin-only reads for the dashboard. The overview fans out to three services in parallel. */
@ApiTags('admin')
@ApiBearerAuth()
@Roles('admin')
@Controller('admin')
export class AdminController {
  constructor(
    @Inject(CLIENTS.AUTH) private readonly authClient: ClientProxy,
    @Inject(CLIENTS.EVENT) private readonly eventClient: ClientProxy,
    @Inject(CLIENTS.BOOKING) private readonly bookingClient: ClientProxy,
    @Inject(CLIENTS.AUTH_RMQ) private readonly authRmq: ClientProxy, // writes go over RabbitMQ
  ) {}

  @Get('overview')
  async overview(): Promise<AdminOverview> {
    const [users, events, bookings] = await Promise.all([
      call<Paginated<UserDto>>(this.authClient, AUTH.LIST_USERS, { limit: 1 }),
      call<EventDto[]>(this.eventClient, EVENTS.LIST),
      call<BookingStats>(this.bookingClient, BOOKINGS.STATS),
    ])
    const totalSeats = events.reduce((n, e) => n + e.totalSeats, 0)
    const available = events.reduce((n, e) => n + e.availableSeats, 0)
    return {
      users: users.total,
      events: events.length,
      totalSeats,
      seatsTaken: totalSeats - available,
      bookings,
    }
  }

  /** No cross-DB join: fetch the page, then look up its users in one call to auth-service. */
  @Get('bookings')
  async bookings(@Query() query: ListBookingsQueryDto): Promise<Paginated<AdminBookingDto>> {
    const page = await call<Paginated<BookingDto>>(this.bookingClient, BOOKINGS.LIST_ALL, query)
    const ids = [...new Set(page.items.map((b) => b.userId))]
    const users = ids.length ? await call<UserDto[]>(this.authClient, AUTH.FIND_USERS, { ids }) : []
    const byId = new Map(users.map((u) => [u.id, { name: u.name, email: u.email }]))
    return { ...page, items: page.items.map((b) => ({ ...b, user: byId.get(b.userId) ?? null })) }
  }

  @Get('users')
  users(@Query() query: ListUsersQueryDto) {
    return call<Paginated<UserDto>>(this.authClient, AUTH.LIST_USERS, query)
  }

  @Patch('users/:id/roles')
  setRoles(@Param('id') id: string, @Body() dto: SetRolesDto, @CurrentUser() me: JwtPayload) {
    return call<UserDto>(this.authRmq, AUTH.SET_ROLES, { userId: id, roles: dto.roles, actorId: me.sub })
  }
}
