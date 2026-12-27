# BMS

BMS is a Turborepo-based monorepo with:

- a Next.js web app (`apps/web`)
- an Express HTTP API (`apps/http-server`)
- a WebSocket server (`apps/websocket`)
- a shared Prisma package (`packages/prisma`)
- shared UI, ESLint, and TypeScript config packages

## Tech Stack

- **Monorepo:** Turborepo + pnpm workspaces
- **Frontend:** Next.js + React + TypeScript
- **Backend:** Express + WebSocket (`ws`)
- **Database:** PostgreSQL + Prisma

## Repository Structure

```text
apps/
  web/           # Next.js app (port 3000)
  http-server/   # Express API server (port 3001)
  websocket/     # WebSocket server (port 4001)
packages/
  prisma/        # Shared Prisma client + schema
  ui/            # Shared React UI components
  eslint-config/ # Shared lint configuration
  typescript-config/ # Shared TypeScript configuration
```

## Prerequisites

- Node.js `>= 18`
- pnpm `9`
- PostgreSQL database

## Setup

1. Install dependencies:

```bash
pnpm install
```

2. Set the database URL (recommended in a local `.env` file):

```bash
export DATABASE_URL="postgresql://<user>:<password>@<host>:<port>/<database>"
```

If your username or password contains special characters, URL-encode them.

3. Run database migrations for local development:

```bash
cd packages/prisma
npx prisma migrate dev
cd ../..
```

## Development

Run everything with Turborepo:

```bash
pnpm dev
```

Or run individual apps:

```bash
pnpm --filter web dev
pnpm --filter @repo/http-server dev
pnpm --filter @repo/websocket dev
```

## Useful Commands

```bash
pnpm lint
pnpm check-types
pnpm build
pnpm format
```

> Note: `pnpm build` does not require `DATABASE_URL`; the home page queries Prisma on each request. Set `DATABASE_URL` before starting the web app and HTTP server.

## Password handling

New signups store a salted scrypt hash. API responses and the web page never
include the stored password field. There is no password-based sign-in endpoint
yet.

For an existing database, review legacy accounts before deploying: any previous
plaintext passwords must be treated as exposed and reset (and changed wherever
they were reused). This change does not automatically modify existing password
records or invalidate existing accounts.

Run the HTTP regression test with `pnpm --filter @repo/http-server test`. It
uses a test-only in-memory user store and does not require a database connection.
