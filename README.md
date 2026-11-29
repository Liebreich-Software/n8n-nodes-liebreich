# n8n-nodes-liebreich

Official **Liebreich Software** nodes for [n8n](https://n8n.io) — pay-per-event KYB, compliance, security and procurement intelligence for the EU/DACH market, powered by the [Apify](https://apify.com/liebreich-software) platform.

Every node execution calls the official Liebreich Software actors through the Apify REST API (`run-sync-get-dataset-items`) and streams the resulting dataset items straight into your workflow.

- 🌐 Website: <https://liebreichsoftware.com>
- 🧩 Integrations: <https://liebreichsoftware.com/integrations.html>
- 🛒 Apify Store: <https://apify.com/liebreich-software>
- 📦 Actor docs: <https://apify.com/liebreich-software>

## Features

- **8 built-in operations** in a single `Liebreich Pulse` node (part of our **9/9 live Apify Store actor portfolio**, alongside **[PrivacyGuard GDPR/Cookie/Fonts Scanner](https://apify.com/liebreich-software/privacyguard-gdpr-cookie-fonts-auditor)** available via Apify HTTP / MCP / Python SDK)
- **`usableAsTool: true`** — n8n AI Agents can invoke every operation as a native tool
- **Pay-Per-Event pricing** — you only pay for delivered items ($0.002–$0.15 per result)
- **Budget guardrails** — optional `maxTotalChargeUsd` hard cap per run
- **Header-based auth** — the Apify token is sent as `Authorization: Bearer …` header, never as a URL query parameter (no token leakage into proxy/server logs)
- **DSGVO-friendly** — EU-hosted actors, structured output, no scraping of personal data beyond public business registers
- Zero runtime dependencies — ships pure compiled JS, peer-depends only on `n8n-workflow`

## Installation

### n8n Cloud / Self-Hosted (npm)

```bash
# inside your n8n container / host
npm install n8n-nodes-liebreich
# or for self-hosted:
npm install n8n-nodes-liebreich --prefix /usr/local/lib/node_modules/n8n
```

Then restart n8n. The node **Liebreich Pulse** appears under *Transform* nodes.

### n8n Community Nodes (UI)

In n8n: **Settings → Community Nodes → Install** → enter `n8n-nodes-liebreich`.

> ⚠️ Community nodes execute custom code — only install packages you trust. This package is published by Liebreich Software and contains no telemetry.

## Credentials

Create a credential of type **Liebreich Software (Apify API Token)**:

| Field | Description |
| --- | --- |
| `apiToken` | Your Apify API token (`apify_api_…`) from <https://console.apify.com/settings/integrations> |
| `baseUrl` | Apify API base URL, default `https://api.apify.com/v2` |

The credential is verified on save via `GET /users/me`. The token is transmitted exclusively in the `Authorization: Bearer` header.

## Operations & pricing

| Operation | Actor | Price per item |
| --- | --- | --- |
| Audit Supplier NIS2/DORA KYB Dossier | [`vendorpulse-nis2-dora-supplier-kyb-audit`](https://apify.com/liebreich-software/vendorpulse-nis2-dora-supplier-kyb-audit) | $0.15 / dossier |
| Extract DACH Impressum, CEO & Handelsregister | [`imprintpulse-dach-impressum-extractor`](https://apify.com/liebreich-software/imprintpulse-dach-impressum-extractor) | $0.015 / domain |
| Verify EU VIES VAT & GLEIF LEI | [`vatpulse-eu-vies-vat-lei-kyb-verifier`](https://apify.com/liebreich-software/vatpulse-eu-vies-vat-lei-kyb-verifier) | $0.01 / entity |
| Enrich CVEs with CISA KEV, EPSS & NVD | [`secpulse-cve-epss-cisa-kev-enricher`](https://apify.com/liebreich-software/secpulse-cve-epss-cisa-kev-enricher) | $0.008 / CVE |
| Audit Website Accessibility WCAG 2.2 AA & EU BFSG | [`barrierpulse-wcag-bfsg-accessibility-auditor`](https://apify.com/liebreich-software/barrierpulse-wcag-bfsg-accessibility-auditor) | $0.02 / page |
| Audit Domain Cyber, DNS, TLS & Spoofing Posture | [`domaintrust-b2b-security-rdap-mcp`](https://apify.com/liebreich-software/domaintrust-b2b-security-rdap-mcp) | $0.015 / domain |
| Monitor EU TED & German Public Tenders | [`tenderpulse-eu-dach-procurement-ai`](https://apify.com/liebreich-software/tenderpulse-eu-dach-procurement-ai) | $0.04 / tender |
| Extract Verified B2B Hiring & Tech-Stack Signals | [`atspulse-multi-ats-hiring-signals`](https://apify.com/liebreich-software/atspulse-multi-ats-hiring-signals) | $0.002 / job · $0.01 / signal |
| *(Portfolio Actor #9 — via Apify API / MCP / Python SDK)* Audit GDPR, Pre-Consent Cookies & Google Fonts | [`privacyguard-gdpr-cookie-fonts-auditor`](https://apify.com/liebreich-software/privacyguard-gdpr-cookie-fonts-auditor) | $0.02 / URL |

### Common options (all operations)

- **Actor memory** — `256 MB` or `512 MB`
- **Actor run timeout (seconds)** — `30–300`, default `120`
- **Max total charge (USD)** — optional hard budget cap; the Apify API aborts the run once Pay-Per-Event charges exceed the cap. `0` = uncapped.

### Per-operation parameters

All list inputs accept comma- or newline-separated values, or a JSON array when used with n8n expressions (e.g. `={{ $json.domains }}`).

- **vendorPulse**: `vendors`, `verifyEuVatVies` (default on), `lookupGleifLei` (default on), `exportAuditArtifacts` (default on)
- **imprintPulse**: `domains`, `verifyVatVies` (default off), `maxPagesPerDomain` (default 4)
- **vatPulse**: `queries` (VAT IDs, 20-char LEIs or `VAT|Company Name`), `fuzzySearchLeiByName` (default on)
- **secPulse**: `cveIds`, `cisaKevRecentDays` (default 0 = full catalog), `cisaKevVendorFilter`, `includeNvdDetails` (default on), `includeEpss` (default on)
- **barrierPulse**: `urls`, `maxPagesPerSite` (default 3), `checkAccessibilityStatement` (default on)
- **domainTrust**: `domains`
- **tenderPulse**: `keywords`, `cpvCodes`, `countries` (default `DEU,AUT,CHE`), `lookbackDays` (default 7), `maxResults` (default 25)
- **atsPulse**: `companyTargets` (`provider:slug` or career URLs), `roleFilter`, `maxJobsPerCompany` (default 25)

## Example workflows

Import-ready workflows live in [`examples/`](examples/):

- [`nis2-quarterly-supplier-audit.workflow.json`](examples/nis2-quarterly-supplier-audit.workflow.json) — quarterly NIS2/DORA supplier KYB dossier run
- [`dach-lead-enrichment-impressum-vat.workflow.json`](examples/dach-lead-enrichment-impressum-vat.workflow.json) — DACH lead enrichment via Impressum + VIES VAT
- [`daily-cisa-kev-epss-jira-triage.workflow.json`](examples/daily-cisa-kev-epss-jira-triage.workflow.json) — daily CISA KEV/EPSS CVE triage into Jira

## AI Agent usage

Because the node sets `usableAsTool`, an n8n **AI Agent** can call any of the 8 operations as a tool. Example system prompt:

> "Use the Liebreich Pulse tool to verify the VAT ID and LEI of the company the user provides, then summarize the KYB risk."

## Error handling

- Missing/invalid inputs raise a `NodeOperationError` with the failing `itemIndex`.
- Enable **Continue On Fail** on the node (or `continueOnFail()` in Code nodes) to receive `{ "error": "…" }` items instead of aborting the run.
- Every returned dataset item is mapped with `pairedItem: { item: <index> }`, so downstream nodes keep correct lineage.

## Development

```bash
npm install
npm run build   # tsc + asset copy -> dist/
npm test        # vitest run
npm pack --dry-run
```

## Support & license

MIT © 2026 Liebreich Software — <https://liebreichsoftware.com>
Questions: <https://liebreichsoftware.com/support.html>
