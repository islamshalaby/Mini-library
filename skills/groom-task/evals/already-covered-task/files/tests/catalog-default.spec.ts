import { resolvePageSize } from '../src/catalog/defaults';
// Existing expectations; no executable runner is supplied.
const expectedDefault = resolvePageSize(undefined) === 30;
const expectedExplicit = resolvePageSize(10) === 10;
