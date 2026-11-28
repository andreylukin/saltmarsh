import assert from "node:assert/strict";
import { createServer } from "vite";
import { chromium } from "playwright";

const server = await createServer({ server: { host: "127.0.0.1", port: 0 }, logLevel: "error" });
await server.listen();
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/`);
  await page.evaluate(async () => {
    const { createRealtimeShop } = await import("/realtime-shop-sim.js");
    const { createShopOverlay } = await import("/shop-overlay.js");
    const host = document.createElement("div"); document.body.replaceChildren(host);
    window.testShop = createRealtimeShop(window.GAME, { wares: [{ key: "glass" }], seed: 4 });
    window.testUI = createShopOverlay(host, window.testShop, window.GAME, { onClose: () => { window.shopClosed = true; } });
  });
  const price = page.getByRole("spinbutton", { name: "Display 1 price in pounds" });
  await price.fill("5"); await page.keyboard.press("Tab");
  await page.evaluate(() => window.testUI.update());
  assert.equal(await price.inputValue(), "5", "updates do not overwrite a keyboard-edited price");
  await page.getByRole("button", { name: "Set price" }).first().click();
  assert.equal(await page.evaluate(() => window.testShop.state.wares[0].price), 5);
  await page.evaluate(() => {
    for (let i = 0; i < 1500 && !window.testShop.state.customers.some((c) => c.status === "waiting"); i++) window.testShop.tick();
    const customer = window.testShop.state.customers.find((c) => c.status === "waiting");
    customer.mood = "hesitant"; customer.offer = 3; customer.max = 10;
    window.testUI.update();
  });
  const list = page.getByRole("heading", { name: "At the counter" }).locator("xpath=following-sibling::div[1]");
  await list.getByRole("button").first().click();
  await page.getByRole("button", { name: "Make pitch" }).click();
  await page.getByRole("spinbutton", { name: /Counter-offer/ }).fill("5");
  await page.getByRole("button", { name: "Counter", exact: true }).click();
  assert.equal(await page.evaluate(() => window.testShop.state.revenue), 5);
  await page.getByRole("button", { name: "Close shop" }).click();
  assert.equal(await page.evaluate(() => window.shopClosed), true);
  console.log("accessible shop pricing, customer selection and sale: ok");
} finally {
  await browser.close();
  await server.close();
}
