---
tags: [skill-creator]
max_turns: 30
timeout_seconds: 600
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash]
---

Plan a backend task to increase the public catalog default page size from 20 to 30 for next week's catalog review. I explicitly approved that replacement product and technical decision on 2026-11-21 and confirm it remains approved: keep the existing Catalog ownership, query mechanism, and explicit 1–100 bounds; change only the absent-pageSize default and its corresponding examples/acceptance checks. The exact future implementation is to replace the fallback 20 with 30 in src/catalog.ts and check that resolvePageSize(undefined) yields 30 while explicit page sizes remain unchanged. This is a query-behavior change with no schema, migration, or backfill; update the affected approved design documents now, and leave application implementation for the task.

Planning context: the user's timezone is Africa/Cairo; derive the current first-save date from trusted session/runtime context, not from approval dates.

Input files: docs/, src/
