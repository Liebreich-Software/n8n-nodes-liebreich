import { describe, expect, it } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const examplesDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'examples');
const files = [
  'nis2-quarterly-supplier-audit.workflow.json',
  'dach-lead-enrichment-impressum-vat.workflow.json',
  'daily-cisa-kev-epss-jira-triage.workflow.json',
];

describe('example workflows', () => {
  it.each(files)('%s exists and is valid JSON', (file) => {
    const path = join(examplesDir, file);
    expect(existsSync(path)).toBe(true);
    const parsed = JSON.parse(readFileSync(path, 'utf8'));
    expect(parsed).toBeTypeOf('object');
    expect(Array.isArray(parsed.nodes)).toBe(true);
    expect(parsed.nodes.length).toBeGreaterThan(0);
    expect(parsed.connections).toBeTypeOf('object');
  });

  it.each(files)('%s uses the liebreichPulse node type', (file) => {
    const parsed = JSON.parse(readFileSync(join(examplesDir, file), 'utf8'));
    const liebreichNodes = parsed.nodes.filter(
      (n: { type: string }) => n.type === 'n8n-nodes-liebreich.liebreichPulse',
    );
    expect(liebreichNodes.length).toBeGreaterThan(0);
    for (const n of liebreichNodes) {
      expect(n.typeVersion).toBe(1);
      expect(n.credentials?.liebreichApifyApi).toBeDefined();
      expect(['vendorPulse', 'imprintPulse', 'vatPulse', 'secPulse', 'barrierPulse', 'domainTrust', 'tenderPulse', 'atsPulse']).toContain(
        n.parameters.operation,
      );
    }
  });

  it('nis2 workflow runs vendorPulse with a budget cap', () => {
    const parsed = JSON.parse(
      readFileSync(join(examplesDir, 'nis2-quarterly-supplier-audit.workflow.json'), 'utf8'),
    );
    const pulse = parsed.nodes.find((n: { type: string }) => n.type === 'n8n-nodes-liebreich.liebreichPulse');
    expect(pulse.parameters.operation).toBe('vendorPulse');
    expect(pulse.parameters.maxTotalChargeUsd).toBeGreaterThan(0);
  });

  it('kev workflow runs secPulse', () => {
    const parsed = JSON.parse(
      readFileSync(join(examplesDir, 'daily-cisa-kev-epss-jira-triage.workflow.json'), 'utf8'),
    );
    const pulse = parsed.nodes.find((n: { type: string }) => n.type === 'n8n-nodes-liebreich.liebreichPulse');
    expect(pulse.parameters.operation).toBe('secPulse');
    expect(pulse.parameters.includeEpss).toBe(true);
  });

  it('lead enrichment workflow uses imprintPulse and vatPulse', () => {
    const parsed = JSON.parse(
      readFileSync(join(examplesDir, 'dach-lead-enrichment-impressum-vat.workflow.json'), 'utf8'),
    );
    const ops = parsed.nodes
      .filter((n: { type: string }) => n.type === 'n8n-nodes-liebreich.liebreichPulse')
      .map((n: { parameters: { operation: string } }) => n.parameters.operation)
      .sort();
    expect(ops).toEqual(['imprintPulse', 'vatPulse']);
  });
});
