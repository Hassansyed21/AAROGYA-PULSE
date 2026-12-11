# Security policy

## Current status
AAROGYA PULSE is an early-stage hackathon prototype. It is not approved for production clinical use and must only be demonstrated with synthetic records.

## Do not submit
- Real patient names, phone numbers or identifiers
- Medical records, laboratory reports or other health information
- API keys, passwords, access tokens or Cloudflare credentials

## Known security gaps
The current API does not yet implement application authentication, role-based authorisation, clinic/tenant isolation, consent management, production audit review, rate limiting or private report upload/download. Do not expose real patient data to this deployment.

## Before any real-world pilot
Complete a threat model, independent security review, access-control testing, privacy and legal review, data retention/deletion workflows, incident response plan, backup/restore testing and clinical validation. Confirm applicable Indian data-protection and health-sector requirements with qualified counsel and the deployment organisation.

## Reporting
Do not publish sensitive vulnerability details or patient information in public issues. Contact the repository owner privately through GitHub.
