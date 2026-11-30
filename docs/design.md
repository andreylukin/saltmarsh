# Strandline: design

Version 0.2, 30 November 2026. Replaces the funfair design (now `docs/archive/design-funfair-v0.1.md`). A living document: if the game and this file disagree, fix one of them the same day.

**Title: Strandline** (chosen by the owner, 30 November 2026). A strandline is the row of debris the tide leaves on a beach, which is what the artifacts are. The repo and package are still named `saltmarsh` / `low-tide-holdings`; renaming them is a separate, approved step. A name search found no game with this title, but trademark and domain checks are not done (see `docs/title-check.md`).

## Source of truth

- This file: the pitch, pillars, what is decided, what is open.
- `docs/world-lore.md`: the world, in the owner's words from the visual interview. Where this file and lore disagree, lore wins until the owner says otherwise.
- `docs/ROADMAP.md`: milestones, exit tests and status.
- `docs/coastline-first-slice.md`: the scope and acceptance for the first playable slice.
- Production process and asset rules: `docs/parallel-production-plan.md`, `docs/asset-production-workflow.md`, `docs/production/`.

## Pitch

1979. For five years, strange visitor fragments have washed up on coastlines around the world, along with a blue-green gas that makes people and animals reckless. Nobody saw the visitors arrive. You are a local coastal repairer who scavenges the coast for the fragments. At the house, a small team identifies, tests and combines them into equipment that opens more of the coast. Buyers on the dockside market want the finds too, and you choose what to sell and what to keep for research.

Tone: grounded, dark, mysterious, lonely and contemplative between dangerous moments. Weathered oilskins, ordinary tools, restrained colour, limited warm light. Adult proportions. No toy-like or candy-coloured look, and no ordinary fog (the gas is the thing you can see).

## Pillars

1. **Your own coast.** Every player gets a unique, persistent fictional coastline. You learn it by exploring and record it on a hand-drawn map you add notes to.
2. **Equipment is progression.** Finds become tools: traversal, protection, weapons, non-lethal gear. Routes open because of what you built, and you go back for them.
3. **Tension you can recover from.** Gas, tides and filter canisters create pressure with no strict expedition timer. Defeat costs you, but you can always get back on your feet.
4. **People remember.** Rescue, harm, trade and secrets change how the team, buyers and rival crews treat you. The game decides what happened; nothing is left to a language model.
5. **A mystery you choose to chase.** Why the visitors came and why the artifacts keep returning are never fully answered. Fragments come from self-directed discovery.

## Decided

Sources: `world-lore.md`, `coastline-first-slice.md` and the owner's answers on 30 November 2026.

- **Platform:** desktop browser only. No phones or tablets, no native or console build. Direct web link.
- **Camera:** fixed, turned, elevated view with world-relative movement.
- **Spine:** the coastal expedition loop: prepare, explore, recover an artifact, return, research or sell, build, revisit.
- **Expeditions:** solo. Early ones are about 10 to 20 minutes and grow longer. The tide is predictable enough to plan around, and tide-exposed routes are the main traversal challenge.
- **First release scope:** one deep, mostly wild region of a few large connected areas, defined by rocky cliffs and sea caves.
- **The mask:** a full-face industrial mask, put on by hand, quickly, while moving. A worn mask uses its filter canister more slowly in clean air than in gas.
- **Combat:** a regular part of expeditions, faster and built around dodging. Artifact-powered devices matter more over time. After defeat, anything outside the safe pocket can be recovered from where you fell, but others can reach it first.
- **Artifacts:** unfamiliar device fragments in handcrafted families. Combinations and locations are generated per world. Dangerous ones must be tested or identified, not auto-revealed.
- **Setting:** a fictional stretch of British coast, region unnamed. Currency is pounds.
- **Player character:** one fixed, named protagonist, a local coastal repairer who started scavenging because the work pays better than boat engines. No character creator and no chosen backgrounds. Name, look and voice are still open (see below).
- **Team:** three close local collaborators at the house, with their own tensions. Each one pulls on the game's central choice, selling a find versus keeping it. Their relationship with you depends on what you do and bring home.
  - **The researcher** wants to know why the visitors came and wants to keep finds for study.
  - **The builder** turns finds into equipment and is cautious about gas and dangerous parts.
  - **The contact** works the dockside, hears the rumours and deals with buyers, and is tempted by the money.
  - Names, ages, histories and personalities are open. Any names used so far are placeholders.
- **Claude, bring your own key:**
  - The game must be fully playable with no key. Authored text is the real game.
  - The player may paste their own OpenRouter or Anthropic key in settings, kept in their browser. We never ship a key.
  - Claude only voices characters from facts the game hands it, and its text is shown as plain text and never changes game state.
  - Where Claude is used is open (see below).
- **Rights:** original world only. *Roadside Picnic* inspired the idea and is under copyright: never use its title, names, characters, artifacts or text, and never the S.T.A.L.K.E.R. name. Don't use Baldur's Gate names, assets or text.

## The funfair, as a location

Neptune's Wonderland, the old funfair and pier from the first prototype, is kept as a possible late location on the coast, not the spine. The existing dive engine already runs the coast prototype (`DIVE.start({ coast: true })`), so the combat and room code is shared. Which parts of the funfair content survive is open. The village, Corn Exchange, Gazette and Vera Cormorant belong to the old design and are not part of the game unless re-argued and re-added.

## Art direction

Decided (30 November 2026):
- **People are pre-rendered directional sprites.** Each character is built once as a 3D master, then baked into sprites for each facing and animation (idle, run, attack, dodge, mask on and off). The coast prototype already draws the player this way (`scripts/bake-coastal-sprites.mjs`). Camera and sprite scale are fixed by a visual contract (roadmap M1-1), so changing the camera later means re-baking.
- **The concept art is a reference, not a target.** `art/concepts/character-style-selected.png` gives the mood, palette and silhouette: a long weathered oilskin, a knit sweater, a round-lens mask with a side canister, a canvas satchel and rubber boots. At the game camera only the silhouette reads, so the silhouette is what gets reviewed.
- **Mood:** grounded adult proportions, restrained colour, weathered materials, limited warm light. The blue-green gas is the one saturated colour. No ordinary fog, toy-like proportions or candy colours.

- **Environment:** stylized and grounded rather than photoreal. Free CC0 kits (Poly Haven, Quaternius) graded to one palette, with simple shapes that read at the elevated camera.
- **On-screen scale:** a bigger character and a smaller HUD. Today the figure is about 30 px tall at 1280x720 and the HUD takes the top 190 px. This is roadmap issue M1-7.
- **AI-generated art is allowed** in the shipped game. Every generated asset still records its tool, prompt, date and the tool's usage terms in the asset manifest, and still passes the same review at the real camera as any other asset. A generated image is not automatically cleared for commercial use: check the tool's terms before shipping it.

## Where we are

A fixed-layout coastal expedition, reachable at `?coast&lookdev&adult`, with:
- an experimental adult oilskin character and directional sprites,
- a team house and dockside market that are menus,
- one pass-and-artifact loop.

Not built: per-player coast generation, the hand-drawn map, gas and filters as a real system, the tide, team characters, rival crews, the artifact catalog and combinations. The art is provisional and the character is not approved.

## Systems

Targets come from `world-lore.md` and `coastline-first-slice.md`. Status was read from the docs and code on 30 November 2026 and the coast slice was opened once to confirm it runs; it was not played through. Folded in from draft PR #1.

| System | Target | Status |
| --- | --- | --- |
| Coast and map | A generated coast per player that persists, assembled from hand-authored pieces. A hand-drawn map with the player's notes. | Fixed-layout slice only (`?coast`). No generation, no map. |
| Tide | A predictable cycle that opens and closes routes. The main traversal challenge. | The old 4-minute dive countdown exists. To be redesigned. |
| Gas and mask | Persistent and arriving gas, some with warning. A full-face mask put on by hand. A canister drains slowly in clean air and faster in gas. Long exposure can leave lasting changes. | Mask toggle and a filter percentage exist in the slice (seen in the HUD). Whether the filter drains was not checked. No arrival warnings and no lasting changes. |
| Combat | Fast action with dodge. Some fights cannot be avoided. Artifact devices matter over time. | Attack, heavy attack and dodge exist from the funfair prototype. |
| Creatures | Each has a learnable habit or weakness. | A few funfair enemies exist. Coast creatures not started. |
| Defeat and recovery | A safe pocket protects its contents. Other belongings stay where you fell and others can take them first. | Not built. Numbers undecided. |
| Fragments and devices | Handcrafted fragment families with per-player combinations. A catalog. Devices give traversal, protection, weapons and non-lethal tools. Some fragments are dangerous to carry. | One fragment and one device (the signal key) in the slice. |
| Home base | A research table, a team of three, a dockside market with competing buyers. | Menus only: research, sell, build. No named people. |
| People | Rival crews, locals, strangers. Exposed people can be put down and carried to clean air. The community learns when you harm them. | Not started. |
| Saves | Versioned, migrated, never silently lost. | Done for the old game, with migration and failure tests. |
| Claude voice | Optional, bring your own key. | Funfair-era calls through a Worker. Not on the new model. |

## Retired from the core loop

These belong to the old design. The code stays in the tree until the audit in issue M0-9 decides, one system at a time, whether to keep, shrink or cut it: the Corn Exchange price simulation, the Gazette, the walkable village square, the real-time shop with customers, private-buyer haggling, the bag puzzle, the character creator and Old Tom's choices. The funfair dive rooms are not retired. They are the basis for the funfair location.

## Open decisions

Each needs the owner. Do not build on a guess.

1. Defeat and recovery rules, and safe-pocket capacity.
2. Combat controls and the non-lethal equipment.
3. Gas arrival tells and timing.
4. Names, looks, voices and histories for the protagonist and the three team members, and who the rival crews and buyers are.
5. The first coast's size and landmarks, and how travel between areas unlocks.
6. The first artifact families, hazards and combinations.
7. Where Claude is used under BYOK, if at all, and the cost warning shown to the player.
8. Which funfair content survives, and its timeline. The old design says the funfair went wrong "twelve summers ago" (1967). The lore says the visitors and gas began about 1974. Proposal from draft PR #1: the Fair is a closed seaside pier fairground that visitor activity reached after 1974. Needs your sign-off before any funfair writing.
9. The first job, who gives it, and the first expedition's person you meet (the lore says a job to repair or retrieve equipment from someone the player knows).
10. How news travels when you harm an exposed person, and what follows.
11. Gamepad support: wanted, or later?
12. Browser and hardware targets. These are measured, not guessed (see M0).

## Tech

Plain JavaScript modules, Three.js, built with Vite and served by a Cloudflare Worker. Save data lives in the browser's localStorage, with migration tests. WebAssembly is not chosen. Add it only if profiling shows a need. The Worker's Claude route is a leftover of the old design: under BYOK it is not needed to hold a key. Public hosting and the Access lock are covered in `docs/deploy.md` and M0 of the roadmap.

## Decision log

- **30 Nov 2026:** the coast is the game; the funfair may return as a location. Browser only. BYOK for Claude. Title: Strandline.
- **30 Nov 2026:** a fictional British coast, pounds. A fixed protagonist, motivated by plain trade. Three team members: researcher, builder, contact.
- **30 Nov 2026:** people are pre-rendered directional sprites. Stylized grounded environment confirmed. Bigger character and smaller HUD. AI-generated art is allowed, with provenance recorded.
- Still to decide: the remaining open decisions above.
