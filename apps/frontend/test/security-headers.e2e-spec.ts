/**
 * The response headers of TD-075 (TDR-022), one check for every kind of response
 * the frontend server can send. Expected values are written from that table.
 */
import { readdir } from 'node:fs/promises';
import { request as httpRequest } from 'node:http';
import { resolve } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  createServerHarness,
  freePort,
  frontendDir,
  waitForServer,
} from './built-server.ts';

const EVERY_RESPONSE = {
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'no-referrer',
  'cross-origin-resource-policy': 'same-origin',
};

const HTML_ONLY = {
  'x-frame-options': 'DENY',
  'cross-origin-opener-policy': 'same-origin',
  'permissions-policy': 'camera=(), microphone=(), geolocation=()',
};

/** The policy of TDR-022, `N` standing for the nonce of this one response. */
const policy = (nonce: string) =>
  `default-src 'none'; script-src 'self' 'nonce-${nonce}'; ` +
  `style-src-elem 'self' 'nonce-${nonce}'; style-src-attr 'none'; ` +
  "img-src 'self'; font-src 'self'; connect-src 'self'; form-action 'self'; " +
  "base-uri 'none'; frame-ancestors 'none'";

/** At least 128 random bits, in base64. */
const NONCE = /'nonce-([A-Za-z0-9+/]{22,}={0,2})'/;

/**
 * The server waits for the whole page for robots, Node's own `fetch` included,
 * and streams it to browsers.
 */
const BROWSER = 'Mozilla/5.0 (X11; Linux x86_64) Chrome/140.0 Safari/537.36';

/** The application build, and the second build with the failing pages. */
let application: string;
let failing: string;
/** One built script, whose name changes with every build. */
let asset: string;
const harnesses: Array<Awaited<ReturnType<typeof createServerHarness>>> = [];

async function start(args: string[], env: NodeJS.ProcessEnv = {}) {
  const harness = await createServerHarness();
  harnesses.push(harness);
  const port = await freePort();
  const url = `http://127.0.0.1:${port}`;
  const server = harness.launch({ PORT: String(port), ...env }, args);
  await waitForServer(url, server.child);
  return url;
}

beforeAll(async () => {
  application = await start(['server/main.ts', '--mode', 'production']);
  failing = await start(['test/test-routes-server.ts'], {
    NODE_ENV: 'production',
  });
  const assets = await readdir(resolve(frontendDir, 'build/client/assets'));
  asset = `/assets/${assets.find((name) => name.endsWith('.js'))}`;
});

afterAll(async () => {
  for (const harness of harnesses) {
    await harness.dispose();
  }
});

async function send(url: string, init: RequestInit = {}) {
  const response = await fetch(url, {
    redirect: 'manual',
    ...init,
    headers: { 'user-agent': BROWSER, ...init.headers },
  });
  return { response, body: await response.text() };
}

function headersOf(response: Response, names: object) {
  return Object.fromEntries(
    Object.keys(names).map((name) => [name, response.headers.get(name)]),
  );
}

/** The nonce the policy of a response names, once the policy is exact. */
function nonceOf(response: Response): string {
  const header = response.headers.get('content-security-policy') ?? '';
  const nonce = NONCE.exec(header)?.[1] ?? 'missing';
  expect(header).toBe(policy(nonce));
  return nonce;
}

function expectHtmlDocument(response: Response, status: number) {
  expect(response.status).toBe(status);
  expect(response.headers.get('x-powered-by')).toBeNull();
  expect(headersOf(response, EVERY_RESPONSE)).toEqual(EVERY_RESPONSE);
  expect(headersOf(response, HTML_ONLY)).toEqual(HTML_ONLY);
  return nonceOf(response);
}

/**
 * Every script and style element of a page carries the nonce of its header, and
 * nothing is styled by an attribute, which no nonce can allow.
 */
function expectMarkedPage(body: string, nonce: string) {
  const elements = [...body.matchAll(/<(script|style)(\s[^>]*)?>/g)];
  expect(elements.length).toBeGreaterThan(0);
  expect(
    elements.filter(([element]) => !element.includes(`nonce="${nonce}"`)),
  ).toEqual([]);
  expect(body).not.toMatch(/<[a-z][^<>]*\sstyle=/i);
}

/** Redirects, data, files and plain-text answers get only the first three. */
function expectOtherResponse(response: Response, status: number) {
  expect(response.status).toBe(status);
  expect(response.headers.get('x-powered-by')).toBeNull();
  expect(headersOf(response, EVERY_RESPONSE)).toEqual(EVERY_RESPONSE);
  expect(response.headers.get('content-type') ?? '').not.toContain('text/html');
  expect(headersOf(response, HTML_ONLY)).toEqual({
    'x-frame-options': null,
    'cross-origin-opener-policy': null,
    'permissions-policy': null,
  });
  expect(response.headers.get('content-security-policy')).toBeNull();
}

describe('HTML documents', () => {
  it.each([
    ['a page', '/ar', 200],
    ['a page in the other language', '/en', 200],
    ['the 404 page', '/ar/nothing', 404],
    ['the 404 page outside the language route', '//ar', 404],
  ])('protects %s', async (_name, path, status) => {
    const { response } = await send(`${application}${path}`);
    expectHtmlDocument(response, status);
  });

  it.each([
    ['a failing loader', 'loader', 500],
    ['a failing render', 'render', 500],
    ['a page that fails after it started', 'late', 200],
  ])('protects the answer to %s', async (_name, kind, status) => {
    const { response } = await send(`${failing}/ar/__test__/failure/${kind}`);
    expectHtmlDocument(response, status);
  });

  it('protects a page that was waited for whole, as for a robot', async () => {
    const { response } = await send(`${application}/ar`, {
      headers: { 'user-agent': 'Googlebot/2.1' },
    });
    expectHtmlDocument(response, 200);
  });

  it('protects an error page that was waited for whole', async () => {
    const { response } = await send(`${failing}/ar/__test__/failure/late`, {
      headers: { 'user-agent': 'Googlebot/2.1' },
    });
    expectHtmlDocument(response, 500);
  });

  it('protects the answer to HEAD like the page it stands for', async () => {
    const { response, body } = await send(`${application}/ar`, {
      method: 'HEAD',
    });
    expectHtmlDocument(response, 200);
    expect(body).toBe('');
  });

  it('protects the page that refuses a submission', async () => {
    const { response } = await send(`${application}/ar`, { method: 'POST' });
    expectHtmlDocument(response, 405);
  });

  it("protects the static middleware's own directory redirect", async () => {
    const { response } = await send(`${application}/assets`);
    expectHtmlDocument(response, 301);
  });
});

describe('the nonce', () => {
  it.each([
    ['a page', () => `${application}/ar`],
    ['a page in the other language', () => `${application}/en`],
    ['the 404 page', () => `${application}/en/nothing`],
    ['a failing loader', () => `${failing}/ar/__test__/failure/loader`],
    ['a failing render', () => `${failing}/ar/__test__/failure/render`],
    ['a late failure', () => `${failing}/ar/__test__/failure/late`],
  ])('marks every script and style of %s', async (_name, url) => {
    const { response, body } = await send(url());
    expectMarkedPage(body, nonceOf(response));
  });

  it('is new for every HTML response', async () => {
    const nonces = [];
    for (const path of ['/ar', '/ar', '/ar', '/ar/nothing', '/assets']) {
      nonces.push(nonceOf((await send(`${application}${path}`)).response));
    }
    expect(new Set(nonces).size).toBe(nonces.length);
  });
});

describe('other responses', () => {
  it.each([
    ['the redirect of `/`', '/', 302],
    ['the redirect of an address with a line break', '/ar%0A', 302],
    ['a data request', '/ar.data', 200],
    ['a data request that finds nothing', '/ar/nothing.data', 404],
    ['the route manifest', '/__manifest?paths=%2Far&version=0', 204],
    ['a static file', '/favicon.ico', 200],
    ['a missing built file', '/assets/missing.js', 404],
    ['the directory of built files', '/assets/', 404],
    ['a malformed address', '/%E0%A4%A', 400],
  ])('protects %s', async (_name, path, status) => {
    const { response } = await send(`${application}${path}`);
    expectOtherResponse(response, status);
  });

  it('protects a built file, and the answer that it has not changed', async () => {
    const { response } = await send(`${application}${asset}`);
    expectOtherResponse(response, 200);

    const unchanged = await send(`${application}${asset}`, {
      headers: {
        'if-none-match': response.headers.get('etag')!,
        // Without it `fetch` asks for a fresh copy, whatever the tag says.
        'cache-control': 'max-age=0',
      },
    });
    expectOtherResponse(unchanged.response, 304);
  });

  it.each([
    ['a submission to `/`', '/'],
    ['a submission to a data address', '/ar.data'],
  ])('protects the refusal of %s', async (_name, path) => {
    const { response } = await send(`${application}${path}`, {
      method: 'POST',
    });
    expectOtherResponse(response, 405);
  });

  it('protects a data request whose loader fails', async () => {
    const { response } = await send(
      `${failing}/ar/__test__/failure/loader.data`,
    );
    expectOtherResponse(response, 500);
  });

  // React Router cannot read an address with this `Host`, so Express answers.
  it('protects the answer to a failure outside React Router', async () => {
    const response = await new Promise<Response>((done, reject) => {
      const request = httpRequest(
        `${application}/ar`,
        { headers: { host: '[' } },
        (answer) => {
          answer.resume();
          done(
            new Response(null, {
              status: answer.statusCode!,
              headers: answer.headers as Record<string, string>,
            }),
          );
        },
      );
      request.on('error', reject);
      request.end();
    });
    expectOtherResponse(response, 500);
  });

  it('protects the refusal of an unknown method', async () => {
    const { response } = await send(`${application}/ar`, { method: 'OPTIONS' });
    expectOtherResponse(response, 405);
  });
});
