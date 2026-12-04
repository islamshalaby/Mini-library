import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  copyFileSync,
  mkdtempSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import process from 'node:process';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const DEFAULT_SHA = '1234567890abcdef1234567890abcdef12345678';
const DEFAULT_TIME = '2026-12-04T08:15:00Z';
const PR12_URL = 'https://github.com/islamshalaby/Mini-library/pull/12';

describe('mark-task-merged CLI and Git CAS integration', () => {
  it('repairs partial bookkeeping and runs cleanly as a standalone copied .mjs CLI in /tmp', () => {
    const root = mkdtempSync(join(tmpdir(), 'mini-lib-cli-test-'));
    const tasksRoot = join(root, 'docs', 'Engineering', 'Tasks');
    mkdirSync(join(tasksRoot, 'backend'), { recursive: true });
    writeFileSync(
      join(tasksRoot, 'backend', 'T005-logging.md'),
      [
        '# T005 — Operational logging',
        '',
        'Created: 2026-12-01',
        'Status: Completed',
        'Delivery: Merged',
        'Base branch: main',
        'Branch: feat/T005-logging',
        'Target branch: main',
        `PR: #12 (${PR12_URL})`,
        `Merged commit: ${DEFAULT_SHA}`,
        `Merged at: ${DEFAULT_TIME}`,
        '',
        '## What',
        '',
      ].join('\n'),
      'utf8',
    );
    writeFileSync(
      join(tasksRoot, 'README.md'),
      [
        '# Task Index',
        '',
        '| ID | Task | Status | Delivery | One-line description |',
        '| --- | --- | --- | --- | --- |',
        '| T005 | [backend/Operational logging](backend/T005-logging.md) | Completed | PR Open | Add logs. |',
        '',
      ].join('\n'),
      'utf8',
    );

    const runnerDir = mkdtempSync(join(tmpdir(), 'mini-lib-runner-'));
    const copiedScript = join(runnerDir, 'mark-task-merged.mjs');
    const outputFile = join(runnerDir, 'github-output.txt');
    const sourceScript = join(
      dirname(fileURLToPath(import.meta.url)),
      'mark-task-merged.mjs',
    );
    copyFileSync(sourceScript, copiedScript);
    writeFileSync(outputFile, '', 'utf8');

    try {
      execFileSync(process.execPath, [copiedScript], {
        env: {
          ...process.env,
          REPO_ROOT: root,
          HEAD_BRANCH: 'feat/T005-logging',
          TARGET_BRANCH: 'main',
          PR_NUMBER: '12',
          PR_URL: PR12_URL,
          MERGE_COMMIT_SHA: DEFAULT_SHA,
          MERGED_AT: DEFAULT_TIME,
          GITHUB_OUTPUT: outputFile,
        },
        encoding: 'utf8',
      });

      const ghOut = readFileSync(outputFile, 'utf8');
      assert.match(ghOut, /^changed=true$/m);
      assert.match(ghOut, /^task_id=T005$/m);
      assert.match(ghOut, /^task_file=.*T005-logging\.md$/m);
      assert.match(ghOut, /^index_file=.*README\.md$/m);
      assert.match(
        ghOut,
        /Before: Task Delivery was Merged and index Delivery was PR Open\./,
      );
    } finally {
      rmSync(root, { recursive: true, force: true });
      rmSync(runnerDir, { recursive: true, force: true });
    }
  });

  it('atomic CAS push refuses to recreate a target branch deleted between fetch and push and rejects concurrent updates', () => {
    const sandbox = mkdtempSync(join(tmpdir(), 'mini-lib-cas-'));
    const remoteDir = join(sandbox, 'remote.git');
    const cloneA = join(sandbox, 'work-a');
    const cloneB = join(sandbox, 'work-b');
    const git = (cwd, args) =>
      execFileSync('git', args, {
        cwd,
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
      }).trim();

    try {
      git(sandbox, ['init', '--bare', remoteDir]);
      git(sandbox, ['clone', remoteDir, cloneA]);
      git(cloneA, ['config', 'user.name', 'Test']);
      git(cloneA, ['config', 'user.email', 'test@example.com']);
      git(cloneA, ['checkout', '-b', 'feat/T005-logging']);
      writeFileSync(join(cloneA, 'file.txt'), 'v1\n', 'utf8');
      git(cloneA, ['add', 'file.txt']);
      git(cloneA, ['commit', '-m', 'init']);
      git(cloneA, ['push', '-u', 'origin', 'feat/T005-logging']);

      // Concurrent update rejection
      git(sandbox, ['clone', '-b', 'feat/T005-logging', remoteDir, cloneB]);
      git(cloneB, ['config', 'user.name', 'Test']);
      git(cloneB, ['config', 'user.email', 'test@example.com']);
      const oldSha = git(cloneA, ['rev-parse', 'HEAD']);

      writeFileSync(join(cloneB, 'other.txt'), 'concurrent\n', 'utf8');
      git(cloneB, ['add', 'other.txt']);
      git(cloneB, ['commit', '-m', 'concurrent commit']);
      git(cloneB, ['push', 'origin', 'HEAD:refs/heads/feat/T005-logging']);

      writeFileSync(join(cloneA, 'file.txt'), 'v2\n', 'utf8');
      git(cloneA, ['add', 'file.txt']);
      git(cloneA, ['commit', '-m', 'bookkeeping']);
      assert.equal(git(cloneA, ['rev-parse', 'HEAD^']), oldSha);

      assert.throws(() =>
        git(cloneA, [
          'push',
          `--force-with-lease=refs/heads/feat/T005-logging:${oldSha}`,
          'origin',
          'HEAD:refs/heads/feat/T005-logging',
        ]),
      );

      // Deleted target branch rejection (must NOT recreate branch)
      git(cloneA, ['fetch', 'origin', 'feat/T005-logging']);
      const latestSha = git(cloneA, ['rev-parse', 'origin/feat/T005-logging']);
      git(cloneA, ['checkout', '-B', 'reconcile', latestSha]);
      writeFileSync(join(cloneA, 'file.txt'), 'v3\n', 'utf8');
      git(cloneA, ['add', 'file.txt']);
      git(cloneA, ['commit', '-m', 'bookkeeping-2']);

      git(remoteDir, ['branch', '-D', 'feat/T005-logging']);
      assert.throws(() =>
        git(cloneA, [
          'push',
          `--force-with-lease=refs/heads/feat/T005-logging:${latestSha}`,
          'origin',
          'HEAD:refs/heads/feat/T005-logging',
        ]),
      );
      assert.equal(git(remoteDir, ['branch', '--list']), '');
    } finally {
      rmSync(sandbox, { recursive: true, force: true });
    }
  });
});
