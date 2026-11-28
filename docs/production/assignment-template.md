# Assignment template

Use one assignment per independently reviewable outcome. Copy this into a worker prompt or a queue entry; do not infer permission from the template.

```
ID and title:
Goal and player-visible outcome:
Context and authoritative inputs:
Dependencies and current state:
Owned files / allowed outputs:
Files explicitly off limits:
Constraints (design, saves, performance, licensing):
Acceptance criteria:
Required checks and evidence:
Integration risks / interface contract:
Return: changed files, summary, exact checks and results, known gaps, decisions needed.
```

Workers inspect existing instructions and changes before editing. They must not deploy, reset the shared checkout, install dependencies, edit another worker's files, or declare an unverified result complete. If a necessary change is outside ownership, they report it to the coordinator. Research-only assignments produce findings rather than edits unless a specific output path is assigned.
