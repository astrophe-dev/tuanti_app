# HSK Grove

An English-language Mandarin arcade. No deployment step, cloud database, account or microphone is required to play. Keep this tree local until the publication gates below are closed.

## Start in this workspace

Run `corepack pnpm dev` in the project root with Node 22.18+ and Corepack. It builds the development browser bundle, applies **local** D1 migrations and starts a local Worker on port 5273. Open the exact origin printed by Wrangler. Use the same browser and origin to keep guest progress. Stop with Ctrl+C and restart after edits. With pnpm already on PATH, `pnpm dev` is equivalent.

For a fresh checkout: `corepack pnpm install --frozen-lockfile`, then `python scripts/audio.py` (Python 3.10+, authenticated GitHub CLI; read-only downloads from the approved reference, never uploads). The installer checks every archive member against the pinned dataset tree; if upstream changes, recover the matching release, not arbitrary replacement audio. Downloads, development state and build outputs stay untracked. The current workspace is already prepared.

- Play → HSK 1 → Rain of Sounds → The tones → Start. Listen to the full clip, then tap or use numbered keys. R replays. Stars are only a speed bonus. Calm mode disables drifting and the clock. Each stage has five waves of twelve catches. Exiting retains catches, not the in-flight prompt. The seven other games and higher levels are intentionally locked.
- Review: five cards at a time, due first, tap the large characters and rate recall. Good/Easy add a recall point; Hard removes one (floor zero), Again resets it. Two points count as known, independently of FSRS due dates. No synthetic audio; text-only items use pinyin matching. Review events are deduplicated by word and turn for simultaneous tabs, and by event ID in storage. Guest and signed-in journals are deliberately separate; signing in does not upload the shared guest profile.
- `corepack pnpm check` — strict TypeScript, real content and media checks, game logic, scheduler, SQL and Worker tests. `corepack pnpm audio:report` — exact audio gaps. `corepack pnpm build` — production-mode browser bundle under `dist/release`, no deployment. Dev serves `dist/dev` only. Incremental output does not delete assets; use a clean workspace for release builds. Never serve `dist` or the source tree directly.

## Optional Clerk development instance

Create your own development application. In the project root copy `.env.example` to `.env.development.local` and `.dev.vars.example` to `.dev.vars`. Both destinations are ignored. Use API Keys from the same Clerk development instance:

- `.env.development.local`: `VITE_CLERK_PUBLISHABLE_KEY` = development publishable key (`pk_test_…`).
- `.dev.vars`: `CLERK_PUBLISHABLE_KEY` = the same public key, `CLERK_SECRET_KEY` = development secret (`sk_test_…`), `APP_ORIGIN` = exact local origin printed by Wrangler, including scheme and port with no trailing slash. Use that same origin in the browser and Clerk settings. Never add a secret to Vite variables, source code, a commit, or chat.
- Restart `corepack pnpm dev`. Clerk itself needs network access when configured. Guest mode with no keys does not contact Clerk. While signed in, wait up to 15 seconds or refocus to sync. The Worker accepts a Clerk session bearer token, verifies its authorized party, and checks the selected browser profile matches that verified subject. Only that subject scopes SQL. No user identifier is accepted in progress payloads. Offline changes remain in the scoped local journal until a subsequent successful sync.

## Production checklist — no release now

- [ ] Resolve CSV/gloss publication rights, archive proof of panda ownership, verify attribution and bundle third-party licence notices. See `NOTICE.md`. Get approval before adding any audio source or paid service.
- [ ] Native review all 300 entries against the official 2025 syllabus and all 352 selected clips. Check mā/mǎ and third/neutral tone explanation, isolated neutral ma/ba/shi, j/zh, q/ch, x/sh and u/ü, regional differences, 谁 shéi/shuí, 一/不 sandhi, 儿化 and apostrophes (女儿), neutral syllables, homophones and long English glosses such as 下课. Decide how to cover the 163 remaining words.
- [ ] Test the pacing with learners, including all four complete stages, recovery, keyboard, reduced motion, slow connections, real Android and iOS, Opus playback and volume. No silent substitute for unsupported audio. Audit contrast, touch sizes and screen-reader flows.
- [ ] With development keys test two real accounts, sign-out, expired sessions, cross-device recovery, multi-tab and offline reconciliation, guest separation and failure handling. Define account deletion, retention, export and shared-device policy. Add sync backoff, quotas/rate limits, monitoring and data compaction before scale.
- [ ] Provision separate staging and production D1 databases only when authorized. Configure `env.production.d1_databases` in Wrangler using binding `DB`, the real database name/ID and `migrations_dir: migrations` via private release configuration. No remote binding is supplied. Rehearse migration, restore and rollback on staging before applying migrations to production.
- [ ] Set production-only `VITE_CLERK_PUBLISHABLE_KEY` at build time, and `CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` (Worker secret store only) and exact HTTPS `APP_ORIGIN` at runtime. Configure Clerk production DNS, trusted origins and redirects. Configure the custom domain, HTTPS, security headers and Clerk-compatible CSP. Never use local vars in production.
- [ ] Build in a clean tree with frozen dependencies. Check dependency advisories, bundle size, source-map/debug exclusion, public asset list and Worker build with the production environment. Verify staging, privacy and accessibility acceptance. Obtain explicit deployment approval and a repository destination before any push, migration outside local D1 or deployment.
