# Next.js 16.5.3 crashes with `TypeError: rawHeaders.hasOwnProperty is not a function` on Node.js 27 alpha

- **Date:** 2026-12-30
- **Environment:** Node.js `v27.0.0-alpha.0.0.0`, Next.js `16.5.3` (Turbopack), Linux.
- **Symptom:** Starting `npm run dev` succeeds, but every request to `/` returns `500` with:
    - `TypeError: rawHeaders.hasOwnProperty is not a function`
    - `TypeError: headers.hasOwnProperty is not a function`
- **Root cause:** In Node.js `v27.0.0-alpha.0.0.0`, `http.IncomingMessage`'s `req.headers` has a `null` prototype (`Object.getPrototypeOf(req.headers) === null`), so `req.headers.hasOwnProperty` is `undefined`. Next.js `16.5.3`'s `checkIsOnDemandRevalidate` calls `.hasOwnProperty(PRERENDER_REVALIDATE_ONLY_GENERATED_HEADER)` directly on that object instead of `Object.hasOwn(...)` / `Object.prototype.hasOwnProperty.call(...)` (in `node_modules/next/dist/server/api-utils/index.js`, `node_modules/next/dist/esm/server/api-utils/index.js`, and the compiled dev runtimes under `node_modules/next/dist/compiled/next-server/*.runtime.dev.js`).
- **Fix:**
    1. Switch to Node.js `24` LTS (for example, `nvm use 24`), where `req.headers` still inherits from `Object.prototype`.
    2. If `node -v` still prints Node 27 even with `nvm` default set to `24`, check your shell rc file (e.g., `~/.zshrc`) for a hardcoded `PATH` entry pointing to the Node 27 binary before `nvm.sh` is sourced, and remove it.
    3. Stop the running `next dev` server and either open a new terminal or run `nvm use 24`—`source ~/.zshrc` alone does not remove an already-prepended Node 27 entry from an open shell's `PATH`.
- **Prevention:** Match CI's Node version (`24` in `.github/workflows/ci.yml`) and `.nvmrc` (`24`). Revisit Node 27 only after upgrading to a Next.js release that avoids calling `.hasOwnProperty` directly on incoming headers.
