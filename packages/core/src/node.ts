/** Node-only helpers (file access). Browser code uses parseCatalog with the YAML text. */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseCatalog } from './load.js';
import type { RuleCatalog } from './types.js';

export function loadCatalog(path: string): RuleCatalog {
  return parseCatalog(readFileSync(path, 'utf8'));
}

/** The BW office catalogue shipped in /rules. */
export const DEFAULT_CATALOG_PATH = fileURLToPath(new URL('../../../rules/bw-office.yaml', import.meta.url));
