# Low Tide Holdings: notes for agents

Read `docs/design.md` first, then `docs/ROADMAP.md`.

## Direction (draft, pending Andrey's approval)
The coast is the game: a persistent, per-player coastline, solo expeditions, gas and tides, and a small team at home. The funfair is one location inside it, not the opening. Desktop browser only. The older funfair-and-shop design is in `docs/archive/`. Work is tracked as issues; drafts are in `docs/issues/`.

## Rules
- The game decides every outcome: prices, damage, loot, loyalty, who lies. Claude only gives characters and the Gazette a voice, from facts the game hands it. Model output never changes game state directly, and it is always shown as plain text (`textContent`), never as markup.
- Never ship or hold an API key: none in the repo, the build or our server. The direction is bring-your-own-key, where the player's own key stays in their browser (issue M0-04). Until that lands, the Worker route still uses a server-side key. Every Claude feature needs a written fallback, and the whole game must be playable with no key.
- Original world only. *Roadside Picnic* inspired the idea and is under copyright: never use its title, names, characters, artifacts or text. Don't use the S.T.A.L.K.E.R. name.
- Keep in-game text short. The player dislikes walls of text.
- 1979 English seaside voice. Money in pounds.
- After any change, run `npm run smoke` and `npm run test:worker` and fix what they report.

## Layout
- `prototype/`: Vite serves the game. Classic scripts in `index.html` still depend on their order; the dive, shop, market and main modules import their rules. The `?3d` view is experimental.
- `worker/`: the Cloudflare Worker (Claude calls, Access token check); `prototype/claude-shim.js` points the game's Claude calls at it outside claude.ai. Deploy: `docs/deploy.md`.
- `docs/design.md`: the design.
- `tests/smoke.cjs`: headless play-through. Additional simulation, input, visual and asset checks are listed in `package.json`.

## Publishing as a claude.ai artifact
The original prototype's artifact publishing instructions predate the ES-module migration; artifact packaging has not yet been adapted or tested.
