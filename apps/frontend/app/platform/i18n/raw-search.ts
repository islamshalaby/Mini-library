/**
 * The query exactly as the address has it. React Router's `useLocation` on the
 * server re-encodes it (`%20` becomes `+`), which would rewrite the visitor's
 * query and differ from what the browser sees. Only the framework's own
 * `_routes` parameter of data requests is left out.
 */
export function rawSearch(requestUrl: string): string {
  const query = new URL(requestUrl).search.slice(1);
  const kept = query
    .split('&')
    .filter((pair) => pair !== '_routes' && !pair.startsWith('_routes='))
    .join('&');
  return kept ? `?${kept}` : '';
}
