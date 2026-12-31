import { useMemo } from 'react';
import { I18nextProvider } from 'react-i18next';
import {
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  useLocation,
} from 'react-router';

import type { Route } from './+types/root';
import { createI18n } from './platform/i18n/i18n';
import { rawSearch } from './platform/i18n/raw-search';
import { directionOf, languageFromPath } from './platform/i18n/languages';
import { refuseSubmission } from './routes/refuse-submission';
import './platform/theme/application.css';

/**
 * Text of the last-resort page. It is written here, not looked up, so the page
 * appears even when the translations are what failed.
 */
const FALLBACK = {
  ar: {
    appName: 'المكتبة الصغيرة',
    heading: 'حدث خطأ',
    message: 'حدث خطأ غير متوقع.',
    backHome: 'العودة إلى الصفحة الرئيسية',
  },
  en: {
    appName: 'Mini-library',
    heading: 'Something went wrong',
    message: 'An unexpected error occurred.',
    backHome: 'Back to the home page',
  },
} as const;

/** Hands the query to the language switch before React Router re-encodes it. */
export function loader({ request }: Route.LoaderArgs) {
  return { search: rawSearch(request.url) };
}

/** A submission to `/.data` reaches the root route. */
export const action = refuseSubmission;

/** Names the last-resort page. Every other page names itself. */
export function meta({ error, location }: Route.MetaArgs) {
  if (!error) {
    return [];
  }
  const text = FALLBACK[languageFromPath(location.pathname)];
  return [
    { title: `${text.heading} — ${text.appName}` },
    { name: 'description', content: text.message },
  ];
}

/**
 * The document of every page, error pages included. The address decides the
 * language, so server and browser start the same way.
 */
export function Layout({ children }: { children: React.ReactNode }) {
  const language = languageFromPath(useLocation().pathname);
  return (
    <html lang={language} dir={directionOf(language)}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  const language = languageFromPath(useLocation().pathname);
  const i18n = useMemo(() => createI18n(language), [language]);
  return (
    <I18nextProvider i18n={i18n}>
      <Outlet />
    </I18nextProvider>
  );
}

/**
 * Reached only when the frame or the translations fail: pages are explained
 * inside the frame by their own boundary. So it uses neither.
 */
export function ErrorBoundary() {
  const language = languageFromPath(useLocation().pathname);
  const text = FALLBACK[language];

  return (
    <main className="mx-auto flex w-full max-w-page flex-col items-start gap-4 px-(--page-gutter) py-8 sm:px-(--page-gutter-wide)">
      <h1 className="text-3xl leading-normal font-bold">{text.heading}</h1>
      <p>{text.message}</p>
      <a
        className="inline-flex min-h-(--control-min-height) items-center underline"
        href={`/${language}`}
      >
        {text.backHome}
      </a>
    </main>
  );
}
