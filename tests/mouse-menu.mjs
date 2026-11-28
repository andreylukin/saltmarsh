import assert from "node:assert/strict";
import { createServer } from "vite";
import { chromium } from "playwright";

const server = await createServer({ server: { host: "127.0.0.1", port: 0 }, logLevel: "error" });
await server.listen();
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
try {
  for (const mode of ["?2d", ""]) {
  const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ status: 200, body: "" }));
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/${mode}`);
  await page.waitForFunction(() => window.DIVE && window.INPUT);
  if (mode !== "?2d") await page.waitForFunction(() => typeof window.DIVE_PROJECT_POINTER === "function");
  await page.evaluate(() => {
    document.getElementById("modal").hidden = true;
    document.getElementById("dive").hidden = false;
    window.DIVE.start({ night: 1, hearts: 3, dmg: 1, cols: 4, rows: 3, onHud() {}, onEnd() {}, onBag() {}, onLifeboat() {} });
    window.DIVE.input.setSetting("mouseOnly", true);
  });
  const canvas = page.locator("#cv"), menu = page.getByRole("dialog", { name: "Dive actions" });
  await page.locator("#bagBtn").focus(); await page.keyboard.press("Enter");
  assert.equal(await page.getByText("YOUR BAG").isVisible(), true, "HUD action remains keyboard accessible");
  await page.getByRole("button", { name: "Back to the Fair" }).click();
  await canvas.click({ button: "middle" });
  assert.equal(await menu.isVisible(), true);
  assert.equal(await page.evaluate(() => window.DIVE.S.paused), true);
  await page.keyboard.press("Escape");
  assert.equal(await menu.isHidden(), true);
  assert.equal(await page.evaluate(() => window.DIVE.S.paused), false);
  assert.equal(await page.evaluate(() => document.activeElement.id), "cv");
  await canvas.click({ button: "middle" });
  await menu.getByRole("button", { name: "Bag" }).click();
  assert.equal(await page.getByText("YOUR BAG").isVisible(), true);
  assert.equal(await page.evaluate(() => window.DIVE.S.paused), true);
  await page.getByRole("button", { name: "Back to the Fair" }).click();
  await canvas.click({ button: "middle" });
  await menu.getByRole("button", { name: "Signal the lifeboat" }).click();
  assert.equal(await page.getByText("SIGNAL THE LIFEBOAT?").isVisible(), true);
  await page.close();
  }
  console.log("mouse action menu, keyboard cancel and existing dialogs in 2D and 3D: ok");
} finally {
  await browser.close();
  await server.close();
}
