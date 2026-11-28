import assert from "node:assert/strict";
import * as THREE from "three";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";
import { createServer } from "vite";
import { createFairPropVisual } from "../prototype/fair-props.js";

for (const name of ["stall", "barrel", "bench", "crate", "chest"]) {
  const visual = createFairPropVisual({ name, x: 30, y: 40, w: 48, h: 24, opened: false });
  const seen = new Set();
  visual.group.traverse((node) => {
    if (!node.isMesh) return;
    assert.equal(node.material.type, "MeshStandardMaterial");
    assert.ok(node.material.roughness >= 0.65, `${name} should not appear like glossy plastic`);
    assert.notEqual(node.material.color.getHex(), 0xd36c80, "pink placeholder paint should be absent");
    seen.add(node.material);
  });
  let disposed = 0;
  seen.forEach((material) => material.addEventListener("dispose", () => disposed++));
  visual.dispose();
  assert.equal(disposed, seen.size);
}

const server = await createServer({ server: { host: "127.0.0.1", port: 0 }, logLevel: "error" });
await server.listen();
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
  const errors = []; page.on("pageerror", (error) => errors.push(error.message));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.fulfill({ status: 200, body: "" }));
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?lookdev`);
  await page.waitForFunction(() => window.DIVE);
  await page.evaluate(() => {
    document.getElementById("modal").hidden = true;
    document.getElementById("dive").hidden = false;
    window.DIVE.start({ night: 1, hearts: 3, dmg: 1, cols: 4, rows: 3, onHud() {}, onEnd() {}, onBag() {}, onLifeboat() {} });
    window.DIVE.S.room.props = [
      { name: "stall", x: 55, y: 70, w: 64, h: 34 },
      { name: "barrel", x: 160, y: 120, w: 28, h: 28 },
      { name: "bench", x: 255, y: 110, w: 64, h: 20 },
      { name: "crate", x: 370, y: 165, w: 30, h: 26 },
    ];
    window.DIVE.S.room.chest = { x: 250, y: 210, opened: false };
    window.DIVE.pause(true);
  });
  await page.waitForFunction(() => document.querySelector("canvas.dive3d")?.dataset.lookdevReady === "true");
  const dir = await mkdtemp(join(tmpdir(), "saltmarsh-prop-review-"));
  const screenshot = join(dir, "context.png");
  await page.locator("#dive").screenshot({ path: screenshot });
  assert.deepEqual(errors, []);
  console.log(`Fair prop material and disposal checks passed; in-game review: ${screenshot}`);
} finally {
  await browser.close();
  await server.close();
}
