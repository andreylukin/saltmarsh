# Strandline (repo: saltmarsh): notes for agents

Read `docs/design.md` first, then `docs/world-lore.md`. The game is a coastal expedition game; the funfair design is archived (`docs/archive/`). Milestones: `docs/ROADMAP.md`.

## Rules
- The game decides every outcome: prices, damage, loot, loyalty, who lies. Claude, if used at all, only gives characters a voice, from facts the game hands it. Model output never changes game state directly, and it is always shown as plain text (`textContent`), never as markup.
- Never ship or commit an API key. Players bring their own key (BYOK): it stays in their browser and goes only to the model provider. The game must be fully playable with no key, so every Claude feature needs a written fallback for when it is missing, wrong or refused. (BYOK is being built: `docs/issues-draft.md` M0-2 and M0-11. Until then the Worker route in `worker/` still holds the key.)
- Original world only. *Roadside Picnic* inspired the idea and is under copyright: never use its title, names, characters, artifacts or text. Don't use the S.T.A.L.K.E.R. name.
- Keep in-game text short. The player dislikes walls of text.
- 1979 voice, grounded and restrained. Currency is an open decision (`docs/design.md`).
- After any change, run `npm run smoke` and `npm run test:worker` and fix what they report.

## Layout
- `prototype/`: Vite serves the game. Classic scripts in `index.html` still depend on their order; the dive, shop, market and main modules import their rules. The `?3d` view is experimental.
- `worker/`: the Cloudflare Worker (Claude calls, Access token check); `prototype/claude-shim.js` points the game's Claude calls at it outside claude.ai. Deploy: `docs/deploy.md`.
- `docs/design.md`: the design. `docs/ROADMAP.md`: milestones. `docs/world-lore.md`: the world.
- `tests/smoke.cjs`: headless play-through. Additional simulation, input, visual and asset checks are listed in `package.json`.

## Publishing as a claude.ai artifact
The original prototype's artifact publishing instructions predate the ES-module migration; artifact packaging has not yet been adapted or tested.
