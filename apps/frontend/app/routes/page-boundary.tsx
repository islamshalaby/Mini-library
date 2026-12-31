import { useTranslation } from 'react-i18next';
import {
  data,
  isRouteErrorResponse,
  Link,
  Outlet,
  useLocation,
} from 'react-router';

import { translations } from '../platform/i18n/i18n';
import { languageFromPath, languagePrefixOf } from '../platform/i18n/languages';
import { Card } from '../shared/ui/card';
import type { Route } from './+types/page-boundary';
import { refuseSubmission } from './refuse-submission';

export const action = refuseSubmission;

/**
 * Answers 404 unless the address starts with a supported language. It reads the
 * path rather than the decoded `:lang` param, so `/%65n` is not English.
 */
export function loader({ url }: Route.LoaderArgs) {
  if (!languagePrefixOf(url.pathname)) {
    throw data(null, { status: 404 });
  }
  return null;
}

/** A missing page is the only failure that is told apart from the others. */
function kindOf(error: unknown): 'notFound' | 'unexpected' {
  return isRouteErrorResponse(error) && error.status === 404
    ? 'notFound'
    : 'unexpected';
}

/** Names a failed page. Working pages name themselves. */
export function meta({ error, location }: Route.MetaArgs) {
  if (!error) {
    return [];
  }
  const text = translations[languageFromPath(location.pathname)];
  const { heading, message } = text.errors[kindOf(error)];
  return [
    { title: `${heading} — ${text.appName}` },
    { name: 'description', content: message },
  ];
}

/**
 * Holds every page, inside the frame. A page that fails is explained here, so the
 * frame around it stays.
 */
export default function PageBoundary() {
  return <Outlet />;
}

/** Never shows what was thrown: only whether the page is missing or failed. */
export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const { t } = useTranslation();
  const language = languageFromPath(useLocation().pathname);
  const kind = kindOf(error);

  return (
    <Card className="w-full max-w-xl items-start">
      <h1 className="text-3xl leading-normal font-bold">
        {t(`errors.${kind}.heading`)}
      </h1>
      <p>{t(`errors.${kind}.message`)}</p>
      <Link
        className="inline-flex min-h-(--control-min-height) items-center underline"
        to={`/${language}`}
      >
        {t('errors.backHome')}
      </Link>
    </Card>
  );
}
