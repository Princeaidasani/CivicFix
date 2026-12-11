# CivicFix

CivicFix is a full-stack urban issue tracking and complaint management platform. Citizens use it to report local problems such as potholes, broken streetlights or uncollected garbage. City authorities then review, assign and resolve those reports, with every step visible to the citizen who raised them.

## Features

**For citizens**
- Register and log in securely (passwords hashed with scrypt, sessions stored in PostgreSQL)
- Report an issue with a category, description, address and photo
- Follow each report through a status timeline: reported → reviewed → assigned → in progress → resolved, or delayed
- Get **live notifications** (WebSocket) whenever an authority updates a report
- See a dashboard of your own reports

**For authorities and admins**
- See every reported issue, with combined category and status filters
- Update an issue's status, add notes and set estimated completion dates
- Assign issues to field teams, then mark them complete or record a delay reason
- Analytics: issues by category and by city, plus delayed assignments (admin only)
- Admins can create new teams

## Tech Stack

| Layer | Tech |
| --- | --- |
| Frontend | React 18, TypeScript, Vite, Tailwind CSS, Radix UI, TanStack Query v5, Wouter, Recharts, Framer Motion |
| Backend | Node.js, Express, TypeScript, Passport (local strategy), express-session, Multer, `ws` WebSockets |
| Database | PostgreSQL with Drizzle ORM (`pg` driver), session store via `connect-pg-simple` |
| Validation | Zod, with insert schemas generated from the database schema (`drizzle-zod`) |

## Project Structure

```text
client/                  React frontend
  src/pages/             Landing, auth, citizen and authority pages
  src/components/        Issue cards, timeline, analytics charts, UI kit
  src/hooks/             Auth and live-notification hooks
server/
  index.ts               App entry: database check, auth, routes, WebSockets
  auth.ts                Registration, login, sessions
  routes.ts              REST API
  realtime.ts            WebSocket server, authenticated through the login session
  storage.ts             All database queries
  db.ts                  PostgreSQL connection
  seed.ts                Demo data
shared/schema.ts         Database tables + validation, shared by client and server
uploads/                 Uploaded issue photos (git-ignored)
```

## Getting Started

### Prerequisites

- Node.js 18 or newer
- PostgreSQL 14+: a local install, or a free hosted database (Neon, Supabase, Railway)

### Setup

```bash
git clone https://github.com/Princeaidasani/CivicFix.git
cd CivicFix
npm install
cp .env.example .env        # then set DATABASE_URL and SESSION_SECRET
npm run db:push             # create the tables
npm run db:seed             # optional: demo accounts, teams and sample issues
npm run dev                 # http://localhost:5000
```

The frontend and the API both run on the same port, `5000`.

### Demo accounts

After `npm run db:seed`, all of these use the password `password123`:

| Role | Email |
| --- | --- |
| Admin | `admin@civicfix.demo` |
| Authority | `authority@civicfix.demo` |
| Citizen | `citizen@civicfix.demo` |

Citizens log in at `/auth`; authorities and admins log in at `/authority-login`.

## Environment Variables

| Variable | Description |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string. Add `?sslmode=require` for hosted databases |
| `SESSION_SECRET` | Secret for signing login cookies (required in production) |
| `PORT` | Server port, default `5000` |
| `ALLOW_STAFF_SIGNUP` | `true` (default) lets anyone register as an authority/admin, which is handy for demos. Set it to `false` in production |

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the app in development mode with hot reload |
| `npm run build` | Build the frontend and bundle the server into `dist/` |
| `npm start` | Run the production build |
| `npm run check` | Type-check the whole project |
| `npm run db:push` | Create or update the database tables from `shared/schema.ts` |
| `npm run db:seed` | Add demo accounts, teams and sample issues |

## API Overview

| Area | Endpoints |
| --- | --- |
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/user` |
| Issues | `GET` / `POST /api/issues`, `GET /api/my-issues`, `GET /api/issues/:id`, `GET /api/issues/:id/timeline` |
| Workflow (authority) | `POST /api/issues/:id/status`, `/assign`, `/complete`, `/delay`, `/update-completion-date`; `GET /api/issues/:id/assignment` |
| Teams | `GET /api/teams` (authority), `POST /api/teams` (admin) |
| Notifications | `GET /api/notifications`, `GET /api/notifications/unread-count`, `POST /api/notifications/:id/read`, `POST /api/notifications/mark-all-read` |
| Analytics | `GET /api/dashboard/stats`, `GET /api/analytics/categories`, `GET /api/analytics/cities`, `GET /api/admin/frequent-issues`, `GET /api/admin/frequent-cities`, `GET /api/admin/delayed-authorities` |
| Live updates | WebSocket at `/ws`; sends `notification_count` and `new_notification` events |

## Security

- Passwords are hashed with scrypt and a random salt; they are never returned by the API.
- Sessions are stored server-side in PostgreSQL, and cookies are `httpOnly`, `sameSite=lax` and HTTPS-only when served over HTTPS.
- Citizens can only see their own reports and notifications. Workflow actions need the authority role, and team creation and delay analytics need the admin role.
- WebSocket connections are identified from the login session, not from anything the browser sends.
- Never commit `.env`. In production, set a strong `SESSION_SECRET` and `ALLOW_STAFF_SIGNUP=false`.

## Author

**Prince Aidasani** — [github.com/Princeaidasani](https://github.com/Princeaidasani)
