# Mini Event Ticket Booking

A small event ticketing system: **Next.js (App Router)**, an **API Gateway**, three **NestJS microservices**, and **MongoDB** with one database per service. Services talk over **TCP** for request-response and over **Redis Pub/Sub** for events.

```
Browser ──HTTP──▶ web (Next.js, :3000)      JWT kept in an HTTP-only cookie; Server Components + Server Actions
                     │ HTTP (server-side only)
                     ▼
               api-gateway (:4000/api)       JWT guard · ValidationPipe · RpcException → HTTP filter · Swagger /docs
              ┌──────┼──────────────┐ TCP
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
| `apps/api-gateway` | Single entry point, JWT check, routes to services, maps errors to HTTP | HTTP in / TCP out | – |
| `apps/auth-service` | Register, login, issue JWT, profile | TCP | `auth_db.users` |
| `apps/event-service` | List/get/create events, **atomic seat reservation**, release seats | TCP + Redis sub | `event_db.events` |
| `apps/booking-service` | Bookings (PENDING → CONFIRMED/FAILED), emits `booking.*`, Notify consumer | TCP + Redis pub/sub | `booking_db.bookings` |
| `packages/shared` | Message patterns, DTO/interface types shared by every app | – | – |

---

## 🚀 Quick start

📋 **You need:** Node.js 20+, pnpm (`corepack enable`), and Docker (or your own MongoDB and Redis).

```bash
# 1. Start MongoDB (:27018) and Redis (:6380)
pnpm infra:up

# 2. Install everything (pnpm workspace, one lockfile at the root)
pnpm install

# 3. Create the env files (first time only)
for d in auth-service event-service booking-service api-gateway; do cp apps/$d/.env.example apps/$d/.env; done
cp apps/web/.env.example apps/web/.env.local

# 4. Run all five apps
pnpm dev
```

Then open:

- 🌐 **Web:** http://localhost:3000. Create an account on the sign-up page.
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
| `pnpm infra:up` / `pnpm infra:down` | Start / stop MongoDB and Redis in Docker |
| `pnpm dev` | Run all five apps in this terminal |
| `pnpm tabs` | Open one terminal tab per app (macOS) |
| `pnpm tabs:backend` | Tabs for the four NestJS apps only |
| `pnpm tabs:frontend` | Tab for the Next.js app only |
| `pnpm build:all` | Build every app |
| `pnpm test:oversell` | Concurrency test against the running stack |
| `pnpm --filter api-gateway start:dev` | Run one NestJS app (run `pnpm build:shared` first) |
| `pnpm --filter web dev` | Run the Next.js app |
| `pnpm --filter web add <pkg>` | Add a package to one app |

**Start order** when running apps one by one: `pnpm build:shared`, then `auth-service`, `event-service` and `booking-service`, then `api-gateway`, then `web`.

**Health check:** `curl http://localhost:4000/api/health`

**Concurrency check** (needs the stack running):

```bash
pnpm test:oversell
```

It sends 60 concurrent bookings at a 10-seat event and asserts that exactly 10 succeed and the rest get `409`. It then fails one payment and checks that the seat is released through `booking.failed`, and that paying twice returns `409`.

## Booking flow

1. `POST /api/bookings {eventId, quantity}` goes from the gateway to booking-service over TCP.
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

| Pattern | Kind | Handler |
|---|---|---|
| `auth.register` / `auth.login` / `auth.profile` | request-response (TCP) | auth-service |
| `event.list` / `event.get` / `event.create` | request-response (TCP) | event-service |
| `event.reserve_seats` / `event.release_seats` | request-response (TCP) | event-service |
| `booking.create` / `booking.list_mine` / `booking.get` / `booking.pay` | request-response (TCP) | booking-service |
| `booking.created` / `booking.confirmed` | event (Redis) | booking-service Notify |
| `booking.failed` | event (Redis) | booking-service Notify + event-service (release seats) |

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
| GET | `/api/events`, `/api/events/:id` | – |
| POST | `/api/events` | admin |
| POST / GET | `/api/bookings` | user |
| GET | `/api/bookings/:id` | user (own) |
| POST | `/api/bookings/:id/pay` `{ success: boolean }` | user (own) |

## Layout

Each Nest app follows the same structure:
- `config/configuration.ts`
- `constants.ts`
- `microservice.providers.ts`
- `mongoose.providers.ts`
- `modules/<name>/{*.module,*.microservice|*.controller,*.service,*.schema}.ts`
