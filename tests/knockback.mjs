import assert from "node:assert/strict";
import { createDiveSim } from "../prototype/dive-sim.js";

globalThis.window = {};
await import("../prototype/data.js");
const options = { night: 1, seed: 1, hearts: 3, dmg: 1, cols: 4, rows: 3 };

function strike(kind, sourceX, { dodgeFrame = 0 } = {}) {
  const sim = createDiveSim(window.GAME), state = sim.start(options);
  Object.assign(state.p, { x: 240, y: 160, dodgeFrame });
  if (kind === "crab") state.enemies.push({ type: "crab", x: sourceX, y: 160, r: 10, hp: 10, max: 10, st: "lunge", tm: 10, ang: 0, flash: 0, kx: 0, ky: 0, lx: 0, ly: 0 });
  if (kind === "cup") state.cup = { x: sourceX, y: 160, angle: 0, stalled: false, stallFrames: 0 };
  if (kind === "shot") state.shots.push({ x: sourceX, y: 160, vx: 0, vy: 0, r: 5, life: 4 });
  sim.step({ x: 0, y: 0 }, 1 / 60);
  return state.p;
}

for (const kind of ["crab", "cup", "shot"]) {
  const offset = kind === "cup" ? 25 : 10;
  for (const sign of [-1, 1]) {
    const player = strike(kind, 240 + sign * offset);
    assert.equal(player.hp, 2, `${kind} damages on contact`);
    assert.equal(player.kx, -sign * 240, `${kind} pushes the player away from its source`);
    assert.equal(player.ky, 0, `${kind} horizontal impact has no vertical knockback`);
  }
  const samePoint = strike(kind, 240);
  assert.equal(samePoint.hp, 2, `${kind} can hit at zero distance`);
  assert.ok(Number.isFinite(samePoint.kx) && Number.isFinite(samePoint.ky), `${kind} zero distance remains finite`);
  assert.equal(samePoint.kx, 0, `${kind} zero distance has no arbitrary horizontal direction`);
  assert.equal(samePoint.ky, 0, `${kind} zero distance has no arbitrary vertical direction`);
  const dodging = strike(kind, 240 - offset, { dodgeFrame: 2 });
  assert.equal(dodging.hp, 3, `${kind} respects dodge immunity`);
  assert.equal(dodging.kx, 0, `${kind} applies no knockback during dodge immunity`);
}
console.log("Enemy, cup and projectile knockback directions and dodge immunity passed.");
