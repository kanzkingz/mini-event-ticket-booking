export default () => ({
  tcpPort: parseInt(process.env.TCP_PORT ?? '', 10) || 4002,
  database: {
    uri: process.env.MONGO_URL || 'mongodb://localhost:27018',
    dbName: process.env.DB_NAME || 'event_db',
  },
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT ?? '', 10) || 6380,
  },
  seedEvents: process.env.SEED_EVENTS !== 'false',
})
