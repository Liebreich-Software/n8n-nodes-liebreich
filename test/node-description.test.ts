import { describe, expect, it } from 'vitest';
import { LiebreichPulse, LIEBREICH_ACTORS } from '../nodes/LiebreichPulse/LiebreichPulse.node';

describe('LiebreichPulse node description', () => {
  const node = new LiebreichPulse();
  const desc = node.description;

  it('has the official node name', () => {
    expect(desc.name).toBe('liebreichPulse');
  });

  it('is usable as an AI Agent tool', () => {
    expect(desc.usableAsTool).toBe(true);
  });

  it('requires the liebreichApifyApi credential', () => {
    expect(desc.credentials).toEqual([{ name: 'liebreichApifyApi', required: true }]);
  });

  it('uses the bundled SVG icon', () => {
    expect(desc.icon).toBe('file:liebreich.svg');
  });

  it('has main input and output', () => {
    expect(desc.inputs).toEqual(['main']);
    expect(desc.outputs).toEqual(['main']);
  });

  it('exposes all 8 operations', () => {
    const operationProp = desc.properties.find((p) => p.name === 'operation');
    expect(operationProp).toBeDefined();
    const values = (operationProp?.options as Array<{ value: string }>).map((o) => o.value);
    expect(values.sort()).toEqual(Object.keys(LIEBREICH_ACTORS).sort());
    expect(values).toHaveLength(8);
  });

  it('maps every operation to a liebreich-software~ actor id', () => {
    for (const actor of Object.values(LIEBREICH_ACTORS)) {
      expect(actor).toMatch(/^liebreich-software~[a-z0-9-]+$/);
    }
  });

  it('offers 256/512 MB memory options', () => {
    const mem = desc.properties.find((p) => p.name === 'memorySize');
    expect(mem?.options).toEqual([
      { name: '256 MB', value: '256' },
      { name: '512 MB', value: '512' },
    ]);
  });

  it('has maxTotalChargeUsd budget guardrail defaulting to 0', () => {
    const cap = desc.properties.find((p) => p.name === 'maxTotalChargeUsd');
    expect(cap?.type).toBe('number');
    expect(cap?.default).toBe(0);
  });

  it('clamps actor timeout to 30-300 seconds', () => {
    const timeout = desc.properties.find((p) => p.name === 'runTimeoutSeconds');
    expect(timeout?.typeOptions?.minValue).toBe(30);
    expect(timeout?.typeOptions?.maxValue).toBe(300);
  });

  it('defines required list parameters for every operation', () => {
    const requiredByOp: Record<string, string> = {
      vendorPulse: 'vendors',
      imprintPulse: 'domains',
      vatPulse: 'queries',
      secPulse: 'cveIds',
      barrierPulse: 'urls',
      domainTrust: 'domains',
      atsPulse: 'companyTargets',
    };
    for (const [op, param] of Object.entries(requiredByOp)) {
      const prop = desc.properties.find(
        (p) => p.name === param && (p.displayOptions?.show?.operation as string[] | undefined)?.includes(op),
      );
      expect(prop, `${op}.${param}`).toBeDefined();
      expect(prop?.required).toBe(true);
      expect(prop?.displayOptions?.show?.operation).toContain(op);
    }
  });
});
