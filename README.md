# MOON PAATI

A story-driven lunar exploration and cooking game. The product combines a cinematic public website, a browser-based 3D game, persistent player progression and real-time co-op play.

## Current delivery status

This repository is a clean greenfield foundation. Phase 0 environment inspection and Phase 1–5 foundation work have been recorded. The first public landing-page milestone and API health endpoint are being established as the initial vertical slice. The full 3D game, production character assets, persistent authentication, MongoDB-backed progression and multiplayer are **not** represented as complete yet.

See [`docs/DEVELOPMENT_PROGRESS.md`](docs/DEVELOPMENT_PROGRESS.md) for evidence-based phase status.

## Requirements

- Node.js 22+
- npm 10+
- MongoDB 7+ for persistence work (not required for the current health endpoint)

## Setup

```bash
cp .env.example .env
npm install
npm run dev
```

- Web: http://localhost:3000
- API health: http://localhost:4000/health

## Workspace

- `apps/web` — Next.js App Router website and future game client
- `apps/api` — TypeScript API service
- `packages/shared` — shared domain types and validation contracts
- `docs` — architecture, design, asset pipeline and progress records

## Engineering rules

- Never trust client-submitted rewards, inventory deltas or mission completion.
- Do not label mock or in-memory behavior as persistent or multiplayer.
- Keep human character quality dependent on real, licensed rigged assets; do not disguise primitives as final characters.
- Keep secrets out of source control.
- Production deployment and paid asset acquisition require explicit authorization.
