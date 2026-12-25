# Prototype Roadmap — `review-table`

> **Schedule & goal:** See [constraints.md](constraints.md#1-timeline--goal) (2 weeks core build + 1 week polish, 3 weeks max).

---

## Timeline Overview

| Phase      | Window     | Focus                                                          | Exit Gate                                                                                       |
| ---------- | ---------- | -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| **Week 1** | Days 1–7   | Persistence, evaluation integrity & core loop                  | Full review -> submit -> score -> persist loop works against Neon with zero `expectedBugs` leak |
| **Week 2** | Days 8–14  | Curated content, topic tags, completion tracking & P1 AI hints | Complete mini-course live on staging/prod URL; all P0 done; feature freeze at Day 14            |
| **Week 3** | Days 15–21 | Polish, dogfooding, Discord pilot launch & feedback triage     | Live feedback collected; decision made on post-prototype investment                             |

---

## Week 1 — Foundation & Core Integrity (Days 1–7)

**Objective:** Turn the existing mock-backed workspace into a real, tamper-resistant, database-backed app.

- [ ] **Schema updates & migrations** (`db/schema.ts`):
    - Add `tags`, `level_tags`, and `expected_bugs.tag_id` for concept grouping, articles, and insights (F10)
    - Add `severity` (and optional alternate spans) to `expected_bugs`
    - Add `level_checklist_items`, `user_checklist_items`, and `user_level_checklist_state` tables (F8)
    - Add lightweight session/attempt/completion tables (with cached AI feedback + `daily_ai_usage` table if shipping F5)
- [ ] **Repository wiring & seed script**:
    - Replace hardcoded reads in `lib/data/review-repository.ts` with Drizzle queries
    - Add idempotent `db/seed.ts` for tracks, levels, files, and expected bugs
- [ ] **Evaluation rubric v1** (`lib/domain/evaluator.ts`):
    - Track true positives vs. false positives (spam guard)
    - Support zero-bug clean levels
    - Add unit tests covering overlap, wrong file, false positives, and clean levels
- [ ] **Server-side submission flow**:
    - Stop sending `expectedBugs` in initial page payloads
    - Evaluate submissions on the server and return findings/explanations only after submit
- [ ] **Line-range integrity check**:
    - Add a test/validator ensuring every bug's `startLine`–`endLine` falls within its file's actual line count

**Week 1 exit check:** `npm run lint`, `npm test`, and `npm run build` pass; a fresh DB seeds cleanly and completes end-to-end persistence across refreshes.

---

## Week 2 — Content, Validation Metrics & P1 Enhancements (Days 8–14)

**Objective:** Make the prototype worth completing voluntarily, instrument lightweight completion metrics, and add P1 enhancements if P0 is green.

- [ ] **Curated mini-course content (P0)**:
    - Expand the primary track from 3 levels to **6–10 focused levels** ordered from difficulty 1 to 5
    - Include clear topic tags and at least one multi-file level with a clean decoy file
    - Manually review every snippet, line range, and explanation for accuracy
- [ ] **Lightweight identity & completion tracking (P0)**:
    - Persist learner session across reloads with zero/minimal sign-up friction
    - Track level started, submitted, score, and course completed
    - Show completion indicators on the Levels list
- [ ] **Public deployment (P0)**:
    - Deploy to hosting environment with Neon `DATABASE_URL` configured
    - Verify production build, error handling, and clean browser tab metadata
- [ ] **P1 (only if P0 is complete by Day 10–11)**:
    - Server-side AI personalized feedback endpoint (`POST /api/levels/[levelId]/feedback` or Server Action) per [feature-specs.md](feature-specs.md#f5-ai-personalized-feedback-on-user-comments) and [constraints.md](constraints.md#3-ai--evaluation-constraints)
    - PR Focus Checklist (seeded subtle nudges) + user-created checklist CRUD inside `ReviewDrawer` (F8)
    - Concept tags, `/concepts/[slug]` articles, tag filtering, and deterministic weak/strong insights (F10)
    - Edit comment + optional bug-category selection on comments

**Week 2 exit check (Feature Freeze — Day 14):** All P0 items are live on a shareable URL. No new features added in Week 3.

---

## Week 3 — Polish, Pilot Launch & Decision Gate (Days 15–21)

**Objective:** Remove friction that causes drop-off, put the prototype in front of real Discord users, and gather voluntary completion evidence.

- [ ] **Dogfooding & UX polish (Days 15–17)**:
    - Run through every level start-to-finish on desktop and narrower laptop/tablet viewports
    - Fix unclear PR briefs, off-by-one bug spans, awkward scrolling, or missing loading/empty/error states
    - Update [app/layout.tsx](../app/layout.tsx) metadata (replace `Create Next App` title/description)
    - Verify AI daily-limit messaging & graceful fallback (if F5 shipped)
    - Add a simple link/form for qualitative feedback
- [ ] **Pilot share (Day 18)**:
    - Post the live prototype in the Discord channel (as promised in the 17/12/2026 thread)
    - Keep instructions short: let learners try it voluntarily without pressure
- [ ] **Observe & triage (Days 18–21)**:
    - Fix critical bugs immediately (no feature creep)
    - Collect funnel numbers: unique starters, per-level completions, full-course completions, and comment/spam patterns
    - Document qualitative feedback

---

## Post-Prototype Decision Gate (End of Week 3)

| Signal                                             | Next Step                                                                                                                           |
| -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| **Strong voluntary completions + repeat interest** | Move to Phase 2 planning: offline-first problem pack format, stable IDs, community discussions, mobile/tablet UX, additional tracks |
| **Drop-offs at specific levels or UX confusion**   | Do one targeted iteration fixing content clarity / difficulty curve / UX before investing in Phase 2                                |
| **Low voluntary engagement**                       | Pause major infrastructure work; revisit problem framing, level format, or distribution before building offline/community layers    |
