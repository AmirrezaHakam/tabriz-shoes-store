# Security Policy

## Supported Versions

Security fixes are applied to the current default branch.

## Reporting a Vulnerability

Please report suspected vulnerabilities privately through the repository's GitHub Security Advisory feature. Do not open a public issue for security problems. Include a clear description, reproduction steps, and impact where possible.

## Handling Sensitive Data

- Never commit `.env`, `.env.local`, or other `.env*` files.
- Never commit payment keys, API credentials, admin credentials, or session secrets.
- Never commit real customer data, phone numbers, order details, or reservation records.
- Use placeholders in documentation, screenshots, and issue reports.
- If a secret is accidentally exposed, revoke and rotate it immediately before cleaning up history.

## Operational Notes

- Admin authentication requires server-side environment variables and refuses to create sessions when they are missing.
- Review screenshots and logs for personal or customer information before sharing them publicly.
