# travl.js Travel CRM

A complete Travel CRM platform built with modern web technologies. This monorepo contains both the frontend and backend applications, configured for deployment on Netlify.

## 📁 Project Structure

```
trevion-crm/
├── frontend/                 # TanStack Start React Application
│   ├── src/                  # Source code
│   ├── public/               # Static assets
│   ├── package.json
│   └── vite.config.ts        # Configured for Netlify adapter
│
├── backend/                  # Express.js + Prisma API
│   ├── src/
│   │   ├── routes/           # API route modules
│   │   ├── controllers/      # Request handlers
│   │   ├── services/         # Business logic
│   │   ├── middleware/       # Express middleware
│   │   ├── app.ts            # Express app factory
│   │   ├── netlify-entry.ts  # Netlify Functions entry point
│   │   └── index.ts          # Main server entry (for local dev)
│   ├── prisma/
│   │   ├── schema.prisma     # Database schema
│   │   └── migrations/       # Database migrations
│   ├── package.json
│   └── tsconfig.json
│
├── netlify/
│   ├── database/
│   │   ├── schema.prisma     # Prisma schema for Netlify
│   │   └── migrations/       # Prisma migrations
│   ├── functions/
│   │   └── api.js            # Netlify Functions entry point
│   └── netlify.toml          # Netlify configuration
│
├── package.json              # Root package.json with workspace scripts
├── netlify.toml              # Netlify build & deploy configuration
└── README.md
```

## 🚀 Quick Start

### Prerequisites

- Node.js 20+
- npm 10+ (root tooling and the backend)
- [bun](https://bun.sh) (the frontend; `frontend/bun.lock` is the committed lockfile)
- PostgreSQL database (for production)

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd trevion-crm

# Root tooling (netlify-cli, concurrently) — npm
npm install

# Frontend dependencies — bun (frontend/bun.lock)
cd frontend && bun install && cd ..

# Backend dependencies — npm (backend/package-lock.json)
npm install --prefix backend
```

### Development

```bash
# Start both frontend and backend concurrently
npm run dev

# Or start individually:
# Frontend: npm run dev --prefix frontend (runs on http://localhost:5173)
# Backend:  npm run dev --prefix backend   (runs on http://localhost:3000)
```

### Environment Variables

#### Frontend (`.env` in frontend/)
```env
VITE_API_URL=http://localhost:3000/api/v1
```

#### Backend (`.env` in backend/)
```env
DATABASE_URL=postgresql://user:pass@localhost:5432/traveldesk
JWT_SECRET=your-secret-key
CORS_ORIGINS=http://localhost:5173
PORT=3000
NODE_ENV=development
```

## 🏗️ Building for Production

```bash
# Build both frontend and backend
npm run build

# Build individually:
npm run build:frontend  # Outputs to frontend/dist
npm run build:backend   # Outputs to backend/dist
```

## 🌐 Netlify Deployment

This project is configured for deployment on Netlify with:

1. **Frontend**: SSR via the TanStack Start / Nitro Netlify adapter (`frontend/dist`)
2. **Backend**: Netlify Functions (`netlify/functions/api.js`, wrapping `backend/dist/netlify-entry.js`)
3. **Database**: PostgreSQL, migrated with Prisma

### Deploy Steps

1. Push to GitHub
2. Connect the repository to Netlify — `netlify.toml` already sets the build
   command (bun for the frontend, npm for the backend), `frontend/dist` as the
   publish directory and `netlify/functions` as the functions directory, so no
   build settings need to be entered by hand.
3. Add the environment variables below in the Netlify dashboard
4. Deploy!

> Only Bun auto-detection relies on a lockfile in the base directory; since
> `bun.lock` lives in `frontend/`, `netlify.toml` requests Bun through the
> `BUN_VERSION` build environment variable.

### Railway Deployment (alternative)

The same codebase also deploys to Railway via the committed `railway.json` files:

1. **Backend service** — root directory `backend/`, builder `DOCKERFILE`. Railway builds `backend/Dockerfile` (Postgres-only, runs `prisma migrate deploy` on start via `docker-entrypoint.sh`). Set `DATABASE_URL` (Postgres), `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `CORS_ORIGINS`, `FRONTEND_URL`, `PORT` (default 4000). Healthcheck: `/api/v1/health`.
2. **Frontend service** — root directory `frontend/`, builder `RAILPACK`. Build command `NITRO_PRESET=node-server npm run build`, start `node .output/server/index.mjs`. Set `VITE_API_URL` (HTTPS) and `NITRO_PRESET=node-server`. Healthcheck: `/`.
3. Add a Postgres plugin to the backend service and wire `DATABASE_URL`.

`vite.config.ts` selects the Nitro preset from `NITRO_PRESET` (defaults to `netlify`), so one codebase serves both platforms.

### Netlify Environment Variables

Required (see `backend/.env.example` for the full list and
[`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) for the complete runbook):
- `DATABASE_URL` - PostgreSQL connection string
- `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` - Strong secrets (32+ chars) for JWT signing
- `CORS_ORIGINS` - Comma-separated list of allowed origins (e.g., `https://your-site.netlify.app`)
- `VITE_API_URL` - Public API origin baked into the frontend bundle, e.g.
  `https://your-site.netlify.app/api/v1`. The build refuses to run without it
  (and rejects `http://` or `localhost`), so the UI can never ship pointing at
  a dev server.
- `NODE_ENV=production`
- `AUTH_COOKIE_SAME_SITE=none` - When the SSR frontend and API are on different sites
- `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_REGION` - Uploads (serverless disk is ephemeral)
- `CRON_SECRET` - Enables the scheduled job endpoint used by `netlify/functions/cron-tick.mjs`

Optional:
- `REDIS_URL` - Shared rate limiting/throttles across function instances
- `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PLATFORM_WEBHOOK_SECRET` - Stripe invoice + platform billing
- `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `PAYPAL_WEBHOOK_ID`, `PAYPAL_ENV` - PayPal invoices + webhook verification
- `SMTP_*` - Transactional email
- `ALERT_WEBHOOK_URL`, `SENTRY_DSN` - Failure alerting / error tracking

## 📦 Tech Stack

### Frontend
- **Framework**: TanStack Start (React 19 + TanStack Router)
- **Styling**: Tailwind CSS 4
- **State**: TanStack Query, React Hook Form
- **UI**: Radix UI, Lucide React
- **Build**: Vite 6 with Netlify adapter

### Backend
- **Runtime**: Node.js 20+ (Express.js)
- **Database**: PostgreSQL with Prisma ORM
- **Auth**: JWT with bcrypt
- **Real-time**: Socket.io
- **Validation**: Zod
- **Testing**: Vitest

### Deployment
- **Platform**: Netlify
- **Functions**: Netlify Functions (serverless-http)
- **Database**: PostgreSQL (Neon, Supabase, or any provider)

## 🗄️ Database Management

```bash
# Run migrations
npm run db:migrate

# Push schema changes (development)
npm run db:push

# Open Prisma Studio
npm run db:studio

# Seed database
npm run seed
```

## 🧪 Testing

```bash
# Run all tests
npm test

# Frontend tests
npm run test --prefix frontend

# Backend tests
npm run test --prefix backend
```

## 📝 Scripts Reference

| Command | Description |
|---------|-------------|
| `npm run dev` | Start both frontend & backend in dev mode |
| `npm run build` | Build both for production |
| `npm run build:frontend` | Build frontend only |
| `npm run build:backend` | Build backend only |
| `npm run netlify:build` | Build for Netlify deployment |
| `npm run db:migrate` | Run Prisma migrations |
| `npm run db:push` | Push schema to database |
| `npm run db:studio` | Open Prisma Studio |
| `npm run seed` | Seed database with initial data |
| `npm test` | Run all tests |
| `npm run lint` | Lint both projects |
| `npm run typecheck` | Type-check both projects |

## 🔧 Configuration Files

- `netlify.toml` - Netlify build, redirects, headers, and functions config
- `frontend/vite.config.ts` - Vite config with Netlify adapter
- `backend/tsconfig.json` - TypeScript config for backend
- `backend/prisma/schema.prisma` - Database schema

## 📄 License

UNLICENSED - Private project for travl.js Travel CRM