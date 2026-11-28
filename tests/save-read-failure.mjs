import assert from "node:assert/strict";
import { createServer } from "vite";
import { chromium } from "playwright";

const server = await createServer({ server: { host: "127.0.0.1", port: 0 }, logLevel: "error" });
await server.listen();
const browser = await chromium.launch();
try {
  for (const target of ["lowtide-holdings-2", "lowtide-holdings-1"]) {
    const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
    await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.fulfill({ status: 200, body: "" }));
    await page.addInitScript(() => {
      window.claude = { use: async () => null };
      const getItem = Storage.prototype.getItem;
      Storage.prototype.getItem = function (key) {
        if (this === localStorage && key === sessionStorage.getItem("failed-key")) throw Error("storage read unavailable");
        return getItem.call(this, key);
      };
    });
    await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?2d`);
    const old = '{"company":"Old Crew","money":123,"day":7}';
    const current = target.endsWith("-2") ? '{"company":"Current Crew","money":234,"day":8}' : null;
    await page.evaluate(({ old, current, target }) => {
      localStorage.setItem("lowtide-holdings-1", old);
      if (current === null) localStorage.removeItem("lowtide-holdings-2"); else localStorage.setItem("lowtide-holdings-2", current);
      sessionStorage.setItem("failed-key", target);
    }, { old, current, target });
    await page.reload();
    const warning = page.getByText("Saved progress could not be read. This session is read-only; check browser storage and reload before saving.", { exact: true });
    await warning.waitFor();
    assert.equal(await page.getByRole("button", { name: "Retry saving progress" }).isDisabled(), true);
    await page.evaluate(() => sessionStorage.removeItem("failed-key"));
    await page.locator("#companyName").fill("Temporary Company");
    await page.getByRole("button", { name: "Register the company" }).click();
    await page.getByRole("button", { name: "Out into the square" }).click();
    assert.equal(await warning.isVisible(), true, "session remains read-only after access recovers");
    assert.deepEqual(await page.evaluate(() => [localStorage.getItem("lowtide-holdings-2"), localStorage.getItem("lowtide-holdings-1")]), [current, old]);
    await page.reload();
    await page.getByText(target.endsWith("-2") ? "Current Crew · day 8 · £234" : "Old Crew · day 7 · £123").waitFor();
    assert.equal(await warning.isVisible(), false);
    await page.close();
  }
  console.log("Startup storage read failures preserve both save keys and require reload");
} finally { await browser.close(); await server.close(); }
