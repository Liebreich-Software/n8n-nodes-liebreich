# n8n-nodes-liebreich (`v1.1.3`)

Official **Liebreich Software** community nodes for [n8n](https://n8n.io) — deterministic **B2B Company Enrichment (Clearbit/Apollo alternative)**, **360° EU Website Compliance (GDPR/TDDDG + WCAG 2.2 AA / EAA / § 14 BFSG + DMARC/TLS)**, **NIS2 & EU DORA Supplier KYB**, [**XRechnung 3.0.2 / ZUGFeRD 2.3 (EN 16931 — `01.01.2027` mandate)**](https://liebreichsoftware.com/tools/de/xrechnung-zugferd-pruefen/), **EU VIES VAT & GLEIF LEI**, **CVE KEV/EPSS Triage**, and **Ed25519 Proof-Carrying Attestation Verification**.

### Two Nodes Included (`usableAsTool: true` for n8n AI Agents)
1. **`Liebreich Compliance & B2B API` (`LiebreichDirect` — NEW in `v1.1.0`, Zero Apify Required!):**
   - Calls [`https://liebreichsoftware.com/api/v1/health`](https://liebreichsoftware.com/api/v1/health) and the `/api/v1/` compliance endpoints directly across **11 operations** with **zero credentials required** to test on the public demo tier (`8 req/min`).
   - Unlock **120 req/min + unmasked B2B contacts & copy-paste HTML fixes** with an optional **`Liebreich Software Direct API`** credential: **[€19 Prepaid Dev/Agent Wallet (500 Pro calls = €0.038/call, never expires, zero subscription)](https://liebreichsoftware.com/pricing/?plan=agent-credits-19)** or **[€49/mo API Pro](https://liebreichsoftware.com/pricing/?plan=api-pro-49)**.
   - Ready-to-import workflow template: [`examples/b2b-enrichment-and-360-compliance-direct.json`](examples/b2b-enrichment-and-360-compliance-direct.json).
2. **`Liebreich Pulse` (`LiebreichPulse` — Apify Batch Mode):**
   - Calls our **11/11 public Pay-Per-Event Apify Store actors** through the Apify REST API (`run-sync-get-dataset-items`) for large cloud batch runs.

- 🌐 Website & Agent Hub: <https://liebreichsoftware.com/agents/>
- 🧩 Integrations & Pricing: <https://liebreichsoftware.com/pricing/>
- 🔐 Ed25519 Public Verifier: <https://liebreichsoftware.com/verify/>
- 🛒 Apify Store (11/11 Public): <https://apify.com/liebreich-software>

## Features

- **11 Direct REST API operations (`LiebreichDirect`)** — zero third-party account needed (`companyEnrich`, `website360`, `bfsgCheck`, `dsgvoCheck`, `nis2Supplier`, `domainAudit`, `impressumCheck`, `vatLeiCheck`, `cveTriage`, `erechnungCheck`, `verifyAttestation`)
- **8 Apify batch operations (`LiebreichPulse`)** — full backwards compatibility with `v1.0.0`
- **`usableAsTool: true`** on both nodes — n8n AI Agents invoke every tool natively
- **Ed25519 Proof-Carrying Attestations** — every compliance & enrichment response includes a tamper-evident Ed25519 signature verifiable against `/.well-known/jwks.json`
- **Header-based auth** — keys sent strictly via HTTP headers (`X-Liebreich-Api-Key` / `Authorization: Bearer`), never in URL query strings
- **Zero runtime dependencies** — pure compiled TypeScript, peer-depends only on `n8n-workflow`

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

- [`shop-abnahme-vorher-nachher-360-bfsg.json`](examples/shop-abnahme-vorher-nachher-360-bfsg.json) — **zero-dependency** German Shopify/Shopware/WooCommerce agency release check (before & after fix via standard HTTP Request + Code nodes)
- [`nis2-quarterly-supplier-audit.workflow.json`](examples/nis2-quarterly-supplier-audit.workflow.json) — quarterly NIS2/DORA supplier KYB dossier run
- [`dach-lead-enrichment-impressum-vat.workflow.json`](examples/dach-lead-enrichment-impressum-vat.workflow.json) — DACH lead enrichment via Impressum + VIES VAT
- [`daily-cisa-kev-epss-jira-triage.workflow.json`](examples/daily-cisa-kev-epss-jira-triage.workflow.json) — daily CISA KEV/EPSS CVE triage into Jira

### Shop-Abnahme vor & nach dem Fix (Zero-Dependency Workflow, DE)

[`examples/shop-abnahme-vorher-nachher-360-bfsg.json`](examples/shop-abnahme-vorher-nachher-360-bfsg.json) imports directly into any n8n instance using only built-in nodes (`Manual Trigger`, `Set`, `HTTP Request`, `Code`) — **no community node or extra npm package required**:

1. Calls `POST https://liebreichsoftware.com/api/v1/website-360-check` twice (before & after release) on a client-approved shop URL (`beforeUrl` / `afterUrl`; works on the public free tier at 8 req/min or with optional `X-API-Key` for 120 req/min).
2. Computes the score & visible top-finding delta (`behoben` / `offen` / `neu`) across all 4 pillars (DSGVO/§ 25 TDDDG, BFSG/WCAG 2.2 AA, § 5 DDG Impressum, Cyber/DNS/TLS) with an explicit **`Prüfung unvollständig`** guard when `coverage === "limited"`, `overallScore == null`, or any pillar is blocked/client-rendered.
3. Outputs a local, print-ready German HTML Abnahme-Protokoll (`json.htmlReport` & downloadable `binary.report`) — **zero auto-sending**, **no BFSG certification claim**, explicit **§ 1 / § 3 Abs. 3 BFSG** note, and optional link to the [250-page 360° audit (`199 €` final price per § 19 UStG)](https://liebreichsoftware.com/tools/de/audit-beauftragen/?paket=bundle-360-199&src=n8n-abnahme). Note the 5-minute API cache (`CACHE_TTL_SECONDS = 300`): compare two distinct URLs (e.g. old live vs. staging) or wait ≥ 5 minutes after deployment before running the second check on the same URL.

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

## KoSIT Validator Report (XRechnung 3.0.2), JetBrains IDEs & Atlassian Cloud

- **Free Online XRechnung & ZUGFeRD Validator + KoSIT Validator Report (`XRechnung 3.0.2`, Open-Source KoSIT Validator, 3 Runs · RAM-Only · Ed25519 Seal):** Validate XML/PDF directly in RAM or generate an Open-Source KoSIT v1.6.3 Validator report (**19 € final price per § 19 UStG, no VAT charged**, zero storage, 100% credited toward the 390 € 48h fix if `REJECTED`) -> [liebreichsoftware.com/tools/de/xrechnung-zugferd-pruefen/](https://liebreichsoftware.com/tools/de/xrechnung-zugferd-pruefen/) ([Direct 19 € Report Checkout](https://liebreichsoftware.com/tools/de/audit-beauftragen/?paket=kosit-pruefbericht-19))
- **Zero-Storage CI Release Gate (`<= 16 KB` metadata, `0` XML uploads):** [E-Rechnung Release Gate (`99 €` / `199 €` / month, final price per § 19 UStG)](https://liebreichsoftware.com/de/e-rechnung-release-gate/)
- **JetBrains Marketplace IDE Plugins (`v2027.2+` · 7 Live · 100% Offline, Zero Egress — IntelliJ / PhpStorm / WebStorm / Rider / PyCharm):**
  - [XRechnung Lite (#37588)](https://plugins.jetbrains.com/plugin/37588-xrechnung-3-0--zugferd-validator-lite) · [XRechnung Pro (#37131)](https://plugins.jetbrains.com/plugin/37131-xrechnung-3-0--zugferd-en-16931-live-validator) · [ZeroLeak Lite (#37739)](https://plugins.jetbrains.com/plugin/37739-zeroleak-secret--pii-guard-lite) · [ZeroLeak Pro (#37129)](https://plugins.jetbrains.com/plugin/37129-zeroleak-secret--pii-guard) · [BFSG Lite (#37740)](https://plugins.jetbrains.com/plugin/37740-bfsg--wcag-2-2-aa-guard-lite) · [BFSG Pro (#37130)](https://plugins.jetbrains.com/plugin/37130-bfsg--wcag-2-2-aa-live-guard) · [NIS2 & DORA (#37721)](https://plugins.jetbrains.com/plugin/37721-nis2--dora-live-compliance-guard) · [dbt Studio (#37929)](https://plugins.jetbrains.com/plugin/37929-dbt-studio) · [All 8 IDE Plugins](https://liebreichsoftware.com/apps/jetbrains/)
- **Atlassian `Runs on Atlassian` Suite — Connect EOS `31.01.2027` Ready (`19/19` Live Forge Apps · `19/19` No-Login Sandboxes · `20%` Partner Margin):**
  - [Connect EOS `31.01.2027` Migration Guide](https://liebreichsoftware.com/apps/connect-eos-2027-forge-migration/) · [20% DACH Partner Hub](https://liebreichsoftware.com/de/partner/atlassian/) · [A4 CISO/Admin Approval Sheet](https://liebreichsoftware.com/de/atlassian-freigabe/) · [VPAT 2.5](https://liebreichsoftware.com/trust/vpat/) · [Trust Center](https://liebreichsoftware.com/trust/) · [DORA Resilience Copilot](https://liebreichsoftware.com/apps/dora-resilience/)
- **48h ERP E-Invoice Export Fix Pack:** [€390 final price (§ 19 UStG, no VAT charged)](https://liebreichsoftware.com/de/e-rechnung-48h-fix/)

## Support & license

MIT © 2026 Liebreich Software — <https://liebreichsoftware.com>
Questions: <https://liebreichsoftware.com/support.html>
