# review-table

An open-source code review practice platform where developers review self-contained pull request scenarios inside a read-only, IDE-style workspace and get immediate deterministic feedback — no repository setup required.

Currently in the **Prototype v0.1** validation phase (MIT licensed).

## Documentation

| Document                                             | What it covers                                                                                                 |
| ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| [docs/constraints.md](docs/constraints.md)           | Source of truth for prototype scope, timeline, AI/security guardrails, architecture boundaries, and hygiene.   |
| [docs/core-specs.md](docs/core-specs.md)             | Problem statement, prototype vs. long-term vision, layer boundaries, data model, and deterministic evaluation. |
| [docs/feature-specs.md](docs/feature-specs.md)       | Feature-by-feature requirements, current implementation status, and acceptance criteria (F1–F12).              |
| [docs/priorities.md](docs/priorities.md)             | P0/P1/P2 prototype priorities, out-of-scope items, and scheduling decision rules.                              |
| [docs/roadmap.md](docs/roadmap.md)                   | Three-week build, polish, and pilot-launch plan with exit gates and post-prototype decision criteria.          |
| [docs/learnings/README.md](docs/learnings/README.md) | Non-obvious environment, runtime, and tooling issues encountered during development (one file per entry).      |

## Tech stack

- **Framework & language:** Next.js (App Router), React, and TypeScript (strict mode)
- **UI:** Tailwind CSS v4, shadcn/ui (`@base-ui/react`), Lucide icons, and JetBrains Mono Nerd Font
- **Code viewer:** Monaco Editor (`@monaco-editor/react`) in read-only mode
- **Database:** Neon PostgreSQL and Drizzle ORM (schema defined; UI currently reads from mock data)
- **Testing & tooling:** Node.js built-in test runner (`node --test`), ESLint, Prettier, Husky, and `lint-staged`

For exact versions and layer boundaries, see [docs/core-specs.md](docs/core-specs.md#3-core-architecture-and-principles).

## Additional Resources:

- [Monaco-editor](https://github.com/microsoft/monaco-editor#concepts)

## Local setup

Requires **Node.js 22.18+** (or 24 LTS) and **npm**.

```bash
git clone https://github.com/ContribOS/ReviewCode.git
cd ReviewCode
npm install
```

Create a `.env` file in the project root:

```env
DATABASE_URL=your_postgresql_connection_string
```

Start the dev server and open `http://localhost:3000`:

```bash
npm run dev
```

See [CONTRIBUTING.md](CONTRIBUTING.md#available-scripts) for available npm scripts (build, lint, and tests) and Husky pre-commit hook details.

## Contributing

Contributions are welcome! Read [CONTRIBUTING.md](CONTRIBUTING.md) to get started with local setup, code conventions, project structure, authoring review levels, and the pull request workflow (PRs target `dev`).

## Contributors

Thanks to everyone who has contributed so far:

- **Kirti Anand** (`aniTech-addict`)
- **Sushri Sangita Swain** (`@Sangitaswain`)

## License

[MIT](LICENSE)
