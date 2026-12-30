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
  it('repairs partial bookkeeping and runs cleanly as a copied trusted CLI in /tmp', () => {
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
    copyFileSync(
      join(dirname(sourceScript), 'task-records.mjs'),
      join(runnerDir, 'task-records.mjs'),
    );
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

it('the actual workflow commits delivery, index and every Ready plan together and replays without a commit', (t) => {
  const sandbox = mkdtempSync(join(tmpdir(), 'mini-lib-action-'));
  t.after(() => rmSync(sandbox, { recursive: true, force: true }));
  const root = join(sandbox, 'checkout');
  const remote = join(sandbox, 'origin.git');
  const tasks = join(root, 'docs/Engineering/Tasks');
  const scripts = join(root, 'scripts/tasks');
  const source = dirname(fileURLToPath(import.meta.url));
  mkdirSync(join(tasks, 'frontend'), { recursive: true });
  mkdirSync(scripts, { recursive: true });
  for (const file of ['mark-task-merged.mjs', 'task-records.mjs'])
    copyFileSync(join(source, file), join(scripts, file));
  const git = (...args) =>
    execFileSync('git', args, {
      cwd: root,
      encoding: 'utf8',
      stdio: 'pipe',
    }).trim();
  git('init', '--bare', '-b', 'main', remote);
  git('init', '-b', 'main');
  git('remote', 'add', 'origin', remote);
  const rows = [];
  for (const id of ['T005', 'T006', 'T010']) {
    const primary = id === 'T005';
    const status = primary ? 'Completed' : 'Blocked';
    const delivery = primary ? 'PR Open' : '—';
    const file = `frontend/${id}-example.md`;
    rows.push(
      `| ${id} | [Example](${file}) | ${status} | ${delivery} | Example. |`,
    );
    writeFileSync(
      join(tasks, file),
      [
        `# ${id} — Sample`,
        '',
        'Created: 2026-12-29',
        'Status: ' + status,
        'Delivery: ' + delivery,
        primary
          ? 'Base branch: main\nBranch: feat/T005-logging'
          : 'Depends on: T005\nBlocked by: Dependencies',
        '',
        '## What',
        '',
        '## Open Questions',
        '',
        'None — all planning decisions resolved.',
        '',
      ].join('\n'),
    );
  }
  // The recorded prior merge belongs to a different history despite its target label.
  rows.push(
    '| T020 | [Missing](frontend/T020-other.md) | Completed | Merged | Other. |',
    '| T021 | [Waiting](frontend/T021-waiting.md) | Blocked | — | Waiting. |',
  );
  writeFileSync(
    join(tasks, 'frontend/T020-other.md'),
    [
      '# T020 — Other',
      '',
      'Created: 2026-12-29',
      'Status: Completed',
      'Delivery: Merged',
      'Target branch: main',
      'Merged commit: ' + DEFAULT_SHA,
      '',
      '## What',
      '',
    ].join('\n'),
  );
  writeFileSync(
    join(tasks, 'frontend/T021-waiting.md'),
    readFileSync(join(tasks, 'frontend/T006-example.md'), 'utf8')
      .replace('T006', 'T021')
      .replace('Depends on: T005', 'Depends on: T005, T020'),
  );
  writeFileSync(join(tasks, 'README.md'), rows.join('\n') + '\n');
  git('add', '.');
  git(
    '-c',
    'user.name=Test',
    '-c',
    'user.email=test@example.com',
    'commit',
    '-m',
    'merged task',
  );
  git('push', 'origin', 'main');
  const sha = git('rev-parse', 'HEAD');
  const workflow = readFileSync(
    join(source, '../../.github/workflows/mark-task-merged.yml'),
    'utf8',
  );
  const shell = workflow
    .split('        run: |\n')
    .at(-1)
    .replace(/^          /gm, '');
  const run = (mergeSha = sha) =>
    execFileSync('bash', ['-c', shell], {
      cwd: root,
      stdio: 'pipe',
      env: {
        ...process.env,
        HEAD_BRANCH: 'feat/T005-logging',
        TARGET_BRANCH: 'main',
        PR_NUMBER: '12',
        PR_URL: PR12_URL,
        MERGE_COMMIT_SHA: mergeSha,
        MERGED_AT: DEFAULT_TIME,
      },
    });
  // A stale dispatch for a recreated branch must not release plans on this checkout.
  assert.throws(() => run(DEFAULT_SHA), /merge commit.*target/i);
  assert.equal(git('rev-parse', 'origin/main'), sha);
  run();
  const tip = git('rev-parse', 'origin/main');
  assert.equal(git('rev-parse', tip + '^'), sha);
  for (const id of ['T006', 'T010']) {
    assert.match(
      git(
        'show',
        tip + ':docs/Engineering/Tasks/frontend/' + id + '-example.md',
      ),
      /^Status: Ready$/m,
    );
  }
  assert.match(
    git('show', tip + ':docs/Engineering/Tasks/frontend/T021-waiting.md'),
    /^Status: Blocked$/m,
  );
  assert.equal(git('diff', '--name-only', sha, tip).split('\n').length, 4);
  assert.equal(git('status', '--porcelain'), '');
  run();
  assert.equal(git('rev-parse', 'origin/main'), tip);
});
