import { Module } from '@nestjs/common'
import { ClientsModule } from '@nestjs/microservices'
import { MongooseModule } from '@nestjs/mongoose'
import { CLIENTS } from '@mini/shared'

import { makeRedisClient, makeTCPClient } from '../../microservice.providers'
import { mongooseModels } from '../../mongoose.providers'
import { BookingMicroservice } from './booking.microservice'
import { BookingService } from './booking.service'

@Module({
  imports: [
    MongooseModule.forFeature(mongooseModels),
    ClientsModule.registerAsync([
      makeTCPClient(CLIENTS.EVENT, 'event'),
      makeRedisClient(CLIENTS.BUS),
    ]),
  ],
  controllers: [BookingMicroservice],
  providers: [BookingService],
})
export class BookingModule {}
