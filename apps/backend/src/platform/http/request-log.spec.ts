import { IncomingMessage } from 'node:http';
import { Socket } from 'node:net';
import { expect, it } from 'vitest';
import { serializeHttpRequest } from './request-log.js';

it.each([
  '/reset#SENTINEL_FRAGMENT',
  '/reset?token=SENTINEL_QUERY#SENTINEL_FRAGMENT',
])('logs only the path of %s', (url) => {
  const socket = new Socket();
  try {
    const request = new IncomingMessage(socket);
    request.url = url;
    expect(serializeHttpRequest(request).url).toBe('/reset');
  } finally {
    socket.destroy();
  }
});
