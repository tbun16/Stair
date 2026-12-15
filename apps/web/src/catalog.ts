import { parseCatalog } from '@stair/core';
import yamlText from '../../../rules/bw-office.yaml?raw';

/** The rule catalogue is bundled at build time from /rules (single source of truth). */
export const catalog = parseCatalog(yamlText);
