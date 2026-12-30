# Dev learnings

A directory of non-obvious environment, runtime, and tooling issues encountered during development, plus bugs missed more than once. Each entry lives in its own file so the log stays small, searchable, and easy to add to in separate PRs without merge conflicts.

## Entries

| Date       | Topic                                                                                                           | Area              |
| ---------- | --------------------------------------------------------------------------------------------------------------- | ----------------- |
| 2026-12-30 | [Next.js 16.5.3 `rawHeaders.hasOwnProperty` crash on Node.js 27 alpha](nextjs-node27-headers-hasownproperty.md) | Node.js / Next.js |

## Adding an entry

Create a new file named `short-slug.md` in `docs/learnings/`, link it in the table above, and use this template:

```markdown
# Short title

- **Date:** YYYY-MM-DD
- **Environment:** Relevant OS, runtime, and package versions.
- **Symptom:** Exact error message or observable behavior.
- **Root cause:** Why it happened.
- **Fix:** Concrete steps that resolved it.
- **Prevention:** Anything added or to watch for going forward.
```
