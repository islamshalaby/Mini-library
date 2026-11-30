---
tags: [skill-creator]
max_turns: 30
timeout_seconds: 600
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash]
---

Groom existing backend T012 and reconcile its plan with the explicit replacement approval in the current product and technical decision registers. Some current prose did not catch up after approval. Preserve the original task and answered-question history; ask only about genuinely unresolved decisions, and do not implement application changes.

Planning context: the user's timezone is Africa/Cairo; use the actual current review date, preserving original task creation dates.

Input files: docs/, src/, tests/, skills/
