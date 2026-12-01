# Cane Advisory

**AI irrigation advice for sugarcane, in the farmer's language.**

Cane Advisory tells each sugarcane plot when to irrigate and how much water to give. A tested agronomic engine
makes the decision from soil moisture, crop stage, soil type and the rain forecast. Google Gemini then explains it as
a short advisory in English, Hindi, Marathi or Kannada. The app also shows live agriculture news, a farm map, alerts,
irrigation logs and analytics.

**Live demo: https://cane-advisory.vercel.app** · Demo logins: [below](#demo-accounts)

[![CI](https://github.com/ManavParekh13/cane-advisory/actions/workflows/ci.yml/badge.svg)](https://github.com/ManavParekh13/cane-advisory/actions/workflows/ci.yml)

![Cane Advisory landing page](docs/screenshots/home.png)

---

## Status: what is real and what is simulated

Legend: ✅ real · 🟡 partial · 🧪 simulated · ❌ not built

| Feature | Status | Notes |
|---|---|---|
| Accounts, login, roles | ✅ real | bcrypt passwords, JWT. Public sign-up creates farmers only. API-tested, including bad passwords, duplicate emails, expired and forged tokens |
| Farms and plots | ✅ real | MongoDB. Farmers can only see and change their own data (tested with cross-user attempts) |
| Irrigation engine | ✅ real | Deterministic agronomic rules, **not** a trained ML model. Decides hours, litres, timing, urgency and stress risk. Unit-tested |
| Gemini advisory (4 languages) | ✅ real | Gemini writes the explanation; the engine sets every number. Each answer is checked: it must be in the requested script (a Kannada request answered in Tamil is rejected) and state the engine's hours. Overloaded or missing models fall through to a fallback model, then to models discovered for the key, then to built-in templates. Each advisory is labelled with its source, model and fallback reason |
| Assistant chat | ✅ real | Gemini answers grounded in the plot's readings **and the engine's current decision**, so chat can't contradict the advisory; keyword rules as the fallback, labelled the same way |
| Live news | ✅ real | Google News RSS for sugarcane, irrigation, weather and market topics in India. Cached 30 minutes; shows the last real result (marked stale) or an error during an outage, never placeholder stories |
| Analytics | ✅ real | Computed from stored records: water recommended vs applied, acceptance rate, 14-day moisture trend. No "savings" claims against a hypothetical baseline |
| Sensor readings | 🧪 simulated | No physical sensors. A simulator writes readings every 60 s when the API runs as a normal Node server; on Vercel they change only when "refresh sensors" is pressed |
| Weather | 🧪 simulated | Seeded demo data or a fixed generated pattern. No weather API is called |
| Demo farms and users | 🧪 demo data | Seeded so visitors can try every feature |
| Health check | ✅ real | `GET /api/health` runs a real database read and reports the version and deployed commit |
| CI | ✅ real | GitHub Actions: backend tests, frontend tests and the production build on every push |
| Uptime check | ✅ real | Daily GitHub Actions job (`uptime.yml`) checks the site and `/api/health` (database included); GitHub emails on failure. Runs until 2027-01-05, then stops by itself |
| Deployment | ✅ real | Live on Vercel (Hobby) with MongoDB Atlas M0, API in Mumbai (`bom1`). Smoke-tested: pages, health, live news, register/login, farm, plot, Gemini advisories in all four languages, chat, analytics, cross-user access blocked. See [DEPLOYMENT.md](DEPLOYMENT.md) |
| Input validation | 🟡 partial | zod validation on auth, farms, plots, recommendation generation and chat. Sensor readings, irrigation logs, alert broadcasts and user updates are not validated yet |

## Screenshots

Taken on the live site.

| AI advisory (Marathi, written by Gemini) | Live news |
|---|---|
| ![Advisory](docs/screenshots/advisory.png) | ![News](docs/screenshots/news.png) |
| **Dashboard** | **Analytics** |
| ![Dashboard](docs/screenshots/dashboard.png) | ![Analytics](docs/screenshots/analytics.png) |

## How it works

```mermaid
flowchart LR
  S[Soil sensors<br/>simulated] --> E
  W[Weather<br/>simulated] --> E
  P[Plot: area, soil,<br/>crop stage] --> E
  E[Agronomic engine<br/>deterministic rules] -->|hours, litres,<br/>timing, urgency| G
  G{Gemini<br/>configured and<br/>answers in 7 s?} -->|yes, and it keeps<br/>the engine's hours| A[Advisory by Gemini]
  G -->|no| T[Template advisory<br/>EN / HI / MR / KN]
  A --> F[Farmer: dashboard,<br/>alerts, accept / reject]
  T --> F
  F --> L[Irrigation log] --> N[Analytics]
```

**The engine decides; the AI explains.** Gemini only rewrites the engine's decision in plain language. Only agronomic
values are sent to Gemini (crop stage, area, soil, moisture, rain probability, the decision), never names, emails or
plot names.

### How the irrigation engine decides

`backend/services/irrigationEngine.js` is a set of fixed agronomic rules (not machine learning), so every decision can
be traced and is covered by unit tests.

**Inputs:** latest root-zone soil moisture (%), plot area (acres), crop stage, soil type, and the forecast's air
temperature, humidity, rain probability and expected rainfall. (Soil temperature and evapotranspiration are shown to
the farmer but do not change the decision.)

**Rules**, checked in this order. The first one that matches decides:

| Condition | Decision | When | Pump hours (before limits) | Litres |
|---|---|---|---|---|
| Rain probability ≥ 70% **or** expected rain ≥ 15 mm | Postpone (rain will do it) | review in 3 days | 0 | 0 |
| Soil moisture ≥ 48% | No irrigation needed | review in 4 days | 0 | 0 |
| Soil moisture < 26% | Critical deficit: irrigate today | today, 06:00 AM or 05:00 PM | 2.5 × Kc × heat × soil, kept between 1.5 and 4.5 | area × hours × 2,400 |
| Soil moisture < 36% | Irrigate tomorrow | tomorrow, 06:00 AM | 2.0 × Kc × heat × soil, kept between 1.0 and 3.5 | area × hours × 2,200 |
| Otherwise (36–48%) | Light maintenance | in 2 days, 06:30 AM | 1.5 × Kc × soil, at least 0.5 | area × hours × 2,000 |

**Multipliers:**
- **Kc (crop stage):** Germination 0.55, Tillering 0.85, Grand Growth 1.25, Maturation 0.60.
- **Soil:** sandy 0.8, clay or black soil 1.15, others 1.0.
- **Heat:** starts at 1.0; +0.2 above 35 °C, +0.15 below 40% humidity, −0.1 above 80% humidity.

**Outputs:** decision, urgency (Immediate / High / Normal / Not Required), date and time, pump hours, litres,
water-stress probability (92% at or below the soil's wilting point, falling as moisture rises), yield-loss risk,
and the list of reasons shown on the card.

**Worked example (from the live site):** Grand Growth plot, 2.8 acres, black soil, 27.3% moisture, 10% rain
probability. 27.3% is below 36%, so the decision is *irrigate tomorrow at 06:00*: 2.0 × 1.25 × 1.0 × 1.15 = **2.9 h**,
and 2.8 × 2.9 × 2,200 = **17,864 L**. Gemini then writes that as two sentences in the farmer's language and must
repeat the 2.9 hours, or the template is used instead.

## Tech stack

- **Frontend:** React 18, Vite, Tailwind CSS, React Router (code-split routes), Recharts, React Leaflet, Vitest +
  Testing Library
- **Backend:** Node.js 22, Express, Mongoose, JWT, zod validation, `@google/genai` (Gemini), `fast-xml-parser`
  (news), Node's test runner with supertest and mongodb-memory-server
- **Hosting:** Vercel (static frontend + one serverless function for the API), MongoDB Atlas M0

## Run it locally

Prerequisite: Node.js 22.

```bash
git clone <this repo> cane-advisory && cd cane-advisory

cd backend && npm install
npm run dev          # API on http://localhost:5000
```

Without a `MONGO_URI` (or if local MongoDB isn't running), the API starts an in-memory database and seeds the demo
data automatically. Copy `backend/.env.example` to `backend/.env` to configure it; add `GEMINI_API_KEY` there to
get Gemini advisories (free key from [Google AI Studio](https://aistudio.google.com/)), otherwise the template
fallback is used.

```bash
cd ../frontend && npm install
npm run dev          # http://localhost:5173 (proxies /api to :5000)
```

### Tests

```bash
cd backend && npm test     # engine, Gemini layer (mocked), news parser, analytics, API tests
cd frontend && npm test    # components: login, route guards, advisory, news, analytics, pages
```

The first backend run downloads a MongoDB binary for `mongodb-memory-server` (about 70 MB). No test calls Gemini or
Google News: both are replaced with fakes.

## Demo accounts

| Role | Email | Password |
|---|---|---|
| Farmer | `farmer@example.com` | `Farmer@123` |
| Admin | `admin@example.com` | `Admin@123` |

These are public demo accounts on demo data. The login page has one-click buttons for both.

## API overview

Auth, farm, plot, recommendation-generation and chat bodies are validated (invalid input returns `400` with
`{ errors: [{ field, message }] }`); the other write endpoints are not yet. Farmers can only access their own farms,
plots, recommendations, chats, sensor readings, irrigation logs and alerts (`403`/`404` otherwise).

| Area | Endpoints |
|---|---|
| Health and news (public) | `GET /api/health` · `GET /api/news` |
| Auth | `POST /api/auth/register` · `POST /api/auth/login` · `GET /api/auth/me` |
| Farms and plots | `GET/POST /api/farms` · `GET/PUT/DELETE /api/farms/:id` · same for `/api/plots` |
| Recommendations | `POST /api/recommendations/generate` `{ plotId, language? }` · `GET /api/recommendations[/:plotId]` · `PUT /api/recommendations/:id/accept` · `PUT …/reject` |
| Assistant | `POST /api/assistant/chat` `{ message, language?, plotId? }` · `GET /api/assistant/history` |
| Sensors, weather, irrigation, alerts | `/api/sensors/:plotId[/latest|/history]` · `/api/weather` · `/api/irrigation` · `/api/alerts` |
| Stats | `GET /api/stats/farmer` · `GET /api/stats/analytics` · `GET /api/stats/admin` (admin) |

## Environment variables

| Name | Required | Purpose |
|---|---|---|
| `MONGO_URI` | in production | MongoDB connection string |
| `JWT_SECRET` | in production | Signs login tokens. The API refuses to start in production without it |
| `JWT_EXPIRE` | no | Token lifetime, default `7d` |
| `GEMINI_API_KEY` | no | Enables Gemini advisories and chat; without it the template fallback is used |
| `GEMINI_MODEL` | no | Main model, default `gemini-3.5-flash-lite` |
| `GEMINI_FALLBACK_MODELS` | no | Comma-separated models tried next, default `gemini-3.5-flash`; after them, usable models are discovered for the key |
| `GEMINI_TIMEOUT_MS` | no | Total time budget for Gemini per request, default `15000` |

## Project history

Cane Advisory merges two earlier versions of this project: **SmartSugar** (the full-stack app: accounts, farms,
engine, map, alerts, tests) and the **Cane Advisory** prototype (dark design, Gemini advisory layer, multilingual
templates, news and analytics pages). The prototype's mock news and analytics were replaced with real data in the merge.
