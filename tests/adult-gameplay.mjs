import assert from "node:assert/strict";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createServer } from "vite";
import { chromium } from "playwright";

const server = await createServer({ server: { host: "127.0.0.1", port: 0 }, logLevel: "error" });
await server.listen();
const browser = await chromium.launch();
const output = await mkdtemp(join(tmpdir(), "saltmarsh-adult-gameplay-"));
try {
  for (const missing of [false, true]) {
    const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
    const errors = []; page.on("pageerror", (error) => errors.push(error.message));
    await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.fulfill({ status: 200, body: "" }));
    if (missing) await page.route("**/experimental/adult-benchmark.glb", (route) => route.abort());
    await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?lookdev&adult`);
    await page.evaluate(() => {
      document.getElementById("modal").hidden = true; document.getElementById("dive").hidden = false;
      window.DIVE.start({ night: 1, hearts: 3, dmg: 1, cols: 4, rows: 3, onHud() {}, onEnd() {}, onBag() {}, onLifeboat() {} });
    });
    await page.waitForSelector(`canvas.dive3d[data-character-model="${missing ? "standard" : "experimental-adult"}"]`);
    if (missing) await page.getByText("Adult preview unavailable; using the existing character.", { exact: false }).waitFor();
    else {
      await page.getByText("Experimental adult: oilskin outfit unfinished.", { exact: false }).waitFor();
      await page.keyboard.press("Space");
      await page.waitForFunction(() => window.DIVE.S.p.dodgeFrame > 0);
      await page.locator("#dive").screenshot({ path: join(output, "adult-dive.png") });
    }
    assert.deepEqual(errors, []);
    await page.close();
  }
  const fallback2d = await browser.newPage();
  await fallback2d.goto(`http://127.0.0.1:${server.httpServer.address().port}/?adult&2d`);
  assert.equal(await fallback2d.getByText("Experimental adult model in the Fair.", { exact: false }).count(), 0, "2D view must not promise the adult 3D model");
  await fallback2d.close();
  console.log(`Experimental adult loads, dodges and falls back; screenshot: ${output}`);
} finally { await browser.close(); await server.close(); }
