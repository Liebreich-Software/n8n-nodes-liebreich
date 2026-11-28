import { describe, expect, it } from 'vitest';
import { NodeOperationError } from 'n8n-workflow';
import { LiebreichPulse, LIEBREICH_ACTORS } from '../nodes/LiebreichPulse/LiebreichPulse.node';
import { createContext, lastRequest } from './helpers';

const node = new LiebreichPulse();

async function run(opts: Parameters<typeof createContext>[0]) {
  const { ctx, httpRequest } = createContext(opts);
  const result = await node.execute.call(ctx);
  return { result, httpRequest };
}

describe('LiebreichPulse.execute – request construction', () => {
  it('vendorPulse posts to the correct actor endpoint', async () => {
    const { httpRequest } = await run({
      operation: 'vendorPulse',
      parameters: { vendors: 'acme.de\nexample.com' },
      response: [{ dossier: 'ok' }],
    });
    const req = lastRequest(httpRequest);
    expect(req.method).toBe('POST');
    expect(req.url).toBe(
      `https://api.apify.com/v2/acts/${LIEBREICH_ACTORS.vendorPulse}/run-sync-get-dataset-items`,
    );
    expect(req.json).toBe(true);
  });

  it('sends the Apify token only via credential auth, never in URL or body', async () => {
    const { httpRequest } = await run({
      operation: 'vendorPulse',
      parameters: { vendors: 'acme.de' },
      response: [],
    });
    const req = lastRequest(httpRequest);
    const serialized = JSON.stringify({ url: req.url, qs: req.qs, body: req.body });
    expect(serialized).not.toContain('apify_api_test_secret');
    expect(serialized).not.toContain('token');
    // auth is delegated to httpRequestWithAuthentication -> credentials.authenticate Bearer header
    expect(httpRequest.mock.calls[0][1]).toBe('liebreichApifyApi');
  });

  it.each([
    ['imprintPulse', 'domains', 'https://acme.de'],
    ['vatPulse', 'queries', 'DE123456789'],
    ['secPulse', 'cveIds', 'CVE-2024-3400'],
    ['barrierPulse', 'urls', 'https://acme.de'],
    ['domainTrust', 'domains', 'acme.de'],
    ['atsPulse', 'companyTargets', 'greenhouse:stripe'],
  ] as const)('%s calls its own actor endpoint', async (operation, param, value) => {
    const { httpRequest } = await run({
      operation,
      parameters: { [param]: value },
      response: [],
    });
    const req = lastRequest(httpRequest);
    expect(req.url).toContain(`/acts/${LIEBREICH_ACTORS[operation]}/run-sync-get-dataset-items`);
  });

  it('tenderPulse calls its actor endpoint', async () => {
    const { httpRequest } = await run({
      operation: 'tenderPulse',
      parameters: { keywords: 'Cloud', cpvCodes: '72000000' },
      response: [],
    });
    const req = lastRequest(httpRequest);
    expect(req.url).toContain(`/acts/${LIEBREICH_ACTORS.tenderPulse}/run-sync-get-dataset-items`);
  });

  it('passes timeout, memory and maxTotalChargeUsd as query params', async () => {
    const { httpRequest } = await run({
      operation: 'domainTrust',
      parameters: {
        domains: 'acme.de',
        runTimeoutSeconds: 240,
        memorySize: '512',
        maxTotalChargeUsd: 3.5,
      },
      response: [],
    });
    const req = lastRequest(httpRequest);
    expect(req.qs.timeout).toBe(240);
    expect(req.qs.memory).toBe('512');
    expect(req.qs.maxTotalChargeUsd).toBe(3.5);
  });

  it('omits maxTotalChargeUsd when it is 0', async () => {
    const { httpRequest } = await run({
      operation: 'domainTrust',
      parameters: { domains: 'acme.de', maxTotalChargeUsd: 0 },
      response: [],
    });
    const req = lastRequest(httpRequest);
    expect(req.qs).not.toHaveProperty('maxTotalChargeUsd');
    expect(req.qs.timeout).toBe(120);
    expect(req.qs.memory).toBe('256');
  });

  it('clamps runTimeoutSeconds into the 30-300 range', async () => {
    const { httpRequest } = await run({
      operation: 'domainTrust',
      parameters: { domains: 'acme.de', runTimeoutSeconds: 9999 },
      response: [],
    });
    expect(lastRequest(httpRequest).qs.timeout).toBe(300);
  });
});

describe('LiebreichPulse.execute – payloads per operation', () => {
  it('vendorPulse sends vendors array and audit flags', async () => {
    const { httpRequest } = await run({
      operation: 'vendorPulse',
      parameters: {
        vendors: '  acme.de ,, example.com \n acme.de ',
        verifyEuVatVies: false,
        lookupGleifLei: true,
        exportAuditArtifacts: false,
      },
      response: [],
    });
    const body = lastRequest(httpRequest).body;
    expect(body.vendors).toEqual(['acme.de', 'example.com']);
    expect(body.verifyEuVatVies).toBe(false);
    expect(body.lookupGleifLei).toBe(true);
    expect(body.exportAuditArtifacts).toBe(false);
  });

  it('vendorPulse applies spec defaults when params are absent', async () => {
    const { httpRequest } = await run({
      operation: 'vendorPulse',
      parameters: { vendors: 'acme.de' },
      response: [],
    });
    const body = lastRequest(httpRequest).body;
    expect(body.verifyEuVatVies).toBe(true);
    expect(body.lookupGleifLei).toBe(true);
    expect(body.exportAuditArtifacts).toBe(true);
  });

  it('imprintPulse sends domains, vat flag and page cap', async () => {
    const { httpRequest } = await run({
      operation: 'imprintPulse',
      parameters: { domains: 'a.de,b.de', verifyVatVies: true, maxPagesPerDomain: 6 },
      response: [],
    });
    const body = lastRequest(httpRequest).body;
    expect(body.domains).toEqual(['a.de', 'b.de']);
    expect(body.verifyVatVies).toBe(true);
    expect(body.maxPagesPerDomain).toBe(6);
  });

  it('imprintPulse defaults verifyVatVies to false', async () => {
    const { httpRequest } = await run({
      operation: 'imprintPulse',
      parameters: { domains: 'a.de' },
      response: [],
    });
    expect(lastRequest(httpRequest).body.verifyVatVies).toBe(false);
    expect(lastRequest(httpRequest).body.maxPagesPerDomain).toBe(4);
  });

  it('vatPulse mirrors fuzzySearchLeiByName into enrichWithGleifLei', async () => {
    const { httpRequest } = await run({
      operation: 'vatPulse',
      parameters: { queries: 'DE123456789', fuzzySearchLeiByName: false },
      response: [],
    });
    const body = lastRequest(httpRequest).body;
    expect(body.queries).toEqual(['DE123456789']);
    expect(body.fuzzySearchLeiByName).toBe(false);
    expect(body.enrichWithGleifLei).toBe(false);
  });

  it('secPulse sends all enrichment options', async () => {
    const { httpRequest } = await run({
      operation: 'secPulse',
      parameters: {
        cveIds: 'CVE-2024-3400,CVE-2023-4966',
        cisaKevRecentDays: 14,
        cisaKevVendorFilter: 'Fortinet',
        includeNvdDetails: false,
        includeEpss: true,
      },
      response: [],
    });
    const body = lastRequest(httpRequest).body;
    expect(body.cveIds).toEqual(['CVE-2024-3400', 'CVE-2023-4966']);
    expect(body.cisaKevRecentDays).toBe(14);
    expect(body.cisaKevVendorFilter).toBe('Fortinet');
    expect(body.includeNvdDetails).toBe(false);
    expect(body.includeEpss).toBe(true);
    expect(body.includeKev).toBe(true);
  });

  it('barrierPulse maps maxPagesPerSite to actor maxPagesPerDomain', async () => {
    const { httpRequest } = await run({
      operation: 'barrierPulse',
      parameters: { urls: 'https://a.de', maxPagesPerSite: 5, checkAccessibilityStatement: false },
      response: [],
    });
    const body = lastRequest(httpRequest).body;
    expect(body.urls).toEqual(['https://a.de']);
    expect(body.maxPagesPerDomain).toBe(5);
    expect(body.checkAccessibilityStatement).toBe(false);
  });

  it('domainTrust sends domains with all audit modules enabled', async () => {
    const { httpRequest } = await run({
      operation: 'domainTrust',
      parameters: { domains: 'a.de\nb.de' },
      response: [],
    });
    const body = lastRequest(httpRequest).body;
    expect(body.domains).toEqual(['a.de', 'b.de']);
    expect(body.includeRdap).toBe(true);
    expect(body.includeDns).toBe(true);
    expect(body.includeTls).toBe(true);
    expect(body.includeHttp).toBe(true);
  });

  it('tenderPulse sends keywords, cpvCodes, countries and mapped lookback/maxItems', async () => {
    const { httpRequest } = await run({
      operation: 'tenderPulse',
      parameters: {
        keywords: 'Cloud,Kubernetes',
        cpvCodes: '72000000',
        countries: 'DEU,FRA',
        lookbackDays: 14,
        maxResults: 40,
      },
      response: [],
    });
    const body = lastRequest(httpRequest).body;
    expect(body.keywords).toEqual(['Cloud', 'Kubernetes']);
    expect(body.cpvCodes).toEqual(['72000000']);
    expect(body.countries).toEqual(['DEU', 'FRA']);
    expect(body.lookbackDays).toBe(14);
    expect(body.doeDaysBack).toBe(14);
    expect(body.maxResults).toBe(40);
    expect(body.maxItems).toBe(40);
  });

  it('tenderPulse defaults countries to DEU,AUT,CHE and lookback to 7 days', async () => {
    const { httpRequest } = await run({
      operation: 'tenderPulse',
      parameters: { keywords: 'SIEM' },
      response: [],
    });
    const body = lastRequest(httpRequest).body;
    expect(body.countries).toEqual(['DEU', 'AUT', 'CHE']);
    expect(body.lookbackDays).toBe(7);
    expect(body.maxResults).toBe(25);
  });

  it('atsPulse maps companyTargets to targets and roleFilter to keywords', async () => {
    const { httpRequest } = await run({
      operation: 'atsPulse',
      parameters: {
        companyTargets: 'greenhouse:stripe\nlever:acme',
        roleFilter: 'platform engineer',
        maxJobsPerCompany: 10,
      },
      response: [],
    });
    const body = lastRequest(httpRequest).body;
    expect(body.targets).toEqual(['greenhouse:stripe', 'lever:acme']);
    expect(body.companyTargets).toEqual(['greenhouse:stripe', 'lever:acme']);
    expect(body.keywords).toEqual(['platform engineer']);
    expect(body.maxJobsPerCompany).toBe(10);
  });

  it('atsPulse sends empty keywords when no role filter is set', async () => {
    const { httpRequest } = await run({
      operation: 'atsPulse',
      parameters: { companyTargets: 'greenhouse:stripe' },
      response: [],
    });
    const body = lastRequest(httpRequest).body;
    expect(body.keywords).toEqual([]);
    expect(body.maxJobsPerCompany).toBe(25);
  });
});

describe('LiebreichPulse.execute – input handling', () => {
  it('accepts JSON arrays via expressions (e.g. {{$json.domains}})', async () => {
    const { httpRequest } = await run({
      operation: 'domainTrust',
      parameters: { domains: ['a.de', 'b.de', 'a.de', ''] },
      response: [],
    });
    expect(lastRequest(httpRequest).body.domains).toEqual(['a.de', 'b.de']);
  });

  it('builds a separate payload per input item', async () => {
    const { ctx, httpRequest } = createContext({
      operation: 'secPulse',
      parameters: { cveIds: 'CVE-2024-3400' },
      items: [{}, {}],
      response: [{ cve: 'x' }],
    });
    const result = await node.execute.call(ctx);
    expect(httpRequest).toHaveBeenCalledTimes(2);
    expect(result[0]).toHaveLength(2);
    expect(result[0][0].pairedItem).toEqual({ item: 0 });
    expect(result[0][1].pairedItem).toEqual({ item: 1 });
  });

  it('throws NodeOperationError with itemIndex on empty required input', async () => {
    const { ctx } = createContext({
      operation: 'vendorPulse',
      parameters: { vendors: ' , \n ' },
      items: [{}, {}],
    });
    await expect(node.execute.call(ctx)).rejects.toBeInstanceOf(NodeOperationError);
    try {
      await node.execute.call(ctx);
    } catch (e) {
      expect((e as NodeOperationError).message).toContain('vendors');
      expect((e as { itemIndex?: number }).itemIndex ?? (e as { context?: { itemIndex?: number } }).context?.itemIndex).toBeDefined();
    }
  });

  it('rejects tenderPulse when keywords and cpvCodes are both empty', async () => {
    const { ctx } = createContext({
      operation: 'tenderPulse',
      parameters: { keywords: '', cpvCodes: '' },
    });
    await expect(node.execute.call(ctx)).rejects.toThrow(/keyword or CPV/i);
  });

  it('rejects empty atsPulse companyTargets', async () => {
    const { ctx } = createContext({
      operation: 'atsPulse',
      parameters: { companyTargets: '' },
    });
    await expect(node.execute.call(ctx)).rejects.toThrow(/companyTargets/);
  });
});

describe('LiebreichPulse.execute – responses & errors', () => {
  it('returns dataset items with pairedItem lineage', async () => {
    const { result } = await run({
      operation: 'secPulse',
      parameters: { cveIds: 'CVE-2024-3400' },
      response: [{ cveId: 'CVE-2024-3400', epss: 0.9 }, { cveId: 'CVE-2023-4966', epss: 0.4 }],
    });
    expect(result[0]).toHaveLength(2);
    expect(result[0][0].json).toEqual({ cveId: 'CVE-2024-3400', epss: 0.9 });
    expect(result[0][0].pairedItem).toEqual({ item: 0 });
    expect(result[0][1].pairedItem).toEqual({ item: 0 });
  });

  it('unwraps { data: [...] } style responses', async () => {
    const { result } = await run({
      operation: 'domainTrust',
      parameters: { domains: 'a.de' },
      response: { data: [{ domain: 'a.de', score: 80 }] },
    });
    expect(result[0]).toHaveLength(1);
    expect(result[0][0].json.domain).toBe('a.de');
  });

  it('returns no items for an empty dataset', async () => {
    const { result } = await run({
      operation: 'domainTrust',
      parameters: { domains: 'a.de' },
      response: [],
    });
    expect(result[0]).toHaveLength(0);
  });

  it('wraps primitive dataset rows in { value }', async () => {
    const { result } = await run({
      operation: 'domainTrust',
      parameters: { domains: 'a.de' },
      response: ['plain-string'],
    });
    expect(result[0][0].json).toEqual({ value: 'plain-string' });
  });

  it('throws NodeOperationError on HTTP failure', async () => {
    const { ctx } = createContext({
      operation: 'vatPulse',
      parameters: { queries: 'DE123456789' },
      httpError: new Error('Apify 402 Payment Required'),
    });
    await expect(node.execute.call(ctx)).rejects.toThrow(/vatPulse.*Payment Required|Payment Required/i);
  });

  it('marks the failing itemIndex on HTTP failure', async () => {
    const { ctx } = createContext({
      operation: 'vatPulse',
      parameters: { queries: 'DE123456789' },
      items: [{}, {}],
      httpError: new Error('boom'),
    });
    await expect(node.execute.call(ctx)).rejects.toBeInstanceOf(NodeOperationError);
    try {
      await node.execute.call(ctx);
      expect.unreachable();
    } catch (e) {
      const err = e as NodeOperationError & { itemIndex?: number };
      expect(err.itemIndex ?? err.context?.itemIndex).toBe(0);
    }
  });

  it('returns an error item instead of throwing when continueOnFail is set', async () => {
    const { result } = await run({
      operation: 'vatPulse',
      parameters: { queries: 'DE123456789' },
      httpError: new Error('Apify 500'),
      continueOnFail: true,
    });
    expect(result[0]).toHaveLength(1);
    expect(result[0][0].json.error).toContain('Apify 500');
    expect(result[0][0].pairedItem).toEqual({ item: 0 });
  });

  it('rejects a non-http(s) base URL', async () => {
    const { ctx } = createContext({
      operation: 'domainTrust',
      parameters: { domains: 'a.de' },
      credentials: { apiToken: 'x', baseUrl: 'ftp://evil.example' },
    });
    await expect(node.execute.call(ctx)).rejects.toBeInstanceOf(NodeOperationError);
  });

  it('rejects a malformed base URL', async () => {
    const { ctx } = createContext({
      operation: 'domainTrust',
      parameters: { domains: 'a.de' },
      credentials: { apiToken: 'x', baseUrl: 'not-a-url' },
    });
    await expect(node.execute.call(ctx)).rejects.toThrow(/Invalid Apify base URL/);
  });
});
