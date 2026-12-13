# Mini Event Ticket Booking

A small event ticketing system: **Next.js (App Router)**, an **API Gateway**, three **NestJS microservices**, and **MongoDB** with one database per service. The gateway sends **reads (GET) over TCP** and **writes (POST/PATCH/DELETE) over RabbitMQ**. Services publish events over **Redis Pub/Sub**.

```
Browser ──HTTP──▶ web (Next.js, :3000)            JWT kept in an HTTP-only cookie; Server Components + Server Actions
        ──HTTP──▶ dashboard-web (Next.js, :3100)  admin only: stats, events CRUD, all bookings, users
                     │ HTTP (server-side only)
                     ▼
               api-gateway (:4000/api)       JWT guard · ValidationPipe · RpcException → HTTP filter · Swagger /docs
              ┌──────┼──────────────┐ GET → TCP · POST/PATCH/DELETE → RabbitMQ (auth_queue / event_queue / booking_queue)
              ▼      ▼              ▼
     auth-service  event-service  booking-service
       (:4001)       (:4002)        (:4003)
       auth_db       event_db       booking_db
                       ▲   ◀──TCP── reserve seats
                       │
                       └──── Redis Pub/Sub ◀── booking.created / confirmed / failed ──┘
                            (event-service: release seats on failed · booking-service: notify log / webhook)
```

| App | Role | Transport | DB |
|---|---|---|---|
| `apps/web` | Event list (Server Component), event detail + booking, login/register, my bookings | HTTP → gateway | – |
| `apps/dashboard-web` | Admin dashboard: overview stats and charts, create/edit/delete events, every booking (filter by status or event), users | HTTP → gateway | – |
| `apps/api-gateway` | Single entry point, JWT check, routes to services, maps errors to HTTP | HTTP in / TCP (reads) + RabbitMQ (writes) out | – |
| `apps/auth-service` | Register, login, issue JWT, profile, roles | TCP + RMQ | `auth_db.users` |
| `apps/event-service` | List/get/create events, **atomic seat reservation**, release seats | TCP + RMQ + Redis sub | `event_db.events` |
| `apps/booking-service` | Bookings (PENDING → CONFIRMED/FAILED), emits `booking.*`, Notify consumer | TCP + RMQ + Redis pub/sub | `booking_db.bookings` |
| `packages/shared` | Message patterns, DTO/interface types shared by every app | – | – |

---

## 🚀 Quick start

📋 **You need:** Node.js 20+, pnpm (`corepack enable`), and Docker (or your own MongoDB, Redis and RabbitMQ).

```bash
# 1. Start MongoDB (:27018), Redis (:6380) and RabbitMQ (:5673, UI :15673)
pnpm infra:up

# 2. Install everything (pnpm workspace, one lockfile at the root)
pnpm install

# 3. Create the env files (first time only)
for d in auth-service event-service booking-service api-gateway; do cp apps/$d/.env.example apps/$d/.env; done
for d in web dashboard-web; do cp apps/$d/.env.example apps/$d/.env.local; done

# 4. Run all six apps
pnpm dev
```

**Without Docker:** skip step 1 and use local MongoDB and Redis, for example `brew services start mongodb-community redis rabbitmq`. Then set these in the service `.env` files: `MONGO_URL=mongodb://localhost:27017`, `REDIS_PORT=6379` and `RABBITMQ_URL=amqp://localhost:5672`.

Then open:

- 🌐 **Web:** http://localhost:3000. Create an account on the sign-up page.
- 📊 **Admin dashboard:** http://localhost:3100. Sign in with `ADMIN_EMAIL` / `ADMIN_PASSWORD` from `apps/auth-service/.env`.
- 🔌 **API:** http://localhost:4000/api
- 📖 **Swagger:** http://localhost:4000/docs

> ⚠️ Four events are seeded on the first start of `event-service`, including one with only 5 seats for trying the sold-out flow.
> An admin, who can `POST /api/events`, is seeded from `ADMIN_*` in `apps/auth-service/.env`. Change it and `JWT_SECRET` for anything beyond local use.

🐳 **Or everything in Docker** (no local Node needed):

```bash
cp .env.example .env
docker compose up --build
```

---

## 🛠️ Commands

Run these from the project root.

| Command | What it does |
| --- | --- |
| `pnpm install` | Install dependencies for every app |
| `pnpm infra:up` / `pnpm infra:down` | Start / stop MongoDB, Redis and RabbitMQ in Docker |
| `pnpm dev` | Run all six apps in this terminal |
| `pnpm tabs` | Open one terminal tab per app (macOS) |
| `pnpm tabs:backend` | Tabs for the four NestJS apps only |
| `pnpm tabs:frontend` | Tabs for the two Next.js apps only |
| `pnpm build:all` | Build every app |
| `pnpm test:oversell` | Concurrency test against the running stack |
| `pnpm --filter api-gateway start:dev` | Run one NestJS app (run `pnpm build:shared` first) |
| `pnpm --filter web dev` | Run the Next.js app |
| `pnpm --filter web add <pkg>` | Add a package to one app |

**Start order** when running apps one by one: `pnpm build:shared`, then `auth-service`, `event-service` and `booking-service`, then `api-gateway`, then `web` and `dashboard-web`.

**Health check:** `curl http://localhost:4000/api/health`

**Concurrency check** (needs the stack running):

```bash
pnpm test:oversell
```

It sends 60 concurrent bookings at a 10-seat event and asserts that exactly 10 succeed and the rest get `409`. It then fails one payment and checks that the seat is released through `booking.failed`, and that paying twice returns `409`.

## Booking flow

1. `POST /api/bookings {eventId, quantity}` goes from the gateway to booking-service over RabbitMQ (`booking_queue`).
2. booking-service sends `event.reserve_seats` to event-service over TCP, which runs one atomic update:
   ```js
   findOneAndUpdate(
     { _id: eventId, availableSeats: { $gte: quantity } },
     { $inc: { availableSeats: -quantity } },
     { new: true },
   )
   ```
   A `null` result throws `RpcException({ statusCode: 409 })`. Two requests can never both take the last seat, so there is no overselling and no transaction or replica set is needed.
3. The booking is saved as **PENDING** with an `eventSnapshot` (title, date, price, venue). This denormalized copy means booking history never needs a cross-service call or join. If the save fails, the seats are released (compensation).
4. booking-service emits **`booking.created`** on Redis. The Notify consumer logs it and can POST it to `NOTIFY_WEBHOOK_URL`, asynchronously and off the request path.
5. A simulated payment (`POST /api/bookings/:id/pay {success}`) moves `PENDING` to `CONFIRMED` or `FAILED`. The transition happens exactly once (`findOneAndUpdate` with `status: 'PENDING'`), so a second attempt returns `409`.
   - `booking.confirmed`: a notification.
   - `booking.failed`: event-service puts the seats back on sale, never above `totalSeats`.

## Message patterns

Every service listens on both TCP and its own RabbitMQ queue, and the same `@MessagePattern` handlers serve both. The transport is picked by the caller:

| Pattern | Kind | Handler |
|---|---|---|
| `auth.profile` / `auth.list_users` / `auth.find_users` | request-response (TCP), from GET routes | auth-service |
| `auth.register` / `auth.login` / `auth.set_roles` / `auth.update_profile` | request-response (RabbitMQ `auth_queue`), from POST/PATCH routes | auth-service |
| `event.list` / `event.get` | request-response (TCP) | event-service |
| `event.create` / `event.update` / `event.delete` | request-response (RabbitMQ `event_queue`) | event-service |
| `event.reserve_seats` / `event.release_seats` | request-response (TCP, service-to-service) | event-service |
| `booking.list_mine` / `booking.get` / `booking.list_all` / `booking.stats` | request-response (TCP) | booking-service |
| `booking.create` / `booking.pay` | request-response (RabbitMQ `booking_queue`) | booking-service |
| `booking.created` / `booking.confirmed` | event (Redis) | booking-service Notify |
| `booking.failed` | event (Redis) | booking-service Notify + event-service (release seats) |

> RabbitMQ queues use `messageTtl: 5000`, which matches the gateway's RPC timeout. If a service is down, a write expires in the queue instead of running later, after the client has already received a 504.

## Error handling

- Services throw only `RpcException({ statusCode, message })`, using the helper `utils/rpc-error.ts`.
- The gateway's global `RpcToHttpExceptionFilter` maps errors to HTTP statuses:
  - the `statusCode` in the payload becomes `400`, `401`, `404` or `409`;
  - an upstream timeout becomes `504`;
  - a service that is down becomes `503`;
  - anything else becomes `500`.
- ObjectIds cross the wire as strings. They are checked with `Types.ObjectId.isValid()` at the receiving service, and with `@IsMongoId()` at the gateway.

## REST API (gateway)

| Method | Path | Auth |
|---|---|---|
| POST | `/api/auth/register`, `/api/auth/login` | – |
| GET | `/api/auth/me` | user |
| PATCH | `/api/auth/me` `{ name?, email?, mobile?, location?, avatar? }` (avatar: image data URL, max ~100 KB; `""` clears) | user |
| GET | `/api/events`, `/api/events/:id` | – |
| POST | `/api/events` | admin |
| POST / GET | `/api/bookings` | user |
| GET | `/api/bookings/:id` | user (own) |
| POST | `/api/bookings/:id/pay` `{ success: boolean }` | user (own) |
| PATCH / DELETE | `/api/events/:id` | admin |
| GET | `/api/admin/overview` | admin |
| GET | `/api/admin/bookings?status=&eventId=&page=&limit=` | admin |
| GET | `/api/admin/users?search=&page=&limit=` | admin |
| PATCH | `/api/admin/users/:id/roles` `{ roles: ('user' \| 'admin')[] }` | admin |

**Admin rules**
- **Overview:** the gateway calls auth, event and booking services in parallel and combines the results.
- **Booking users:** the bookings list gets each booking's user name and email from auth-service in one call. There's no cross-database join.
- **Changing `totalSeats`:** done in one atomic pipeline update. The seats already taken are kept, and it is refused if the new total is below them.
- **Deleting an event:** only allowed while no seats are taken. Booking history keeps its `eventSnapshot`.

**Roles**
- **Multiple roles:** a user has `roles: Role[]`, with valid roles listed in `ALL_ROLES` in `@mini/shared`. Signups get `['user']` and the seeded admin gets `['admin', 'user']`.
- **Checks:** `@Roles(...)` passes if the user has any one of the listed roles. On those routes the guard reads the user's current roles from auth-service instead of the JWT, so a role change applies straight away.
- **Setting roles:** the list must be non-empty and contain only known roles. An admin can't remove their own admin role.
- **Migration:** on startup, auth-service converts old single-`role` user documents to `roles`.

## Layout

Each Nest app follows the same structure:
- `config/configuration.ts`
- `constants.ts`
- `microservice.providers.ts`
- `mongoose.providers.ts`
- `modules/<name>/{*.module,*.microservice|*.controller,*.service,*.schema}.ts`
