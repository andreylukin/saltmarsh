import assert from "node:assert/strict";
import { createServer } from "vite";
import { chromium } from "playwright";

const server = await createServer({ server: { host: "127.0.0.1", port: 0 }, logLevel: "error" });
await server.listen();
const browser = await chromium.launch();
try {
  for (const fallback of [false, true]) {
    const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
    await page.addInitScript(() => { window.claude = { use: async () => null }; });
    await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.fulfill({ status: 200, body: "" }));
    if (fallback) await page.route("**/shop3d.js*", (route) => route.abort());
    await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/${fallback ? "?3d" : "?2d"}`);
    const stock = [{ key: "coin", salted: false }, { key: "coin", salted: true }, { key: "coin", salted: true }];
    await page.evaluate((stock) => localStorage.setItem("lowtide-holdings-2", JSON.stringify({ v: 2, company: "Salt Co", money: 60, day: 1, stock })), stock);
    await page.reload();
    await page.getByRole("button", { name: "Carry on" }).click();
    await page.getByRole("button", { name: "Out into the square" }).click();
    const box = await page.locator("#town").boundingBox();
    await page.mouse.click(box.x + box.width * 75 / 480, box.y + box.height * 165 / 320);
    await page.getByRole("heading", { name: "YOUR OFFICE" }).waitFor();
    await page.getByRole("button", { name: "Invite private buyers" }).click();
    await page.getByRole("button", { name: "Open the shop" }).waitFor();
    for (const input of await page.getByRole("spinbutton", { name: "Price for Grin Coin" }).all()) { await input.fill("1"); await input.dispatchEvent("change"); }
    await page.evaluate(() => { Math.random = () => 0; });
    await page.getByRole("button", { name: "Open the shop" }).click();
    await page.waitForFunction(() => JSON.parse(localStorage.getItem("lowtide-holdings-2")).money === 61);
    assert.equal(await page.getByText("Closed for the day").count(), 0, "reload occurs while the shop is still open");
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("lowtide-holdings-2")));
    assert.deepEqual(saved.stock, [{ key: "coin", salted: false }, { key: "coin", salted: true }], "exactly one salted duplicate is sold with its proceeds");
    await page.reload();
    const after = await page.evaluate(() => JSON.parse(localStorage.getItem("lowtide-holdings-2")));
    assert.equal(after.money, 61); assert.deepEqual(after.stock, saved.stock);
    await page.close();
  }
  console.log("2D and 3D-fallback shop persist sold stock together with proceeds before shop close");
} finally { await browser.close(); await server.close(); }
