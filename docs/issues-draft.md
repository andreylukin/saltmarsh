# Draft issues: M0 and M1

Not created on GitHub yet. Each becomes one issue, one branch and one PR once the owner approves. "Owns" lists the files the task may change, so parallel tasks don't collide. Every task finishes with `npm run smoke` and `npm run test:worker` passing, plus any test it adds.

## M0: Foundation

**M0-1. Make the coast the default mode.** Owns: `prototype/main.js`, `prototype/index.html`, `README.md`.
Opening the game starts the coastal flow without `?coast`. The old funfair/village flow is reachable behind a flag, not deleted. Tests that rely on the old default are updated or pointed at the flag. Done when smoke passes in both modes.

**M0-2. BYOK for Claude.** Owns: `prototype/claude-shim.js`, `worker/*`, `tests/worker.mjs`, `docs/deploy.md`, `CLAUDE.md`.
Settings gets a field for the player's own key, kept in `localStorage` only, never logged and never sent anywhere but the model provider. The shim calls the provider from the browser. First check, and write down, what OpenRouter and Anthropic require for browser calls (CORS, headers). The Worker no longer needs `OPENROUTER_API_KEY`, `TEAM_DOMAIN` or `POLICY_AUD` to serve the game. Every Claude feature keeps its written fallback. A test proves the game plays with no key and with a bad key.

**M0-3. CI.** Owns: `.github/workflows/*`.
On every PR: `npm ci`, build, smoke, `test:worker`, `test:sim`. Browser tests install Chromium. Done when a PR shows green or red checks.

**M0-4. Preview URLs.** Owns: `.github/workflows/*`, `wrangler.jsonc`. Depends on M0-3.
Each PR gets a preview deploy, behind the same Google sign-in. Needs the owner to approve the Cloudflare setup. No production deploy.

**M0-5. Asset storage.** Owns: `.gitattributes`, `.gitignore`, `docs/asset-production-workflow.md`.
Move `art/` (319 MB) out of normal git: Git LFS or an asset bucket. Write down how to fetch it. Never rewrite history without the owner's explicit yes.

**M0-6. Performance baseline.** Owns: `scripts/perf-baseline.mjs`, `docs/performance.md`.
Measure first load, bytes transferred, time to interactive, and frame time in the coast scene on a typical laptop profile. Report what the 45 MB `public/experimental` folder costs. Propose budgets. Done when the numbers and method are in the doc.

**M0-7. Asset license audit.** Owns: `docs/asset-licenses.md`.
A table of every asset under `public/` and `art/`: file, source, license, whether redistribution in a web build is allowed, status (cleared, unclear, remove). Read the existing license files. Don't clear anything that can't be traced to a source. Generated assets (the deck texture, concepts) get rows too: tool, prompt, date and the tool's usage terms. Check those terms allow shipping.

**M0-8. Save and storage audit.** Owns: `docs/saves.md`.
List every localStorage key, its version, its migration and its test. Flag gaps (the production queue already names malformed-but-valid saves and cross-tab changes). Docs only.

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

## Order

M0-1 to M0-3 and M0-6 to M0-8 can run in parallel (no shared files). M0-2 touches `CLAUDE.md` and the Worker, so run it alone. M0-4 and M0-5 need the owner's decisions. M1 starts after M0, and M1-2 comes before M1-3 to M1-5. M1-6 touches `main.js` and save code, so run it alone.
