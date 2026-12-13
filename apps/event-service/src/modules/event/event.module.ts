import { Module } from '@nestjs/common'
import { MongooseModule } from '@nestjs/mongoose'

import { mongooseModels } from '../../mongoose.providers'
import { EventMicroservice } from './event.microservice'
import { EventService } from './event.service'

@Module({
  imports: [MongooseModule.forFeature(mongooseModels)],
  controllers: [EventMicroservice],
  providers: [EventService],
})
export class EventModule {}
