# Project Constraints — `review-table`

Single source of truth for scope, product, security, and engineering constraints during the prototype phase. Other docs link here rather than repeating these rules.

---

## 1. Timeline & Goal

- **Max prototype duration:** 3 weeks (target: 2 weeks build + 1 week polish).
- **Primary goal:** Ship a completable mini-course and validate demand via **voluntary completions** before building long-term infrastructure.
- **License & model:** MIT, 100% open-source (no paywalls, no open-core split).

## 2. Prototype Scope

- **Online-first is intentional.** Offline-first storage, service workers, downloadable packs, and sync are deferred until after validation.
- **No BYOK or local LLM runners.** Do not build key-input UI, client key storage, or on-device inference.
- **Deferred platform features:** Native mobile/tablet apps, community pack submission/moderation/promotion pipelines, discussion forums, leaderboards, and billing.
- **No runnable test-harness execution** for problem grading. Evaluation stays a lightweight deterministic rubric (line spans, root-cause category, optional severity, decoy files).
- **Minimal dependencies.** Add npm packages only when required for a P0/P1 prototype task and justified.

## 3. AI & Evaluation Constraints

- **Server-side only key:** Use a single project-owned API key from environment variables; never expose it to client components or `NEXT_PUBLIC_*`.
- **Hard per-user daily rate limit:** Enforce atomically server-side before every provider call, with graceful fallback when exhausted or unavailable.
- **Cache per submission:** Repeat views of analyzed results must not consume additional daily quota.
- **Deterministic score is authoritative:** `lib/domain/evaluator.ts` stays the source of truth; AI feedback never overrides or alters scores.
- **No freeform multi-turn AI chat:** Keep prototype AI interactions bounded to structured feedback and anchored follow-up actions.
- **No pre-submit leaks:** `expectedBugs` (and spoilers in curated PR checklists) must never be exposed to the client before submission once server-side evaluation is wired.

## 4. Architecture & Data Constraints

- **Pure domain layer:** `lib/domain/` must not import React, Next.js, or database modules (remains testable with `node --test`).
- **Repository boundary:** UI components must not query Drizzle/Neon directly; go through `lib/data/review-repository.ts`.
- **Read-only code viewer:** Monaco stays strictly non-editable (`readOnly: true`, `domReadOnly: true`).
- **Stable IDs:** Never rename or mutate published track, level, file, or bug IDs (progress depends on them).
- **Valid line ranges:** Every `expectedBug` range must stay 1-indexed, `startLine <= endLine`, and within its file's actual line count.

## 5. Tooling, Security & Repo Hygiene

- **Secrets:** Never expose or commit API keys, `DATABASE_URL`, or `.env`.
- **TypeScript & ESLint:** Do not weaken `tsconfig.json` or `eslint.config.mjs`; avoid `any`, `!` non-null assertions, and `@ts-ignore` / `@ts-expect-error`; keep inline type imports.
- **Formatting & hooks:** Follow `.prettierrc` (tabs, `tabWidth: 4`, single quotes, `printWidth: 120`, trailing commas); do not bypass Husky / `lint-staged` hooks.
- **Database safety:** Never run destructive migrations, drops, or resets against a real database without explicit confirmation.
- **Next.js managed blocks:** Disabled in `next.config.ts` (`agentRules: false`, `experimental.agentUpgrade: false`, `experimental.agentFeedback: false`); keep `AGENTS.md` free of auto-managed `<!-- BEGIN:nextjs-agent-* -->` blocks.
