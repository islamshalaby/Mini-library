// @vitest-environment node
import { PassThrough } from 'node:stream';
import { createServer } from 'node:http';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createFrontendExpressApp,
  parseServerMode,
  startFrontendServer,
} from './main.ts';

describe('parseServerMode', () => {
  it('accepts --mode development and --mode production', () => {
    expect(parseServerMode(['--mode', 'development'])).toBe('development');
    expect(parseServerMode(['--mode', 'production'])).toBe('production');
  });

  it.each([
    [[]],
    [['--mode']],
    [['--mode', 'test']],
    [['--mode', 'staging']],
    [['--extra', 'value']],
    [['--mode', 'development', '--mode', 'production']],
  ])('rejects invalid CLI arguments %j', (args) => {
    expect(() => parseServerMode(args)).toThrow('Invalid frontend server mode');
  });
});

describe('createFrontendExpressApp', () => {
  const tempDirs: string[] = [];

  afterEach(async () => {
    vi.restoreAllMocks();
    for (const dir of tempDirs.splice(0)) {
      await rm(dir, { recursive: true, force: true });
    }
  });

  async function listenOnRandomPort(
    app: ReturnType<typeof createFrontendExpressApp>,
  ) {
    const server = createServer(app);
    await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
    const { port } = server.address() as AddressInfo;
    return {
      url: `http://127.0.0.1:${port}`,
      close: () => new Promise<void>((done) => server.close(() => done())),
    };
  }

  it('serves static assets and returns a plain 404 for missing /assets files without calling the page handler', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'minilib-static-'));
    tempDirs.push(dir);
    await writeFile(join(dir, 'hello.txt'), 'static-ok', 'utf8');

    const pageHandler = vi.fn((_req, res) => {
      res.status(200).send('<html>page</html>');
    });
    const app = createFrontendExpressApp({
      clientDir: dir,
      assetsDir: dir,
      requestHandler: pageHandler,
    });
    const server = await listenOnRandomPort(app);
    try {
      const ok = await fetch(`${server.url}/assets/hello.txt`);
      expect(ok.status).toBe(200);
      expect(await ok.text()).toBe('static-ok');
      expect(ok.headers.get('x-powered-by')).toBeNull();

      const missing = await fetch(`${server.url}/assets/missing.js`);
      expect(missing.status).toBe(404);
      expect(missing.headers.get('content-type')).toMatch(/text\/plain/i);
      const body = await missing.text();
      expect(body).not.toMatch(/<html/i);
      expect(pageHandler).not.toHaveBeenCalled();
    } finally {
      await server.close();
    }
  });

  it('handles thrown request errors safely without logging or returning raw details', async () => {
    const sentinel = 'THROWN_ERROR_SENTINEL_991';
    const querySentinel = 'QUERY_SENTINEL_882';
    const headerSentinel = 'HEADER_SENTINEL_773';
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const app = createFrontendExpressApp({
      requestHandler: (_req, _res, next) => {
        next(new Error(sentinel));
      },
    });
    const server = await listenOnRandomPort(app);
    try {
      const response = await fetch(
        `${server.url}/boom?secret=${querySentinel}`,
        { headers: { 'x-secret': headerSentinel } },
      );
      expect(response.status).toBe(500);
      const body = await response.text();
      expect(body).not.toContain(sentinel);
      expect(body).not.toContain(querySentinel);
      expect(body).not.toContain(headerSentinel);

      const logged = errorSpy.mock.calls.flat().map(String).join(' ');
      expect(logged).toContain('Frontend server error.');
      expect(logged).not.toContain(sentinel);
      expect(logged).not.toContain(querySentinel);
      expect(logged).not.toContain(headerSentinel);
    } finally {
      await server.close();
    }
  });

  it('handles errors after response headers are sent without logging raw details', async () => {
    const sentinel = 'STREAM_ERROR_SENTINEL_664';
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const app = createFrontendExpressApp({
      requestHandler: (_req, res, next) => {
        const stream = new PassThrough();
        res.status(200).type('text/html');
        stream.pipe(res);
        stream.write('<!DOCTYPE html><html><body>partial');
        setTimeout(() => {
          next(new Error(sentinel));
        }, 10);
      },
    });
    const server = await listenOnRandomPort(app);
    try {
      const response = await fetch(`${server.url}/stream-boom`);
      try {
        await response.text();
      } catch {
        // Terminated stream after headers sent is expected.
      }
      const logged = errorSpy.mock.calls.flat().map(String).join(' ');
      expect(logged).toContain('Frontend server error.');
      expect(logged).not.toContain(sentinel);
    } finally {
      await server.close();
    }
  });
});

describe('startFrontendServer', () => {
  it('fails safely with a fixed error when the port is already occupied', async () => {
    const blocker = createServer();
    await new Promise<void>((done) => blocker.listen(0, '127.0.0.1', done));
    const { port } = blocker.address() as AddressInfo;
    try {
      let caught: unknown;
      try {
        await startFrontendServer({
          env: { HOST: '127.0.0.1', PORT: String(port) },
          mode: 'production',
          requestHandler: (_req, res) => {
            res.status(200).send('ok');
          },
        });
      } catch (error) {
        caught = error;
      }
      expect(caught).toBeInstanceOf(Error);
      const message = (caught as Error).message;
      expect(message).toBe('Failed to start frontend server.');
      expect(message).not.toContain('EADDRINUSE');
    } finally {
      await new Promise<void>((done) => blocker.close(() => done()));
    }
  });
});

describe('the security headers by mode', () => {
  async function answer(
    options: Parameters<typeof createFrontendExpressApp>[0],
  ) {
    const server = createServer(createFrontendExpressApp(options));
    await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
    const { port } = server.address() as AddressInfo;
    try {
      return await fetch(`http://127.0.0.1:${port}/ar`);
    } finally {
      await new Promise<void>((done) => server.close(() => done()));
    }
  }

  const page: NonNullable<
    Parameters<typeof createFrontendExpressApp>[0]
  >['requestHandler'] = (_req, res) => {
    res.type('html').send(String(res.locals['cspNonce']));
  };

  it('gives the page handler the nonce its policy names', async () => {
    const response = await answer({ requestHandler: page });
    const nonce = await response.text();
    expect(response.headers.get('content-security-policy')).toContain(
      `'nonce-${nonce}'`,
    );
  });

  it('leaves only the policy and the nonce off when told to', async () => {
    const response = await answer({
      requestHandler: page,
      contentPolicy: false,
    });
    expect(response.headers.get('content-security-policy')).toBeNull();
    expect(await response.text()).toBe('undefined');
    expect(response.headers.get('x-frame-options')).toBe('DENY');
    expect(response.headers.get('x-content-type-options')).toBe('nosniff');
  });

  it('keeps the headers on the answer to an unexpected server error', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const response = await answer({
      requestHandler: () => {
        throw new Error('unexpected');
      },
    });
    expect(response.status).toBe(500);
    expect(response.headers.get('x-content-type-options')).toBe('nosniff');
    expect(response.headers.get('referrer-policy')).toBe('no-referrer');
    expect(response.headers.get('cross-origin-resource-policy')).toBe(
      'same-origin',
    );
    expect(response.headers.get('content-security-policy')).toBeNull();
    vi.restoreAllMocks();
  });
});
