import assert from "node:assert/strict";
import { createServer } from "vite";
import { chromium } from "playwright";

const server = await createServer({ server: { host: "127.0.0.1", port: 0 }, logLevel: "error" });
await server.listen();
const browser = await chromium.launch();
const url = `http://127.0.0.1:${server.httpServer.address().port}/?2d`;
const key = "lowtide-holdings-2";
const createPage = async () => {
  const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.fulfill({ status: 200, body: "" }));
  await page.addInitScript(() => {
    window.claude = { use: async () => null };
    const setItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (this === localStorage && key === "lowtide-holdings-2" && sessionStorage.getItem("fail-save") === "yes") throw Error("storage unavailable");
      return setItem.call(this, key, value);
    };
  });
  await page.goto(url); return page;
};
const notice = (page) => page.getByText("Progress could not be saved. Keep this tab open and retry to avoid losing changes.", { exact: true });
const setFail = (page, value) => page.evaluate((value) => sessionStorage.setItem("fail-save", value ? "yes" : "no"), value);
const read = (page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key)), key);
try {
  {
    const page = await createPage();
    await setFail(page, true);
    await page.locator("#companyName").fill("Test Company");
    await page.getByRole("button", { name: "Register the company" }).click();
    await page.getByRole("button", { name: "Out into the square" }).waitFor();
    assert.equal(await notice(page).isVisible(), true);
    await page.getByRole("button", { name: "Out into the square" }).click();
    assert.equal(await notice(page).isVisible(), true, "warning survives modal navigation");
    await page.getByRole("button", { name: "Retry saving progress" }).click();
    assert.equal(await notice(page).isVisible(), true, "failed retry does not clear warning");
    await setFail(page, false);
    await page.getByRole("button", { name: "Retry saving progress" }).click();
    assert.equal(await notice(page).isVisible(), false);
    assert.equal((await read(page)).company, "Test Company");
    await page.close();
  }
  {
    const page = await createPage();
    await page.evaluate((key) => localStorage.setItem(key, JSON.stringify({ v: 2, company: "Salt Co", money: 200, day: 1, stock: [] })), key);
    await page.reload(); await page.getByRole("button", { name: "Carry on" }).click();
    await page.getByRole("button", { name: "Out into the square" }).click();
    const box = await page.locator("#town").boundingBox();
    await page.mouse.click(box.x + box.width * 75 / 480, box.y + box.height * 165 / 320);
    await page.getByRole("heading", { name: "YOUR OFFICE" }).waitFor();
    await setFail(page, true);
    await page.getByRole("button", { name: "£150", exact: true }).click();
    assert.equal(await notice(page).isVisible(), true); assert.equal((await read(page)).money, 200);
    await page.getByRole("button", { name: "Back to the square" }).click();
    assert.equal(await notice(page).isVisible(), true);
    await setFail(page, false); await page.getByRole("button", { name: "Retry saving progress" }).click();
    const saved = await read(page); assert.equal(saved.money, 50); assert.equal(saved.up.bag, 1);
    await page.reload(); assert.equal((await read(page)).up.bag, 1);
    await page.close();
  }
  {
    const page = await createPage();
    const old = { company: "Old Crew", money: 123, day: 7, stock: [] };
    await page.evaluate((data) => localStorage.setItem("lowtide-holdings-1", JSON.stringify(data)), old);
    await setFail(page, true); await page.reload();
    await page.getByText("Old Crew · day 7 · £123").waitFor();
    assert.equal(await notice(page).isVisible(), true);
    await setFail(page, false); await page.getByRole("button", { name: "Retry saving progress" }).click();
    assert.equal(await notice(page).isVisible(), false); assert.equal((await read(page)).company, "Old Crew");
    assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem("lowtide-holdings-1"))), old);
    await page.close();
  }
  {
    const page = await createPage();
    await page.evaluate((key) => localStorage.setItem(key, JSON.stringify({ v: 2, company: "Salt Co", money: 7, day: 2, stock: [], tomVoucher: "available", tomFairTalk: { choice: "open", day: 1 } })), key);
    await page.reload(); await page.getByRole("button", { name: "Carry on" }).click();
    await page.getByRole("button", { name: "Out into the square" }).click();
    const box = await page.locator("#town").boundingBox();
    await page.mouse.click(box.x + box.width * 240 / 480, box.y + box.height * 305 / 320);
    await page.getByRole("button", { name: "Go in", exact: true }).click();
    await page.waitForFunction(() => window.DIVE?.S?.bag); await page.locator("#outBtn").click();
    await setFail(page, true); await page.getByRole("button", { name: "Signal (use voucher)" }).click();
    await page.getByRole("alert").getByText("Your dive result and voucher use could not be saved and may be lost if you reload.").waitFor();
    assert.equal(await notice(page).isVisible(), true);
    await setFail(page, false); await page.getByRole("button", { name: "Retry saving progress" }).click();
    await page.getByRole("alert").getByText("Dive result saved.").waitFor();
    assert.equal(await notice(page).isVisible(), false);
    assert.equal(await page.getByRole("button", { name: "Retry save", exact: true }).count(), 0);
    const saved = await read(page); assert.equal(saved.tomVoucher, "spent"); assert.equal(saved.day, 3);
    await page.close();
  }
  console.log("Persistent save warning, retry, economic navigation and migration recovery passed");
} finally { await browser.close(); await server.close(); }
