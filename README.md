# n8n-nodes-liebreich (`v1.2.0`)

Official **Liebreich Software** community nodes for [n8n](https://n8n.io) — deterministic **B2B Company Enrichment (Clearbit/Apollo alternative)**, **360° EU Website Compliance (GDPR/TDDDG + WCAG 2.2 AA / EAA / § 14 BFSG + DMARC/TLS)**, **NIS2 & EU DORA Supplier KYB**, **EU CRA Art. 14 / ENISA EUVD Readiness**, [**XRechnung 3.0.2 & KoSIT v1.6.3 25er-Batch Auto-Repair**](https://liebreichsoftware.com/tools/de/xrechnung-zugferd-pruefen/), [**Kreditoren-Gate Incoming E-Rechnung & IBAN-Fraud Firewall**](https://liebreichsoftware.com/de/kreditoren-gate/), **EU VIES VAT & GLEIF LEI**, **CVE KEV/EPSS Triage**, and **Ed25519 Proof-Carrying Attestation Verification**.

### Two Nodes Included (`usableAsTool: true` for n8n AI Agents)
1. **`Liebreich Compliance & B2B API` (`LiebreichDirect` — `v1.2.0`: `16` Live Direct REST Endpoints, Zero Apify Required!):**
   - Calls the live Liebreich REST API (`/api/v1/*` at `https://liebreichsoftware.com/api/v1/health`) directly across **16 operations** with **zero credentials required** on the public preview tier (`8 req/min`).
   - **New in `v1.2.0` (`5` live 2027 endpoints):** `craEnisaCheck` (`POST /cra-enisa-check`), `erechnungBatch25Repair` (`POST /erechnung/batch25/validate-repair`), `kreditorenGateIngest` (`POST /kreditoren-gate/ingest/raw`), `kreditorenGateVerifySeal` (`POST /kreditoren-gate/verify-seal`), and `proLicensePubkey` (`GET /pro-license/pubkey`).
   - Unlock **120 req/min + unmasked B2B contacts & copy-paste fixes** with an optional **`Liebreich Software Direct API`** credential: **[€19 Prepaid Dev/Agent Wallet (2,000 Pro calls = €0.0095/call, never expires, zero subscription)](https://liebreichsoftware.com/pricing/?plan=agent-credits-19)** or **[€49/mo API Pro](https://liebreichsoftware.com/pricing/?plan=api-pro-49)**.
   - Ready-to-import workflow template: [`examples/b2b-enrichment-and-360-compliance-direct.json`](examples/b2b-enrichment-and-360-compliance-direct.json).
2. **`Liebreich Pulse` (`LiebreichPulse` — Apify Batch Mode):**
   - Calls our **12/12 live public Pay-Per-Event Apify Store actors** (`$0` start fee; `8` built-in operations in `LiebreichPulse` + remaining `4` incl. `XRechnung` & `PrivacyGuard` via HTTP Request / MCP) through the Apify REST API (`run-sync-get-dataset-items`) for large cloud batch runs.

- 🌐 Website & Agent Hub: <https://liebreichsoftware.com/agents/>
- 🧩 Integrations & Pricing: <https://liebreichsoftware.com/pricing/>
- 🔐 Ed25519 Public Verifier: <https://liebreichsoftware.com/verify/>
- ⚖️ Art. 28 GDPR DPA & TOMs: <https://liebreichsoftware.com/trust/dpa-toms/>
- 🛒 Apify Store (12/12 Public): <https://apify.com/liebreich-software>

## Features

- **16 Direct REST API operations (`LiebreichDirect`):**
  - **Core Enrichment & Security (11):** `companyEnrich`, `website360`, `bfsgCheck`, `dsgvoCheck`, `nis2Supplier`, `domainAudit`, `impressumCheck`, `vatLeiCheck`, `cveTriage`, `erechnungCheck`, `verifyAttestation`
  - **EU 2027 Compliance & AP Firewall (5 NEW in `v1.2.0`):** `craEnisaCheck` (ENISA EUVD + CISA KEV + EPSS, `< 32 KiB` CVE IDs only), `erechnungBatch25Repair` (KoSIT `v1.6.3` up to `25` invoices + deterministic Auto-Repair), `kreditorenGateIngest` (RAM-only KoSIT `v1.6.3` + IBAN-Fraud + GoBD Ed25519 seal), `kreditorenGateVerifySeal`, `proLicensePubkey` (live Ed25519 trust anchor `GET`)
- **8 Apify batch operations (`LiebreichPulse`)** — full backwards compatibility with `v1.0.0`
- **`usableAsTool: true`** on both nodes — n8n AI Agents invoke every tool natively
- **Ed25519 Proof-Carrying Attestations** — tamper-evident Ed25519 signatures verifiable against `/.well-known/jwks.json` and `/api/v1/pro-license/pubkey`
- **Header-based auth** — API keys sent strictly via HTTP headers (`X-API-Key` / `X-Liebreich-Api-Key` / `Authorization: Bearer`), never in URL query strings
- **Zero runtime dependencies** — pure compiled TypeScript, peer-depends only on `n8n-workflow`


## Ready-to-Import Workflow Templates (`templates/` — Apify `$0` Start Fee & Direct REST)

Import directly in n8n via **Workflows → Import from File** (zero hardcoded credentials; set `APIFY_TOKEN` via n8n Credentials or environment variable):

| Template | Nodes & Live Actors | Free Web Companion |
|---|---|---|
| [`templates/01-dach-kyb-impressum-vat-domain.json`](templates/01-dach-kyb-impressum-vat-domain.json) | `ImprintPulse` ([`a3fxiZ4ITFjt43mJp`](https://apify.com/liebreich-software/imprintpulse-dach-impressum-extractor)) + `VatPulse` ([`jMxedmeCLXLUsCV5z`](https://apify.com/liebreich-software/vatpulse-eu-vies-vat-lei-kyb-verifier)) + `DomainTrust` ([`Juy7IRQIEBxOpujbH`](https://apify.com/liebreich-software/domaintrust-b2b-security-rdap-mcp)) → normalized DACH KYB JSON | [B2B Enrichment Tool](https://liebreichsoftware.com/tools/b2b-company-enrichment/) |
| [`templates/02-xrechnung-zugferd-invoice-gate.json`](templates/02-xrechnung-zugferd-invoice-gate.json) | Incoming XML Webhook → `LiebreichDirect` (`erechnungCheck`) + optional disabled Apify bulk node ([`SvOZaVfn0xan5qBrL`](https://apify.com/liebreich-software/xrechnung-zugferd-en16931-validator)) → PASS/FAIL routing with `€19` batch & `€390` 48h-fix links (§ 19 UStG) | [Free KoSIT Validator](https://liebreichsoftware.com/tools/de/xrechnung-zugferd-pruefen/) |
| [`templates/03-weekly-bfsg-nis2-gdpr-monitor.json`](templates/03-weekly-bfsg-nis2-gdpr-monitor.json) | Weekly Schedule → `BarrierPulse` ([`I9inds8rM7Cb3SioQ`](https://apify.com/liebreich-software/barrierpulse-wcag-bfsg-accessibility-auditor)) + `VendorPulse` ([`L5BdAs2uBXRGEkodZ`](https://apify.com/liebreich-software/vendorpulse-nis2-dora-supplier-kyb-audit)) + `PrivacyGuard` ([`1ahaC5tomXwvmJn1D`](https://apify.com/liebreich-software/privacyguard-gdpr-cookie-fonts-auditor)) → consolidated compliance digest | [41 Live Compliance Tools](https://liebreichsoftware.com/tools/) |

## Installation

### n8n Cloud / Self-Hosted (npm)

```bash
# inside your n8n container / host
npm install n8n-nodes-liebreich
# or for self-hosted:
npm install n8n-nodes-liebreich --prefix /usr/local/lib/node_modules/n8n
```

Then restart n8n. Both **Liebreich Compliance & B2B API** and **Liebreich Pulse** appear under *Transform* nodes.

### n8n Community Nodes (UI)

In n8n: **Settings → Community Nodes → Install** → enter `n8n-nodes-liebreich`.

> ⚠️ Community nodes execute custom code — only install packages you trust. This package is published by Liebreich Software and contains no telemetry.

## Credentials

1. **Liebreich Software Direct API (Optional)** — used by `LiebreichDirect`:
   - Leave `apiKey` blank for the free public preview tier (`8 req/min`), or enter a `lb_live_...` / Kreditoren-Gate key for `120 req/min` and paid RAM-only batch/firewall operations. Verified on save via `GET /health`.
2. **Liebreich Software (Apify API Token)** — used by `LiebreichPulse`:
   - `apiToken`: Apify API token (`apify_api_…`) verified via `GET /users/me`, sent strictly in `Authorization: Bearer`.

## Zero-Egress EU 2027 Compliance Suite (Client-Side & GitHub Actions)

Sensitive payroll, bill-of-materials, supplier IBAN allowlists, and incident-response payloads **never need to leave your browser RAM or CI runner**. Alongside our REST endpoints above, Liebreich Software maintains a complete **Zero-Egress EU 2027 Compliance-as-Code** suite (`Apache-2.0` GitHub Actions + offline browser workbenches):

| Mandate (`2026/2027`) | Zero-Egress GitHub Action / CLI | Live Browser Workbench & Pro Offer (`§ 19 UStG` final price) |
| --- | --- | --- |
| **German Incoming E-Rechnung & IBAN Fraud (`01.01.2027`)** | [`kreditoren-gate-cli@v1`](https://github.com/Liebreich-Software/kreditoren-gate-cli) | [Kreditoren-Gate Managed Firewall (`79 / 249 €/Mo`)](https://liebreichsoftware.com/de/kreditoren-gate/) · [ZUGFeRD-Brücke v1.0.0 (`290 / 790 €`)](https://liebreichsoftware.com/de/zugferd-bruecke/) |
| **German Outgoing XRechnung 3.0.2 & KoSIT v1.6.3** | [`xrechnung-en16931-action@v1`](https://github.com/Liebreich-Software/xrechnung-en16931-action) | [Free KoSIT Validator](https://liebreichsoftware.com/tools/de/xrechnung-zugferd-pruefen/) · [25er-Batch + Auto-Repair (`19 €`)](https://liebreichsoftware.com/tools/de/audit-beauftragen/?paket=erechnung-batch25-19) · [48h ERP Fix (`390 €`)](https://liebreichsoftware.com/de/e-rechnung-48h-fix/) |
| **EU CBAM Definitive Regime (`2026–2028+`)** | [`eu-cbam-preflight-action@v1`](https://github.com/Liebreich-Software/eu-cbam-preflight-action) | [EU CBAM Certificate Validator (100% Browser RAM)](https://liebreichsoftware.com/tools/eu-cbam-certificate-validator/) |
| **EU Pay Transparency Directive (`2023/970`)** | [`eu-pay-transparency-audit-action@v1`](https://github.com/Liebreich-Software/eu-pay-transparency-audit-action) | [EU 5% Gender Pay Gap Auditor (0 PII Egress)](https://liebreichsoftware.com/tools/eu-pay-transparency-gap-audit/) |
| **EU Battery Passport (`18.02.2027`, EU 2023/1542)** | [`eu-battery-passport-ci-action@v1`](https://github.com/Liebreich-Software/eu-battery-passport-ci-action) | [EU Battery Passport QR & JSON-LD Generator](https://liebreichsoftware.com/tools/eu-battery-passport-generator/) |
| **EU CRA Art. 14 ENISA & CSAF 2.0 VEX** | [`eu-cra-art14-csaf-action@v1`](https://github.com/Liebreich-Software/eu-cra-art14-csaf-action) | [EU CRA Art. 14 Report Generator](https://liebreichsoftware.com/tools/eu-cra-art14-enisa-report/) · [SBOM & CRA Guard](https://liebreichsoftware.com/apps/sbom-cra-guard/) |
| **NIS2 / § 32 & § 38 BSIG Incident Drill & Board Training** | [`nis2-bsig32-drill-action@v1`](https://github.com/Liebreich-Software/nis2-bsig32-drill-action) | [§ 32 BSIG 24h Report Generator](https://liebreichsoftware.com/de/nis2-24h-bsi-meldung-generator/) · [§ 38 BSIG Board Training](https://liebreichsoftware.com/de/nis2-geschaeftsleiter-schulung-nachweis/) |
| **All-in-One 2027 Enterprise Template** | [`eu-compliance-as-code-2027-starter`](https://github.com/Liebreich-Software/eu-compliance-as-code-2027-starter) | [Integration Hub](https://liebreichsoftware.com/integrations.html) |

## Apify Batch Operations (`LiebreichPulse`)

| Operation | Actor |
| --- | --- |
| Audit Supplier NIS2/DORA KYB Dossier | [`vendorpulse-nis2-dora-supplier-kyb-audit`](https://apify.com/liebreich-software/vendorpulse-nis2-dora-supplier-kyb-audit) |
| Extract DACH Impressum, CEO & Handelsregister | [`imprintpulse-dach-impressum-extractor`](https://apify.com/liebreich-software/imprintpulse-dach-impressum-extractor) |
| Verify EU VIES VAT & GLEIF LEI | [`vatpulse-eu-vies-vat-lei-kyb-verifier`](https://apify.com/liebreich-software/vatpulse-eu-vies-vat-lei-kyb-verifier) |
| Enrich CVEs with CISA KEV, EPSS & NVD | [`secpulse-cve-epss-cisa-kev-enricher`](https://apify.com/liebreich-software/secpulse-cve-epss-cisa-kev-enricher) |
| Audit Website Accessibility WCAG 2.2 AA & EU BFSG | [`barrierpulse-wcag-bfsg-accessibility-auditor`](https://apify.com/liebreich-software/barrierpulse-wcag-bfsg-accessibility-auditor) |
| Audit Domain Cyber, DNS, TLS & Spoofing Posture | [`domaintrust-b2b-security-rdap-mcp`](https://apify.com/liebreich-software/domaintrust-b2b-security-rdap-mcp) |
| Monitor EU TED & German Public Tenders | [`tenderpulse-eu-dach-procurement-ai`](https://apify.com/liebreich-software/tenderpulse-eu-dach-procurement-ai) |
| Extract Verified B2B Hiring & Tech-Stack Signals | [`atspulse-multi-ats-hiring-signals`](https://apify.com/liebreich-software/atspulse-multi-ats-hiring-signals) |

## JetBrains IDE Plugins (`8` Live · Zero Egress) & Atlassian Forge (`19/19` Live)

- **JetBrains Marketplace IDE Plugins (`8` Live · 100% Offline, Zero Egress — IntelliJ / PhpStorm / WebStorm / Rider / PyCharm / DataGrip):**
  - [XRechnung 3.0 & ZUGFeRD Validator Lite (FREE · #37588)](https://plugins.jetbrains.com/plugin/37588-xrechnung-3-0--zugferd-validator-lite) · [XRechnung 3.0 Pro (#37131)](https://plugins.jetbrains.com/plugin/37131-xrechnung-3-0--zugferd-en-16931-live-validator) · [ZeroLeak Secret & PII Guard (#37129)](https://plugins.jetbrains.com/plugin/37129-zeroleak-secret--pii-guard) · [ZeroLeak Lite (#37739)](https://plugins.jetbrains.com/plugin/37739-zeroleak-secret--pii-guard-lite) · [BFSG & WCAG 2.2 AA Live Guard (#37130)](https://plugins.jetbrains.com/plugin/37130-bfsg--wcag-2-2-aa-live-guard) · [BFSG & WCAG Lite (#37740)](https://plugins.jetbrains.com/plugin/37740-bfsg--wcag-2-2-aa-guard-lite) · [NIS2 & DORA Live Guard (#37721)](https://plugins.jetbrains.com/plugin/37721-nis2--dora-live-compliance-guard) · [dbt Studio (#37929)](https://plugins.jetbrains.com/plugin/37929-dbt-studio) · [All 8 JetBrains Plugins](https://liebreichsoftware.com/apps/jetbrains/)
- **Atlassian `Runs on Atlassian` Suite — Connect EOS `31.01.2027` Ready (`19/19` Live Zero-Egress Forge Apps):**
  - [Atlassian Connect EOS (`31.01.2027`) Migration Hub](https://liebreichsoftware.com/atlassian-connect-eos-migration/) · [20% Atlassian Solution Partner Hub](https://liebreichsoftware.com/partners/) · [Steuerberater & Kanzlei Partner Hub](https://liebreichsoftware.com/de/kanzlei-partner/) · [Zero-Egress Trust Center](https://liebreichsoftware.com/trust/) · [DORA Resilience Copilot](https://liebreichsoftware.com/apps/dora-resilience/)

## Example workflows

Import-ready workflows live in [`examples/`](examples/):

- [`b2b-enrichment-and-360-compliance-direct.json`](examples/b2b-enrichment-and-360-compliance-direct.json) — Direct REST B2B enrichment & 360° compliance flow (zero Apify required)
- [`shop-abnahme-vorher-nachher-360-bfsg.json`](examples/shop-abnahme-vorher-nachher-360-bfsg.json) — **zero-dependency** German Shopify/Shopware/WooCommerce agency release check (before & after fix via standard HTTP Request + Code nodes)
- [`nis2-quarterly-supplier-audit.workflow.json`](examples/nis2-quarterly-supplier-audit.workflow.json) — quarterly NIS2/DORA supplier KYB dossier run
- [`dach-lead-enrichment-impressum-vat.workflow.json`](examples/dach-lead-enrichment-impressum-vat.workflow.json) — DACH lead enrichment via Impressum + VIES VAT
- [`daily-cisa-kev-epss-jira-triage.workflow.json`](examples/daily-cisa-kev-epss-jira-triage.workflow.json) — daily CISA KEV/EPSS CVE triage into Jira

### Shop-Abnahme vor & nach dem Fix (Zero-Dependency Workflow, DE)

[`examples/shop-abnahme-vorher-nachher-360-bfsg.json`](examples/shop-abnahme-vorher-nachher-360-bfsg.json) imports directly into any n8n instance using only built-in nodes (`Manual Trigger`, `Set`, `HTTP Request`, `Code`) — **no community node or extra npm package required**:

1. Calls `POST https://liebreichsoftware.com/api/v1/website-360-check` twice (before & after release) on a client-approved shop URL (`beforeUrl` / `afterUrl`; works on the public free tier at 8 req/min or with optional `X-API-Key` for 120 req/min).
2. Computes the score & visible top-finding delta (`behoben` / `offen` / `neu`) across all 4 pillars (DSGVO/§ 25 TDDDG, BFSG/WCAG 2.2 AA, § 5 DDG Impressum, Cyber/DNS/TLS) with an explicit **`Prüfung unvollständig`** guard when `coverage === "limited"`, `overallScore == null`, or any pillar is blocked/client-rendered.
3. Outputs a local, print-ready German HTML Abnahme-Protokoll (`json.htmlReport` & downloadable `binary.report`) — **zero auto-sending**, **no BFSG certification claim**, explicit **§ 1 / § 3 Abs. 3 BFSG** note, and optional link to the [250-page 360° audit (`199 €` final price per § 19 UStG)](https://liebreichsoftware.com/tools/de/audit-beauftragen/?paket=bundle-360-199&src=n8n-abnahme). Note the 5-minute API cache (`CACHE_TTL_SECONDS = 300`): compare two distinct URLs (e.g. old live vs. staging) or wait ≥ 5 minutes after deployment before running the second check on the same URL.

## Development

```bash
npm install
npm run lint    # tsc --noEmit
npm run build   # tsc + asset copy -> dist/
npm test        # vitest run
npm pack --dry-run
```

## Support & license

MIT © 2027 Liebreich Software — <https://liebreichsoftware.com>
Questions: <https://liebreichsoftware.com/support.html>

---

## Enterprise Security, Zero-Egress Trust Pack & B2B Partner Kit

- **Security & Disclosure Policy:** [SECURITY.md](SECURITY.md) (`support@liebreichsoftware.com` · `<= 24h` acknowledgment / `<= 72h` triage SLA)
- **Art. 28 GDPR AVV & Zero-Egress Security Pack (PDF):** [liebreich-zero-egress-security-avv-2027.pdf](https://liebreichsoftware.com/assets/docs/liebreich-zero-egress-security-avv-2027.pdf)
- **Enterprise CAIQ-Lite v4.0.3 Security Questionnaire (PDF):** [liebreich-enterprise-caiq-lite-2027.pdf](https://liebreichsoftware.com/assets/docs/liebreich-enterprise-caiq-lite-2027.pdf)
- **CycloneDX 1.5 Portfolio SBOM Index (JSON):** [liebreich-sbom-index-2027.json](https://liebreichsoftware.com/assets/docs/liebreich-sbom-index-2027.json)
- **B2B2B Agency, Steuerberater & ERP White-Label Partner Kit (PDF):** [liebreich-b2b2b-agency-api-partner-kit-2027.pdf](https://liebreichsoftware.com/assets/docs/liebreich-b2b2b-agency-api-partner-kit-2027.pdf)
- **Trust Center & Pricing:** [liebreichsoftware.com/trust/](https://liebreichsoftware.com/trust/) · [liebreichsoftware.com/pricing/](https://liebreichsoftware.com/pricing/)

© 2027 Liebreich Software. All rights reserved.
