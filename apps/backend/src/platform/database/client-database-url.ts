/** `sslmode` values the driver's parser treats exactly like `verify-full`. */
const VERIFY_FULL_ALIASES = ['prefer', 'require', 'verify-ca'];

/**
 * Prepares the validated `DATABASE_URL` for the client, changing nothing about
 * where or how it connects.
 *
 * The port is always stated: `pg` otherwise reads `PGPORT`, which validation
 * does not see, and an unusable port leaves shutdown hanging. An `sslmode`
 * alias is written as `verify-full`, because the parser warns about the alias
 * with text of its own ahead of the startup diagnostic.
 *
 * @param databaseUrl A URL that passed runtime configuration validation, which
 * allows each query parameter once.
 * @returns The URL to give to the client.
 */
export function clientDatabaseUrl(databaseUrl: string): string {
  const url = new URL(databaseUrl);
  url.port ||= '5432';
  if (VERIFY_FULL_ALIASES.includes(url.searchParams.get('sslmode') ?? '')) {
    url.searchParams.set('sslmode', 'verify-full');
  }
  return url.href;
}
