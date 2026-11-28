import assert from "node:assert/strict";
import { createServer } from "vite";
import { chromium } from "playwright";

const server = await createServer({ server: { host: "127.0.0.1", port: 0 }, logLevel: "error" });
await server.listen();
const browser = await chromium.launch();
const url = `http://127.0.0.1:${server.httpServer.address().port}/?2d`;
const key = "lowtide-holdings-2";
const read = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
const world = async (page, x, y) => { const b = await page.locator("#town").boundingBox(); await page.mouse.click(b.x + x / 480 * b.width, b.y + y / 320 * b.height); };
const square = async (page) => { await page.getByRole("button", { name: "Carry on" }).click(); await page.getByRole("button", { name: "Out into the square" }).click(); };
const tom = async (page) => { await world(page, 326, 186); await page.getByText("Old Tom Pike", { exact: false }).waitFor(); };
const gate = async (page) => { await world(page, 240, 305); await page.getByRole("button", { name: "Go in", exact: true }).click(); await page.waitForFunction(() => window.DIVE?.S?.bag); };
try {
  for (const answer of ["available", "declined"]) {
    const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
    await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.fulfill({ status: 200, body: "" }));
    await page.addInitScript(() => { window.claude = { use: async () => null }; });
    await page.goto(url);
    const save = { v: 2, company: "Salt Co", money: 60, day: 2, stock: [], tomFairTalk: { choice: "private", day: 1 } };
    await page.evaluate(({ k, data }) => localStorage.setItem(k, JSON.stringify(data)), { k: key, data: save });
    await page.reload(); await square(page); await tom(page);
    const option = page.getByRole("button", { name: answer === "available" ? "Take the rescue voucher" : "Leave it for someone else", exact: true });
    if (answer === "available") {
      await page.evaluate(() => { window.originalSetItem = Storage.prototype.setItem; Storage.prototype.setItem = () => { throw Error("storage unavailable"); }; });
      await option.click(); await page.getByText("Your choice could not be saved. Please try again.").waitFor();
      assert.equal((await read(page)).tomVoucher, undefined);
      await page.evaluate(() => { Storage.prototype.setItem = window.originalSetItem; });
    }
    await option.click(); assert.equal((await read(page)).tomVoucher, answer);
    await page.reload(); await square(page); await tom(page);
    assert.equal(await page.getByRole("button", { name: "Take the rescue voucher", exact: true }).count(), 0);
    await page.getByRole("button", { name: "Back to the square" }).click();
    await gate(page);
    await page.locator("#outBtn").click();
    if (answer === "available") {
      await page.getByText("Tom's voucher covers this rescue.", { exact: false }).waitFor();
      await page.getByRole("button", { name: "Keep going" }).click();
      assert.equal((await read(page)).tomVoucher, "available");
      await page.locator("#outBtn").click();
      await page.getByRole("button", { name: "Signal (use voucher)" }).click();
    } else await page.getByRole("button", { name: "Signal (£15)" }).click();
    await page.getByRole("button", { name: "Sleep till morning" }).waitFor();
    const result = await read(page);
    assert.equal(result.money, answer === "available" ? 60 : 45);
    assert.equal(result.tomVoucher, answer === "available" ? "spent" : "declined");
    if (answer === "available") {
      await page.getByRole("button", { name: "Sleep till morning" }).click();
      await page.getByRole("button", { name: "Out into the square" }).click();
      await page.reload(); await square(page);
      await gate(page); await page.locator("#outBtn").click();
      await page.getByRole("button", { name: "Signal (£15)" }).click();
      await page.getByRole("button", { name: "Sleep till morning" }).waitFor();
      assert.equal((await read(page)).money, 45);
      assert.equal((await read(page)).tomVoucher, "spent");
    }
    await page.close();
  }
  console.log("Tom voucher choice, storage retry, reload, cancellation and one-use extraction passed");
} finally { await browser.close(); await server.close(); }
