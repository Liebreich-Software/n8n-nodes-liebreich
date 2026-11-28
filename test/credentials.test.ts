import { describe, expect, it } from 'vitest';
import { LiebreichApifyApi } from '../credentials/LiebreichApifyApi.credentials';

describe('LiebreichApifyApi credentials', () => {
  const cred = new LiebreichApifyApi();

  it('has the official credential name', () => {
    expect(cred.name).toBe('liebreichApifyApi');
  });

  it('has the official display name', () => {
    expect(cred.displayName).toBe('Liebreich Software (Apify API Token)');
  });

  it('exposes apiToken as a required password field', () => {
    const apiToken = cred.properties.find((p) => p.name === 'apiToken');
    expect(apiToken).toBeDefined();
    expect(apiToken?.type).toBe('string');
    expect(apiToken?.typeOptions?.password).toBe(true);
    expect(apiToken?.required).toBe(true);
  });

  it('exposes baseUrl with the official Apify default', () => {
    const baseUrl = cred.properties.find((p) => p.name === 'baseUrl');
    expect(baseUrl).toBeDefined();
    expect(baseUrl?.default).toBe('https://api.apify.com/v2');
    expect(baseUrl?.required).toBe(true);
  });

  it('authenticates via Bearer header expression, never query param', () => {
    expect(cred.authenticate).toBeDefined();
    expect(cred.authenticate.type).toBe('generic');
    const headers = (cred.authenticate as { properties: { headers: Record<string, string> } }).properties.headers;
    expect(headers.Authorization).toBe('=Bearer {{$credentials.apiToken}}');
  });

  it('tests credentials against GET /users/me on the configured base URL', () => {
    expect(cred.test).toBeDefined();
    const req = cred.test.request;
    expect(req.method).toBe('GET');
    expect(req.url).toBe('/users/me');
    expect(req.baseURL).toBe('={{$credentials.baseUrl}}');
  });

  it('links to Liebreich Software documentation', () => {
    expect(cred.documentationUrl).toBe('https://liebreichsoftware.com/integrations.html');
  });
});
