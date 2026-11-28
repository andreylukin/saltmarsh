import assert from "node:assert/strict";
import { createServer } from "vite";
import { chromium } from "playwright";

const server = await createServer({ server: { host: "127.0.0.1", port: 0 }, logLevel: "error" });
await server.listen();
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.fulfill({ status: 200, body: "" }));
  await page.addInitScript(() => {
    const setItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (this === localStorage && key === "lowtide-holdings-2" && sessionStorage.getItem("allow-migration") !== "yes") throw Error("storage unavailable");
      return setItem.call(this, key, value);
    };
  });
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?2d`);
  const old = { company: "Seaside Salvage", money: 123, day: 7, stock: [{ key: "coin", salted: true }] };
  await page.evaluate((data) => { localStorage.setItem("lowtide-holdings-1", JSON.stringify(data)); localStorage.removeItem("lowtide-holdings-2"); }, old);
  await page.reload();
  await page.getByText("Seaside Salvage · day 7 · £123").waitFor({ timeout: 10000 });
  const afterFailure = await page.evaluate(() => ({ old: JSON.parse(localStorage.getItem("lowtide-holdings-1")), current: localStorage.getItem("lowtide-holdings-2") }));
  assert.deepEqual(afterFailure.old, old); assert.equal(afterFailure.current, null);
  await page.evaluate(() => sessionStorage.setItem("allow-migration", "yes"));
  await page.reload();
  await page.getByText("Seaside Salvage · day 7 · £123").waitFor();
  const afterRecovery = await page.evaluate(() => ({ old: JSON.parse(localStorage.getItem("lowtide-holdings-1")), current: JSON.parse(localStorage.getItem("lowtide-holdings-2")) }));
  assert.deepEqual(afterRecovery.old, old);
  for (const field of ["company", "money", "day", "stock"]) assert.deepEqual(afterRecovery.current[field], old[field]);
  assert.equal(afterRecovery.current.v, 2);
  console.log("Legacy save remains playable when migration write fails and migrates on retry");
} finally { await browser.close(); await server.close(); }
