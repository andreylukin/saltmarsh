import assert from "node:assert/strict";
import { createServer } from "vite";
import { chromium } from "playwright";

const server = await createServer({ server: { host: "127.0.0.1", port: 0 }, logLevel: "error" });
await server.listen();
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.addInitScript(() => {
    const buttons = Array.from({ length: 16 }, () => ({ pressed: false }));
    window.setTestPad = (index, pressed) => { buttons[index].pressed = pressed; };
    Object.defineProperty(navigator, "getGamepads", { value: () => [{ mapping: "standard", axes: [0, 0, 0, 0], buttons }] });
  });
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ status: 200, body: "" }));
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/`);
  await page.waitForFunction(() => window.DIVE && window.INPUT);
  await page.evaluate(() => {
    document.getElementById("modal").hidden = true;
    document.getElementById("dive").hidden = false;
    window.DIVE.start({ night: 1, hearts: 3, dmg: 1, cols: 4, rows: 3, onHud() {}, onEnd() {}, onBag() {}, onLifeboat() {} });
    window.DIVE.S.bag[0] = "glass"; window.DIVE.S.bag[1] = "coin";
  });
  await page.locator("#bagBtn").click();
  async function press(index) {
    await page.evaluate((i) => window.setTestPad(i, true), index);
    await page.waitForTimeout(80);
    await page.evaluate((i) => window.setTestPad(i, false), index);
    await page.waitForTimeout(80);
  }
  await press(0);
  await press(15);
  await press(0);
  assert.deepEqual(await page.evaluate(() => window.DIVE.S.bag.slice(0, 2)), ["coin", "glass"]);
  await press(9);
  assert.equal(await page.locator("#modal").isHidden(), true);
  console.log("bag gamepad navigation and swap: ok");
} finally {
  await browser.close();
  await server.close();
}
