import assert from 'node:assert/strict';
import {
  mkdtempSync,
  mkdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import {
  parseTaskIdFromBranch,
  reconcileMergedTask,
} from './mark-task-merged.mjs';

const DEFAULT_SHA = '1234567890abcdef1234567890abcdef12345678';
const DEFAULT_TIME = '2026-12-04T08:15:00Z';
const PR12_URL = 'https://github.com/islamshalaby/Mini-library/pull/12';

function createFixtureRepo({
  taskId = 'T005',
  dir = 'backend',
  fileName = 'T005-logging.md',
  taskHeaderLines = [
    'Created: 2026-12-01',
    'Status: Completed',
    'Delivery: PR Open',
    'Base branch: main',
    'Branch: feat/T005-logging',
    `PR: #12 (${PR12_URL})`,
  ],
  indexRows = [
    '| T005 | [backend/Operational logging](backend/T005-logging.md) | Completed | PR Open | Add redacted Pino logs. |',
  ],
} = {}) {
  const root = mkdtempSync(join(tmpdir(), 'mini-lib-merge-test-'));
  const tasksRoot = join(root, 'docs', 'Engineering', 'Tasks');
  mkdirSync(join(tasksRoot, 'backend'), { recursive: true });
  mkdirSync(join(tasksRoot, 'frontend'), { recursive: true });

  const taskPath = join(tasksRoot, dir, fileName);
  writeFileSync(
    taskPath,
    [
      `# ${taskId} — Sample task`,
      '',
      ...taskHeaderLines,
      '',
      '## What',
      '',
      'Sample body that must remain intact.',
      '',
    ].join('\n'),
    'utf8',
  );

  const indexPath = join(tasksRoot, 'README.md');
  writeFileSync(
    indexPath,
    [
      '# Task Index',
      '',
      '| ID | Task | Status | Delivery | One-line description |',
      '| --- | --- | --- | --- | --- |',
      ...indexRows,
      '',
    ].join('\n'),
    'utf8',
  );

  return { root, tasksRoot, taskPath, indexPath };
}

function baseArgs(repoRoot, overrides = {}) {
  return {
    repoRoot,
    headBranch: 'feat/T005-logging',
    targetBranch: 'main',
    prNumber: 12,
    prUrl: PR12_URL,
    mergeCommitSha: DEFAULT_SHA,
    mergedAt: DEFAULT_TIME,
    ...overrides,
  };
}

describe('parseTaskIdFromBranch', () => {
  it('extracts task ID and type from valid anchored TD-073 branch names', () => {
    assert.deepEqual(parseTaskIdFromBranch('feat/T005-operational-logging'), {
      type: 'feat',
      taskId: 'T005',
      branch: 'feat/T005-operational-logging',
    });
    assert.deepEqual(parseTaskIdFromBranch('hotfix/T1000-auth-fix'), {
      type: 'hotfix',
      taskId: 'T1000',
      branch: 'hotfix/T1000-auth-fix',
    });
  });

  it('rejects non-task branches, unanchored IDs, and unsupported prefixes', () => {
    for (const bad of [
      'main',
      'chore/update-readme',
      'feature/T005-logging',
      'feat/mention-T005-in-middle',
      'feat/T05-short',
    ]) {
      assert.equal(parseTaskIdFromBranch(bad), null);
    }
  });
});

describe('reconcileMergedTask', () => {
  it('skips non-task branches cleanly without modifying files', () => {
    const fixture = createFixtureRepo();
    try {
      const result = reconcileMergedTask(
        baseArgs(fixture.root, { headBranch: 'chore/docs-cleanup' }),
      );
      assert.equal(result.skipped, true);
      assert.equal(result.changed, false);
    } finally {
      rmSync(fixture.root, { recursive: true, force: true });
    }
  });

  it('updates PR Open task and index to Merged, preserves provenance, and stays idempotent', () => {
    const fixture = createFixtureRepo();
    try {
      const result = reconcileMergedTask(baseArgs(fixture.root));
      assert.equal(result.skipped, false);
      assert.equal(result.changed, true);
      assert.equal(result.taskId, 'T005');
      assert.match(
        result.commitMessage,
        /^chore\(tasks\): mark T005 delivery merged \(PR #12\)\n\nBefore: .*PR Open.*\nAfter: .*Merged.*main/s,
      );

      const updatedTask = readFileSync(fixture.taskPath, 'utf8');
      assert.match(updatedTask, /^Created: 2026-12-01$/m);
      assert.match(updatedTask, /^Status: Completed$/m);
      assert.match(updatedTask, /^Delivery: Merged$/m);
      assert.match(updatedTask, /^Base branch: main$/m);
      assert.match(updatedTask, /^Branch: feat\/T005-logging$/m);
      assert.match(updatedTask, /^Target branch: main$/m);
      assert.match(updatedTask, /^Merged commit: 1234567890abcdef/m);
      assert.match(updatedTask, /^Merged at: 2026-12-04T08:15:00Z$/m);
      assert.match(updatedTask, /Sample body that must remain intact\./);

      const updatedIndex = readFileSync(fixture.indexPath, 'utf8');
      assert.match(
        updatedIndex,
        /\| T005 \| \[backend\/Operational logging\]\(backend\/T005-logging\.md\) \| Completed \| Merged \| Add redacted Pino logs\. \|/,
      );

      const secondRun = reconcileMergedTask(baseArgs(fixture.root));
      assert.equal(secondRun.changed, false);
    } finally {
      rmSync(fixture.root, { recursive: true, force: true });
    }
  });

  it('reconciles directly from — to Merged when Target branch approves retargeting and preserves Base branch', () => {
    const pr14Url = 'https://github.com/islamshalaby/Mini-library/pull/14';
    const fixture = createFixtureRepo({
      taskId: 'T006',
      fileName: 'T006-http-foundation.md',
      taskHeaderLines: [
        'Created: 2026-12-01',
        'Status: Completed',
        'Delivery: —',
        'Base branch: feat/T005-logging',
        'Branch: feat/T006-http-foundation',
        'Target branch: main',
      ],
      indexRows: [
        '| T006 | [backend/HTTP foundation](backend/T006-http-foundation.md) | Completed | — | Add HTTP foundation. |',
      ],
    });
    try {
      const result = reconcileMergedTask(
        baseArgs(fixture.root, {
          headBranch: 'feat/T006-http-foundation',
          targetBranch: 'main',
          prNumber: 14,
          prUrl: pr14Url,
        }),
      );
      assert.equal(result.changed, true);
      assert.match(result.commitMessage, /Before: .*—/);
      const updatedTask = readFileSync(fixture.taskPath, 'utf8');
      assert.match(updatedTask, /^Base branch: feat\/T005-logging$/m);
      assert.match(updatedTask, /^Target branch: main$/m);
      assert.match(updatedTask, /^Delivery: Merged$/m);
    } finally {
      rmSync(fixture.root, { recursive: true, force: true });
    }
  });

  it('supports stacked merges into an approved non-main base branch without touching sibling rows', () => {
    const pr15Url = 'https://github.com/islamshalaby/Mini-library/pull/15';
    const fixture = createFixtureRepo({
      taskId: 'T006',
      fileName: 'T006-http-foundation.md',
      taskHeaderLines: [
        'Created: 2026-12-01',
        'Status: Completed',
        'Delivery: PR Open',
        'Base branch: feat/T005-logging',
        'Branch: feat/T006-http-foundation',
        `PR: #15 (${pr15Url})`,
      ],
      indexRows: [
        '| T005 | [backend/Operational logging](backend/T005-logging.md) | Completed | PR Open | Add logs. |',
        '| T006 | [backend/HTTP foundation](backend/T006-http-foundation.md) | Completed | PR Open | Add HTTP. |',
      ],
    });
    try {
      const result = reconcileMergedTask(
        baseArgs(fixture.root, {
          headBranch: 'feat/T006-http-foundation',
          targetBranch: 'feat/T005-logging',
          prNumber: 15,
          prUrl: pr15Url,
        }),
      );
      assert.equal(result.changed, true);
      const updatedIndex = readFileSync(fixture.indexPath, 'utf8');
      assert.match(updatedIndex, /\| T005 \| .* \| Completed \| PR Open \|/);
      assert.match(updatedIndex, /\| T006 \| .* \| Completed \| Merged \|/);
    } finally {
      rmSync(fixture.root, { recursive: true, force: true });
    }
  });

  it('rejects unapproved target branch mismatches, missing/mismatched branch, duplicate headers, and malformed/mismatched PR', () => {
    const cases = [
      {
        name: 'unapproved target branch',
        headers: [
          'Created: 2026-12-01',
          'Status: Completed',
          'Delivery: PR Open',
          'Base branch: feat/T005-logging',
          'Branch: feat/T005-logging',
          'Target branch: approved-release',
        ],
        overrides: { targetBranch: 'unapproved-release' },
        pattern: /Target branch mismatch/,
      },
      {
        name: 'unapproved retargeting away from Base branch',
        headers: [
          'Created: 2026-12-01',
          'Status: Completed',
          'Delivery: PR Open',
          'Base branch: feat/T004-base',
          'Branch: feat/T005-logging',
        ],
        overrides: { targetBranch: 'main' },
        pattern: /Target branch mismatch/,
      },
      {
        name: 'non-Completed status',
        headers: [
          'Created: 2026-12-01',
          'Status: In Review',
          'Delivery: PR Open',
          'Base branch: main',
          'Branch: feat/T005-logging',
        ],
        overrides: {},
        pattern: /Completed/,
      },
      {
        name: 'missing Branch header',
        headers: [
          'Created: 2026-12-01',
          'Status: Completed',
          'Delivery: PR Open',
          'Base branch: main',
        ],
        overrides: {},
        pattern: /missing required Branch/,
      },
      {
        name: 'mismatched Branch header',
        headers: [
          'Created: 2026-12-01',
          'Status: Completed',
          'Delivery: PR Open',
          'Base branch: main',
          'Branch: fix/T005-other',
        ],
        overrides: {},
        pattern: /Branch mismatch/,
      },
      {
        name: 'duplicate header',
        headers: [
          'Created: 2026-12-01',
          'Status: Completed',
          'Status: Completed',
          'Delivery: PR Open',
          'Base branch: main',
          'Branch: feat/T005-logging',
        ],
        overrides: {},
        pattern: /Duplicate metadata header/,
      },
      {
        name: 'malformed PR header',
        headers: [
          'Created: 2026-12-01',
          'Status: Completed',
          'Delivery: PR Open',
          'Base branch: main',
          'Branch: feat/T005-logging',
          'PR: not-a-valid-pr-ref',
        ],
        overrides: {},
        pattern: /Malformed PR metadata/,
      },
      {
        name: 'mismatched PR number',
        headers: [
          'Created: 2026-12-01',
          'Status: Completed',
          'Delivery: PR Open',
          'Base branch: main',
          'Branch: feat/T005-logging',
          `PR: #12 (${PR12_URL})`,
        ],
        overrides: {
          prNumber: 99,
          prUrl: 'https://github.com/islamshalaby/Mini-library/pull/99',
        },
        pattern: /PR mismatch/,
      },
    ];

    for (const testCase of cases) {
      const fixture = createFixtureRepo({ taskHeaderLines: testCase.headers });
      try {
        assert.throws(
          () => reconcileMergedTask(baseArgs(fixture.root, testCase.overrides)),
          testCase.pattern,
          `Expected failure for: ${testCase.name}`,
        );
      } finally {
        rmSync(fixture.root, { recursive: true, force: true });
      }
    }
  });

  it('rejects duplicate task files, leaf symlinks, and symlinked ancestor directories', () => {
    const duplicate = createFixtureRepo();
    try {
      writeFileSync(
        join(duplicate.tasksRoot, 'frontend', 'T005-duplicate.md'),
        '# T005 — dup\n',
        'utf8',
      );
      assert.throws(
        () => reconcileMergedTask(baseArgs(duplicate.root)),
        /Expected exactly 1 task file/,
      );
    } finally {
      rmSync(duplicate.root, { recursive: true, force: true });
    }

    // Leaf symlink escape
    const outsideDir = mkdtempSync(join(tmpdir(), 'mini-lib-outside-'));
    const leafFixture = createFixtureRepo();
    try {
      rmSync(leafFixture.taskPath);
      const outsideFile = join(outsideDir, 'outside.md');
      writeFileSync(outsideFile, '# T005 — Outside\n', 'utf8');
      symlinkSync(outsideFile, leafFixture.taskPath);
      assert.throws(
        () => reconcileMergedTask(baseArgs(leafFixture.root)),
        /symlink/i,
      );
    } finally {
      rmSync(leafFixture.root, { recursive: true, force: true });
      rmSync(outsideDir, { recursive: true, force: true });
    }

    // Ancestor symlink escape (docs/ points outside repository root)
    const realDocsFixture = createFixtureRepo();
    const wrapperRepo = mkdtempSync(join(tmpdir(), 'mini-lib-ancestor-'));
    try {
      symlinkSync(
        join(realDocsFixture.root, 'docs'),
        join(wrapperRepo, 'docs'),
      );
      assert.throws(
        () => reconcileMergedTask(baseArgs(wrapperRepo)),
        /symlink/i,
      );
    } finally {
      rmSync(realDocsFixture.root, { recursive: true, force: true });
      rmSync(wrapperRepo, { recursive: true, force: true });
    }
  });
});
