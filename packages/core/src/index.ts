export * from './types.js';
export { evalCondition } from './conditions.js';
export { computeMetrics, validateDesign, METRIC_NAMES } from './geometry.js';
export { deriveContext, deriveBuildingClass } from './context.js';
export { evaluate, computeEnvelope, buildFacts, isValidAt, toleranceGoverned, formatNumber, unitOf } from './engine.js';
export { loadCatalog, parseCatalog, DEFAULT_CATALOG_PATH } from './load.js';
export { solve } from './solver.js';
export type { SolverInput, SolverOption, SolverResult } from './solver.js';
export { renderReport } from './report.js';
