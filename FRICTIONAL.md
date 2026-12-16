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