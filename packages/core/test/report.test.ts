import { describe, expect, it } from 'vitest';
import { computeEnvelope, computeMetrics, evaluate, renderReport } from '../src/index.js';
import { DEFAULT_CATALOG_PATH, loadCatalog } from '../src/node.js';
import { goodStair, officeCtx } from './fixtures.js';

describe('renderReport', () => {
  it('renders the key sections and the unverified warning', () => {
    const catalog = loadCatalog(DEFAULT_CATALOG_PATH);
    const ctx = officeCtx();
    const design = goodStair();
    const metrics = computeMetrics(design);
    const md = renderReport({ projectName: 'Test', catalog, ctx, design, metrics, evaluation: evaluate(catalog, ctx, design, metrics), envelope: computeEnvelope(catalog, ctx, 'required') });
    expect(md).toContain('# Treppennachweis – Treppe T1');
    expect(md).toContain('Achtung – Entwurfsstand');
    expect(md).toContain('Gebäudeklasse 4');
    expect(md).toContain('asr.a18.going');
    expect(md).toContain('Checkliste');
  });
});
