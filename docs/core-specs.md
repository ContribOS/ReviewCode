# Core Specifications — `review-table`

> **Status:** Prototype v0.1 (Validation Phase)
> **Constraints:** See [constraints.md](constraints.md) (single source of truth for timeline, scope, AI, security, and architecture rules).

---

## 1. Problem Statement

In open-source projects, peer-review participation lags far behind code contributions (observed ~**1 : 10** ratio of peer reviewers to PR/issue contributors). Most developers practice _writing_ code, not _reading and reviewing_ someone else's code (human or AI-generated).

Beginners and intermediate developers avoid reviewing live PRs because of:

1. **Consequence anxiety** — fear of approving a buggy change or looking clueless in front of maintainers.
2. **Slow feedback loops** — waiting days to learn whether an LGTM missed a subtle bug (or never finding out).
3. **Codebase overhead** — spending hours understanding a full repository just to review one open diff.
4. **Narrow exposure** — only seeing whatever bug categories happen to appear in a single repo or job.

---

## 2. Product Vision vs. Prototype Scope

### Long-Term Vision (Post-Validation)

An open-source, **offline-first** code review practice platform that addresses four gaps in existing tools (DiffDojo, CodeReviewLab, SULULU):

- **Community** — peer discussions and alternative ways to spot the same bug.
- **Offline access** — downloadable, standalone core & community problem packs with stable IDs.
- **Multi-platform access** — comfortable phone/tablet experience for practicing away from a desk.
- **Topic categorization** — problems grouped by clear concept/bug patterns for deliberate practice.
- **Optional AI assistance** — local small model or external BYOK provider grounded in reference solutions, while deterministic checking remains the source of truth.

### Prototype v0.1 Scope

The prototype exists to answer **one question**: _Will developers voluntarily complete a structured set of code review problems?_

We ship a focused, responsive web app with a small curated mini-course (with topic tags and clean decoy files) to validate demand quickly. All prototype scope boundaries and deferred features are defined in [constraints.md](constraints.md).

---

## 3. Core Architecture & Principles

### Current Codebase Stack

- **Framework:** Next.js `16.5.3` (App Router, `cacheComponents: true`, `partialPrefetching: true`), React `19.3.1`
- **Language:** TypeScript `5.9.3` (strict mode + `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `verbatimModuleSyntax`)
- **UI:** Tailwind CSS v4, shadcn (`base-nova` / `@base-ui/react`), Lucide icons, JetBrains Mono Nerd Font
- **Code Viewer:** `@monaco-editor/react` (strictly read-only). `shiki` is installed in `package.json` but not currently wired into the viewer.
- **Database:** Neon PostgreSQL + Drizzle ORM (`db/schema.ts`, `db/index.ts`) — schema exists, **not yet wired into the repository layer** (currently served from `lib/data/mock-data.ts`).
- **Tests:** Node built-in test runner (`node --test lib/domain/__tests__/domain.test.ts`).

### Layer Boundaries

| Layer                      | Directory     | Responsibility                                                               |
| -------------------------- | ------------- | ---------------------------------------------------------------------------- |
| Routes / Server Components | `app/`        | Routing, data loading, Suspense boundaries, future API/server actions        |
| Feature & Shared UI        | `components/` | Presentational components (`levels/`, `review/`, `shared/`, `ui/`)           |
| React State Adapter        | `hooks/`      | Connects pure domain reducers to React (`use-review-workspace.ts`)           |
| Pure Domain Logic          | `lib/domain/` | Zero React/DB imports; testable with `node --test`                           |
| Data Access Layer          | `lib/data/`   | Repository functions (`review-repository.ts`) swapping mock data for Drizzle |
| Database                   | `db/`         | Drizzle schema and Neon client                                               |
| Types                      | `types/`      | Shared domain, editor, and evaluation contracts                              |

### Architectural Principles

See [constraints.md](constraints.md#3-ai--evaluation-constraints) and [constraints.md](constraints.md#4-architecture--data-constraints) for enforced rules (deterministic checker as source of truth, lightweight rubric without runnable test suites, stable IDs, pure domain layer, read-only viewer).

Product-level principle guiding UX: **zero-consequence, fast feedback loop** — every level yields immediate caught/missed results and explanations right after submission.

---

## 4. Data Model (Current vs. Prototype Gaps)

### Already Defined in `db/schema.ts`

- `tracks` — language tracks (`id`, `slug`, `name`, `description`, `created_at`)
- `levels` — review scenarios/PRs (`id`, `track_id`, `order_index`, `title`, `difficulty` 1–5, `context`, `created_at`)
- `level_files` — immutable read-only source files (`id`, `level_id`, `file_path`, `language`, `code`, `order_index`)
- `expected_bugs` — ground-truth bug spans (`id`, `file_id`, `start_line`, `end_line`, `bug_category`, `explanation`)
- `review_comments` — user comments anchored to a file & line range (`id`, `level_id`, `file_id`, `start_line`, `end_line`, `body`, `created_at`)

### Gaps to Close for Prototype Validation

| Gap                                                              | Why It Matters                                                                                                                         |
| ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Concept `tags`, `level_tags` & `expected_bugs.tag_id`            | Powers general concept grouping, clickable concept articles (`/concepts/[slug]`), and deterministic strength/weakness insights (`F10`) |
| Bug `severity` (and optional alt spans) on `expected_bugs`       | Supports the lightweight rubric from the design discussion (source/sink + root cause + severity)                                       |
| Per-PR curated checklist (`level_checklist_items`) + check state | Gives every PR subtle non-spoiler nudges toward behaviors to focus on                                                                  |
| User-owned checklist (`user_checklist_items`)                    | Lets learners build and track their own review checklist per PR                                                                        |
| Clean-file / false-positive handling                             | Discourages spamming comments on every line (currently `evaluateReview` only scores hits/total bugs)                                   |
| Lightweight user/session identity (`review_sessions` or auth)    | Needed to persist progress, measure voluntary completions, and enforce per-user daily AI limits                                        |
| Submission history table + cached AI feedback                    | Tracks attempts, scores, completion events, and avoids re-billing daily AI quota on reloads                                            |
| Daily AI usage counter                                           | Enforces per-user daily cap on the shared server-side API key                                                                          |
| Seed script (`db/seed.ts`)                                       | Populates Neon from curated level definitions deterministically                                                                        |

---

## 5. Evaluation Contract (Deterministic Rubric)

Current implementation in `lib/domain/evaluator.ts`:

- Normalizes `startLine <= endLine` via `normalizeLineRange`.
- Matches a comment to a bug when `bug.fileId === comment.fileId` and `rangesOverlap(commentRange, bugRange)`.
- Computes `score = totalBugs === 0 ? 100 : Math.round((foundCount / totalBugs) * 100)`.

Prototype target upgrades (kept deterministic and unit-tested):

1. **Precision / spam guard:** Surface false-positive (unmatched) comments and apply a transparent penalty or separate Precision vs. Recall breakdown so commenting everywhere cannot earn a 100% score.
2. **Clean-level support:** Support levels/files with zero bugs (where "No issues found / LGTM" is the correct review).
3. **Structured rubric fields:** Allow matching/displaying `bugCategory` and `severity`, plus multiple acceptable line spans when a bug can be flagged at either source or sink.

---

## 6. AI Usage Policy (Prototype)

AI provides **personalized feedback on the user's submitted review comments** (critiquing reasoning, clarity, and missed nuances against server-side `expectedBugs` context). All key-handling, rate-limiting, caching, and scoring rules are defined in [constraints.md](constraints.md#3-ai--evaluation-constraints); integration details are in [feature-specs.md](feature-specs.md#f5-ai-personalized-feedback-on-user-comments).

---

## 7. Non-Goals (Prototype v0.1)

See [constraints.md](constraints.md#2-prototype-scope).

---

## 8. Validation Success Criteria

The prototype succeeds when we observe real developer behavior without pushing people through it:

- **Primary signal:** Voluntary completion of the mini-course (e.g., completing all levels in a track).
- **Secondary signals (collected cleanly, privacy-light):**
    - Start-to-finish funnel per level (opened -> commented -> submitted -> completed next level)
    - Median attempts and score progression across levels
    - False-positive / comment-spam rate
    - Qualitative feedback from Discord testers on difficulty, UX clarity, and whether they'd use it again
