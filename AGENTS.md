## Project guardrails

Follow [docs/constraints.md](docs/constraints.md) as the source of truth for project scope, AI and security rules, architecture, data, and tooling. Read [docs/core-specs.md](docs/core-specs.md), [docs/feature-specs.md](docs/feature-specs.md), [docs/priorities.md](docs/priorities.md), and [docs/roadmap.md](docs/roadmap.md) before making non-trivial changes.

### Agent operating rules

- Do not overwrite or discard uncommitted user changes unless asked.
- Do not run destructive database commands (drops, resets, destructive migrations) without explicit confirmation.
- Do not claim a change is verified until you run the relevant checks (`npm run lint`, `npm test`, and `npm run build` for code changes).
