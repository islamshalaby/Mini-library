import { realpath } from 'node:fs/promises';
import { extname } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Runs startup only for the executed script, resolving Node's entry aliases. */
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
}
