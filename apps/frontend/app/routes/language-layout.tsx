import { data, Outlet } from 'react-router';

import { languagePrefixOf } from '../platform/i18n/languages';
import type { Route } from './+types/language-layout';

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

export default function LanguageLayout() {
  return <Outlet />;
}
