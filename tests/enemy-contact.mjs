import assert from "node:assert/strict";
import { createDiveSim } from "../prototype/dive-sim.js";

globalThis.window = {};
await import("../prototype/data.js");
const G = window.GAME;
const options = { night: 1, seed: 1, hearts: 3, dmg: 1, cols: 4, rows: 3 };
const frame = { x: 0, y: 0 };

function contact(type, state, { timer = 10, inv = 0, dodgeFrame = 0, x = 230 } = {}) {
  const sim = createDiveSim(G), s = sim.start(options);
  s.p.x = 240; s.p.y = 160; s.p.inv = inv; s.p.dodgeFrame = dodgeFrame;
  s.enemies.push({ type, x, y: 160, r: 10, hp: 10, max: 10, st: state, tm: timer, ang: 0, flash: 0, kx: 0, ky: 0, lx: 1, ly: 0 });
  sim.step(frame, 1 / 60);
  return s.p.hp;
}

for (const type of ["crab", "gull"]) {
  for (const state of ["walk", "wind", "rest"]) assert.equal(contact(type, state), 3, `${type} ${state} is a safe opening`);
  assert.equal(contact(type, "lunge"), 2, `${type} lunge damages on contact`);
  assert.equal(contact(type, "lunge", { x: 221 }), 2, `${type} collides at its updated position`);
  assert.equal(contact(type, "wind", { timer: 0 }), 3, `${type} wind-up remains safe until the lunge moves`);
  assert.equal(contact(type, "lunge", { timer: 0 }), 2, `${type} final lunge movement remains dangerous`);
  assert.equal(contact(type, "lunge", { inv: 1 }), 3, `${type} respects damage invulnerability`);
  assert.equal(contact(type, "lunge", { dodgeFrame: 2 }), 3, `${type} respects dodge invulnerability`);
}
assert.equal(contact("crab", "sidestep"), 3, "crab sidestep is telegraph, not damage");
assert.equal(contact("floss", "walk"), 2, "floss retains its existing contact damage");
assert.equal(contact("boss", "walk"), 2, "boss retains its existing contact damage");
for (const type of ["crab", "gull"]) {
  const sim = createDiveSim(G), s = sim.start(options);
  s.room.doors.e = true;
  s.room.props = [];
  s.p.x = 470; s.p.y = 160; s.p.inv = 10;
  const enemy = { type, x: 440, y: 160, r: 10, hp: 10, max: 10, st: "lunge", tm: 10, ang: 0, flash: 0, kx: 0, ky: 0, lx: 1, ly: 0 };
  s.enemies.push(enemy);
  for (let i = 0; i < 15; i++) sim.step(frame, 1 / 60);
  assert.ok(enemy.x <= 454, `${type} remains inside its room when lunging toward an open door`);
}
console.log("Enemy wind-up, lunge, recovery and invulnerability contact checks passed.");
