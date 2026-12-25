# Prototype roadmap for `review-table`

See [constraints.md](constraints.md#1-timeline-and-goal) for the schedule and goal (2 weeks of core build and 1 week of polish, 3 weeks maximum).

---

## Timeline overview

| Phase  | Window        | Focus                                                                | Exit gate                                                                                             |
| ------ | ------------- | -------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Week 1 | Days 1 to 7   | Persistence, evaluation integrity, and core loop                     | The review, submit, score, and persist loop runs against Neon without leaking `expectedBugs`          |
| Week 2 | Days 8 to 14  | Curated content, topic tags, completion tracking, and P1 AI feedback | The mini-course is live on a staging or production URL, P0 is complete, and features freeze on Day 14 |
| Week 3 | Days 15 to 21 | Polish, dogfooding, Discord pilot launch, and feedback triage        | Live feedback is collected and we decide whether to invest past the prototype                         |

---

## Week 1: foundation and core integrity (Days 1 to 7)

Replace mock reads with a tamper-resistant, database-backed app.

- [ ] **Schema updates and migrations** (`db/schema.ts`).
    - Add `tags`, `level_tags`, and `expected_bugs.tag_id` for concept grouping, articles, and insights (F10).
    - Add `severity` and optional alternate spans to `expected_bugs`.
    - Add `level_checklist_items`, `user_checklist_items`, and `user_level_checklist_state` tables (F8).
    - Add lightweight session, attempt, and completion tables, plus cached AI feedback and `daily_ai_usage` if shipping F5.
- [ ] **Repository wiring and seed script.**
    - Replace hardcoded reads in `lib/data/review-repository.ts` with Drizzle queries.
    - Add an idempotent `db/seed.ts` for tracks, levels, files, and expected bugs.
- [ ] **Evaluation rubric v1** (`lib/domain/evaluator.ts`).
    - Separate true positives from false positives to deter comment spam.
    - Support zero-bug clean levels.
    - Add unit tests for overlap, wrong file, false positives, and clean levels.
- [ ] **Server-side submission flow.**
    - Stop sending `expectedBugs` in initial page payloads.
    - Evaluate submissions on the server and return findings and explanations only after submit.
- [ ] **Line-range integrity check.**
    - Add a test or validator checking that every bug's `startLine` and `endLine` fall within its file's actual line count.

Week 1 exit check: `npm run lint`, `npm test`, and `npm run build` pass. A fresh database seeds cleanly and persists reviews across refreshes.

---

## Week 2: content, validation metrics, and P1 enhancements (Days 8 to 14)

Make the mini-course worth finishing voluntarily, measure completion rates, and add P1 items if P0 is complete.

- [ ] **Curated mini-course content (P0).**
    - Expand the primary track from 3 levels to 6 to 10 focused levels ordered from difficulty 1 to 5.
    - Add topic tags and at least one multi-file level with a clean decoy file.
    - Manually check every code snippet, line range, and explanation.
- [ ] **Lightweight identity and completion tracking (P0).**
    - Keep the learner's session across reloads with minimal sign-up friction.
    - Record level start, submit, score, and course completion events.
    - Show completion indicators on the levels list.
- [ ] **Public deployment (P0).**
    - Deploy with Neon `DATABASE_URL` configured.
    - Verify the production build, error handling, and browser tab metadata.
- [ ] **P1 (only if P0 finishes by Day 10 or 11).**
    - Add the server-side AI feedback endpoint (`POST /api/levels/[levelId]/feedback` or Server Action) following [feature-specs.md](feature-specs.md#f5-ai-personalized-feedback-on-user-comments) and [constraints.md](constraints.md#3-ai-and-evaluation-constraints).
    - Add the PR focus checklist and user-created checklist CRUD inside `ReviewDrawer` (F8).
    - Add concept tags, `/concepts/[slug]` articles, tag filtering, and deterministic strength and weakness insights (F10).
    - Add comment editing and optional bug-category selection on comments.

Week 2 exit check (feature freeze on Day 14): all P0 items are live at a shareable URL, and we add no new features in Week 3.

---

## Week 3: polish, pilot launch, and decision gate (Days 15 to 21)

Remove friction that causes drop-off, share the prototype with Discord users, and gather voluntary completion data.

- [ ] **Dogfooding and UX polish (Days 15 to 17).**
    - Complete every level start to finish on desktop and narrower laptop or tablet viewports.
    - Fix unclear PR briefs, off-by-one bug spans, awkward scrolling, and missing loading, empty, or error states.
    - Replace the "Create Next App" title and description in [app/layout.tsx](../app/layout.tsx).
    - Verify AI daily-limit messaging and fallback behavior if F5 ships.
    - Add a link or form for qualitative feedback.
- [ ] **Pilot share (Day 18).**
    - Post the live URL in the Discord channel from the 17/12/2026 thread.
    - Keep the message short so testers try it voluntarily without pressure.
- [ ] **Observe and triage (Days 18 to 21).**
    - Fix critical bugs immediately without adding features.
    - Collect funnel numbers for unique starters, per-level completions, full-course completions, and spam rates.
    - Record qualitative feedback.

---

## Post-prototype decision gate (end of Week 3)

| Signal                                       | Next step                                                                                                                             |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Strong voluntary completions and repeat use  | Plan Phase 2: offline-first pack format, stable IDs, community discussions, mobile and tablet UX, and additional tracks               |
| Drop-offs at specific levels or UX confusion | Run one focused iteration fixing content clarity, difficulty curve, or UX before investing in Phase 2                                 |
| Low voluntary engagement                     | Pause major infrastructure work and revisit the problem framing, level format, or distribution before adding offline or social layers |
