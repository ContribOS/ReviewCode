# Project constraints for `review-table`

This file is the source of truth for scope, product, security, and engineering rules during the prototype phase. Other docs link here instead of repeating these rules.

---

## 1. Timeline and goal

- The prototype runs for at most 3 weeks, targeting 2 weeks of build work and 1 week of polish.
- The main goal is to ship a completable mini-course and measure voluntary completions before building long-term infrastructure.
- The project uses the MIT license and has no paywalls or open-core split.

## 2. Prototype scope

- The app is online-first during validation. Offline storage, service workers, downloadable packs, and sync wait until after validation.
- Do not build bring-your-own-key UI, client key storage, or local LLM runners.
- Defer native mobile and tablet apps, community pack submission and moderation pipelines, discussion forums, leaderboards, and billing.
- Do not run user code or test suites to grade problems. Grading stays a deterministic rubric built from line spans, root-cause category, optional severity, and decoy files.
- Add npm packages only when a P0 or P1 prototype task requires them and you can justify the dependency.

## 3. AI and evaluation constraints

- **Server-side API key.** Read one project-owned API key from environment variables. Never pass it to client components or expose it through `NEXT_PUBLIC_*`.
- **Daily per-user rate limit.** Increment the user's daily counter atomically on the server before each provider call. Fall back to deterministic results when the user hits the cap or the provider fails.
- **Per-submission cache.** Reopening an analyzed submission must read cached feedback without spending more daily quota.
- **Authoritative deterministic score.** `lib/domain/evaluator.ts` computes the score. AI feedback never overrides or changes it.
- **Bounded AI interactions.** Do not build freeform multi-turn chat in the prototype. Limit AI features to structured feedback and anchored follow-up actions.
- **No pre-submit code review.** Pre-submission AI assistance may describe only neutral code structure, intent, and execution flow. It must never flag bugs, risks, missing checks, edge cases, or fixes, and must never receive `expectedBugs`.
- **No pre-submit leaks.** Once server-side evaluation is wired, never send `expectedBugs` or spoiler text in curated PR checklists to the client before submission.

## 4. Architecture and data constraints

- **Pure domain layer.** Do not import React, Next.js, or database modules in `lib/domain/` so it stays testable with `node --test`.
- **Repository boundary.** Do not query Drizzle or Neon from UI components. Route all reads and writes through `lib/data/review-repository.ts`.
- **Read-only code viewer.** Keep Monaco configured with `readOnly: true` and `domReadOnly: true`.
- **Stable IDs.** Do not rename or mutate published track, level, file, or bug IDs because learner progress references them.
- **Valid line ranges.** Keep every `expectedBug` range 1-indexed, with `startLine <= endLine`, within the file's actual line count.

## 5. Tooling, security, and repo hygiene

- **Secrets.** Never commit or expose API keys, `DATABASE_URL`, or `.env`.
- **TypeScript and ESLint.** Do not weaken `tsconfig.json` or `eslint.config.mjs`. Avoid `any`, `!` non-null assertions, `@ts-ignore`, and `@ts-expect-error`, and keep inline type imports.
- **Formatting and hooks.** Follow `.prettierrc` (tabs, `tabWidth: 4`, single quotes, `printWidth: 120`, trailing commas). Do not bypass Husky or `lint-staged` hooks.
- **Database safety.** Do not run destructive migrations, drops, or resets against a real database without explicit confirmation.
- **Next.js managed blocks.** `next.config.ts` disables them (`agentRules: false`, `experimental.agentUpgrade: false`, `experimental.agentFeedback: false`). Keep `AGENTS.md` free of `<!-- BEGIN:nextjs-agent-* -->` blocks.
