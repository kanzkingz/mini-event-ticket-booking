import { Body, Controller, Get, Inject, Param, Post } from '@nestjs/common'
import { ClientProxy } from '@nestjs/microservices'
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger'
import { CLIENTS, EVENTS } from '@mini/shared'
import type { EventDto } from '@mini/shared'

import { Public, Roles } from '../../decorators/auth.decorator'
import { call } from '../../utils/rpc'
import { CreateEventDto } from './dto/event.dto'

@ApiTags('events')
@Controller('events')
export class EventController {
  constructor(@Inject(CLIENTS.EVENT) private readonly eventClient: ClientProxy) {}

  @Public()
  @Get()
  list() {
    return call<EventDto[]>(this.eventClient, EVENTS.LIST)
  }

  @Public()
  @Get(':id')
  get(@Param('id') eventId: string) {
    return call<EventDto>(this.eventClient, EVENTS.GET, { eventId })
  }

  @ApiBearerAuth()
  @Roles('admin')
  @Post()
  create(@Body() dto: CreateEventDto) {
    return call<EventDto>(this.eventClient, EVENTS.CREATE, dto)
  }
}
