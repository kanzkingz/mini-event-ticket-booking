import { ConfigService } from '@nestjs/config'
import {
  ClientsProviderAsyncOptions,
  MicroserviceOptions,
  Transport,
} from '@nestjs/microservices'

/** TCP server options (request-response). */
export const makeTCPService = (port: number): MicroserviceOptions => ({
  transport: Transport.TCP,
  options: { host: '0.0.0.0', port },
})

/** Redis Pub/Sub subscriber options (event-driven). */
export const makeRedisService = (config: ConfigService): MicroserviceOptions => ({
  transport: Transport.REDIS,
  options: config.getOrThrow('redis'),
})

/** TCP client to another service; host/port come from config key `services.<key>`. */
export const makeTCPClient = (
  name: string,
  key: string,
): ClientsProviderAsyncOptions => ({
  name,
  inject: [ConfigService],
  useFactory: (config: ConfigService) => ({
    transport: Transport.TCP,
    options: config.getOrThrow(`services.${key}`),
  }),
})

/** Redis Pub/Sub publisher. */
export const makeRedisClient = (name: string): ClientsProviderAsyncOptions => ({
  name,
  inject: [ConfigService],
  useFactory: (config: ConfigService) => ({
    transport: Transport.REDIS,
    options: config.getOrThrow('redis'),
  }),
})
