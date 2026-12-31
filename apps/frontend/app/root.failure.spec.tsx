// @vitest-environment node
/**
 * The page shown when the frame itself fails. It goes through React Router's own
 * server handling, because a render error behaves differently there.
 */
import { createRequestHandler, type ServerBuild } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';

import * as entry from './entry.server';
import * as root from './root';
import * as home from './routes/home';
import * as languageLayout from './routes/language-layout';
import * as pageBoundary from './routes/page-boundary';

const failing = vi.hoisted(() => ({ frame: false, translations: false }));
const SENTINEL = 'SENTINEL_FAILURE';

vi.mock('./platform/i18n/language-switch', async (importOriginal) => {
  const real =
    await importOriginal<typeof import('./platform/i18n/language-switch')>();
  return {
    LanguageSwitch: (props: { className: string; search: string }) => {
      if (failing.frame) {
        throw new Error(SENTINEL);
      }
      return <real.LanguageSwitch {...props} />;
    },
  };
});

vi.mock('./platform/i18n/i18n', async (importOriginal) => {
  const real = await importOriginal<typeof import('./platform/i18n/i18n')>();
  return {
    ...real,
    createI18n: (language: 'ar' | 'en') => {
      if (failing.translations) {
        throw new Error(SENTINEL);
      }
      return real.createI18n(language);
    },
  };
});

const routes = [
  { id: 'root', module: root, path: '' },
  { id: 'layout', module: languageLayout, parentId: 'root' },
  { id: 'pages', module: pageBoundary, parentId: 'layout', path: ':lang' },
  { id: 'home', module: home, parentId: 'pages', index: true },
];

const build = {
  entry: { module: entry },
  routes: Object.fromEntries(routes.map((route) => [route.id, route])),
  assets: {
    entry: { module: '/assets/entry.js', imports: [] },
    routes: Object.fromEntries(
      routes.map(({ module, ...route }) => [
        route.id,
        {
          ...route,
          module: `/assets/${route.id}.js`,
          imports: [],
          hasAction: false,
          hasLoader: 'loader' in module,
          hasClientAction: false,
          hasClientLoader: false,
          hasClientMiddleware: false,
          hasErrorBoundary: 'ErrorBoundary' in module,
        },
      ]),
    ),
    url: '/assets/manifest.js',
    version: 'test',
  },
  basename: '/',
  publicPath: '/',
  assetsBuildDirectory: '',
  future: {},
  ssr: true,
  isSpaMode: false,
  prerender: [],
  routeDiscovery: { mode: 'initial', manifestPath: '/__manifest' },
} as unknown as ServerBuild;

async function visit(path: string) {
  const logged = vi.spyOn(console, 'error').mockImplementation(() => {});
  const response = await createRequestHandler(
    build,
    'production',
  )(new Request(`http://127.0.0.1:5173${path}`));
  return {
    response,
    body: await response.text(),
    log: logged.mock.calls.map((call) => call.map(String).join(' ')),
  };
}

afterEach(() => {
  failing.frame = false;
  failing.translations = false;
  vi.restoreAllMocks();
});

it('renders the frame when nothing fails', async () => {
  const { response, body } = await visit('/en');

  expect(response.status).toBe(200);
  expect(body).toContain('<header');
  expect(body).toContain('A small library for borrowing books.');
});

describe.each([
  ['the frame', 'frame'],
  ['the translations', 'translations'],
] as const)('when %s fail', (_, part) => {
  it.each([
    [
      'ar',
      'rtl',
      'المكتبة الصغيرة',
      'حدث خطأ',
      'حدث خطأ غير متوقع.',
      'العودة إلى الصفحة الرئيسية',
    ],
    [
      'en',
      'ltr',
      'Mini-library',
      'Something went wrong',
      'An unexpected error occurred.',
      'Back to the home page',
    ],
  ])(
    'shows a small %s page without the frame',
    async (language, dir, name, heading, message, back) => {
      failing[part] = true;

      const { response, body, log } = await visit(`/${language}`);

      expect(response.status).toBe(500);
      expect(response.headers.get('content-type')).toMatch(/text\/html/);
      expect(body).toContain(`<html lang="${language}" dir="${dir}">`);
      expect(body).toContain(`<title>${heading} — ${name}</title>`);
      expect(body).toContain(`<meta name="description" content="${message}"/>`);
      expect(body).toMatch(new RegExp(`<h1[^>]*>${heading}</h1>`));
      expect(body).toContain(`<p>${message}</p>`);
      expect(body).toMatch(new RegExp(`href="/${language}"[^>]*>${back}</a>`));
      expect(body.split('<main')).toHaveLength(2);
      expect(body).not.toContain('<header');
      expect(body).not.toContain('<nav');
      expect(body).not.toContain(SENTINEL);
      expect(log).toEqual(['Frontend request error.']);
    },
  );
});
