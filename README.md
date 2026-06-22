# Global Budget Tracker

A full-stack monthly budget tracker with AED/INR currency toggle, Supabase authentication, and live exchange rates.

## Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18 + Vite + Tailwind CSS |
| Backend | Node.js + Express |
| Database | PostgreSQL |
| Auth | Supabase (Email + Google OAuth) |
| Exchange Rates | ExchangeRate-API (hourly cache) |
| Deploy | Vercel (frontend) + Railway (backend + DB) |

## Features

- Email and Google login with JWT sessions
- Monthly budget dashboard with income tracking
- 9 default categories + custom categories with icons
- Allocated vs spent tracking with color-coded progress bars (green → amber → red)
- AED ↔ INR toggle using live exchange rates (cached hourly in DB)
- Mobile responsive design

## Project Structure

```
├── backend/
│   ├── src/
│   │   ├── db/           # Schema, pool, migrations
│   │   ├── middleware/    # JWT auth
│   │   ├── routes/        # API endpoints
│   │   ├── services/      # Exchange rate, user sync
│   │   ├── app.js
│   │   └── index.js
│   ├── package.json
│   └── railway.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── lib/
│   │   └── pages/
│   ├── package.json
│   └── vercel.json
└── README.md
```

## Database Tables

- **users** — synced from Supabase Auth
- **budgets** — monthly income per user (month/year)
- **categories** — default + custom categories with icons
- **budget_entries** — allocated/spent amounts in AED per category
- **exchange_rates** — AED→INR rate cache

## API Routes

| Method | Route | Description |
|--------|-------|-------------|
| POST | `/api/auth/login` | Login with Supabase access token → JWT |
| POST | `/api/auth/register` | Register/sync user |
| GET | `/api/budget/:year/:month` | Get budget with entries |
| PUT | `/api/budget/:year/:month` | Update monthly income |
| DELETE | `/api/budget/:year/:month` | Delete budget |
| GET | `/api/categories` | List categories |
| POST | `/api/categories` | Create custom category |
| PUT | `/api/categories/:id` | Update category |
| DELETE | `/api/categories/:id` | Delete custom category |
| PUT | `/api/entries/:id` | Update allocated/spent |
| GET | `/api/rates/aed-inr` | Get cached AED→INR rate |

## Local Development

### Prerequisites

- Node.js 18+
- PostgreSQL database
- Supabase project (with Email + Google auth enabled)
- ExchangeRate-API key ([exchangerate-api.com](https://www.exchangerate-api.com))

### Backend

```bash
cd backend
cp .env.example .env
# Fill in DATABASE_URL, JWT_SECRET, EXCHANGE_RATE_API_KEY, SUPABASE_URL, SUPABASE_ANON_KEY
npm install
npm run db:migrate
npm run dev
```

API runs on `http://localhost:3001`

### Frontend

```bash
cd frontend
cp .env.example .env
# Fill in VITE_API_URL, VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY
npm install
npm run dev
```

App runs on `http://localhost:5173`

## Environment Variables

### Backend (`backend/.env`)

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Secret for signing JWT tokens |
| `EXCHANGE_RATE_API_KEY` | ExchangeRate-API key |
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_ANON_KEY` | Supabase anonymous key |
| `FRONTEND_URL` | Frontend URL for CORS (Vercel domain in prod) |
| `PORT` | Server port (default 3001) |

### Frontend (`frontend/.env`)

| Variable | Description |
|----------|-------------|
| `VITE_API_URL` | Backend API URL |
| `VITE_SUPABASE_URL` | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Supabase anonymous key |

## Deployment

### Railway (Backend + PostgreSQL)

1. Create a new Railway project
2. Add a PostgreSQL plugin — Railway sets `DATABASE_URL` automatically
3. Deploy the `backend/` directory
4. Set environment variables: `JWT_SECRET`, `EXCHANGE_RATE_API_KEY`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `FRONTEND_URL` (your Vercel domain), `NODE_ENV=production`
5. Railway runs migrations on deploy via `railway.json`

### Vercel (Frontend)

1. Import the `frontend/` directory
2. Set environment variables: `VITE_API_URL` (Railway backend URL), `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`
3. Deploy

### Supabase Setup

1. Enable Email auth in Authentication → Providers
2. Enable Google OAuth (add Google Cloud OAuth credentials)
3. Add your Vercel domain to Site URL and Redirect URLs

### CORS

The backend allows requests from `FRONTEND_URL` and any `*.vercel.app` domain. Set `FRONTEND_URL` to your production Vercel URL on Railway.

## Exchange Rate Cron

The backend fetches AED→INR rates on startup and refreshes every hour via `node-cron`. Rates are cached in the `exchange_rates` table and served from cache when younger than 1 hour.
