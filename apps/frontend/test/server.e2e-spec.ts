import { readFile } from 'node:fs/promises';
import { request as httpRequest } from 'node:http';
import { createServer, type AddressInfo } from 'node:net';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  createServerHarness,
  freePort,
  frontendDir,
  waitForServer,
} from './built-server.ts';

describe('built frontend server', () => {
  const harnesses: Array<Awaited<ReturnType<typeof createServerHarness>>> = [];

  afterEach(async () => {
    for (const harness of harnesses.splice(0)) {
      await harness.dispose();
    }
  });

  async function startBuiltServer(extraEnv: NodeJS.ProcessEnv = {}) {
    const harness = await createServerHarness();
    harnesses.push(harness);
    const port = await freePort();
    const baseUrl = `http://127.0.0.1:${port}`;
    const server = harness.launch({ PORT: String(port), ...extraEnv }, [
      'server/main.ts',
      '--mode',
      'production',
    ]);
    await waitForServer(baseUrl, server.child);
    return { baseUrl, harness, server };
  }

  it('serves a plain SSR page without demo content and loads referenced assets', async () => {
    const { baseUrl, server } = await startBuiltServer();
    const response = await fetch(`${baseUrl}/ar`);
    expect(response.status).toBe(200);
    expect(response.headers.get('x-powered-by')).toBeNull();
    const html = await response.text();

    expect(html).toContain('المكتبة الصغيرة');
    expect(html).not.toContain('React Router Docs');
    expect(html).not.toContain('Join Discord');
    expect(html).not.toContain("What's next?");
    expect(html).not.toContain('What&#x27;s next?');
    expect(html).not.toContain('Hello from Express');
    expect(html).not.toContain('New React Router App');

    const assetUrls = [
      ...html.matchAll(/(?:href|src)="(\/assets\/[^"]+)"/gi),
    ].map((match) => match[1]);
    expect(assetUrls.length).toBeGreaterThan(0);
    for (const assetUrl of assetUrls) {
      const assetResponse = await fetch(`${baseUrl}${assetUrl}`);
      expect(assetResponse.status).toBe(200);
    }

    expect(server.output()).toContain('Frontend server listening.');
  });

  it('contains no remote font addresses or dark-mode styles in HTML or CSS', async () => {
    const { baseUrl } = await startBuiltServer();
    const response = await fetch(`${baseUrl}/ar`);
    const html = await response.text();

    expect(html).not.toMatch(/fonts\.googleapis\.com/i);
    expect(html).not.toMatch(/fonts\.gstatic\.com/i);
    expect(html).not.toMatch(
      /<link[^>]+rel="stylesheet"[^>]+href="(?:https?:)?\/\//i,
    );
    expect(html).not.toMatch(/dark:/i);

    const stylesheetUrls = [
      ...html.matchAll(/<link[^>]+rel="stylesheet"[^>]+href="([^"]+)"/gi),
    ].map((match) => match[1]);
    expect(stylesheetUrls.length).toBeGreaterThan(0);

    for (const href of stylesheetUrls) {
      const cssResponse = await fetch(`${baseUrl}${href}`);
      expect(cssResponse.status).toBe(200);
      const css = await cssResponse.text();
      expect(css).not.toMatch(/fonts\.googleapis\.com/i);
      expect(css).not.toMatch(/fonts\.gstatic\.com/i);
      expect(css).not.toMatch(/url\(\s*['"]?(?:https?:)?\/\//i);
      expect(css).not.toMatch(/prefers-color-scheme:\s*dark/i);
      expect(css).not.toMatch(/color-scheme:\s*dark/i);
    }
  });

  it('returns 404 HTML for unknown pages and plain 404 without HTML for missing /assets', async () => {
    const { baseUrl } = await startBuiltServer();

    const unknownPage = await fetch(`${baseUrl}/does-not-exist`);
    expect(unknownPage.status).toBe(404);
    expect(unknownPage.headers.get('content-type')).toMatch(/text\/html/i);

    const missingAsset = await fetch(`${baseUrl}/assets/does-not-exist.js`);
    expect(missingAsset.status).toBe(404);
    expect(missingAsset.headers.get('content-type')).toMatch(/text\/plain/i);
    const body = await missingAsset.text();
    expect(body).not.toMatch(/<html/i);
    expect(body).not.toMatch(/<!doctype/i);
  });

  it('never logs query string or header markers on success or 404 responses', async () => {
    const queryMarker = 'E2E_QUERY_SECRET_41a';
    const headerMarker = 'E2E_HEADER_SECRET_92b';
    const { baseUrl, server } = await startBuiltServer();

    const ok = await fetch(`${baseUrl}/ar?token=${queryMarker}`, {
      headers: { 'x-test-secret': headerMarker },
    });
    expect(ok.status).toBe(200);

    const missing = await fetch(
      `${baseUrl}/missing-page?token=${queryMarker}`,
      { headers: { 'x-test-secret': headerMarker } },
    );
    expect(missing.status).toBe(404);

    const output = server.output();
    expect(output).not.toContain(queryMarker);
    expect(output).not.toContain(headerMarker);
  });

  it('rejects malformed encoded paths and manifest paths without logging them', async () => {
    const pathMarker = 'E2E_MALFORMED_PATH_55c';
    const manifestMarker = 'E2E_MANIFEST_PATH_66d';
    const { baseUrl, server } = await startBuiltServer();

    const badPath = await fetch(`${baseUrl}/activate/${pathMarker}%E0`);
    expect(badPath.status).toBe(400);
    expect(badPath.headers.get('content-type')).toMatch(/text\/plain/i);
    const badPathBody = await badPath.text();
    expect(badPathBody).not.toContain(pathMarker);

    const badManifest = await fetch(
      `${baseUrl}/__manifest?version=test&paths=/${manifestMarker}%25E0`,
    );
    expect(badManifest.status).toBe(400);
    expect(badManifest.headers.get('content-type')).toMatch(/text\/plain/i);
    const badManifestBody = await badManifest.text();
    expect(badManifestBody).not.toContain(manifestMarker);

    const output = server.output();
    expect(output).not.toContain(pathMarker);
    expect(output).not.toContain(manifestMarker);
    expect(output).not.toContain('could not be decoded');
  });

  it('rejects dot-segment manifest bypasses sent raw over HTTP without logging them', async () => {
    const marker = 'E2E_DOTSEG_BYPASS_77e';
    const { baseUrl, server } = await startBuiltServer();
    const { port } = new URL(baseUrl);

    // Read the real manifest version from the built HTML so React Router would
    // reach decodePath if the guard were bypassed (version=test returns 204 early).
    const homeResponse = await fetch(`${baseUrl}/ar`);
    const html = await homeResponse.text();
    const versionMatch = html.match(/manifest-([a-zA-Z0-9_-]+)\.js/);
    expect(versionMatch).not.toBeNull();
    const version = versionMatch![1];

    const rawPaths = [
      `/x/../__manifest?version=${encodeURIComponent(version)}&paths=/a%0A${marker}%25E0`,
      `/./__manifest?version=${encodeURIComponent(version)}&paths=/${marker}%25E0`,
      `/%2e/__manifest?version=${encodeURIComponent(version)}&paths=/${marker}%25E0`,
      `/x/..\\__manifest?version=${encodeURIComponent(version)}&paths=/${marker}%25E0`,
    ];

    for (const rawTarget of rawPaths) {
      const result = await new Promise<{ status: number; body: string }>(
        (done, reject) => {
          const req = httpRequest(
            {
              host: '127.0.0.1',
              port: Number(port),
              method: 'GET',
              path: rawTarget,
            },
            (res) => {
              let body = '';
              res.on('data', (chunk) => {
                body += String(chunk);
              });
              res.on('end', () => done({ status: res.statusCode ?? 0, body }));
            },
          );
          req.on('error', reject);
          req.end();
        },
      );
      expect(result.status).toBe(400);
      expect(result.body).not.toContain(marker);
    }

    const output = server.output();
    expect(output).not.toContain(marker);
    expect(output).not.toContain('could not be decoded');
  });

  it.each([
    {
      name: 'invalid PORT',
      env: { PORT: 'abc' },
      expectedText: 'PORT',
      forbiddenText: 'abc',
    },
    {
      name: 'empty HOST',
      env: { HOST: '' },
      expectedText: 'HOST',
      forbiddenText: undefined,
    },
    {
      name: 'conflicting NODE_ENV=test',
      env: { NODE_ENV: 'test' },
      expectedText: 'NODE_ENV',
      forbiddenText: 'test',
    },
    {
      name: 'conflicting NODE_ENV=development',
      env: { NODE_ENV: 'development' },
      expectedText: 'NODE_ENV',
      forbiddenText: 'development',
    },
  ])(
    'exits with code 1 and a safe message for $name',
    async ({ env, expectedText, forbiddenText }) => {
      const harness = await createServerHarness();
      harnesses.push(harness);
      const server = harness.launch(env, [
        'server/main.ts',
        '--mode',
        'production',
      ]);
      const code = await harness.exited(server.child);
      expect(code).toBe(1);
      const output = server.output();
      expect(output).toContain(expectedText);
      if (forbiddenText !== undefined) {
        expect(output).not.toContain(forbiddenText);
      }
    },
  );

  it('exits with code 1 and a fixed message when the port is already occupied', async () => {
    const blocker = createServer();
    await new Promise<void>((done) => blocker.listen(0, '127.0.0.1', done));
    const { port } = blocker.address() as AddressInfo;
    try {
      const harness = await createServerHarness();
      harnesses.push(harness);
      const server = harness.launch({ PORT: String(port) }, [
        'server/main.ts',
        '--mode',
        'production',
      ]);
      const code = await harness.exited(server.child);
      expect(code).toBe(1);
      const output = server.output();
      expect(output).toContain('Failed to start frontend server.');
      expect(output).not.toContain('EADDRINUSE');
    } finally {
      await new Promise<void>((done) => blocker.close(() => done()));
    }
  });

  it('serves the same plain page in development mode without opening Vite HMR on port 24678', async () => {
    const harness = await createServerHarness();
    harnesses.push(harness);
    const port = await freePort();
    const baseUrl = `http://127.0.0.1:${port}`;
    const server = harness.launch({ PORT: String(port) }, [
      '--conditions',
      'development',
      'server/main.ts',
      '--mode',
      'development',
    ]);
    await waitForServer(baseUrl, server.child, 15000);
    const response = await fetch(`${baseUrl}/ar`);
    expect(response.status).toBe(200);
    const html = await response.text();
    expect(html).toContain('المكتبة الصغيرة');
    expect(html).not.toMatch(/fonts\.googleapis\.com/i);
    expect(html).not.toMatch(/dark:/i);

    // TD-075: every header but the policy, which would stop the reload client.
    expect(response.headers.get('content-security-policy')).toBeNull();
    expect(html).not.toContain('nonce=');
    expect(response.headers.get('x-frame-options')).toBe('DENY');
    expect(response.headers.get('x-content-type-options')).toBe('nosniff');

    // Ensure Vite did not open a second listener on default HMR port 24678.
    const probe = createServer();
    await expect(
      new Promise<void>((done, reject) => {
        probe.once('error', reject);
        probe.listen(24678, '127.0.0.1', done);
      }),
    ).resolves.toBeUndefined();
    await new Promise<void>((done) => probe.close(() => done()));
  });

  it('does not depend on cross-env or morgan in the frontend manifest', async () => {
    const manifest = JSON.parse(
      await readFile(resolve(frontendDir, 'package.json'), 'utf8'),
    );
    expect(manifest.dependencies?.['cross-env']).toBeUndefined();
    expect(manifest.devDependencies?.['cross-env']).toBeUndefined();
    expect(manifest.dependencies?.morgan).toBeUndefined();
    expect(manifest.devDependencies?.['@types/morgan']).toBeUndefined();
    expect(manifest.scripts?.['frontend:dev']).not.toContain('cross-env');
  });
});
