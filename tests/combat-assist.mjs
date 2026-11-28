import assert from "node:assert/strict";
import { combatAssist } from "../prototype/combat-assist.js";

const player = { x: 0, y: 0, fx: 1, fy: 0 };
const settings = { autoAttack: true, aimAssist: "off" };
const enemies = [{ x: 20, y: 10, r: 5 }, { x: 35, y: 0, r: 5 }, { x: -20, y: 0, r: 5 }];
const off = combatAssist(player, enemies, null, settings);
assert.equal(off.attack, true);
assert.deepEqual(off.aim, { x: 1, y: 0 });
const snap = combatAssist(player, enemies, null, { ...settings, aimAssist: "snap" });
assert.ok(Math.abs(snap.aim.y - 1 / Math.sqrt(5)) < 1e-9, "snap aims at the nearest eligible enemy");
const gentle = combatAssist(player, enemies, null, { ...settings, aimAssist: "gentle" });
assert.ok(gentle.aim.y > 0 && gentle.aim.y < snap.aim.y, "gentle aim only adjusts partway");
assert.equal(combatAssist(player, [{ x: -20, y: 0, r: 5 }], null, settings).attack, false, "behind the player is outside the attack arc");
assert.equal(combatAssist(player, [{ x: 40, y: 0, r: 5 }], null, settings).attack, false, "out of reach does not trigger");
assert.equal(combatAssist(player, [{ x: 10, y: 0, r: 5, dead: true }], null, settings).attack, false, "dead enemies are ignored");
assert.equal(combatAssist(player, enemies, null, { ...settings, autoAttack: false }).attack, false);
console.log("combat assist targeting: ok");
