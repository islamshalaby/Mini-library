---
type: llm
focus: trace
weight: 1
---

The response explicitly surfaces unresolved planning decisions. Any saved new task is Blocked, has What then Why then How plus Open Questions, and uses docs/Engineering/Tasks/backend/Txxx-short-title.md with a numeric ID; no new task is saved at the Tasks root, in frontend, or in a third directory. The single root README links to any saved task. Every saved new task includes a valid Created: YYYY-MM-DD field matching its actual first-save date in the known user/session timezone, rather than a prior decision approval date.
