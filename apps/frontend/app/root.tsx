import { useMemo } from 'react';
import { I18nextProvider, useTranslation } from 'react-i18next';
import {
  isRouteErrorResponse,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  useLocation,
  useRouteLoaderData,
} from 'react-router';

import type { Route } from './+types/root';
import { createI18n } from './platform/i18n/i18n';
import { LanguageSwitch } from './platform/i18n/language-switch';
import { rawSearch } from './platform/i18n/raw-search';
import { directionOf, languageFromPath } from './platform/i18n/languages';
import './platform/theme/application.css';

/** Hands the query to the language switch before React Router re-encodes it. */
export function loader({ request }: Route.LoaderArgs) {
  return { search: rawSearch(request.url) };
}

/**
 * The document of every page, error pages included. The address decides the
 * language, so server and browser start the same way.
 */
export function Layout({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const language = languageFromPath(location.pathname);
  const search =
    useRouteLoaderData<typeof loader>('root')?.search ?? location.search;
  const i18n = useMemo(() => createI18n(language), [language]);
  return (
    <html lang={language} dir={directionOf(language)}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <Meta />
        <Links />
      </head>
      <body>
        <I18nextProvider i18n={i18n}>
          <header className="p-4">
            <LanguageSwitch search={search} />
          </header>
          {children}
        </I18nextProvider>
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  return <Outlet />;
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const { t } = useTranslation();
  const isNotFound = isRouteErrorResponse(error) && error.status === 404;
  const heading = isNotFound ? '404' : t('errors.heading');
  const message = isNotFound ? t('errors.notFound') : t('errors.unexpected');

  return (
    <main className="p-4">
      <h1>{heading}</h1>
      <p>{message}</p>
    </main>
  );
}
