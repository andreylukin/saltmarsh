# Low Tide Holdings in 3D: the plan

27 November 2026. Branch `3d`. This merges five plans written in parallel: combat and feel, the day side,
world and Claude, tech and art, and UX, audio and accessibility. The full plans follow as Parts 1–5.
Items are tagged P0/P1/P2 (priority) and S/M/L (size).

## The game in one paragraph
A low-poly 3D Moonlighter-style game set in Saltmarsh Bay, summer 1979. By night you dive Neptune's Wonderland,
a funfair the Daytrippers left wrong when they took the town's August Bank Holiday 1967 home as a souvenir. Combat
is tight and readable: every creature has one learnable habit. By day you run a real-time 3D shop, sell
in bulk at the Corn Exchange, hire a crew that can betray you, and pay off a £400 loan every Saturday. One season
ends on August Bank Holiday 1979, when the Daytrippers come back for their things. Claude voices the town and
writes the Gazette from what actually happened; the code owns every number.

## Decisions made while merging
- **Art:** CC0 only. KayKit Adventurers and Skeletons (one shared rig, about 70 clips), KayKit Dungeon, Halloween,
  Furniture and Restaurant bits, and the Kenney Graveyard kit, all already downloaded. The combat plan mentions
  Quaternius; read that as KayKit. Seaside pieces (pier deck, beach huts, bunting, water) are built in code.
- **Engine:** raw Three.js and Vite, no physics engine, and the game moves to Workers static assets (Part 4, items 1–4).
- **Bag during a dive:** opening the bag **pauses by default**. Slow-motion and "tide keeps flowing" are options.
  This follows the accessibility plan over the day-side plan's slow-mo.
- **Sim timing:** fixed 60 Hz with frame-counted moves (Part 1, item 1). The tech plan's 60 Hz step means the same thing.
- **Accessibility is a P0 foundation, not polish:** the input layer, remapping, the tide-speed presets,
  no-mash, auto-attack and aim assist, and reduced motion are built before the content that needs them.
- **Models per call:** quick (Haiku 5.5), voice (Sonnet 5.5), finale (Opus 5.5) via OpenRouter, with
  pre-generation during the night and authored fallbacks for every line (Part 3, items 19–22).

## Roadmap

**M0: Foundation (about 1 week).**
- Vite and Workers static assets.
- Split the sim from the DOM (`diveSim`, `marketSim`, `shopSim`, `bagRules`) with a seeded RNG.
- Deterministic vitest tests.
- The input/action layer with remapping.
- Asset pipeline v1, which extracts the shared clip library.

Parts: 4 (1–4, 6, 8, 18, 20), 5 (1–3).

**M1: One great night, the vertical slice.**
- One Midway zone: 5–7 rooms and a toon-lit night Fair with fog and bloom.
- The player has a three-hit chain, dodge roll with near-miss, and a charged heavy, with buffered input.
- Crab, Gull and Floss Ghost, plus Big Tilly.
- Visible tide stages and the full juice spec.
- The brass tide clock, ticket-stub health, and the cold open at the gate.
- Tide presets, auto-attack and reduced-motion sliders.
- The adaptive organ.

Parts: 1 (1–8, 13–15, 21, 24–25, 27–33), 4 (9, 11, 13–14), 5 (4–8, 15–18, 20–22, 32–34).

**Exit test:** a new player has fun in the first 5 minutes, using only a pad, only a mouse, or one hand on the keyboard.

**M2: One great day.**
- A real-time 3D shop: walking customers, mood bubbles, the till moment, and price-setting at the pedestal.
- The bag fix with an animated unpacking at the office.
- Wholesale against retail.
- The day clock and the loan.
- The Gazette dropping on the doormat.

Parts: 2 (1–5, 12), 5 (23, 29–30), 3 (14, 19–22).

**M3: People.**
- The cast and crew with wants and secrets.
- Loyalty and warning signs.
- Cormorant acting every day.
- "Is that a person?" figures with calling out.
- Claims fact-checking and interrogation.
- 1979 events with real mechanics.
- Commissions.

Parts: 2 (7–9), 3 (6–13), 1 (20).

**M4: The season.**
- Three zones: the Midway, the Rides and the Pier end.
- The Ringmaster's Organ.
- Four funfair weapons and the Catch parry.
- Memory fragments on the spring tides and the three endings.
- Provenance and crew memory.
- The 3D village square.

Parts: 1 (9–11, 16–19, 22), 3 (1–3, 15–16), 2 (11, 15).

**M5: Polish and reach.**
- Phone controls and a performance tier.
- Spatial audio and audio navigation cues.
- Meta-progression across seasons.
- Shoplifters.
- Screen-reader menus throughout.
- CI checks for screenshots and asset budgets.

## Definition of "fun" we test against
- A first night that takes under 5 minutes and ends with your name in the paper.
- Every death that the player can explain ("I knew the crab clicks twice").
- Every day forcing at least one real choice, for example sell at the Exchange or hold for the shop.
- Every Claude line that is about something you actually did.


---

# Part 1: Low Tide Holdings: plan for night-dive combat, feel and animation


Starting point: the prototype has a 0.16s swing on a 0.3s cooldown, a 0.16s dash, a flat 45ms hit-stop, a one-number screen shake, and four enemies (crab, gull, floss ghost, Big Tilly) that all wind up and lunge. Keep the wind-up idea. Rebuild everything else around readable tells and heavy contact.

## A. Engine foundations (do these first)

1. **P0 / M: Fixed 60Hz simulation, frame-counted timings.** Run logic in fixed steps and render with interpolation. Every timing below is in frames (f) at 60Hz, so it can be tuned and tested without a browser.
2. **P0 / M: Animation state machine on Three.js `AnimationMixer`.** Each move is defined by data: `{clip, startup, active, recovery, cancelFrom, cancelInto[], rootMotion}`. Blend 6f for locomotion, 2f into attacks (attacks must snap), 8f out of recovery. Use root motion for lunges, or fake it by driving position from a curve while the clip plays in place.
3. **P0 / S: Input buffer.** Keep presses for 8f. A buffered attack or dodge fires on the first frame the cancel window opens. This matters more for feel than anything else on the list.
4. **P0 / S: Hitboxes as capsules on bones,** live only during active frames, with a per-swing set of targets already hit. Hurtboxes stay simple capsules.
5. **P1 / S: Asset pipeline.** Use Quaternius Universal Animation Library or Ultimate Animated Character (CC0, humanoid rig) for the player, gleaners and anything that wears a person. Use Quaternius monster and animal packs for creatures. Use Kenney kits (graveyard, pirate, holiday or market style) for props. Retarget everything to one skeleton, and check each pack's exact licence file as it comes in.

## B. Player moveset

6. **P0 / M: Three-hit light chain.** Startup 5/6/8f, active 3/3/4f, recovery 10/12/18f. Each hit can be cancelled into the next from its 4th recovery frame. The finisher has 2x knockback and opens a juggle. Steering is free during startup and locked during active frames.
7. **P0 / M: Dodge roll.** Lasts 18f. Frames 2–12 are invulnerable. Dodge can cancel any attack's recovery, but never its startup, so committing to a swing still costs something. Dodging through an attack inside the last 4f before it lands (a "near miss") gives slow-mo, 15% of a heavy meter and a white rim-light on the player.
8. **P0 / M: Charged heavy attack.** Hold for 20f (tier 1) or 45f (tier 2). Each tier gets a flash and a sound. Releasing at a tier breaks guards and stuns.
9. **P1 / M: Parry ("the Catch").** Raise the hook. A 6f window, then 20f of punishable recovery. A successful parry costs nothing, triggers 120ms hit-stop, and leaves the enemy stunned for 90f. This is the skill ceiling that Moonlighter-style combat lacks.
10. **P1 / L: Four weapons, all from the funfair.** Each has its own light chain, heavy and special.
    - **Boat Hook** (spear): long reach. Its special pulls a small enemy toward you or pulls you to a large one.
    - **Strongman Mallet** (taken from the high-striker game): slow. Its heavy rings a bell meter, and filling it gives a ground slam.
    - **Darts** (from the dart stall): fast, two-handed, five-hit chain. The special pins an enemy to a wall.
    - **Cricket Bat** (balanced starter): its special deflects projectiles.
11. **P1 / S: Flare pistol.** One sidearm shot per room. It lights dark corners and staggers ghost-type enemies.
12. **P2 / M: Throwables.** Pick up a prop and throw it (barrels, deckchairs, the jar tripping). This ties into the loot greed: throwing a Floating Jar loses its value but kills things.

## C. Enemy roster: every creature has a habit

Each enemy gets one rule the player can learn, one tell (an animation plus a sound), and one weakness. Old Tom's tips and the Gazette can hint at these during the day.

13. **P0 / M: Crab.** Habit: it always sidesteps twice, then charges. It counts its steps out loud with clicks. Weakness: flip it with a heavy and the soft underside takes 3x damage.
14. **P0 / M: Gull.** Habit: it circles anticlockwise and dives from wherever your shadow points. Tell: a shriek and its shadow shrinking. Weakness: a parry knocks it to the ground, where it has to walk.
15. **P0 / M: Floss Ghost.** Habit: it backs away from you and spits sugar. Tell: its body swells. Weakness: it is sticky and slows when wet, so tide puddles hurt it and its spit dissolves in water.
16. **P1 / M: Carousel Horse.** Habit: it only moves in circles around its brass pole. Tell: an organ note rises in pitch before it charges. Weakness: break the pole and it falls over.
17. **P1 / M: Laughing Sailor** (an automaton). Habit: it attacks only while its laugh loop plays, then stops to rewind. Tell: the laugh is the clock. Weakness: hitting it during the rewind resets the loop.
18. **P1 / M: Coconut Shy.** Habit: three coconut heads that throw in a fixed order, left, middle, right. Weakness: deflect a coconut back with the bat.
19. **P1 / M: Mirror Gleaner** (from the hall of mirrors). Habit: it copies your last attack about 1s later. Weakness: feint by starting a heavy and dodge-cancelling it, so it commits to a copy and leaves itself open.
20. **P1 / L: "Is that a person?"** Rival gleaners and lost locals share the Mirror Gleaner's rig. A real person flinches when you raise a weapon. A wrong one never blinks. Hitting a real person triggers no hit-stop at all, only a horrible silence, and the game records consequences for the day side. This is design doc item 4 turned into a combat read.

## D. Bosses

21. **P0 / L: Big Tilly** (rebuilt as a hermit crab living in a tea-cup ride). Phase 1: she spins the cup and sprays tea in a fixed rotation. Phase 2: she leaves the shell, which makes her fast and fragile, and the empty cup keeps spinning as a hazard. Tells: each spin speeds up in three audible clicks. Weakness: hitting the cup's brake lever stalls her.
22. **P1 / L: The Ringmaster's Organ.** A stationary boss that plays a waltz. Attacks land on the beat. Phase 2 changes the tempo. If the player is on the beat, their hits do bonus damage, so the music does the teaching.
23. **P2 / L: Spring-tide boss.** Appears only on surge nights. The arena floods in steps over the course of the fight.

## E. Run structure and the tide

24. **P0 / M: Three zones per night,** each 5–7 rooms ending in a boss: the Midway (stalls), the Rides, and the Pier end. Rooms lock while there are enemies alive. At least one room in three is an arena with a ride the player can use against enemies.
25. **P0 / M: The tide is something you can see.** Water creeps into rooms in stages, at 50%, 75% and 90% of the timer. Shallow water slows dodges by 15% and puts out fire. Deep water drags you toward the exit. The camera tints colder and a distant foghorn sounds at each stage, so the player hears the danger instead of reading a timer.
26. **P1 / S: Greed beats.** A "last chest" room appears only after 75% of the tide. A shortcut gate opens after each boss, so pushing deeper is a choice.

## F. Juice spec

27. **P0 / S: Hit-stop.** Light hit 50ms, finisher 85ms, heavy tier 2 140ms, parry 120ms, kill 100ms plus a final 0.3x slow-mo for 250ms. Getting hit freezes for 70ms. Freeze the attacker and the victim, but keep VFX playing at 30% speed so the frame never looks dead.
28. **P0 / S: Camera shake.** Trauma-based: shake = trauma², decaying at 1.8 per second, with Perlin offset at most 0.35 units and roll at most 1.5°. Light hit adds +0.15 trauma, heavy +0.35, damage taken +0.5, boss slam +0.7. Add directional kicks along the hit vector (0.2 units, spring-back over 120ms).
29. **P0 / S: Knockback.** Impulse plus friction (×0.82 per frame). Light 3 units/s, finisher 8, heavy 12. Enemies hitting walls take bonus damage and puff dust.
30. **P0 / M: Hit flash and squash.** The enemy turns full white for 2f, then red for 4f, scales to 1.15×0.88 and recovers over 90ms, and its whole rig gets a slight backward lean. The player squashes on landing and stretches at dodge start.
31. **P0 / M: VFX.** A weapon trail ribbon on the active frames only. Directional spark cones on hit, matching the hit angle. Ground decals: dust, tea, wet footprints. A sugar-floss burst for ghosts and shell chips for crabs. Instanced particles with a pool of about 2000.
32. **P0 / S: Camera.** Three-quarter top-down at roughly 55°. Lead the camera 1.2 units in the aim direction. Punch in 4% on heavy hits and 8% on kills. Pull out when a boss enters. On the last kill in a room, cut to slow-mo and hold the frame for 400ms.
33. **P0 / S: Sound timed to frames.** The hit sound plays on the contact frame, not when the swing starts. Pitch varies ±6%, and each hit in the chain steps the pitch up. A low-frequency thump plays for heavies.
34. **P1 / S: Anticipation.** Every enemy attack has at least 18f of startup with a three-part tell: a pose, a glow (emissive rim) and a sound. The final 6f of startup always flash, so a near miss is always readable.
35. **P1 / S: Readable damage numbers.** Small and offset, and gold for weakness hits, so players learn the habits through feedback.
36. **P2 / M: Lighting and atmosphere.** Bulbs that die per room and fair lights that buzz back on when the room is cleared, using emissive materials plus bloom (cheap via `UnrealBloomPass`).

## G. Where this beats Moonlighter 2

- **Learn the enemy, don't grind it.** Each creature's habit is knowledge you carry between runs, and the day side (Old Tom, the Gazette) feeds it.
- **The Catch parry, buffered cancels and near-miss slow-mo** give a real skill ceiling.
- **The tide is physical,** not a timer on screen.
- **Combat can ask a moral question:** the "is that a person?" read.
- **Weapons come from the funfair,** and each special changes where you stand in the room, not just how much damage you do.

**Order to build in:** items 1–8, then 13–15 and 21, then 24–25, then 27–33 should be enough for a fun single night. After that, the P1 items in order.

---

# Part 2: Day Side Plan: Shop, Economy, Progression


**What the day lacks today.** Nothing on the day side costs time and nothing pushes back. You can visit the Exchange, the office and the villagers as often as you like, in any order, through modal cards. Private buyers come once a day, four of them, one after another in a form. There is no debt, no goal and no clock, so there is no reason to choose between selling now and holding. Every fix below gives the day a budget, a goal and something physical to do.

**What already exists and can be reused (move the logic out of the DOM code first):**
- `market.js`: prices drift toward a fair value that events change, with noise, rival dumps, price pressure from your own trades, a buy/sell spread, villager tips with truth rates, and the Gazette prompt built from facts. This is solid and can be kept almost entirely. Only `exchange()` is UI.
- `shop.js`: four moods from asking price ÷ the buyer's maximum, persona weightings (likes, generosity, patience, the tactic they fall for and the one they hate), haggling with counter-offers, Claude classifying the player's pitch as a tactic, and a per-item price ledger. All of this is sound game logic, but it is mixed in with DOM code.
- `main.js` `results()`: the rust and salt rules on the bag, and keeping the top row on death. `data.js`: eight personas, eight items, four upgrades.
- The village pathfinding (breadth-first search with corner cutting) carries over to a 3D navmesh on the ground plane.

---

## The plan

**1. P0 / L — A 3D shop that is open for business in real time.** Build a low-poly shop on the promenade: about four pedestals, a counter with a brass till, a door with a bell, and a window onto the sea. Opening hours last about 3 real minutes, and customers arrive concurrently, not from a queue. Each customer walks in, browses along a path, picks up an item (it floats above their head with its price tag swinging), and shows a mood bubble over their head as an icon (sparkle, tick, wobble, storm cloud) using the existing four moods. Buyers who are happy walk to the counter. You walk over and press E. The till drawer slides open, coins arc into the tray, and the bell rings. Hesitant buyers wait at the counter with a patience ring that drains. You keep the current haggle logic (accept, counter, or pitch in your own words), but it appears as a speech bubble in the 3D scene, not a modal. The rule is to keep every action in the world: no blocking cards during shop hours.

**2. P0 / S — Price setting at the pedestal.** Walk up to a pedestal and scroll or press up/down to set the price. Small faces from the ledger appear beside it, showing previous asking prices and how buyers reacted, and the board price at the Exchange is shown as a reference line. This keeps the "learn prices from their faces" loop but makes it readable at a glance.

**3. P0 / M — Wholesale versus retail.** Define the Corn Exchange as instant bulk sales at the board price, with your own selling pushing the price down (as it does now). The shop sells at a higher margin but has limited pedestals and hours. Add item popularity to the shop: each sale of a kind lowers demand for it for a few days. That gives the player a real decision about which channel each item goes to.

**4. P0 / M — A day clock and a reason to care.** At the start you take out a £400 loan from Barclays with a weekly repayment due every Saturday. The summer season runs 30 days and ends on August Bank Holiday. The day has phases:
   - Gazette (moves prices).
   - Morning errands. Each building visit moves a clock hand; the Exchange closes at 1pm.
   - Shop hours.
   - Evening: hiring at the pub and buying upgrades.
   - The pier gate.

   The weekly repayment provides the pacing pressure the current game lacks, and the Gazette prints a front-page story when you miss one.

**5. P0 / M — Fix the bag puzzle (the inventory problem Moonlighter 2 was criticised for).**
   - The bag never pauses play during a dive. Picking something up opens a small overlay with time slowed to 20%. It shows a suggested placement as a ghost, one key confirms it, and arrows let you nudge it.
   - Item traits are always drawn on the grid as glyphs: an orange arrow for "rusts the item to its right", a salt halo around the item for "salts its neighbours". There are no rules to memorise.
   - A live total of what the bag will be worth once it is unpacked, including salt and rust.
   - At most 4 or 5 traits, each readable in one glance. Proposed new ones:
     - Cold Kettle: frost that protects neighbours from rust.
     - Floating Jar: floats away unless it sits in the top row.
     - Grin Coin: worth double when paired with another coin.
   - **Unpacking at the office** becomes a 3D moment. Items tumble onto the desk, rust visibly creeps across, salt sparkles, and the total ticks up. This turns the puzzle's outcome into the payoff of the night.

**6. P1 / M — The display layout is a second puzzle.** The adjacency rules also apply to the shop pedestals: a Backwards Shell on display makes the items next to it more desirable, and a Rusty Key on display puts customers off. The same rule set applies in two places, so it only has to be learned once.

**7. P1 / L — Crew at the Drowned Gull.** There are 3 or 4 candidates at a time, drawn from a fixed cast so you meet the same people again. Each has three skills (dig, fight, patter), a wage, and a want: credit in the paper, a promise, or a share. Jobs:
   - (a) **Mind the shop** while you run errands. They haggle using their patter skill.
   - (b) **Dig overnight on their own.** They return with loot the next morning and risk injury.
   - (c) **Dive with you.** This overlaps with the combat lane.

   Loyalty is a number the game keeps, moved by pay against Vera's offers, credit in the Gazette, danger, and promises kept or broken. Warning signs come before anyone turns:
   - turning up late
   - being seen with Vera on the square
   - small gaps in the takings (a minder skimming)
   - a rival Gazette story that mentions your route

   When someone turns, the game picks one consequence: they skim, sell your maps (Cormorant finds your best room first), poach another hire, or leave and start a rival company. Claude voices all of this; the code decides it.

**8. P1 / M — Cormorant acts every day.** Give Cormorant its own simulated stock, with one action per day: dump a kind of item (already in the game), corner a kind by buying it up, open a stall across the square that undercuts your shop, or make poaching offers to your crew. Vera's tips stay at a 40% truth rate. If she has a spy in your crew, she front-runs your sales: she dumps the item you just stocked heavily. The Gazette prints a weekly table of company net worth (you against Cormorant).

**9. P1 / M — Each day feels different.** Add 1979 events to the existing list, each with a mechanic, not just a price multiplier:
   - **Power cut:** the shop is lit by candles, fewer customers come, and items from the Fair glow and sell for 30% more.
   - **Dockers' strike:** the Exchange is closed.
   - **Coach party from Leeds:** a rush of impatient holidaymakers.
   - **Rain:** half the usual footfall, but buyers browse longer.
   - **Package-holiday exodus:** footfall falls slowly across the season.
   - **Spring tide** every 14 days: the Fair reshuffles and better loot appears.

   Add **commissions** as well. A persona orders an item, for example Lady Ashcombe asking for a Ribbon of Noon by Thursday at double its value, which gives you a goal for that night's dive.

**10. P1 / S — Shoplifters and plants.** About 1 visitor in 12 is a pickpocket, sometimes one Cormorant has sent. They pocket an item and head for the door, and you have to body-block or tackle them. Display cases (an upgrade) protect an item. This is a short action beat during shop hours.

**11. P1 / M — Upgrades you can see.** Replace the flat stat purchases with changes to the shop and the town:
   - extra pedestals and a glass display case
   - a better till, which raises the haggling cap by 5%
   - a sandwich-board sign, which brings more customers
   - a back room, so you can restock during shop hours
   - **Town investments**, Moonlighter style: fund the Ironmonger for dive gear, the Institute museum (which unlocks your catalogue), and the Gull's back room (more crew candidates).

   Each upgrade appears physically in the 3D scene.

**12. P1 / S — Cash moments.** Make money feel physical: a takings jar on the counter that fills visibly with coins, a till ka-ching whose pitch scales with the sale, and a ledger page at the end of the day that adds up the sales line by line, then the wages, the loan repayment, and net worth.

**13. P2 / M — Progression across runs.** Losing a season (bankruptcy, or ending behind Cormorant) starts a new summer, but some things carry over:
   - the price ledger
   - the catalogue of trippings you have discovered
   - the reputations of crew you hired before
   - one "family heirloom" upgrade

   Winning the season unlocks Cormorant shares on the Exchange (item 5 in the design doc's "Next" list) and buying out Cormorant as the long-term goal.

**14. P2 / S — Regulars.** Personas remember your prices. A buyer you overcharged comes back warier (patience −1). A buyer who got a steal tells their friends, which brings a customer of the same type the next day. The game stores this as a number per persona that Claude can mention.

**15. P2 / M — The village in 3D.** Bring the square into 3D at the same scale as the shop, with walk-in buildings instead of cards. Do this after the shop is done, because the shop is where most of the day is spent.

---

## Suggested order and pacing targets

1. **First slice:** items 1–5. This is the minimum for the day to become a game rather than a menu.
2. **Next:** items 7–9, which make each day different and bring in people.
3. **Then:** items 10–12, which are polish and feel.

**Pacing targets** for one full day and night, about 10 minutes in total:

| Part | Length |
|---|---|
| Gazette | 20 s |
| Errands | 1–2 min |
| Shop | 3 min |
| Evening | 1 min |
| Dive | 4 min |

**Refactor needed first:** split the logic out of `shop.js` and `market.js` into pure modules (`shopSim`, `marketSim`, `bagRules`) with no DOM code, so the Three.js scenes can drive them and they can be tested directly.

---

# Part 3: Low Tide Holdings: world, story, cast and Claude-driven play


## A. The mystery and how it ends

1. **P0 / M: The missing day.** The Visit happened on August Bank Holiday Monday 1967. Nobody in town remembers that day. The Gazette has no issue for it, the church register skips it, and every clock on the pier stopped at 4:12. The Daytrippers weren't invaders. They were on a day out, and they took the town's day home as a souvenir and left their own leftovers behind. Each tripping still carries a scrap of 1967: the Ribbon of Noon is that day's sunlight, and the Grin Coin always lands smiling because someone was happy holding it. This ties the setting, the loot and the theme together.
2. **P0 / M: The arc follows the 1979 calendar.** The game runs one season, from the February strikes to August Bank Holiday 1979, the twelfth anniversary. Each spring tide (about 12 in the game) unlocks one memory fragment, which the code gates behind particular trippings delivered to particular people. Halfway through, the reveal lands: the Daytrippers come back on the anniversary to "collect their things".
3. **P0 / L: The finale.** On the last spring tide you dive to the end of the pier and find the ticket booth, and you choose who gets the day. **Sell it** to Vera or the Institute: you get rich and the town stays emptied. **Give it back**: the town remembers, prices crash, people are healed. **Keep it**: your company becomes the new Fair. The game picks the ending from a few flags (loyalty, reputation, who you hurt). Claude writes the epilogue Gazette and each crew member's goodbye from your actual history, so the payoff is personal while the plot stays fixed.

## B. 1979 Britain

4. **P0 / S: Real events become events in the Gazette's fixed event list**, each with a code-defined effect:
   - Gravediggers' strike: Mr. Grieve stockpiles cold items and Cold Kettle demand jumps.
   - Bin strike: rats in the Fair, more crabs.
   - Power cuts: during a blackout the rides light up by themselves, the Fair gets harder and rare drops rise.
   - Lorry drivers' strike: the Exchange closes for a day.
   - General election in May: shown as a generic "Polling day". Real politicians are never quoted.
   - Package holidays: Sunseeker Travel's window counts down the families leaving for Benidorm. Fewer customers, but more desperate sellers.
5. **P1 / S: Decimalisation is eight years old.** Older villagers still quote shillings, and the game converts for them. It's cheap flavour, and it doubles as a tell (see 11).

## C. Cast (everyone has a want the game tracks)

6. **P0 / M: Villagers.** Existing: Old Tom Pike, Marge Doyle, Dr. Okafor, Vera Cormorant, plus the eight buyers. New:
   - **Dennis Hale** is the Gazette's editor and only reporter. He wants a scoop and pays for exclusives.
   - **Rita Quayle** runs the Drowned Gull. She wants her pub to survive the season, and it's where you hire crew.
   - **Sgt. Bowden** wants a quiet life. He follows up on anyone who gets hurt in the Fair.
   - **Len Mabbutt**, the council shop steward, wants the Fair nationalised and can call strikes.
   - **Sandra Pell** at Sunseeker Travel wants to leave town, and she sells trippings to fund it.
   - **Clive Cormorant**, Vera's son and foreman, wants out from under his mother. He's a possible defector.
7. **P0 / M: Crew.** Six hires, each with a skill, a want and a secret:
   - **Kath Ferris** is an ex-lifeguard who swims the flooded rooms. Her brother went in during 1967 and never came out, and her want leads into the main mystery.
   - **Ravi Mistry** is a sacked Leyland electrician who can run the rides during blackouts. He wants union pay.
   - **Spud Murphy** is fast and claims he's 18. He's 15, and he wants his name in the paper.
   - **Gwen Ellis**, a coastguard's widow, reads the tides. She wants nobody else to die.
   - **Nobby Price**, a punk art-school dropout, finds the hidden rooms. He wants to keep one tripping per dive.
   - **Joe Ward** is a Cormorant plant. The code decides when he skims.

   Their wants map to the loyalty inputs already in the design doc.
8. **P1 / S: Vera has a real arc.** She lost her husband on the Visit night and isn't just a liar. If you complete Kath's thread, Vera gets a scene where she tells the truth.

## D. "Sometimes it's people"

9. **P0 / M: Figures in the Fair.** Each one has a hidden type chosen by the code: rival gleaner, lost local, or Holidaymaker (something wearing a 1967 day-tripper). The type, plus 2–3 tells drawn from a table, go to Claude as facts. Examples of tells: the wrong prices, asking whether the Bank Holiday has started, or knowing your mother's maiden name.
10. **P0 / M: Calling out.** You get one question, typed or picked from chips, with the clock still running. Claude answers in character and **must** work in the tells it was given. The player decides whether to fight, help or leave. The code then resolves what happens: police, the paper, reputation, crew reaction.
11. **P1 / S: Real people have tells too, so the read stays honest.** A lost pensioner also quotes shillings.

## E. Generative play that isn't a chatbot

12. **P0 / M: Your words are claims, and the game fact-checks them.** A pitch to a buyer goes through a cheap model that returns `{tactic, claims:[{item, property}]}`. The code scores the tactic against the buyer's weak/hates values, as now, and checks each claim against the item's fact sheet. A lie that gets caught ("it hums", said of a Cold Kettle) pays off now and costs trust with that buyer and their friends later.
13. **P0 / L: Interrogation.** Use it when you suspect crew skimming or a tip from Vera. The code holds a ledger of truth and lies. Claude answers, then a cheap model pulls out what was asserted, and the code compares that against the ledger and highlights any contradiction. Clicking "That's not what you said" on a highlighted line lets the code decide whether you caught them. Claude never knows it was caught. It only gets told "you've been caught; react".
14. **P0 / M: The Gazette reports your night.** The paper is built from the event log (sales, rescues, injuries, who you credited) plus the fixed event. It adds a letters page written in villager voices and classified ads that are really tips the game owns. Telling Dennis the story first earns "exclusive" coverage that moves prices in your favour.
15. **P1 / M: Provenance as value.** Rare trippings get a one-line history taken from the log, e.g. "pulled from the Ghost Train, depth 3, the night Spud nearly drowned". Collectors like Lady Ashcombe pay a code-set premium for provenance, so your exploits turn into price.
16. **P1 / M: Crew memory.** Each crew member keeps a log of facts about them, like "you left me in the Hall of Mirrors". Pub chat, warning signs and the betrayal speech quote those real events back. Loyalty is decided in code, and Claude voices it.
17. **P1 / S: Tom's tall tales are hints.** After a spring tide reshuffles the Fair, the code picks one true layout fact and Claude hides it in a ghost story. The player has to decode it.
18. **P2 / S: Radio barks during dives.** Crew lines are pre-generated the day before and triggered by events in the Fair.

## F. Latency, cost and safety

19. **P0 / M: Pre-generate during the night.** A dive takes 4 minutes. In the background, write tomorrow's Gazette, each villager's opening line and tip line, and the bark sets, then save them by day number. Mornings feel instant.
20. **P0 / S: Stream conversations.** The shim already accepts `onText`, but the worker returns the whole reply at once. Add SSE to `/api/sample` so text appears token by token.
21. **P0 / S: Always have a fallback line.** Every slot has an authored line (village.js already does this). Use a 6s timeout during dives and 12s in town, and an error is never shown to the player.
22. **P0 / S: Pick a model per call.** The worker currently sends everything to Opus at `max_tokens: 2048` and ignores the shim's `modelTier`. Add an optional `tier` field to the route:
    - **quick** (Haiku 5.5) for extraction, barks and the people-in-the-Fair replies.
    - **voice** (Sonnet 5.5) for conversations and the Gazette.
    - **finale** (Opus 5.5) for the epilogue only.

    Set `max_tokens` per tier, e.g. 120 for barks.
23. **P1 / S: Caching.**
    - Keep the long system prefix (world bible plus character sheet) in a fixed byte-identical form so prompt caching applies, and pass cache_control through OpenRouter.
    - Cache each Gazette by seed and day in KV.
    - Cap calls per player per day in the worker.
24. **P0 / S: Code checks every reply for invented facts.**
    - Any £ figure, item name or person name in the output must be in that call's allowed set. Otherwise use the fallback.
    - Extraction calls must return valid JSON against a schema, or they're treated as "no claims".
25. **P0 / S: Safety.**
    - Player text goes into the prompt inside delimiters as quoted speech.
    - Replies are capped in length and shown only as `textContent`.
    - A short refusal-in-character rule covers abuse and anything off-setting.
    - No real 1979 public figures by name.
    - Cloudflare Access stays in front of the route.

## G. Rights

26. **P0 / S: Keep clear of protected works.**
    - Don't use the terms "zone" or "stalker", or any Strugatsky names, artifacts or plot points.
    - Day-tripper, seaside and bank-holiday vocabulary is our own. Keep it, and lean on it.
    - A one-line check in code review is enough.

---

# Part 4: Low Tide Holdings: 3D tech and art pipeline plan


**What the repo has today.** The prototype is about 1,100 lines of plain JS in IIFEs that talk through `window.*` globals (`GAME`, `DIVE`, `MARKET`, `VILLAGE`, `SHOP`). `scripts/site.mjs` turns `prototype/` into one JSON map in `worker/site.js`, so the whole game sits inside the Worker script. `dive.js` mixes simulation with `requestAnimationFrame` and calls `Math.random` directly. `main.js` keeps the save under the localStorage key `lowtide-holdings-1`. Tests are `tests/smoke.cjs` (Playwright plays a full day over `file://`) and `tests/worker.mjs`, which tests Access and `/api/sample` offline.

Versions below were checked with `npm view` on 2026-11-27. Pin exact versions with a lockfile. Vite and Playwright released this week, so pin the newest patch that is at least two weeks old.

Art sources are CC0 only: KayKit Adventurers (characters with about 70 built-in animations), KayKit Skeletons, Dungeon Remastered, Halloween, Furniture and Restaurant bits, plus the Kenney Graveyard kit. Everything else comes from code (shaders, procedural geometry).

## A. Engine and build

1. **P0 / S: Raw Three.js, no framework on top.** Use `three@0.187.x` with `WebGLRenderer`, plus `@types/three@0.187.0` for editor hints. Skip R3F (`@react-three/fiber@9.8.2`): a React reconciler adds weight and indirection to a game loop and buys nothing here. Keep WebGPU in reserve rather than shipping it as the default; phone coverage and post-processing support are still uneven. Write shaders as `ShaderMaterial` / `onBeforeCompile` patches, not TSL, so we stay on one backend.
2. **P0 / S: Vite as the build tool.** Use `vite@8.x` with `dist/` as output. ES modules replace the `window.*` globals. Dev runs on Vite's server, and `/api/sample` is proxied to `wrangler dev`.
3. **P0 / S: No physics engine at first.** The game is top-down action in rooms, like Death's Door. Use custom kinematic movement: circle colliders against a navmesh/heightfield plus AABB props, as `dive.js` already does in 2D on the XZ plane. Add `three-mesh-bvh@0.10.0` for raycasts against level meshes (ground snapping, camera occlusion, aiming). Bring in `@dimforge/rapier3d-compat@0.21.0` only if we need real rigid bodies, such as ragdoll gulls or tumbling crates. Its WASM is about 2 MB, which hurts phones.

## B. Serving and Worker

4. **P0 / M: Move to Workers static assets and drop `site.js`.** Embedding a 3D build in the script runs into the Worker size limit (about 3 MB gzipped on Free, 10 MB on Paid, and the bundle is parsed on every isolate start). Instead, set `"assets": { "directory": "./dist", "binding": "ASSETS", "run_worker_first": ["/api/*"] }` in `wrangler.jsonc`. Assets get free edge caching and a 25 MiB per-file limit, and the Worker shrinks to `/api/sample` plus `access.js`. Cloudflare Access protects the hostname, so it still covers the assets. Change `build.command` to `vite build`, rewrite `tests/worker.mjs` to start `wrangler dev`, and retire `scripts/site.mjs`.
5. **P1 / S: Content-hashed filenames and `cache-control: immutable`** for `/assets/*`, with `index.html` kept on `no-cache`. Keep R2 out of scope unless total assets pass about 500 MB or we want to stream large audio. Workers assets is cheaper to run and needs no extra binding.

## C. Asset pipeline (KayKit + Kenney)

6. **P0 / M: An `art/` source folder and a `scripts/assets.mjs` build step.** It uses `@gltf-transform/cli@4.5.1` and `@gltf-transform/functions@4.5.1`, and its output is committed to `public/models/`, so CI never re-encodes. The steps are `dedup`, `prune`, `weld`, `resample` on animations, `meshopt` compression (via `meshoptimizer@1.3.0`), and `join` on static props that share a material. Use meshopt rather than Draco: it is smaller to decode and also compresses animation channels. Record each asset's pack, version, URL and CC0 licence in `art/CREDITS.json`, and fail the build when an entry is missing.
7. **P0 / S: Keep the gradient-atlas textures.** KayKit and Kenney models texture through one small gradient/palette atlas per pack. Unify those into one shared palette PNG per mood (a warm 1979 day town and a sodium-and-neon night Fair), remapping UVs in the pipeline where packs differ, so the whole game uses a handful of materials and batches well. Skip KTX2 unless hero textures (the pier sign, Gazette props, hand-made decals) push textures past about 5 MB; if they do, add a UASTC `ktx2` pass for those only.
8. **P0 / M: One rig for every animated character, and a clip library.** KayKit Adventurers and Skeletons share the same humanoid rig and bone names, so their roughly 70 built-in clips (idle, walk, run, dodge, 1H/2H attacks, block, hit, death, interact, cheer, sit) are interchangeable. In the pipeline:
   - extract the clips from one Adventurer GLB into `anims/humanoid.glb`
   - strip duplicate animations from every other character GLB, which cuts most of their size
   - rename clips to our names (`idle`, `walk`, `run`, `dash`, `swing_1..3`, `hurt`, `talk`, `dig`)
   - trim the clips we don't use

   At runtime every villager, the player and every skeleton binds to the shared clips. Any rig that doesn't match goes through `SkeletonUtils.retargetClip` from `three/addons`, or is left out. Gulls, ghosts and fair rides have no rig; animate them procedurally in code (bobbing, wing flap, ride rotation).
9. **P0 / M: The animation layer is where "insanely good animations" happens.** Use one `AnimationMixer` per actor, driven by a small state machine that sits above the sim (`locomotion → attack → recover`). Crossfade with `action.crossFadeTo(next, 0.12, true)`, and sync walk and run playback speed to actual velocity. Clips are "authored" in code as procedural overlays, not new keyframes:
   - squash and stretch on dash
   - hit-stop (time-scale 0 for 60–90 ms)
   - head look-at and upper-body additive aim (`AnimationUtils.makeClipAdditive`)
   - root lean into turns
   - spring-damped secondary motion on hats, lanterns and weapons attached to KayKit hand bones
   - footstep and attack events sent from clip timings to SFX and particles

   That procedural layer is the main reason not to use a framework.
10. **P1 / S: Load with `GLTFLoader` + `MeshoptDecoder`** (`KTX2Loader` only if item 7's KTX2 pass happens). Clone skinned characters with `SkeletonUtils.clone`. Instance repeated props (Graveyard fences, Dungeon walls, pier planks, bunting, lamps) with `InstancedMesh`. Build seaside-specific pieces the kits lack (the pier deck, beach huts, bunting, the tide plane) as simple procedural geometry in code, using the same palette atlas so they match the kits.

## D. Rendering look

11. **P0 / M: Toon lighting.** Use `MeshToonMaterial` with a 3-step gradient map, or an `onBeforeCompile` patch on `MeshStandardMaterial` that quantises N·L and adds rim light. Characters get inverted-hull outlines (backface shell, normal-extruded in the vertex shader). This is cheaper on phones than a screen-space outline pass.
12. **P1 / M: Post-processing with `postprocessing@6.39.6`,** using one merged `EffectPass`: bloom (selective, for Fair lights), vignette, a colour LUT per scene, and SMAA. On desktop, add a depth/normal edge pass for environment outlines. Phones get bloom and LUT only.
13. **P0 / M: Water and tide shader.** Use a plane with vertex Gerstner waves (2–3 octaves) and a depth-based shoreline foam band (scene depth texture minus water depth). A `uTide` uniform, driven by the sim's day clock, lifts the plane. Exposing the mudflats is a gameplay tie-in. Add fake planar reflection with a tinted Fresnel term, and no real reflection render.
14. **P0 / S: Two lighting rigs.** The day town is warm hemisphere light plus one shadowed directional light (one 1024 shadow map, tight frustum around the player). The night Fair is dark blue ambient and `FogExp2` with a clamped count of 6–8 real point lights. Hundreds of bulb lights are emissive meshes plus bloom, not real lights. Store each rig as data in the scene file so moods can be swapped.

## E. Performance budget

15. **P0 / S: Targets.** Laptop: 60 fps at DPR ≤ 1.5. Mid phone: 30–60 fps at DPR 1. Per scene: draw calls under 150, triangles under 300k, under 10 skinned characters on screen, one shadow map. First playable download under 15 MB gzipped, with the Fair room-sets lazy-loaded. Pick a quality tier at boot with `@pmndrs/detect-gpu@6.0.32`, then adapt the resolution scale from rolling frame time. Use `stats-gl@4.2.3` in a `?debug` mode, and `lil-gui@0.21.0` for tuning shader and animation constants.

## F. Input and saves

16. **P0 / S: One `input.js` that produces an intent vector** (`move`, `aim`, `swing`, `dash`, `interact`, `bag`), polled once per sim tick. Keyboard and mouse use the existing bindings (WASD, J/click, Space, E, Tab, M). Gamepad uses the Gamepad API with standard mapping and a deadzone. Phones get a P1 twin-stick overlay.
17. **P0 / S: Keep localStorage and add a schema version.** Write `{ v: 2, ...meta }` and run a one-time migration from the existing `lowtide-holdings-1` key, so existing saves survive the rebuild. The save stays a plain JSON `meta` object. No scene state is saved, only day-level state, as today.

## G. Migration of game logic

18. **P0 / M: Split sim from presentation.** Convert `data.js`, `world.js`, `market.js` and the rules parts of `shop.js`/`village.js` into ES modules with no DOM or canvas. In `dive.js`, pull `tick(state, intents, dt, rng)` out of the RAF loop, and replace every `Math.random` with a seeded RNG (mulberry32) stored in state. 2D x,y maps to 3D x,z. `divedraw.js` is deleted, and the renderer just reads state, like the 2D renderer did. Run the sim on a fixed 60 Hz step with render interpolation.
19. **P0 / S: Keep the DOM UI.** The Gazette, Exchange, dialogue cards and modals stay as HTML overlays on top of the canvas. They are already good and testable, and don't need rebuilding in WebGL.

## H. Testing

20. **P0 / S: Deterministic sim tests with `vitest@5.x`** under Node. Same seed and same scripted intents must give the same end state (golden JSON). Also cover market `newDay` sequences and save migration.
21. **P0 / M: Playwright smoke of the 3D build.** Port `smoke.cjs` to `vite preview`, using the `playwright@1.63.0` already pinned in `package.json`. Use headless Chromium with `--use-angle=swiftshader` so WebGL works in CI. Expose `window.__lowtide` in test builds (state reader plus `forceDive()`) so the test asserts on state, not pixels. Fail on any `pageerror` or WebGL context loss.
22. **P1 / S: Screenshot sanity check.** One screenshot each of the day town and the night Fair, compared against a loose pixel-diff threshold, to catch black screens and shader compile failures.
23. **P1 / S: Asset budget check in CI.** Fail the build if any GLB passes 2 MB, if the first-load total passes 15 MB gzipped, or if `CREDITS.json` is missing an entry.

## Order

Do 1–4, 18 and 20 first, so the prototype logic runs on Vite plus static assets with a placeholder 3D view. Then 6–9 and 11, then 13–15, then the rest.

---

# Part 5: UX, Onboarding, UI Motion, Audio and Accessibility Plan


Starting point in the prototype. Controls are hardcoded in `dive.js:204` (WASD/arrows, J/K/Enter swing, Space dash, Tab bag, Q lifeboat). Mute is on M. Sound is a few synth blips in `main.js:13`. The bag uses click-to-pick, click-to-swap with aria-labels, which is good and worth keeping. The tide is a fixed 4-minute gauge whose only warning is a colour change. Controls are taught on the naming card as a single line of text. Everything below builds on that.

### A. Accessibility foundation (build first, because everything else plugs into it)

1. **P0 / M: Input abstraction layer.** Gameplay reads named actions (`move`, `attack`, `dash`, `interact`, `bag`, `lifeboat`, `pause`), never raw key codes. Keyboard, mouse, gamepad (Gamepad API) and touch all feed the same action map. Without this, nothing in this section can be built.
2. **P0 / M: Full remapping.** Any action can go on any key, mouse button or pad button, with two bindings per action and conflict warnings. Mouse buttons 4 and 5 are bindable. Settings are saved in localStorage and also exported as a code the player can paste back in.
3. **P0 / S: Hold vs toggle for every held action.** This covers dash/sprint, block, the aim stick and the "hold to confirm" prompts. Any hold longer than 300ms can be replaced with a tap.
4. **P0 / M: Tide speed and assist presets.** Tide length can be set to 100%, 150%, 200% or "Slack Water" (no timer, with a tide that only advances on room clears). The game does not judge the player for using these, and the Gazette never mentions it. Presets are **Full Tide**, **Gentle Tide** and **Custom**, with every slider exposed.
5. **P0 / M: No rapid button mashing anywhere.** Struggle escapes, prying open stuck chests and turning ride wheels use a single press or a hold, with a timing window you can widen. Any combo has an auto-chain option, so tapping or holding attack plays the whole string.
6. **P0 / M: Auto-attack and aim assist.** Auto-attack swings at the nearest enemy in an arc whenever one is in range. Aim assist has three levels: snap to target, gentle magnetism, or off. Target lock-on (toggle) can cycle through enemies.
7. **P0 / M: One-handed and mouse-only play.** Mouse-only means click-to-move (pathfinding to the clicked point), left click attacks the hovered enemy, right click dashes toward the cursor, and a radial menu on middle click or a long press holds bag, lifeboat and potion. Keyboard-only (one hand) is the left-hand cluster WASD+QERF+Space+Shift with a preset layout. There is also a right-hand numpad preset. Ship all of these as named presets.
8. **P0 / S: Reduced motion, shake and flash.** Separate sliders for screen shake (0–100), hit-stop, camera bob, and the flash/strobe on funfair lights. Animation still plays with these at zero; only the camera and full-screen effects calm down. Respect `prefers-reduced-motion` on first launch. No full-screen flash goes above 3 per second, ever.
9. **P0 / S: Colourblind-safe tells.** Every telegraph uses shape, motion and sound as well as colour. For example, a ground ring plus a rising rattle, or a wind-up pose plus a "ting" from the organ. Danger, loot rarity and salted or ruined items each get an icon, never colour alone. There is a palette swap for deutan, protan and tritan, plus a high-contrast outline mode for enemies and the player.
10. **P0 / S: Text size and subtitles.** UI scale runs 80–200%. Subtitles cover all voice and Claude dialogue, and add [sound captions] for gameplay-relevant audio such as "[organ slows: something behind you]". Captions show which direction a sound came from, and you can choose a background box and its opacity. A dyslexia-friendly font is an option.
11. **P1 / M: Screen-reader-friendly menus.** The DOM overlay sits over the WebGL canvas for all menus, the shop, the Exchange, the Gazette and the bag. It uses real buttons, ARIA live regions for prices, offers and customer moods, and logical focus order. The canvas itself is not accessible, so everything outside combat must be DOM. Every screen can be navigated with a pad or keyboard, and focus rings are always visible.
12. **P1 / S: Pause anywhere.** This includes mid-dive and mid-haggle. Haggling has no timer by default.
13. **P1 / S: Gamepad parity plus rumble on/off, adaptive dead zones, and stick sensitivity.** Glyphs switch to show Xbox, PlayStation or keyboard prompts depending on the last device used.
14. **P2 / M: Audio cues for navigation.** An optional beacon points toward the exit and toward unopened chests. Distinct sounds play for being stuck against a wall and for a door unlocking. This is also a quality-of-life feature for low-vision players.

### B. The first 5 minutes (teach by doing, no tutorial popups)

15. **P0 / M: Cold open at the gate, already at night.** Skip company naming at the start and ask for it later, at the first morning. Neptune's Wonderland is lit up, the organ is playing a waltz, and the tide clock on the gate tower reads 30 minutes to turn. Walking forward is the only thing to do. The first movement and attack prompts appear as chalk marks on the boardwalk ("swing →"), drawn in the bound key's glyph.
16. **P0 / S: First room teaches one verb at a time.** First a barrel you can break (attack). Then a gap with a lone ghost-gull over it (dash). Then a single tripping on the floor (pickup, and the bag fills). The first enemy telegraphs so slowly it can't hit you on the first attempt. Each verb gets its own sound.
17. **P0 / S: The tide is taught by watching it.** Water visibly creeps over the boards at the edge of the screen and the organ gets slower and lower in pitch. Old Tom's voice from the pier steps: "Tide's turning, lad. Out by the gate or ring for the boat." That one line teaches the lifeboat.
18. **P0 / S: The first night is short.** It is 3 rooms, a guaranteed exit, and guaranteed loot worth about £40. Waking to the Gazette ("NEW GLEANER ON THE PIER") with your haul in the movers column completes the loop in under 5 minutes. Name your company here, on the paper's masthead.
19. **P1 / S: Bag rules are taught by consequence.** On night 2, one Rusty Key spawns next to a valuable item. The ruined-item reveal at home is animated (rust spreads across), and Marge tells you what happened in one line. After that, the rule appears in the bag legend.

### C. HUD and diegetic UI (1979 seaside)

20. **P0 / M: Tide clock.** A brass pier clock in the top-left with a painted tide ring instead of a bar. The water level shows inside the dial. At 25% left the clock ticks audibly, the bezel glows and a bell tolls once. At 10% the organ goes out of tune. Every warning reaches at least two senses.
21. **P0 / S: Health as ticket stubs.** Torn funfair tickets ("ADMIT ONE"). A lost heart tears off a stub that flutters away (static under reduced motion). The stubs have a numeric fallback in high-contrast mode.
22. **P0 / S: Loot counter.** A paper bag with a pencilled running £ estimate that rattles when the value goes up.
23. **P1 / M: Gazette as a physical paper.** It drops onto the doormat and unfolds, with headline type stamped in at 120ms. Movers are in a stock-column font. You can zoom it and it is read in full by screen readers.
24. **P1 / S: Interaction prompts** on cardboard tags hanging from objects, showing the bound key glyph.
25. **P2 / S: Minimap** drawn as a fold-out funfair leaflet with pencil marks for visited rooms.

### D. UI motion spec

26. **P0 / S: Motion tokens.** `fast` 120ms, `base` 200ms, `slow` 320ms. Use ease-out for entering and ease-in for leaving. Never make the player wait on an animation: any input skips it. Under reduced motion every transition becomes a 100ms crossfade.
27. **P1 / M: Signature moves.**
    - Menus slide in like a card turning on a seaside postcard rack (8° tilt that settles).
    - Buttons depress 2px with a ticket-punch click.
    - Prices tick like a split-flap board.
    - Customer mood shows as a bobbing thought bubble with face plus icon.
    - Bag items snap with a 60ms overshoot.
    - Salted items shimmer once (static gloss under reduced motion).
28. **P1 / S: Hit feedback budget.** 50–80ms hit-stop, a white flash only on the enemy's mesh, a ±6px directional camera nudge, and damage numbers that pop up and fall (they can be turned off). All of it scales with the sliders in item 8.

### E. Inventory UX

29. **P0 / M: Keep click-pick-swap, add drag on top of it.** Pad: the D-pad moves the cursor, A picks and A again drops. Hovering an item shows a live preview of what it will do at home ("will be ruined", "+25%"), so the player never has to memorise rules.
30. **P0 / S: Full-bag handling.** When the bag is full, picking something up opens a compare tooltip ("swap with Glass Eye £8?") instead of silently failing. There is also auto-sort, and "lock" for the safe row.
31. **P1 / S: Pause behaviour of the bag.** Opening the bag pauses the game by default; the "tide keeps flowing" behaviour is an option for players who want it.

### F. Audio

32. **P0 / M: Web Audio graph.** Separate music, SFX, voice, ambience and UI buses, each with its own slider, plus mono downmix. A DynamicsCompressor sits on the master. Audio context unlocks on first input.
33. **P0 / L: Adaptive funfair organ.** A procedural band organ (sawtooth + square through bandpass and tremolo) playing a public-domain waltz, such as "Over the Waves" (Rosas, 1888) or "The Skaters' Waltz" (Waldteufel). Layers:
    - **Calm:** organ plus gull ambience.
    - **Combat:** a bass drum and cymbal crash layer is added.
    - **Low tide warning:** playback rate drifts down through a detune LFO.
    - **Boss:** the organ plays in reverse and in a minor key, with wow and flutter.
    - **Day:** a cheerful brass band with a radio-speaker bandpass and a 1979 hiss filter.

    Use crossfades on the bar line.
34. **P0 / M: SFX list.** Swing, hit, crit, dash, hurt, ticket tear, pickup (by rarity), chest, door unlock, tide tick, tide bell, lifeboat horn, coin, haggle accept and reject, Gazette thump, split-flap tick, plus a warning sound for each enemy. Procedural with Web Audio (zzfx-style) first. CC0 sources: Kenney audio packs, Sonniss GDC bundles (royalty-free), freesound.org filtered to CC0, OpenGameArt filtered to CC0. Record licence and source per file in `docs/audio-credits.md`.
35. **P1 / S: Every attack telegraph has a unique pitch or timbre**, so the game can be played by ear and with reduced visuals.
36. **P2 / M: Spatial audio.** PannerNode for enemies, which drives the directional captions in item 10.

### Build order
1. The input layer (item 1), then remapping and presets (items 2, 3, 7).
2. Tide options (item 4), no-mash (5), auto-attack and assist (6).
3. Motion, flash and colour safety (8, 9), then text (10).
4. Cold open (15–18) and the HUD (20–22).
5. The audio graph and organ (32, 33), then the remaining P1 and P2 items.

Test every P0 item with a pad only, a mouse only and a keyboard one hand at a time before it counts as done.
