import { redirect } from 'react-router';

import { DEFAULT_LANGUAGE } from '../platform/i18n/languages';
import { refuseSubmission } from './refuse-submission';

export const action = refuseSubmission;

/** `/` always goes to Arabic; the browser language is not consulted (TD-047). */
export function loader() {
  return redirect(`/${DEFAULT_LANGUAGE}`, 302);
}
