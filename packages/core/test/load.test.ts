import { describe, expect, it } from 'vitest';
import { parseCatalog } from '../src/index.js';
import { DEFAULT_CATALOG_PATH, loadCatalog } from '../src/node.js';

describe('rule catalogue', () => {
  it('loads and validates the BW office catalogue', () => {
    const cat = loadCatalog(DEFAULT_CATALOG_PATH);
    expect(cat.id).toBe('bw-office');
    expect(cat.rules.length).toBeGreaterThan(30);
  });

  it('every non-internal rule has a source clause and a verification level', () => {
    const cat = loadCatalog(DEFAULT_CATALOG_PATH);
    for (const r of cat.rules) {
      expect(r.source.clause.length, r.id).toBeGreaterThan(0);
      expect(['official-text', 'secondary', 'unverified']).toContain(r.verification.sourceLevel);
    }
  });

  it('no DIN rule is marked official-text (office has no DIN licence)', () => {
    const cat = loadCatalog(DEFAULT_CATALOG_PATH);
    const din = cat.rules.filter((r) => r.source.doc.startsWith('DIN'));
    expect(din.length).toBeGreaterThan(0);
    for (const r of din) expect(r.verification.sourceLevel, r.id).not.toBe('official-text');
  });

  it('rejects verbatim quotes from DIN standards', () => {
    const yaml = `
id: t
version: "1"
description: t
tolerances: { riserHeight: 5, going: 5, source: x, sourceLevel: unverified }
rules:
  - id: din.x
    title: x
    source: { doc: DIN 18065, edition: x, clause: x, kind: technical_building_rule, quote: "Normtext" }
    verification: { sourceLevel: unverified, approvedBy: null, approvedOn: null }
    valid: { from: "2020-01-01" }
    check: { type: manual, instruction: x }
    severity: info
    message: x
`;
    expect(() => parseCatalog(yaml)).toThrow(/copyright/);
  });

  it('rejects unknown metrics', () => {
    const yaml = `
id: t
version: "1"
description: t
tolerances: { riserHeight: 5, going: 5, source: x, sourceLevel: unverified }
rules:
  - id: x
    title: x
    source: { doc: LBO BW, edition: x, clause: x, kind: law }
    verification: { sourceLevel: unverified, approvedBy: null, approvedOn: null }
    valid: { from: "2020-01-01" }
    check: { type: range, metric: banana, min: 1 }
    severity: error
    message: x
`;
    expect(() => parseCatalog(yaml)).toThrow();
  });
});
