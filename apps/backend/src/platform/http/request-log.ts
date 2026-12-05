import type { IncomingMessage, ServerResponse } from 'node:http';
import { stdSerializers } from 'pino';

/** Projects request metadata with a path, resolved ID, and allowlisted headers. */
export function serializeHttpRequest(incoming: IncomingMessage) {
  const { id, method, url, headers, remoteAddress, remotePort } =
    stdSerializers.req(incoming);
  return {
    id,
    method,
    url: url?.split(/[?#]/, 1)[0],
    headers: {
      host: headers?.host,
      'user-agent': headers?.['user-agent'],
      'content-type': headers?.['content-type'],
      'content-length': headers?.['content-length'],
      accept: headers?.accept,
      ...credentialHeader('authorization', headers?.authorization),
      ...credentialHeader('cookie', headers?.cookie),
      ...credentialHeader(
        'proxy-authorization',
        headers?.['proxy-authorization'],
      ),
    },
    remoteAddress,
    remotePort,
  };
}

/** Projects the HTTP status and safe response headers, marking any set-cookie value. */
export function serializeHttpResponse(response: ServerResponse) {
  const { statusCode, headers } = stdSerializers.res(response);
  return {
    statusCode,
    headers: {
      'content-type': headers?.['content-type'],
      'content-length': headers?.['content-length'],
      'x-request-id': headers?.['x-request-id'],
      ...credentialHeader('set-cookie', headers?.['set-cookie']),
    },
  };
}

/** Emits a marker only for a header that was actually present. */
function credentialHeader(name: string, value: unknown) {
  return value === undefined ? {} : { [name]: '[Redacted]' };
}
