# Deploying Loop & Logic

The server is one Node 22.18+ process with no runtime dependencies. It runs the TypeScript
sources directly. There are three supported ways to run it, and all three use the same
environment variables (see `.env.example`).

| Path | Entry | When |
| --- | --- | --- |
| Hostinger Node hosting behind Cloudflare (live site today) | `server.cjs` (LiteSpeed `lsnode` loads it with `require()`) | Production as it runs now |
| Render (`render.yaml`) | `npm start` | Preview deploys and fallback hosting |
| Docker (`Dockerfile`) | `node src/server/index.ts` | Any container host; several instances |

Nothing here deploys on its own. Every deploy is a manual, approved step.

## Hostinger + Cloudflare (current production)

1. Set the app's entry file to `server.cjs` and the Node version to 22.18 or newer.
2. Put secrets in Hostinger's environment settings, never in Git.
3. Set `TRUST_CLOUDFLARE=true` only if **all** traffic reaches the server through Cloudflare. Then rate limits use Cloudflare's visitor address. Otherwise leave it unset.
4. Set `SITE_URL=https://loopnlogic.com` for canonical links and the sitemap.
5. Cloudflare: cache static assets only (`/*.css`, `/*.js`, images). Never cache `/api/*`. HTML is versioned by the server on each deploy.

## Render

The `render.yaml` blueprint creates one web service in Singapore. Render asks for every value marked `sync: false`.

## Docker

```sh
docker build -t loop-logic .
docker run --env-file .env -p 8787:8787 loop-logic
```

- The image is built from `node:22.18-alpine` and runs as the unprivileged `node` user.
- It has a health check on `/api/health`.
- It includes the optional `data/` folder, if you built `data/embeddings/sections.json` or `data/bkt-params.json` before building the image.
- Checked on 2026-12-12: the image built and reported healthy locally (309 MB).

## Several instances (horizontal scale)

Before running more than one instance:

1. Apply `db/migrations/005_ai_core.sql` to a scratch or staging project first, then production (needs approval). Checked on 2026-12-12 on a local Postgres 16 with pgvector: the migration ran twice without errors, and 10 concurrent sessions each adding 50 to one counter ended at exactly 500.
2. Set `SHARED_COUNTERS=on`. AI allowances (per learner, per guest network, and the site-wide daily cap) and strict rate limits then live in Postgres (`ll_incr`), so every instance shares one count. If the function is missing, the server warns once and falls back to per-process counts.
3. For hybrid retrieval, either ship `data/embeddings/sections.json` in the image, or load the vectors into pgvector:
   - Run `npm run embeddings -- --pgvector` (costs embedding calls, so it needs approval).
   - Then set `VECTOR_STORE=pgvector` and `EMBEDDING_COUNT=<n>`.
4. The general per-IP limit (600 requests per 5 minutes) stays per instance. That is intentional, because it is a flood guard, not a quota.
5. Answer caches and sessions already live in the database.

## Load test

`loadtest/k6-learners.js` simulates learners who browse topics, search and ask questions. Run it only against a local server or staging:

```sh
TRUSTED_PROXY_HOPS=1 PORT=8787 node src/server/index.ts      # AI keys unset: no model calls
K6_NO_USAGE_REPORT=true k6 run -e BASE=http://127.0.0.1:8787 -e VUS=50 loadtest/k6-learners.js
```

`loadtest/results/local-2026-12-12.json` is a local run: 50 users, in-memory store, no model calls. It only shows that the server code is not a bottleneck. It is not a production capacity number. Read its caveats before quoting anything.
