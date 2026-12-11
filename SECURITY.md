# Security policy

## Current security posture
AAROGYA PULSE is an early-stage hackathon MVP. It must use synthetic records until a qualified security/privacy review and clinical validation are complete.

## Implemented controls
- Cloudflare Access JWT signature, issuer, audience and expiry validation at the Worker.
- Role checks for patient registration, clinical observations and follow-up writes.
- Clinic ID scoping on patient, observation and task API queries.
- No public API access when Access is unconfigured; local demo bypass is opt-in through ignored `.dev.vars`.
- OCR file/page content is processed in memory and not stored by this application.
- AI responses are general health education, not diagnosis or prescribing.
- Audit events record actor email and high-level actions.

## Remaining controls before real patient data
- Independent threat model and penetration test.
- Rate limiting and abuse controls at Cloudflare edge.
- Backup/restore drills, monitoring, alerting and incident response.
- Formal consent, privacy notice, retention/deletion and data-subject request workflows.
- Review of Cloudflare AI data-processing terms, retention, region and vendor risks.
- Formal clinical validation and medical/pharmacy governance.
- ABDM sandbox implementation and certification, if ABDM exchange is required.

## Never submit to public issues
Patient names, ABHA numbers, phone numbers, medical records, access tokens, API keys, passwords or other confidential information.

## Reporting
Report suspected vulnerabilities privately to the repository owner. Do not publish exploit details or patient data.
