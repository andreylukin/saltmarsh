import assert from "node:assert/strict";
import { createServer } from "vite";
import { chromium } from "playwright";

const server = await createServer({ server: { host: "127.0.0.1", port: 0 }, logLevel: "error" });
await server.listen();
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
try {
  for (const mode of ["?2d", ""]) {
    const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
    page.on("pageerror", (error) => console.error(error));
    await page.addInitScript(() => {
      const buttons = Array.from({ length: 16 }, () => ({ pressed: false }));
      window.setTestPad = (index, pressed) => { buttons[index].pressed = pressed; };
      Object.defineProperty(navigator, "getGamepads", { value: () => [{ mapping: "standard", axes: [0, 0, 0, 0], buttons }] });
    });
    await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ status: 200, body: "" }));
    await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/${mode}`);
    await page.waitForFunction(() => window.DIVE && window.INPUT);
    if (mode !== "?2d") await page.waitForFunction(() => typeof window.DIVE_PROJECT_POINTER === "function");
    await page.evaluate(() => {
      document.getElementById("modal").hidden = true; document.getElementById("dive").hidden = false;
      window.DIVE.start({ night: 1, hearts: 3, dmg: 1, cols: 4, rows: 3, onHud() {}, onEnd() {}, onBag() {}, onLifeboat() {} });
      window.DIVE.input.bind("pause", 0, "key:KeyP");
      const canvas = document.getElementById("cv"); canvas.tabIndex = -1; canvas.focus();
    });
    await page.keyboard.press("p");
    const dialog = page.getByRole("dialog", { name: "Paused" });
    assert.equal(await dialog.isVisible(), true);
    const time = await page.evaluate(() => window.DIVE.S.t);
    await page.waitForTimeout(150);
    assert.equal(await page.evaluate(() => window.DIVE.S.t), time, "simulation freezes during pause");
    await page.keyboard.press("p");
    await page.waitForFunction((t) => window.DIVE.S.t > t, time);
    async function press(index) {
      await page.evaluate((i) => window.setTestPad(i, true), index); await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      await page.evaluate((i) => window.setTestPad(i, false), index); await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    }
    await press(7); assert.equal(await dialog.isVisible(), true, JSON.stringify(await page.evaluate(() => ({ bindings: DIVE.input.bindings.pause, paused: DIVE.S.paused, over: DIVE.S.over, modal: document.getElementById("modal").hidden, diveHidden: document.getElementById("dive").hidden }))));
    await press(0); assert.equal(await dialog.isHidden(), true, "pad A resumes");
    await page.close();
  }
  console.log("remapped keyboard and gamepad pause in 2D and 3D: ok");
} finally {
  await browser.close(); await server.close();
}
