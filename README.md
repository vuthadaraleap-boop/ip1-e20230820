# Gym Membership

Internet Programming I, project `ip1-e20230820`. Student: VUTHA DARALEAP (e20230820), group I4-GIC-B, lecturer CHUN Thavorac.

A web app where gym members request a membership, book classes and cancel bookings, and front-desk staff confirm payments and manage classes. Stack: Vue 3 + TypeScript, NestJS, PostgreSQL with Prisma.

## Status

Milestone M2 complete. The specification, wireframes, ERD, API contract, and NestJS + Prisma backend API are in place. The Vue frontend is scaffolded and ready for screens.

| Part | State |
| --- | --- |
| `docs/SPEC.md` | 10 user stories with acceptance criteria, 3 roles |
| `docs/wireframes/` | 6 screens |
| `docs/erd.md` & `docs/api.md` | Database ERD and REST API contract |
| `frontend/` | Blank Vue 3 app with Router, Pinia, Vitest, ESLint and Prettier |
| `backend/` | NestJS + Prisma + PostgreSQL REST API with migrations, seed, and transactional bookings |

## Run the frontend

You need Node 22.18 or newer (Node 24 LTS is recommended). An older Node or npm can fail on `npm install` with an `edgesOut` error. If that happens, update Node.

```bash
cd frontend
npm install
npm run dev
```

Open the address it prints, usually http://localhost:5173.

## Run the backend

You need Node 22.18 or newer and PostgreSQL (Docker or a local PostgreSQL installation).

```bash
# 1. Start PostgreSQL (Option A: Docker from repo root)
docker compose up -d
# Option B: Use a local PostgreSQL server on localhost:5432

# 2. Configure environment variables (never commit .env)
cd backend
cp .env.example .env      # Windows CMD: copy .env.example .env
# If using local PostgreSQL, update DATABASE_URL in backend/.env with your local username and password

# 3. Install dependencies, run migrations, and seed data
npm install
npx prisma migrate dev
npx prisma db seed

# 4. Start the API
npm run start:dev
```

The API listens on http://localhost:3000. Run `npx prisma studio` inside `backend/` to browse the database.

## Test and check

```bash
cd frontend
npx vitest run        # component tests, one run
npm run type-check    # TypeScript
npm run lint          # oxlint and ESLint
npm run build         # type-check and production build
```

```bash
cd backend
npm run build         # TypeScript and NestJS build
```

## Project map

```
README.md           how to run, features
AI_LOG.md           every meaningful AI use
DECISIONS.md        one line per design choice
CHECK.md            filled before each score check
docker-compose.yml  PostgreSQL container setup
docs/
  SPEC.md           user stories, acceptance criteria, permissions, data model
  api.md            REST API contract
  erd.md            database ERD
  wireframes/       main screens
frontend/           Vue 3 + Vite + TypeScript
backend/            NestJS + Prisma + PostgreSQL API
.github/workflows/  CI (from Check 6)
```

## Features and screenshots

Planned features are in `docs/SPEC.md`. Features and screenshots will be added here as the screens are built.