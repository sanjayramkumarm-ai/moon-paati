# Architecture baseline

## System boundaries
- **Web client:** Next.js App Router; public marketing/story routes and authenticated player surfaces.
- **Game runtime:** isolated React Three Fiber scene modules under `apps/web/src/game`; simulation state must not be coupled to page presentation.
- **API:** Express service with module boundaries for identity, player profile, missions, recipes, inventory, rewards, social and multiplayer.
- **Shared contracts:** Zod schemas and domain types in `packages/shared`; API validates all untrusted input at the boundary.
- **Persistence:** MongoDB via Mongoose once database integration is introduced. The current API deliberately exposes only a health route; no fake persistence is claimed.
- **Realtime:** Socket.IO planned for presence and cooperative sessions. Server remains authoritative for mission, inventory and reward state.

## Trust boundaries
The browser is untrusted. It may send player intent and input, never authoritative reward amounts, inventory totals or mission-completion decisions. The API validates ownership, membership, prerequisites and idempotency before writes. Password hashes and session secrets are never included in player-profile documents or logs.

## Initial vertical slice
Public landing page → story/features → play route (honest not-yet-available state). API health route is independent. Authentication and the actual 3D game are subsequent milestones, not mocked as live.

## Decisions
- npm workspaces instead of adding a second package manager requirement.
- TypeScript strict mode and shared Zod contracts from the start.
- Separate API process so game rendering and network services can scale independently.
- MongoDB integration deferred until connection configuration and persistence tests can be implemented together.
