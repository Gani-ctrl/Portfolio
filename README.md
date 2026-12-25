# Dasari Tirumala Ganesh — Developer Portfolio Monorepo

A production-engineered, dual-theme personal developer portfolio built for **Dasari Tirumala Ganesh**, organized as an npm workspaces monorepo with a React 19 + TypeScript + Tailwind v4 frontend, a modular Express + TypeScript backend API, shared types/validation packages, and normalized Supabase PostgreSQL + Storage SQL migrations.

## Quick Start

```bash
# 1. Install workspace dependencies
npm install

# 2. Copy environment template and add your Supabase keys when ready
cp .env.example .env

# 3. Run typechecking, linting, and backend API tests
npm run typecheck
npm run lint
npm test

# 4. Run frontend dev server (works offline with verified fallback catalog)
npm run dev:frontend

# 5. Run backend API server (in a separate terminal)
npm run dev:backend
```

## Monorepo Layout

- `apps/frontend`: React + Vite + Motion dual-theme portfolio web application.
- `apps/backend`: Modular Express + TypeScript REST API (`projects`, `certificates`, `roles`, `technologies`, `contact`, `settings`, `storage`).
- `packages/shared-types`: Shared DTOs across frontend and backend (`@portfolio/shared-types`).
- `packages/validation`: Shared Zod schemas and validators (`@portfolio/validation`).
- `supabase/`: PostgreSQL schema migrations, Row Level Security (RLS) policies, Storage bucket setup, and seed data.
- `docs/`: Deep technical documentation covering architecture, database, storage, API, design tokens, and content management.

## Documentation Index

- [Architecture Overview](docs/ARCHITECTURE.md)
- [Design System & Dual Themes](docs/DESIGN_SYSTEM.md)
- [Database Schema & RLS](docs/DATABASE.md)
- [Supabase Storage & Security](docs/STORAGE.md)
- [Backend REST API](docs/API.md)
- [Project Structure & Content Editing](docs/PROJECT_STRUCTURE.md)
- [Local Setup & Deployment](docs/SETUP.md)
