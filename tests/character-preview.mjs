import assert from "node:assert/strict";
import { createServer } from "vite";
import { chromium } from "playwright";

const server = await createServer({ server: { host: "127.0.0.1", port: 0 }, logLevel: "error" });
await server.listen();
const browser = await chromium.launch();
try {
  for (const [motion, expected] of [["no-preference", "playing"], ["reduce", "static"]]) {
    const page = await browser.newPage({ reducedMotion: motion });
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.fulfill({ status: 200, body: "" }));
    await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?lookdev`);
    await page.getByRole("button", { name: "Customize character" }).click();
    const preview = page.getByLabel("Character appearance preview");
    await page.waitForFunction((value) => document.querySelector('[aria-label="Character appearance preview"]')?.dataset.previewAnimation === value, expected);
    await page.locator("select").first().selectOption("bareheaded");
    await page.getByRole("button", { name: "Cancel" }).click();
    await page.getByRole("button", { name: "Customize character" }).click();
    await page.waitForFunction((value) => document.querySelector('[aria-label="Character appearance preview"]')?.dataset.previewAnimation === value, expected);
    assert.equal(await preview.count(), 1);
    assert.deepEqual(errors, []);
    await page.close();
  }
  console.log("character preview idle, reduced motion and repeated open/close passed");
} finally {
  await browser.close();
  await server.close();
}
