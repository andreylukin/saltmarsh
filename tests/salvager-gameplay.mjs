import assert from "node:assert/strict";
import { createServer } from "vite";
import { chromium } from "playwright";

const server = await createServer({ server: { host: "127.0.0.1", port: 0 }, logLevel: "error" });
await server.listen();
const browser = await chromium.launch();
try {
  for (const mode of ["", "?lookdev"]) {
    const page = await browser.newPage();
    const errors = []; page.on("pageerror", (error) => errors.push(error.message));
    await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.fulfill({ status: 200, body: "" }));
    await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/${mode}`);
    await page.waitForSelector('canvas.dive3d[data-character-ready="true"][data-salvager-ready="true"]', { state: "attached" });
    await page.evaluate(() => window.DIVE.start({ character: { appearance: "bareheaded" }, night: 1, hearts: 3, dmg: 1, cols: 4, rows: 3, onHud() {}, onEnd() {}, onBag() {}, onLifeboat() {} }));
    await page.waitForSelector('canvas.dive3d[data-character-appearance="bareheaded"][data-salvager-ready="true"]', { state: "attached" });
    assert.deepEqual(errors, []);
    await page.close();
  }
  console.log("Salvager outfit loads for both appearances in normal and lookdev views.");
} finally { await browser.close(); await server.close(); }
