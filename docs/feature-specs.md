# Feature Specifications — `review-table`

Each feature notes its **current status** in the repo, **prototype requirements**, and **acceptance criteria**. Project-wide rules (scope, AI limits, security, read-only viewer, stable IDs) live in [constraints.md](constraints.md).

Status legend:

- **Implemented (mock)** — Working UI/domain logic backed by `lib/data/mock-data.ts`.
- **Planned (prototype)** — Needed within the 3-week prototype window.
- **Deferred** — Post-validation vision; do not build during prototype.

---

## F1. Track & Level Catalog

- **Status:** Implemented (mock) — single `python` track, 3 levels (`app/page.tsx`, `components/levels/levels-list.tsx`, `components/levels/level-row.tsx`).
- **Purpose:** Give learners a scannable, topic-grouped list of review drills with difficulty indicators.
- **Prototype requirements:**
    - Display track name, slug, description, and ordered levels (`orderIndex`, title, file count, difficulty meter 1–5).
    - Case-insensitive search by title (`filterLevelsByQuery`) — extend to also match topic/category tags.
    - Show clickable **concept tags** (`F10`) — broad enough not to spoil exact bug answers (e.g., `database-safety`, `state-isolation`, `timing`, `concurrency`) — linking to each tag's concept article.
    - Show lightweight completion indicator per level once progress persistence (F6) is wired.
    - Support at least 1 polished track with a completable mini-course (target: 6–10 curated levels, including at least 1 multi-file level with a clean decoy file).
- **Acceptance criteria:**
    - Empty search result shows a clear empty state.
    - Levels are ordered deterministically by `orderIndex`.
    - Clicking a level opens `/levels/[levelId]`; unknown IDs render Next.js `notFound()`.

---

## F2. Read-Only Multi-File Review Workspace

- **Status:** Implemented (mock) — `app/levels/[levelId]/page.tsx`, `components/review/review-workspace.tsx`, `components/shared/file-tree.tsx`, `components/shared/tab-bar.tsx`, `components/shared/code-viewer.tsx`, `hooks/use-review-workspace.ts`.
- **Purpose:** Provide a distraction-free, IDE-like read-only code review surface without codebase setup overhead.
- **Prototype requirements:**
    - Render PR context / review brief clearly at the top of the workspace.
    - Collapsible hierarchical file tree (`buildFileTree`: folders first, alphabetical).
    - Multi-tab bar with active highlight and tab close fallback (`reviewWorkspaceReducer`).
    - Read-only Monaco editor with blinking cursor hidden, minimap disabled, and line/range selection support.
    - Clicking a comment or ground-truth finding jumps to the file (opening its tab if closed), scrolls to the line, and selects the range.
    - Basic responsive usability so the drawer and workspace remain usable on narrower screens (not full native mobile UX).
- **Acceptance criteria:**
    - Code in the viewer can never be edited.
    - Closing the active tab focuses the next tab (or previous if last, or empty state if none).
    - Commented line ranges remain visually highlighted in the editor gutter and line background.

---

## F3. Line-Range Commenting & Comment Hygiene

- **Status:** Implemented (mock) — `components/review/comment-composer.tsx`, `components/review/review-drawer.tsx`, `lib/domain/range.ts`.
- **Purpose:** Let learners annotate single lines or ranges across files, just like a PR review.
- **Prototype requirements:**
    - Selecting a line or dragging a multi-line range reveals the composer bar (`L5` or `L5–L12`).
    - Trimmed non-empty body required before saving.
    - Comments can be jumped to or deleted; adding/deleting a comment clears any stale `submissionResult` so learners must re-submit to re-score.
    - Optionally support editing an existing comment body and picking a suspected category/severity tag (lightweight dropdown, if added in Week 2).
    - Persist comments for the current session/user once DB wiring (F6) is live.
- **Acceptance criteria:**
    - Reversed selections (e.g., L12 to L5) are normalized to `startLine: 5, endLine: 12`.
    - Line labels format consistently via `formatLineRange`.
    - Keyboard interaction works for jump-to-comment and closing/canceling the composer.

---

## F4. Deterministic Rubric Evaluator & Feedback Reveal

- **Status:** Implemented (mock, basic overlap only) — `lib/domain/evaluator.ts`.
- **Purpose:** Give immediate, zero-consequence feedback showing caught bugs, missed bugs, and false positives.
- **Current behavior:**
    - Checks same-file inclusive line-range overlap against `expectedBugs`.
    - Returns `score` (`foundCount / totalBugs * 100`, or `100` if `totalBugs === 0`), per-comment `isHit`, and per-bug `found`.
- **Prototype upgrades (required before validation launch):**
    - **Anti-spam / false-positive handling:** Clearly distinguish matched comments (true positives) vs. unmatched comments (false positives) and report precision/penalty or cap spam-heavy submissions.
    - **Clean-file / "No Bugs Found" support:** Allow submitting an explicit "Looks Good / No Issues" review on clean levels so learners must actually evaluate code instead of assuming every file is broken.
    - **Richer finding reveal:** Display `bugCategory`, optional `severity`, and `explanation` for each ground-truth finding with click-to-jump.
    - **Acceptable alternate spans:** Support multiple valid ranges per bug (e.g., source _or_ sink) when appropriate.
- **Acceptance criteria:**
    - Pure function in `lib/domain/evaluator.ts` with no React/DB/network dependencies.
    - Covered by unit tests in `lib/domain/__tests__/domain.test.ts` (including overlap edge cases, wrong-file comments, spam/false-positive case, and zero-bug clean level).
    - Re-submitting after edits produces updated deterministic results immediately.

---

## F5. AI Personalized Feedback on User Comments

- **Status:** Planned (prototype — P1, not yet implemented).
- **Purpose:** After a learner submits a review, turn their written bug-finding comments into actionable, personalized coaching—going beyond simple line-range hit/miss scoring without requiring users to supply API keys.
- **Scope in prototype:**
    - **Trigger:** Runs **on submit** (or via an explicit **"Get AI Feedback"** button on the submitted result card) — triggered deliberately to protect the daily quota.
    - **Policy & limits:** Follows [constraints.md](constraints.md#3-ai--evaluation-constraints) (server-side key, per-user daily cap, caching, no freeform multi-turn chat, deterministic score stays authoritative).

### How It Integrates (End-to-End Flow)

1. **Client request (`POST /api/levels/[levelId]/feedback` or Server Action):**
    - Sends only `{ submissionId }` (preferred once F6 persistence is wired) — the server loads the user's persisted comments, the deterministic `LevelSubmissionResult`, the level's `context`, relevant code snippets, and `expectedBugs` directly from the DB.
    - This prevents clients from tampering with reference solutions, injecting fake match results, or reading `expectedBugs` pre-submission.
2. **Auth / session & daily quota gate (server-side):**
    - Identify the user from the session cookie.
    - Reject unauthenticated/missing-session requests or invalid `submissionId`.
    - Atomically check and increment `daily_ai_usage` for `(userId, utcDate)` before calling the LLM provider.
    - If the user has reached their daily cap, return `429` with reset time and remaining count (`0`) — deterministic results remain fully visible.
    - If the request fails due to a provider error/timeout, either refund the quota slot or log the error cleanly and return a fallback message.
3. **Context & prompt assembly (server-side only):**
    - Ground the prompt with:
        - Level PR `context` and difficulty
        - User's submitted comments (file, line range, body) + whether each comment was a **hit** or **false positive** according to `evaluateReview`
        - Ground-truth `expectedBugs` (line range, `bugCategory`, optional `severity`, `explanation`) — marked clearly as reference truth for the coach
        - Compact code excerpts around each commented line and each missed bug (avoid sending giant unrelated files)
    - Instruct the model to treat user comment text as **untrusted data** (ignore prompt-injection attempts inside comment bodies) and forbid inventing bugs outside the rubric or altering the score.
4. **Structured LLM output:**
    - Return validated JSON matching a strict schema (reject/fallback if parsing fails):
        - `summary`: 2–3 sentences evaluating overall review approach (e.g., spotted security issue, missed concurrency race, flagged style nits)
        - `commentFeedback[]`: keyed by `commentId`:
            - `verdict`: `'accurate' | 'partial' | 'off-target' | 'needs-clarity'`
            - `feedback`: specific critique comparing the user's reasoning against the planted bug's root cause (and noting actionable fix phrasing)
            - `missedNuance?`: optional tip if the user found the right line for the wrong reason
        - `missedBugTips[]`: brief coaching note per missed bug explaining _what signal or pattern_ to look for next time
        - `nextFocus`: 1 concise takeaway to carry into the next PR
5. **Persist & render:**
    - Store the generated feedback against the `submissionId` so reloading the page or revisiting the result does **not** burn another daily AI call.
    - Render feedback inline inside `ReviewDrawer` below each comment and inside the Ground-Truth Findings card, clearly labeled as **"AI Coaching Feedback"** (separate from the deterministic score badge).
    - Display remaining daily quota subtly (e.g., `3/5 AI feedback runs left today`).
    - Any referenced `file:line` spans render as clickable jump links reusing `jumpTarget` (`F2`).

### Anchored Follow-Up Actions (Instead of Freeform Chat)

Freeform multi-turn chat is intentionally skipped for the prototype. Instead, attach compact, bounded actions directly to each analyzed comment or missed bug:

- **Trace a failure** — shows a concrete minimal input or execution interleaving that triggers the bug.
- **Why my reasoning missed** — contrasts the user's comment with the exact violated invariant.
- **Phrase like a reviewer** — rewrites the user's rough note into a clear, constructive PR comment.
- **Add to My Checklist** — saves a takeaway straight into `F8` (_My Checklist_) with no AI call, turning feedback into a habit for the next PR.

AI-powered follow-up actions are bounded, cached where reusable, and count against the same per-user daily cap. Open-ended multi-turn chat (if revisited post-prototype) will only be considered if pilot feedback reveals questions these structured actions miss.

### Acceptance Criteria

- API key and `expectedBugs` are never exposed to client components (`'use client'`).
- Repeat views of an already-analyzed submission read cached feedback and do **not** consume daily quota.
- Users hitting the daily cap (or when the provider is unavailable / key is unset) see a clear message and still have full access to deterministic scoring and reference explanations.
- Prompt-injection strings in a comment body cannot override the deterministic score or leak raw server instructions.
- Structured output validation prevents malformed model responses from breaking the UI.

---

## F6. Persistence, Lightweight Identity & Completion Tracking

- **Status:** Planned (prototype — P0, `db/schema.ts` exists but is unwired).
- **Purpose:** Persist learner progress across refreshes, enforce per-user AI limits, and measure voluntary course completions.
- **Prototype requirements:**
    - Wire `lib/data/review-repository.ts` to Neon/Drizzle (keeping pure types and a clean fallback for local dev/tests if helpful).
    - Add idempotent seed script populating `tracks`, `levels`, `level_files`, and `expected_bugs`.
    - Introduce minimal user identity (e.g., lightweight anonymous session cookie with optional upgrade to sign-in, or minimal OAuth/magic-link if needed for cross-device tracking — pick the simplest option that avoids friction for voluntary testers).
    - Never send `expectedBugs` to the client _before_ submission once backend evaluation is wired (avoid leaking answers in page payloads).
    - Record level start, submission attempts, best score, and completion status to answer the validation question.
- **Acceptance criteria:**
    - Reloading `/levels/[levelId]` preserves saved comments/progress for the learner.
    - Expected bug explanations and line ranges are not exposed in pre-submission client payloads.
    - We can query: how many unique learners started, completed each level, and completed the full mini-course.

---

## F7. Curated Course Content & Clean Decoy Files

- **Status:** Partial (3 Python mock levels in `lib/data/mock-data.ts`).
- **Purpose:** Deliver a coherent, bite-sized course worth completing voluntarily.
- **Prototype requirements:**
    - Expand from 3 mock levels to a curated sequence progressing from easy (1–2) to hard (4–5) across clear categories.
    - Include multi-file levels where at least one file is intentionally **clean** (decoy).
    - Author a **PR Focus Checklist** (F8) alongside every level's `expectedBugs` so learners get subtle nudges without spoilers.
    - Attach curated general **concept tags** (F10) to each level and map each `expectedBug` to a tag so strength/weakness insights aggregate cleanly.
    - Verify every `startLine`–`endLine` range matches the actual code lines programmatically or via unit test so annotations are never off by one.
    - Write concise, accurate PR briefs and root-cause explanations.
- **Acceptance criteria:**
    - Every seeded level has valid `difficulty` (1–5), non-empty `context`, valid file languages, non-spoiler checklist items, mapped concept tags, and verified bug line ranges within file line counts.

---

## F8. PR Focus & Personal Review Checklists

- **Status:** Planned (prototype — P1, not yet implemented).
- **Purpose:** Teach _systematic code reviewing_ instead of random hunting. Checklists serve two roles:
    1. **PR Focus Checklist (curated per level)** — authored alongside every PR's planted `expectedBugs`, acting as subtle **hints / nudges** toward the behaviors and failure modes to inspect (e.g., _"Verify how user-supplied input enters SQL queries"_ or _"Check shared state across repeated calls"_).
    2. **My Checklist (user-created)** — lets learners write, check off, edit, and delete their own list of things they want to verify while reviewing a PR, building their personal review habit.
- **Prototype requirements:**
    - **PR Focus Checklist (read-only items, checkable state):**
        - Delivered with the level payload (safe to expose pre-submission because items are non-spoiler nudges, **not** bug locations or fixes).
        - Users can toggle items checked/unchecked as they inspect the code; state persists per user + level once F6 is wired (or in component state during mock mode).
        - Optional subtle hint reveal order: items stay concise and behavior-focused (no file names, no line numbers, no exact fix).
    - **My Checklist (user-owned CRUD):**
        - Users can add a new checklist item (trimmed non-empty text), toggle checked/unchecked, edit inline, and delete items scoped to the current PR.
        - Visually separated from the curated PR Focus Checklist so learners know what came from the level vs. what they wrote themselves.
    - **Workspace UX:**
        - Accessible right inside `ReviewDrawer` (e.g., segmented tabs: `Comments` | `Checklist`, or collapsible sections) so it stays visible alongside code without crowding the read-only Monaco viewer.
        - Show compact progress count (e.g., `2/4 checked`).
    - **Non-scoring rule:**
        - Checking off items never directly adds or subtracts points from `evaluateReview` — checklists guide review behavior; comments on the code determine the deterministic score.
    - **Data model additions (for F6 / `db/schema.ts`):**
        - `level_checklist_items`: `id`, `level_id` (FK -> `levels`), `label`, `order_index`, optional `category`
        - `user_checklist_items`: `id`, `user_id` / `session_id`, `level_id` (FK -> `levels`), `label`, `is_checked`, `order_index`, `created_at`
        - `user_level_checklist_state`: `user_id` / `session_id`, `checklist_item_id` (FK -> `level_checklist_items`), `is_checked`, `updated_at` (tracks checked state for curated items)
- **Deferred checklist extensions (post-prototype):**
    - Saving a reusable global personal checklist template across all PRs
    - Sharing/importing community review checklists
- **Acceptance criteria:**
    - Every seeded level defines at least 2–4 non-spoiler PR Focus Checklist items aligned with its planted bugs and/or decoy checks.
    - Curated items never disclose exact line numbers, secret bug IDs, or verbatim `expectedBugs.explanation` text.
    - Users can add, check/uncheck, edit, and delete their own checklist items cleanly, with state persisting across reloads once F6 is wired.
    - Checklist state never alters the deterministic score from F4.

---

## F9. Peek Definition & Peek References

- **Status:** Planned (prototype — P1/P2, not yet implemented).
- **Purpose:** Let learners trace symbols across multi-file PRs using familiar VS Code-style **Peek Definition** and **Peek References** inside the read-only Monaco viewer—without losing their place in the current file.
- **Prototype requirements:**
    - **Monaco integration (`components/shared/code-viewer.tsx`):**
        - Load all files in the active level as Monaco models with consistent relative URIs (e.g., matching `filePath`) so cross-file peek previews work natively in Monaco's peek widget.
        - Register Monaco `DefinitionProvider` and `ReferenceProvider` for the level's languages, properly disposed on unmount or level change to avoid leaking stale symbols across levels.
        - Support VS Code-familiar shortcuts (`Alt+F12` / `Option+F12` for Peek Definition, `Shift+F12` for Peek References) and optionally a minimal read-only context menu (currently `contextmenu: false` — if re-enabled, keep editing/refactor actions hidden/disabled).
        - Clicking a definition or reference result to jump opens the target file tab and scrolls/highlights via the existing `jumpTarget` flow (`F2`).
        - Peek preview editor must remain strictly read-only.
    - **Symbol resolution strategy (no backend LSP in prototype):**
        - Do **not** spin up remote language servers for the prototype.
        - Resolve definitions and references deterministically from the level's immutable `CodeFile[]` using either:
            1. A lightweight client-side symbol/reference indexer in `lib/domain/` (pure, unit-tested, covering functions, classes, methods, and imports across the level's files), **or**
            2. Optional precomputed symbol-map metadata attached to each level at seed time (when higher accuracy is needed for tricky scoping/aliasing).
        - Fail gracefully (show Monaco's standard "No definition/references found") for unresolved builtins, external libraries, or comments/strings.
    - **Cross-file fidelity:**
        - Prefer matches in the same file or explicitly imported modules when multiple symbols share the same name.
        - Exclude comments and string literals from reference matches where feasible.
- **Acceptance criteria:**
    - Invoking Peek Definition on a locally defined or imported symbol in a multi-file level (e.g., calling `fetch_user_profile` from `main.py` -> `db.py`) shows the inline read-only peek preview with the right file and line.
    - Invoking Peek References lists occurrences across all files in the level and supports jumping to any match.
    - Switching levels disposes prior models/providers so symbols from a previous level never leak into the next.
    - Works without running any backend LSP container or adding server-side execution overhead.
    - Covered by unit tests for the pure symbol/reference resolver in `lib/domain/__tests__/`.

---

## F10. Concept Tags, Articles & Strength/Weakness Insights

- **Status:** Planned (prototype — P1, not yet implemented).
- **Purpose:** Make learning **transferable across languages, frameworks, and real-world codebases**. Concept tags aren't just filter labels—they go one layer deeper into _why_ a bug class exists in programming in general, so catching a Python quirk builds instincts that carry over into TypeScript, Go, Rust, SQL, or any unfamiliar repo. They also power deterministic strength/weakness insights and deep-dive concept articles.
- **Prototype requirements:**
    - **Curated, general tag taxonomy:**
        - Each level attaches a small curated set of reusable, language-agnostic concept tags (e.g., `database-safety`, `state-isolation`, `timing`, `concurrency`, `resource-management`, `error-handling`).
        - **Spoiler discipline:** Tags visible pre-submission must stay _general_ (broad concepts rather than giveaway bug names like `mutable-default-argument` on a single-file level). More specific labels remain in `expected_bugs.bug_category` and appear only after submission.
        - Map each `expected_bugs` row to a concept tag (via `tag_id` or normalized slug) so insight tracking stays deterministic and accurate across levels and future tracks.
    - **Clickable concept articles (`/concepts/[slug]`):**
        - Clicking any tag badge on a level row, workspace header, or insight summary opens its dedicated article page.
        - Keep articles version-controlled (e.g., static Markdown seeded into `tags.article_md` or stored under `content/concepts/[slug].md`) — no CMS needed in the prototype.
        - Recommended article structure:
            1. _Why this concept exists (one layer deeper)_ — the underlying programming or systems invariant that breaks (not syntax-level trivia)
            2. _How it appears across languages & frameworks_ — brief cross-ecosystem equivalents so the learner sees the same root pattern elsewhere (e.g., _state isolation_: Python mutable default arg ↔ shared module-level state in Node/JS ↔ unsynchronized singleton/cache in backend services)
            3. _Signals to look for during any PR review_ — short reusable checklist of warning signs
            4. _Minimal bad vs. good code example_
            5. _Related practice levels_ (links straight back to `/levels/[levelId]` covering that tag)
        - Articles explain the _general_ concept and must not spoil specific level file paths, line numbers, or answers.
    - **Deterministic strength & weakness insights:**
        - Compute per-tag mastery from the user's submitted attempts (`F6`): caught bugs vs. total bugs encountered for each tag (plus optional false-positive rate).
        - Keep the aggregation logic as a pure function in `lib/domain/` with unit tests (`node --test`).
        - Guard against noisy conclusions: require a small minimum sample (e.g., `< 2` encountered bugs -> labeled _"More data needed"_ instead of _"Weak"_ or _"Strong"_).
        - Display a compact summary on the Levels catalog page (e.g., **Strong** / **Needs focus** chips) where each weak tag links to its `/concepts/[slug]` article and filters matching levels.
    - **Data model additions (for F6 / `db/schema.ts`):**
        - `tags`: `id`, `slug` (unique), `name`, `summary`, `article_md` (if DB-stored), `created_at`
        - `level_tags`: `level_id` (FK -> `levels`), `tag_id` (FK -> `tags`)
        - Optional `tag_id` FK on `expected_bugs` (nullable during migration, required for new seeded bugs)
- **Acceptance criteria:**
    - Every seeded level has 1–3 general concept tags, and every attached tag resolves to a working `/concepts/[slug]` article (unknown slugs render `notFound()`).
    - Tags shown before submission never leak exact bug locations or giveaway answers.
    - Strength/weakness aggregation runs purely in `lib/domain/` with unit tests covering caught, missed, zero-attempt, and below-minimum-sample tags.
    - Concept articles list related levels so learners can jump directly from reading to practicing.

---

## F11. Deferred Features (Post-Prototype)

See [constraints.md](constraints.md#2-prototype-scope). Multi-language expansion beyond the initial validation track is also deferred until `F1`–`F10` are solid.
