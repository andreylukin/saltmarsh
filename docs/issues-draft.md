# Draft issues: M0 to M2

Not created on GitHub yet. Each becomes one issue, one branch and one PR once the owner approves. "Owns" lists the files the task may change, so parallel tasks don't collide. Every task finishes with `npm run smoke` and `npm run test:worker` passing, plus any test it adds.

## M0: Foundation

**M0-1. Make the coast the default mode.** Owns: `prototype/main.js`, `prototype/index.html`, `README.md`.
Opening the game starts the coastal flow without `?coast`. The old funfair/village flow is reachable behind a flag, not deleted. Tests that rely on the old default are updated or pointed at the flag. Done when smoke passes in both modes.

**M0-2. Spike: calling Claude from the browser with the player's own key.** Owns: `docs/byok.md`, a throwaway test page outside `dist`. (From draft PR #1.)
Find out, with a minimal page and a real key kept out of the repo, whether OpenRouter and Anthropic can be called straight from a browser: CORS, required headers, streaming and error shapes. Output: a written answer per provider with any failed attempt recorded, a recommendation, and what to tell the player about cost and key storage. The owner supplies a throwaway key as a local environment variable, never in chat. No key in the repo or the build.

**M0-3. CI.** Owns: `.github/workflows/*`.
On every PR: `npm ci`, build, smoke, `test:worker`, `test:sim`. Browser tests install Chromium, and dependencies and the browser are cached. First measure how long `test:production` takes and decide what runs per PR and what runs nightly. Done when a PR with a deliberately failing test is blocked.

**M0-4. Preview URLs.** Owns: `.github/workflows/*`, `wrangler.jsonc`. Depends on M0-3.
Each PR gets a preview deploy, behind the same Google sign-in. Needs the owner to approve the Cloudflare setup. No production deploy.

**M0-5. Asset storage.** Owns: `.gitattributes`, `.gitignore`, `docs/asset-production-workflow.md`.
Move `art/` (319 MB) out of normal git: Git LFS or an asset bucket. Write down how to fetch it. Never rewrite history without the owner's explicit yes.

**M0-6. Performance baseline.** Owns: `scripts/perf-baseline.mjs`, `docs/performance.md`.
Measure first load, bytes transferred, time to interactive, and frame time in the coast scene on a typical laptop profile. Report what the 45 MB `public/experimental` folder costs, and lazy-load the experimental assets so they don't load unless used. Propose budgets from the measurements only. Done when the numbers and method are in the doc.

**M0-7. Asset license audit.** Owns: `docs/asset-licenses.md`.
A table of every asset under `public/` and `art/`: file, source, license, whether redistribution in a web build is allowed, status (cleared, unclear, remove). Read the existing license files. Don't clear anything that can't be traced to a source. Generated assets (the deck texture, concepts) get rows too: tool, prompt, date and the tool's usage terms. Check those terms allow shipping. Add a script that fails the build when a shipped file has no row. The table records what the files say; it is not legal advice.

**M0-8. Save and storage audit.** Owns: `docs/saves.md`.
List every localStorage key, its version, its migration and its test. Flag gaps (the production queue already names malformed-but-valid saves and cross-tab changes). Docs only.

**M0-9. Audit of the retired old-design systems.** Owns: `docs/audit-old-systems.md`. Docs only. (From draft PR #1.)
For the Corn Exchange, Gazette, village square, real-time shop, private-buyer haggling, bag puzzle, character creator and Old Tom's choices: what the code does, what depends on it, and what the coast game would use. Recommend keep, shrink or cut for each. No code is removed. The owner decides each row afterward.

**M0-10. Hosting plan: private preview and public play.** A decision, not code. (From draft PR #1.)
saltmarsh.app sits behind Cloudflare Access. Decide how a private preview is separated from public play, and what the Worker still does once it holds no key. Output: a decision record in `docs/deploy.md`. Any Cloudflare change needs the owner's yes.

**M0-11. Client-side Claude.** Owns: `prototype/claude-shim.js`, `prototype/main.js`, `prototype/shop.js`, `worker/*`, `tests/worker.mjs`, `docs/deploy.md`, `CLAUDE.md`. Depends on M0-2. (From draft PR #1.)
A settings panel to enter, test and clear a key, stored in `localStorage` only. Every Claude feature keeps its written fallback. The Worker no longer needs the key to serve the game. Tests: no key shows the written line, a bad key shows the same line with a clear message, and the key never appears in a request to our own server, in logs or in the build.

## M1: Reference scene (needs the owner's art decisions first)

**M1-1. Camera and scale contract.** Owns: `docs/visual-contract.md`.
Write down the fixed camera angle, world units, character height, tile size and screen sizes, from what the coast scene does today. The owner approves it.

**M1-2. Character decision.** Owns: `docs/production/character-decision.md`.
Compare the current candidates (standard character, adult oilskin, experimental coat) against the visual contract: screenshots at the real camera, triangle and texture counts, license status. Recommend one 3D master to bake from. The owner decides. No new assets are made.

**M1-3. Gas, rendered.** Owns: `prototype/coast-visual.js`, new tests.
The iridescent blue-green gas as a visible, readable effect that is not fog, within the M0-6 budget, with a reduced-motion version. Done when the owner reviews it in the running game.

**M1-4. Coastal kit.** Owns: new files under `public/models/coast/`, `docs/asset-licenses.md`.
Cliff, rock, pier and shore pieces from the free shortlist in `docs/parallel-production-plan.md` (Poly Haven, Quaternius), each with recorded license and size, optimized with the existing glTF tooling. Build one reference scene from them.

**M1-5. Mask on, mask off.** (Baked into the sprite sets: re-bake each facing.) Owns: `prototype/player-animation.js`, `prototype/adult-player-animation.js`, tests.
The quick manual mask action while moving, with animation and a visible state. Done when it works in both walking and dodging.

**M1-6. Retire the character creator and the Old Tom choice.** Owns: `prototype/character.js`, `prototype/village.js`, `prototype/main.js`, the character and Tom tests, a save migration. Depends on the owner's protagonist decisions.
The game now has one fixed protagonist, so the creator, the backgrounds and the Old Tom choice (`tomFairTalk`) belong to the old design. Remove them behind the funfair flag first, not from the saves. Existing saves keep their data and still load, with a migration and a regression test (the production docs require both). Done when the coast flow never shows the creator and old saves still open.

**M1-7. Screen scale and HUD.** Owns: `prototype/index.html`, `prototype/dive-hud.js`, CSS, `tests/dive-hud.mjs`. Depends on M1-1.
Make the character read larger at 1280x720 and give the play area more of the screen. Replace the funfair-era HUD leftovers (the "LOW TIDE HOLDINGS" title, ticket-stub health) with coast-appropriate ones, keeping accessibility options. Done when the owner approves screenshots at 1280x720 and 1920x1080.

## M2: The loop on a fixed layout

Folded in from draft PR #1's first-expedition batch. Each is one branch and one PR unless marked **Owner**. Numbers like pocket size and gas rates are named constants with the reasons in comments, to be tuned in play.

**M2-1. Slice decisions.** **Owner.** Resolve the items in "Decisions still needed" in `docs/coastline-first-slice.md` and the open decisions in `docs/design.md`: the first job and who gives it, the first region's landmarks, the first fragment families, defeat and recovery numbers, gas arrival timing. I draft options with a recommendation for each; the owner picks. Blocks M2-3 to M2-9.

**M2-2. Full-loop test harness.** A scripted browser test that plays the slice from the first screen to the revisited route, plus a manual checklist `docs/playtest.md` and a note template. It fails when any step breaks. It passes or fails honestly, never mocked to pass.

**M2-3. Tide as a traversal rule.** Replace the dive countdown with a predictable tide cycle that opens and closes routes, and show where the tide is and where it is going. Simulation tests for tide state at any time. One route closed at high tide and open at low tide. No hard expedition timer.

**M2-4. Gas system.** Persistent gas areas and arriving gas, some with a warning and some without. Mask on and off by hand while moving. The filter drains slowly in clean air and faster in gas. Tests for the rates, warned and unwarned arrivals, and an accessible way to read the state.

**M2-5. Hand-drawn map and notes.** A map that records coastline and landmarks as the player passes them, with notes the player adds, saved with the game. Survives reload and a save migration, with a regression test. The look is a placeholder until the owner approves it.

**M2-6. Defeat and recovery.** A safe pocket whose contents survive defeat. Belongings outside it stay where the player fell, and another actor can reach them first. Tests for each rule and for a save made mid-recovery.

**M2-7. Home loop with real buyers.** Research, sell and build at the house, with at least two buyers who offer different prices and wants. Keep or sell a fragment. Deterministic tests. Authored text only, no model call.

**M2-8. The first person you meet.** One encounter with a person on the first expedition. Preparation and how you treat them change the first dangerous encounter. They can be put down and carried to clean air. Depends on M2-1 and M2-4. Tests for both treatments and for persistence.

**M2-9. First region, hand-authored.** Three or four large connected areas of cliffs and sea caves, with tide-gated routes and one place to revisit. Placeholder art, labelled as such. Depends on M2-1 and M2-3. A test checks that every area is reachable and has a safe way back.

**M2-10. Playtest.** **Owner.** The owner plays the first 10 minutes and the whole loop and fills in the note. The M2 exit test passes or it doesn't, and the notes decide what changes before M3.

## Order

- Parallel now (disjoint files): M0-1, M0-2, M0-3, M0-6, M0-7, M0-8, M0-9.
- Alone: M0-11 (after M0-2) and M1-6, because they touch `main.js`, the Worker and save code.
- Needs the owner first: M0-4, M0-5, M0-10, M2-1.
- M1 starts after M0. M1-2 comes before M1-3 to M1-5. M1-7 depends on M1-1.
- M2-3 and M2-4 can run together if they use separate files, after M2-1.
- M2-10 comes last.
