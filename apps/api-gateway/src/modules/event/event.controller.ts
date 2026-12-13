import { Body, Controller, Delete, Get, Inject, Param, Patch, Post } from '@nestjs/common'
import { ClientProxy } from '@nestjs/microservices'
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger'
import { CLIENTS, EVENTS } from '@mini/shared'
import type { EventDto } from '@mini/shared'

import { Public, Roles } from '../../decorators/auth.decorator'
import { call } from '../../utils/rpc'
import { CreateEventDto, UpdateEventDto } from './dto/event.dto'

@ApiTags('events')
@Controller('events')
export class EventController {
  // reads (GET) over TCP, writes (POST/PATCH/DELETE) over RabbitMQ
  constructor(
    @Inject(CLIENTS.EVENT) private readonly eventClient: ClientProxy,
    @Inject(CLIENTS.EVENT_RMQ) private readonly eventRmq: ClientProxy,
  ) {}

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
    return call<EventDto>(this.eventRmq, EVENTS.CREATE, dto)
  }

  @ApiBearerAuth()
  @Roles('admin')
  @Patch(':id')
  update(@Param('id') eventId: string, @Body() dto: UpdateEventDto) {
    return call<EventDto>(this.eventRmq, EVENTS.UPDATE, { ...dto, eventId })
  }

  @ApiBearerAuth()
  @Roles('admin')
  @Delete(':id')
  remove(@Param('id') eventId: string) {
    return call<{ deleted: true }>(this.eventRmq, EVENTS.DELETE, { eventId })
  }
}
