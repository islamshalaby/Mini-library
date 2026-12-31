import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  createServerHarness,
  freePort,
  waitForServer,
} from './built-server.ts';

describe('language routes on the built server', () => {
  let harness: Awaited<ReturnType<typeof createServerHarness>>;
  let baseUrl: string;

  beforeAll(async () => {
    harness = await createServerHarness();
    const port = await freePort();
    baseUrl = `http://127.0.0.1:${port}`;
    const server = harness.launch({ PORT: String(port) });
    await waitForServer(baseUrl, server.child);
  });

  afterAll(async () => {
    await harness.dispose();
  });

  async function get(path: string) {
    const response = await fetch(`${baseUrl}${path}`, { redirect: 'manual' });
    return { response, body: await response.text() };
  }

  describe('status of each address', () => {
    it('redirects / to /ar with 302', async () => {
      const { response } = await get('/');
      expect(response.status).toBe(302);
      expect(response.headers.get('location')).toBe('/ar');
    });

    it('redirects /?x=1 to exactly /ar, without the query', async () => {
      const { response } = await get('/?x=1');
      expect(response.status).toBe(302);
      expect(response.headers.get('location')).toBe('/ar');
    });

    it('does not consult the browser language on /', async () => {
      const response = await fetch(`${baseUrl}/`, {
        redirect: 'manual',
        headers: { 'accept-language': 'en-US,en;q=0.9' },
      });
      expect(response.headers.get('location')).toBe('/ar');
    });

    it.each(['/ar', '/en', '/ar/', '/en/'])('serves %s', async (path) => {
      const { response } = await get(path);
      expect(response.status).toBe(200);
      expect(response.headers.get('content-type')).toMatch(/text\/html/);
    });

    it.each([
      '/en/missing',
      '/ar/missing/deeper',
      '/fr',
      '/fr/books',
      '/missing',
      '/AR',
      '/%65n',
    ])('answers 404 with a page for %s', async (path) => {
      const { response } = await get(path);
      expect(response.status).toBe(404);
      expect(response.headers.get('content-type')).toMatch(/text\/html/);
    });

    it('keeps a plain 404 for a missing asset', async () => {
      const { response, body } = await get('/assets/missing.js');
      expect(response.status).toBe(404);
      expect(response.headers.get('content-type')).toMatch(/text\/plain/);
      expect(body).not.toMatch(/<html/i);
    });

    it.each(['/missing.data', '/fr.data', '/en/missing.data'])(
      'keeps a data 404 without HTML for %s',
      async (path) => {
        const { response, body } = await get(path);
        expect(response.status).toBe(404);
        expect(response.headers.get('content-type')).toMatch(/text\/x-script/);
        expect(body).not.toMatch(/<html/i);
      },
    );
  });

  describe('translated text in the first HTML', () => {
    const arabic = 'مكتبة صغيرة لاستعارة الكتب.';
    const english = 'A small library for borrowing books.';

    it('shows Arabic on /ar', async () => {
      const { body } = await get('/ar');
      expect(body).toContain('<title>المكتبة الصغيرة</title>');
      expect(body).toContain(`<p>${arabic}</p>`);
      expect(body).not.toContain(english);
    });

    it('shows English on /en', async () => {
      const { body } = await get('/en');
      expect(body).toContain('<title>Mini-library</title>');
      expect(body).toContain(`<p>${english}</p>`);
      expect(body).not.toContain(arabic);
    });

    it.each(['/en/missing', '/en/missing/deeper'])(
      'explains the missing page in English on %s',
      async (path) => {
        const { body } = await get(path);
        expect(body).toContain('The requested page could not be found.');
      },
    );

    it.each(['/ar/missing', '/fr', '/missing', '/AR'])(
      'explains the missing page in Arabic on %s',
      async (path) => {
        const { body } = await get(path);
        expect(body).toContain('الصفحة المطلوبة غير موجودة.');
        expect(body).not.toContain('The requested page could not be found.');
      },
    );

    it('never mixes languages between parallel requests', async () => {
      const paths = Array.from({ length: 100 }, (_, index) =>
        index % 2 === 0 ? '/ar' : '/en',
      );
      const bodies = await Promise.all(paths.map((path) => get(path)));
      bodies.forEach(({ body }, index) => {
        const [own, other] =
          paths[index] === '/ar' ? [arabic, english] : [english, arabic];
        expect(body).toContain(`<p>${own}</p>`);
        expect(body).not.toContain(other);
      });
    });
  });

  describe('language and direction in the first HTML', () => {
    it.each([
      ['/ar', 'ar', 'rtl'],
      ['/en', 'en', 'ltr'],
      ['/en/missing', 'en', 'ltr'],
      ['/ar/missing', 'ar', 'rtl'],
      ['/fr', 'ar', 'rtl'],
      ['/missing', 'ar', 'rtl'],
    ])('marks %s as %s %s', async (path, lang, dir) => {
      const { body } = await get(path);
      expect(body).toContain(`<html lang="${lang}" dir="${dir}">`);
    });
  });

  describe('language switch in the first HTML', () => {
    it.each([
      ['/ar', '/en'],
      ['/en?x=1', '/ar?x=1'],
      ['/en?y=two%20words&flag', '/ar?y=two%20words&amp;flag'],
      ['/ar?a=%2F&b=a+b&index', '/en?a=%2F&amp;b=a+b&amp;index'],
      ['/en/missing?q=a%20b', '/ar/missing?q=a%20b'],
      ['/ar/books/7?tag=x&tag=y', '/en/books/7?tag=x&amp;tag=y'],
    ])('links %s to %s without rewriting it', async (path, href) => {
      const { body } = await get(path);
      expect(body).toContain(`href="${href}" hrefLang=`);
    });
  });
});
