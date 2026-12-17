# AAROGYA PULSE

**From screening to action.** A follow-up command centre for small clinics in India, built for people living with high blood pressure and diabetes.

> Live demo: **https://aarogya-pulse.hsyed6712.workers.dev** · All patients in the demo are fictional.

## The problem
India screens millions of adults for blood pressure and sugar, but a screening only helps if someone follows up. In a small clinic, readings sit on paper, repeat visits get missed, and patients who speak Kannada or Hindi struggle to find trustworthy health information in their own language.

## What AAROGYA PULSE does
| Need | What the app does |
| --- | --- |
| Spot health risks early | Reads each patient's latest BP, fasting glucose and HbA1c and raises **explainable review flags** (urgent or review), with the reason in plain words. Flags are prompts for a clinician, never a diagnosis. |
| Act on them | A **follow-up worklist** shows what is overdue, what is due and who needs review first. Tasks can be created and closed in two clicks. |
| Health information people understand | **Ask AAROGYA**: a health-education assistant that answers in **Kannada, Hindi or English**, with voice input and read-aloud. It refuses to diagnose or prescribe and points to a doctor for red-flag symptoms. |
| Less typing | **Prescription and lab-report reading**: upload a photo or PDF (first 3 pages) and get a draft transcription for a clinician to check. Nothing is stored. |
| Ready for India's health stack | A **FHIR R4 bundle preview** per patient and an ABDM readiness layer, so records can later move through ABDM after sandbox certification. |

## Three-minute demo
1. Open the dashboard: four counters show patients, open follow-ups, overdue tasks and patients needing review.
2. Open **Ravi Kumar (AP-1001)**: his BP rose from 138/88 to 154/96 mmHg and fasting glucose from 122 to 148 mg/dL, so two review flags appear, each with its reason.
3. Open **Meena Reddy (AP-1002)**: 166/102 mmHg and HbA1c 8.1% give two flags, and her follow-up is marked urgent at the top of the worklist.
4. Record a new reading, create a follow-up task, then mark one complete and watch the counters update.
5. In **Ask AAROGYA**, pick Kannada and ask "ಮಧುಮೇಹ ಇರುವವರು ಯಾವ ಆಹಾರ ತಿನ್ನಬೇಕು?" (what should people with diabetes eat?). Tap the speaker to hear the answer.
6. Upload a sample prescription image to see the draft transcription, then open **FHIR preview** on any patient.

More detail in [docs/DEMO_SCRIPT.md](docs/DEMO_SCRIPT.md).

## How it works
```
Browser (React + Vite, Web Speech API, PDF.js)
        │  /api/*
        ▼
Cloudflare Worker ──► D1 (patients, observations, follow-ups, audit log)
        │
        └──────────► Workers AI
                      • GLM-4.7 Flash: health education in kn / hi / en
                      • Moondream: prescription and lab-report transcription
```
- **Rule engine, not a black box.** Review flags come from fixed thresholds (BP ≥140/90 review, ≥180/120 urgent; fasting glucose ≥126 mg/dL; HbA1c ≥6.5%). Every flag shows its reason.
- **Clinic isolation and roles.** Every query is scoped to a clinic. Roles (clinic admin, clinician, receptionist, viewer) decide who can write what. Production sign-in uses Cloudflare Access, and the Worker checks the token's signature itself.
- **Audit trail.** Patient, reading, task, AI and document actions are logged with who did them.

## Safety boundaries
- Not a medical device and not a diagnosis tool. Flags and AI answers are prompts for a qualified clinician.
- The AI assistant gives general education only. It never diagnoses, prescribes or calculates doses, and it sends red-flag symptoms to urgent care.
- Document transcriptions are drafts that a clinician or pharmacist must verify. Uploaded files are not stored.
- The public demo uses fictional patients only and has daily limits on writes and AI calls.

## Run it locally
```bash
npm install
cp .dev.vars.example .dev.vars
npm run db:migrate:local
npm run dev:worker   # API on Wrangler
npm run dev          # in a second terminal, then open http://localhost:5173
```

## Deploy
See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md). The GitHub Action deploys `main` to Cloudflare Workers. It needs two repository secrets: `CLOUDFLARE_API_TOKEN` (Workers Scripts Edit, D1 Edit, Workers AI) and `CLOUDFLARE_ACCOUNT_ID`.

`PUBLIC_DEMO=true` in `wrangler.jsonc` opens the fictional demo clinic without a login for judging. Turn it off before any real patient data is used, and configure Cloudflare Access instead.

## Roadmap
1. ABDM sandbox: ABHA linking and consent-based record sharing.
2. SMS and WhatsApp follow-up reminders in the patient's language.
3. ASHA-worker mode for door-to-door screening that syncs to the clinic.
4. More conditions, such as anaemia in pregnancy and TB treatment adherence.
5. Clinical validation with a partner clinic before real patient use.

## Stack
React, TypeScript, Vite, Cloudflare Workers, D1, Workers AI, PDF.js, Web Speech API.

## Security
Read [SECURITY.md](SECURITY.md). Never commit credentials or real patient records.
