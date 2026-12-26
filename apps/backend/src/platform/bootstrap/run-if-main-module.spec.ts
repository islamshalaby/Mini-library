import { mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { runIfMainModule } from './run-if-main-module.js';

const savedArgv = process.argv;
let directory: string;
let mainPath: string;
let mainUrl: string;

beforeEach(async () => {
  directory = await mkdtemp(join(tmpdir(), 'minilib entry '));
  mainPath = join(directory, 'main.js');
  await writeFile(mainPath, '');
  mainUrl = pathToFileURL(mainPath).href;
});

afterEach(async () => {
  process.argv = savedArgv;
  await rm(directory, { recursive: true, force: true });
});

it('runs and awaits the callback for the executed module', async () => {
  process.argv = [process.execPath, mainPath];
  const completed = vi.fn();
  const run = vi.fn(async () => {
    await new Promise<void>((resolve) => setImmediate(resolve));
    completed();
  });

  await runIfMainModule(mainUrl, run);

  expect(run).toHaveBeenCalledExactlyOnceWith();
  expect(completed).toHaveBeenCalledOnce();
});

it('skips the callback when a different module was executed', async () => {
  const otherPath = join(directory, 'other.js');
  await writeFile(otherPath, '');
  process.argv = [process.execPath, otherPath];
  const run = vi.fn();

  await runIfMainModule(mainUrl, run);

  expect(run).not.toHaveBeenCalled();
});

it('skips the callback when no script argument was supplied', async () => {
  process.argv = [process.execPath];
  const run = vi.fn();

  await expect(runIfMainModule(mainUrl, run)).resolves.toBeUndefined();

  expect(run).not.toHaveBeenCalled();
});

it('matches a symlinked script argument to the real module path', async () => {
  const linkPath = join(directory, 'linked.js');
  await symlink(mainPath, linkPath);
  process.argv = [process.execPath, linkPath];
  const run = vi.fn();

  await runIfMainModule(mainUrl, run);

  expect(run).toHaveBeenCalledExactlyOnceWith();
});

it('skips missing paths without throwing even when the paths agree', async () => {
  const missingPath = join(directory, 'missing.js');
  process.argv = [process.execPath, missingPath];
  const run = vi.fn();

  await expect(
    runIfMainModule(pathToFileURL(missingPath).href, run),
  ).resolves.toBeUndefined();

  expect(run).not.toHaveBeenCalled();
});

it('matches the extensionless script argument used by the Nest CLI', async () => {
  process.argv = [process.execPath, join(directory, 'main')];
  const run = vi.fn();

  await runIfMainModule(mainUrl, run);

  expect(run).toHaveBeenCalledExactlyOnceWith();
});

it('prefers an existing extensionless entry over its .js sibling', async () => {
  const extensionlessPath = join(directory, 'main');
  await writeFile(extensionlessPath, '');
  process.argv = [process.execPath, extensionlessPath];
  const run = vi.fn();

  await runIfMainModule(mainUrl, run);

  expect(run).not.toHaveBeenCalled();
});

/** Runs the entrypoint guard while recording the timer and exit it asks for. */
async function runRecordingExit(exitCode: number | undefined) {
  const savedExitCode = process.exitCode;
  const timer = { unref: vi.fn() };
  const schedule = vi
    .spyOn(globalThis, 'setTimeout')
    .mockReturnValue(timer as unknown as NodeJS.Timeout);
  const exit = vi
    .spyOn(process, 'exit')
    .mockImplementation(() => undefined as never);
  process.argv = [process.execPath, mainPath];
  try {
    await runIfMainModule(mainUrl, () => {
      process.exitCode = exitCode;
    });
    const calls = [...schedule.mock.calls];
    calls.forEach(([callback]) => (callback as () => void)());
    return { calls, unref: timer.unref, exit };
  } finally {
    process.exitCode = savedExitCode;
    vi.restoreAllMocks();
  }
}

it('schedules an unreferenced exit after a failed run', async () => {
  const { calls, unref, exit } = await runRecordingExit(1);

  expect(calls).toEqual([[expect.any(Function), 1000]]);
  expect(unref).toHaveBeenCalledOnce();
  expect(exit).toHaveBeenCalledExactlyOnceWith();
});

it('schedules nothing after a successful run', async () => {
  const { calls, exit } = await runRecordingExit(undefined);

  expect(calls).toEqual([]);
  expect(exit).not.toHaveBeenCalled();
});
