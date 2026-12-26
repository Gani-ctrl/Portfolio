# Dasari Tirumala Ganesh — Developer Portfolio Monorepo

A production-engineered, dual-theme personal developer portfolio built for **Dasari Tirumala Ganesh**, organized as an npm workspaces monorepo with a React 19 + TypeScript + Tailwind v4 frontend, a modular Express + TypeScript backend API, shared types/validation packages, and normalized Supabase PostgreSQL + Storage SQL migrations.

## Quick Start

```bash
# 1. Install workspace dependencies
npm install

# 2. Copy environment template and configure environment variables
cp .env.example .env

# 3. Run typechecking, linting, and backend API tests
npm run typecheck
npm run lint
npm test

# 4. Run frontend + backend concurrently for local development
npm run dev
```

Or run them in separate terminals:

```bash
# Terminal 1: Backend API on http://127.0.0.1:4000
npm run dev:backend

# Terminal 2: Frontend Vite dev server on http://localhost:5173 (proxies /api -> 4000)
npm run dev:frontend
```

## Monorepo Layout

- `apps/frontend`: React 19 + Vite + Motion 12 + Tailwind v4 dual-theme portfolio web application (`vercel.json` at repository root and `public/_redirects` included for SPA hosting).
- `apps/backend`: Modular Express + TypeScript REST API (`projects`, `certificates`, `roles`, `technologies`, `contact`, `settings`, `storage`, `health`) with startup environment validation (`render.yaml` blueprint included).
- `packages/shared-types`: Shared DTOs across frontend and backend (`@portfolio/shared-types`).
- `packages/validation`: Shared Zod schemas and validators (`@portfolio/validation`).
- `supabase/`: PostgreSQL schema migrations (`0001`–`0008`), Row Level Security (RLS) policies, Storage bucket policies, and idempotent seed data (`seed.sql`).
- `docs/`: Technical documentation covering architecture, database, storage, API, design tokens, setup, production deployment, and final readiness report.

## Documentation Index

- [Architecture Overview](docs/ARCHITECTURE.md)
- [Design System & Dual Themes](docs/DESIGN_SYSTEM.md)
- [Database Schema & RLS](docs/DATABASE.md)
- [Supabase Storage & Security](docs/STORAGE.md)
- [Backend REST API](docs/API.md)
- [Project Structure & Content Editing](docs/PROJECT_STRUCTURE.md)
- [Local Setup & Environment Configuration](docs/SETUP.md)
- [Production Deployment & Resend DNS Guide](docs/DEPLOYMENT.md)
- [Private Admin CMS Operations Guide](docs/ADMIN-CMS.md)
- [Final Production Readiness Report](docs/FINAL-PRODUCTION-REPORT.md)
