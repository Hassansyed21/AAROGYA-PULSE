# AAROGYA PULSE

**From screening to action.**

AAROGYA PULSE is an India-focused clinical follow-up intelligence MVP for small clinics and primary healthcare teams. The initial workflow focuses on hypertension and diabetes monitoring using synthetic demo records.

## MVP capabilities
- Patient registry and longitudinal observations
- Explainable, configurable clinical flags (decision support, not diagnosis)
- Follow-up task tracking
- Dashboard prioritisation
- Cloudflare Workers + D1 deployment architecture

## Safety
This is a hackathon prototype, not a medical device or autonomous diagnostic system. Use synthetic data only until authentication, authorisation, privacy, clinical validation and operational safeguards have been implemented and reviewed. Every clinical flag requires qualified human review.

## Stack
React, TypeScript, Vite, Cloudflare Workers, D1, Wrangler.

## Local development
```bash
npm install
npm run dev
```

## Cloudflare deployment
1. Create a D1 database: `npx wrangler d1 create aarogya-pulse-db`
2. Put the returned database ID in `wrangler.jsonc`.
3. Apply migrations: `npm run db:migrate:remote`
4. Deploy: `npm run deploy`

See `docs/DEPLOYMENT.md` for full instructions.
