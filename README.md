# DevFlow v2

**Developer Workflow Workspace** — Plan → Execute → Connect → Automate → Review.

> **Current status:** Phase 1 complete (monorepo foundation, design system, responsive application shell, shared contracts, and API skeleton). Authentication, database-backed domain features, automations, GitHub integration, and AI planning are not yet implemented.

## Repository layout

```text
/
├── apps/
│   ├── web/                 # React 19 + Vite + TypeScript + Tailwind v4 + Motion
│   └── api/                 # Express 5 + TypeScript API skeleton (health, logging, security headers)
├── packages/
│   └── contracts/           # Shared Zod schemas, enums, and API envelope types
├── infrastructure/
│   └── docker-compose.yml   # Local MongoDB (replica set) and Redis definitions
├── docs/                    # Approved v2 specifications (source of truth)
├── archive/devflow-v1/      # Preserved v1 React learning prototype
├── Devflow_Plan/            # Preserved v1 planning notes
├── AGENTS.md                # Persistent engineering rules
└── package.json             # npm workspaces and root scripts
```

## Prerequisites

- **Target runtime:** Node.js `26` LTS (see `.nvmrc`). Local development was verified on Node.js `v24.14.1`.
- **Package manager:** npm `11+`
- **Optional local services (Phase 2+):** Docker for `infrastructure/docker-compose.yml` (MongoDB replica set + Redis).

## Environment setup

Copy `.env.example` to `.env` before configuring database, Redis, or provider settings:

```bash
cp .env.example .env
```

Never commit `.env`, private keys, or real tokens. Never place secrets in `VITE_*` variables.

## Common scripts

```bash
npm run dev:web        # Start Vite dev server (http://localhost:5173, proxies /api & /health)
npm run dev:api        # Start Express 5 API skeleton (http://localhost:4000)
npm run build          # Build contracts, API, and web app
npm run lint           # Run ESLint across apps/, packages/, and scripts/
npm run format:check   # Check Prettier formatting across workspaces
npm run typecheck      # Build contracts and typecheck all workspaces
npm run test           # Run Vitest unit/API tests across workspaces
npm run audit:deps     # Run npm audit (high/critical)
npm run dev:v1         # Run preserved v1 prototype
npm run build:v1       # Build preserved v1 prototype
```

## Approved specifications

1. [PRD](docs/PRD.md)
2. [System Architecture](docs/SYSTEM_ARCHITECTURE.md)
3. [Frontend Architecture & Design](docs/FRONTEND_ARCHITECTURE.md)
4. [Backend Architecture](docs/BACKEND_ARCHITECTURE.md)
5. [Security](docs/SECURITY.md)
6. [Phased Development Plan](docs/DEVELOPMENT_PLAN.md)

## Known limitations (end of Phase 1)

- No authentication, sessions, or database persistence yet (scheduled for Phase 2–3).
- Public auth forms (`/login`, `/register`) are visual previews only and display explicit notices.
- Authenticated `/app/*` routes are empty placeholder shells with no mock domain data.
- `/health/ready` reports `disabled` for MongoDB and Redis when `MONGODB_URI` / `REDIS_URL` are unset.
- Local runtime is Node `v24.14.1`; install Node `26` LTS locally to match `.nvmrc` and CI.
