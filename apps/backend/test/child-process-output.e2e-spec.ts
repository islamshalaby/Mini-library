import type { ChildProcess } from 'node:child_process';
import { EventEmitter } from 'node:events';
import { expect, it, vi } from 'vitest';
import { childClosed } from './child-process-output.js';

it('waits for close after exit so trailing stdout/stderr are captured', async () => {
  const child = new EventEmitter() as ChildProcess;
  const settled = vi.fn();
  const closed = childClosed(child).then((code) => {
    settled(code);
    return code;
  });
  child.emit('exit', 1, null);
  await Promise.resolve();
  const settledBeforeStreamsClosed = settled.mock.calls.length;
  // The close event follows stream closure, unlike exit/exitCode.
  child.emit('close', 1, null);
  expect(await closed).toBe(1);
  expect(settledBeforeStreamsClosed).toBe(0);
});

it('bounds the wait when close never arrives', async () => {
  const child = new EventEmitter() as ChildProcess;
  await expect(childClosed(child, 10)).rejects.toThrow(
    'Child did not close in time',
  );
});
