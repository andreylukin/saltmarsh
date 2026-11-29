import assert from "node:assert/strict";
import * as THREE from "three";
import { chromium } from "playwright";
import { createServer } from "vite";

const server = await createServer({ server: { host: "127.0.0.1", port: 0 }, logLevel: "error" });
await server.listen();
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = []; page.on("pageerror", (error) => errors.push(error.message));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.fulfill({ status: 200, body: "" }));
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?coast&lookdev&adult`);
  await page.getByRole("button", { name: "Play coastal expedition" }).click();
  await page.waitForFunction(() => window.DIVE?.S?.coast && window.DIVE_PROJECT_POINTER);
  await page.waitForTimeout(300);
  for (const [width, height] of [[1280, 800], [1600, 900]]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(150);
    const rect = await page.locator("canvas.dive3d").boundingBox();
    const player = await page.evaluate(() => ({ x: window.DIVE.S.p.x, y: window.DIVE.S.p.y }));
    const aspect = rect.width / rect.height, halfHeight = aspect >= 1.5 ? 160 : 240 / aspect;
    const camera = new THREE.OrthographicCamera(-halfHeight * aspect, halfHeight * aspect, halfHeight, -halfHeight, 1, 1200);
    camera.zoom = 1.4;
    const margin = Math.min(240, (camera.right - camera.left) / (2 * camera.zoom));
    const cx = THREE.MathUtils.clamp(player.x, margin, 480 - margin), cz = THREE.MathUtils.clamp(player.y, 100, 220);
    camera.position.set(cx + 197, 530, cz + 281); camera.lookAt(cx, 40, cz);
    camera.updateMatrixWorld(); camera.updateProjectionMatrix();
    const points = [[cx, cz], [cx + 40, cz], [cx, cz - 40]];
    const projected = points.map(([x, z]) => new THREE.Vector3(x, 0, z).project(camera));
    assert.ok(Math.abs(projected[1].y - projected[0].y) > 0.03, "world east appears diagonal in the turned view");
    for (let i = 0; i < points.length; i++) {
      const pointer = await page.evaluate(({ x, y }) => window.DIVE_PROJECT_POINTER(x, y), {
        x: rect.x + (projected[i].x + 1) * rect.width / 2,
        y: rect.y + (1 - projected[i].y) * rect.height / 2,
      });
      assert.ok(Math.hypot(pointer.x - points[i][0], pointer.y - points[i][1]) < 0.5, "pointer maps to the visible ground point");
    }
  }
  assert.deepEqual(errors, []);
  console.log("Coast camera is turned and pointer projection works after resize.");
} finally {
  await browser.close();
  await server.close();
}
