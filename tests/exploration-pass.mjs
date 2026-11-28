import assert from "node:assert/strict";
import { createDiveSim } from "../prototype/dive-sim.js";

globalThis.window = {};
await import("../prototype/data.js");
const options = { night: 1, hearts: 3, dmg: 1, cols: 4, rows: 3 };
const step = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] };
const opposite = { n: "s", s: "n", e: "w", w: "e" };
function reachable(state, target, skipGate = true) {
  const { floor } = state, q = [floor.start], seen = new Set([floor.start]);
  while (q.length) {
    const room = q.shift(); if (floor.key(room.x, room.y) === target) return true;
    for (const dir of Object.keys(room.doors)) {
      if (skipGate && room.gates?.[dir]) continue;
      const [dx, dy] = step[dir], next = floor.rooms[floor.key(room.x + dx, room.y + dy)];
      if (next && !seen.has(next)) { seen.add(next); q.push(next); }
    }
  }
  return false;
}
let map;
for (let night = 1; night <= 1000; night++) {
  const state = createDiveSim(window.GAME).start({ ...options, night });
  const { gate, passRoom } = state.exploration;
  const layout = Object.values(state.floor.rooms).map((room) => [room.x, room.y, room.doors, room.kind]);
  if (!map) map = layout; else assert.deepEqual(layout, map, `night ${night}: recognizable connected layout`);
  assert.equal(reachable(state, gate.from), true, `night ${night}: gate reachable`);
  assert.equal(reachable(state, gate.to), false, `night ${night}: boss behind barrier`);
  assert.equal(reachable(state, passRoom), true, `night ${night}: pass reachable`);
  assert.notEqual(passRoom, gate.from, `night ${night}: pass is elsewhere`);
  assert.ok(state.floor.rooms[passRoom].explorationPickup, `night ${night}: pass placed`);
  const shortcut = state.floor.shortcut;
  assert.ok(shortcut, `night ${night}: relay has a service shortcut`);
  assert.equal(shortcut.from, passRoom);
  assert.equal(shortcut.to, gate.from);
  assert.equal(state.floor.rooms[shortcut.from].gates[shortcut.direction], true, "shortcut starts locked");
  assert.equal(state.floor.rooms[shortcut.to].gates[opposite[shortcut.direction]], true, "shortcut locks from both sides");
}
function acquired(result) {
  let end;
  const sim = createDiveSim(window.GAME, { onEnd: (value) => { end = value; } });
  const state = sim.start(options), { gate, passRoom } = state.exploration;
  const room = state.floor.rooms[passRoom]; state.room = room;
  state.p.x = 240; state.p.y = 160;
  sim.step({ x: 0, y: 0 }, 1 / 60);
  assert.equal(state.exploration.hasPass, true);
  assert.equal(room.explorationPickup.claimed, true);
  assert.equal(state.floor.rooms[gate.from].gates[gate.direction], false);
  const shortcut = state.floor.shortcut;
  assert.equal(state.floor.rooms[shortcut.from].gates[shortcut.direction], false, "pass opens shortcut");
  assert.equal(state.floor.rooms[shortcut.to].gates[opposite[shortcut.direction]], false, "shortcut opens in both directions");
  assert.equal(reachable(state, gate.to), true);
  sim.end(result);
  return end.exploration;
}
{
  const sim = createDiveSim(window.GAME), state = sim.start(options);
  const { gate, passRoom } = state.exploration, from = state.floor.rooms[gate.from];
  from.cleared = true; from.props = []; state.room = from; state.enemies = [];
  const approach = () => {
    const [dx, dy] = step[gate.direction];
    state.p.x = dx < 0 ? 25 : dx > 0 ? 455 : 240;
    state.p.y = dy < 0 ? 25 : dy > 0 ? 295 : 160;
    for (let i = 0; i < 25 && state.room === from; i++) sim.step({ x: dx, y: dy }, 1 / 60);
  };
  approach(); assert.equal(state.room, from, "closed gate physically blocks the player");
  state.room = state.floor.rooms[passRoom]; state.p.x = 240; state.p.y = 160;
  sim.step({ x: 0, y: 0 }, 1 / 60);
  state.room = from; state.enemies = []; approach();
  assert.equal(state.floor.key(state.room.x, state.room.y), gate.to, "backtracking with the pass opens the same route");
}
assert.deepEqual(acquired("out"), { maintenancePass: true, passLost: false });
assert.deepEqual(acquired("lifeboat"), { maintenancePass: true, passLost: false });
assert.deepEqual(acquired("dead"), { maintenancePass: false, passLost: true });
assert.deepEqual(acquired("swept"), { maintenancePass: false, passLost: true });
{
  const sim = createDiveSim(window.GAME), dive = sim.start(options), shortcut = dive.floor.shortcut;
  const relay = dive.floor.rooms[shortcut.from], approach = dive.floor.rooms[shortcut.to];
  relay.props = []; approach.props = []; approach.cleared = true; dive.room = relay; dive.enemies = [];
  function walk(dir) {
    const [dx, dy] = step[dir], previous = dive.room;
    dive.p.x = dx < 0 ? 25 : dx > 0 ? 455 : 240;
    dive.p.y = dy < 0 ? 25 : dy > 0 ? 295 : 160;
    dive.p.kx = dive.p.ky = 0; dive.p.inv = 100;
    for (let i = 0; i < 25 && dive.room === previous; i++) sim.step({ x: dx, y: dy }, 1 / 60);
  }
  walk(shortcut.direction); assert.equal(dive.room, relay, "locked service door blocks travel");
  dive.p.x = 240; dive.p.y = 160; sim.step({ x: 0, y: 0 }, 1 / 60);
  walk(shortcut.direction); assert.equal(dive.room, approach, "the pass opens the service shortcut");
  walk(opposite[shortcut.direction]); assert.equal(dive.room, relay, "the shortcut works in both directions");
}
let result;
{
  const base = createDiveSim(window.GAME).start(options), valid = Object.keys(base.floor.rooms).find((key) => key !== base.floor.key(base.floor.start.x, base.floor.start.y));
  for (const saved of [undefined, null, {}, "invalid", ["invalid", "__proto__", valid]]) {
    let ended;
    const sim = createDiveSim(window.GAME, { onEnd: (value) => { ended = value; } });
    const dive = sim.start({ ...options, discoveredRooms: saved });
    assert.equal(dive.floor.rooms[valid].seen, Array.isArray(saved));
    sim.end("dead");
    assert.ok(ended.discoveredRooms.every((key) => Object.hasOwn(dive.floor.rooms, key)), "invalid save data cannot introduce map rooms");
    assert.ok(ended.discoveredRooms.length <= Object.keys(dive.floor.rooms).length);
  }
}
const veteran = createDiveSim(window.GAME, { onEnd: (value) => { result = value; } });
const state = veteran.start({ ...options, maintenancePass: true });
assert.equal(state.exploration.hasPass, true);
assert.equal(reachable(state, state.exploration.gate.to), true);
assert.equal(state.floor.rooms[state.exploration.passRoom].explorationPickup, undefined);
assert.equal(state.floor.rooms[state.floor.shortcut.from].gates[state.floor.shortcut.direction], false, "secured pass keeps shortcut open on later dives");
veteran.end("dead"); assert.equal(result.exploration.maintenancePass, true);
{
  const sim = createDiveSim(window.GAME), dive = sim.start({ ...options, maintenancePass: true });
  const room = dive.floor.rooms["2,2"], start = dive.floor.start;
  room.props = []; room.cleared = true; dive.room = room; dive.enemies = []; dive.tide = 0.8;
  room.gates = { w: true }; start.gates = { e: true };
  dive.p.x = 45; dive.p.y = 160;
  sim.step({ x: 0, y: 0 }, 1 / 60);
  assert.equal(dive.p.x, 45, "the current does not pull toward the locked gate");
  assert.ok(dive.p.y < 160, "the current follows the open shortcut toward the exit");
  room.gates.w = false; start.gates.e = false; dive.p.x = 45; dive.p.y = 160;
  sim.step({ x: 0, y: 0 }, 1 / 60);
  assert.ok(dive.p.x < 45, "the current uses the shorter route when it opens");
  room.gates.w = true; room.gates.n = true; dive.p.x = 45; dive.p.y = 160;
  sim.step({ x: 0, y: 0 }, 1 / 60);
  assert.equal(dive.p.x, 45, "a trapped room has no exit current");
  assert.equal(dive.p.y, 160, "a trapped room has no exit current");
}
{
  const sim = createDiveSim(window.GAME), dive = sim.start(options);
  const startingRoom = dive.room;
  const direction = Object.keys(startingRoom.doors).find((dir) => {
    const [dx, dy] = step[dir];
    return dive.floor.rooms[dive.floor.key(startingRoom.x + dx, startingRoom.y + dy)].kind === "fight";
  });
  function walkThrough(dir, invulnerability = 100) {
    const previous = dive.room, [dx, dy] = step[dir];
    dive.p.x = dx < 0 ? 25 : dx > 0 ? 455 : 240;
    dive.p.y = dy < 0 ? 25 : dy > 0 ? 295 : 160;
    dive.p.inv = invulnerability; dive.p.kx = dive.p.ky = 0; dive.stop = 0;
    for (let i = 0; i < 25 && dive.room === previous; i++) sim.step({ x: dx, y: dy }, 1 / 60);
    assert.notEqual(dive.room, previous, "player can travel through an ordinary occupied room");
  }
  walkThrough(direction);
  const fightRoom = dive.room;
  assert.ok(dive.enemies.length >= 2);
  const defeated = dive.enemies.find((enemy) => enemy.type === "gull");
  const survivor = dive.enemies.find((enemy) => enemy.type === "crab");
  assert.ok(defeated && survivor, "fixture has both a gull and a crab");
  fightRoom.props = [];
  dive.p.x = 240; dive.p.y = 160; dive.p.fx = 0; dive.p.fy = -1; dive.p.inv = 100;
  Object.assign(defeated, { x: 240, y: 135, st: "rest", tm: 100 });
  Object.assign(survivor, { x: 350, y: 220, hp: 2, st: "rest", tm: 100 });
  for (let i = 0; i < 8; i++) { dive.stop = 0; sim.step({ x: 0, y: 0, swing: i === 0 }, 1 / 60); }
  assert.equal(defeated.dead, true, "attack defeats one enemy");
  assert.equal(dive.enemies.includes(defeated), false);
  walkThrough(opposite[direction]);
  assert.equal(dive.room, startingRoom);
  walkThrough(direction);
  assert.equal(dive.room, fightRoom);
  assert.equal(dive.enemies.includes(defeated), false, "defeated enemy does not respawn");
  assert.equal(dive.enemies.includes(survivor), true, "surviving enemy is restored");
  assert.equal(survivor.hp, 2, "damage remains when returning to the room");
  assert.equal(dive.enemies.length, 1, "no duplicate enemies are spawned");
  walkThrough(opposite[direction]);
  walkThrough(direction);
  assert.equal(dive.enemies.length, 1, "repeated visits do not duplicate survivors");
  walkThrough(opposite[direction]);
  const [entryX, entryY] = step[direction];
  Object.assign(survivor, { x: entryX < 0 ? 452 : entryX > 0 ? 28 : 240, y: entryY < 0 ? 292 : entryY > 0 ? 28 : 160, st: "lunge", tm: 100, lx: 0, ly: 0, kx: 0, ky: 0 });
  const health = dive.p.hp;
  walkThrough(direction, 0);
  sim.step({ x: 0, y: 0 }, 1 / 60);
  assert.equal(dive.p.hp, health, "a waiting enemy cannot hit on room entry");
  for (let i = 0; i < 35; i++) { survivor.x = dive.p.x; survivor.y = dive.p.y; sim.step({ x: 0, y: 0 }, 1 / 60); }
  assert.equal(dive.p.hp, health - 1, "entry protection expires and normal combat resumes");
  // A final kill and room transition can happen in the same simulation frame,
  // before the normal dead-enemy filter and room-clear logic run.
  survivor.dead = true; fightRoom.wantsChest = true; dive.settings.tide = "slack";
  const tideBeforeClear = dive.tide;
  const leave = opposite[direction], [dx, dy] = step[leave];
  dive.p.x = dx < 0 ? 3.1 : dx > 0 ? 476.9 : 240;
  dive.p.y = dy < 0 ? 3.1 : dy > 0 ? 316.9 : 160;
  dive.p.kx = dive.p.ky = 0; dive.stop = 0;
  sim.step({ x: dx, y: dy }, 1 / 60);
  assert.equal(dive.room, startingRoom);
  assert.deepEqual(fightRoom.residents, [], "a last enemy killed on the exit frame is not retained");
  assert.equal(fightRoom.cleared, true, "the room clears when its last enemy dies on the exit frame");
  const chest = fightRoom.chest;
  assert.ok(chest && !chest.opened, "the earned chest is left behind when exiting");
  assert.ok(dive.tide > tideBeforeClear, "slack tide advances when the room is cleared");
  const tideAfterClear = dive.tide;
  walkThrough(direction);
  assert.equal(dive.enemies.length, 0, "an empty survivor list does not respawn the encounter");
  sim.step({ x: 0, y: 0 }, 1 / 60);
  assert.equal(fightRoom.chest, chest, "returning preserves the chest");
  assert.equal(dive.tide, tideAfterClear, "revisiting does not clear the room a second time");
}
console.log("Stable exploration layout, reachable side path, unlock and extraction persistence verified across 1,000 nights.");
