import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import {
  appendFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { reconcileMergedTask } from './mark-task-merged.mjs';

const read = (path) => readFileSync(path, 'utf8');
const resolved = 'None — all planning decisions resolved.';

function fixture(t, targetBranch = 'main') {
  const repoRoot = mkdtempSync(join(tmpdir(), 'task-ready-'));
  t.after(() => rmSync(repoRoot, { recursive: true, force: true }));
  const root = join(repoRoot, 'docs/Engineering/Tasks');
  for (const dir of ['backend', 'frontend'])
    mkdirSync(join(root, dir), { recursive: true });
  const index = join(root, 'README.md');
  const add = (
    id,
    {
      owner = 'frontend',
      status = 'Blocked',
      delivery = '—',
      deps = 'T012',
      blocker = 'Dependencies',
      extra = '',
      questions = resolved,
      rowStatus = status,
      rowDelivery = delivery,
    } = {},
  ) => {
    const file = `${owner}/${id}-example.md`;
    const path = join(root, file);
    writeFileSync(
      path,
      [
        `# ${id} — Example`,
        '',
        'Created: 2026-12-29',
        'Status: ' + status,
        'Delivery: ' + delivery,
        'Depends on: ' + deps,
        'Blocked by: ' + blocker,
        extra,
        '## What',
        'Keep this body.',
        '## Open Questions',
        '',
        questions,
        '',
      ].join('\n'),
    );
    appendFileSync(
      index,
      `| ${id} | [Example](${file}) | ${rowStatus} | ${rowDelivery} | Example. |\n`,
    );
    return path;
  };
  const headBranch = 'feat/T012-scaffold';
  const primary = add('T012', {
    status: 'Completed',
    delivery: 'PR Open',
    deps: 'T011',
    blocker: '—',
    extra: `Base branch: ${targetBranch}\nBranch: ${headBranch}\n`,
  });
  const run = () =>
    reconcileMergedTask({
      repoRoot,
      headBranch,
      targetBranch,
      prNumber: 7,
      prUrl: 'https://github.com/islamshalaby/Mini-library/pull/7',
      mergeCommitSha: 'd6bc3dd13cb386603400f738db300749b10584df',
      mergedAt: '2026-12-30T07:17:22Z',
    });
  return { add, run, index, primary, repoRoot };
}

test('merge releases all direct dependents across owners, preserving scope and history', (t) => {
  const { add, run, index } = fixture(t);
  const first = add('T013');
  const sibling = add('T021', { owner: 'backend' });
  const later = add('T014', { deps: 'T013' });
  const before = read(first);
  const result = run();
  assert.equal(
    read(first),
    before
      .replace('Status: Blocked', 'Status: Ready')
      .replace('Blocked by: Dependencies', 'Blocked by: —'),
  );
  assert.match(read(sibling), /^Status: Ready$/m);
  assert.match(read(later), /^Status: Blocked$/m);
  for (const id of ['T013', 'T021']) {
    assert.match(read(index), new RegExp('^.*' + id + '.*Ready .*—', 'm'));
    assert.ok(result.commitMessage.includes(id));
  }
  assert.match(result.commitMessage, /Before: .*Blocked.*\nAfter: .*Ready/);
  assert.equal(run().changed, false);
});

test('dispatch retries can release a late plan only when every dependency is delivered on its branch', (t) => {
  const { add, run, index, repoRoot } = fixture(t);
  const git = (...args) =>
    execFileSync('git', args, {
      cwd: repoRoot,
      encoding: 'utf8',
      stdio: 'pipe',
    }).trim();
  git('init', '-b', 'main');
  git(
    '-c',
    'user.name=Test',
    '-c',
    'user.email=test@example.com',
    'commit',
    '--allow-empty',
    '-m',
    'prior delivery',
  );
  const priorCommit = git('rev-parse', 'HEAD');
  run();
  const other = add('T011', {
    status: 'Completed',
    delivery: 'PR Open',
    blocker: '—',
    deps: '—',
    extra: 'Target branch: main\nMerged commit: ' + priorCommit,
  });
  const plan = add('T013', { deps: 'T011, T012' });
  assert.equal(run().changed, false);
  writeFileSync(other, read(other).replace('PR Open', 'Merged'));
  assert.equal(run().changed, false);
  writeFileSync(index, read(index).replace('PR Open', 'Merged'));
  assert.equal(run().changed, true);
  assert.match(read(plan), /^Status: Ready$/m);
  assert.equal(run().changed, false);
});

test('a stacked merge releases only dependents explicitly planned for that branch', (t) => {
  const { add, run } = fixture(t, 'feat/T011-base');
  const ordinary = add('T013');
  const stacked = add('T020', { extra: 'Ready on: feat/T011-base' });
  run();
  assert.match(read(ordinary), /^Status: Blocked$/m);
  assert.match(read(stacked), /^Status: Ready$/m);
});

test('mixed blockers, unknown prerequisites, questions, started work and inconsistent records stay untouched', (t) => {
  const { add, run, primary, index } = fixture(t);
  const cases = [
    { blocker: 'Dependencies, Decision' },
    { questions: 'Q1: pick one' },
    { questions: resolved + '\nQ1: pending' },
    { extra: 'Branch: feat/T013-already-started' },
    { questions: resolved + '\n## Implementation Record\nStarted' },
    { rowStatus: 'Ready' },
    { rowDelivery: 'PR Open' },
    { delivery: 'PR Open' },
    { deps: 'T012, T999' },
    { deps: 'T012, T012' },
    { deps: 'T012, BAD' },
    { deps: 'T012, T024' },
    { extra: 'Blocked by: Dependencies' },
    { extra: 'Base branch: main' },
    { extra: 'Ready on: release' },
    { status: 'In Progress' },
    { status: 'In Review' },
    { status: 'Completed' },
    { status: 'Ready' },
    { deps: 'T012, T050' },
    { deps: 'T012, T051' },
    { deps: 'T012, T052' },
  ];
  for (const [id, extra, status] of [
    ['T050', 'Target branch: other\nMerged commit: aaaaaaa', 'Completed'],
    ['T051', '', 'Completed'],
    ['T052', 'Target branch: main\nMerged commit: aaaaaaa', 'In Review'],
  ]) {
    add(id, { status, delivery: 'Merged', extra, blocker: '—', deps: '—' });
  }
  const plans = cases.map((options, i) => add('T0' + (13 + i), options));
  const before = plans.map(read);
  const oldIndex = read(index);
  run();
  assert.match(read(primary), /^Delivery: Merged$/m);
  assert.deepEqual(plans.map(read), before);
  assert.equal(read(index), oldIndex.replace('PR Open', 'Merged'));
});

test('ambiguous, mislinked or symlinked dependents cannot redirect a write', (t) => {
  const { add, run, index } = fixture(t);
  const a = add('T013'),
    b = add('T014'),
    c = add('T015'),
    d = add('T016');
  const lines = read(index).trim().split('\n');
  writeFileSync(
    index,
    lines.concat(lines[1]).join('\n').replace('frontend/T014', 'backend/T014') +
      '\n',
  );
  symlinkSync(c, join(c, '../../backend/T015-alias.md'));
  writeFileSync(join(d, '../../backend/T016-dup.md'), read(d));
  const good = add('T017');
  run();
  for (const plan of [a, b, c, d])
    assert.match(read(plan), /^Status: Blocked$/m);
  assert.match(read(good), /^Status: Ready$/m);
});

test('incomplete or conflicting planning evidence cannot opt into automatic readiness', (t) => {
  const { add, run } = fixture(t);
  const cases = [
    ['Created: 2026-12-29', ''],
    ['Blocked by: Dependencies', ''],
    ['Depends on: T012', ''],
    ['## Open Questions', '## Notes'],
    ['## Open Questions', '## Open Questions\nQ1 pending\n## Open Questions'],
    ['## Open Questions', '## open questions\nQ1 pending\n## Open Questions'],
    ['Blocked by: Dependencies', 'Blocked by: Dependencies\nBlocked By: Q1'],
    ['Blocked by: Dependencies', 'Blocked by: Dependencies\n Blocked by: Q1'],
    ['## What', '## What\n## Implementation Record\nStarted'],
  ];
  const files = cases.map(([from, to], i) => {
    const file = add('T0' + (30 + i));
    writeFileSync(file, read(file).replace(from, to));
    return file;
  });
  const before = files.map(read);
  run();
  assert.deepEqual(files.map(read), before);
});
