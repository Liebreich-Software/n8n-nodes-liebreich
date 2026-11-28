import { expect, vi } from 'vitest';
import type { IExecuteFunctions, INodeExecutionData } from 'n8n-workflow';

export interface MockContextOptions {
  operation?: string;
  parameters?: Record<string, unknown>;
  items?: Array<Record<string, unknown>>;
  response?: unknown;
  httpError?: Error;
  continueOnFail?: boolean;
  credentials?: Record<string, unknown>;
}

export function createContext(opts: MockContextOptions = {}) {
  const {
    operation = 'vendorPulse',
    parameters = {},
    items = [{}],
    response = [],
    httpError,
    continueOnFail = false,
    credentials = { apiToken: 'apify_api_test_secret', baseUrl: 'https://api.apify.com/v2' },
  } = opts;

  const allParameters: Record<string, unknown> = {
    resource: 'pulse',
    operation,
    memorySize: '256',
    maxTotalChargeUsd: 0,
    runTimeoutSeconds: 120,
    ...parameters,
  };

  const inputData: INodeExecutionData[] = items.map((json) => ({ json }));

  const httpRequest = vi.fn(async () => {
    if (httpError) throw httpError;
    return response;
  });

  const ctx = {
    getInputData: () => inputData,
    getNodeParameter: (name: string, _itemIndex: number, fallbackValue?: unknown) => {
      const value = allParameters[name];
      return value === undefined ? fallbackValue : value;
    },
    getNode: () => ({
      id: 'node-id',
      name: 'Liebreich Pulse',
      type: 'n8n-nodes-liebreich.liebreichPulse',
      typeVersion: 1,
      position: [0, 0] as [number, number],
      parameters: allParameters,
    }),
    getCredentials: async () => credentials,
    continueOnFail: () => continueOnFail,
    helpers: {
      httpRequestWithAuthentication: {
        call: httpRequest,
      },
    },
  };

  return {
    ctx: ctx as unknown as IExecuteFunctions,
    httpRequest,
    allParameters,
    inputData,
  };
}

export function lastRequest(httpRequest: ReturnType<typeof vi.fn>) {
  const calls = httpRequest.mock.calls;
  expect(calls.length).toBeGreaterThan(0);
  // the mock sits on helpers.httpRequestWithAuthentication.call and is invoked as
  // call(thisArg, credentialType, requestOptions) -> recorded args [ctx, credType, options]
  return calls[calls.length - 1][2] as {
    method: string;
    url: string;
    qs: Record<string, unknown>;
    body: Record<string, unknown>;
    json: boolean;
    timeout: number;
  };
}
