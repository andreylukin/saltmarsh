# Saltmarsh: game bible

Version 0.2, 30 November 2026. A living document. Draft for Andrey's review: nothing here is approved until he says so.

This replaces version 0.1 (the funfair-and-shop design), kept at `docs/archive/design-v0.1-funfair.md`. The setting decisions come from the visual interview recorded in `docs/world-lore.md`, which stays the source for lore. The first playable slice is scoped in `docs/coastline-first-slice.md`. Milestones are in `docs/ROADMAP.md`.

Working title: not decided. The repo is `saltmarsh`; the prototype calls itself *Low Tide Holdings*.

## Pitch
1979. For five years, strange visitor fragments have been washing up on coastlines around the world, and a blue-green gas has come with them. Nobody saw the visitors arrive. The fragments can power technology, so buyers pay well and governments have not caught up.

You are a local coastal repairer who scavenges the fragments. Your coast is unique to you and it persists. You go out alone with a worn mask and basic tools, then come home to a small team who identify what you found, test it and build from it. Out there it is lonely and dangerous. At home it is a relief.

## Pillars
1. **A place you learn.** One persistent coast, a hand-drawn map you fill in, tide-gated routes, and new access that makes you go back.
2. **Out and back.** Going out is risk; coming home is relief and preparation. What you carry back is the tension.
3. **Danger you can read.** Gas, creatures with habits, people you cannot always tell apart from the gas-maddened. Deaths are fair and recoverable.
4. **Strange things drive progress.** Find a fragment, test it, combine it, build a device, reach somewhere new.
5. **The game owns the truth.** Code decides outcomes, prices and who knows what. Written or generated text only gives voice to facts the game provides.

## Platform and shape
- Desktop browser only. No phone, tablet or app store. Keyboard and mouse first.
- Fixed, turned, elevated camera with world-relative movement. Real-time action with dodging.
- No WebAssembly planned unless profiling shows a need.
- Early expeditions run about 10 to 20 minutes and grow longer later. The tide and gas create pressure without a strict timer.
- First-release scope is one deep region of a few large connected areas, cliffs and sea caves. More regions are a later possibility, not a promise.

## Core loop
Take a job or choose a goal at home, prepare, go out, explore and recover something, come back, research it, sell it or keep it, build, and use what you built to reach a route that was closed before.

## Systems
Status is taken from the docs and the code as read on 30 November 2026. It was not re-verified by playing.

| System | Target | Status |
| --- | --- | --- |
| Coast and map | A generated coast per player that persists, assembled from hand-authored pieces. A hand-drawn map with player notes. | Fixed-layout slice only (`?coast`). No generation, no map. |
| Tide | Predictable cycle that opens and closes routes. The main traversal challenge. | Old 4-minute dive countdown exists. To be redesigned. |
| Gas and mask | Persistent and arriving gas, some with warning. A full-face mask put on by hand; a canister drains slowly in clean air and faster in gas. Long exposure can leave lasting changes. | Mask and filter percentage exist in the slice. No arrival warnings, no lasting changes. |
| Combat | Fast action with dodge. Some fights cannot be avoided. Artifact devices matter over time. | Attack, heavy attack and dodge exist from the funfair prototype. |
| Creatures | Each has a learnable habit or weakness. | A few funfair enemies exist. Coast creatures not started. |
| Defeat and recovery | A safe pocket protects its contents. Other belongings stay where you fell and others can take them first. | Not built. Numbers undecided. |
| Fragments and devices | Handcrafted fragment families with per-player combinations. A catalog. Devices give traversal, protection, weapons and nonlethal tools. Some fragments are dangerous to carry. | One fragment and one device (the signal key) in the slice. |
| Home base | A research table, a team of two or three, a dockside market with competing buyers. | Menus only: research, sell, build. No named people. |
| People | Rival crews, locals, strangers. Exposed people can be put down and carried to clean air. The community learns when you harm them. | Not started. |
| Saves | Versioned, migrated, never silently lost. | Done for the old game, with migration and failure tests. |
| Claude voice | Optional, bring your own key. See below. | Funfair-era calls exist through a Worker. Not on the new model. |

## Places
- **Home:** the team house. Research, building, rest.
- **Dockside market:** where buyers compete for finds.
- **The coast:** the player's persistent region.
- **The Fair:** Neptune's Wonderland, the old funfair, as one location deep in the coast, not the opening. See open questions for its timeline.

## People
Two or three close collaborators work from the home base. Their personal tensions are affected by what you do and bring home. Expeditions are solo. Buyers, rival crews, locals and strangers appear in the field and at the market. Nobody is defined yet. Names from the old prototype (Tom Pike, Marge Doyle, Dr. Okafor, Vera Cormorant) can be reused if they fit, but nothing is committed.

## Retired from the core loop
These belong to the old design. The code stays in the tree until the audit in issue M0-08 decides, one system at a time, whether to keep, shrink or cut: the Corn Exchange price simulation, the Gazette, the walkable village square, the real-time shop with customers, private-buyer haggling, and the bag puzzle. The funfair dive rooms are not retired; they become the basis for the Fair location.

## Claude and bring-your-own-key
- The whole game must be playable and complete with no key and no network. Authored text is the real game.
- A player may paste their own key. It stays in their browser. We never ship or hold a key, and no key goes in the repo or the build.
- Claude only gives voice to facts the game hands it. It never changes game state, never invents prices, events or outcomes, and its output is shown as plain text.
- Every Claude feature has an authored fallback for when the key is missing, wrong, rate-limited or refused.
- First candidates: buyers' lines, team chatter, field notes. Chosen later in the roadmap, after the core loop works.

## Rights
- Original world only. *Roadside Picnic* inspired the idea and is under copyright: use none of its title, names, characters, artifacts or text. Do not use the S.T.A.L.K.E.R. name.
- Take structural ideas from exploration games, such as backtracking and gated routes, without copying anyone's characters, settings, art or level designs.
- Art is provisional until its source, license, technical checks and in-game review are recorded. The adult explorer model is not approved.

## Open questions
Each needs a decision from Andrey before the work that depends on it.
1. Title.
2. The first job, who gives it, and the player character's identity.
3. The team: names, roles, relationships.
4. The first region: size, landmarks, and how the next area opens.
5. The first fragment families, hazards and combinations. Buyer personalities and prices.
6. Defeat and recovery: safe-pocket size, what others can take, how long things stay.
7. Gas: how arrivals are signalled and timed.
8. How news of harming an exposed person travels, and what follows.
9. **The Fair's timeline.** The old design says the funfair went wrong "twelve summers ago" (1967). The new lore says the visitors and gas began about 1974. Proposal: the Fair is a closed seaside pier fairground that visitor activity reached after 1974. This needs your sign-off before any Fair writing.
10. Gamepad support: wanted, or later?
