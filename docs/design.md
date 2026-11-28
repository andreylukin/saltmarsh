# Low Tide Holdings: design

Version 0.1, 27 November 2026. A living document.

## Pitch
Saltmarsh Bay, an English seaside town, 1979. Twelve summers ago something stopped on the seafront for one night and left. Nobody saw it. The old funfair, Neptune's Wonderland, has been wrong ever since: rides turn by themselves, the air bites, and the place is full of *trippings*, strange objects worth real money.

You run a small excavation company. By night you go into the Fair yourself. By day you run the business: the village, the market, your crew and your rival.

## Pillars
1. **Two lives.** Night is real-time action in the Fair; day is a company to run in a village you walk around.
2. **A world that remembers.** Villagers and crew remember what you did. The morning paper reports what actually happened.
3. **The game owns the truth; Claude gives it a voice.** Code decides prices, damage, loot, loyalty and who is lying. Claude writes and speaks for people and the paper, from facts the game hands it.
4. **Greed against safety, everywhere.** The tide, your bag, when to sell, how far to trust your crew.
5. **A fixed world.** One town, one cast, one map, one calendar, one set of rules, so you can come back and know the place.

## Exploration direction
Prioritize a connected place the player learns over repeated shop-and-loot runs: blocked routes, discoveries, returning with new access, and meaningful shortcuts. Keep the town and its economy as supporting systems, not the primary measure of progress. Take inspiration from the exploration and backtracking structure of *Metroid*, without copying its characters, settings, art, or level designs. The current slice retains the existing overhead camera; a side-scrolling conversion is not implied.

The first prototype has a stable Fair layout with a maintenance gate on the boss route and a pass on a separate branch. The player must carry the pass out safely to keep it for later dives; a previously secured pass is retained after defeat. Normal encounters can be bypassed, while boss encounters lock the room. This is a first key-and-route experiment, not yet a full ability-driven exploration campaign.

## World
- **The Visit:** whatever stopped on the seafront for one night. The town calls the visitors **the Daytrippers**.
- **The Fair:** Neptune's Wonderland, the old funfair and pier. Only safe to enter at low tide.
- **Trippings:** what the Daytrippers left behind. Everyone calls finds this.
- **Gleaners:** people who go into the Fair.
- **Spring tide:** the twice-monthly surge that reshuffles the Fair.
- **Places:** the Corn Exchange (old grain hall, now the market), the Saltmarsh Gazette, the Drowned Gull (pub), the Institute (buys trippings for study), Cormorant Salvage Ltd. (the rival), your office.
- **People so far:** Old Tom Pike (retired gleaner, usually right), Marge Doyle (Exchange floor, knows prices), Dr. Okafor (Institute), Vera Cormorant (rival owner, lies).

## Core loop
Morning: the Gazette moves prices. Day: walk the village, trade, talk, sell to private buyers, upgrade. Night: one dive into the Fair; what you bring back goes to the warehouse. Sleep, and the next paper reports how you did.

## Systems in the prototype
- **Dive:** connected rooms with optional ordinary fights, a locked boss encounter, chests, a 4-minute tide, a lifeboat (£15) or a walk out through the gate. Die and you keep only the top row of your bag.
- **Bag puzzle:** a Rusty Key ruins the item to its right when you get home; a Backwards Shell "salts" its neighbours (+25% value).
- **Corn Exchange:** each kind of tripping has a price that drifts toward a fair value that news changes, with daily noise, rival dumping and your own trades (selling pushes down, buying pushes up, with a buy/sell gap so flipping loses money).
- **Gazette:** each day's event (from a fixed list) plus yesterday's movers, written up by Claude from those facts only.
- **Tips:** each villager knows something about tomorrow's news, with a truth rate. Vera lies on purpose.
- **Private buyers:** haggling. Their faces show whether your price is a steal or too high; you can talk an item up in plain words, and the game decides whether it worked.

## Next
1. **Your explorer crew.** Hire at the Drowned Gull. Each has a history, a skill and a want. They level up, lead their own digs or come into the Fair with you. Loyalty moves with pay against the rival's offers, credit in the paper, danger, and kept or broken promises. There are warning signs before anyone turns. When someone flips, they skim, sell your maps, poach crew, front-run your sales, or leave to found a rival company that remembers everything.
2. **More intense, more unique, more real.** Ground it in 1979 Britain: power cuts, strikes, the Winter of Discontent, seaside towns emptying as families fly to Spain on package holidays. Let real-world pressures hit the town and the market.
3. **Enemies with their own quirks.** Every creature should have a learnable habit or a weakness, not just more health.
4. **Sometimes it's people, and you don't know.** Some figures in the Fair are rival gleaners, lost locals, or something wearing a person. You can't always tell. Hurting a person has consequences: the police, the paper, your reputation, your crew.
5. **Later:** company shares on the Exchange, going public, buying out Cormorant.

## What Claude does
Plays villagers, crew and the rival; writes the Gazette and rumours; turns a player's sales pitch into a tactic the game can score. It never decides outcomes, never invents prices or events, and its text is always shown as plain text.

## Tech
The prototype is plain JavaScript and canvas with no build step. Inside claude.ai it calls Claude through the artifact runtime (`claude.use("sample")`) on the player's own account; anywhere else it falls back to written lines. A standalone release needs a small server that holds the Anthropic API key and calls the model for the page.

## Inspiration and rights
- *Roadside Picnic* (Strugatsky brothers, 1972) for the idea of a zone left behind by visitors and the people who scavenge it. The book is under copyright (to about 2082 in Europe, about 2067 in the US): use none of its title, names, characters, artifacts or text.
- *Moonlighter* and its sequel for the dungeon-by-night, shop-by-day loop.
- *S.T.A.L.K.E.R.* is a trademark; don't use the name.
