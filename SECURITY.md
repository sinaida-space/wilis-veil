# Security Policy

## Scope

*Wili’s Veil* (`https://wilis-veil.sinaida.eu/`) is a static web application served via Cloudflare Workers Static Assets with no user accounts, no backend database, and no server-side personal data storage.

Security issues in scope include:

- Content-Security-Policy (CSP) bypasses or XSS vulnerabilities in client-side scripts
- Clickjacking, frame-injection, or origin/header misconfigurations (`_headers`, `worker.js`)
- Supply-chain or dependency vulnerabilities in development/QA tooling (`tools/qa`)

## Reporting a Vulnerability

Please report security issues **privately** rather than opening a public GitHub issue:

1. **GitHub Private Vulnerability Reporting:** Use the **Security → Advisories → Report a vulnerability** form in this repository (`https://github.com/sinaida-space/wilis-veil/security/advisories/new`).
2. **Direct email:** `sinaida.studio [at] gmail.com` (replace `[at]` with `@`) with the subject line `[Security] Wili’s Veil`.

Please include a clear description of the issue, steps to reproduce, and affected URLs or files.

## Response Timeline

- Acknowledgement: within 5 business days.
- Assessment and remediation plan: within 14 days for confirmed issues.
- Coordinated disclosure: once a fix is deployed to `wilis-veil.sinaida.eu`.
