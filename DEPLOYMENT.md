# Deploying Cane Advisory (Vercel + MongoDB Atlas, free tiers)

The repo already contains a `vercel.json`: the React app is built from `frontend/` and every `/api/*`
request is served by the Express app through `api/index.js`.

## 1. Create the database (MongoDB Atlas)

1. Create a free **M0** cluster at <https://www.mongodb.com/atlas>.
2. Add a database user with a generated password and **readWrite on the `cane_advisory` database only** (not Atlas admin).
3. Under **Network Access**, allow `0.0.0.0/0`. Vercel does not use fixed IP addresses.
4. Copy the connection string: `mongodb+srv://<user>:<password>@<cluster>.mongodb.net/cane_advisory`.

## 2. Seed the demo data (once)

Run this from your own machine, pointing at Atlas:

```bash
cd backend
npm install
MONGO_URI="mongodb+srv://..." npm run seed
```

> **Warning**: the seed script deletes every collection before inserting demo data. Run it against a
> fresh demo database only, never against data you want to keep.

Without seeding, the demo logins in the README will not work, because production mode does not start an
embedded database.

## 3. Deploy to Vercel

1. Import the GitHub repo at <https://vercel.com/new>. Leave the root directory as the repo root.
2. Add these environment variables:

   | Name | Value |
   |---|---|
   | `MONGO_URI` | your Atlas connection string |
   | `JWT_SECRET` | a long random string (for example `openssl rand -hex 32`) |
   | `JWT_EXPIRE` | `7d` |
   | `GEMINI_API_KEY` | optional: a Google AI Studio key (free tier). Without it, advisories use the built-in templates |

   **Do not set `NODE_ENV` in Vercel.** Vercel applies env vars to the build too, and with `NODE_ENV=production`
   `npm install` skips devDependencies, so the frontend build fails with `vite: command not found`. It isn't needed:
   the code detects Vercel through the `VERCEL` variable, and Vercel sets `NODE_ENV=production` at runtime itself.

   The variable is `MONGO_URI` (not `MONGODB_URI`). If it is missing, the API falls back to `localhost` and every
   request fails. `JWT_SECRET` is required: on Vercel or with `NODE_ENV=production`, the API refuses to start without
   it, so tokens are never signed with a default value. `JWT_EXPIRE` defaults to `7d` if unset.

   The serverless function installs its packages from the **root** `package.json`, not `backend/package.json`.
   A backend test fails if a backend runtime dependency is missing from the root.

3. Under **Settings → Functions**, set the function region to the one closest to your Atlas cluster (this project
   uses Mumbai, `bom1`, for an Atlas cluster in `ap-south-1`). Otherwise every DB query crosses continents.
4. Deploy, then open the deployment URL and sign in with a demo account from the README.

## 4. After it is live

- Add the live URL near the top of `README.md`, and in the repo's **About → Website** field.
- Test each demo login once yourself.

## Known limits on this setup

- **Live sensor ticker**: the simulator runs on a long-lived Node process. Vercel functions are
  short-lived, so on Vercel the readings come from the seeded 7-day history and do not update by
  themselves. To get live readings, host the backend on a service that keeps a process running (Render
  or Railway) and set `VITE_API_URL` for the frontend to that backend's URL.
- **Cold starts**: the first request after a quiet period can take a few seconds.
- **Gemini free tier**: requests are rate-limited. When the limit is reached, advisories and chat fall back to the
  built-in templates and are labelled "Rule-based fallback"; the irrigation numbers are unaffected.
- **News**: headlines come from Google News RSS, cached 30 minutes in the function and at Vercel's CDN.
