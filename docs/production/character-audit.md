# C01: Character and dialogue audit

Scope: current local source, read-only investigation; no claim about the deployed site. The coordinator should verify findings during integration.

## Current behavior

- `prototype/character.js` defines a normalized profile: a trimmed name of up to 28 characters, `hooded` or `bareheaded` appearance, and `local`, `newcomer` or `unspecified` background. Invalid or absent values fall back to an empty name, hooded and unspecified. Its model mapping uses `Rogue_Hooded.glb` and `Rogue.glb`.
- `prototype/main.js` offers an optional creator on the title screen, both before registration and for an existing company. Save writes the normalized profile; cancel discards form changes. The preview in `prototype/character-preview.js` loads the selected model, and failure leaves the choice saveable. The name is shown on the returning title screen; the profile is passed into the night dive.
- `prototype/dive.js` attaches the profile to the simulation state. `prototype/dive3d.js` reads its appearance, loads the corresponding model and shared animation clips, and retains a placeholder if loading fails. The village starts without the character profile (`main.js`, `village()`), so there is currently no appearance selection in its 2D avatar.
- Save key `lowtide-holdings-2` contains `character` alongside company progress. `main.js` overlays loaded data on fresh defaults; if v2 is absent it copies the older `lowtide-holdings-1` save into v2 while retaining the original key. A pre-profile v2 save receives a default profile in memory, but is not changed merely by opening and cancelling the creator. Storage errors are caught; the UI does not report failed writes.
- In `prototype/village.js`, background is mapped to a bounded fact in the prompt for villagers. Old Tom gets a different authored conversation chip for local and newcomer backgrounds. These chips bypass the model and return fixed dialogue. Chat turns are kept in `meta.talk`, capped at 20 entries per person, and saved on leaving the conversation via `main.js`. Other non-fixed replies use the model when available and written fallbacks otherwise.

## Gaps relevant to the first deep slice

1. **No persistent consequence:** the background-specific Tom choices change spoken lines only. The conversation log may retain the exchange, but no explicit event or durable relationship/quest state is set, and there is no later payoff. The capped log should not be treated as authoritative game state.
2. **No earned or gameplay identity yet:** name and appearance are presentation choices; background gates a line. There are no character skills, values, relationships, ambitions or mechanics tied to the profile. The creator is optional, and a player can edit background after play has begun, so a future consequence needs an explicit policy for edits and historical facts.
3. **Coverage is partly synthetic:** `tests/character.mjs` tests both background replies by directly calling `window.VILLAGE.talk`; it checks the 3D model's appearance data attribute but not visual quality, the normal route to Tom, a later consequence, or dialogue history after a reload. `tests/save-migration.mjs` tests v1-to-v2 precedence and retained progress, not a future consequence migration. Add end-to-end coverage for the selected slice and actual reload/persistence, including a no-model fallback.
4. **Test discovery:** The coordinator added `npm run test:character` and included it in `npm run test:production` after this audit began.
5. **Art scope:** both current appearances are provisional model variants, not a full character customization system. Visual and licensing assessment belongs to C03; model load success does not establish art quality.

## Reproduction and checks

Run from the repository root:

```sh
node tests/character.mjs
node tests/save-migration.mjs
```

Both passed in this audit. These are worker-reported results; the coordinator should rerun the relevant checks after integration. For manual inspection, start `npm run dev`, open the local preview, choose **Customize character**, select a background, register or resume, then visit Old Tom. Compare the background-specific chip. The current implementation has no later stateful payoff to observe.

## Contract questions for C04

- Which player action records the new state, when is it saved, and where is the later payoff shown?
- How do older saves and an `unspecified` background behave? Is changing background after the event allowed, and does it alter the historical state?
- Which code owns the state transition and how is deterministic fallback dialogue kept consistent with it? What is the regression test for reload and old-save migration?
