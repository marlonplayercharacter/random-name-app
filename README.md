# Random Name Draw — free Cloudflare deployment

A single-page app with a Cloudflare Worker API and D1 database. Names are claimed once, globally. A browser's local visitor ID makes repeat visits return its same name. The assignment uses one atomic SQLite insert-select statement and a unique constraint, so simultaneous draws cannot claim the same name.

## Deploy (no local coding required)
1. Sign up/log in at https://dash.cloudflare.com/ and open **Workers & Pages**.
2. Create a D1 database: **Storage & databases → D1 → Create database**. Name it `random-name-draw-db`.
3. In the database's console, run the contents of `schema.sql`.
4. Replace `REPLACE_WITH_DATABASE_ID` in `wrangler.toml` with the database ID shown in the D1 page.
5. Put this project in a GitHub repository (upload the files from this folder). In Cloudflare **Workers & Pages**, choose **Create application → Connect to Git**, select the repository, and deploy. If the dashboard build settings ask: no build command; assets directory is the project root; entrypoint is `src/index.js`.
6. In Worker **Settings → Variables and Secrets**, add `ADMIN_KEY` as a secret with a long random password. Redeploy if prompted.
7. Open the deployed URL. Click **Draw my name** to test. In **Admin: add names**, paste names one per line and use the admin secret.

If the Git integration's setup UI differs, use the Wrangler CLI route below..

## Wrangler CLI (alternative)
Install Node.js, then in this directory:
```bash
npm install -g wrangler
wrangler login
wrangler d1 create random-name-draw-db
# Copy the returned database_id into wrangler.toml
wrangler d1 execute random-name-draw-db --remote --file=schema.sql
wrangler secret put ADMIN_KEY
wrangler deploy
```

## Behavior / limitations
- First click assigns a random name and permanently reserves it for that browser's local visitor ID.
- A returning browser (same local storage) sees the same assignment; clearing storage, switching browsers/devices, or incognito creates a new visitor ID. If you need real identity across devices, add login/authentication.
- Admin name insertion is deduplicated (case-sensitive exact duplicates).
- Names are never released/recycled by this basic version. Admin secret protects adding names; there is no public listing or admin reset UI.
- Cloudflare Workers and D1 have free-tier quotas. This is intended for small/medium casual use; check current limits in Cloudflare's dashboard.
