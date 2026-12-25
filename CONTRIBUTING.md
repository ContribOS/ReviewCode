# Contributing to `review-table`

Thanks for contributing to `review-table`! This project is MIT-licensed and 100% open-source.

During the prototype phase, we prioritize small, focused PRs aligned with [docs/constraints.md](docs/constraints.md), [docs/priorities.md](docs/priorities.md), and [docs/roadmap.md](docs/roadmap.md).

---

## Local Setup

### Prerequisites

- Node.js `20+`
- npm

### Install & Run

```bash
git clone https://github.com/aniTech-addict/review-table.git
cd review-table
npm install
```

Create a `.env` file in the repo root (do **not** commit `.env`):

```env
DATABASE_URL=your_postgresql_connection_string
```

Start the dev server:

```bash
npm run dev
```

Open `http://localhost:3000`.

### Available Scripts

| Command         | Purpose                                                                   |
| --------------- | ------------------------------------------------------------------------- |
| `npm run dev`   | Start Next.js dev server                                                  |
| `npm run build` | Production build & type verification                                      |
| `npm start`     | Run production server                                                     |
| `npm run lint`  | Run ESLint                                                                |
| `npm test`      | Run domain unit tests (`node --test lib/domain/__tests__/domain.test.ts`) |

---

## Code Conventions & Quality Gates

All TypeScript, ESLint, Prettier, Husky, and security constraints are maintained in [docs/constraints.md](docs/constraints.md#5-tooling-security--repo-hygiene).

- **Next.js docs check:** This repo uses Next.js `16.5.3`. Check `node_modules/next/dist/docs/` if using unfamiliar App Router/config APIs.

---

## Project Structure & Boundaries

Keep changes inside the right layer:

- `app/` — App Router pages, layouts, Suspense boundaries, and future server handlers.
- `components/` — UI split into `levels/`, `review/`, `shared/`, and shadcn `ui/`.
- `hooks/` — Thin React wrappers around pure domain state (`use-review-workspace.ts`).
- `lib/domain/` — **Pure TypeScript logic only** (no React, no Next.js, no DB imports). Every change here should be unit-tested in `lib/domain/__tests__/domain.test.ts`.
- `lib/data/` — Repository boundary (`review-repository.ts`) and mock/seed data.
- `db/` — Drizzle schema (`schema.ts`) and Neon client (`index.ts`).
- `types/` — Shared types (`domain.ts`, `editor.ts`, `evaluation.ts`).

---

## Adding or Editing Review Levels

When contributing a new level or editing an existing one:

1. **Keep IDs stable and bug line ranges valid** (see [docs/constraints.md](docs/constraints.md#4-architecture--data-constraints)).
2. **Use realistic, self-contained modules.** Learners should be able to review the level in minutes without external codebase context.
3. **Include clean code / decoy files** where helpful so learners actually inspect code instead of guessing.
4. **Write clear root-cause explanations.** Explain _why_ the code is buggy and _how_ to fix it — avoid vague hints in the post-submit explanation.
5. **Add a non-spoiler PR Focus Checklist.** Pair each level with 2–4 concise checklist items that nudge learners toward the behaviors to inspect (e.g., input handling, shared state, timing) without revealing exact file/line numbers or the fix.
6. **Attach general concept tags.** Reuse existing tags from `tags` (keep pre-submit tags broad so they don't spoil answers), map each `expectedBug` to a tag, and add a short `/concepts/[slug]` article if introducing a new tag.
7. **Set accurate difficulty (1–5):**
    - `1–2`: Obvious single-file or common pitfall
    - `3`: Subtle logic, edge case, or multi-file trace
    - `4–5`: Concurrency, security, or cross-module interaction

---

## Pull Request Workflow

1. Branch from `main` with a clear name (`feat/...`, `fix/...`, `refactor/...`, `docs/...`).
2. Keep PRs small and single-purpose. Follow [docs/priorities.md](docs/priorities.md) — check before introducing new dependencies, schema changes, or out-of-scope features.
3. Before opening a PR, run:
    ```bash
    npm run lint && npm test && npm run build
    ```
4. In the PR description, explain:
    - What changed and why
    - How you verified it (tests/manual check)
    - Any screenshots for UI changes
    - Any `.env` or DB schema updates required

## What Not to Commit

- `.env` or any API keys / secrets / connection strings
- Unrelated formatting churn outside the files you changed
- Removals of Next.js auto-managed blocks in `AGENTS.md` (unless intentionally disabled in `next.config.ts`)
