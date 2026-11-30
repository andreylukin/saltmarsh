# Roadmap

Drafted 30 November 2026 for the owner's review. Milestones are proposals until approved. Design decisions live in `docs/design.md`.

No dates. Each milestone ends in something the owner can play, and the **exit test** is the owner's call, not a green test run. Automated gates (`npm run test:production`) are necessary, never sufficient.

## How work is organized

- **One issue per task**, with acceptance criteria and the files it owns. Issues are listed in `docs/issues-draft.md` until the owner approves creating them.
- **One branch and PR per issue**, built by a coding agent in its own worktree. The agent runs the tests, and the PR says what was and was not verified.
- **Parallel only when files don't overlap.** Shared files (`prototype/main.js`, `package.json`, save code) are serialized.
- **The owner merges.** Agents never merge or deploy.
- **Art is a gate, not a task.** Every asset records source and license, passes technical checks, and is reviewed in the running game at the real camera. Unreviewed art stays "provisional". AI-generated art is allowed, with its tool, prompt, date and usage terms recorded like any other source.
- **Saves never break.** Any change to saved data ships with a migration and a regression test.
- **Gates for every PR:** `npm run smoke` and `npm run test:worker`, plus the focused tests for the area. The full `npm run test:production` before a milestone closes. Deploys need the owner's yes each time.
- **Playtest cadence:** the owner plays each milestone's preview build and writes down what felt bad. That list becomes the next batch of issues.

## M0: Foundation

Make the repo a safe place to build a game.

- Docs reconciled: one design, one roadmap, old plans archived (this branch).
- Coast becomes the default mode instead of a `?coast` flag.
- BYOK: remove the Worker's key requirement, add a settings field for the player's key, keep a written fallback for every Claude feature, update `CLAUDE.md`.
- CI on every PR: build, smoke, worker and sim tests, plus a preview URL.
- Binary art out of git history's way: Git LFS or an asset bucket for `art/`, so clones stay small.
- Load and frame-time baseline on a typical laptop. The 45 MB experimental adult character is the first suspect. Set budgets from the measurements.
- Asset license audit: a table of every asset in `public/` with its source and license, and a list of anything unclear.
- Public hosting plan: saltmarsh.app is behind Google sign-in. Decide when it opens up (probably at a later milestone) and keep the lock until then.

**Exit test:** a fresh clone builds and passes CI, the coast is what you see when you open the game, and the asset and budget tables exist.

## M1: Reference scene

One coastal scene that looks like the game, before any content is scaled up.

- The approved adult character, as a 3D master baked into directional sprites at the real camera: idle, run, attack, dodge, mask on and off. Or an explicit decision to change direction.
- Character scale and HUD size reviewed: the figure is about 30 px tall at 1280x720 and the HUD takes the top 190 px.
- Cliff-and-shore kit, restrained lighting and the blue-green gas, within the M0 budgets.
- Readable at the game camera, and at the supported window sizes.

**Exit test:** the owner looks at it and says it is the game. If not, this milestone repeats. Nothing in M2 onward depends on throwaway art.

## M2: The loop, on a fixed layout

Prove the game is fun before building generation.

- Prepare, explore, recover an artifact, return, research or sell, build, revisit a route the build opens.
- Gas and filter canisters as a real system. Tide that opens and closes routes.
- Defeat and recovery, with the safe pocket.
- The hand-drawn map with the player's notes.
- Save, reload and migrate.
- A first combat roster where each creature has a learnable habit.

**Exit test:** a new player completes the loop with no help from you, and you want to do a second expedition. The issues for this milestone are M2-1 to M2-10 in `docs/issues-draft.md`. A short playtest note (what was fun, what was confusing, what to cut) is written after it.

## M3: Unique coasts

- A versioned generation and save contract: what is generated, what is hand-authored, and how a generator update treats existing saves.
- Seeded generation assembled from authored landmark and cave kits. Prove one region before adding more.
- An automated seed sweep: reproducible, every objective reachable, a safe route home, and enough variety to tell coasts apart.

**Exit test:** many seeds pass the sweep, and two seeds you play feel like different places.

## M4: People

- The team (two or three people), with roles, tensions and personal stories.
- Buyers with individual interests, offers to compare, and negotiation.
- Rival crews and independent scavengers, and how those relationships develop.
- Exposed people: incapacitate, carry to clean air, and be remembered. Harming one has consequences the world carries.
- Optional BYOK voice layer, only if the owner decides where Claude belongs.

**Exit test:** you can tell a story about what a character did because of what you did.

## M5: Content

- More artifact families, combinations and equipment.
- More areas of the first region, with tide and gas variety.
- The mystery fragments.
- The funfair as a location, if the owner keeps it.
- Audio, music and the full interface pass.

**Exit test:** a complete first-region playthrough from first job to the end of the mystery's first arc.

## M6: Alpha to release

- Onboarding and accessibility (remapping, reduced motion and other options already exist and need a full pass).
- Browser matrix, load time and performance on the agreed devices.
- Save recovery and migrations across versions.
- Rights review of every asset, text and name.
- Public hosting.

**Exit test:** someone who has never seen the game can open a link and play it to the end.

## Risks

- **Art quality** is the biggest one. Agents can produce geometry quickly, but whether a character looks right needs a human. M1 exists to deal with this early.
- **Procedural coasts** are the biggest technical risk. M3 comes after M2 on purpose, so the fun is proven first. If generation proves too hard, the fallback is a larger, carefully hand-authored coast with per-player variation in finds and gas.
- **Scope.** The first release is one region. More regions come after release.
- **Asset licensing.** Treated as unapproved until the M0 audit says otherwise.
- **Browser limits.** Memory and load time cap how much the game can hold at once. Budgets in M0 make that a number.
