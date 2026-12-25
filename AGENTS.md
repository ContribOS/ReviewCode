## Project Guardrails

Follow [docs/constraints.md](docs/constraints.md) as the single source of truth for all project scope, AI/security, architecture, data, and tooling rules. Read [docs/core-specs.md](docs/core-specs.md), [docs/feature-specs.md](docs/feature-specs.md), [docs/priorities.md](docs/priorities.md), and [docs/roadmap.md](docs/roadmap.md) before non-trivial changes.

### Agent Operating Rules (Do NOT)

- **Do NOT overwrite or discard uncommitted user changes** without being asked.
- **Do NOT run destructive database commands** (drops, resets, destructive migrations) without explicit confirmation.
- **Do NOT claim a change is verified** without running the relevant checks (`npm run lint`, `npm test`, `npm run build` for code changes).
