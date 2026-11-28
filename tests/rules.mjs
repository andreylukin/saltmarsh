import assert from "node:assert/strict";
import { unpackBag } from "../prototype/bag-rules.js";
import { createMarketSim } from "../prototype/market-sim.js";

globalThis.window = {};
await import("../prototype/data.js");
await import("../prototype/world.js");
const { GAME: game, WORLD: world } = window;

assert.deepEqual(unpackBag(["key", "glass", "shell", "coin", "apple", null], 3, game.ITEMS), {
  found: [{ key: "key", salted: false }, { key: "shell", salted: false }, { key: "coin", salted: false }, { key: "apple", salted: false }],
  lost: ["Sea Glass"]
});
assert.deepEqual(unpackBag(["shell", "glass", null, "coin"], 2, game.ITEMS).found, [
  { key: "shell", salted: false }, { key: "glass", salted: true }, { key: "coin", salted: false }
]);
assert.equal(unpackBag([null, "key", "glass", null], 2, game.ITEMS).lost.length, 0, "rust does not wrap to the next row");
assert.equal(unpackBag(["key", "glass", "kettle"], 3, game.ITEMS).lost.length, 0, "a kettle protects an adjacent item from rust");
assert.equal(unpackBag(["key", "glass", null, null, "kettle", null], 3, game.ITEMS).lost.length, 0, "protection also works vertically");
assert.deepEqual(unpackBag(["kettle", "key", "glass", null], 2, game.ITEMS).lost, [], "rust still cannot wrap rows");
assert.deepEqual(unpackBag(["kettle", null, "key", "glass"], 2, game.ITEMS).lost, ["Sea Glass"], "kettle protection does not extend diagonally");

function rng(seed) { return () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; }; }
const market = createMarketSim(game, world);
function replay(seed) { const r = rng(seed), state = market.init(r); for (let i = 0; i < 20; i++) market.newDay(state, r); return state; }
assert.deepEqual(replay(42), replay(42), "market replay is deterministic with the same random stream");
assert.notDeepEqual(replay(42), replay(43));
const m = market.init(rng(10)), meta = { market: m, money: 1000, stock: [{ key: "glass", salted: false }, { key: "glass", salted: true }] };
const before = m.prices.glass, sale = market.sellOne(meta, "glass");
assert.equal(sale, Math.max(1, Math.round(before * 0.95 * 1.25)));
assert.equal(meta.stock[0].salted, false, "salted stock sells first");
assert.equal(m.prices.glass, Math.max(Math.ceil(game.ITEMS.glass.value * 0.2), Math.round(before * 0.95)));
const purchasePrice = market.buyCost(m, "glass"), money = meta.money;
assert.equal(market.buyOne(meta, "glass"), purchasePrice);
assert.equal(meta.money, money - purchasePrice);
assert.equal(meta.stock.at(-1).salted, false);
console.log("bag and market rules passed");
