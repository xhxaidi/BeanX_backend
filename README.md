<p align="center">
  <img src="./assets/logo.png" alt="BeanX" width="120" />
</p>

<h1 align="center">BeanX Backend</h1>

<p align="center">
  Self-owned REST API for BeanX — auth, coffee data, the AI scan/recipe pipeline,
  and the social + commerce layers.
</p>

<p align="center">
  <b>Bun · Elysia · Prisma (Postgres) · Clerk · Gemini</b>
</p>

---

See [`CONTEXT.md`](./CONTEXT.md) for the full architecture overview.

## Repository

https://github.com/xhxaidi/BeanX_backend

## Tech stack

- **Runtime:** Bun 1.3
- **Framework:** Elysia (+ `@elysiajs/cors`)
- **ORM:** Prisma 7 (`prisma-client` generator + `@prisma/adapter-pg`)
- **Database:** PostgreSQL
- **Auth:** Clerk (`@clerk/backend` `verifyToken`)
- **AI:** Gemini (`gemini-2.5-flash`) via `@google/genai` — chat/recipe + vision scan

## Getting started

```bash
cd backend
bun install

# configure secrets
cp .env.example .env      # then fill in DATABASE_URL, CLERK_SECRET_KEY, GEMINI_API_KEY

# database
bun run db:generate       # generate the Prisma client
bun run db:deploy         # apply migrations to DATABASE_URL (prisma migrate deploy)

# run
bun run dev               # watch mode on src/index.ts (http://localhost:3001)
bun run start             # production start
bun test                  # unit tests
```

Bun auto-loads `.env` — no dotenv needed.

## Scripts

| Script | Does |
| --- | --- |
| `bun run dev` | Watch-mode server (`src/index.ts`) |
| `bun run start` | Start the server |
| `bun run db:generate` | Regenerate the Prisma client |
| `bun run db:migrate` | Create + apply a dev migration (`prisma migrate dev`) |
| `bun run db:deploy` | Apply migrations in prod (`prisma migrate deploy`) |
| `bun run db:studio` | Open Prisma Studio |
| `bun test` | Run unit tests |

## API surface

🌐 public · 🔒 Clerk bearer token.

| Method & path | Auth | Purpose |
| --- | --- | --- |
| `GET /`, `GET /health` | 🌐 | liveness |
| `GET /origins`, `GET /methods` | 🌐 | reference data (`lib/reference.ts`) |
| `GET /shared/:shareId` | 🌐 | read-only shared entry (only when `isPublic`) |
| `GET /me` | 🔒 | current user (upserted by the auth plugin) |
| `POST /scan` (multipart `image`) | 🔒 | Gemini vision bean scan |
| `POST /brew/chat` | 🔒 | brew assistant — `{ reply, recipe? }` |
| `POST /brew-log` | 🔒 | record a performed brew session (feeds stats) |
| `GET/POST /passport`, `GET/PATCH/DELETE /passport/:id` | 🔒 | passport entries |
| `POST /passport/:id/brew`, `PATCH /passport/:id/brew/:index` | 🔒 | brew methods on an entry |
| `GET /stats`, `GET /map/pins` | 🔒 | stats tab + map pins |
| `GET/POST /follows`, `DELETE /follows/:followingId` | 🔒 | follow graph |
| `GET /products?beanId=`, `GET /roasters`, `GET/POST /orders` | 🔒 | commerce |

Full table with frontend callers and response contracts: `CONTEXT.md` §6.

## Layout

```
src/
  index.ts        Elysia app — mounts route groups
  db.ts           Prisma client (pg adapter)
  middleware/     auth plugin (Clerk verifyToken → userId, upsert User)
  routes/         thin HTTP handlers, one file per domain
  services/       gemini.service.ts, stats.service.ts
  lib/            prompts, mappers (Prisma → frontend `Entry`), reference data
prisma/           schema + migrations
```

## Deployment (Railway)

Build runs `prisma generate`; release runs `bun run db:deploy`; start runs `bun run start`.
Required env: `DATABASE_URL`, `CLERK_SECRET_KEY`, `GEMINI_API_KEY`, `PORT`, `CORS_ORIGIN`.
