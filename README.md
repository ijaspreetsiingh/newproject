# Trevion Travel CRM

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
- npm 10+
- PostgreSQL database (for production)

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd trevion-crm

# Install root dependencies
npm install

# Install frontend dependencies
npm install --prefix frontend

# Install backend dependencies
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

1. **Frontend**: Static site / SSR via TanStack Start Netlify adapter
2. **Backend**: Netlify Functions (`netlify/functions/api.js`)
3. **Database**: Prisma migrations in `netlify/database/migrations`

### Deploy Steps

1. Push to GitHub
2. Connect repository to Netlify
3. Configure build settings:
   - Build command: `npm run netlify:build`
   - Publish directory: `frontend/dist`
   - Functions directory: `netlify/functions`
4. Add environment variables in Netlify dashboard
5. Deploy!

### Netlify Environment Variables

Required:
- `DATABASE_URL` - PostgreSQL connection string
- `JWT_SECRET` - Secret for JWT tokens
- `CORS_ORIGINS` - Comma-separated list of allowed origins (e.g., `https://your-site.netlify.app`)
- `NODE_ENV=production`

Optional:
- `SENDGRID_API_KEY` - For emails
- `REDIS_URL` - For caching/sessions
- `SENTRY_DSN` - For error tracking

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

UNLICENSED - Private project for Trevion Travel CRM