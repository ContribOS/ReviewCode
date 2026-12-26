# Feature specifications for `review-table`

Each section lists the current status, prototype requirements, and acceptance criteria. Project-wide rules (scope, AI limits, security, read-only viewer, and stable IDs) live in [constraints.md](constraints.md).

Status meanings:

- Implemented (mock): UI and domain logic work against `lib/data/mock-data.ts`.
- Planned (prototype): targeted for the 3-week prototype window.
- Deferred: post-validation; do not build during the prototype.

---

## F1. Track and level catalog

Status: implemented (mock). Single `python` track with 3 levels in `app/page.tsx`, `components/levels/levels-list.tsx`, and `components/levels/level-row.tsx`.

Purpose: give learners a scannable list of review drills with difficulty indicators.

Prototype requirements:

- Show track name, slug, description, and ordered levels (`orderIndex`, title, file count, and difficulty meter from 1 to 5).
- Search by title case-insensitively with `filterLevelsByQuery`, and extend search to match topic and category tags.
- Show clickable concept tags (F10) broad enough not to spoil bug answers (such as `database-safety`, `state-isolation`, `timing`, and `concurrency`). Each tag links to its concept article.
- Show a completion indicator on each level after F6 progress persistence is wired.
- Ship at least one polished track with 6 to 10 curated levels, including at least one multi-file level with a clean decoy file.

Acceptance criteria:

- Empty search results render an empty state.
- Levels appear in `orderIndex` order.
- Clicking a level opens `/levels/[levelId]`. Unknown IDs render Next.js `notFound()`.

---

## F2. Read-only multi-file review workspace

Status: implemented (mock) in `app/levels/[levelId]/page.tsx`, `components/review/review-workspace.tsx`, `components/shared/file-tree.tsx`, `components/shared/tab-bar.tsx`, `components/shared/code-viewer.tsx`, and `hooks/use-review-workspace.ts`.

Purpose: provide an IDE-style read-only code review editor without repository setup.

Prototype requirements:

- Show the PR context and review brief at the top of the workspace.
- Render a collapsible file tree built with `buildFileTree` (folders first, alphabetical).
- Render a multi-tab bar with an active tab style and tab-close fallback through `reviewWorkspaceReducer`.
- Configure Monaco as read-only with the blinking cursor hidden, minimap disabled, and line or range selection enabled.
- Clicking a comment or ground-truth finding opens the file tab if closed, scrolls to the line, and selects the range.
- Keep the workspace and drawer usable on narrower laptop and tablet screens without building a native mobile UI.

Acceptance criteria:

- Learners cannot edit code in the viewer.
- Closing the active tab focuses the next tab, the previous tab if it was the last, or an empty state if none remain.
- Commented line ranges stay highlighted in the gutter and line background.

---

## F3. Line-range commenting and comment hygiene

Status: implemented (mock) in `components/review/comment-composer.tsx`, `components/review/review-drawer.tsx`, and `lib/domain/range.ts`.

Purpose: let learners comment on single lines or ranges across files, similar to a pull request review.

Prototype requirements:

- Selecting a line or dragging a multi-line range opens the composer bar (`L5` or `L5-L12`).
- Require a trimmed non-empty body before saving.
- Let learners jump to or delete comments. Adding or deleting a comment clears any stale `submissionResult` so learners must re-submit to re-score.
- Optionally support editing an existing comment body and choosing a suspected category or severity from a dropdown if added in Week 2.
- Persist comments for the current session or user once F6 is wired.

Acceptance criteria:

- Reversed selections (such as line 12 to line 5) normalize to `startLine: 5, endLine: 12`.
- Line labels format consistently through `formatLineRange`.
- Keyboard users can jump to comments and cancel or close the composer.

---

## F4. Deterministic rubric evaluator and feedback reveal

Status: implemented (mock, overlap only) in `lib/domain/evaluator.ts`.

Purpose: return immediate caught bugs, missed bugs, and false positives after submission.

Current behavior:

- Checks inclusive line-range overlap inside the same file against `expectedBugs`.
- Returns `score` (`foundCount / totalBugs * 100`, or `100` when `totalBugs === 0`), per-comment `isHit`, and per-bug `found`.

Required prototype upgrades before launch:

- Distinguish matched comments (true positives) from unmatched comments (false positives), and report precision or apply a penalty so commenting everywhere cannot score 100%.
- Let learners submit an explicit "Looks Good / No Issues" review on clean levels so they cannot assume every file has a bug.
- Show `bugCategory`, optional `severity`, and `explanation` for each ground-truth finding with click-to-jump.
- Support multiple acceptable line spans per bug (such as source or sink).

Acceptance criteria:

- `lib/domain/evaluator.ts` stays pure with no React, database, or network imports.
- Unit tests in `lib/domain/__tests__/domain.test.ts` cover overlap edge cases, wrong-file comments, false positives and spam, and zero-bug clean levels.
- Re-submitting after edits produces updated results immediately.

---

## F5. AI personalized feedback on user comments

Status: planned (prototype P1, not implemented).

Purpose: critique the reasoning in each submitted comment without asking users for their own API key.

Trigger AI feedback on submit or through an explicit "Get AI Feedback" button on the result card to protect the daily quota. Follow all key, rate-limit, caching, and scoring rules in [constraints.md](constraints.md#3-ai-and-evaluation-constraints).

### End-to-end flow

1. Client request (`POST /api/levels/[levelId]/feedback` or Server Action). Send only `{ submissionId }` once F6 is wired. The server loads the persisted comments, deterministic `LevelSubmissionResult`, level `context`, relevant code snippets, and `expectedBugs` from the database. Clients cannot tamper with reference solutions, forge matches, or read `expectedBugs` before submission.
2. Auth, session, and daily quota gate on the server. Read the user from the session cookie and reject missing sessions or invalid `submissionId` values. Atomically check and increment `daily_ai_usage` for `(userId, utcDate)` before calling the provider. If the user hits the daily cap, return `429` with the reset time and `remaining: 0` while leaving deterministic results visible. If the provider fails or times out, refund the quota slot or log the error and return a fallback message.
3. Server-side prompt assembly. Include the level PR `context` and difficulty, the submitted comments (file, line range, body, and hit or false-positive status from `evaluateReview`), the reference `expectedBugs` (line range, `bugCategory`, optional `severity`, and `explanation`), and short code excerpts around each commented line and missed bug. Instruct the model to treat user comments as untrusted data, ignore prompt-injection attempts inside comment text, invent no bugs outside the rubric, and never alter the score.
4. Structured LLM output. Validate returned JSON against a strict schema and fall back if parsing fails:
    - `summary`: 2 to 3 sentences reviewing overall approach (for example, caught a security bug, missed a concurrency race, or focused on style nits)
    - `commentFeedback[]`, keyed by `commentId`:
        - `verdict`: `'accurate' | 'partial' | 'off-target' | 'needs-clarity'`
        - `feedback`: critique comparing the user's reasoning with the planted bug's root cause and suggesting clearer wording
        - `missedNuance?`: optional note when the user flagged the right line for the wrong reason
    - `missedBugTips[]`: brief note per missed bug naming the pattern or signal to look for next time
    - `nextFocus`: one takeaway for the next PR
5. Persist and render. Store generated feedback under `submissionId` so reloading does not spend more daily quota. Render it inside `ReviewDrawer` under each comment and inside the ground-truth findings card, labeled "AI Coaching Feedback" and separated from the deterministic score badge. Show remaining quota (for example, `3/5 AI feedback runs left today`). Render referenced `file:line` spans as jump links using `jumpTarget` (F2).

### Anchored follow-up actions instead of freeform chat

Skip freeform multi-turn chat in the prototype. Attach bounded actions to each analyzed comment or missed bug:

- Trace a failure: show a minimal input or interleaving that triggers the bug.
- Why my reasoning missed: contrast the user's comment with the violated invariant.
- Phrase like a reviewer: rewrite the user's note as a constructive PR comment.
- Add to My Checklist: save a takeaway to F8 (My Checklist) with no AI call.

AI-powered follow-up actions are bounded, cached where reusable, and count against the same per-user daily cap. Revisit multi-turn chat after the prototype only if pilot feedback shows questions these actions fail to answer.

### Acceptance criteria

- Never expose the API key or `expectedBugs` to `'use client'` components.
- Repeat views of an analyzed submission read cached feedback and consume zero daily quota.
- Users who hit the daily cap, or hit a provider outage or unset key, see a clear message and keep full access to deterministic scores and reference explanations.
- Prompt-injection text in a comment body cannot override the deterministic score or leak server instructions.
- Schema validation rejects malformed model responses before they break the UI.

---

## F6. Persistence, lightweight identity, and completion tracking

Status: planned (prototype P0). `db/schema.ts` exists but is not wired.

Purpose: persist learner progress across reloads, enforce per-user AI limits, and measure voluntary course completions.

Prototype requirements:

- Wire `lib/data/review-repository.ts` to Neon and Drizzle while keeping pure types and an optional local mock fallback for development or tests.
- Add an idempotent seed script populating `tracks`, `levels`, `level_files`, and `expected_bugs`.
- Add minimal user identity (such as an anonymous session cookie with an optional future upgrade to sign-in, or minimal OAuth or magic-link login if cross-device tracking is needed) to keep friction low for testers.
- Never send `expectedBugs` to the client before submission once server-side evaluation is live.
- Record level start, submission attempts, best score, and completion status.

Acceptance criteria:

- Reloading `/levels/[levelId]` preserves saved comments and progress.
- Pre-submission client payloads omit expected bug line ranges and explanations.
- We can query how many unique learners started, finished each level, and finished the entire mini-course.

---

## F7. Curated course content and clean decoy files

Status: partial (3 Python mock levels in `lib/data/mock-data.ts`).

Purpose: provide a short, coherent course that learners want to finish voluntarily.

Prototype requirements:

- Expand from 3 mock levels to 6 to 10 ordered levels progressing from difficulty 1 to 2 up to 4 to 5.
- Include multi-file levels where at least one file is clean (a decoy).
- Author a PR focus checklist (F8) with each level's `expectedBugs` to nudge learners without spoilers.
- Attach broad concept tags (F10) to each level and map each `expectedBug` to a tag so insight aggregation works.
- Verify every `startLine` and `endLine` range against actual file lines through a script or unit test to prevent off-by-one bugs.
- Write concise PR briefs and accurate root-cause explanations.

Acceptance criteria:

- Every seeded level has valid `difficulty` (1 to 5), non-empty `context`, valid file languages, non-spoiler checklist items, mapped concept tags, and bug ranges within file line counts.

---

## F8. PR focus and personal review checklists

Status: planned (prototype P1, not implemented).

Purpose: encourage systematic code reviewing with two checklists:

1. PR Focus Checklist (curated per level): authored alongside `expectedBugs` as non-spoiler nudges toward behaviors to check (for example, "Verify how user-supplied input enters SQL queries" or "Check shared state across repeated calls").
2. My Checklist (user-created): lets learners add, check off, edit, and delete their own verification items for a PR.

Prototype requirements:

- PR Focus Checklist (read-only labels, checkable state). Send items with the level payload because they contain no file names, line numbers, or fixes. Let users toggle items checked or unchecked, persisted per user and level once F6 is wired (or in component state in mock mode). Keep items behavior-focused.
- My Checklist (user-owned CRUD). Let users add trimmed non-empty items, toggle checked state, edit inline, and delete items scoped to the current PR. Visually separate user items from curated items.
- Workspace UX. Place checklists inside `ReviewDrawer` (for example, `Comments` and `Checklist` tabs or collapsible sections) so they stay visible beside the Monaco editor without shrinking it. Show a compact count such as `2/4 checked`.
- Non-scoring rule. Checked items never change the score from `evaluateReview`; only comments on code determine the deterministic score.
- Data model additions for F6 and `db/schema.ts`:
    - `level_checklist_items`: `id`, `level_id` (FK to `levels`), `label`, `order_index`, optional `category`
    - `user_checklist_items`: `id`, `user_id` or `session_id`, `level_id` (FK to `levels`), `label`, `is_checked`, `order_index`, `created_at`
    - `user_level_checklist_state`: `user_id` or `session_id`, `checklist_item_id` (FK to `level_checklist_items`), `is_checked`, `updated_at`

Deferred extensions (post-prototype):

- Global personal checklist templates reused across all PRs
- Sharing or importing community checklists

Acceptance criteria:

- Every seeded level has 2 to 4 non-spoiler PR Focus Checklist items tied to its planted bugs or decoy checks.
- Curated items never reveal line numbers, secret bug IDs, or `expectedBugs.explanation` text.
- Learners can add, check, edit, and delete their own checklist items, persisted across reloads once F6 is wired.
- Checklist state never alters the deterministic score from F4.

---

## F9. Peek definition and peek references

Status: planned (prototype P1 or P2, not implemented).

Purpose: let learners trace symbols across multi-file PRs inside the read-only Monaco editor with VS Code-style Peek Definition and Peek References.

Prototype requirements:

- Monaco integration (`components/shared/code-viewer.tsx`). Load all files in the active level as Monaco models with relative URIs matching `filePath` so cross-file previews work in Monaco's peek widget. Register `DefinitionProvider` and `ReferenceProvider` for the level's languages and dispose them on unmount or level switch to stop symbols from leaking between levels. Support `Alt+F12` (or `Option+F12`) for Peek Definition and `Shift+F12` for Peek References. If you re-enable the context menu (currently `contextmenu: false`), keep edit and refactor actions hidden or disabled. Jumping to a definition or reference opens the target file tab and scrolls through `jumpTarget` (F2). Keep the peek preview read-only.
- Symbol resolution without a backend LSP. Do not run remote language servers in the prototype. Resolve definitions and references deterministically from `CodeFile[]` using either a pure client-side symbol and reference indexer in `lib/domain/` (covering functions, classes, methods, and imports across the level's files) or optional precomputed symbol-map metadata stored at seed time for tricky scoping or aliasing. Show Monaco's default "No definition/references found" message for unresolved builtins, external libraries, comments, or strings.
- Cross-file accuracy. Prefer matches in the same file or explicitly imported modules when multiple symbols share a name. Exclude comments and string literals where feasible.

Acceptance criteria:

- Peek Definition on a locally defined or imported symbol in a multi-file level (for example, calling `fetch_user_profile` from `main.py` to `db.py`) opens the inline read-only preview at the right file and line.
- Peek References lists occurrences across all level files and jumps to any match.
- Switching levels disposes old models and providers so symbols from the previous level do not leak.
- No backend LSP container or server-side code execution runs.
- Pure symbol and reference resolver logic has unit tests in `lib/domain/__tests__/`.

---

## F10. Concept tags, articles, and strength and weakness insights

Status: planned (prototype P1, not implemented).

Purpose: connect each bug class to the underlying programming invariant so lessons transfer across languages and codebases. Tags link to general concept articles and power deterministic strength and weakness insights.

Prototype requirements:

- Curated general tag taxonomy. Attach 1 to 3 reusable, language-agnostic tags per level (such as `database-safety`, `state-isolation`, `timing`, `concurrency`, `resource-management`, and `error-handling`). Keep pre-submission tags broad enough not to spoil exact bugs (do not show `mutable-default-argument` on a single-file level before submit). Keep specific labels in `expected_bugs.bug_category` and reveal them after submission. Map each `expected_bugs` row to a tag via `tag_id` or normalized slug so insight aggregation stays accurate across tracks.
- Clickable concept articles (`/concepts/[slug]`). Clicking any tag badge on a level row, workspace header, or insight summary opens its article page. Keep articles version-controlled as static Markdown (seeded into `tags.article_md` or stored under `content/concepts/[slug].md`) without a CMS. Structure each article with:
    1. The underlying programming or systems invariant that breaks
    2. Equivalent patterns across languages and frameworks (for example, state isolation shows up as a mutable default argument in Python, shared module state in Node.js, or an unsynchronized singleton cache in backend services)
    3. Warning signs to check during any PR review
    4. Minimal bad and good code examples
    5. Links to related `/levels/[levelId]` practice levels
       Articles explain the general concept without spoiling specific level file paths, line numbers, or answers.
- Deterministic strength and weakness insights. Compute per-tag mastery from submitted attempts (F6): caught bugs versus total bugs encountered per tag, plus optional false-positive rate. Keep aggregation pure in `lib/domain/` with `node --test` unit tests. Require a minimum sample size (for example, fewer than 2 encountered bugs shows "More data needed" instead of "Weak" or "Strong"). Display a summary on the levels catalog page with "Strong" and "Needs focus" chips where weak tags link to `/concepts/[slug]` and filter matching levels.
- Data model additions for F6 and `db/schema.ts`:
    - `tags`: `id`, `slug` (unique), `name`, `summary`, `article_md` (if stored in DB), `created_at`
    - `level_tags`: `level_id` (FK to `levels`), `tag_id` (FK to `tags`)
    - Optional `tag_id` FK on `expected_bugs` (nullable during migration, required for new seeded bugs)

Acceptance criteria:

- Every seeded level has 1 to 3 general concept tags, and each tag resolves to a working `/concepts/[slug]` article. Unknown slugs render `notFound()`.
- Pre-submission tags never reveal exact bug locations or giveaway answers.
- Strength and weakness aggregation lives in `lib/domain/` with unit tests covering caught, missed, zero-attempt, and below-minimum-sample tags.
- Concept articles link back to related practice levels.

---

## F11. AI-assisted code understanding (non-review)

Status: proposed post-meeting (prototype P1 or P2, not implemented).

Purpose: reduce codebase orientation overhead before reviewing a PR by helping learners understand structure, intent, and execution flow without performing the code review for them. Follow all rules in [constraints.md](constraints.md#3-ai-and-evaluation-constraints).

### Why strict separation matters

Even without passing `expectedBugs`, a capable LLM reading buggy code can accidentally leak the issue while "explaining" it (for example, remarking that an f-string builds SQL or warning about a mutable default). That undermines the core practice loop.

### Prototype approaches (ordered by safety)

1. **Preferred default: pre-generated, human-reviewed walkthroughs.** Draft a concise module map, data/execution flow, and symbol-intent notes at authoring time (with AI if helpful), verify that the text contains zero review spoilers, and store it with the level. Runtime cost, leak risk, and quota usage are all zero.
2. **Optional on-demand mode (only if needed beyond pre-generated notes):**
    - Expose only bounded actions (no freeform chat):
        - **Module map**: summarize each file's role and how files connect.
        - **Execution flow**: trace entry point to calls to side effects for the current file or selected function.
        - **Intent summary**: describe what a selected block or symbol is trying to do, strictly in neutral terms.
    - Never pass `expectedBugs`, `bugCategory`, or explanations into the prompt.
    - System prompt must explicitly forbid review commentary: no bugs, vulnerabilities, missing checks, edge cases, severity, suggested fixes, or cue words such as "note that", "be careful", or "worth checking".
    - Cache responses globally per `(levelId, action, targetRef)` because level code is immutable, so later learners spend zero quota. Uncached calls share the per-user daily cap and run server-side only.
    - Add a short post-generation keyword or structural sanity check (or manual spot-check on pilot levels) before trusting cached outputs.

### Acceptance criteria

- Pre-submission code-understanding output explains only neutral structure, intent, and flow across the level's files.
- Output never names bugs, security issues, race conditions, fixes, or review hints, and never receives `expectedBugs`.
- Cached entries are reused across learners without charging daily quota.
- If the provider fails or quota is exhausted, learners can still read the code and complete the level normally.

---

## F12. Deferred features (post-prototype)

See [constraints.md](constraints.md#2-prototype-scope). Defer additional language tracks until F1 through F11 are stable.
