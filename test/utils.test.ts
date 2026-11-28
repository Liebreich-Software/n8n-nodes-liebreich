import { describe, expect, it } from 'vitest';
import { parseListInput, sanitizeBaseUrl } from '../nodes/LiebreichPulse/LiebreichPulse.node';

describe('parseListInput', () => {
  it('splits comma-separated strings', () => {
    expect(parseListInput('a.de,b.de,c.de')).toEqual(['a.de', 'b.de', 'c.de']);
  });

  it('splits newline-separated strings', () => {
    expect(parseListInput('a.de\nb.de\nc.de')).toEqual(['a.de', 'b.de', 'c.de']);
  });

  it('handles mixed comma and newline separators', () => {
    expect(parseListInput('a.de, b.de\nc.de')).toEqual(['a.de', 'b.de', 'c.de']);
  });

  it('trims whitespace around entries', () => {
    expect(parseListInput('  a.de  ,  b.de  ')).toEqual(['a.de', 'b.de']);
  });

  it('drops empty entries', () => {
    expect(parseListInput('a.de,,b.de\n,\n')).toEqual(['a.de', 'b.de']);
  });

  it('deduplicates repeated entries preserving order', () => {
    expect(parseListInput('a.de,b.de,a.de')).toEqual(['a.de', 'b.de']);
  });

  it('accepts array input from n8n expressions', () => {
    expect(parseListInput(['a.de', ' b.de ', 'a.de', ''])).toEqual(['a.de', 'b.de']);
  });

  it('wraps scalar input', () => {
    expect(parseListInput('single.de')).toEqual(['single.de']);
  });

  it('returns empty array for null/undefined/empty', () => {
    expect(parseListInput(undefined)).toEqual([]);
    expect(parseListInput(null)).toEqual([]);
    expect(parseListInput('')).toEqual([]);
    expect(parseListInput('  ,  \n ')).toEqual([]);
  });
});

describe('sanitizeBaseUrl', () => {
  it('accepts the official Apify API URL', () => {
    expect(sanitizeBaseUrl('https://api.apify.com/v2')).toBe('https://api.apify.com/v2');
  });

  it('strips trailing slashes', () => {
    expect(sanitizeBaseUrl('https://api.apify.com/v2///')).toBe('https://api.apify.com/v2');
  });

  it('trims surrounding whitespace', () => {
    expect(sanitizeBaseUrl('  https://api.apify.com/v2  ')).toBe('https://api.apify.com/v2');
  });

  it('accepts http for local proxies', () => {
    expect(sanitizeBaseUrl('http://localhost:8080/v2')).toBe('http://localhost:8080/v2');
  });

  it('rejects non-http protocols', () => {
    expect(() => sanitizeBaseUrl('ftp://api.apify.com')).toThrow(/Unsupported protocol/);
    expect(() => sanitizeBaseUrl('file:///etc/passwd')).toThrow(/Unsupported protocol/);
  });

  it('rejects malformed URLs', () => {
    expect(() => sanitizeBaseUrl('not-a-url')).toThrow(/Invalid Apify base URL/);
    expect(() => sanitizeBaseUrl('')).toThrow(/Invalid Apify base URL/);
  });
});
