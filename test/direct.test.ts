import { describe, expect, it, vi } from 'vitest';
import type { IExecuteFunctions, INode } from 'n8n-workflow';
import {
  LiebreichDirect,
  LIEBREICH_DIRECT_ENDPOINTS,
  buildDirectRequestPayload,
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

describe('LiebreichDirect (v1.1.0 Direct REST API Node)', () => {
  it('exposes usableAsTool=true, optional credentials, and all 11 direct endpoints', () => {
    const node = new LiebreichDirect();
    expect(node.description.usableAsTool).toBe(true);
    expect(node.description.credentials?.[0]).toEqual({ name: 'liebreichApi', required: false });
    expect(Object.keys(LIEBREICH_DIRECT_ENDPOINTS)).toHaveLength(11);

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

  it('validates payloads for domain, erechnungCheck, and verifyAttestation', () => {
    expect(buildDirectRequestPayload('companyEnrich', { target: 'stripe.com' })).toEqual({
      domain: 'stripe.com',
    });
    expect(
      buildDirectRequestPayload('erechnungCheck', { xmlContent: '<Invoice/>', filename: 'inv.xml' }),
    ).toEqual({ xml: '<Invoice/>', filename: 'inv.xml' });
    expect(
      buildDirectRequestPayload('verifyAttestation', { signedReportJson: '{"proof":{"alg":"Ed25519"}}' }),
    ).toEqual({ proof: { alg: 'Ed25519' } });
    expect(() => buildDirectRequestPayload('bfsgCheck', { target: '   ' })).toThrow(/required/);
    expect(() => buildDirectRequestPayload('erechnungCheck', {})).toThrow(/Provide either/);
    expect(() => buildDirectRequestPayload('verifyAttestation', { signedReportJson: '{bad' })).toThrow(
      /valid JSON/,
    );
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
      'n8n-nodes-liebreich/1.1.2',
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

  it('includes self-serve upgradeUrl directly in thrown NodeOperationError on HTTP 429', async () => {
    const node = new LiebreichDirect();
    const { ctx } = makeDirectExec({
      params: { operation: 'erechnungCheck', xmlContent: '<Invoice/>' },
      creds: null,
      httpError: new Error('HTTP 429 rate limit exceeded'),
      continueOnFail: false,
    });

    await expect(node.execute.call(ctx)).rejects.toThrow(/agent-credits-19/);
  });
});
