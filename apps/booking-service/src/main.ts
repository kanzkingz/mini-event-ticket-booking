import { Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { NestFactory } from '@nestjs/core'

import { SERVICE_NAME } from './constants'
import { makeRedisService, makeTCPService } from './microservice.providers'
import { AppModule } from './modules/app/app.module'

async function bootstrap() {
  const app = await NestFactory.create(AppModule)
  const config = app.get(ConfigService)
  const port = config.getOrThrow<number>('tcpPort')
  // hybrid: TCP for request-response, Redis for booking.* events
  app.connectMicroservice(makeTCPService(port), { inheritAppConfig: true })
  app.connectMicroservice(makeRedisService(config), { inheritAppConfig: true })
  app.enableShutdownHooks()
  await app.startAllMicroservices()
  await app.init()
  new Logger(SERVICE_NAME).log(`TCP listening on :${port}, subscribed to Redis`)
}

bootstrap()
