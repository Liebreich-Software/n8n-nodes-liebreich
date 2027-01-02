# Security Policy — `n8n-nodes-liebreich`

## Architecture & Data Boundaries

- **Explicit Opt-In API Boundaries:** This n8n community node communicates solely over HTTPS with your configured Liebreich API base URL (or self-hosted instance) using user-supplied credentials stored in n8n's encrypted credential store; zero third-party telemetry or hidden endpoints.
- Zero hidden telemetry, zero third-party trackers, and zero undocumented data exfiltration.

## Reporting a Vulnerability

Please report suspected security issues privately to **`support@liebreichsoftware.com`** with subject `[SECURITY] n8n-nodes-liebreich`:

- Affected component, version/tag, and minimal reproduction steps (redact any proprietary credentials or personal data).
- **Response SLA:** `<= 24h` acknowledgment · `<= 72h` severity triage & remediation plan.
- Please do not disclose unpatched vulnerabilities in public GitHub issues.

## Enterprise Trust & Verification Artifacts (2027)

- **Security Contact & SLA:** `support@liebreichsoftware.com` (`<= 24h` acknowledgment / `<= 72h` triage SLA)
- **Art. 28 GDPR AVV & Zero-Egress Security Pack (PDF):** https://liebreichsoftware.com/assets/docs/liebreich-zero-egress-security-avv-2027.pdf
- **Enterprise CAIQ-Lite v4.0.3 Questionnaire (PDF):** https://liebreichsoftware.com/assets/docs/liebreich-enterprise-caiq-lite-2027.pdf
- **CycloneDX 1.5 Portfolio SBOM Index (JSON):** https://liebreichsoftware.com/assets/docs/liebreich-sbom-index-2027.json
- **B2B2B Agency & ERP Partner Kit (PDF):** https://liebreichsoftware.com/assets/docs/liebreich-b2b2b-agency-api-partner-kit-2027.pdf

© 2027 Liebreich Software
