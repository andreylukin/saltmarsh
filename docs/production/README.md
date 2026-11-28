# Character production pipeline

This is an operator-run pipeline, not an autonomous scheduler. The coordinator reads [the queue](queue.md), delegates bounded work to available subagents, integrates results, and records evidence. A future session must resume it explicitly; these files do not launch agents or keep work running.

## Non-negotiables

- Preserve the existing shared working tree, including uncommitted and untracked work. Inspect `git status --short` before assigning or integrating; do not reset or overwrite work.
- Each implementation assignment owns specific, non-overlapping files. If ownership cannot be separated, serialize the work. Workers report conflicts instead of resolving them by overwriting another worker's changes.
- Keep the game's established 1979 Saltmarsh setting and the pillars in `docs/design.md`. Game code determines facts and outcomes; generated dialogue must not invent them.
- No live deployment, external publication, purchases, or account changes as part of this pipeline without explicit authorization for that action.
- Existing saves must remain usable. Any save change needs a migration/default strategy and a regression test.
- Art is provisional until its source, license, technical checks, and in-game review are recorded. Blender-created or edited assets also require the Blender QA and export skills. Do not imply that a concept or unreviewed model is production-ready.

## Coordinator cycle

1. Read `docs/design.md`, the current game and tests, this playbook, and the queue. Check available agent capacity rather than assuming a fixed limit.
2. Select only `ready` assignments whose dependencies have passed. Confirm file ownership does not overlap with another active assignment or user work. Use [the assignment template](assignment-template.md) for each delegation, including test commands and a clear return format.
3. Dispatch only as many as the runtime supports, leaving the coordinator slot free. Research, implementation, and review can overlap only when their inputs and owned files are independent. If the queue has no independent ready work, integrate instead of inventing speculative work.
4. On return, inspect the actual diff and evidence. Run the relevant checks yourself. Review cross-cutting behavior in the integrated game; don't accept a worker's success report as proof. Record failed or blocked work without marking it done.
5. Update the queue with outcome, changed files, verification and next dependency. When a gate passes, make its dependents ready. Split later work into additional assignments only when the preceding slice reveals what is needed.

This session may have only three worker slots in addition to the coordinator; capacity can differ in later sessions. The goal of a hundred assignments is a planning scale, not a promise of one hundred simultaneous agents or one hundred fabricated tickets.

## Gates

An assignment is **done** only when its acceptance criteria are met and reviewed. A dependency is satisfied only by a done assignment, not merely a returned one.

1. **Direction:** Character choices and consequences fit the established setting and have a clear scope. Do not copy Baldur's Gate names, assets or text.
2. **Vertical slice:** A player can create or edit a character, make one meaningful choice, experience a deterministic consequence and see that consequence persist. The non-AI fallback must work too.
3. **Integration:** Review changes for regressions and reconcile contracts between workstreams. Run `npm run test:production` for the consolidated automated gate, including build, smoke, worker and character tests. Run narrower checks during development. Record exact commands and results; if a check cannot run, the gate remains open and the reason is recorded. Automated checks do not replace the manual art and playtest gates.
4. **Art:** Record origin and license, check technical constraints, and inspect assets from multiple angles in the actual game. Follow the applicable asset, Blender and engine-loading skills for the work performed. Visual targets are judged against the approved direction, not a placeholder screenshot alone.
5. **Release:** Play through the complete slice, check supported viewport/input behavior and performance, validate new and migrated saves, then get explicit deployment authorization. A local preview is not a release.

## Status vocabulary

`blocked` means dependencies or an identified external decision prevent starting; `ready` means scope, inputs and ownership are clear; `in progress` means a worker is assigned; `review` means the work has returned but has not passed integration; `done` means evidence was independently checked. A `blocked` task includes the precise blocker and next action. The coordinator alone advances gates.
