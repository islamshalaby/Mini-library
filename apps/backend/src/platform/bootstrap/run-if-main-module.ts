import { realpath } from 'node:fs/promises';
import { extname } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Time a failed run has to end by itself before the process is ended. */
const FAILED_RUN_GRACE_MILLIS = 1000;

/**
 * Runs startup only for the executed script, resolving Node's entry aliases.
 * A run that leaves `process.exitCode` set has failed; the process is then ended
 * after a short grace period if something still holds it open, as the socket
 * `pg` leaves behind after a client-side authentication error does.
 */
export async function runIfMainModule(
  moduleUrl: string,
  run: () => void | Promise<void>,
): Promise<void> {
  const scriptPath = process.argv[1];
  if (!scriptPath) return;

  try {
    const entryPath = await realpath(scriptPath).catch((error: unknown) => {
      // The Nest CLI passes an extensionless path to Node, which can load its .js sibling.
      if (
        error instanceof Error &&
        'code' in error &&
        error.code === 'ENOENT' &&
        !extname(scriptPath)
      ) {
        return realpath(`${scriptPath}.js`);
      }
      throw error;
    });
    const modulePath = await realpath(fileURLToPath(moduleUrl));
    if (entryPath !== modulePath) return;
  } catch {
    return;
  }

  await run();

  if (process.exitCode) {
    // Unreferenced: a failure that released everything exits without waiting.
    setTimeout(() => process.exit(), FAILED_RUN_GRACE_MILLIS).unref();
  }
}
