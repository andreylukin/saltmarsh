import assert from "node:assert/strict";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import * as THREE from "three";
import { chromium } from "playwright";
import { createServer } from "vite";

const dir = await mkdtemp(join(tmpdir(), "saltmarsh-framing-"));
const server = await createServer({ server: { host: "127.0.0.1", port: 0 }, logLevel: "error" });
await server.listen();
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
try {
  const page = await browser.newPage();
  const errors = []; page.on("pageerror", (error) => errors.push(error.message));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.fulfill({ status: 200, body: "" }));
  for (const [label, width, height] of [["wide", 1600, 900], ["standard", 1200, 964], ["narrow", 390, 844]]) {
    await page.setViewportSize({ width, height });
    await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?lookdev`);
    await page.waitForFunction(() => window.DIVE && window.DIVE_PROJECT_POINTER);
    await page.evaluate(() => {
      document.getElementById("modal").hidden = true;
      document.getElementById("dive").hidden = false;
      window.DIVE.start({ night: 1, hearts: 3, dmg: 1, cols: 4, rows: 3, onHud() {}, onEnd() {}, onBag() {}, onLifeboat() {} });
      window.DIVE.S.enemies.length = 0;
      window.DIVE.S.room.doors = { n: true, e: true, s: true, w: true };
      window.DIVE.pause(true);
    });
    await page.waitForSelector('canvas.dive3d[data-lookdev-ready="true"]');
    await page.waitForTimeout(200);
    const view = await page.locator("canvas.dive3d").boundingBox();
    const aspect = view.width / view.height;
    const halfHeight = aspect >= 1.5 ? 160 : 240 / aspect;
    const camera = new THREE.OrthographicCamera(-halfHeight * aspect, halfHeight * aspect, halfHeight, -halfHeight, 1, 1200);
    camera.position.set(240, 530, 503); camera.lookAt(240, 40, 160); camera.updateMatrixWorld(); camera.updateProjectionMatrix();
    // The far upper edge of the existing stall GLB after its lookdev transform.
    assert.ok(new THREE.Vector3(75, 73.5, -4.25).project(camera).y < 1, `${label} stall roof stays in frame`);
    if (label === "standard") assert.ok(Math.abs(aspect - 1.5) < 0.01, "standard viewport is approximately 3:2");
    for (const [x, z] of [[240, 16], [464, 160], [240, 304], [16, 160]]) {
      const projected = new THREE.Vector3(x, 0, z).project(camera);
      assert.ok(Math.abs(projected.x) < 1 && Math.abs(projected.y) < 1, `${label} exit (${x}, ${z}) remains in frame`);
      const pointer = await page.evaluate(({ x, y }) => window.DIVE_PROJECT_POINTER(x, y), {
        x: view.x + (projected.x + 1) * view.width / 2,
        y: view.y + (1 - projected.y) * view.height / 2,
      });
      assert.ok(Math.hypot(pointer.x - x, pointer.y - z) < 0.5, `${label} pointer maps to (${x}, ${z}), got ${JSON.stringify(pointer)}`);
    }
    const image = join(dir, `${label}.png`);
    await page.locator("#dive").screenshot({ path: image });
    console.log(`${label}: ${view.width}x${view.height}; ${image}`);
  }
  assert.deepEqual(errors, []);
  console.log("Lookdev exits and pointer projection verified.");
} finally {
  await browser.close();
  await server.close();
}
