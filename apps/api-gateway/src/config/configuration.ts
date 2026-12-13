export default () => ({
  port: parseInt(process.env.PORT ?? '', 10) || 4000,
  corsOrigin: (process.env.CORS_ORIGIN || 'http://localhost:3000').split(','),
  authentication: {
    secret: process.env.JWT_SECRET || 'change-me-dev-only',
  },
  services: {
    auth: {
      host: process.env.AUTH_SERVICE_HOST || 'localhost',
      port: parseInt(process.env.AUTH_SERVICE_PORT ?? '', 10) || 4001,
    },
    event: {
      host: process.env.EVENT_SERVICE_HOST || 'localhost',
      port: parseInt(process.env.EVENT_SERVICE_PORT ?? '', 10) || 4002,
    },
    booking: {
      host: process.env.BOOKING_SERVICE_HOST || 'localhost',
      port: parseInt(process.env.BOOKING_SERVICE_PORT ?? '', 10) || 4003,
    },
  },
})
