import { useTranslation } from 'react-i18next';

import { translations } from '../platform/i18n/i18n';
import { languageFromPath } from '../platform/i18n/languages';
import type { Route } from './+types/home';

export function meta({ location }: Route.MetaArgs) {
  const text = translations[languageFromPath(location.pathname)];
  return [
    { title: text.appName },
    { name: 'description', content: text.home.introduction },
  ];
}

export default function Home() {
  const { t } = useTranslation();
  return (
    <main className="p-4">
      <h1>{t('appName')}</h1>
      <p>{t('home.introduction')}</p>
    </main>
  );
}
