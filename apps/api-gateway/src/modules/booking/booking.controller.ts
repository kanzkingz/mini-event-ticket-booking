import { Body, Controller, Get, HttpCode, Inject, Param, Post } from '@nestjs/common'
import { ClientProxy } from '@nestjs/microservices'
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger'
import { BOOKINGS, CLIENTS } from '@mini/shared'
import type { BookingDto, JwtPayload } from '@mini/shared'

import { CurrentUser } from '../../decorators/auth.decorator'
import { call } from '../../utils/rpc'
import { CreateBookingDto, PayBookingDto } from './dto/booking.dto'

@ApiTags('bookings')
@ApiBearerAuth()
@Controller('bookings')
export class BookingController {
  // reads (GET) over TCP, writes (POST/PATCH/DELETE) over RabbitMQ
  constructor(
    @Inject(CLIENTS.BOOKING) private readonly bookingClient: ClientProxy,
    @Inject(CLIENTS.BOOKING_RMQ) private readonly bookingRmq: ClientProxy,
  ) {}

  @Post()
  create(@CurrentUser() user: JwtPayload, @Body() dto: CreateBookingDto) {
    return call<BookingDto>(this.bookingRmq, BOOKINGS.CREATE, { userId: user.sub, ...dto })
  }

  @Get()
  listMine(@CurrentUser() user: JwtPayload) {
    return call<BookingDto[]>(this.bookingClient, BOOKINGS.LIST_MINE, { userId: user.sub })
  }

  @Get(':id')
  get(@CurrentUser() user: JwtPayload, @Param('id') bookingId: string) {
    return call<BookingDto>(this.bookingClient, BOOKINGS.GET, { userId: user.sub, bookingId })
  }

  @Post(':id/pay')
  @HttpCode(200)
  pay(
    @CurrentUser() user: JwtPayload,
    @Param('id') bookingId: string,
    @Body() dto: PayBookingDto,
  ) {
    return call<BookingDto>(this.bookingRmq, BOOKINGS.PAY, {
      userId: user.sub,
      bookingId,
      success: dto.success,
    })
  }
}
