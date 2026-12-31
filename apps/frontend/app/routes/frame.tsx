import { useTranslation } from 'react-i18next';
import { Link, useLocation, useRouteLoaderData } from 'react-router';

import { languageFromPath } from '../platform/i18n/languages';
import { LanguageSwitch } from '../platform/i18n/language-switch';
import type { loader as rootLoader } from '../root';

const CONTENT_ID = 'content';

const inPage =
  'mx-auto w-full max-w-page px-(--page-gutter) sm:px-(--page-gutter-wide)';
const headerLink = 'inline-flex min-h-(--control-min-height) items-center';

/**
 * The shared frame of every page: the skip link, the header and the one main
 * region. A page adds only its content, starting with its one main heading.
 */
export function Frame({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const search =
    useRouteLoaderData<typeof rootLoader>('root')?.search ?? location.search;
  const { t } = useTranslation();
  const home = `/${languageFromPath(location.pathname)}`;

  return (
    <>
      <a
        className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-4 focus:bg-background focus:p-3 focus:underline"
        href={`#${CONTENT_ID}`}
      >
        {t('frame.skipToContent')}
      </a>
      <header className="border-b-(length:--stroke-display)">
        <div
          className={`${inPage} flex flex-wrap items-center justify-between gap-4 py-3`}
        >
          <nav aria-label={t('frame.navigation')}>
            <Link className={`${headerLink} text-xl font-bold`} to={home}>
              {t('appName')}
            </Link>
          </nav>
          <LanguageSwitch className={headerLink} search={search} />
        </div>
      </header>
      <main
        className={`${inPage} flex flex-col items-start gap-4 py-8 focus-visible:-outline-offset-3`}
        id={CONTENT_ID}
        tabIndex={-1}
      >
        {children}
      </main>
    </>
  );
}
