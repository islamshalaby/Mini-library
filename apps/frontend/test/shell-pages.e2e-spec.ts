import { readdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  createServerHarness,
  freePort,
  frontendDir,
  type LaunchedServer,
  waitForServer,
} from './built-server.ts';

const SENTINEL = 'SENTINEL_FAILURE';

const languages = {
  ar: {
    dir: 'rtl',
    name: 'المكتبة الصغيرة',
    introduction: 'مكتبة صغيرة لاستعارة الكتب.',
    navigation: 'التنقل الرئيسي',
    back: 'العودة إلى الصفحة الرئيسية',
    notFound: ['الصفحة غير موجودة', 'الصفحة المطلوبة غير موجودة.'],
    unexpected: ['حدث خطأ', 'حدث خطأ غير متوقع.'],
  },
  en: {
    dir: 'ltr',
    name: 'Mini-library',
    introduction: 'A small library for borrowing books.',
    navigation: 'Main navigation',
    back: 'Back to the home page',
    notFound: ['Page not found', 'The requested page could not be found.'],
    unexpected: ['Something went wrong', 'An unexpected error occurred.'],
  },
} as const;

const cases = Object.entries(languages) as Array<
  [keyof typeof languages, (typeof languages)[keyof typeof languages]]
>;

/** The application build, and the second build with the failing pages. */
let application: { url: string; server: LaunchedServer };
let failing: { url: string; server: LaunchedServer };
const harnesses: Array<Awaited<ReturnType<typeof createServerHarness>>> = [];

async function start(args: string[], env: NodeJS.ProcessEnv = {}) {
  const harness = await createServerHarness();
  harnesses.push(harness);
  const port = await freePort();
  const url = `http://127.0.0.1:${port}`;
  const server = harness.launch({ PORT: String(port), ...env }, args);
  await waitForServer(url, server.child);
  return { url, server };
}

beforeAll(async () => {
  application = await start(['server/main.ts', '--mode', 'production']);
  failing = await start(['test/test-routes-server.ts'], {
    NODE_ENV: 'production',
  });
});

afterAll(async () => {
  for (const harness of harnesses) {
    await harness.dispose();
  }
});

/**
 * The server waits for the whole page for robots, Node's own `fetch` included,
 * and streams it to browsers.
 */
const BROWSER = 'Mozilla/5.0 (X11; Linux x86_64) Chrome/140.0 Safari/537.36';

async function get(url: string, userAgent = BROWSER) {
  const response = await fetch(url, {
    redirect: 'manual',
    headers: { 'user-agent': userAgent },
  });
  return { response, body: await response.text() };
}

const count = (body: string, part: string) => body.split(part).length - 1;

/** A link with `text` that leads to `href`. */
const linkTo = (href: string, text: string) =>
  new RegExp(`href="${href}"[^>]*>${text}</a>`);

/** The part of the page a visitor reads, without the header or the scripts. */
const mainOf = (body: string) => /<main[^>]*>(.*?)<\/main>/s.exec(body)![1];

function expectFrame(body: string, language: keyof typeof languages) {
  const { dir, name, navigation } = languages[language];
  expect(body).toContain(`<html lang="${language}" dir="${dir}">`);
  expect(count(body, '<header')).toBe(1);
  expect(count(body, '<main')).toBe(1);
  expect(count(body, '<h1')).toBe(1);
  expect(body).toContain('href="#content"');
  expect(body).toContain(`<nav aria-label="${navigation}">`);
  expect(body).toMatch(linkTo(`/${language}`, name));
}

function expectNaming(body: string, title: string, description: string) {
  expect(count(body, '<title>')).toBe(1);
  expect(body).toContain(`<title>${title}</title>`);
  expect(count(body, 'name="description"')).toBe(1);
  expect(body).toContain(`<meta name="description" content="${description}"/>`);
}

/** Nothing of the thrown error or of the server's files is in the response. */
function expectNoDiagnostics(body: string) {
  expect(body).not.toContain(SENTINEL);
  expect(body).not.toContain(frontendDir);
  expect(body).not.toContain('node_modules');
  expect(body).not.toMatch(/\.tsx?\b|file:\/\//);
  expect(body).not.toMatch(/\bat [\w.<>]+ \(|\.js:\d+:\d+/);
}

describe.each(cases)('the %s pages', (language, text) => {
  it('serves the home page in the frame with its title and description', async () => {
    const { response, body } = await get(`${application.url}/${language}`);

    expect(response.status).toBe(200);
    expectFrame(body, language);
    expect(mainOf(body)).toContain(`>${text.name}</h1>`);
    expectNaming(body, text.name, text.introduction);
  });

  it('serves the not-found page in the frame, without the address', async () => {
    const [heading, message] = text.notFound;
    const { response, body } = await get(
      `${application.url}/${language}/SENTINEL_ADDRESS`,
    );

    expect(response.status).toBe(404);
    expectFrame(body, language);
    expectNaming(body, `${heading} — ${text.name}`, message);
    const main = mainOf(body);
    expect(main).toContain(`>${heading}</h1>`);
    expect(main).toContain(`<p>${message}</p>`);
    expect(main).toMatch(linkTo(`/${language}`, text.back));
    expect(main).not.toContain('SENTINEL_ADDRESS');
    expectNoDiagnostics(body);
  });

  it.each([
    ['before the page is drawn', 'loader'],
    ['while the page is drawn', 'render'],
  ])('explains a failure %s with status 500', async (_, kind) => {
    const [heading, message] = text.unexpected;
    const { response, body } = await get(
      `${failing.url}/${language}/__test__/failure/${kind}`,
    );

    expect(response.status).toBe(500);
    expect(response.headers.get('content-type')).toMatch(/text\/html/);
    expectFrame(body, language);
    expectNaming(body, `${heading} — ${text.name}`, message);
    const main = mainOf(body);
    expect(main).toContain(`>${heading}</h1>`);
    expect(main).toContain(`<p>${message}</p>`);
    expect(main).toMatch(linkTo(`/${language}`, text.back));
    expectNoDiagnostics(body);
  });

  it('keeps the status of a started response and ends it safely', async () => {
    const { response, body } = await get(
      `${failing.url}/${language}/__test__/failure/late`,
    );

    expect(response.status).toBe(200);
    expect(body).toContain('waiting for the late part');
    expect(body).toContain('</html>');
    expectNoDiagnostics(body);
  });

  it('shows the error page when the late part fails before the response starts', async () => {
    const [heading, message] = text.unexpected;
    const { response, body } = await get(
      `${failing.url}/${language}/__test__/failure/late`,
      'Googlebot/2.1',
    );

    expect(response.status).toBe(500);
    expectFrame(body, language);
    expectNaming(body, `${heading} — ${text.name}`, message);
    expect(mainOf(body)).toContain(`>${heading}</h1>`);
    expect(body).not.toContain('waiting for the late part</p>');
    expectNoDiagnostics(body);
  });
});

describe('the framework data requests of a failing page', () => {
  it.each([
    ['loader', 500],
    ['late', 200],
  ])('hold no diagnostics (%s)', async (kind, status) => {
    const { response, body } = await get(
      `${failing.url}/en/__test__/failure/${kind}.data`,
    );

    expect(response.status).toBe(status);
    expect(response.headers.get('content-type')).toMatch(/text\/x-script/);
    expectNoDiagnostics(body);
  });
});

describe('a submission to a page', () => {
  const methods = ['POST', 'PUT', 'PATCH', 'DELETE'];
  /** A page, its index form, an unknown page and an unsupported prefix. */
  const documents = [
    '/en',
    '/en?index',
    '/en/SENTINEL_ADDRESS',
    '/fr/SENTINEL_ADDRESS',
  ];
  const dataRequests = [
    '/en.data',
    '/en.data?index',
    '/en/SENTINEL_ADDRESS.data',
    '//SENTINEL_ADDRESS.data',
    '/.data',
    '/.data?index',
    '/_.data',
  ];

  async function send(path: string, method: string) {
    const response = await fetch(`${application.url}${path}`, {
      method,
      headers: { 'user-agent': BROWSER },
    });
    return { response, body: await response.text() };
  }

  /** The address may stay only in links, as it does on every page. */
  const expectNoMessage = (body: string) => {
    expect(body).not.toMatch(
      /You made|did not provide|No route matches|Invalid request method/,
    );
    expect(body.replace(/href="[^"]*"/g, '')).not.toContain('SENTINEL_ADDRESS');
    expectNoDiagnostics(body);
  };

  it.each(documents)(
    'refuses it inside the frame without repeating %s',
    async (path) => {
      const [heading, message] = languages.en.unexpected;
      for (const method of methods) {
        const { response, body } = await send(path, method);

        expect(response.status, method).toBe(405);
        if (!path.startsWith('/fr')) {
          expectFrame(body, 'en');
          expectNaming(body, `${heading} — ${languages.en.name}`, message);
        }
        expectNoMessage(body);
      }
    },
  );

  it.each(dataRequests)('refuses the data request %s', async (path) => {
    for (const method of methods) {
      const { response, body } = await send(path, method);

      expect(response.status, method).toBe(405);
      expectNoMessage(body);
    }
  });
});

describe('an address with an extra leading slash', () => {
  it.each(['//SENTINEL_ADDRESS', '//en/books'])(
    'is a missing page inside the Arabic frame: %s',
    async (path) => {
      const [heading, message] = languages.ar.notFound;
      const { response, body } = await get(`${application.url}${path}`);

      expect(response.status).toBe(404);
      expectFrame(body, 'ar');
      expectNaming(body, `${heading} — ${languages.ar.name}`, message);
      expect(body).not.toMatch(/No route matches/);
      expect(body.replace(/href="[^"]*"/g, '')).not.toContain(
        'SENTINEL_ADDRESS',
      );
      // The language switch must stay on this site.
      expect(body).not.toMatch(/href="\/\//);
    },
  );

  it('refuses a submission without repeating it', async () => {
    const response = await fetch(`${application.url}//SENTINEL_ADDRESS`, {
      method: 'POST',
      headers: { 'user-agent': BROWSER },
    });
    const body = await response.text();

    expect(response.status).toBe(405);
    expectFrame(body, 'ar');
    expect(body).not.toMatch(/No route matches|You made/);
  });
});

describe('an address with a line break', () => {
  it.each([
    ['/en/a%0Ab', '/en/ab'],
    ['/en/a%0Db', '/en/ab'],
    ['/en/a%e2%80%a8b', '/en/ab'],
    ['/en/a%E2%80%A9b', '/en/ab'],
    ['/en%0A?q=a%0Ab', '/en?q=a%0Ab'],
    ['/en/a%0Ab.data', '/en/ab.data'],
    // The cleaned address must never name another site.
    ['/%0A/other.example', '/other.example'],
    ['/%0A%0A//other.example/x', '/other.example/x'],
    ['//%0D%5C%0Aother.example', '/%5Cother.example'],
    ['/%0A\\other.example', '/other.example'],
  ])('redirects %s to %s', async (path, location) => {
    const { response } = await get(`${application.url}${path}`);

    expect(response.status).toBe(302);
    expect(response.headers.get('location')).toBe(location);
  });

  it('ends on the missing page inside the frame', async () => {
    const response = await fetch(`${application.url}/en/SENTINEL%0AADDRESS`, {
      headers: { 'user-agent': BROWSER },
    });
    const body = await response.text();

    expect(response.status).toBe(404);
    expectFrame(body, 'en');
    expect(body).not.toMatch(/No route matches/);
  });
});

describe('a request method that no page knows', () => {
  it.each(['/ar', '//SENTINEL_ADDRESS', '/en/a%0Ab', '/.data'])(
    'is refused in plain text at %s',
    async (path) => {
      for (const method of ['OPTIONS', 'PROPFIND']) {
        const response = await fetch(`${application.url}${path}`, {
          method,
          redirect: 'manual',
        });

        expect(response.status, method).toBe(405);
        expect(response.headers.get('allow')).toBe('GET, HEAD');
        expect(response.headers.get('content-type')).toMatch(/text\/plain/);
        expect(await response.text()).toBe('Method Not Allowed');
      }
    },
  );
});

describe('the server log', () => {
  it('holds only fixed messages for every failure', async () => {
    const before = failing.server.output().length;
    const failure = `${failing.url}/en/__test__/failure`;
    await get(`${failure}/loader?q=SENTINEL_QUERY`);
    await get(`${failure}/render?q=SENTINEL_QUERY`);
    await get(`${failure}/late?q=SENTINEL_QUERY`);
    await get(`${failure}/late?q=SENTINEL_QUERY`, 'Googlebot/2.1');

    const logged = failing.server.output().slice(before).trim().split('\n');
    expect(logged.sort()).toEqual([
      'Frontend rendering error.',
      'Frontend request error.',
      'Frontend request error.',
      'Frontend request error.',
    ]);
  });
});

describe('the failing test pages', () => {
  async function builtText(directory: string): Promise<string> {
    const root = resolve(frontendDir, directory);
    const names = await readdir(root, { recursive: true });
    const texts = await Promise.all(
      names
        .filter((name) => /\.(js|json|html)$/.test(name))
        .map((name) => readFile(resolve(root, name), 'utf8')),
    );
    return texts.join('\n');
  }

  it('are not in the application build', async () => {
    const testBuild = await builtText('build-test');
    const applicationBuild = await builtText('build');

    for (const part of [
      '__test__',
      SENTINEL,
      'waiting for the late part',
      'Check the policy',
    ]) {
      // Present in the test build, so its absence below means something.
      expect(testBuild).toContain(part);
      expect(applicationBuild).not.toContain(part);
    }
    const { response } = await get(
      `${application.url}/en/__test__/failure/loader`,
    );
    expect(response.status).toBe(404);
  });
});
