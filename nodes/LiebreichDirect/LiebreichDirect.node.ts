import type {
  IDataObject,
  IExecuteFunctions,
  INodeExecutionData,
  INodeProperties,
  INodeType,
  INodeTypeDescription,
} from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';

export const LIEBREICH_DIRECT_ENDPOINTS = {
  companyEnrich: '/company-enrich',
  website360: '/website-360-check',
  bfsgCheck: '/bfsg-check',
  dsgvoCheck: '/dsgvo-check',
  nis2Supplier: '/nis2-supplier-check',
  domainAudit: '/domain-audit',
  impressumCheck: '/impressum-check',
  vatLeiCheck: '/vat-lei-check',
  cveTriage: '/cve-triage',
  erechnungCheck: '/erechnung-check',
  verifyAttestation: '/verify-attestation',
} as const;

export type DirectOperation = keyof typeof LIEBREICH_DIRECT_ENDPOINTS;

export function sanitizeDirectBaseUrl(raw: string): string {
  const trimmed = String(raw || '').trim().replace(/\/+$/, '');
  if (!trimmed) {
    return 'https://liebreichsoftware.com/api/v1';
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error(
      `Invalid Liebreich API base URL "${raw}". Expected an https:// URL such as https://liebreichsoftware.com/api/v1.`,
    );
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error(`Unsupported protocol "${parsed.protocol}" in Liebreich API base URL.`);
  }
  return parsed.toString().replace(/\/+$/, '');
}

export function buildDirectRequestPayload(
  operation: DirectOperation,
  params: {
    target?: string;
    xmlContent?: string;
    pdfBase64?: string;
    filename?: string;
    signedReportJson?: string;
  },
): IDataObject {
  if (operation === 'erechnungCheck') {
    const xml = String(params.xmlContent ?? '').trim();
    const pdfBase64 = String(params.pdfBase64 ?? '').trim();
    if (!xml && !pdfBase64) {
      throw new Error('Provide either XRechnung/CII XML content or ZUGFeRD/Factur-X PDF base64.');
    }
    const payload: IDataObject = {};
    if (xml) payload.xml = xml;
    if (pdfBase64) payload.pdfBase64 = pdfBase64;
    if (params.filename && params.filename.trim()) {
      payload.filename = params.filename.trim();
    }
    return payload;
  }

  if (operation === 'verifyAttestation') {
    const raw = String(params.signedReportJson ?? '').trim();
    if (!raw) {
      throw new Error('Provide a signed Liebreich JSON report containing a proof block.');
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      throw new Error('Signed Report JSON must be valid JSON.');
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('Signed Report JSON must be a JSON object.');
    }
    return parsed as IDataObject;
  }

  const target = String(params.target ?? '').trim();
  if (!target) {
    throw new Error(`A target value (domain, URL, VAT/LEI, or CVE ID) is required for "${operation}".`);
  }
  return { domain: target };
}

const DIRECT_PROPERTIES: INodeProperties[] = [
  {
    displayName: 'Operation',
    name: 'operation',
    type: 'options',
    noDataExpression: true,
    default: 'companyEnrich',
    options: [
      {
        name: 'B2B Company & Hiring Enricher',
        value: 'companyEnrich',
        action: 'Enrich a B2B company (tech stack, LEI/VAT, contacts & ATS roles)',
        description: 'Clearbit/Apollo alternative: 89 tech rules, § 5 DDG imprint, VIES VAT, GLEIF LEI & ATS hiring signals',
      },
      {
        name: '360° Website Legal & Security Audit',
        value: 'website360',
        action: 'Run a 4-pillar 360° EU website compliance audit',
        description: 'Parallel GDPR/TDDDG cookies & fonts, WCAG 2.2 AA / BFSG, § 5 DDG imprint & DMARC/TLS audit',
      },
      {
        name: 'BFSG / WCAG 2.2 AA Accessibility Check',
        value: 'bfsgCheck',
        action: 'Audit a URL for WCAG 2.2 AA, EAA & § 14 BFSG',
        description: '26-rule deterministic WCAG 2.2 AA & § 14 BFSG check with Ed25519 proof',
      },
      {
        name: 'DSGVO / GDPR Cookie & Google Fonts Scan',
        value: 'dsgvoCheck',
        action: 'Scan a URL for pre-consent cookies, trackers & Google Fonts',
        description: 'Detects § 25 TDDDG pre-consent cookies, remote Google Fonts & eager third-party trackers',
      },
      {
        name: 'NIS2 & EU DORA Supplier KYB Dossier',
        value: 'nis2Supplier',
        action: 'Generate a 4-layer NIS2 / EU DORA supplier risk dossier',
        description: 'Combines DMARC/TLS cyber hygiene, DACH Impressum, EU VIES VAT & GLEIF LEI',
      },
      {
        name: 'Domain Security & Tech Stack Audit',
        value: 'domainAudit',
        action: 'Audit SPF, DMARC, CAA, TLS, headers & tech stack',
        description: 'Live DNS, RDAP, TLS 1.3, security headers & 89 web/cloud tech fingerprints',
      },
      {
        name: 'DACH Impressum Extractor (§ 5 DDG)',
        value: 'impressumCheck',
        action: 'Extract legal entity, executives, VAT & HRB from Impressum',
        description: 'Extracts company name, legal form, managing directors, HRB register & VAT ID',
      },
      {
        name: 'EU VIES VAT & GLEIF LEI Verifier',
        value: 'vatLeiCheck',
        action: 'Verify an EU VAT ID (VIES) or 20-char GLEIF LEI',
        description: 'Official European Commission VIES & ISO-17442 GLEIF LEI lookup',
      },
      {
        name: 'CVE Priority Triage (CISA KEV + EPSS)',
        value: 'cveTriage',
        action: 'Triage a CVE ID against CISA KEV, FIRST EPSS & NIST NVD',
        description: 'Returns deterministic SLA patch tier (FIX_NOW_24H to MONITOR) with rationale',
      },
      {
        name: 'XRechnung 3.0 & ZUGFeRD (EN 16931) Validator',
        value: 'erechnungCheck',
        action: 'Validate an XRechnung XML or ZUGFeRD/Factur-X PDF invoice',
        description: 'RAM-only UBL 2.1 / CII / ZUGFeRD-PDF validator with XXE protection & Ed25519 proof',
      },
      {
        name: 'Verify Ed25519 Compliance Attestation',
        value: 'verifyAttestation',
        action: 'Verify an Ed25519-signed Liebreich JSON report',
        description: 'Detects 1-bit tampering against https://liebreichsoftware.com/.well-known/jwks.json',
      },
    ],
  },
  {
    displayName: 'Target (Domain, URL, VAT/LEI, or CVE ID)',
    name: 'target',
    type: 'string',
    required: true,
    default: '',
    placeholder: 'stripe.com or https://example.de or DE123456789 or CVE-2024-3094',
    description: 'Public domain, HTTPS URL, EU VAT ID, 20-character LEI, or CVE ID to inspect.',
    displayOptions: {
      hide: {
        operation: ['erechnungCheck', 'verifyAttestation'],
      },
    },
  },
  {
    displayName: 'XRechnung / CII XML Content',
    name: 'xmlContent',
    type: 'string',
    typeOptions: { rows: 6 },
    default: '',
    description: 'Raw UTF-8 XML content of an XRechnung 3.0 (UBL 2.1 or UN/CEFACT CII) invoice.',
    displayOptions: {
      show: {
        operation: ['erechnungCheck'],
      },
    },
  },
  {
    displayName: 'ZUGFeRD / Factur-X PDF (Base64)',
    name: 'pdfBase64',
    type: 'string',
    typeOptions: { rows: 4 },
    default: '',
    description: 'Optional Base64-encoded ZUGFeRD / Factur-X PDF (used when XML Content is empty).',
    displayOptions: {
      show: {
        operation: ['erechnungCheck'],
      },
    },
  },
  {
    displayName: 'Filename (Optional)',
    name: 'filename',
    type: 'string',
    default: 'invoice.xml',
    description: 'Optional filename metadata for the e-invoice validation report.',
    displayOptions: {
      show: {
        operation: ['erechnungCheck'],
      },
    },
  },
  {
    displayName: 'Signed Report JSON',
    name: 'signedReportJson',
    type: 'string',
    typeOptions: { rows: 6 },
    required: true,
    default: '',
    description: 'Full signed JSON object returned by any Liebreich compliance or enrichment engine.',
    displayOptions: {
      show: {
        operation: ['verifyAttestation'],
      },
    },
  },
  {
    displayName: 'Timeout (Seconds)',
    name: 'timeoutSeconds',
    type: 'number',
    typeOptions: { minValue: 5, maxValue: 60 },
    default: 25,
    description: 'HTTP request timeout in seconds.',
  },
];

export class LiebreichDirect implements INodeType {
  description: INodeTypeDescription = {
    displayName: 'Liebreich Compliance & B2B API',
    name: 'liebreichDirect',
    icon: 'file:liebreich.svg',
    group: ['transform'],
    version: 1,
    subtitle: '={{$parameter["operation"]}}',
    description:
      'Direct Liebreich Software REST API (Zero Apify required — free preview or €19 Prepaid Wallet / €49/mo API Pro): B2B Enrichment, 360° GDPR+BFSG, NIS2/DORA, XRechnung & Ed25519 Proofs',
    defaults: {
      name: 'Liebreich Compliance & B2B API',
    },
    inputs: ['main'],
    outputs: ['main'],
    usableAsTool: true,
    credentials: [
      {
        name: 'liebreichApi',
        required: false,
      },
    ],
    properties: DIRECT_PROPERTIES,
  };

  async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
    const items = this.getInputData();
    const out: INodeExecutionData[] = [];

    let baseUrl = 'https://liebreichsoftware.com/api/v1';
    let apiKey = '';
    try {
      const creds = await this.getCredentials('liebreichApi');
      if (creds) {
        if (creds.baseUrl) {
          baseUrl = sanitizeDirectBaseUrl(String(creds.baseUrl));
        }
        if (creds.apiKey) {
          apiKey = String(creds.apiKey).trim();
        }
      }
    } catch {
      // Optional credentials: runs cleanly on the free public preview tier when omitted.
    }

    for (let i = 0; i < items.length; i += 1) {
      try {
        const operation = this.getNodeParameter('operation', i) as DirectOperation;
        const endpoint = LIEBREICH_DIRECT_ENDPOINTS[operation];
        if (!endpoint) {
          throw new NodeOperationError(this.getNode(), `Unsupported Liebreich direct operation: ${String(operation)}`, {
            itemIndex: i,
          });
        }

        const timeoutSeconds = Number(this.getNodeParameter('timeoutSeconds', i, 25)) || 25;
        let payload: IDataObject;
        if (operation === 'erechnungCheck') {
          payload = buildDirectRequestPayload(operation, {
            xmlContent: String(this.getNodeParameter('xmlContent', i, '')),
            pdfBase64: String(this.getNodeParameter('pdfBase64', i, '')),
            filename: String(this.getNodeParameter('filename', i, 'invoice.xml')),
          });
        } else if (operation === 'verifyAttestation') {
          payload = buildDirectRequestPayload(operation, {
            signedReportJson: String(this.getNodeParameter('signedReportJson', i, '')),
          });
        } else {
          payload = buildDirectRequestPayload(operation, {
            target: String(this.getNodeParameter('target', i, '')),
          });
        }

        const headers: Record<string, string> = {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          'X-Liebreich-Client': 'n8n-nodes-liebreich/1.1.2',
        };
        if (apiKey) {
          headers['X-API-Key'] = apiKey;
          headers['X-Liebreich-Api-Key'] = apiKey;
          headers.Authorization = `Bearer ${apiKey}`;
        }

        const response = await this.helpers.httpRequest({
          method: 'POST',
          url: `${baseUrl}${endpoint}`,
          headers,
          body: payload,
          json: true,
          timeout: Math.max(5, Math.min(60, timeoutSeconds)) * 1000,
        });

        const jsonResult: IDataObject =
          response && typeof response === 'object' && !Array.isArray(response)
            ? (response as IDataObject)
            : { result: response as IDataObject };

        out.push({
          json: jsonResult,
          pairedItem: { item: i },
        });
      } catch (error) {
        const baseMsg = error instanceof Error ? error.message : String(error);
        const isQuota = /\b(429|402)\b|rate.?limit|credits?_exhausted/i.test(baseMsg);
        const upgradeUrl = 'https://liebreichsoftware.com/pricing/?plan=agent-credits-19';
        const enrichedMsg = isQuota
          ? `${baseMsg} — Unlock 500 Pro calls at 120 req/min (€19 one-time, final § 19 UStG): ${upgradeUrl} (configure via Liebreich Software Direct API credentials).`
          : baseMsg;
        if (this.continueOnFail()) {
          out.push({
            json: {
              error: enrichedMsg,
              upgradeUrl,
            },
            pairedItem: { item: i },
          });
          continue;
        }
        throw new NodeOperationError(
          this.getNode(),
          enrichedMsg,
          { itemIndex: i },
        );
      }
    }

    return [out];
  }
}
