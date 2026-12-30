import { describe, expect, it, vi } from 'vitest';
import type { IExecuteFunctions, INode } from 'n8n-workflow';
import {
  LiebreichDirect,
  LIEBREICH_DIRECT_ENDPOINTS,
  LIEBREICH_DIRECT_CLIENT_VERSION,
  buildDirectRequestPayload,
  parseCveIdList,
  sanitizeDirectBaseUrl,
} from '../nodes/LiebreichDirect/LiebreichDirect.node';
import { LiebreichApi } from '../credentials/LiebreichApi.credentials';

function mockNode(): INode {
  return {
    id: 'direct-1',
    name: 'Liebreich Compliance & B2B API',
    type: 'n8n-nodes-liebreich.liebreichDirect',
    typeVersion: 1,
    position: [0, 0],
    parameters: {},
  };
}

function makeDirectExec(opts: {
  params: Record<string, unknown>;
  creds?: Record<string, unknown> | null;
  httpResponse?: unknown;
  httpError?: Error;
  continueOnFail?: boolean;
}) {
  const httpRequest = vi.fn(async () => {
    if (opts.httpError) throw opts.httpError;
    return opts.httpResponse ?? { ok: true };
  });

  const ctx = {
    getInputData: () => [{ json: {} }],
    getCredentials: vi.fn(async () => {
      if (opts.creds === null) throw new Error('No credentials');
      return opts.creds;
    }),
    getNodeParameter: (name: string, _idx: number, fallback?: unknown) =>
      name in opts.params ? opts.params[name] : fallback,
    getNode: mockNode,
    continueOnFail: () => Boolean(opts.continueOnFail),
    helpers: { httpRequest },
  } as unknown as IExecuteFunctions;

  return { ctx, httpRequest };
}

describe('LiebreichDirect (v1.2.0 Direct REST API Node)', () => {
  it('exposes usableAsTool=true, optional credentials, and all 16 direct endpoints', () => {
    const node = new LiebreichDirect();
    expect(node.description.usableAsTool).toBe(true);
    expect(node.description.credentials?.[0]).toEqual({ name: 'liebreichApi', required: false });
    expect(Object.keys(LIEBREICH_DIRECT_ENDPOINTS)).toHaveLength(16);

    const opProp = node.description.properties.find((p) => p.name === 'operation');
    const opValues = (opProp?.options as Array<{ value: string }>).map((o) => o.value).sort();
    expect(opValues).toEqual(Object.keys(LIEBREICH_DIRECT_ENDPOINTS).sort());

    const cred = new LiebreichApi();
    expect(cred.name).toBe('liebreichApi');
    expect(cred.test.request.url).toBe('/health');
  });

  it('sanitizes base URLs and rejects unsupported protocols', () => {
    expect(sanitizeDirectBaseUrl('')).toBe('https://liebreichsoftware.com/api/v1');
    expect(sanitizeDirectBaseUrl('https://liebreichsoftware.com/api/v1///')).toBe(
      'https://liebreichsoftware.com/api/v1',
    );
    expect(() => sanitizeDirectBaseUrl('file:///etc/passwd')).toThrow(/Unsupported protocol/);
    expect(() => sanitizeDirectBaseUrl('not-a-url')).toThrow(/Invalid Liebreich API base URL/);
  });

  it('parses and validates CVE lists for EU CRA Art. 14 checks (RED on invalid CVE)', () => {
    expect(parseCveIdList('cve-2024-3094, CVE-2024-3400\ncve-2024-3094')).toEqual([
      'CVE-2024-3094',
      'CVE-2024-3400',
    ]);
    expect(parseCveIdList('')).toEqual([]);
    expect(() => parseCveIdList('NOT-A-CVE')).toThrow(/Invalid CVE ID/);
  });

  it('validates payloads for core and 2027 compliance endpoints', () => {
    expect(buildDirectRequestPayload('companyEnrich', { target: 'stripe.com' })).toEqual({
      domain: 'stripe.com',
    });
    expect(
      buildDirectRequestPayload('erechnungCheck', { xmlContent: '<Invoice/>', filename: 'inv.xml' }),
    ).toEqual({ xml: '<Invoice/>', filename: 'inv.xml' });
    expect(
      buildDirectRequestPayload('verifyAttestation', { signedReportJson: '{"proof":{"alg":"Ed25519"}}' }),
    ).toEqual({ proof: { alg: 'Ed25519' } });
    expect(
      buildDirectRequestPayload('craEnisaCheck', {
        matchedCves: 'CVE-2024-3094',
        productName: 'edge-gateway',
        hasFormalSbom: true,
        hasPinnedLockfile: true,
        hasCvdPolicy: true,
        hasSupportPeriodDeclared: true,
        hasUpdateSigning: false,
        generateSrpDraft: true,
      }),
    ).toEqual({
      matchedCves: ['CVE-2024-3094'],
      productName: 'edge-gateway',
      hasFormalSbom: true,
      hasPinnedLockfile: true,
      hasCvdPolicy: true,
      hasSupportPeriodDeclared: true,
      hasUpdateSigning: false,
      generateSrpDraft: true,
    });
    expect(
      buildDirectRequestPayload('kreditorenGateVerifySeal', {
        sealedProtocolJson: '{"invoiceId":"inv-1","signature":"abc"}',
      }),
    ).toEqual({ sealedProtocol: { invoiceId: 'inv-1', signature: 'abc' } });
    expect(
      buildDirectRequestPayload('erechnungBatch25Repair', {
        xmlContent: '<Invoice/>',
        filename: 're.xml',
        autoRepair: true,
        allowPlaceholderCompletion: true,
        allowMathRecalc: false,
      }),
    ).toEqual({
      auto_repair: true,
      allow_placeholder_completion: true,
      allow_math_recalc: false,
      files: [{ filename: 're.xml', xml: '<Invoice/>' }],
    });
    expect(buildDirectRequestPayload('proLicensePubkey', {})).toEqual({});

    expect(() => buildDirectRequestPayload('bfsgCheck', { target: '   ' })).toThrow(/required/);
    expect(() => buildDirectRequestPayload('erechnungCheck', {})).toThrow(/Provide either/);
    expect(() => buildDirectRequestPayload('verifyAttestation', { signedReportJson: '{bad' })).toThrow(
      /valid JSON/,
    );
    expect(() => buildDirectRequestPayload('kreditorenGateIngest', { xmlContent: '' })).toThrow(/Provide raw/);
    expect(() => buildDirectRequestPayload('kreditorenGateVerifySeal', { sealedProtocolJson: '[]' })).toThrow(
      /JSON object/,
    );
    expect(() => buildDirectRequestPayload('erechnungBatch25Repair', {})).toThrow(/Provide either/);
    expect(() =>
      buildDirectRequestPayload('erechnungBatch25Repair', {
        batchFilesJson: JSON.stringify(Array.from({ length: 26 }, (_, i) => ({ filename: `f${i}.xml`, xml: '<x/>' }))),
      }),
    ).toThrow(/at most 25/);
  });

  it('runs cleanly with ZERO credentials on the public free preview tier', async () => {
    const node = new LiebreichDirect();
    const { ctx, httpRequest } = makeDirectExec({
      params: { operation: 'companyEnrich', target: 'stripe.com', timeoutSeconds: 20 },
      creds: null,
      httpResponse: { domain: 'stripe.com', techStackCount: 15 },
    });

    const [items] = await node.execute.call(ctx);
    expect(items).toHaveLength(1);
    expect(items[0].json).toEqual({ domain: 'stripe.com', techStackCount: 15 });
    expect(httpRequest).toHaveBeenCalledTimes(1);
    const reqArg = httpRequest.mock.calls[0][0] as Record<string, unknown>;
    expect(reqArg.url).toBe('https://liebreichsoftware.com/api/v1/company-enrich');
    expect((reqArg.headers as Record<string, string>)['X-Liebreich-Client']).toBe(
      LIEBREICH_DIRECT_CLIENT_VERSION,
    );
    expect((reqArg.headers as Record<string, string>).Authorization).toBeUndefined();
  });

  it('sends X-Liebreich-Api-Key & Bearer auth when credentials are provided', async () => {
    const node = new LiebreichDirect();
    const { ctx, httpRequest } = makeDirectExec({
      params: { operation: 'website360', target: 'https://example.de' },
      creds: { apiKey: 'lb_live_demo_token', baseUrl: 'https://liebreichsoftware.com/api/v1/' },
      httpResponse: { overallScore: 92, overallGrade: 'A' },
    });

    const [items] = await node.execute.call(ctx);
    expect(items[0].json).toEqual({ overallScore: 92, overallGrade: 'A' });
    const reqArg = httpRequest.mock.calls[0][0] as Record<string, unknown>;
    expect(reqArg.url).toBe('https://liebreichsoftware.com/api/v1/website-360-check');
    expect((reqArg.headers as Record<string, string>)['X-API-Key']).toBe('lb_live_demo_token');
    expect((reqArg.headers as Record<string, string>)['X-Liebreich-Api-Key']).toBe('lb_live_demo_token');
    expect((reqArg.headers as Record<string, string>).Authorization).toBe('Bearer lb_live_demo_token');
  });

  it('executes craEnisaCheck against /api/v1/cra-enisa-check with zero source-code payload', async () => {
    const node = new LiebreichDirect();
    const { ctx, httpRequest } = makeDirectExec({
      params: {
        operation: 'craEnisaCheck',
        matchedCves: 'CVE-2024-3094',
        productName: 'iot-hub',
        hasFormalSbom: true,
        hasPinnedLockfile: true,
        hasCvdPolicy: true,
        hasSupportPeriodDeclared: true,
        hasUpdateSigning: true,
        generateSrpDraft: true,
      },
      creds: null,
      httpResponse: { craScore: 100, status: 'CLEAR' },
    });

    const [items] = await node.execute.call(ctx);
    expect(items[0].json).toEqual({ craScore: 100, status: 'CLEAR' });
    const reqArg = httpRequest.mock.calls[0][0] as Record<string, unknown>;
    expect(reqArg.method).toBe('POST');
    expect(reqArg.url).toBe('https://liebreichsoftware.com/api/v1/cra-enisa-check');
    expect((reqArg.body as Record<string, unknown>).matchedCves).toEqual(['CVE-2024-3094']);
  });

  it('executes kreditorenGateIngest with application/xml, filename qs & X-Mandant-ID', async () => {
    const node = new LiebreichDirect();
    const { ctx, httpRequest } = makeDirectExec({
      params: {
        operation: 'kreditorenGateIngest',
        xmlContent: '<Invoice><ID>RE-1</ID></Invoice>',
        filename: 'incoming.xml',
        mandantId: 'kanzlei-07',
      },
      creds: { apiKey: 'kg_live_demo', baseUrl: 'https://liebreichsoftware.com/api/v1' },
      httpResponse: { status: 'ACCEPTED', ibanFraudAlert: false },
    });

    const [items] = await node.execute.call(ctx);
    expect(items[0].json).toEqual({ status: 'ACCEPTED', ibanFraudAlert: false });
    const reqArg = httpRequest.mock.calls[0][0] as Record<string, unknown>;
    expect(reqArg.method).toBe('POST');
    expect(reqArg.url).toBe('https://liebreichsoftware.com/api/v1/kreditoren-gate/ingest/raw');
    expect(reqArg.qs).toEqual({ filename: 'incoming.xml' });
    expect(reqArg.body).toBe('<Invoice><ID>RE-1</ID></Invoice>');
    expect((reqArg.headers as Record<string, string>)['Content-Type']).toBe('application/xml; charset=utf-8');
    expect((reqArg.headers as Record<string, string>)['X-Mandant-ID']).toBe('kanzlei-07');
  });

  it('executes erechnungBatch25Repair against /api/v1/erechnung/batch25/validate-repair', async () => {
    const node = new LiebreichDirect();
    const { ctx, httpRequest } = makeDirectExec({
      params: {
        operation: 'erechnungBatch25Repair',
        batchFilesJson: '[{"filename":"a.xml","xml":"<Invoice/>"}]',
        autoRepair: true,
        allowPlaceholderCompletion: true,
        allowMathRecalc: true,
      },
      creds: null,
      httpResponse: { totalFiles: 1, repairedCount: 1 },
    });

    const [items] = await node.execute.call(ctx);
    expect(items[0].json).toEqual({ totalFiles: 1, repairedCount: 1 });
    const reqArg = httpRequest.mock.calls[0][0] as Record<string, unknown>;
    expect(reqArg.url).toBe('https://liebreichsoftware.com/api/v1/erechnung/batch25/validate-repair');
    expect((reqArg.body as Record<string, unknown>).files).toEqual([{ filename: 'a.xml', xml: '<Invoice/>' }]);
  });

  it('executes proLicensePubkey using HTTP GET with no body', async () => {
    const node = new LiebreichDirect();
    const { ctx, httpRequest } = makeDirectExec({
      params: { operation: 'proLicensePubkey' },
      creds: null,
      httpResponse: { kid: 'lb-ed25519-50b16adf70182856', algorithm: 'Ed25519' },
    });

    const [items] = await node.execute.call(ctx);
    expect(items[0].json).toEqual({ kid: 'lb-ed25519-50b16adf70182856', algorithm: 'Ed25519' });
    const reqArg = httpRequest.mock.calls[0][0] as Record<string, unknown>;
    expect(reqArg.method).toBe('GET');
    expect(reqArg.url).toBe('https://liebreichsoftware.com/api/v1/pro-license/pubkey');
    expect(reqArg.body).toBeUndefined();
  });

  it('returns structured upgradeUrl when continueOnFail is enabled', async () => {
    const node = new LiebreichDirect();
    const { ctx } = makeDirectExec({
      params: { operation: 'dsgvoCheck', target: 'https://example.de' },
      creds: null,
      httpError: new Error('HTTP 429 rate limit exceeded'),
      continueOnFail: true,
    });

    const [items] = await node.execute.call(ctx);
    expect(items[0].json.error).toContain('429');
    expect(items[0].json.upgradeUrl).toBe('https://liebreichsoftware.com/pricing/?plan=agent-credits-19');
  });

  it('includes operation-specific upgradeUrl directly in thrown NodeOperationError on 401/402/429', async () => {
    const node = new LiebreichDirect();
    const { ctx } = makeDirectExec({
      params: { operation: 'erechnungCheck', xmlContent: '<Invoice/>' },
      creds: null,
      httpError: new Error('HTTP 429 rate limit exceeded'),
      continueOnFail: false,
    });
    await expect(node.execute.call(ctx)).rejects.toThrow(/agent-credits-19/);

    const { ctx: kgCtx } = makeDirectExec({
      params: { operation: 'kreditorenGateIngest', xmlContent: '<Invoice/>' },
      creds: null,
      httpError: new Error('HTTP 401 unauthorized'),
      continueOnFail: false,
    });
    await expect(node.execute.call(kgCtx)).rejects.toThrow(/\/de\/kreditoren-gate\//);
  });
});
