# C04: Old Tom choice and payoff contract

Scope: implement the two-branch choice in [choice-proposal.md](choice-proposal.md), not a general reputation or quest system. Existing background-specific lines remain available. This slice tests whether the world remembers a player decision; it does not add gameplay rewards or establish a Fair outcome.

## State and ownership

- Store one top-level save field, `tomFairTalk: { choice: "open" | "private", day: positive integer }`, in the existing v2 save. It is separate from `character` and `talk`; chat text is not authoritative state.
- A missing, null, malformed or invalid field is treated as not chosen, without rewriting a save merely because it was loaded or a conversation was opened. A valid recorded choice is immutable for that company. Starting a new company leaves it unchosen. Existing v1/v2 saves retain other progress and an unspecified background remains valid.
- Validate the choice against the two exact strings and the recorded day as an integer greater than zero before using it for rendering, prompting or recording. When recording, the day must be the current valid in-game day, not text supplied by dialogue. A later payoff requires `meta.day > tomFairTalk.day`.
- The player can continue to edit their character background. This does not create, delete or rewrite the recorded choice or its day; a later background edit may change the separate background chip but not this historical fact.

## Interaction and persistence

- While Tom has no valid recorded choice, offer both options from the proposal to every background. On selection, code records the choice and day and attempts a save immediately, before depending on conversation close. Hide/disable both options after a successful selection, including in the currently open conversation. Reopening on the same day cannot overwrite the choice.
- The selection and acknowledgement are authored fixed text. They never invoke the language model. On each conversation opened on a later day, show exactly one corresponding authored payoff, also without a model call. Do not show either payoff on the choice day. This payoff is a presentation of saved state, not a new event or a log entry that is duplicated on every visit.
- If storage is unavailable, do not present a choice as durably saved: report the failure and leave the player able to retry. Do not erase unrelated data. Generated dialogue never sets or changes the choice; if it receives the fact, send only a validated bounded choice and prohibit inventing a report, fulfilled promise or Fair outcome.
- Preserve the existing conversation input, fixed background chips and ordinary online/offline dialogue behavior. The choice does not change prices, tips, loot, relationships or progress.

## File boundaries

- Implementation worker owns `prototype/main.js` and `prototype/village.js`: `main.js` owns the save-backed mutation and explicit immediate-save callback; `village.js` owns presentation of the question, options and payoff, using the callback rather than changing the authoritative state through generated text. Both must validate before acting on stored data. Coordinate any required interface adjustment with the coordinator rather than editing unrelated files.
- Test worker owns a new `tests/tom-fair-talk.mjs`, with no edits to implementation files. Use the interaction contract above, not implementation-specific selectors where an accessible role or label will do. Coordinate fixture assumptions with the coordinator.
- Coordinator owns integration, any necessary test-script wiring in `package.json`, and queue status. Avoid parallel edits to the same files in the shared working tree.

## Completion gate

Automated tests must cover both choices with no model; immediate storage before closing; acknowledgement; no replacement on same-day reopen or reload; no same-day payoff; correct later-day payoff and repeated reopen/reload without mutation; no opposite payoff; both backgrounds and background edits; absent and malformed state; preservation of company, inventory, funds and day; and reset on a new company. Assert a fixed choice/payoff does not call a model, including when a failing model stub is present. Cover failed storage without claiming persistence. Exercise at least one complete path through normal player navigation and a day transition rather than relying solely on direct calls to `VILLAGE.talk`.

Coordinator runs the new test, `node tests/character.mjs`, `node tests/save-migration.mjs`, `npm run build`, and relevant integration/smoke checks. Record exact results and any unavailable checks. In the local game, manually create or resume a company, visit Tom, make a choice, advance to the next day, reload, and return to Tom. Check both branches, dialogue tone and clarity, and that the rest of the conversation remains usable. Do not mark the slice done if this in-game gate is unverified. No deployment is implied.
