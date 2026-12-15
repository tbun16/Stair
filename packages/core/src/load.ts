import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import { z } from 'zod';
import { METRIC_NAMES } from './geometry.js';
import type { Condition, RuleCatalog } from './types.js';

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'ISO date YYYY-MM-DD expected');
const level = z.enum(['official-text', 'secondary', 'unverified']);
const metric = z.enum(METRIC_NAMES);

const condition: z.ZodType<Condition> = z.lazy(() =>
  z.union([
    z.object({ all: z.array(condition).min(1) }).strict(),
    z.object({ any: z.array(condition).min(1) }).strict(),
    z.object({ not: condition }).strict(),
    z.object({
      fact: z.string().min(1),
      op: z.enum(['eq', 'ne', 'gt', 'gte', 'lt', 'lte', 'in']),
      value: z.union([z.number(), z.boolean(), z.string(), z.array(z.union([z.number(), z.string()]))]),
    }).strict(),
  ]),
);

const check = z.discriminatedUnion('type', [
  z.object({ type: z.literal('range'), metric, min: z.number().optional(), max: z.number().optional() })
    .strict()
    .refine((c) => c.min !== undefined || c.max !== undefined, 'range check needs min or max'),
  z.object({ type: z.literal('equals'), metric, value: z.union([z.number(), z.boolean()]) }).strict(),
  z.object({ type: z.literal('manual'), instruction: z.string().min(1) }).strict(),
]);

const rule = z.object({
  id: z.string().regex(/^[a-z0-9][a-z0-9.\-]*$/, 'lowercase id with dots/dashes'),
  title: z.string().min(1),
  source: z.object({
    doc: z.string().min(1),
    edition: z.string().min(1),
    clause: z.string().min(1),
    kind: z.enum(['law', 'technical_building_rule', 'workplace_rule', 'standard', 'internal']),
    url: z.string().url().optional(),
    quote: z.string().optional(),
  }).strict(),
  verification: z.object({
    sourceLevel: level,
    checkedAgainst: z.string().optional(),
    approvedBy: z.string().nullable(),
    approvedOn: isoDate.nullable(),
    note: z.string().optional(),
  }).strict(),
  valid: z.object({ from: isoDate, to: isoDate.nullable().optional() }).strict(),
  appliesWhen: condition.optional(),
  check,
  severity: z.enum(['error', 'warning', 'info']),
  message: z.string().min(1),
  limitIncludesTolerance: z.boolean().optional(),
}).strict()
  // DIN texts are copyrighted: never store quotes from standards.
  .refine((r) => !(r.source.quote && (r.source.kind === 'standard' || r.source.doc.startsWith('DIN'))), {
    message: 'No verbatim quotes from DIN standards (copyright)',
  });

const catalogSchema = z.object({
  id: z.string().min(1),
  version: z.string().min(1),
  description: z.string().min(1),
  tolerances: z.object({ riserHeight: z.number().min(0), going: z.number().min(0), source: z.string(), sourceLevel: level }).strict(),
  rules: z.array(rule).min(1),
}).strict();

export function parseCatalog(yamlText: string): RuleCatalog {
  const catalog = catalogSchema.parse(parse(yamlText)) as RuleCatalog;
  const seen = new Set<string>();
  for (const r of catalog.rules) {
    if (seen.has(r.id)) throw new Error(`Duplicate rule id ${r.id}`);
    seen.add(r.id);
  }
  return catalog;
}

export function loadCatalog(path: string): RuleCatalog {
  return parseCatalog(readFileSync(path, 'utf8'));
}

/** The BW office catalogue shipped in /rules. */
export const DEFAULT_CATALOG_PATH = fileURLToPath(new URL('../../../rules/bw-office.yaml', import.meta.url));
