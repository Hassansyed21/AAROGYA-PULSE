# Cloudflare deployment

## Prerequisites
- Node.js 20 or newer
- A Cloudflare account
- Wrangler authenticated with `npx wrangler login`

## 1. Install and check
```bash
npm install
npm run typecheck
npm run build
```

## 2. Create D1
```bash
npx wrangler d1 create aarogya-pulse-db
``
Copy the returned database ID into `wrangler.jsonc`, replacing `REPLACE_WITH_D1_DATABASE_ID`.

## 3. Apply migrations
```bash
npm run db:migrate:local
npm run db:migrate:remote
``
The migrations seed clearly synthetic demonstration records. Do not seed real patient data.

## 4. Run locally
Open two terminals.

Terminal A — Cloudflare Worker and local D1:
```bash
npm run db:migrate:local
npm run dev:worker
``

Terminal B — Vite UI with API proxy:
```bash
npm run dev
``

Open http://localhost:5173. Vite proxies `/api` requests to the Worker on port 8787.

## 5. Deploy
```bash
npm run deploy
``

## 6. Custom domain
In Cloudflare Dashboard, open Workers & Pages → aarogya-pulse → Settings → Domains & Routes → Add Custom Domain. Use a domain you control and follow the DNS prompts.

## Production hardening required before real patient data
- Implement authentication and role-based authorisation for every API route.
- Add tenant isolation and clinic-level data boundaries.
- Add consent capture, retention/deletion workflows and auditable access.
- Configure private object storage and signed, short-lived upload/download URLs before storing reports.
- Add rate limiting, abuse protection, backups and monitoring.
- Complete privacy, legal, security and clinical validation review.
- Do not expose this prototype publicly with real health data.

## Current MVP exclusions
Report OCR, connected LLM explanations, voice input, real ABDM integration and production authentication are not implemented in this first build. They must be added and validated before being represented as product capabilities.
