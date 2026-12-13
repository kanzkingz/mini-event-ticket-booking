import { Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { NestFactory } from '@nestjs/core'

import { SERVICE_NAME } from './constants'
import { makeTCPService } from './microservice.providers'
import { AppModule } from './modules/app/app.module'

async function bootstrap() {
  const app = await NestFactory.create(AppModule)
  const port = app.get(ConfigService).getOrThrow<number>('tcpPort')
  app.connectMicroservice(makeTCPService(port), { inheritAppConfig: true })
  app.enableShutdownHooks()
  await app.startAllMicroservices()
  await app.init()
  new Logger(SERVICE_NAME).log(`TCP listening on :${port}`)
}

bootstrap()
