/**
 * The database did not answer during startup. It deliberately carries no
 * driver error or `cause`, which could expose the URL or credentials.
 */
export class DatabaseConnectionError extends Error {
  /** Uses the fixed text that is safe to print. */
  constructor() {
    super('Unable to connect to the database (DATABASE_URL).');
  }
}
