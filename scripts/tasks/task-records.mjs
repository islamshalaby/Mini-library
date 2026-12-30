import { spawnSync } from 'node:child_process';
import {
  existsSync,
  lstatSync,
  readdirSync,
  realpathSync,
  readFileSync,
} from 'node:fs';
import { join, relative } from 'node:path';

export function assertNoSymlinkSegments(realRoot, segments) {
  let current = realRoot;
  for (const segment of segments) {
    current = join(current, segment);
    if (!existsSync(current)) {
      throw new Error(`Required path does not exist: ${current}`);
    }
    if (lstatSync(current).isSymbolicLink()) {
      throw new Error(`Refusing symlink path segment: ${current}`);
    }
    const realCurrent = realpathSync(current);
    const rel = relative(realRoot, realCurrent);
    if (rel === '' || rel.startsWith('..') || rel.includes('..')) {
      throw new Error(`Path resolves outside repository root: ${current}`);
    }
  }
  return realpathSync(current);
}

export function findSingleTaskFile(repoRealRoot, taskId) {
  const filePrefix = `${taskId}-`;
  const matches = [];

  for (const ownerDir of ['backend', 'frontend']) {
    const dirCandidate = join(
      repoRealRoot,
      'docs',
      'Engineering',
      'Tasks',
      ownerDir,
    );
    if (!existsSync(dirCandidate)) {
      continue;
    }
    const dirRealPath = assertNoSymlinkSegments(repoRealRoot, [
      'docs',
      'Engineering',
      'Tasks',
      ownerDir,
    ]);
    for (const entry of readdirSync(dirRealPath)) {
      if (entry.startsWith(filePrefix) && entry.endsWith('.md')) {
        const fullPath = assertNoSymlinkSegments(repoRealRoot, [
          'docs',
          'Engineering',
          'Tasks',
          ownerDir,
          entry,
        ]);
        matches.push({
          ownerDir,
          relPath: `${ownerDir}/${entry}`,
          fullPath,
        });
      }
    }
  }

  if (matches.length !== 1) {
    throw new Error(
      `Expected exactly 1 task file for ${taskId}, found ${matches.length}.`,
    );
  }
  return matches[0];
}

export function parseHeaderBounds(lines) {
  if (lines.length === 0 || !lines[0].startsWith('# ')) {
    throw new Error('Task file must start with a level-1 Markdown heading.');
  }
  let bodyStart = lines.findIndex(
    (line, idx) => idx > 0 && line.startsWith('## '),
  );
  if (bodyStart === -1) {
    bodyStart = lines.length;
  }
  return { bodyStart };
}

export function readStrictHeaderMap(headerLines, taskId) {
  const map = new Map();
  for (const line of headerLines) {
    const match = /^([A-Za-z][A-Za-z0-9 /_-]*):\s*(.*)$/.exec(line);
    if (match) {
      const key = match[1];
      if (map.has(key)) {
        throw new Error(`Duplicate metadata header "${key}" in ${taskId}.`);
      }
      map.set(key, match[2].trim());
    }
  }
  return map;
}

export function readIndexRow(lines, { taskId, expectedRelPath }) {
  const rowMatches = [];

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (
      line.split('|', 2)[1]?.trim() === taskId &&
      line.trimStart().startsWith('|')
    ) {
      rowMatches.push(i);
    }
  }

  if (rowMatches.length !== 1) {
    throw new Error(
      `Expected exactly 1 index row for ${taskId} in README.md, found ${rowMatches.length}.`,
    );
  }

  const rowIdx = rowMatches[0];
  const cells = lines[rowIdx]
    .split('|')
    .slice(1, -1)
    .map((cell) => cell.trim());

  if (cells.length !== 5) {
    throw new Error(
      `Unexpected README.md table format for ${taskId}: expected 5 columns (ID | Task | Status | Delivery | Description), got ${cells.length}.`,
    );
  }

  const [idCell, taskLinkCell, statusCell, deliveryCell, descCell] = cells;
  if (idCell !== taskId) {
    throw new Error(`Index ID mismatch: expected ${taskId}, got ${idCell}.`);
  }
  if (
    !/^\[[^\]]+\]\([^)]+\)$/.test(taskLinkCell) ||
    !taskLinkCell.endsWith(`(${expectedRelPath})`)
  ) {
    throw new Error(
      `Index link mismatch for ${taskId}: expected link target (${expectedRelPath}).`,
    );
  }
  return { rowIdx, idCell, taskLinkCell, statusCell, deliveryCell, descCell };
}

// Only the explicitly settled planning section qualifies. Preserve later reviews.
function hasResolvedQuestions(lines) {
  const headings = lines.filter((line) =>
    /^##\s+Open Questions\b/i.test(line.trim()),
  );
  if (headings.length !== 1 || headings[0].trim() !== '## Open Questions')
    return false;
  const start = lines.indexOf(headings[0]) + 1;
  const end = lines.findIndex(
    (line, i) => i >= start && line.startsWith('## '),
  );
  return (
    lines
      .slice(start, end < 0 ? undefined : end)
      .join('\n')
      .trim() === 'None — all planning decisions resolved.'
  );
}

function readRecord(root, rows, taskId) {
  const { relPath, fullPath } = findSingleTaskFile(root, taskId);
  const row = readIndexRow(rows, { taskId, expectedRelPath: relPath });
  const lines = readFileSync(fullPath, 'utf8').split('\n');
  const { bodyStart } = parseHeaderBounds(lines);
  if (lines[0].split(' ')[1] !== taskId) throw new Error('Heading mismatch');
  const meta = readStrictHeaderMap(lines.slice(1, bodyStart), taskId);
  if (
    row.statusCell !== meta.get('Status') ||
    row.deliveryCell !== meta.get('Delivery')
  ) {
    throw new Error('Task and index disagree');
  }
  return { taskId, fullPath, lines, meta, row, bodyStart };
}

function delivered(record, target, root) {
  if (
    !record ||
    record.row.statusCell !== 'Completed' ||
    record.row.deliveryCell !== 'Merged'
  )
    return false;
  const { meta, taskId } = record;
  // TD-073 records these direct landings without fabricated PR fields.
  if (
    /^T00[1-4]$|^T010$/.test(taskId) &&
    !meta.has('Target branch') &&
    !meta.has('Branch')
  )
    return target === 'main';
  const sha = meta.get('Merged commit') ?? '';
  if (meta.get('Target branch') !== target || !/^[0-9a-f]{7,40}$/i.test(sha))
    return false;
  return (
    spawnSync('git', ['merge-base', '--is-ancestor', sha, 'HEAD'], {
      cwd: root,
      stdio: 'ignore',
    }).status === 0
  );
}

function eligible(record, mergedId, target, isDelivered) {
  const { meta, lines, row, taskId } = record;
  if (
    row.statusCell !== 'Blocked' ||
    row.deliveryCell !== '—' ||
    meta.get('Blocked by') !== 'Dependencies' ||
    (meta.get('Ready on') ?? 'main') !== target
  )
    return false;
  const deps = (meta.get('Depends on') ?? '').split(',').map((id) => id.trim());
  if (
    !deps.includes(mergedId) ||
    deps.includes(taskId) ||
    new Set(deps).size !== deps.length ||
    !deps.every((id) => /^T\d{3,}$/.test(id))
  )
    return false;
  // Unknown fields may describe prior execution or a second blocker.
  const header = lines.slice(1, record.bodyStart);
  const planningField =
    /^(Created|Status|Delivery|Depends on|Blocked by|Ready on):/;
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(meta.get('Created') ?? '') ||
    header.some((line) => line.trim() && !planningField.test(line)) ||
    lines.some((line) => /^##\s+Implementation Record\b/i.test(line.trim())) ||
    !hasResolvedQuestions(lines)
  )
    return false;
  // The primary task was validated against this event and may still be PR Open on disk.
  return deps.every((id) => id === mergedId || isDelivered(id));
}

export function releaseDependents(root, index, mergedId, target) {
  const rows = index.split('\n');
  const plans = [];
  const records = new Map();
  function lookup(id) {
    if (!records.has(id)) {
      try {
        records.set(id, readRecord(root, rows, id));
      } catch (error) {
        // An unverifiable plan must never prevent recording the primary merge.
        console.warn('Skipping readiness for ' + id + ': ' + error.message);
        records.set(id, null);
      }
    }
    return records.get(id);
  }
  const deliveries = new Map();
  function isDelivered(id) {
    if (!deliveries.has(id)) {
      deliveries.set(id, delivered(lookup(id), target, root));
    }
    return deliveries.get(id);
  }
  for (const line of rows) {
    const id = /^\|\s*(T\d{3,})\s*\|[^|]*\|\s*Blocked\s*\|/.exec(line)?.[1];
    if (!id) continue;
    const record = lookup(id);
    if (!record || !eligible(record, mergedId, target, isDelivered)) continue;
    const { fullPath, lines, bodyStart, row } = record;
    const header = lines.slice(0, bodyStart).map((line) => {
      if (line.startsWith('Status:')) return 'Status: Ready';
      if (line.startsWith('Blocked by:')) return 'Blocked by: —';
      return line;
    });
    plans.push({
      taskId: id,
      fullPath,
      content: [...header, ...lines.slice(bodyStart)].join('\n'),
    });
    const cells = line.split('|');
    cells[3] = ' Ready ';
    rows[row.rowIdx] = cells.join('|');
  }
  return { plans, index: rows.join('\n') };
}
