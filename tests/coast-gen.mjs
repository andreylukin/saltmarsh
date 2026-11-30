import assert from "node:assert/strict";
import { COAST_VERSION, generateCoast, solveCoast, toDiveFloor } from "../prototype/coast-gen.js";
import { CHUNKS, OPPOSITE, STEPS, validateChunk } from "../prototype/chunks/blockout.js";
import { createDiveSim } from "../prototype/dive-sim.js";

const fixture = generateCoast({ seed: 123, version: COAST_VERSION });
assert.deepEqual(fixture, generateCoast({ seed: 123, version: COAST_VERSION }));
assert.notDeepEqual(fixture.rooms, generateCoast({ seed: 456 }).rooms);
assert.notDeepEqual(fixture.content, generateCoast({ seed: 456 }).content);
assert.notDeepEqual(fixture.chunks, generateCoast({ seed: 456 }).chunks);
assert.notDeepEqual(fixture.rooms, generateCoast({ seed: 123, version: COAST_VERSION + 1 }).rooms);
assert(CHUNKS.every(validateChunk));
assert(!validateChunk({ ...CHUNKS[0], size: [0, 1] }));
assert(!validateChunk({ ...CHUNKS[0], connectors: [{ side: "e", offset: 1, types: ["open"] }] }));
assert(!validateChunk({ ...CHUNKS[0], connectors: [CHUNKS[0].connectors[0], CHUNKS[0].connectors[0]] }));
assert(!validateChunk({ ...CHUNKS[0], connectors: [{ side: "e", offset: 0, types: ["unknown"] }] }));

const blocked = { ...fixture, content: { ...fixture.content, pass: fixture.content.artifact } };
assert.equal(solveCoast(blocked).objectives, false);
assert.equal(solveCoast(blocked).openers, false);
const tidalTrap = {
  ...fixture,
  passages: fixture.passages.map(edge => {
    const crossesShore = (fixture.rooms[edge.from].area === "shore") !== (fixture.rooms[edge.to].area === "shore");
    return crossesShore ? { ...edge, type: "tide" } : edge;
  }),
};
assert.equal(solveCoast(tidalTrap).lowTideWindow, true);
assert.equal(solveCoast(tidalTrap).returnToStart, false);

function check(coast) {
  const { rooms, start, key, passRoom, artifactRoom, passGates } = toDiveFloor(coast);
  for (const [property, passed] of Object.entries(solveCoast(coast))) assert(passed, `seed ${coast.seed}: ${property}`);
  assert.equal(coast.areas.length, 4);
  assert(Object.keys(rooms).length >= 12 && Object.keys(rooms).length <= 18);
  assert.equal(start.kind, "gate");
  assert.equal(start.doors.s, undefined);
  assert.equal(start.seen, true);
  assert.deepEqual(rooms[passRoom].explorationPickup, { x: 240, y: 160, claimed: false });
  assert.deepEqual(rooms[artifactRoom].artifactPickup, { x: 240, y: 160, claimed: false });
  assert(Object.values(rooms).some(room => room.gas));
  assert(Object.values(rooms).some(room => room.spec.length));
  assert.equal(passGates.length, 3);
  for (const [id, room] of Object.entries(rooms)) {
    assert.equal(id, key(room.x, room.y));
    assert(room.x >= 0 && room.x < coast.grid.width && room.y >= 0 && room.y < coast.grid.height);
    assert([room.spec, room.props, room.loot].every(Array.isArray));
    assert(room.spec.every(id => ["crab", "gull"].includes(id)));
    assert(["gate", "relay", "fight"].includes(room.kind));
    assert.equal(room.cleared, !room.spec.length);
    assert.equal(room.wantsChest, false);
    assert.equal(room.chest, null);
    assert.equal(room.chestTier, 0);
    assert(Number.isInteger(room.depth) && (room === start ? room.depth === 0 : room.depth > 0));
    for (const dir of Object.keys(room.doors)) {
      const [dx, dy] = STEPS[dir], next = rooms[key(room.x + dx, room.y + dy)];
      assert(next?.doors[OPPOSITE[dir]]);
      assert.equal(room.gates[dir], next.gates[OPPOSITE[dir]]);
    }
  }
  const footprint = new Set();
  for (const chunk of coast.chunks) {
    const def = CHUNKS.find(def => def.id === chunk.kind);
    assert(def.tags.includes(coast.areas.find(area => area.id === chunk.area).tag));
    for (let y = chunk.y; y < chunk.y + def.size[1]; y++) for (let x = chunk.x; x < chunk.x + def.size[0]; x++) {
      const id = key(x, y);
      assert.equal(coast.rooms[id]?.chunk, chunk.id);
      assert(!footprint.has(id));
      footprint.add(id);
    }
  }
  assert.equal(footprint.size, Object.keys(rooms).length);
  for (const edge of coast.passages) {
    const a = coast.rooms[edge.from], b = coast.rooms[edge.to];
    if (a.chunk === b.chunk) continue;
    for (const [room, dir] of [[a, edge.direction], [b, OPPOSITE[edge.direction]]]) {
      const chunk = coast.chunks[room.chunk], def = CHUNKS.find(def => def.id === chunk.kind);
      const offset = dir === "n" || dir === "s" ? room.x - chunk.x : room.y - chunk.y;
      assert(def.connectors.some(socket => socket.side === dir && socket.offset === offset && socket.types.includes(edge.type)));
    }
  }
}
for (const seed of [-2, 0, 123, 456, 980, Number.MAX_SAFE_INTEGER]) check(generateCoast({ seed }));

const sim = createDiveSim({ RULES: { tideSeconds: 1000 } });
const opts = { coast: true, coastSeed: 123, night: 1, hearts: 5, dmg: 1, cols: 3, rows: 2 };
let state = sim.start(opts);
assert.equal(state.room, state.floor.start);
state.room = state.floor.rooms[state.floor.passRoom];
Object.assign(state.p, { x: 240, y: 160 });
sim.step({ x: 0, y: 0 }, 1 / 60);
assert(state.exploration.hasPass);
for (const { from, to, direction } of state.floor.passGates) {
  assert.equal(state.floor.rooms[from].gates[direction], false);
  assert.equal(state.floor.rooms[to].gates[OPPOSITE[direction]], false);
}
state = sim.start({ ...opts, maintenancePass: true });
assert.equal(state.floor.rooms[state.floor.passRoom].explorationPickup, undefined);

const count = 1000, times = [], retries = [], shapes = new Set(), multisets = new Set();
for (let seed = 0; seed < count; seed++) {
  const start = performance.now(), coast = generateCoast({ seed });
  times.push(performance.now() - start);
  check(coast);
  assert.equal(JSON.stringify(coast), JSON.stringify(generateCoast({ seed })), `seed ${seed} is non-deterministic`);
  retries.push(coast.attempts - 1);
  shapes.add(Object.entries(coast.rooms).map(([id, room]) => `${id}:${room.area}`).sort().join(";"));
  multisets.add(coast.chunks.map(chunk => chunk.kind).sort().join(","));
}
const mean = values => values.reduce((sum, value) => sum + value, 0) / values.length;
times.sort((a, b) => a - b);
console.log(`Coast sweep: ${count}/${count} passed (100%); retries max ${Math.max(...retries)}, mean ${mean(retries).toFixed(2)}; generation mean ${mean(times).toFixed(3)} ms, p95 ${times[Math.ceil(count * 0.95) - 1].toFixed(3)} ms; ${shapes.size} distinct area layouts, ${multisets.size} distinct chunk multisets.`);
