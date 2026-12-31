import { data } from 'react-router';

/**
 * No page takes a submission. Each route answers one with a plain 405; left to
 * itself, React Router writes a message that repeats the address into the page.
 * A page without a form exports this as its `action`.
 */
export function refuseSubmission(): never {
  throw data(null, { status: 405 });
}
