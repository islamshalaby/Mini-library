import { IncomingMessage, ServerResponse } from 'node:http';
import { Socket } from 'node:net';
import { describe, expect, it } from 'vitest';
import { generateHttpRequestId, resolveRequestId } from './request-id.js';

const suppliedId = '01234567-89AB-4DEF-8123-456789ABCDEF';
const generatedId =
  /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/;

describe('request ID resolution', () => {
  it.each([suppliedId, suppliedId.toLowerCase()])(
    'preserves canonical UUID %s and its original case',
    (id) => expect(resolveRequestId(id)).toBe(id),
  );

  it.each(['1', '2', '3', '4', '5', '6', '7', '8'])(
    'preserves version %s with each RFC variant nibble',
    (version) => {
      for (const variant of ['8', '9', 'A', 'b']) {
        const id = `01234567-89AB-${version}DEF-${variant}123-456789ABCDEF`;
        expect(resolveRequestId(id)).toBe(id);
      }
    },
  );

  it.each([
    { value: undefined },
    { value: '' },
    { value: 'untrusted-id' },
    { value: ` ${suppliedId}` },
    { value: `${suppliedId}\n` },
    { value: `${suppliedId}, ${suppliedId}` },
    { value: [suppliedId, suppliedId] },
    { value: [suppliedId] },
    { value: '00000000-0000-0000-0000-000000000000' },
    { value: 'ffffffff-ffff-ffff-ffff-ffffffffffff' },
    { value: '01234567-89AB-0DEF-8123-456789ABCDEF' },
    { value: '01234567-89AB-9DEF-8123-456789ABCDEF' },
    { value: '01234567-89AB-4DEF-0123-456789ABCDEF' },
    { value: '01234567-89AB-4DEF-C123-456789ABCDEF' },
  ])('generates a fresh v4 UUID for $value', ({ value }) => {
    const first = resolveRequestId(value);
    const second = resolveRequestId(value);
    expect(first).toMatch(generatedId);
    expect(second).toMatch(generatedId);
    expect(first).not.toBe(second);
  });

  it('echoes the ID returned to pino-http', () => {
    const socket = new Socket();
    try {
      const req = new IncomingMessage(socket);
      req.headers = { 'x-request-id': suppliedId };
      const res = new ServerResponse(req);

      const id = generateHttpRequestId(req, res);

      expect(id).toBe(suppliedId);
      expect(res.getHeader('x-request-id')).toBe(id);
    } finally {
      socket.destroy();
    }
  });
});
