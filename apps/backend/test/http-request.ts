import { once } from 'node:events';
import type { Server } from 'node:http';
import { Socket } from 'node:net';

/** Collects writes while the real HTTP server parses bytes in process. */
class MemorySocket extends Socket {
  readonly chunks: string[] = [];

  override _read(): void {
    // The fixture feeds request bytes directly through push().
  }

  override _write(
    chunk: Buffer | string,
    _encoding: BufferEncoding,
    done: () => void,
  ): void {
    this.chunks.push(chunk.toString());
    done();
  }

  override _writev(
    entries: { chunk: Buffer | string }[],
    done: () => void,
  ): void {
    this.chunks.push(...entries.map(({ chunk }) => chunk.toString()));
    done();
  }
}

/** Sends an HTTP/1.1 request through Node's parser, preserving duplicate header lines. */
async function sendHttp(
  server: Server,
  requestLines: string[],
): Promise<string> {
  const socket = new MemorySocket();
  try {
    const done = once(socket, 'finish', { signal: AbortSignal.timeout(2000) });
    server.emit('connection', socket);
    socket.push(Buffer.from(requestLines.join('\r\n')));
    await done;
    return socket.chunks.join('');
  } finally {
    socket.destroy();
  }
}

export interface HttpResponse {
  status: number;
  headers: Record<string, string>;
  text: string;
  body: Record<string, unknown>;
}

/** Exercises Node and Nest without opening a sandbox-restricted TCP listener. */
export async function request(
  server: Server,
  method: string,
  path: string,
  body?: string,
  headers: Record<string, string> = {},
): Promise<HttpResponse> {
  const response = await sendHttp(server, [
    `${method} ${path} HTTP/1.1`,
    'Host: localhost',
    'Connection: close',
    ...Object.entries(headers).map(([name, value]) => `${name}: ${value}`),
    ...(body === undefined
      ? []
      : [`Content-Length: ${Buffer.byteLength(body)}`]),
    '',
    body ?? '',
  ]);
  const boundary = response.indexOf('\r\n\r\n');
  const lines = response.slice(0, boundary).split('\r\n');
  const fields = Object.fromEntries(
    lines.slice(1).map((line) => {
      const colon = line.indexOf(':');
      return [line.slice(0, colon).toLowerCase(), line.slice(colon + 1).trim()];
    }),
  );
  const text = response.slice(boundary + 4);
  return {
    status: Number(lines[0].split(' ')[1]),
    headers: fields,
    text,
    body:
      text && fields['content-type']?.includes('json') ? JSON.parse(text) : {},
  };
}
