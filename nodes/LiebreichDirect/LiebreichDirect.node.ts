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
  craEnisaCheck: '/cra-enisa-check',
  kreditorenGateIngest: '/kreditoren-gate/ingest/raw',
  kreditorenGateVerifySeal: '/kreditoren-gate/verify-seal',
  erechnungBatch25Repair: '/erechnung/batch25/validate-repair',
  proLicensePubkey: '/pro-license/pubkey',
} as const;

export type DirectOperation = keyof typeof LIEBREICH_DIRECT_ENDPOINTS;

export const LIEBREICH_DIRECT_CLIENT_VERSION = 'n8n-nodes-liebreich/1.2.0';

const CVE_ID_RE = /^CVE-\d{4}-\d{4,}$/i;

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

export function parseCveIdList(raw: unknown): string[] {
  const parts: string[] = Array.isArray(raw)
    ? raw.map((x) => String(x ?? '').trim())
    : String(raw ?? '')
        .split(/[\s,;]+/)
        .map((x) => x.trim());
  const out: string[] = [];
  const seen = new Set<string>();
  for (const item of parts) {
    if (!item) continue;
    const upper = item.toUpperCase();
    if (!CVE_ID_RE.test(upper)) {
      throw new Error(`Invalid CVE ID "${item}". Expected format like CVE-2024-3094.`);
    }
    if (!seen.has(upper)) {
      seen.add(upper);
      out.push(upper);
    }
  }
  return out;
}

export interface DirectRequestParams {
  target?: string;
  xmlContent?: string;
  pdfBase64?: string;
  filename?: string;
  signedReportJson?: string;
  matchedCves?: string | string[];
  productName?: string;
  hasFormalSbom?: boolean;
  hasPinnedLockfile?: boolean;
  hasCvdPolicy?: boolean;
  hasSupportPeriodDeclared?: boolean;
  hasUpdateSigning?: boolean;
  generateSrpDraft?: boolean;
  sealedProtocolJson?: string;
  batchFilesJson?: string;
  zipBase64?: string;
  autoRepair?: boolean;
  allowPlaceholderCompletion?: boolean;
  allowMathRecalc?: boolean;
}

export function buildDirectRequestPayload(
  operation: DirectOperation,
  params: DirectRequestParams,
): IDataObject {
  if (operation === 'proLicensePubkey') {
    return {};
  }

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

  if (operation === 'kreditorenGateIngest') {
    const xml = String(params.xmlContent ?? '').trim();
    if (!xml) {
      throw new Error('Provide raw incoming XRechnung/CII XML content for Kreditoren-Gate ingestion.');
    }
    return {
      xml,
      filename: String(params.filename ?? 'invoice.xml').trim() || 'invoice.xml',
    };
  }

  if (operation === 'kreditorenGateVerifySeal') {
    const raw = String(params.sealedProtocolJson ?? params.signedReportJson ?? '').trim();
    if (!raw) {
      throw new Error('Provide a Kreditoren-Gate Ed25519 sealed protocol JSON object.');
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      throw new Error('Sealed Protocol JSON must be valid JSON.');
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('Sealed Protocol JSON must be a JSON object.');
    }
    const obj = parsed as IDataObject;
    return 'sealedProtocol' in obj ? obj : { sealedProtocol: obj };
  }

  if (operation === 'erechnungBatch25Repair') {
    const zipBase64 = String(params.zipBase64 ?? '').trim();
    const batchFilesJson = String(params.batchFilesJson ?? '').trim();
    const xml = String(params.xmlContent ?? '').trim();
    const payload: IDataObject = {
      auto_repair: params.autoRepair !== false,
      allow_placeholder_completion: params.allowPlaceholderCompletion !== false,
      allow_math_recalc: params.allowMathRecalc !== false,
    };

    if (zipBase64) {
      payload.zipBase64 = zipBase64;
      return payload;
    }

    if (batchFilesJson) {
      let parsed: unknown;
      try {
        parsed = JSON.parse(batchFilesJson);
      } catch {
        throw new Error('Batch Files JSON must be a valid JSON array of { filename, xml | contentBase64 } objects.');
      }
      if (!Array.isArray(parsed) || parsed.length === 0) {
        throw new Error('Batch Files JSON must be a non-empty JSON array.');
      }
      if (parsed.length > 25) {
        throw new Error('KoSIT 25er-Batch supports at most 25 files per request.');
      }
      payload.files = parsed as IDataObject[];
      return payload;
    }

    if (xml) {
      const fname = String(params.filename ?? 'invoice.xml').trim() || 'invoice.xml';
      payload.files = [{ filename: fname, xml }];
      return payload;
    }

    throw new Error('Provide either Zip (Base64), Batch Files JSON array, or XRechnung/CII XML content for KoSIT 25er-Batch Auto-Repair.');
  }

  if (operation === 'craEnisaCheck') {
    const matchedCves = parseCveIdList(params.matchedCves ?? '');
    const payload: IDataObject = {
      matchedCves,
      productName: String(params.productName ?? 'product').trim() || 'product',
      hasFormalSbom: Boolean(params.hasFormalSbom),
      hasPinnedLockfile: Boolean(params.hasPinnedLockfile),
      hasCvdPolicy: Boolean(params.hasCvdPolicy),
      hasSupportPeriodDeclared: Boolean(params.hasSupportPeriodDeclared),
      hasUpdateSigning: Boolean(params.hasUpdateSigning),
      generateSrpDraft: Boolean(params.generateSrpDraft),
    };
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
        name: 'EU CRA Art. 14 & ENISA EUVD Readiness Check',
        value: 'craEnisaCheck',
        action: 'Evaluate CVE IDs & CRA hygiene against ENISA EUVD, CISA KEV & EPSS',
        description: 'Strictly < 32 KiB zero-source-code EU CRA Art. 14 check with 24h/72h/14d SRP draft & Ed25519 proof',
      },
      {
        name: 'XRechnung 3.0 & ZUGFeRD (EN 16931) Validator',
        value: 'erechnungCheck',
        action: 'Validate an XRechnung XML or ZUGFeRD/Factur-X PDF invoice',
        description: 'RAM-only UBL 2.1 / CII / ZUGFeRD-PDF validator with XXE protection & Ed25519 proof',
      },
      {
        name: 'KoSIT v1.6.3 25er-Batch Validate & Auto-Repair',
        value: 'erechnungBatch25Repair',
        action: 'Validate & deterministically auto-repair up to 25 XRechnung/ZUGFeRD files',
        description: 'RAM-only live KoSIT v1.6.3 batch validation + deterministic XML auto-repair (19 € 25er-Batch or 49 €/mo Kanzlei)',
      },
      {
        name: 'Kreditoren-Gate Inbound AP Firewall (Raw XML)',
        value: 'kreditorenGateIngest',
        action: 'Ingest incoming XML into Kreditoren-Gate (KoSIT v1.6.3 + IBAN Fraud + GoBD Seal)',
        description: 'RAM-only German 2027 AP Firewall: KoSIT v1.6.3, duplicate ledger, IBAN fraud check & Ed25519 GoBD seal (79/249 €/mo)',
      },
      {
        name: 'Kreditoren-Gate Verify Ed25519 GoBD Seal',
        value: 'kreditorenGateVerifySeal',
        action: 'Verify a Kreditoren-Gate Ed25519 sealed Eingangsprüfprotokoll',
        description: 'Cryptographically verifies a Kreditoren-Gate GoBD audit protocol against the live Ed25519 JWK',
      },
      {
        name: 'Verify Ed25519 Compliance Attestation',
        value: 'verifyAttestation',
        action: 'Verify an Ed25519-signed Liebreich JSON report',
        description: 'Detects 1-bit tampering against https://liebreichsoftware.com/.well-known/jwks.json',
      },
      {
        name: 'Get Ed25519 Offline License Public Key',
        value: 'proLicensePubkey',
        action: 'Fetch the live Ed25519 public key trust anchor (GET)',
        description: 'Returns kid, publicKeyHex & JWK for offline Ed25519 verification of Liebreich licenses and seals',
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
        operation: [
          'erechnungCheck',
          'verifyAttestation',
          'craEnisaCheck',
          'kreditorenGateIngest',
          'kreditorenGateVerifySeal',
          'erechnungBatch25Repair',
          'proLicensePubkey',
        ],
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
        operation: ['erechnungCheck', 'kreditorenGateIngest', 'erechnungBatch25Repair'],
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
    displayName: 'Batch Files JSON Array (Optional, <= 25 Files)',
    name: 'batchFilesJson',
    type: 'string',
    typeOptions: { rows: 5 },
    default: '',
    placeholder: '[{"filename":"inv1.xml","xml":"<Invoice>...</Invoice>"}]',
    description: 'JSON array of up to 25 { filename, xml | contentBase64 } objects for KoSIT v1.6.3 25er-Batch Auto-Repair.',
    displayOptions: {
      show: {
        operation: ['erechnungBatch25Repair'],
      },
    },
  },
  {
    displayName: 'ZIP Archive (Base64, Optional)',
    name: 'zipBase64',
    type: 'string',
    typeOptions: { rows: 4 },
    default: '',
    description: 'Optional Base64-encoded ZIP archive (<= 25 XML/PDF invoices) for KoSIT 25er-Batch Auto-Repair.',
    displayOptions: {
      show: {
        operation: ['erechnungBatch25Repair'],
      },
    },
  },
  {
    displayName: 'Enable Deterministic Auto-Repair',
    name: 'autoRepair',
    type: 'boolean',
    default: true,
    description: 'Whether to apply deterministic XRechnung 3.0.2 auto-repair rules before final KoSIT v1.6.3 validation.',
    displayOptions: {
      show: {
        operation: ['erechnungBatch25Repair'],
      },
    },
  },
  {
    displayName: 'Allow Placeholder Completion',
    name: 'allowPlaceholderCompletion',
    type: 'boolean',
    default: true,
    description: 'Whether to fill safe missing structural placeholders during deterministic repair.',
    displayOptions: {
      show: {
        operation: ['erechnungBatch25Repair'],
      },
    },
  },
  {
    displayName: 'Allow Arithmetic Recalculation',
    name: 'allowMathRecalc',
    type: 'boolean',
    default: true,
    description: 'Whether to recalculate cent-exact EN 16931 rounding mismatches during repair.',
    displayOptions: {
      show: {
        operation: ['erechnungBatch25Repair'],
      },
    },
  },
  {
    displayName: 'Filename (Optional)',
    name: 'filename',
    type: 'string',
    default: 'invoice.xml',
    description: 'Optional filename metadata for e-invoice validation or Kreditoren-Gate ingestion.',
    displayOptions: {
      show: {
        operation: ['erechnungCheck', 'kreditorenGateIngest', 'erechnungBatch25Repair'],
      },
    },
  },
  {
    displayName: 'Mandant / Tenant ID (Optional)',
    name: 'mandantId',
    type: 'string',
    default: '',
    placeholder: 'mandant-001',
    description: 'Optional Kanzlei multi-tenant ID transmitted via X-Mandant-ID header (up to 50 Mandanten on 249 €/mo Kanzlei plan).',
    displayOptions: {
      show: {
        operation: ['kreditorenGateIngest'],
      },
    },
  },
  {
    displayName: 'Matched CVE IDs (Comma or Newline Separated)',
    name: 'matchedCves',
    type: 'string',
    typeOptions: { rows: 3 },
    default: '',
    placeholder: 'CVE-2024-3094, CVE-2024-3400',
    description: 'Public CVE IDs only (zero source code or private package names leave your host).',
    displayOptions: {
      show: {
        operation: ['craEnisaCheck'],
      },
    },
  },
  {
    displayName: 'Product Name',
    name: 'productName',
    type: 'string',
    default: 'product',
    description: 'Public product label included in the EU CRA Art. 14 readiness & SRP draft report.',
    displayOptions: {
      show: {
        operation: ['craEnisaCheck'],
      },
    },
  },
  {
    displayName: 'Has Formal SBOM (CycloneDX / SPDX)',
    name: 'hasFormalSbom',
    type: 'boolean',
    default: true,
    displayOptions: {
      show: {
        operation: ['craEnisaCheck'],
      },
    },
  },
  {
    displayName: 'Has Pinned Lockfile',
    name: 'hasPinnedLockfile',
    type: 'boolean',
    default: true,
    displayOptions: {
      show: {
        operation: ['craEnisaCheck'],
      },
    },
  },
  {
    displayName: 'Has Coordinated Vulnerability Disclosure (SECURITY.md)',
    name: 'hasCvdPolicy',
    type: 'boolean',
    default: true,
    displayOptions: {
      show: {
        operation: ['craEnisaCheck'],
      },
    },
  },
  {
    displayName: 'Has Support Period Declared (EU CRA Art. 13)',
    name: 'hasSupportPeriodDeclared',
    type: 'boolean',
    default: true,
    displayOptions: {
      show: {
        operation: ['craEnisaCheck'],
      },
    },
  },
  {
    displayName: 'Has Cryptographic Update Signing',
    name: 'hasUpdateSigning',
    type: 'boolean',
    default: false,
    displayOptions: {
      show: {
        operation: ['craEnisaCheck'],
      },
    },
  },
  {
    displayName: 'Generate ENISA SRP 24h/72h/14d Draft',
    name: 'generateSrpDraft',
    type: 'boolean',
    default: true,
    displayOptions: {
      show: {
        operation: ['craEnisaCheck'],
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
    displayName: 'Kreditoren-Gate Sealed Protocol JSON',
    name: 'sealedProtocolJson',
    type: 'string',
    typeOptions: { rows: 6 },
    required: true,
    default: '',
    description: 'Ed25519 sealed Eingangsprüfprotokoll JSON returned by Kreditoren-Gate.',
    displayOptions: {
      show: {
        operation: ['kreditorenGateVerifySeal'],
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
      'Direct Liebreich Software REST API (16 live endpoints — Zero Apify required): B2B Enrichment, 360° GDPR+BFSG, NIS2/DORA, EU CRA Art. 14 / ENISA EUVD, KoSIT v1.6.3 25er-Batch Auto-Repair, Kreditoren-Gate & Ed25519 Proofs',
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
      let currentOp: DirectOperation = 'companyEnrich';
      try {
        const operation = this.getNodeParameter('operation', i) as DirectOperation;
        currentOp = operation;
        const endpoint = LIEBREICH_DIRECT_ENDPOINTS[operation];
        if (!endpoint) {
          throw new NodeOperationError(this.getNode(), `Unsupported Liebreich direct operation: ${String(operation)}`, {
            itemIndex: i,
          });
        }

        const timeoutSeconds = Number(this.getNodeParameter('timeoutSeconds', i, 25)) || 25;
        const headers: Record<string, string> = {
          Accept: 'application/json',
          'X-Liebreich-Client': LIEBREICH_DIRECT_CLIENT_VERSION,
        };
        if (apiKey) {
          headers['X-API-Key'] = apiKey;
          headers['X-Liebreich-Api-Key'] = apiKey;
          headers.Authorization = `Bearer ${apiKey}`;
        }

        let response: unknown;
        if (operation === 'proLicensePubkey') {
          response = await this.helpers.httpRequest({
            method: 'GET',
            url: `${baseUrl}${endpoint}`,
            headers,
            json: true,
            timeout: Math.max(5, Math.min(60, timeoutSeconds)) * 1000,
          });
        } else if (operation === 'kreditorenGateIngest') {
          const built = buildDirectRequestPayload(operation, {
            xmlContent: String(this.getNodeParameter('xmlContent', i, '')),
            filename: String(this.getNodeParameter('filename', i, 'invoice.xml')),
          });
          const mandantId = String(this.getNodeParameter('mandantId', i, '')).trim();
          headers['Content-Type'] = 'application/xml; charset=utf-8';
          if (mandantId) {
            headers['X-Mandant-ID'] = mandantId;
          }
          response = await this.helpers.httpRequest({
            method: 'POST',
            url: `${baseUrl}${endpoint}`,
            qs: { filename: String(built.filename || 'invoice.xml') },
            headers,
            body: String(built.xml || ''),
            json: true,
            timeout: Math.max(5, Math.min(60, timeoutSeconds)) * 1000,
          });
        } else {
          let payload: IDataObject;
          if (operation === 'erechnungCheck') {
            payload = buildDirectRequestPayload(operation, {
              xmlContent: String(this.getNodeParameter('xmlContent', i, '')),
              pdfBase64: String(this.getNodeParameter('pdfBase64', i, '')),
              filename: String(this.getNodeParameter('filename', i, 'invoice.xml')),
            });
          } else if (operation === 'erechnungBatch25Repair') {
            payload = buildDirectRequestPayload(operation, {
              xmlContent: String(this.getNodeParameter('xmlContent', i, '')),
              filename: String(this.getNodeParameter('filename', i, 'invoice.xml')),
              batchFilesJson: String(this.getNodeParameter('batchFilesJson', i, '')),
              zipBase64: String(this.getNodeParameter('zipBase64', i, '')),
              autoRepair: Boolean(this.getNodeParameter('autoRepair', i, true)),
              allowPlaceholderCompletion: Boolean(this.getNodeParameter('allowPlaceholderCompletion', i, true)),
              allowMathRecalc: Boolean(this.getNodeParameter('allowMathRecalc', i, true)),
            });
          } else if (operation === 'craEnisaCheck') {
            payload = buildDirectRequestPayload(operation, {
              matchedCves: this.getNodeParameter('matchedCves', i, '') as string | string[],
              productName: String(this.getNodeParameter('productName', i, 'product')),
              hasFormalSbom: Boolean(this.getNodeParameter('hasFormalSbom', i, true)),
              hasPinnedLockfile: Boolean(this.getNodeParameter('hasPinnedLockfile', i, true)),
              hasCvdPolicy: Boolean(this.getNodeParameter('hasCvdPolicy', i, true)),
              hasSupportPeriodDeclared: Boolean(this.getNodeParameter('hasSupportPeriodDeclared', i, true)),
              hasUpdateSigning: Boolean(this.getNodeParameter('hasUpdateSigning', i, false)),
              generateSrpDraft: Boolean(this.getNodeParameter('generateSrpDraft', i, true)),
            });
          } else if (operation === 'kreditorenGateVerifySeal') {
            payload = buildDirectRequestPayload(operation, {
              sealedProtocolJson: String(this.getNodeParameter('sealedProtocolJson', i, '')),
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

          headers['Content-Type'] = 'application/json';
          response = await this.helpers.httpRequest({
            method: 'POST',
            url: `${baseUrl}${endpoint}`,
            headers,
            body: payload,
            json: true,
            timeout: Math.max(5, Math.min(60, timeoutSeconds)) * 1000,
          });
        }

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
        const isQuota = /\b(429|402|401)\b|rate.?limit|credits?_exhausted|unauthorized/i.test(baseMsg);
        const upgradeUrl =
          currentOp === 'kreditorenGateIngest'
            ? 'https://liebreichsoftware.com/de/kreditoren-gate/'
            : currentOp === 'erechnungBatch25Repair'
              ? 'https://liebreichsoftware.com/tools/de/audit-beauftragen/?paket=erechnung-batch25-19'
              : 'https://liebreichsoftware.com/pricing/?plan=agent-credits-19';
        const enrichedMsg = isQuota
          ? `${baseMsg} — Unlock instant access (§ 19 UStG final price): ${upgradeUrl} (configure via Liebreich Software Direct API credentials).`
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
