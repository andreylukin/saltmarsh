# C02: A word with Old Tom

Status: proposal, not implemented. This is a small, grounded first test of the
world remembering a player's character; it does not add reputation, rewards,
or supernatural abilities.

## Choice

During a daytime conversation with Old Tom, offer the player two explicit ways
to respond when he asks whether they will talk about the Fair afterwards:

- **“I'll talk to you about it.”** Tom: “All right. I'll be here when you're ready.”
- **“I'd rather keep that private.”** Tom: “Fair enough. Your business is your own.”

This is a choice about openness, not a promise to disclose a particular event.
Both options are available to all backgrounds. Existing local/newcomer lines
remain separate; neither background implies a family relationship or invents
prior events.

## State and timing

Record a single authoritative, save-backed value when the player selects an
option: `tomFairTalk = { choice: 'open' | 'private', day: <current day> }`.
Save it immediately, not only on closing the conversation. Show the options
only while no valid choice has been recorded; reopening the conversation on
the same day must neither repeat nor alter it. Missing or malformed state in an
older save means “not chosen”; do not infer a choice from a background or past
dialogue. Starting a new company resets it along with the rest of the save.

The payoff is available when the player talks to Tom on a later in-game day
(`current day > day`). It is not tied to surviving, winning, or finding
anything: advancing the day alone does not establish any of those facts. Show
the appropriate authored line once per conversation on that later day and on
subsequent visits. This makes the consequence observable and repeatable after
reload, without requiring a separate “seen” flag:

- **Open:** “You said you'd talk about the Fair. I'm listening, if you want to.”
- **Private:** “I remember. What happens at the Fair is your business.”

These lines acknowledge the earlier choice, not a conversation or event that
the player never completed. The player remains free to use the existing talk
controls either way. Do not gate progress or change prices, tips, loot, or
relationships on this choice.

## Voice and fallback

The choice and payoff lines above are fixed authored text and must work when
the language model is unavailable. The game, not generated text, determines
which branch and timing apply. When a model is available for other dialogue,
pass only the recorded, validated choice as a fact; it must not invent a report,
promise fulfilled, reward, or consequence. Do not use generated output to set
or change this state.

## Acceptance checks

1. On an existing save without this field, both options appear for Tom and no
   other progress changes merely by opening or closing the conversation.
2. Select each option in a separate run; its matching acknowledgement appears,
   the choice is saved immediately, and the other option cannot overwrite it
   on reopening or reload, including on the same day.
3. Neither later-day payoff appears on the choice day. After advancing a day,
   the matching payoff appears when Tom is visited; the other does not. Reload
   and revisit: the same payoff remains available and no state changes.
4. Both branches work with the model absent or failing; invoking the fixed
   choice and payoff must not call it. Background choice does not change the
   branch, and the existing background-specific Tom dialogue still works.
5. Missing, invalid, and malformed stored values do not crash or masquerade as
   a chosen branch. Existing company, inventory, funds, and day survive the
   change. A new company starts without the choice.

Implementation should add automated tests for these cases before calling this
slice complete, and playtest the conversation in context for tone and clarity.
