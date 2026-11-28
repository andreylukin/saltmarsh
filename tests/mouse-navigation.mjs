import assert from "node:assert/strict";
import { routeTo, followRoute, directionTo, enemyAt } from "../prototype/mouse-navigation.js";

const state = { p: { x: 80, y: 160, r: 8, fx: 1, fy: 0 }, enemies: [], room: { kind: "fight", doors: {}, props: [{ x: 180, y: 100, w: 40, h: 120 }] } };
const path = routeTo(state, { x: 300, y: 160 });
assert.ok(path.length && path.at(-1).x > 290, "route reaches the other side of a prop");
assert.ok(path.some((p) => p.y <= 92 || p.y >= 228), "route goes around the expanded obstacle");
for (const p of path) assert.ok(!(p.x > 172 && p.x < 228 && p.y > 92 && p.y < 228), "route stays clear of the player's collision box");
assert.deepEqual(directionTo(state.p, { x: 80, y: 260 }), { x: 0, y: 1 });
assert.ok(followRoute(state.p, path).x > 0);
const crab = { x: 100, y: 100, r: 10 };
assert.equal(enemyAt([crab], { x: 104, y: 100 }), crab);
assert.equal(enemyAt([{ ...crab, dead: true }], { x: 104, y: 100 }), null);
const gate = { p: { x: 240, y: 270, r: 8 }, enemies: [], room: { kind: "gate", doors: {}, props: [] } };
assert.deepEqual(routeTo(gate, { x: 240, y: 320 }).at(-1), { x: 240, y: 320 }, "gate exit is reachable");
console.log("mouse navigation around props and to exits: ok");
