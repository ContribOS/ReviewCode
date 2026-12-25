# Prototype Priority Arrangement — `review-table`

> **North Star:** Maximize the chance that real developers **voluntarily complete the mini-course**. See [constraints.md](constraints.md) for prototype limits and out-of-scope items.

If a task does not directly improve (1) core review usability, (2) evaluation trustworthiness, (3) course quality, or (4) ability to measure voluntary completions, it gets pushed to a lower tier or out of scope.

---

## P0 — Must-Have (Core Validation Loop)

Without these, we cannot honestly validate the idea with real users.

| #   | Item                                                                                   | Why P0                                                                                                         | Spec   |
| --- | -------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- | ------ |
| 1   | **Wire Neon/Drizzle persistence & seed script**                                        | Replaces `mock-data.ts` so content, comments, and completions survive refreshes and work in production         | F6     |
| 2   | **Server-side evaluation & hide `expectedBugs` pre-submit**                            | Currently `expectedBugs` is passed into the Client Component props; hiding answers keeps the challenge genuine | F4, F6 |
| 3   | **Anti-spam / false-positive evaluation & clean-file support**                         | Prevents "comment every line for 100%"; core to the deterministic rubric design                                | F4     |
| 4   | **Curated mini-course content (6–10 levels, difficulty 1–5, topic tags, decoy files)** | 3 levels isn't enough of a course to test voluntary completion; line-range integrity test prevents broken bugs | F1, F7 |
| 5   | **Lightweight session/progress tracking + completion metrics**                         | Directly answers whether people voluntarily complete the course, with minimal sign-up friction                 | F6     |
| 6   | **Deploy publicly with clean env setup & metadata**                                    | Testers in Discord need a reliable live URL (and not "Create Next App" in the tab title)                       | F1     |

---

## P1 — High Value (Include in Week 2 if P0 Is On Track)

Improves learning value and retention, without blocking basic validation if cut.

| #   | Item                                                                   | Why P1                                                                                                                                                        | Spec    |
| --- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| 1   | **AI personalized feedback on user comments**                          | Gives tailored critique on the reasoning inside each user comment after submit (constraints in [constraints.md](constraints.md#3-ai--evaluation-constraints)) | F5      |
| 2   | **PR Focus Checklist & user-created checklist**                        | Planted per-PR checklists nudge learners subtly toward key behaviors; user checklists reinforce systematic reviewing                                          | F8      |
| 3   | **Concept tags, articles & strength/weakness insights**                | General clickable tags link to `/concepts/[slug]` deep-dives and power deterministic weak/strong topic insights                                               | F1, F10 |
| 4   | **Explicit "No Issues / Approve" action for clean levels**             | Reinforces realistic code review judgment                                                                                                                     | F4      |
| 5   | **Edit existing review comment & optional category/severity selector** | Makes annotation feel natural and deepens the rubric                                                                                                          | F3, F4  |

---

## P2 — Polish (Week 3 Only)

Targeted fixes that raise quality and reduce drop-off once core features are frozen.

| #   | Item                                                                                                 | Why P2                                                               |
| --- | ---------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| 1   | **Responsive layout polish** (smaller laptops / tablets)                                             | Avoids broken panes for casual testers without building a mobile app |
| 2   | **UX/accessibility pass** (keyboard shortcuts, clear empty/error/loading states, rate-limit UI copy) | Smooths rough edges discovered during testing                        |
| 3   | **Brand metadata, favicon/icon cleanup & README quickstart**                                         | First-impression polish before sharing widely on Discord             |
| 4   | **Feedback widget / Discord feedback link**                                                          | Captures qualitative reasons why testers stopped or loved it         |
| 5   | **Bug fixes from internal dogfooding & early tester runs**                                           | Protects the voluntary completion funnel                             |

---

## Out of Scope

See [constraints.md](constraints.md#2-prototype-scope). Also defer complex auth/profiles beyond lightweight session tracking and additional language tracks until the first track proves demand.

---

## Decision Rule When Behind Schedule

1. Keep **P0** intact.
2. Cut or shrink **P1** (e.g., ship without AI hints rather than missing the 3-week ceiling).
3. Never sacrifice Week 3 completely — reserve time for dogfooding, fixing broken bug ranges, and deployment stability.
