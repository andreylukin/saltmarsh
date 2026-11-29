import assert from "node:assert/strict";
import { createServer } from "vite";
import { chromium } from "playwright";

const server = await createServer({ server: { host: "127.0.0.1", port: 0 }, logLevel: "error" });
await server.listen();
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.fulfill({ status: 200, body: "" }));
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?coast`);
  await page.getByRole("button", { name: "Play coastal expedition" }).click();
  await page.waitForFunction(() => window.DIVE?.S?.coast);
  const actor = page.locator('canvas.dive3d[data-character-model="coastal-sprite"]');
  await actor.waitFor();
  await page.keyboard.down("ArrowRight");
  await page.waitForSelector('[data-sprite-state="run"]');
  const right = await actor.getAttribute("data-sprite-direction");
  await page.keyboard.up("ArrowRight");
  await page.keyboard.down("ArrowLeft");
  await page.waitForFunction(direction => {
    const { spriteState, spriteDirection } = document.querySelector("canvas.dive3d").dataset;
    return spriteState === "run" && spriteDirection !== direction;
  }, right);
  await page.keyboard.press("Space");
  await page.waitForSelector('[data-sprite-state="dash"]');
  await page.keyboard.up("ArrowLeft");
  await page.waitForSelector('[data-sprite-state="idle"]');
  await page.keyboard.press("g");
  await page.waitForFunction(() => window.DIVE.S.coast.maskOn);
  await page.waitForSelector('[data-sprite-mask="on"]');
  await page.waitForFunction(() => document.querySelector('[aria-label="Toggle gas mask (G)"]').textContent.includes("Mask ON"));
  assert.match(await page.getByRole("button", { name: "Toggle gas mask (G)" }).innerText(), /Mask ON/);
  await page.getByRole("button", { name: "Toggle gas mask (G)" }).click();
  await page.waitForFunction(() => !window.DIVE.S.coast.maskOn);
  await page.waitForSelector('[data-sprite-mask="off"]');
  await page.evaluate(() => {
    const state = window.DIVE.S;
    state.room = state.floor.rooms[state.coast.artifactRoom];
    state.enemies = [];
    state.p.x = 240; state.p.y = 160;
  });
  await page.waitForFunction(() => window.DIVE.S.coast.artifactFound);
  await page.evaluate(() => window.DIVE.end("out"));
  await page.getByText("Coast expedition complete: visitor artifact secured.").waitFor();
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem("lowtide-holdings-2")).coastArtifacts), 1);
  assert.deepEqual(errors, []);
  console.log("Coast title, sprite motion, keyboard and button mask, artifact and extraction UI verified.");
} finally {
  await browser.close();
  await server.close();
}
