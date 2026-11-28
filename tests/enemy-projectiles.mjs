import assert from "node:assert/strict";
import { createDiveSim } from "../prototype/dive-sim.js";
import { createServer } from "vite";
import { chromium } from "playwright";

globalThis.window = {};
await import("../prototype/data.js");
const game = window.GAME;
const options = { night: 1, seed: 1, hearts: 3, dmg: 1, cols: 4, rows: 3 };
const frame = { x: 0, y: 0 };

function fire({ props = [], shot, player = { x: 220, y: 160 } }) {
  const sim = createDiveSim(game), s = sim.start(options);
  Object.assign(s.p, player);
  s.room.props = props;
  s.shots.push({ x: 207, y: 160, vx: 300, vy: 0, r: 5, life: 4, ...shot });
  sim.step(frame, 1 / 60);
  return s;
}

for (const kind of [undefined, "sugar"]) {
  const shot = { kind };
  const blocked = fire({ props: [{ x: 210, y: 140, w: 2, h: 40, name: "crate" }], shot });
  assert.equal(blocked.p.hp, 3, "solid scenery protects the player");
  assert.equal(blocked.shots.length, 0, "projectile stops at solid scenery");
  assert.equal(fire({ shot }).p.hp, 2, "a projectile in open space still hits");
}
const wall = fire({ shot: { x: 4, y: 60, vx: 0, vy: 0 }, player: { x: 240, y: 160 } });
assert.equal(wall.shots.length, 0, "walls still stop projectiles");

// Both visual modes drive the same dive simulation; exercise each through its
// ordinary public entry point as well as the deterministic rules above.
const server = await createServer({ server: { host: "127.0.0.1", port: 0 }, logLevel: "error" });
await server.listen();
const browser = await chromium.launch();
try {
  for (const mode of ["?2d", "?lookdev"]) {
    const page = await browser.newPage();
    await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.fulfill({ status: 200, body: "" }));
    await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/${mode}`);
    await page.waitForFunction(() => window.DIVE);
    await page.evaluate((o) => {
      window.DIVE.start({ ...o, onHud() {}, onEnd() {}, onBag() {}, onLifeboat() {} });
      const s = window.DIVE.S;
      Object.assign(s.p, { x: 220, y: 160 });
      s.room.props = [{ x: 210, y: 140, w: 2, h: 40, name: "crate" }];
      s.shots.push({ x: 207, y: 160, vx: 300, vy: 0, r: 5, life: 4 });
    }, options);
    await page.waitForFunction(() => window.DIVE.S.shots.length === 0);
    assert.equal(await page.evaluate(() => window.DIVE.S.p.hp), 3, `${mode} respects scenery cover`);
    await page.close();
  }
} finally {
  await browser.close();
  await server.close();
}
console.log("Enemy projectiles respect solid scenery and walls in both visual modes.");
