# AAROGYA PULSE

**From screening to action.**

AAROGYA PULSE is an India-focused primary-care follow-up platform for small clinics, with an initial focus on hypertension and diabetes continuity of care.

## Capabilities
- Clinic-scoped patient registry, observations and follow-up worklist.
- Explainable clinical review flags (not diagnoses).
- Cloudflare Access JWT verification, role-based API permissions and D1 clinic isolation.
- AI health-information assistant in Kannada, Hindi and English.
- Prescription/lab-report OCR for images and the first three pages of PDFs.
- Browser speech input/output where device language support is available.
- FHIR R4 Bundle preview and an ABDM sandbox integration readiness layer.
- Cloudflare Workers, D1 and Workers AI deployment.

## Important safety boundary
This is a hackathon MVP, not a certified medical device, production HMIS or ABDM-certified application. AI answers are general education only. OCR text is an unverified draft. A qualified clinician/pharmacist must verify all clinical content. Use synthetic records until privacy, security, clinical and legal reviews are complete.

## Stack
React, TypeScript, Vite, Cloudflare Workers, D1, Workers AI, PDF.js.

## Quick start
```bash
npm install
cp .dev.vars.example .dev.vars
npm run db:migrate:local
npm run dev:worker
```
In another terminal run `npm run dev` and open http://localhost:5173. Local demo mode is for synthetic data only.

## Deploy
See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md). Public deployment requires a D1 database ID and Cloudflare Access configuration. Never deploy with `DEMO_MODE=true`.

## Security
Read [SECURITY.md](SECURITY.md). Never commit credentials or real patient records.
