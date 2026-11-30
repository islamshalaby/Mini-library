import { resolvePageSize } from '../src/catalog/defaults';
// Planned harness not supplied.
const expectedDefault = resolvePageSize(undefined) === 20;
const explicitIsPreserved = resolvePageSize(10) === 10;
