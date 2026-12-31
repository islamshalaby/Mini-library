import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router';

import {
  directionOf,
  languageFromPath,
  otherLanguage,
  pathInLanguage,
} from './languages';

/**
 * A normal link to the same path and query in the other language (TD-047). A
 * full page load gives the new document its own language and direction.
 */
export function LanguageSwitch({
  className,
  search,
}: {
  className: string;
  search: string;
}) {
  const { pathname } = useLocation();
  const { t } = useTranslation();
  const target = otherLanguage(languageFromPath(pathname));

  return (
    <a
      className={`underline ${className}`}
      href={`${pathInLanguage(pathname, target)}${search}`}
      hrefLang={target}
      lang={target}
      dir={directionOf(target)}
    >
      {t('switchLanguage')}
    </a>
  );
}
