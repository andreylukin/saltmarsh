import assert from "node:assert/strict";
import { createDiveSim } from "../prototype/dive-sim.js";

globalThis.window = {};
await import("../prototype/data.js");
const G = window.GAME;
const options = { night: 2, seed: 123, hearts: 3, dmg: 1, cols: 4, rows: 3 };

function run(seed) {
  const sounds = [], ends = [];
  const sim = createDiveSim(G, { onSound: (sound) => sounds.push(sound), onEnd: (end) => ends.push(end) });
  const state = sim.start({ ...options, seed });
  // A chest and enemies exercise both gameplay and cosmetic randomness.
  state.room.chest = { x: state.p.x, y: state.p.y, opened: false };
  for (let i = 0; i < 120; i++) sim.step({ x: 0, y: 0, swing: i === 0, dash: i === 30 }, 1 / 60);
  sim.end("swept");
  return { state: JSON.parse(JSON.stringify(state)), sounds, ends };
}

assert.deepEqual(run(123), run(123), "same seed and inputs must replay identically");
assert.notDeepEqual(run(123).state.rngState, run(456).state.rngState, "different seeds use different streams");
const sim = createDiveSim(G);
const state = sim.start(options);
const x = state.p.x;
sim.step({ x: 1, y: 0 }, 1 / 60);
assert.ok(state.p.x > x, "movement advances in a simulation step");
state.paused = true;
const pausedX = state.p.x;
sim.step({ x: 1, y: 0 }, 1 / 60);
assert.equal(state.p.x, pausedX, "paused simulation does not advance");

const combat = createDiveSim(G), fight = combat.start(options);
fight.p.x = 240; fight.p.y = 160;
fight.enemies.push({ type: "crab", x: 240, y: 130, r: 10, hp: 10, max: 10, st: "rest", tm: 100, ang: 0, flash: 0, kx: 0, ky: 0 });
const enemy = fight.enemies[0];
function combatStep(intent = {}) { fight.stop = 0; combat.step({ x: 0, y: 0, ...intent }, 1 / 60); }
combatStep({ swing: true });
for (let i = 0; i < 4; i++) combatStep();
assert.equal(enemy.hp, 10, "light attack has five startup frames");
combatStep();
assert.equal(enemy.hp, 9, "first active frame deals damage");
combatStep(); combatStep();
assert.equal(enemy.hp, 9, "one attack hits each target only once");
combatStep({ swing: true });
combatStep(); combatStep();
assert.equal(fight.p.attack.chain, 0);
combatStep();
assert.equal(fight.p.attack.chain, 1, "buffered attack cancels on the fourth recovery frame");
for (let i = 0; i < 9; i++) combatStep();
combatStep({ swing: true });
combatStep(); combatStep();
assert.equal(fight.p.attack.chain, 2, "second attack chains into the finisher");

function dodgeDamage(frame) {
  const sim = createDiveSim(G), s = sim.start(options);
  s.p.x = 240; s.p.y = 160; s.p.fx = 1; s.p.fy = 0;
  for (let i = 1; i <= frame; i++) {
    if (i === frame) s.shots.push({ x: s.p.x + 4.5, y: s.p.y, vx: 0, vy: 0, r: 5, life: 1 });
    sim.step({ x: 1, y: 0, dash: i === 1 }, 1 / 60);
  }
  return s.p.hp;
}
assert.equal(dodgeDamage(1), 2, "dodge startup is vulnerable");
assert.equal(dodgeDamage(2), 3, "dodge invulnerability begins on frame 2");
assert.equal(dodgeDamage(12), 3, "dodge invulnerability includes frame 12");
assert.equal(dodgeDamage(13), 2, "dodge recovery is vulnerable");
const cancel = createDiveSim(G), c = cancel.start(options);
cancel.step({ x: 0, y: 0, swing: true }, 1 / 60);
cancel.step({ x: 0, y: 0, dash: true }, 1 / 60);
assert.equal(c.p.dodgeFrame, 0, "dodge cannot cancel attack startup");
for (let i = 0; i < 7; i++) cancel.step({ x: 0, y: 0 }, 1 / 60);
assert.equal(c.p.dodgeFrame, 2, "buffered dodge cancels at the first recovery frame");

function charged(frames) {
  const sounds = [], sim = createDiveSim(G, { onSound: (sound) => sounds.push(sound) }), s = sim.start(options);
  for (let i = 0; i < frames; i++) sim.step({ x: 0, y: 0, attackPressed: i === 0, attackHeld: true }, 1 / 60);
  const tier = s.p.chargeTier;
  sim.step({ x: 0, y: 0, attackHeld: false }, 1 / 60);
  return { sim, s, tier, sounds };
}
assert.equal(charged(19).s.p.attack.heavy, undefined, "release before tier one performs a light attack");
const tier1 = charged(20), tier2 = charged(45);
assert.equal(tier1.tier, 1);
assert.equal(tier1.s.p.attack.tier, 1);
assert.deepEqual(tier1.sounds, ["charge1", "swing"]);
assert.equal(tier2.tier, 2);
assert.equal(tier2.s.p.attack.tier, 2);
assert.deepEqual(tier2.sounds, ["charge1", "charge2", "swing"]);
const target = { type: "crab", x: tier2.s.p.x, y: tier2.s.p.y - 30, r: 10, hp: 10, max: 10, st: "wind", tm: 10, ang: 0, flash: 0, kx: 0, ky: 0 };
tier2.s.enemies.push(target);
for (let i = 0; i < 8; i++) tier2.sim.step({ x: 0, y: 0 }, 1 / 60);
assert.equal(target.hp, 7, "tier two heavy deals three times base damage");
assert.equal(target.st, "rest", "heavy interrupts and stuns an enemy");
const crabSounds = [], crabSim = createDiveSim(G, { onSound: (name) => crabSounds.push(name) }), crabState = crabSim.start(options);
crabState.p.x = 240; crabState.p.y = 160;
const crab = { type: "crab", x: 200, y: 160, r: 10, hp: 3, max: 3, st: "walk", tm: 0, ang: 0, flash: 0, kx: 0, ky: 0 };
crabState.enemies.push(crab);
for (let i = 0; i < 100 && !crabSounds.includes("snap"); i++) crabSim.step({ x: 0, y: 0 }, 1 / 60);
assert.deepEqual(crabSounds.filter((sound) => sound === "crabStep" || sound === "snap"), ["crabStep", "crabStep", "snap"], "crab clicks for two sidesteps before charging");
const gullSounds = [], gullSim = createDiveSim(G, { onSound: (name) => gullSounds.push(name) }), gullState = gullSim.start(options);
gullState.p.x = 240; gullState.p.y = 160;
const gull = { type: "gull", x: 320, y: 160, r: 8, hp: 1, max: 1, st: "walk", tm: 10, ang: 0, flash: 0, kx: 0, ky: 0 };
gullState.enemies.push(gull);
gullSim.step({ x: 0, y: 0 }, 1 / 60);
assert.ok(gull.ang < 0, "gull circles anticlockwise");
gull.tm = 0;
gullSim.step({ x: 0, y: 0 }, 1 / 60);
assert.equal(gull.st, "wind");
assert.ok(gullSounds.includes("caw"), "gull shrieks before diving");
const wetSim = createDiveSim(G), wetState = wetSim.start(options);
wetState.p.x = 240; wetState.p.y = 160; wetState.tide = 0.75;
const floss = { type: "floss", x: 30, y: 160, r: 10, hp: 2, max: 2, st: "rest", tm: 10, ang: 0, flash: 0, kx: 0, ky: 0 };
wetState.enemies.push(floss);
wetState.shots.push({ x: 30, y: 100, vx: 0, vy: 0, r: 5, life: 4, kind: "sugar" }, { x: 30, y: 110, vx: 0, vy: 0, r: 5, life: 4 });
for (let i = 0; i < 61; i++) wetSim.step({ x: 0, y: 0 }, 1 / 60);
assert.equal(floss.hp, 1, "water damages floss over time");
assert.equal(floss.wet, true);
assert.equal(wetState.shots.length, 1, "water dissolves sugar but not other projectiles");
function flossMovement(tide) {
  const sim = createDiveSim(G), state = sim.start(options);
  state.p.x = 240; state.p.y = 160; state.tide = tide;
  const e = { type: "floss", x: 30, y: 160, r: 10, hp: 2, st: "walk", tm: 10, ang: 0, flash: 0, kx: 0, ky: 0 };
  state.enemies.push(e); sim.step({ x: 0, y: 0 }, 1 / 60);
  return Math.hypot(e.x - 30, e.y - 160);
}
assert.ok(flossMovement(0.75) < flossMovement(0) * 0.6, "wet floss moves at half speed");
function waterTraversal(tide, dash = false) {
  const sim = createDiveSim(G), state = sim.start(options);
  state.p.x = 30; state.p.y = 160; state.tide = tide;
  sim.step({ x: 0, y: dash ? 1 : 0, dash }, 1 / 60);
  return { distance: state.p.y - 160, stage: state.tideStage, wet: state.p.inWater };
}
const dryRoll = waterTraversal(0, true), shallowRoll = waterTraversal(0.5, true);
assert.equal(shallowRoll.stage, 1);
assert.equal(shallowRoll.wet, true);
assert.ok(Math.abs(shallowRoll.distance / dryRoll.distance - 0.85) < 1e-9, "shallow water slows dodge movement by 15%");
const rising = waterTraversal(0.75), deep = waterTraversal(0.9);
assert.equal(rising.stage, 2);
assert.equal(deep.stage, 3);
assert.ok(deep.distance > rising.distance && rising.distance > 0, "deeper water pulls harder toward the gate");
const flowSim = createDiveSim(G), flowState = flowSim.start(options);
const room = Object.values(flowState.floor.rooms).find((candidate) => candidate.depth === 1);
const steps = { n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0] };
const exit = Object.keys(room.doors).find((dir) => { const [dx, dy] = steps[dir]; return flowState.floor.rooms[flowState.floor.key(room.x + dx, room.y + dy)].depth === 0; });
room.props = []; flowState.room = room; flowState.p.x = 240; flowState.p.y = 30; flowState.tide = 0.75;
flowSim.step({ x: 0, y: 0 }, 1 / 60);
assert.ok(Math.abs(flowState.p.x - 240 - steps[exit][0] * 16 / 60) < 1e-9 && Math.abs(flowState.p.y - 30 - steps[exit][1] * 16 / 60) < 1e-9, "current points toward the shallower exit");
const bossSounds = [], bossSim = createDiveSim(G, { onSound: (name) => bossSounds.push(name) }), bossState = bossSim.start(options);
bossState.p.x = 100; bossState.p.y = 160;
const boss = { type: "boss", x: 350, y: 160, r: 22, hp: 18, max: 18, st: "walk", tm: 0, ang: 0, flash: 0, kx: 0, ky: 0 };
bossState.enemies.push(boss);
for (let i = 0; i < 60 && !bossSounds.includes("puff"); i++) bossSim.step({ x: 0, y: 0 }, 1 / 60);
assert.deepEqual(bossSounds.filter((sound) => sound === "crabStep" || sound === "puff"), ["crabStep", "crabStep", "crabStep", "puff"], "Tilly clicks three times before spraying");
boss.hp = 9; bossSim.step({ x: 0, y: 0 }, 1 / 60);
assert.equal(boss.phase, 2);
assert.ok(bossState.cup && bossState.cup.angle > 0, "phase two leaves a rotating cup");
boss.x = 420; boss.y = 250; bossState.shots = [];
bossState.p.x = bossState.cup.x + 25; bossState.p.y = bossState.cup.y; bossState.p.inv = 0;
bossSim.step({ x: 0, y: 0 }, 1 / 60);
assert.equal(bossState.p.hp, 2, "spinning cup damages the player on contact");
bossState.stop = 0; boss.st = "rest"; boss.tm = 100;
bossState.p.x = bossState.cup.leverX - 25; bossState.p.y = bossState.cup.leverY;
bossState.p.fx = 1; bossState.p.fy = 0; bossState.p.inv = 10; bossState.p.kx = bossState.p.ky = 0;
for (let i = 0; i < 6; i++) bossSim.step({ x: 0, y: 0, swing: i === 0 }, 1 / 60);
assert.equal(bossState.cup.stalled, true, "hitting the lever stalls the cup");
assert.ok(bossSounds.includes("brake"));
const stalledAngle = bossState.cup.angle, health = bossState.p.hp;
bossState.p.x = bossState.cup.x; bossState.p.y = bossState.cup.y; bossState.p.inv = 0;
bossSim.step({ x: 0, y: 0 }, 1 / 60);
assert.equal(bossState.p.hp, health, "stalled cup does not damage the player");
assert.equal(bossState.cup.angle, stalledAngle, "stalled cup does not rotate");
bossState.p.x = 100; bossState.p.y = 160;
while (bossState.cup.stallFrames > 0) bossSim.step({ x: 0, y: 0 }, 1 / 60);
bossSim.step({ x: 0, y: 0 }, 1 / 60);
assert.equal(bossState.cup.stalled, false, "cup restarts after the stall expires");
assert.notEqual(bossState.cup.angle, stalledAngle);
const missSim = createDiveSim(G), missState = missSim.start(options);
missState.p.x = 200; missState.p.y = 160; missState.p.fx = -1; missState.p.fy = 0;
missState.cup = { x: 260, y: 160, angle: 0, stalled: false, stallFrames: 0, leverX: 225, leverY: 160 };
for (let i = 0; i < 6; i++) missSim.step({ x: 0, y: 0, swing: i === 0 }, 1 / 60);
assert.equal(missState.cup.stalled, false, "swinging away from the lever does not stall the cup");
console.log("dive simulation deterministic replay passed");
