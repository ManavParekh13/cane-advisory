# CLAUDE.md — Cane Advisory

You are helping Manav Parekh finish this repo so it is **tested, working, complete, deployed and live**. It's a portfolio project for full-stack roles.

**What this is:** Cane Advisory, an AI irrigation advisory system for sugarcane (the merge of the earlier SmartSugar app and the DIM Lab "Cane Advisory" prototype). `backend/` is Express + Mongoose + JWT with the irrigation engine, a Gemini advisory layer (`services/advisoryWriter.js`, rule-based fallback), live news (`services/newsService.js`) and analytics; `api/` plus `vercel.json` adapt it for Vercel serverless; `frontend/` is Vite + React with the dark theme in `tailwind.config.js`. `DEPLOYMENT.md` describes **MongoDB Atlas M0 + Vercel**.

**Known state (1 Dec 2026):** Sprints 0–3 are complete. Live at https://cane-advisory.vercel.app (Vercel project `cane-advisory`, functions in `bom1`, deploys on every push to `main`); database `cane_advisory` on Atlas Cluster0 with the least-privilege user `cane-advisory-app`; `GEMINI_API_KEY` set in Vercel (main model `gemini-3.5-flash-lite`). CI and the daily `uptime.yml` check are green. Backend 132 tests, frontend 23 tests. Sensors and weather are simulated (see the README status table). The old `smartsugar`, `Dim_Lab` and `cane-advisory-prototype` repos are archived.

## Sprints

**Sprint 0 — Baseline (no code changes).** Install, run the tests, build the frontend, check the latest CI run. Read `DEPLOYMENT.md` and `vercel.json` and tell me if anything in them is wrong or missing, such as an env var the code reads that the doc doesn't list, or route rewrites.

**Sprint 1 — More tests and quality.** API tests with `supertest` + `mongodb-memory-server`: register/login (including bad password and duplicate email), JWT-protected routes returning 401, plot/farm CRUD, and the recommendation endpoint. Add input validation (zod or express-validator) where missing. Frontend: code-split routes with `React.lazy` to remove the large-chunk warning; add a few component tests with Vitest + Testing Library for the key flows. CI runs everything.

**Sprint 2 — Deploy and make it live (Vercel + Atlas M0).** Give me the exact dashboard steps I do:
- create the Atlas M0 cluster, a DB user with a strong generated password, and Network Access
- Vercel needs `0.0.0.0/0` because its IPs change; explain that risk and why a strong password and a least-privilege DB user matter
- import into Vercel and set `MONGO_URI` (the name the code reads), `JWT_SECRET` and the other env vars

Add `/api/health`. After I deploy, smoke test the live site: register, add a plot, get a recommendation. Add the live link to the top of the README.

**Sprint 3 — Uptime and polish.** `uptime.yml` (Vercel doesn't sleep, but the daily check catches breakages and keeps the Atlas cluster active). README: screenshots, architecture (Mermaid), how the irrigation engine decides (inputs → rules → output), what's real vs simulated (e.g. is weather data live or a fixture? say which), status table, CI badge.

---

## Working rules (apply to every sprint)

1. **Sprints.** Work one sprint at a time. For each sprint: write a short plan (goal, files you'll touch, tests you'll add, commands you'll run) → **stop and wait for my approval** → implement → run tests → update the README status table → report → stop. Do not start the next sprint until I say so.
2. **Verify for real.** Run the actual install, build, lint and tests and paste the real output (trim long logs to the relevant part). Never say "should work". If something is blocked (network, credentials, permissions, a tool not installed), say so plainly and tell me what I need to do.
3. **Tests.** Never weaken, skip or delete a test assertion to make CI green. Find the root cause and explain it. New features get tests in the same sprint.
4. **Honesty in README.** The README must say clearly what is real and what is simulated, mocked, in-memory or limited. Never claim features that don't exist. Keep a "Status" table (Feature | Status: ✅ real / 🟡 partial / 🧪 simulated / ❌ not built | Notes).
5. **Secrets.** Never ask me for, print, or write passwords, tokens, API keys or connection strings into any file or command output. I enter credentials myself in dashboards (Atlas, Supabase, Neon, Vercel, Render, Google AI Studio) and in my local `.env`. Only commit `.env.example` with placeholders. Make sure `.env*` (except `.env.example`) is in `.gitignore`. If you find a secret in the code or git history, stop and tell me.
6. **Git.** Small commits with clear conventional messages (`feat:`, `fix:`, `test:`, `docs:`, `ci:`, `chore:`). Show me the diff summary and proposed message; commit when I say "commit". Push to `main` only after tests pass locally and I say "push". Don't rewrite public history unless a secret requires it, and ask me first.
7. **Free tier only.** Use free plans (Vercel Hobby, Render Free, MongoDB Atlas M0, Neon Free, Supabase Free, Hugging Face Spaces, Google AI Studio free tier). Ask before anything that needs a card or costs money.
8. **CI.** After each push, check the GitHub Actions run with `gh run list` / `gh run view --log-failed` and fix it at the root cause until it's green.

## Staying live for 35 days without me (scheduled health check)

Add **one** workflow per repo (not per file): `.github/workflows/uptime.yml`.
- Triggers: `schedule` once a day at an off-peak minute (e.g. `cron: '23 2 * * *'`) plus `workflow_dispatch`.
- `env: CHECK_UNTIL: 'YYYY-MM-DD'` set to **the deploy date + 35 days**. First step: if today is after `CHECK_UNTIL`, print "uptime window ended" and exit 0. That way it stops by itself.
- Then `curl -fsS --retry 3 --retry-delay 30 --max-time 120` each live URL: the frontend, and the backend `/health` (or `/api/health`) endpoint. If any check fails, the job fails and GitHub emails me.
- Every deployed backend gets a `/health` endpoint that returns `{ status: "ok", db: "ok" | "down", version }` and does one cheap DB query, so the daily check also counts as real database activity.
- **Do not** build a keep-awake pinger that hits a free Render service every few minutes. Render treats that as abusing the free tier, and running several free services 24/7 would use up the 750 free hours a month and get them all suspended. Free Render services sleep after 15 minutes idle and take about a minute to wake. Say that in the README ("first request may take ~1 minute") instead.
- Add the live URL to the README top and give me the exact `gh repo edit --homepage <url>` command to run.

## How to report after each sprint

Keep it short:
- **Changed:** files and what changed
- **Tests/CI:** real command output (pass/fail counts) and the CI run link/status
- **Live:** URLs and whether the smoke test passed
- **Needs Manav:** dashboard steps, credentials to enter, decisions to make
- **Next sprint plan** (waiting for approval)
