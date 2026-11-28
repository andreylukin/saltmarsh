import assert from "node:assert/strict";
import { createServer } from "vite";
import { chromium } from "playwright";

const server = await createServer({ server: { host: "127.0.0.1", port: 0 }, logLevel: "error" });
await server.listen();
const browser = await chromium.launch();
try {
  for (const corrupt of ["{broken", ""]) {
    const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
    await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.fulfill({ status: 200, body: "" }));
    await page.addInitScript(() => { window.claude = { use: async () => null }; });
    await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?2d`);
    const old = '{"company":"Old Crew","money":123,"day":7}';
    await page.evaluate(({ corrupt, old }) => { localStorage.setItem("lowtide-holdings-2", corrupt); localStorage.setItem("lowtide-holdings-1", old); }, { corrupt, old });
    await page.reload();
    const warning = page.getByText("The existing save could not be read and has not been changed. This session is read-only; progress cannot be saved until the save is recovered and the page is reloaded.", { exact: true });
    await warning.waitFor();
    assert.equal(await page.getByRole("button", { name: "Retry saving progress" }).isDisabled(), true);
    await page.locator("#companyName").fill("Temporary Company");
    await page.getByRole("button", { name: "Register the company" }).click();
    await page.getByRole("button", { name: "Out into the square" }).click();
    assert.equal(await warning.isVisible(), true);
    assert.deepEqual(await page.evaluate(() => [localStorage.getItem("lowtide-holdings-2"), localStorage.getItem("lowtide-holdings-1")]), [corrupt, old]);
    await page.reload(); await warning.waitFor();
    assert.deepEqual(await page.evaluate(() => [localStorage.getItem("lowtide-holdings-2"), localStorage.getItem("lowtide-holdings-1")]), [corrupt, old]);
    await page.close();
  }
  console.log("Unreadable v2 saves remain unchanged during read-only sessions");
} finally { await browser.close(); await server.close(); }
