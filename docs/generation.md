# Coast generation

Draft, 30 November 2026, for the owner's review. This is the plan for roadmap milestone M3 (unique coasts). Nothing here is built. Design context: `docs/design.md`, `docs/world-lore.md`, `docs/coastline-first-slice.md`.

## Decided (owner, 30 November 2026)

- **Scale:** the unit is the screen-sized room (480 x 320), as in the current game. An *area* is a cluster of rooms on a grid, with a few larger set pieces. No scrolling maps for the first release.
- **What differs between coasts:** both layout and content. Layout is which areas and routes exist. Content is which landmarks appear, which creatures live where, and which fragments combine into which devices. The rules stay the same for every player.
- **Persistence:** the generated layout is saved with the game. A coast is never regenerated, so a generator update can't change an existing player's world. (This is the proposal from the discussion; the owner did not object. It is also what `coastline-first-slice.md` asks for.)
- **No fallback plan for now.** If generation proves hard, we decide then.

## What exists today

`genFloor()` in `prototype/dive-sim.js`:
- Seeded, but with a fixed seed (980), so every player gets the same floor.
- Grows up to 7 rooms on a 4 x 3 grid by random walk, joining each new room to an existing one.
- Takes the deepest room (by breadth-first distance from the start) as the boss room.
- Puts a pass in the deepest room off the boss path, locks the boss door until the pass is held, and adds a shortcut loop from the pass room back to the boss approach.
- Scatters props per room from a small list.
- Encounter randomness is a separate stream that changes by night (see the comment at the top of `genFloor`).

The coast mode reuses this and adds a gas room and an artifact room. There is one kind of gate (a key item), no tide gate, no solver, and no sweep test.

## Design

Three layers, each generated from the previous one, each with its own random stream, so changing content never reshuffles the layout.

### 1. Route graph

Nodes are areas. Edges are routes. Each edge has a gate type:

| Gate | Opens when |
| --- | --- |
| open | always |
| key | the player holds a specific item |
| tool | the player has built a specific device |
| tide | the tide is low (a time window) |
| gas | the player wears a mask with filter left (a cost, not a lock) |

The generator builds a start area (home shore), a goal structure (the objectives the first slice needs), and gated edges, in an order that always lets the player make progress.

**The solver.** A simple search over abstract states (position, abilities held, tide phase) that plays the graph. It must prove:
1. Every objective is reachable.
2. For every gate, what opens it can be obtained before the gate is needed.
3. From any reachable state there is a way back to the start (no soft-lock), including when the tide is high.
4. A route that needs a tide window has a window the player can plausibly use. The exact numbers come from the tide model (M2-3).
5. A dangerous fragment is never the only way to progress without a way to identify it first.

A graph that fails any check is discarded and the next seed value is tried. The attempt count is recorded.

### 2. Chunks

A chunk is a hand-authored piece of coast that fills one node or part of one: a cave mouth, a tidal shelf, a wreck, a fishing hut, a cliff path, a sea cave chamber, a pier stub. Chunks are data plus art, not code.

Sketch of the format (to be settled in the spike):
```
{ id, size: [w, h]  // in rooms: 1x1, 2x1, 2x2 ...
  tags: ["cliff", "cave", "shore"],
  connectors: [{ side, offset, type }],   // type = open, tide, tool, key
  slots: [{ kind: "creature" | "fragment" | "gas" | "person" | "landmark", ... }],
  rooms: [ ...room layout, walls, props ] }
```
The layout step picks chunks whose size, tags and connectors fit the graph, and snaps them onto the grid. Two chunks may not overlap and every connector must meet a matching one.

### 3. Content

Fills the chunk slots from the world seed, under constraints:
- Creatures come from a roster by habitat (cliff, cave, shore), and each has its learnable habit. The roster is content work for a later milestone.
- Fragment families are handcrafted. Their locations and the combination table (which parts build which device) are generated per world.
- **Every device the first slice needs must be buildable** from fragments that exist in that world and can be reached.
- Gas pockets and arrivals come from a pattern, with some warned and some not, and always leave a way through.
- People (locals, rival crews) are placed by slot.

## Determinism and streams

One world seed produces three sub-seeds: layout, content and dressing. Encounter randomness during play stays a separate stream, as today. The same seed and the same generator version always produce the same coast, byte for byte. A unit test asserts that.

## Persistence

The save holds a `coast` record, sketched as:
```
coast: { v: <generator version>, seed, layout: { graph, placedChunks }, content: { ... },
         state: { discovered, taken, changed } }
```
- The layout and content are written once, when the player starts a coast. Player changes go in `state`, never back into the layout.
- A save without a `coast` record (everything today) gets one generated on first entry to the coast, and a regression test covers it. Any save change needs a migration and a test (`docs/production/README.md`).
- Because layouts are stored, a new generator version affects only new coasts. The version field records which generator made each one.
- A size budget for the record is set from the first real example.

## Tests

- **Determinism:** the same seed gives identical output.
- **Invariants:** the five solver checks above on every generated coast.
- **Sweep:** generate many seeds (start with 1,000) and report the pass rate, the retry counts, generation time, and a variety measure. Thresholds are set after the first sweep, not guessed. Variety needs a definition: for example, the count of distinct graph shapes and chunk sets across seeds, and how many chunks two coasts share.
- **Save round trip:** save, reload and migrate a coast with no change to its layout.
- **Debug view:** a text or SVG map of any seed, so a person can look at a coast without running the game.
- **Owner review:** the owner plays two seeds and says whether they feel like different places. This is the M3 exit test.

## Dependencies

- The graph can be built and swept on abstract gates **before** the tide, gas and device systems are real. That lets the spike start early.
- Tide windows need the tide model (roadmap M2-3).
- Gas pockets need the gas system (M2-4).
- Defeat and recovery (M2-6) decides what is saved mid-expedition.
- Chunk art follows the visual contract (M1-1) and the art direction in `docs/design.md`. Early chunks are blockouts.

## Issues (draft, not on GitHub)

**M3-1. Generation spike.** Owns: new `prototype/coast-gen.js`, new `tests/coast-gen.mjs`, a debug-map script. Depends on nothing; can start before M2.
Pull the idea of `genFloor` out into a standalone module that takes a world seed and a generator version. Build the typed-gate route graph and the solver, and the sweep test over 1,000 seeds with a text map of any seed. No art, no rendering change, and the existing funfair floor keeps working. Done when the sweep reports pass rate, retry counts and timing, and the debug map is readable by a person.

**M3-2. Chunk format and a starter library.** Owns: new `prototype/chunks/*`, `docs/chunks.md`. Depends on M3-1.
Settle the format, write a validator, and author a starter set of blockout chunks (a guess of 8 to start, to be corrected by the sweep's variety numbers). Done when the validator rejects bad chunks, and the generator can place only valid ones.

**M3-3. Layout assembly.** Owns: `prototype/coast-gen.js`. Depends on M3-1, M3-2.
Snap chunks onto the grid to fit the graph, with the overlap and connector checks, and extend the debug map to show chunks. Done when the sweep still passes with real chunks.

**M3-4. Content layer.** Owns: new `prototype/coast-content.js`, tests. Depends on M3-3, and on the creature and fragment decisions (M2-1).
Fill slots with creatures, fragments and gas, generate the per-world combination table, and check that every needed device is buildable.

**M3-5. Persistence.** Owns: `prototype/main.js`, save code, new tests. Depends on M3-3. Run alone.
Write the `coast` record, migrate old saves, and test the round trip and a generator-version change.

**M3-6. Wire it into the game.** Owns: `prototype/dive-sim.js`, `prototype/dive3d.js`, `prototype/main.js`. Depends on M3-3, M3-5, and the M2 systems. Run alone.
The coast mode plays a generated coast instead of the fixed floor. Existing smoke, sim and input tests pass.

**M3-7. Variety review.** **Owner.** Play two seeds and say whether they feel like different places. The result decides what changes before M4.
