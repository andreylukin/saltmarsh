# Roadmap

Draft for Andrey's review, 30 November 2026. The game is described in `docs/design.md`. Issues for the first milestones are drafted in `docs/issues/batch-1.md`.

## How the roadmap works
- Milestones are ordered by risk: prove the feel first, the hardest technology next, content last.
- Each milestone ends in a **playable build** and an **exit test**. A milestone is done when the exit test passes and Andrey has played it. Green automated tests are necessary, not sufficient.
- No dates and no time estimates yet. Sizes are S, M or L, and they are guesses to be corrected after the first milestone.
- Scope for the first release is one deep region, about 6 to 10 hours of play. That is a target to test against, not a promise.

## Milestones

### M0: Foundation (size M)
Make the repo match the new direction, so every later task starts from one plan.
- The coast is the default game, not behind `?coast`. The funfair dive moves behind `?fair`.
- Claude calls move to bring-your-own-key, after a spike confirms what browsers can call directly.
- A load-size budget, an asset license ledger, and CI.
- A keep, shrink or cut decision for each retired old-design system.
- **Exit test:** a fresh clone builds and passes CI. Opening the site starts the coast game. No key is needed for any feature. Every shipped asset has a recorded source and license.

### M1: First Expedition (size L)
One hand-authored region, played end to end. This is the feel test.
- The first job, the first expedition, a first encounter with a person, gas and the mask, tide-gated routes, defeat and recovery, a hand-drawn map, and the home loop of research, sell and build.
- **Exit test:** a new player, with no help, completes prepare, explore, recover, return, research or sell, build, and revisit a route the build opened. Andrey plays the first 10 minutes and says it is fun. If he does not, M2 waits.

### M2: The coast persists (size L)
The hardest technical risk: a coast unique to each player.
- Seeded generation assembled from hand-authored pieces. Reproducible from a seed, always navigable, always has a safe way back.
- Persisted layout and discoveries. A generator-update strategy so old saves survive.
- **Exit test:** many seeds pass automated checks for reachability and safe return, and Andrey plays two different coasts that feel distinct.

### M3: Danger (size L)
- A creature roster where each one has a learnable habit or weakness.
- Combat feel and dodge tuning. Gas arrival signals. Lasting exposure changes.
- **Exit test:** a playtest where every death is one the player can explain afterward.

### M4: People and home (size L)
- The team at home with roles and tensions. Competing buyers. Rival crews. Exposed people, rescue, and the community's reaction.
- **Exit test:** a player can name a team member and say what they wanted. Harming an exposed person has a consequence the player notices.

### M5: Devices and the Fair (size L)
- Fragment families, combinations, the catalog, and devices for traversal, protection and nonlethal use.
- The Fair as a hand-authored location, built on the existing funfair rooms.
- **Exit test:** a player reaches the Fair by a route they unlocked with a device they built from their own combinations.

### M6: Mystery and voice (size M)
- Fragments of the visitors' story, found by choice. Neither question is fully answered.
- The optional bring-your-own-key Claude layer, on facts the game provides.
- **Exit test:** the whole game plays complete with no key. With a key, nothing changes except the voice.

### M7: Alpha to release (size L)
- Onboarding, audio, accessibility, performance on the agreed browsers, graceful handling of failed loads and storage, public hosting, save migration across versions.
- **Exit test:** play the full first-release scope start to finish on a clean browser profile, on a new save and a migrated one, then get explicit approval to publish.

## Working agreements
- **One issue, one branch, one PR.** I run Codex per issue in its own worktree. It runs the tests, commits and opens the PR. I never merge or deploy without Andrey's yes.
- **Parallel work** only when the files do not overlap. Otherwise the tasks run in sequence.
- **Gates for every PR:** `npm run smoke` and `npm run test:worker`, plus the focused tests for the area. Before a milestone closes, the full `npm run test:production`.
- **Saves:** any save change needs a migration or default and a regression test.
- **Art and feel are human gates.** Agents propose; Andrey approves. Nothing is marked approved from a screenshot alone.
- **A short playtest note** after each milestone: what was fun, what was confusing, what to cut.
- **Deploys** need Andrey's yes each time. Public hosting is a separate decision (M0-03).

## Document map
- `docs/design.md`: the game bible.
- `docs/world-lore.md`: setting decisions from the interview.
- `docs/coastline-first-slice.md`: the M1 slice scope and its open decisions.
- `docs/production/`: the older character-pipeline records, kept as history.
- `docs/deploy.md`: deployment.
- `docs/archive/`: the funfair-era design and 3D plan. Some of it is worth mining later: the enemy-habit ideas, the combat feel notes and the juice spec.
