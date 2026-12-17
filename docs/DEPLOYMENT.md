# AAROGYA PULSE — Cloudflare deployment and secure setup

## Architecture
- React/Vite static application served by Cloudflare Workers static assets.
- Cloudflare Worker API with D1 persistence and Workers AI.
- Cloudflare Access protects the app; the Worker independently validates the `Cf-Access-Jwt-Assertion` RS256 signature, issuer, audience and expiry.
- D1 clinic memberships enforce role checks and clinic-level patient isolation.
- OCR is transient: uploaded image/page data is sent to Workers AI and extracted text is returned; this MVP does not persist the uploaded file or OCR output.
- Browser speech recognition and speech synthesis provide Kannada/Hindi voice controls when the browser/device supports those locales.

## 1. Prerequisites
- Node.js 20+
- Cloudflare account with Workers, D1 and Workers AI enabled
- Wrangler CLI authenticated with `npx wrangler login`

## 2. Install and verify
```bash
npm install
npm run typecheck
npm run build
```

## 3. Create and bind D1
```bash
npx wrangler d1 create aarogya-pulse-db
``
The D1 database ID is already configured in `wrangler.jsonc` for this deployment. Confirm it matches the database shown in your Cloudflare dashboard. Do not commit API tokens or other secrets.

Apply schema and synthetic seed data:
```bash
npm run db:migrate:local
npm run db:migrate:remote
``
Migrations 0001–0003 create the application tables, demo records, clinic membership and ABDM linkage foundation.

## 4. Local demo
Create a local-only `.dev.vars` file (it is gitignored):
```dotenv
DEMO_MODE=true
``
Then:
```bash
npm run dev:worker
``
In a second terminal:
```bash
npm run dev
``
Open http://localhost:5173. Demo mode grants a synthetic demo administrator and is only for local synthetic-data demonstrations. Never enable it on a public deployment.

## 5. Configure Cloudflare Access before public deployment
1. Deploy or create the Worker hostname, then create a Cloudflare Access self-hosted application for that hostname.
2. Configure an identity provider and an allow policy for the clinic's authorised email identities.
3. Copy the Access team domain (for example, `https://your-team.cloudflareaccess.com`) and the application's audience tag.
4. Configure Worker environment variables/secrets:
```bash
npx wrangler secret put ACCESS_TEAM_DOMAIN
npx wrangler secret put ACCESS_AUD
``
Enter the team domain and audience tag when prompted. Do not set `DEMO_MODE=true` on the deployed Worker.
5. Create a clinic and bind an authorised user to a role. For the demo clinic:
```bash
npx wrangler d1 execute aarogya-pulse-db --remote --command="INSERT OR IGNORE INTO clinic_memberships (id,email,clinic_id,role,active) VALUES ('member-owner','owner@example.in','demo-clinic','clinic_admin',1);"
``
Replace the example email with an exact Access identity email. Available roles: `clinic_admin`, `clinician`, `receptionist`, `viewer`. For additional clinics, insert the clinic row first, then memberships. Do not expose patient data until the organisation has completed its access and privacy review.

The Worker validates Access JWTs itself; relying only on the presence of a header or on a tunnel is not sufficient.

## 6. Deploy
After the D1 ID, migrations, Access application and membership are configured:
```bash
npm run deploy
``
Then add/verify the custom domain in Cloudflare Workers & Pages → your Worker → Settings → Domains & Routes. Verify that the hostname is protected by Access and that unauthenticated API requests return HTTP 401.

## 7. AI services
The `AI` binding is configured in `wrangler.jsonc`.
- OCR: Workers AI Moondream vision model. Browser converts images/PDF pages to image pages; the demo processes up to three PDF pages.
- Health information: Workers AI text model. It is constrained to general education and must not diagnose, prescribe or calculate personal doses.
- Voice: browser Web Speech API. Hindi and Kannada recognition depend on the installed browser/device language pack and microphone permission. This is not guaranteed on every browser. Speech is not stored by this application.

AI usage is subject to Cloudflare model availability, plan limits and usage charges. Test OCR against a representative set of synthetic/consented documents and have a pharmacist/clinician verify every extracted field.

## 8. ABDM integration status and next steps
This repository includes:
- A local FHIR R4 Bundle preview for a clinic-scoped patient record.
- A clinic-level ABDM linkage table foundation.
- An ABDM readiness/status endpoint and configuration placeholders.

It does **not** yet connect to live ABHA, HIE-CM, HIP or HIU APIs. A real integration requires the organisation to register in the official ABDM sandbox, select the appropriate participant role, obtain sandbox credentials, implement the currently published API contracts/callbacks and consent flows, pass the ABDM test harness, and complete applicable certification before production credentials are issued. Do not send ABHA identifiers or health records to guessed endpoints. Official starting points:
- https://sandbox.abdm.gov.in/docs/apis
- https://sandbox.abdm.gov.in/docs/build_hip
- https://abdm.gov.in/

FHIR preview is not an ABDM transaction, consent artefact, ABHA link or certification.

## 8b. Public judge demo (`PUBLIC_DEMO`)
`wrangler.jsonc` sets `PUBLIC_DEMO=true` for hackathon judging. Without Cloudflare Access configured, visitors get a clinician role in the fictional `demo-clinic` only. The Worker caps the demo per day (100 new patients, 300 readings, 300 task actions, 300 AI questions, 150 document reads) using the audit log, and the UI shows a "fictional data only" banner. If Access is configured and a valid Access token is present, Access identities are used instead.

Set `PUBLIC_DEMO` to `"false"` after judging. Never use the public demo with real patient data.

## GitHub Actions secrets
The deploy workflow needs `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`. The token needs Workers Scripts Edit, D1 Edit and Workers AI Read on that account. Run the workflow manually with "preflight only" to check the token without deploying.

## 9. Production go-live checklist
- [ ] Cloudflare Access enabled and Worker JWT verification tested.
- [ ] Every clinician/receptionist/viewer mapped to an explicit clinic membership.
- [ ] Clinic tenant isolation tested with two clinics.
- [ ] DPDP Act and applicable health-data obligations reviewed by qualified counsel/DPO.
- [ ] Document processing notice/consent, retention and deletion policy approved.
- [ ] AI data processing terms, region, retention and vendor risk reviewed.
- [ ] Rate limiting, abuse controls, backups, monitoring and incident response configured.
- [ ] Independent penetration test and access-control review completed.
- [ ] Clinical thresholds, OCR output and AI language quality reviewed by qualified clinicians/pharmacists.
- [ ] ABDM sandbox integration, test harness and certification completed before production exchange.

## Scope limits
This is a hackathon MVP. It is not a certified medical device or ABDM-compliant production HMIS. Do not use real patient data until the go-live checklist is complete.
