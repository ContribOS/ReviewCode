# Contributing to `review-table`

This project uses the MIT license and is open source.

During the prototype phase, keep pull requests small and aligned with [docs/constraints.md](docs/constraints.md), [docs/priorities.md](docs/priorities.md), and [docs/roadmap.md](docs/roadmap.md).

---

## Local setup

### Prerequisites

- Node.js 22.18+ (or 24 LTS) for running TypeScript unit tests with `node --test`
- npm

### Install and run

```bash
git clone https://github.com/ContribOS/ReviewCode.git
cd ReviewCode
npm install
```

Create a `.env` file in the repo root. Do not commit `.env`:

```env
DATABASE_URL=your_postgresql_connection_string
```

Start the dev server:

```bash
npm run dev
```

Open `http://localhost:3000`.

### Available scripts

| Command         | Purpose                                                                      |
| --------------- | ---------------------------------------------------------------------------- |
| `npm run dev`   | Start the Next.js dev server                                                 |
| `npm run build` | Run the production build and type check                                      |
| `npm start`     | Start the production server                                                  |
| `npm run lint`  | Run ESLint                                                                   |
| `npm test`      | Run domain unit tests with `node --test lib/domain/__tests__/domain.test.ts` |

---

## Code conventions and quality gates

TypeScript, ESLint, Prettier, Husky, and security rules live in [docs/constraints.md](docs/constraints.md#5-tooling-security-and-repo-hygiene).

This repo runs Next.js `16.5.3`. Check `node_modules/next/dist/docs/` before using unfamiliar App Router or config APIs.

---

## Project structure and boundaries

Keep changes inside the matching layer:

- `app/` holds App Router pages, layouts, Suspense boundaries, and future server handlers.
- `components/` holds UI split into `levels/`, `review/`, `shared/`, and shadcn `ui/`.
- `hooks/` holds thin React wrappers around pure domain state, such as `use-review-workspace.ts`.
- `lib/domain/` holds pure TypeScript logic with no React, Next.js, or database imports. Add unit tests in `lib/domain/__tests__/domain.test.ts` for every change here.
- `lib/data/` holds the repository layer (`review-repository.ts`) plus mock and seed data.
- `db/` holds the Drizzle schema (`schema.ts`) and Neon client (`index.ts`).
- `types/` holds shared types (`domain.ts`, `editor.ts`, `evaluation.ts`).

---

## Adding or editing review levels

When you add a level or edit an existing one, follow these rules:

1. Keep IDs stable and verify that every bug line range falls inside its file's line count (see [docs/constraints.md](docs/constraints.md#4-architecture-and-data-constraints)).
2. Write self-contained modules that a learner can review in a few minutes without outside repository context.
3. Add clean decoy files where useful so learners read the code instead of guessing.
4. Write specific root-cause explanations that state why the code fails and how to fix it.
5. Add 2 to 4 non-spoiler PR focus checklist items that point learners toward behaviors to check, such as input handling, shared state, or timing, without giving away file names, line numbers, or fixes.
6. Reuse existing broad tags from `tags` so pre-submit tags do not spoil answers. Map each `expectedBug` to a tag, and add a short `/concepts/[slug]` article if you introduce a new tag.
7. Set difficulty from 1 to 5:
    - 1 to 2 for obvious single-file or common bugs
    - 3 for subtle logic, edge cases, or multi-file traces
    - 4 to 5 for concurrency, security, or cross-module bugs

---

## Pull request workflow

1. Branch from `dev` with a descriptive name (`feat/...`, `fix/...`, `refactor/...`, `docs/...`) and open your pull request against **`dev`** (not `main`). Maintainers promote `dev` to `main`.
2. Keep each pull request single-purpose. Check [docs/priorities.md](docs/priorities.md) before adding dependencies, changing the schema, or building out-of-scope features.
3. Run the verification suite before opening a pull request:
    ```bash
    npm run lint && npm test && npm run build
    ```
4. In the pull request description, include:
    - What changed and why
    - How you verified it (tests or manual checks)
    - Screenshots for UI changes
    - Required `.env` or database schema updates

## What not to commit

- `.env`, API keys, secrets, or database connection strings
- Unrelated formatting changes outside the files you edited
- Auto-managed `<!-- BEGIN:nextjs-agent-* -->` blocks in `AGENTS.md` (they are disabled in `next.config.ts`)
