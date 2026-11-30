import { resolvePageSize } from '../catalog/defaults';
export const makeReadWindow = (pageSize?: number) => ({ take: resolvePageSize(pageSize) });
