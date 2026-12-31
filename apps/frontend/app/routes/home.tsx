import { useTranslation } from 'react-i18next';

import { translations } from '../platform/i18n/i18n';
import { languageFromPath } from '../platform/i18n/languages';
import type { Route } from './+types/home';
import { refuseSubmission } from './refuse-submission';

export const action = refuseSubmission;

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
    <>
      <h1 className="text-3xl leading-normal font-bold">{t('appName')}</h1>
      <p>{t('home.introduction')}</p>
    </>
  );
}
