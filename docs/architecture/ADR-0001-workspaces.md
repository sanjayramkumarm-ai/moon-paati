# ADR-0001: npm workspaces for the initial monorepo
- Status: Accepted
- Context: The project needs a web client, independent API and shared domain contracts without requiring multiple package managers.
- Decision: Use npm workspaces and TypeScript strict mode.
- Consequences: One lockfile and consistent scripts; package boundaries remain explicit. Revisit only if build orchestration or dependency scale makes a dedicated monorepo tool materially beneficial.
