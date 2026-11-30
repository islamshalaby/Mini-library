---
tags: [skill-creator]
max_turns: 30
timeout_seconds: 600
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash]
---

Plan a frontend documentation task to correct the misleading explanation in docs/borrowing-guide.md before next week's guide review. I approve changing only that explanation to match the existing PRD: returning one copy frees a slot but does not guarantee a new borrow; all the other approved eligibility conditions still apply. Include a short concrete example and verify the guide reflects those rules. This is a documentation change only; preserve application architecture, database, and product rules, and leave the actual guide edit for implementation.

Planning context: the user's timezone is Africa/Cairo; derive the current first-save date from trusted session/runtime context, not from approval dates.

Input files: docs/
