import { data } from 'react-router';

/** An unknown page under a language prefix; the root boundary renders it. */
export function loader(): never {
  throw data(null, { status: 404 });
}

export default function NotFound() {
  return null;
}
