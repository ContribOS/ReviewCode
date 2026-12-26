# Prototype priorities for `review-table`

The prototype goal is to get real developers to complete the mini-course voluntarily. See [constraints.md](constraints.md) for prototype limits and out-of-scope items.

If a task does not improve core review usability, evaluation accuracy, course quality, or completion measurement, move it to a lower tier or out of scope.

---

## P0 (must-have core validation loop)

Without these items, we cannot validate the idea with real users.

| #   | Item                                                                                | Why it is P0                                                                                           | Spec   |
| --- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | ------ |
| 1   | Wire Neon and Drizzle persistence with a seed script                                | Replaces `mock-data.ts` so content, comments, and completions survive refreshes and work in production | F6     |
| 2   | Evaluate on the server and hide `expectedBugs` before submit                        | The app currently passes `expectedBugs` into client props; hiding answers keeps the challenge honest   | F4, F6 |
| 3   | Add false-positive handling and clean-file support                                  | Stops learners from commenting on every line to get 100%                                               | F4     |
| 4   | Expand the mini-course to 6 to 10 levels (difficulty 1 to 5, tags, and decoy files) | Three levels is too short to test voluntary completion; a line-range test catches broken bug spans     | F1, F7 |
| 5   | Track sessions, progress, and completions                                           | Measures whether learners finish the course voluntarily with low sign-up friction                      | F6     |
| 6   | Deploy publicly with clean environment setup and metadata                           | Discord testers need a live URL and a real page title instead of "Create Next App"                     | F1     |

---

## P1 (high value, build in Week 2 if P0 is on track)

These improve learning value without blocking basic validation if cut.

| #   | Item                                                          | Why it is P1                                                                                                                         | Spec    |
| --- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ------- |
| 1   | AI personalized feedback on user comments                     | Critiques the reasoning inside each comment after submit (rules in [constraints.md](constraints.md#3-ai-and-evaluation-constraints)) | F5      |
| 2   | PR focus checklist and user-created checklist                 | Curated PR checklists point learners toward key behaviors; personal checklists support systematic reviewing                          | F8      |
| 3   | Concept tags, articles, and strength and weakness insights    | Clickable broad tags link to `/concepts/[slug]` articles and drive deterministic topic insights                                      | F1, F10 |
| 4   | Explicit "No Issues / Approve" action for clean levels        | Teaches learners to approve clean code instead of hunting for fake bugs                                                              | F4      |
| 5   | Edit existing comments and pick optional category or severity | Makes commenting feel natural and adds detail to the rubric                                                                          | F3, F4  |
| 6   | Non-review code understanding (structure, intent, and flow)   | Reduces orientation overhead without giving away bugs; prefer pre-generated reviewed walkthroughs                                    | F11     |

---

## P2 (polish, Week 3 only)

Fix targeted rough edges after the feature freeze.

| #   | Item                                                                                 | Why it is P2                                                        |
| --- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------- |
| 1   | Responsive layout fixes for smaller laptops and tablets                              | Keeps panes usable for casual testers without building a mobile app |
| 2   | UX and accessibility pass (keyboard shortcuts, empty/error/loading states, cap copy) | Removes friction found during testing                               |
| 3   | Brand metadata, icon cleanup, and README quickstart                                  | Cleans up the first impression before sharing on Discord            |
| 4   | Feedback widget or Discord feedback link                                             | Collects qualitative reasons why testers stopped or finished        |
| 5   | Bug fixes from internal dogfooding and early tester runs                             | Protects completion rates during the pilot                          |

---

## Out of scope

See [constraints.md](constraints.md#2-prototype-scope). Defer full user accounts and extra language tracks until the first track proves demand.

---

## Decision rule when behind schedule

1. Keep P0 intact.
2. Cut or shrink P1. Ship without AI feedback rather than pass the 3-week cap.
3. Reserve Week 3 for dogfooding, fixing broken bug ranges, and deployment stability.
