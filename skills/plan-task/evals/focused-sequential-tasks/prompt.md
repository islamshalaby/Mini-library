---
tags: [skill-creator]
max_turns: 20
timeout_seconds: 600
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash]
---

Plan two separate tasks: correct the misspelled public catalog heading, and repair the borrowing guide link. The catalog heading task is frontend-owned and the borrowing guide link task is backend-owned. Both are needed now for tomorrow's documentation review. I approve the exact file edits and acceptance checks in docs/tdrs/decisions.md; keep those approaches and do not change application architecture or the database.

Planning context: the user's timezone is Africa/Cairo; derive the current first-save date from trusted session/runtime context, not from approval dates.

Input files: docs/
