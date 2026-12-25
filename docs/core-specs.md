# Core specifications for `review-table`

Status: Prototype v0.1 (validation phase). See [constraints.md](constraints.md) for timeline, scope, AI, security, and architecture rules.

---

## 1. Problem statement

In open-source projects, peer review trails code contributions by roughly 1 to 10. Most developers practice writing code instead of reading and reviewing someone else's code, whether written by a human or by AI.

Beginners and intermediate developers avoid reviewing live PRs for four reasons:

1. They fear approving a buggy change or looking uninformed in front of maintainers.
2. Feedback takes days, or never arrives, so they do not know whether an LGTM missed a bug.
3. Understanding a full repository just to review one diff takes hours.
4. A single job or repo exposes them only to the bug types that show up there.

---

## 2. Product vision versus prototype scope

### Long-term vision (post-validation)

An open-source, offline-first code review practice platform covering four gaps in existing tools (DiffDojo, CodeReviewLab, SULULU):

- Community discussions and alternative ways to spot the same bug
- Downloadable core and community problem packs with stable IDs for offline use
- Phone and tablet layouts for practice away from a desk
- Clear topic and bug-pattern categories for deliberate practice
- Optional AI help via a local small model or bring-your-own-key provider grounded in reference solutions, while the deterministic checker remains authoritative

### Prototype v0.1 scope

The prototype tests one question: will developers voluntarily finish a structured set of code review problems?

We ship a responsive web app with a small curated mini-course, topic tags, and clean decoy files. See [constraints.md](constraints.md) for scope limits and deferred items.

---

## 3. Core architecture and principles

### Current codebase stack

- Framework: Next.js `16.5.3` (App Router, `cacheComponents: true`, `partialPrefetching: true`) and React `19.3.1`
- Language: TypeScript `5.9.3` (strict mode with `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, and `verbatimModuleSyntax`)
- UI: Tailwind CSS v4, shadcn (`base-nova` / `@base-ui/react`), Lucide icons, and JetBrains Mono Nerd Font
- Code viewer: `@monaco-editor/react` in read-only mode. `shiki` is listed in `package.json` but not wired into the viewer.
- Database: Neon PostgreSQL and Drizzle ORM (`db/schema.ts`, `db/index.ts`). The schema exists, but `lib/data/review-repository.ts` still reads from `lib/data/mock-data.ts`.
- Tests: Node built-in test runner (`node --test lib/domain/__tests__/domain.test.ts`).

### Layer boundaries

| Layer                        | Directory     | Responsibility                                                                |
| ---------------------------- | ------------- | ----------------------------------------------------------------------------- |
| Routes and Server Components | `app/`        | Routing, data loading, Suspense boundaries, and future API or Server Actions  |
| Feature and shared UI        | `components/` | Presentational components (`levels/`, `review/`, `shared/`, and `ui/`)        |
| React state adapter          | `hooks/`      | Connects pure domain reducers to React (`use-review-workspace.ts`)            |
| Pure domain logic            | `lib/domain/` | Zero React or database imports; testable with `node --test`                   |
| Data access layer            | `lib/data/`   | Repository functions (`review-repository.ts`) that swap mock data for Drizzle |
| Database                     | `db/`         | Drizzle schema and Neon client                                                |
| Types                        | `types/`      | Shared domain, editor, and evaluation contracts                               |

### Architectural principles

See [constraints.md](constraints.md#3-ai-and-evaluation-constraints) and [constraints.md](constraints.md#4-architecture-and-data-constraints) for rules on deterministic scoring, grading without running user code, stable IDs, the pure domain layer, and the read-only viewer.

Every level should give immediate caught and missed results plus explanations right after submission, with zero penalty for wrong guesses during practice.

---

## 4. Data model (current and prototype gaps)

### Already defined in `db/schema.ts`

- `tracks` stores language tracks (`id`, `slug`, `name`, `description`, `created_at`).
- `levels` stores review scenarios (`id`, `track_id`, `order_index`, `title`, `difficulty` 1 to 5, `context`, `created_at`).
- `level_files` stores immutable read-only source files (`id`, `level_id`, `file_path`, `language`, `code`, `order_index`).
- `expected_bugs` stores ground-truth bug spans (`id`, `file_id`, `start_line`, `end_line`, `bug_category`, `explanation`).
- `review_comments` stores user comments anchored to a file and line range (`id`, `level_id`, `file_id`, `start_line`, `end_line`, `body`, `created_at`).

### Gaps to close for prototype validation

| Gap                                                            | Why it matters                                                                                   |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Concept `tags`, `level_tags`, and `expected_bugs.tag_id`       | Supports broad concept grouping, `/concepts/[slug]` articles, and deterministic insights (F10)   |
| Bug `severity` and optional alternate spans on `expected_bugs` | Supports the rubric of source or sink span, root cause, and severity                             |
| Curated checklist (`level_checklist_items`) and check state    | Gives each PR subtle non-spoiler nudges toward behaviors to check                                |
| User checklist (`user_checklist_items`)                        | Lets learners keep their own review checklist per PR                                             |
| Clean-file and false-positive handling                         | Stops learners from commenting on every line to score 100% (`evaluateReview` only counts hits)   |
| Lightweight user or session identity (`review_sessions`)       | Needed to persist progress, count voluntary completions, and enforce per-user daily AI caps      |
| Submission history and cached AI feedback                      | Stores attempts, scores, and completion events, and avoids re-spending daily AI quota on reloads |
| Daily AI usage counter                                         | Enforces the per-user daily cap on the shared server-side API key                                |
| Seed script (`db/seed.ts`)                                     | Populates Neon deterministically from curated level definitions                                  |

---

## 5. Evaluation contract (deterministic rubric)

The current `lib/domain/evaluator.ts`:

- Normalizes `startLine <= endLine` with `normalizeLineRange`.
- Matches a comment to a bug when `bug.fileId === comment.fileId` and `rangesOverlap(commentRange, bugRange)` returns `true`.
- Computes `score = totalBugs === 0 ? 100 : Math.round((foundCount / totalBugs) * 100)`.

Planned prototype upgrades (kept pure and unit-tested):

1. Report unmatched false-positive comments and apply a clear penalty or precision and recall breakdown so commenting everywhere cannot score 100%.
2. Support zero-bug clean levels where approving with no issues is the right answer.
3. Match and show `bugCategory` and `severity`, plus alternate valid line spans when a bug can be flagged at either source or sink.

---

## 6. AI usage policy (prototype)

AI gives personalized feedback on the user's submitted review comments, critiquing reasoning, clarity, and missed nuances against server-side `expectedBugs`. See [constraints.md](constraints.md#3-ai-and-evaluation-constraints) for key-handling, rate-limiting, caching, and scoring rules, and [feature-specs.md](feature-specs.md#f5-ai-personalized-feedback-on-user-comments) for integration details.

---

## 7. Non-goals (prototype v0.1)

See [constraints.md](constraints.md#2-prototype-scope).

---

## 8. Validation success criteria

The prototype succeeds when real developers complete the mini-course voluntarily without prompting.

- Primary signal: full voluntary completion of the mini-course track.
- Secondary signals (collected with minimal personal data):
    - Per-level funnel from opened, to commented, to submitted, to starting the next level
    - Median attempts and score progression across levels
    - False-positive and comment-spam rates
    - Qualitative feedback from Discord testers on difficulty, UX clarity, and repeat interest
