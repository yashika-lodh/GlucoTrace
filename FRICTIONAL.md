# FRICTIONAL — GlucoTrace capstone build (dated log)

The planning and pitch-film log (2026-10-24 and 2026-11-24) is in
`fall-2026/yashika-l/final-project-film/FRICTIONAL.md`. This file covers the build.

## 2026-12-14

### Plan changes
- **~6:35 PM — Capstone brief posted.** Requirements that changed my plan: no API key anywhere; the project must install
  and run its tests on a clean Linux machine from the README; every number must trace to a record or be labeled a judgment.
- **~6:40 PM — Model calls via `claude -p`.** Explanations will be generated through Claude Code with my Northeastern
  login. Tests replay recorded responses so they run with no model and no internet.
- **~6:40 PM — Postgres → SQLite.** I had planned Neon Postgres and already created a Neon project. Switched to SQLite
  because the grader's clean-machine run has no database credentials. Deployment moved from required to extra.

### Setup problems
- **~7:05 PM — Neon files in the repo.** Neon's setup added neon.ts, package.json, package-lock.json, .neon and
  .env.local. Removed them; checked git history: .env.local was never committed, so no credentials leaked.
- **~7:10 PM — Branch mix-up.** Renamed my branch to contrib/yashika-l-verified-explanations, then re-ran a
  `git checkout -b` that recreated the old name, and committed there. Fixed by deleting the empty local branch and
  renaming the current one. All work now on one branch.

  # 2026-12-15

### Setup checks
- **~11:50 PM — No API key on my machine.** Ran `echo $ANTHROPIC_API_KEY`: empty, so `claude -p` uses my
  Northeastern login, as the brief requires.

## 2026-12-16

### Instructions file
- **12:00 AM — Instructions file location.** The brief wants the instructions file and card under `docs/` or
  `recipes/`. Put the nine-section file at `docs/AGENTS.md` and made the root `CLAUDE.md` a one-line import
  (`@docs/AGENTS.md`), so Claude Code still loads it automatically. Committed 12:03 AM.

### Scaffold
- **~10:13 PM — Decided to write the scaffold myself** instead of pasting a prompt into Claude Code, so I
  understand every config file. It went in as five commits (10:16, 10:19, 10:23, 11:38 and 11:44 PM):
  workspace root, core + scripts, API, and the web app in two parts.
- **~10:14 PM — Pinned pnpm and allowed native builds.** Set `packageManager: pnpm@10.4.1` in package.json,
  and allowed `better-sqlite3` and `esbuild` to run their build scripts with `onlyBuiltDependencies` in
  pnpm-workspace.yaml, since newer pnpm blocks native builds by default.
- **~10:22 PM — API health check.** Opened localhost:3001 and got "Cannot GET /". Not a bug: the only route
  is `/api/health`, which returned `{"status":"ok"}`.
- **~10:27 PM — Vite setup choices.** Chose ESLint over Oxlint to match my instructions file; said no to
  Vite DevTools and to auto-install, so I could rename the package before installing.
- **~11:37 PM — "No projects matched the filters."** `pnpm --filter @glucotrace/web` failed because I hadn't
  renamed the Vite package yet. Renamed it to `@glucotrace/web`, then the installs worked.
- **~11:44 PM — Result:** `pnpm test`, `pnpm typecheck` and `pnpm lint` pass across all packages.