import assert from "node:assert/strict";
import { createServer } from "vite";
import { chromium } from "playwright";

const server = await createServer({ server: { host: "127.0.0.1", port: 0 }, logLevel: "error" });
await server.listen();
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ status: 200, body: "" }));
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/`);
  const old = { company: "Seaside Salvage", money: 123, day: 7, stock: [{ key: "coin", salted: true }] };
  await page.evaluate((save) => { localStorage.setItem("lowtide-holdings-1", JSON.stringify(save)); localStorage.removeItem("lowtide-holdings-2"); }, old);
  await page.reload();
  await page.getByText("Seaside Salvage · day 7 · £123").waitFor();
  const migrated = await page.evaluate(() => ({ old: JSON.parse(localStorage.getItem("lowtide-holdings-1")), current: JSON.parse(localStorage.getItem("lowtide-holdings-2")) }));
  assert.deepEqual(migrated.old, old);
  assert.equal(migrated.current.v, 2);
  assert.equal(migrated.current.money, 123);
  assert.deepEqual(migrated.current.stock, old.stock);
  await page.evaluate(() => { const save = JSON.parse(localStorage.getItem("lowtide-holdings-2")); save.money = 222; localStorage.setItem("lowtide-holdings-2", JSON.stringify(save)); });
  await page.reload();
  await page.getByText("Seaside Salvage · day 7 · £222").waitFor();
  console.log("legacy save migration and versioned save precedence passed");
} finally {
  await browser.close();
  await server.close();
}
