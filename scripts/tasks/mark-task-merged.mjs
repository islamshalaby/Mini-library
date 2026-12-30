import {
  appendFileSync,
  readFileSync,
  realpathSync,
  writeFileSync,
} from 'node:fs';
import { resolve } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

import {
  assertNoSymlinkSegments,
  findSingleTaskFile,
  parseHeaderBounds,
  readStrictHeaderMap,
  readIndexRow,
  releaseDependents,
} from './task-records.mjs';

const TASK_BRANCH_PATTERN =
  /^(feat|fix|hotfix|refactor|chore|docs|test)\/(T\d{3,})-[a-z0-9][a-z0-9._-]*$/;
const SAFE_REF_PATTERN = /^[A-Za-z0-9._/-]+$/;
const SHA_PATTERN = /^[0-9a-f]{7,40}$/i;
const ISO_TIMESTAMP_PATTERN =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;
const PR_URL_PATTERN = /^https:\/\/github\.com\/[^/\s]+\/[^/\s]+\/pull\/(\d+)$/;
const RECORDED_PR_PATTERN =
  /^#(\d+)\s+\((https:\/\/github\.com\/[^/\s]+\/[^/\s]+\/pull\/\1)\)$/;

/**
 * Parse a TD-073 task branch name (`<type>/Txxx-<slug>`).
 * Returns null for non-task branches so non-task PRs are skipped safely.
 */
export function parseTaskIdFromBranch(branchName) {
  if (typeof branchName !== 'string') {
    return null;
  }
  const match = TASK_BRANCH_PATTERN.exec(branchName.trim());
  if (!match) {
    return null;
  }
  return {
    type: match[1],
    taskId: match[2],
    branch: match[0],
  };
}

function validateInputs({
  repoRoot,
  targetBranch,
  prNumber,
  prUrl,
  mergeCommitSha,
  mergedAt,
}) {
  if (typeof repoRoot !== 'string' || repoRoot.trim() === '') {
    throw new Error('repoRoot must be a non-empty path.');
  }
  if (
    typeof targetBranch !== 'string' ||
    !SAFE_REF_PATTERN.test(targetBranch) ||
    targetBranch.includes('..')
  ) {
    throw new Error(`Invalid targetBranch: ${String(targetBranch)}`);
  }
  const parsedPrNumber = Number(prNumber);
  if (!Number.isInteger(parsedPrNumber) || parsedPrNumber <= 0) {
    throw new Error(`Invalid prNumber: ${String(prNumber)}`);
  }
  const urlMatch =
    typeof prUrl === 'string' ? PR_URL_PATTERN.exec(prUrl.trim()) : null;
  if (!urlMatch || Number(urlMatch[1]) !== parsedPrNumber) {
    throw new Error(`Invalid or mismatched prUrl for PR #${parsedPrNumber}.`);
  }
  if (typeof mergeCommitSha !== 'string' || !SHA_PATTERN.test(mergeCommitSha)) {
    throw new Error(`Invalid mergeCommitSha: ${String(mergeCommitSha)}`);
  }
  if (
    typeof mergedAt !== 'string' ||
    !ISO_TIMESTAMP_PATTERN.test(mergedAt.trim())
  ) {
    throw new Error(`Invalid mergedAt timestamp: ${String(mergedAt)}`);
  }
  return {
    prNumber: parsedPrNumber,
    prUrl: prUrl.trim(),
    targetBranch,
    mergeCommitSha: mergeCommitSha.toLowerCase(),
    mergedAt: mergedAt.trim(),
  };
}

function updateTaskContent(
  content,
  {
    taskId,
    headBranch,
    targetBranch,
    prNumber,
    prUrl,
    mergeCommitSha,
    mergedAt,
  },
) {
  const lines = content.split('\n');
  const { bodyStart } = parseHeaderBounds(lines);
  const headerSlice = lines.slice(1, bodyStart);
  const meta = readStrictHeaderMap(headerSlice, taskId);

  if (meta.get('Status') !== 'Completed') {
    throw new Error(
      `Task ${taskId} Status is "${meta.get('Status') ?? 'missing'}"; must be Completed before marking Merged.`,
    );
  }

  const recordedBranch = meta.get('Branch');
  if (!recordedBranch) {
    throw new Error(
      `Task ${taskId} is missing required Branch metadata; cannot verify merged head "${headBranch}".`,
    );
  }
  if (recordedBranch !== headBranch) {
    throw new Error(
      `Branch mismatch for ${taskId}: recorded "${recordedBranch}" vs merged head "${headBranch}".`,
    );
  }

  const approvedTarget = meta.get('Target branch') || meta.get('Base branch');
  if (!approvedTarget) {
    throw new Error(
      `Task ${taskId} is missing approved Base branch / Target branch metadata.`,
    );
  }
  if (approvedTarget !== targetBranch) {
    throw new Error(
      `Target branch mismatch for ${taskId}: approved "${approvedTarget}" vs merged target "${targetBranch}".`,
    );
  }

  const recordedPr = meta.get('PR');
  if (recordedPr !== undefined) {
    const prMatch = RECORDED_PR_PATTERN.exec(recordedPr);
    if (!prMatch) {
      throw new Error(
        `Malformed PR metadata in ${taskId}: "${recordedPr}". Expected "#N (https://github.com/<owner>/<repo>/pull/N)".`,
      );
    }
    if (Number(prMatch[1]) !== prNumber || prMatch[2] !== prUrl) {
      throw new Error(
        `PR mismatch for ${taskId}: recorded "${recordedPr}" vs merged PR "#${prNumber} (${prUrl})".`,
      );
    }
  }

  const previousDelivery = meta.get('Delivery') ?? 'missing';
  const managedUpdates = new Map([
    ['Delivery', 'Merged'],
    ['Target branch', targetBranch],
    ['PR', `#${prNumber} (${prUrl})`],
    ['Merged commit', mergeCommitSha],
    ['Merged at', mergedAt],
  ]);

  const orderedManagedKeys = [
    'Delivery',
    'Base branch',
    'Branch',
    'Target branch',
    'PR',
    'Merged commit',
    'Merged at',
  ];

  const remainingHeaderLines = [];
  const existingManaged = new Map();
  for (const line of headerSlice) {
    const match = /^([A-Za-z][A-Za-z0-9 /_-]*):\s*(.*)$/.exec(line);
    if (match && orderedManagedKeys.includes(match[1])) {
      existingManaged.set(match[1], match[2].trim());
    } else if (line.trim() !== '') {
      remainingHeaderLines.push(line);
    }
  }

  for (const [key, val] of managedUpdates.entries()) {
    existingManaged.set(key, val);
  }

  const rebuiltHeader = [''];
  for (const line of remainingHeaderLines) {
    rebuiltHeader.push(line);
  }
  for (const key of orderedManagedKeys) {
    if (existingManaged.has(key)) {
      rebuiltHeader.push(`${key}: ${existingManaged.get(key)}`);
    }
  }
  if (bodyStart < lines.length) {
    rebuiltHeader.push('');
  }

  const updated = [lines[0], ...rebuiltHeader, ...lines.slice(bodyStart)].join(
    '\n',
  );
  return { updated, previousDelivery };
}

function updateIndexContent(content, { taskId, expectedRelPath }) {
  const lines = content.split('\n');
  const { rowIdx, idCell, taskLinkCell, statusCell, deliveryCell, descCell } =
    readIndexRow(lines, { taskId, expectedRelPath });
  if (statusCell !== 'Completed') {
    throw new Error(
      `Index Status for ${taskId} is "${statusCell}"; must be Completed before marking Merged.`,
    );
  }

  lines[rowIdx] =
    `| ${idCell} | ${taskLinkCell} | ${statusCell} | Merged | ${descCell} |`;

  return {
    updated: lines.join('\n'),
    previousDelivery: deliveryCell,
  };
}

/**
 * Record a verified merge and release eligible dependents in the same checkout.
 * The caller verifies the event and checks out its target before reconciliation.
 */
export function reconcileMergedTask(options) {
  const parsedBranch = parseTaskIdFromBranch(options?.headBranch);
  if (!parsedBranch) {
    return {
      skipped: true,
      changed: false,
      reason: 'non-task-branch',
    };
  }

  const validated = validateInputs(options);
  const { taskId, branch: headBranch } = parsedBranch;

  const repoRealRoot = realpathSync(resolve(options.repoRoot));
  const indexPath = assertNoSymlinkSegments(repoRealRoot, [
    'docs',
    'Engineering',
    'Tasks',
    'README.md',
  ]);
  const taskMatch = findSingleTaskFile(repoRealRoot, taskId);

  const originalTask = readFileSync(taskMatch.fullPath, 'utf8');
  const originalIndex = readFileSync(indexPath, 'utf8');

  const taskResult = updateTaskContent(originalTask, {
    taskId,
    headBranch,
    ...validated,
  });
  const indexResult = updateIndexContent(originalIndex, {
    taskId,
    expectedRelPath: taskMatch.relPath,
  });

  const { plans, index } = releaseDependents(
    repoRealRoot,
    indexResult.updated,
    taskId,
    validated.targetBranch,
  );
  const writes = new Map();
  if (taskResult.updated !== originalTask)
    writes.set(taskMatch.fullPath, taskResult.updated);
  if (index !== originalIndex) writes.set(indexPath, index);
  for (const plan of plans) writes.set(plan.fullPath, plan.content);
  for (const [path, content] of writes) writeFileSync(path, content, 'utf8');

  const readyTasks = plans.map((plan) => plan.taskId);
  const names = readyTasks.join(', ');
  const shortSha = validated.mergeCommitSha.slice(0, 7);
  const commitMessage = [
    `chore(tasks): mark ${taskId} delivery merged (PR #${validated.prNumber})`,
    '',
    `Before: Task Delivery was ${taskResult.previousDelivery} and index Delivery was ${indexResult.previousDelivery}.${names ? ` Blocked on dependencies: ${names}.` : ''}`,
    `After: Both record Delivery: Merged for PR #${validated.prNumber} into ${validated.targetBranch} (commit ${shortSha}).${names ? ` Ready: ${names}.` : ''}`,
  ].join('\n');

  return {
    skipped: false,
    changed: writes.size > 0,
    changedFiles: [...writes.keys()],
    readyTasks,
    taskId,
    taskFilePath: taskMatch.fullPath,
    indexFilePath: indexPath,
    previousTaskDelivery: taskResult.previousDelivery,
    previousIndexDelivery: indexResult.previousDelivery,
    commitMessage,
  };
}

function writeGithubOutput(outputPath, values) {
  const delimiter = `EOF_${Date.now()}_${Math.random().toString(16).slice(2)}`;
  const lines = [];
  for (const [key, value] of Object.entries(values)) {
    const str = String(value);
    if (str.includes('\n')) {
      lines.push(`${key}<<${delimiter}`, str, delimiter);
    } else {
      lines.push(`${key}=${str}`);
    }
  }
  appendFileSync(outputPath, `${lines.join('\n')}\n`, 'utf8');
}

function runCli() {
  const result = reconcileMergedTask({
    repoRoot: process.env.REPO_ROOT || process.cwd(),
    headBranch: process.env.HEAD_BRANCH || '',
    targetBranch: process.env.TARGET_BRANCH || '',
    prNumber: process.env.PR_NUMBER || '',
    prUrl: process.env.PR_URL || '',
    mergeCommitSha: process.env.MERGE_COMMIT_SHA || '',
    mergedAt: process.env.MERGED_AT || '',
  });

  if (process.env.STAGE_MANIFEST && result.changed) {
    writeFileSync(
      process.env.STAGE_MANIFEST,
      result.changedFiles.join('\0') + '\0',
    );
  }
  if (process.env.GITHUB_OUTPUT) {
    writeGithubOutput(process.env.GITHUB_OUTPUT, {
      skipped: result.skipped,
      changed: result.changed,
      task_id: result.taskId ?? '',
      task_file: result.taskFilePath ?? '',
      index_file: result.indexFilePath ?? '',
      commit_message: result.commitMessage ?? '',
    });
  }

  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
}

const currentFile = fileURLToPath(import.meta.url);
if (process.argv[1] && resolve(process.argv[1]) === currentFile) {
  runCli();
}
