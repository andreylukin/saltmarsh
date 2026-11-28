import assert from "node:assert/strict";
import { createServer } from "vite";
import { chromium } from "playwright";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const server = await createServer({ server: { host: "127.0.0.1", port: 0 }, logLevel: "error" });
await server.listen();
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
  const errors = []; page.on("pageerror", (e) => errors.push(e.message));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ status: 200, body: "" }));
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?lookdev`);
  await page.waitForFunction(() => window.DIVE && window.DIVE_PROJECT_POINTER);
  await page.evaluate(() => {
    document.getElementById("modal").hidden = true;
    document.getElementById("dive").hidden = false;
    window.DIVE.start({ night: 1, hearts: 3, dmg: 1, cols: 4, rows: 3, onHud() {}, onEnd() {}, onBag() {}, onLifeboat() {} });
    window.DIVE.S.enemies.push({ type: "crab", x: 250, y: 150, r: 18, hp: 3, max: 3, st: "walk", lx: 0, ly: 1 });
    window.DIVE.pause(true);
  });
  await page.waitForSelector('canvas.dive3d[data-lookdev-ready="true"]', { timeout: 30000 });
  await page.waitForSelector('canvas.dive3d[data-salvager-ready="true"]', { timeout: 30000 });
  await page.waitForTimeout(200);
  const stage = await page.locator("#dive .stage").boundingBox();
  assert.ok(stage.width >= 1190 && stage.height >= 650, "dive fills the viewport");
  const output = await mkdtemp(join(tmpdir(), "saltmarsh-lookdev-"));
  await page.locator("#dive").screenshot({ path: join(output, "benchmark.png") });
  assert.deepEqual(errors, []);
  console.log("lookdev assets loaded in the 3D dive: ok");
} finally { await browser.close(); await server.close(); }
