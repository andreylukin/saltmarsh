import assert from "node:assert/strict";
import { createShopSim } from "../prototype/shop-sim.js";

globalThis.window = {};
await import("../prototype/data.js");
const rules = createShopSim(window.GAME);
const persona = { likes: ["coin"], gen: 1, patience: 2, weak: "story", hates: "pressure" };
const wares = rules.prepareWares([{ key: "glass", salted: false }, { key: "coin", salted: true }], { glass: [{ price: 9, mood: "happy" }, { price: 15, mood: "angry" }] });
assert.equal(wares[0].key, "coin", "more valuable wares appear first");
assert.equal(wares[1].price, 9, "only successful price history sets the starting price");
assert.equal(rules.basePrice(wares[0]), 28, "salt increases base value");

const item = { key: "coin", price: 25, salted: false };
const create = () => rules.customer(persona, [item], () => 0.5);
assert.deepEqual(create(), create(), "identical random streams yield identical reactions");
const c = create();
assert.equal(c.mood, "hesitant");
assert.equal(c.offer, 17);
assert.deepEqual(rules.respond(c, null, "story"), { outcome: "counter", reaction: "happy" });
assert.equal(c.bonus, 0.12);
assert.equal(c.patience, 3);
rules.respond(c, null, "story");
assert.equal(c.bonus, 0.12, "repeating a tactic does not award the bonus again");
assert.equal(c.patience, 3);
assert.equal(rules.respond(c, 24, null).outcome, "accept", "bonus raises the accepted price");
const unhappy = create();
assert.equal(rules.respond(unhappy, 100, "pressure").outcome, "leave", "a hated tactic and high counter exhaust patience");
assert.equal(unhappy.bonus, -0.05);
console.log("shop rules passed");
