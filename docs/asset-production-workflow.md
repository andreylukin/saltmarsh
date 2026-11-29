# Asset production workflow

The goal is a recognizable 1979 coastal world with realistic adult proportions, practical clothing and equipment, and weathered materials that read at the game's turned camera. Use the left panel of [the selected character reference](../art/concepts/character-style-selected.png) for characters and clothing. Use the [sewn-panel viewer](http://127.0.0.1:5173/oilskin-study.html?panels) to compare the coat's current fit and movement. Its shoulder fit is a useful reference. Its motion review is still open because the tails clip through the legs during the dodge.

## Dispatch a wave

1. Add jobs to [the queue](../art/production/asset-queue.json). Each job owns a separate directory, identifies its source inputs and dependencies, and describes what the reviewer should see.
2. Run `node scripts/asset-queue.mjs next` to generate briefs that fit the available slots. The coordinator marks each chosen job `active` and sends its brief to one worker. Use `node scripts/asset-queue.mjs brief <job-id>` to regenerate a single brief.
3. The worker writes its files and a `handoff.md` in the owned directory. The coordinator moves the job to `review` and assigns a different worker or personally reviews the evidence. A failed job returns to `revise` with a concrete note. When all checks pass, the coordinator records `review.by` and repository-relative `review.evidence` paths and marks the job `approved`. Jobs start once all their dependencies are approved.
4. Run `node scripts/asset-queue.mjs check` before dispatch or integration. The checker catches overlapping output directories, missing inputs, circular dependencies and incomplete approval records. The coordinator handles state edits and dispatch.

Use one versioned queue and one coordinator for shared approvals. Workers can operate in separate worktrees or in their assigned output folders. The current session can run three specialists alongside the coordinator. The queue can hold hundreds of jobs and issue successive waves. Simultaneous execution across hundreds of workers would require an external runner with enough capacity, isolated checkouts and a shared job store. Changing the worker limit changes how many briefs print, so set it to the capacity available to the dispatcher.

## Build and review

| Asset type | Build | Evidence |
| --- | --- | --- |
| Deforming clothing | Draft editable panels, drape on the target body, and export a plain fitting mesh. Correct motion on the existing rig before final UVs and materials. A Blender rest drape can be baked into the mesh. For motion corrections, export rig animation or morph targets that Three.js can play. | Compare front, side, back and the game camera. For the coat, play idle, run and the real dodge. Check shoulder, thigh and knee clearance, especially near 37.5% of the dodge. |
| Rigid equipment | Source or model parts separately. Fit attachment points to the character. Evaluate the shape at game scale before adding surface detail. | Show front, side, back and game camera. Include a pose showing the attachment. Check silhouette, material and clipping. |
| Environment kit | Make one representative module, verify scale and snapping in the reference scene, and use the reviewed module to set the rules for variants. | Show compatible pieces joined in the reference scene. Check seam visibility, collision where relevant and camera readability. |

Each handoff lists editable source and preview export paths, the source or generator and applicable license, known flaws, and the result of every check with links to captures or logs. Report triangles, draw calls and texture sizes where applicable. Keep the exact input revision or checksum so another worker can reproduce the result. For comparison captures, use the same lighting, camera and animation phase across revisions. Technical validation and visual review both count. A clean export can still clip or look wrong.

Start with one reviewed example per asset family. The first wave exercises coat motion, satchel form and mask form independently. Final oilskin materials wait for motion approval. Expand a family after its representative example passes review at the game camera.
