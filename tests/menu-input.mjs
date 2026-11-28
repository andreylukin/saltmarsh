import assert from "node:assert/strict";
import { createServer } from "vite";
import { chromium } from "playwright";

const server = await createServer({ server: { host: "127.0.0.1", port: 0 }, logLevel: "error" });
await server.listen();
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
  await page.addInitScript(() => {
    const buttons = Array.from({ length: 16 }, () => ({ pressed: false }));
    window.setTestPad = (index, pressed) => { buttons[index].pressed = pressed; };
    Object.defineProperty(navigator, "getGamepads", { value: () => [{ mapping: "standard", axes: [0, 0, 0, 0], buttons }] });
    window.claude = { use: async () => null };
  });
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ status: 200, body: "" }));
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/`);
  await page.waitForSelector("#companyName");
  await page.getByRole("button", { name: "Register the company" }).focus();
  await page.keyboard.press("Tab");
  assert.equal(await page.evaluate(() => document.activeElement.id), "companyName", "keyboard focus remains in the modal");
  await page.locator("#companyName").fill("My company");
  async function press(index) {
    await page.evaluate((i) => window.setTestPad(i, true), index);
    await page.waitForTimeout(80);
    await page.evaluate((i) => window.setTestPad(i, false), index);
    await page.waitForTimeout(80);
  }
  await press(13);
  assert.equal(await page.evaluate(() => document.activeElement.textContent), "Hightower & Daughters");
  await press(0);
  assert.equal(await page.locator("#companyName").inputValue(), "Hightower & Daughters");
  await page.getByRole("button", { name: "Register the company" }).click();
  await page.getByRole("button", { name: "Out into the square" }).waitFor();
  await page.waitForFunction(() => document.activeElement.textContent === "Out into the square");
  await press(0);
  assert.equal(await page.locator("#modal").isHidden(), true);
  const box = await page.locator("#town").boundingBox();
  await page.mouse.click(box.x + 122 / 480 * box.width, box.y + 114 / 320 * box.height);
  await page.locator("#modal .chip").first().waitFor();
  await press(1);
  assert.equal(await page.locator("#modal").isHidden(), true, "pad B closes dialogue");
  console.log("title, Gazette and dialogue keyboard/gamepad navigation: ok");
} finally {
  await browser.close();
  await server.close();
}
