import { randomUUID } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';

export const requestIdHeader = 'x-request-id';
const canonicalUuid =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** Preserves one canonical UUID with an RFC variant and version 1–8, or generates v4. */
export function resolveRequestId(value: string | string[] | undefined): string {
  return typeof value === 'string' && canonicalUuid.test(value)
    ? value
    : randomUUID();
}

/** Echoes the resolved ID and returns it for pino-http to store on req.id. */
export function generateHttpRequestId(
  req: IncomingMessage,
  res: ServerResponse,
): string {
  const requestId = resolveRequestId(req.headers[requestIdHeader]);
  res.setHeader(requestIdHeader, requestId);
  return requestId;
}
