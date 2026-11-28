import type {
  IDataObject,
  IExecuteFunctions,
  INodeExecutionData,
  INodeProperties,
  INodePropertyTypeOptions,
  INodeType,
  INodeTypeDescription,
} from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';

const APIFY_ACTOR_PREFIX = 'liebreich-software~';

export const LIEBREICH_ACTORS = {
  vendorPulse: `${APIFY_ACTOR_PREFIX}vendorpulse-nis2-dora-supplier-kyb-audit`,
  imprintPulse: `${APIFY_ACTOR_PREFIX}imprintpulse-dach-impressum-extractor`,
  vatPulse: `${APIFY_ACTOR_PREFIX}vatpulse-eu-vies-vat-lei-kyb-verifier`,
  secPulse: `${APIFY_ACTOR_PREFIX}secpulse-cve-epss-cisa-kev-enricher`,
  barrierPulse: `${APIFY_ACTOR_PREFIX}barrierpulse-wcag-bfsg-accessibility-auditor`,
  domainTrust: `${APIFY_ACTOR_PREFIX}domaintrust-b2b-security-rdap-mcp`,
  tenderPulse: `${APIFY_ACTOR_PREFIX}tenderpulse-eu-dach-procurement-ai`,
  atsPulse: `${APIFY_ACTOR_PREFIX}atspulse-multi-ats-hiring-signals`,
} as const;

export type LiebreichOperation = keyof typeof LIEBREICH_ACTORS;

type OperationParamOptions = {
  displayName: string;
  name: string;
  description: string;
  operation: LiebreichOperation;
  defaultValue?: string;
};

function listProperty(
  displayName: string,
  name: string,
  description: string,
  placeholder: string,
  operation: LiebreichOperation,
  required = true,
): INodeProperties {
  return {
    displayName,
    name,
    type: 'string',
    typeOptions: { rows: 4 },
    default: '',
    required,
    placeholder,
    description,
    displayOptions: { show: { operation: [operation] } },
  };
}

function booleanProperty(
  displayName: string,
  name: string,
  description: string,
  operation: LiebreichOperation,
  defaultValue = true,
): INodeProperties {
  return {
    displayName,
    name,
    type: 'boolean',
    default: defaultValue,
    description,
    displayOptions: { show: { operation: [operation] } },
  };
}

function numberProperty(
  displayName: string,
  name: string,
  description: string,
  operation: LiebreichOperation,
  defaultValue: number,
  min?: number,
  max?: number,
): INodeProperties {
  const typeOptions: INodePropertyTypeOptions = {};
  if (min !== undefined) typeOptions.minValue = min;
  if (max !== undefined) typeOptions.maxValue = max;
  return {
    displayName,
    name,
    type: 'number',
    typeOptions,
    default: defaultValue,
    description,
    displayOptions: { show: { operation: [operation] } },
  };
}

function textProperty(opts: OperationParamOptions & { placeholder?: string; required?: boolean; rows?: number }): INodeProperties {
  return {
    displayName: opts.displayName,
    name: opts.name,
    type: 'string',
    typeOptions: { rows: opts.rows ?? 2 },
    default: opts.defaultValue ?? '',
    required: opts.required ?? false,
    placeholder: opts.placeholder,
    description: opts.description,
    displayOptions: { show: { operation: [opts.operation] } },
  };
}

const OPERATION_PROPERTIES: INodeProperties[] = [
  listProperty(
    'Vendors',
    'vendors',
    'Vendor domains, company names or URLs to audit for NIS2/DORA supplier risk (comma- or newline-separated, or a JSON array via expression).',
    'example.com\nacme-corp.de',
    'vendorPulse',
  ),
  booleanProperty('Verify EU VAT via VIES', 'verifyEuVatVies', 'Run live EU VAT ID validation via the official VIES service.', 'vendorPulse'),
  booleanProperty('Lookup GLEIF LEI', 'lookupGleifLei', 'Enrich each vendor with its GLEIF Legal Entity Identifier (LEI).', 'vendorPulse'),
  booleanProperty('Export audit artifacts', 'exportAuditArtifacts', 'Let the actor export dossier artifacts (JSON/CSV) to its key-value store.', 'vendorPulse'),

  listProperty(
    'Domains',
    'domains',
    'Website domains or URLs to extract the DACH Impressum from (comma- or newline-separated).',
    'example.com\nhttps://acme.de/impressum',
    'imprintPulse',
  ),
  booleanProperty('Verify VAT via VIES', 'verifyVatVies', 'Validate extracted VAT IDs against the EU VIES registry.', 'imprintPulse', false),
  numberProperty('Max pages per domain', 'maxPagesPerDomain', 'Maximum number of pages to crawl per domain when hunting for the Impressum.', 'imprintPulse', 4, 1, 25),

  listProperty(
    'Queries',
    'queries',
    'VAT IDs, 20-character LEIs, or "VAT|Company Name" pairs to verify (comma- or newline-separated).',
    'DE123456789\n529900T8BM49AURSDO55',
    'vatPulse',
  ),
  booleanProperty('Fuzzy LEI search by name', 'fuzzySearchLeiByName', 'When no exact LEI matches, fuzzy-search the GLEIF registry by company name.', 'vatPulse'),

  listProperty(
    'CVE IDs',
    'cveIds',
    'CVE identifiers to enrich with CISA KEV, EPSS and NVD data (comma- or newline-separated).',
    'CVE-2024-3400\nCVE-2023-4966',
    'secPulse',
  ),
  numberProperty('CISA KEV recent days', 'cisaKevRecentDays', 'Restrict the KEV snapshot to entries added within the last N days (0 = full catalog).', 'secPulse', 0, 0, 3650),
  textProperty({
    displayName: 'CISA KEV vendor filter',
    name: 'cisaKevVendorFilter',
    description: 'Optional vendor/product substring filter for CISA KEV entries (e.g. "Microsoft", "Fortinet").',
    operation: 'secPulse',
  }),
  booleanProperty('Include NVD details', 'includeNvdDetails', 'Fetch CVSS vectors, descriptions and references from NVD.', 'secPulse'),
  booleanProperty('Include EPSS score', 'includeEpss', 'Include the FIRST.org EPSS exploitation-probability score.', 'secPulse'),

  listProperty(
    'URLs',
    'urls',
    'Website URLs or domains to audit for WCAG 2.2 AA / EU BFSG accessibility compliance.',
    'https://example.com',
    'barrierPulse',
  ),
  numberProperty('Max pages per site', 'maxPagesPerSite', 'Maximum number of same-domain pages audited per site.', 'barrierPulse', 3, 1, 25),
  booleanProperty('Check accessibility statement', 'checkAccessibilityStatement', 'Also verify presence and quality of the legally required EU accessibility statement (BFSG).', 'barrierPulse'),

  listProperty(
    'Domains',
    'domains',
    'Company domains to audit for cyber, DNS, TLS, HTTP-security-header and brand-spoofing posture.',
    'example.com',
    'domainTrust',
  ),

  textProperty({
    displayName: 'Keywords',
    name: 'keywords',
    description: 'Free-text tender keywords (comma- or newline-separated). At least one of Keywords or CPV Codes is required.',
    operation: 'tenderPulse',
    placeholder: 'Cloud\nKubernetes\nSIEM',
    rows: 3,
  }),
  textProperty({
    displayName: 'CPV Codes',
    name: 'cpvCodes',
    description: 'EU Common Procurement Vocabulary codes (comma- or newline-separated).',
    operation: 'tenderPulse',
    placeholder: '72000000\n72212780',
  }),
  textProperty({
    displayName: 'Countries',
    name: 'countries',
    description: 'ISO-3 country codes for TED procurement portals (comma-separated).',
    operation: 'tenderPulse',
    placeholder: 'DEU,AUT,CHE',
    defaultValue: 'DEU,AUT,CHE',
  }),
  numberProperty('Lookback days', 'lookbackDays', 'Only return tenders published within the last N days.', 'tenderPulse', 7, 1, 365),
  numberProperty('Max results', 'maxResults', 'Maximum number of tenders returned per run.', 'tenderPulse', 25, 1, 500),

  listProperty(
    'Company targets',
    'companyTargets',
    'Companies to scan for hiring & tech-stack signals: "provider:slug" pairs (greenhouse:stripe, lever:acme) or direct career-page URLs.',
    'greenhouse:stripe\nlever:acme\nhttps://careers.example.com',
    'atsPulse',
  ),
  textProperty({
    displayName: 'Role filter',
    name: 'roleFilter',
    description: 'Optional free-text role/title filter (e.g. "platform engineer", "Salesforce").',
    operation: 'atsPulse',
  }),
  numberProperty('Max jobs per company', 'maxJobsPerCompany', 'Maximum job postings fetched per company.', 'atsPulse', 25, 1, 500),
];

export class LiebreichPulse implements INodeType {
  description: INodeTypeDescription = {
    displayName: 'Liebreich Pulse',
    name: 'liebreichPulse',
    icon: 'file:liebreich.svg',
    group: ['transform'],
    version: 1,
    subtitle: '={{$parameter["operation"]}}',
    description:
      'Run Liebreich Software Apify actors: NIS2/DORA supplier KYB audits, DACH Impressum extraction, EU VIES VAT/LEI verification, CISA KEV/EPSS CVE triage, WCAG/BFSG accessibility audits, domain trust checks, EU tender monitoring and ATS hiring signals.',
    defaults: {
      name: 'Liebreich Pulse',
    },
    usableAsTool: true,
    inputs: ['main'],
    outputs: ['main'],
    credentials: [
      {
        name: 'liebreichApifyApi',
        required: true,
      },
    ],
    properties: [
      {
        displayName: 'Resource',
        name: 'resource',
        type: 'hidden',
        noDataExpression: true,
        options: [
          {
            name: 'Pulse',
            value: 'pulse',
          },
        ],
        default: 'pulse',
      },
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        noDataExpression: true,
        default: 'vendorPulse',
        required: true,
        options: [
          { name: 'Audit Supplier NIS2/DORA KYB Dossier', value: 'vendorPulse', description: 'KYB dossier per vendor: Impressum, VAT/VIES, LEI, DNS/TLS posture ($0.15/dossier)' },
          { name: 'Extract DACH Impressum, CEO & Handelsregister', value: 'imprintPulse', description: 'Impressum + managing director + commercial register extraction ($0.015/domain)' },
          { name: 'Verify EU VIES VAT & GLEIF LEI', value: 'vatPulse', description: 'Live VAT ID and LEI verification ($0.01/entity)' },
          { name: 'Enrich CVEs with CISA KEV, EPSS & NVD', value: 'secPulse', description: 'CVE exploitation triage: KEV + EPSS + NVD ($0.008/CVE)' },
          { name: 'Audit Website Accessibility WCAG 2.2 AA & EU BFSG', value: 'barrierPulse', description: 'Accessibility audit incl. BFSG statement check ($0.02/page)' },
          { name: 'Audit Domain Cyber, DNS, TLS & Spoofing Posture', value: 'domainTrust', description: 'Domain security posture enrichment ($0.01/domain)' },
          { name: 'Monitor EU TED & German Public Tenders', value: 'tenderPulse', description: 'Public procurement intelligence ($0.02/tender)' },
          { name: 'Extract Verified B2B Hiring & Tech-Stack Signals', value: 'atsPulse', description: 'ATS career-page job & stack intelligence ($0.005/job)' },
        ],
      },
      {
        displayName: 'Actor memory',
        name: 'memorySize',
        type: 'options',
        options: [
          { name: '256 MB', value: '256' },
          { name: '512 MB', value: '512' },
        ],
        default: '256',
        description: 'Apify actor memory limit.',
      },
      {
        displayName: 'Max total charge (USD)',
        name: 'maxTotalChargeUsd',
        type: 'number',
        typeOptions: { minValue: 0 },
        default: 0,
        description:
          'Hard budget cap per run in USD (Pay-Per-Event actors). The Apify API aborts the run once charges exceed this amount. 0 = no cap.',
      },
      {
        displayName: 'Actor run timeout (seconds)',
        name: 'runTimeoutSeconds',
        type: 'number',
        typeOptions: { minValue: 30, maxValue: 300 },
        default: 120,
        description: 'Apify actor run timeout in seconds (30–300). Passed as the `timeout` query parameter.',
      },
      ...OPERATION_PROPERTIES,
    ],
  };

  async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
    const items = this.getInputData();
    const operation = this.getNodeParameter('operation', 0, 'vendorPulse') as LiebreichOperation;
    const actor = LIEBREICH_ACTORS[operation];
    if (!actor) {
      throw new NodeOperationError(this.getNode(), `Unknown operation "${String(operation)}"`);
    }

    const credentials = await this.getCredentials('liebreichApifyApi');
    let baseUrl: string;
    try {
      baseUrl = sanitizeBaseUrl(String(credentials.baseUrl ?? 'https://api.apify.com/v2'));
    } catch (error) {
      throw new NodeOperationError(this.getNode(), errorMessage(error));
    }

    const runTimeoutSeconds = readNumberParam(this, 'runTimeoutSeconds', 120, 30, 300);
    const memorySize = String(this.getNodeParameter('memorySize', 0, '256'));
    const maxTotalChargeUsd = readNumberParam(this, 'maxTotalChargeUsd', 0, 0, Number.MAX_SAFE_INTEGER);

    const qs: IDataObject = {
      timeout: runTimeoutSeconds,
      memory: memorySize,
    };
    if (maxTotalChargeUsd > 0) {
      qs.maxTotalChargeUsd = maxTotalChargeUsd;
    }

    const returnData: INodeExecutionData[] = [];

    for (let itemIndex = 0; itemIndex < items.length; itemIndex++) {
      try {
        const input = buildPayload(this, operation, itemIndex);
        const url = `${baseUrl}/acts/${actor}/run-sync-get-dataset-items`;

        const response = (await this.helpers.httpRequestWithAuthentication.call(
          this,
          'liebreichApifyApi',
          {
            method: 'POST',
            url,
            qs,
            body: input,
            json: true,
            timeout: (runTimeoutSeconds + 30) * 1000,
          },
        )) as unknown;

        const rows = extractDatasetItems(response);
        for (const row of rows) {
          returnData.push({
            json: (isPlainObject(row) ? row : { value: row }) as IDataObject,
            pairedItem: { item: itemIndex },
          });
        }
      } catch (error) {
        if (this.continueOnFail()) {
          returnData.push({
            json: { error: errorMessage(error) },
            pairedItem: { item: itemIndex },
          });
          continue;
        }
        if (error instanceof NodeOperationError) {
          throw error;
        }
        throw new NodeOperationError(
          this.getNode(),
          `Liebreich ${operation} failed: ${errorMessage(error)}`,
          { itemIndex },
        );
      }
    }

    return [returnData];
  }
}

function buildPayload(ctx: IExecuteFunctions, operation: LiebreichOperation, itemIndex: number): IDataObject {
    const str = (name: string, fallback = ''): string =>
      String(ctx.getNodeParameter(name, itemIndex, fallback) ?? '').trim();
    const bool = (name: string, fallback: boolean): boolean =>
      Boolean(ctx.getNodeParameter(name, itemIndex, fallback));
    const int = (name: string, fallback: number, min = 0, max = Number.MAX_SAFE_INTEGER): number => {
      const raw = Number(ctx.getNodeParameter(name, itemIndex, fallback));
      if (!Number.isFinite(raw)) return fallback;
      return Math.min(max, Math.max(min, Math.trunc(raw)));
    };
    const list = (name: string, required: boolean): string[] => {
      const parsed = parseListInput(ctx.getNodeParameter(name, itemIndex, ''));
      if (required && parsed.length === 0) {
        throw new NodeOperationError(
          ctx.getNode(),
          `Parameter "${name}" must contain at least one entry for operation "${operation}".`,
          { itemIndex },
        );
      }
      return parsed;
    };

    switch (operation) {
      case 'vendorPulse':
        return {
          vendors: list('vendors', true),
          verifyEuVatVies: bool('verifyEuVatVies', true),
          lookupGleifLei: bool('lookupGleifLei', true),
          exportAuditArtifacts: bool('exportAuditArtifacts', true),
        };
      case 'imprintPulse':
        return {
          domains: list('domains', true),
          verifyVatVies: bool('verifyVatVies', false),
          maxPagesPerDomain: int('maxPagesPerDomain', 4, 1, 25),
          followFallbackPaths: true,
          exportCsvToKeyValueStore: true,
        };
      case 'vatPulse': {
        const fuzzy = bool('fuzzySearchLeiByName', true);
        return {
          queries: list('queries', true),
          fuzzySearchLeiByName: fuzzy,
          enrichWithGleifLei: fuzzy,
          exportCsvToKeyValueStore: true,
        };
      }
      case 'secPulse':
        return {
          cveIds: list('cveIds', true),
          cisaKevRecentDays: int('cisaKevRecentDays', 0, 0, 3650),
          cisaKevVendorFilter: str('cisaKevVendorFilter'),
          includeNvdDetails: bool('includeNvdDetails', true),
          includeEpss: bool('includeEpss', true),
          includeKev: true,
        };
      case 'barrierPulse':
        return {
          urls: list('urls', true),
          maxPagesPerDomain: int('maxPagesPerSite', 3, 1, 25),
          checkAccessibilityStatement: bool('checkAccessibilityStatement', true),
          exportMarkdownReport: true,
          exportCsvToKeyValueStore: true,
        };
      case 'domainTrust':
        return {
          domains: list('domains', true),
          includeRdap: true,
          includeDns: true,
          includeTls: true,
          includeHttp: true,
        };
      case 'tenderPulse': {
        const keywords = list('keywords', false);
        const cpvCodes = list('cpvCodes', false);
        if (keywords.length === 0 && cpvCodes.length === 0) {
          throw new NodeOperationError(
            ctx.getNode(),
            'Provide at least one keyword or CPV code for operation "tenderPulse".',
            { itemIndex },
          );
        }
        const lookbackDays = int('lookbackDays', 7, 1, 365);
        const maxResults = int('maxResults', 25, 1, 500);
        const countries = parseListInput(ctx.getNodeParameter('countries', itemIndex, 'DEU,AUT,CHE'));
        return {
          keywords,
          cpvCodes,
          countries: countries.length > 0 ? countries : ['DEU', 'AUT', 'CHE'],
          lookbackDays,
          doeDaysBack: lookbackDays,
          maxResults,
          maxItems: maxResults,
          activeOnly: true,
          includeDoe: true,
          language: 'de',
        };
      }
      case 'atsPulse': {
        const targets = list('companyTargets', true);
        const roleFilter = str('roleFilter');
        return {
          targets,
          companyTargets: targets,
          keywords: roleFilter ? [roleFilter] : [],
          roleFilter,
          maxJobsPerCompany: int('maxJobsPerCompany', 25, 1, 500),
          includeCompanySignals: true,
          includeJobRecords: true,
        };
      }
      default:
        throw new NodeOperationError(ctx.getNode(), `Unsupported operation "${String(operation)}"`, { itemIndex });
    }
}

function readNumberParam(
  ctx: IExecuteFunctions,
  name: string,
  defaultValue: number,
  min: number,
  max: number,
): number {
  const raw = Number(ctx.getNodeParameter(name, 0, defaultValue));
  if (!Number.isFinite(raw)) return defaultValue;
  return Math.min(max, Math.max(min, raw));
}

export function parseListInput(value: unknown): string[] {
  let items: string[] = [];
  if (typeof value === 'string') {
    items = value.split(/[\n,]/);
  } else if (Array.isArray(value)) {
    items = value.map((v) => String(v));
  } else if (value !== undefined && value !== null) {
    items = [String(value)];
  }
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of items) {
    const trimmed = raw.trim();
    if (trimmed.length === 0 || seen.has(trimmed)) continue;
    seen.add(trimmed);
    result.push(trimmed);
  }
  return result;
}

export function sanitizeBaseUrl(baseUrl: string): string {
  const trimmed = baseUrl.trim().replace(/\/+$/, '');
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error(`Invalid Apify base URL "${baseUrl}". Expected an http(s) URL such as https://api.apify.com/v2.`);
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error(`Unsupported protocol "${parsed.protocol}" for Apify base URL. Only http(s) is allowed.`);
  }
  return trimmed;
}

function extractDatasetItems(response: unknown): unknown[] {
  if (Array.isArray(response)) return response;
  if (isPlainObject(response)) {
    const data = response.data;
    if (Array.isArray(data)) return data;
    const items = response.items;
    if (Array.isArray(items)) return items;
  }
  return [];
}

function isPlainObject(value: unknown): value is IDataObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (isPlainObject(error) && typeof error.message === 'string') return error.message;
  return String(error);
}
