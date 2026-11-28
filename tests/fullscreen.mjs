import assert from "node:assert/strict";
import { createServer } from "vite";
import { chromium } from "playwright";

const server = await createServer({ server: { host: "127.0.0.1", port: 0 }, logLevel: "error" });
await server.listen();
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
try {
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/`);
  await page.waitForFunction(() => window.DIVE && window.DIVE_PROJECT_POINTER);
  await page.evaluate(() => {
    document.getElementById("modal").hidden = true;
    document.getElementById("dive").hidden = false;
    window.DIVE.start({ night: 1, hearts: 3, dmg: 1, cols: 4, rows: 3, onHud() {}, onEnd() {}, onBag() {}, onLifeboat() {} });
  });
  const stage = page.locator("#dive .stage");
  let box = await stage.boundingBox();
  assert.ok(box.width >= 1590 && box.height > 700, "stage uses the wide viewport");
  await page.getByRole("button", { name: "Full screen", exact: true }).click();
  await page.waitForFunction(() => Boolean(document.fullscreenElement));
  await page.getByRole("button", { name: "Exit full screen", exact: true }).click();
  await page.waitForFunction(() => !document.fullscreenElement);
  await page.setViewportSize({ width: 390, height: 844 });
  box = await stage.boundingBox();
  assert.ok(box.width >= 380 && box.height > 500, "stage uses the narrow viewport");
  assert.ok(await page.getByRole("button", { name: "Bag" }).isVisible());
  console.log("viewport-sized dive and fullscreen toggle: ok");
} finally { await browser.close(); await server.close(); }
