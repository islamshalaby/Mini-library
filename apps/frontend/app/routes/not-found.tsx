import { data } from 'react-router';

import { refuseSubmission } from './refuse-submission';

export const action = refuseSubmission;

/** An unknown page under a language prefix; `page-boundary.tsx` explains it. */
export function loader(): never {
  throw data(null, { status: 404 });
}

export default function NotFound() {
  return null;
}
