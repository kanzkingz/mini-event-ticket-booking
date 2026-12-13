import { Module } from '@nestjs/common'
import { ConfigModule, ConfigService } from '@nestjs/config'
import { APP_FILTER, APP_GUARD } from '@nestjs/core'
import { JwtModule } from '@nestjs/jwt'
import { ClientsModule } from '@nestjs/microservices'
import { CLIENTS } from '@mini/shared'

import configuration from '../../config/configuration'
import { RpcToHttpExceptionFilter } from '../../filters/rpc-to-http-exception.filter'
import { makeRMQClient, makeTCPClient } from '../../microservice.providers'
import { AdminController } from '../admin/admin.controller'
import { AuthController } from '../auth/auth.controller'
import { JwtAuthGuard } from '../auth/jwt-auth.guard'
import { BookingController } from '../booking/booking.controller'
import { EventController } from '../event/event.controller'
import { AppController } from './app.controller'

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
      load: [configuration],
    }),
    JwtModule.registerAsync({
      global: true,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow('authentication.secret'),
      }),
    }),
    ClientsModule.registerAsync([
      makeTCPClient(CLIENTS.AUTH, 'auth'),
      makeTCPClient(CLIENTS.EVENT, 'event'),
      makeTCPClient(CLIENTS.BOOKING, 'booking'),
      makeRMQClient(CLIENTS.AUTH_RMQ, 'auth'),
      makeRMQClient(CLIENTS.EVENT_RMQ, 'event'),
      makeRMQClient(CLIENTS.BOOKING_RMQ, 'booking'),
    ]),
  ],
  controllers: [AppController, AuthController, EventController, BookingController, AdminController],
  providers: [
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_FILTER, useClass: RpcToHttpExceptionFilter },
  ],
})
export class AppModule {}
