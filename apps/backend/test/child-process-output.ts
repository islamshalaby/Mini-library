import type { ChildProcess } from 'node:child_process';

/**
 * Attach immediately after spawning; resolves only after stdout/stderr close.
 * Rejects on spawn errors or a bounded timeout, never interpreting exitCode as drained output.
 */
export function childClosed(
  child: ChildProcess,
  timeoutMs = 5000,
): Promise<number | null> {
  return new Promise((resolve, reject) => {
    const cleanup = () => {
      clearTimeout(timer);
      child.off('close', onClose);
      child.off('error', onError);
    };
    const onClose = (code: number | null) => {
      cleanup();
      resolve(code);
    };
    const onError = (error: Error) => {
      cleanup();
      reject(error);
    };
    const timer = setTimeout(() => {
      cleanup();
      reject(new Error('Child did not close in time'));
    }, timeoutMs);
    child.once('close', onClose);
    child.once('error', onError);
  });
}
