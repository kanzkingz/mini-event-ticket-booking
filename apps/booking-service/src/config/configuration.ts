import { QUEUES } from '@mini/shared'

export default () => ({
  rmq: {
    urls: [process.env.RABBITMQ_URL || 'amqp://localhost:5672'],
    queue: QUEUES.BOOKING,
  },
  tcpPort: parseInt(process.env.TCP_PORT ?? '', 10) || 4003,
  database: {
    uri: process.env.MONGO_URL || 'mongodb://localhost:27018',
    dbName: process.env.DB_NAME || 'booking_db',
  },
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT ?? '', 10) || 6380,
  },
  services: {
    event: {
      host: process.env.EVENT_SERVICE_HOST || 'localhost',
      port: parseInt(process.env.EVENT_SERVICE_PORT ?? '', 10) || 4002,
    },
  },
  maxTicketsPerBooking: 10,
  // Optional: POST every booking.* event here (e.g. https://webhook.site/...)
  notifyWebhookUrl: process.env.NOTIFY_WEBHOOK_URL || '',
})
