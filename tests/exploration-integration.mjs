import assert from "node:assert/strict";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createServer } from "vite";
import { chromium } from "playwright";

const server = await createServer({ server: { host: "127.0.0.1", port: 0 }, logLevel: "error" });
await server.listen();
const browser = await chromium.launch();
const output = await mkdtemp(join(tmpdir(), "saltmarsh-exploration-"));
try {
  for (const mode of ["2d", "lookdev"]) {
    const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
    const errors = []; page.on("pageerror", (error) => errors.push(error.message));
    await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.fulfill({ status: 200, body: "" }));
    await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?${mode}`);
    await page.getByRole("button", { name: "Register the company" }).click();
    await page.getByRole("button", { name: "Out into the square" }).click();
    const town = await page.locator("#town").boundingBox();
    await page.mouse.click(town.x + town.width * 240 / 480, town.y + town.height * 305 / 320);
    await page.getByRole("button", { name: "Go in", exact: true }).click();
    await page.waitForFunction(() => window.DIVE?.S?.exploration);
    const gateRoom = await page.evaluate(() => window.DIVE.S.exploration.gate.from);
    await page.evaluate(() => {
      const state = window.DIVE.S;
      state.room = state.floor.rooms[state.exploration.gate.from];
      state.room.seen = true; state.enemies = []; state.p.x = 240; state.p.y = 160;
      window.DIVE.pause(true);
    });
    await page.waitForTimeout(150);
    assert.equal(await page.evaluate(() => Object.values(window.DIVE.S.room.gates).some(Boolean)), true);
    await page.locator("#dive").screenshot({ path: join(output, `${mode}-gate.png`) });
    await page.evaluate(() => {
      const state = window.DIVE.S;
      state.room = state.floor.rooms[state.exploration.passRoom];
      state.enemies = []; state.p.x = 200; state.p.y = 160;
    });
    await page.waitForTimeout(150);
    await page.locator("#dive").screenshot({ path: join(output, `${mode}-pass.png`) });
    await page.evaluate(() => { window.DIVE.S.p.x = 240; window.DIVE.pause(false); });
    await page.waitForFunction(() => window.DIVE.S.exploration.hasPass);
    await page.evaluate(() => window.DIVE.end("out"));
    await page.getByText("Maintenance pass secured. You can use it on future dives.").waitFor();
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem("lowtide-holdings-2")).maintenancePass), true);
    assert.ok((await page.evaluate(() => JSON.parse(localStorage.getItem("lowtide-holdings-2")).discoveredRooms)).includes(gateRoom));
    await page.reload();
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem("lowtide-holdings-2")).maintenancePass), true);
    await page.getByRole("button", { name: "Carry on" }).click();
    await page.getByRole("button", { name: "Out into the square" }).click();
    const returnTown = await page.locator("#town").boundingBox();
    await page.mouse.click(returnTown.x + returnTown.width * 240 / 480, returnTown.y + returnTown.height * 305 / 320);
    await page.getByRole("button", { name: "Go in", exact: true }).click();
    await page.waitForFunction(() => window.DIVE?.S?.exploration?.initiallyOwned === true);
    assert.equal(await page.evaluate(() => Object.values(window.DIVE.S.floor.rooms[window.DIVE.S.exploration.gate.from].gates).some(Boolean)), false);
    assert.equal(await page.evaluate((key) => window.DIVE.S.floor.rooms[key].seen, gateRoom), true, "visited room remains on the map after reload");
    const newlyDiscovered = await page.evaluate(() => {
      const state = window.DIVE.S, key = Object.keys(state.floor.rooms).find((id) => !state.floor.rooms[id].seen);
      state.floor.rooms[key].seen = true; window.DIVE.end("dead"); return key;
    });
    await page.getByRole("heading", { name: "WASHED UP" }).waitFor();
    await page.reload();
    assert.ok((await page.evaluate(() => JSON.parse(localStorage.getItem("lowtide-holdings-2")).discoveredRooms)).includes(newlyDiscovered), "discovery survives defeat and reload");
    await page.getByRole("button", { name: "Carry on" }).click();
    await page.getByRole("button", { name: "Out into the square" }).click();
    const finalTown = await page.locator("#town").boundingBox();
    await page.mouse.click(finalTown.x + finalTown.width * 240 / 480, finalTown.y + finalTown.height * 305 / 320);
    await page.getByRole("button", { name: "Go in", exact: true }).click();
    await page.waitForFunction(() => window.DIVE?.S?.exploration);
    assert.equal(await page.evaluate((key) => window.DIVE.S.floor.rooms[key].seen, newlyDiscovered), true);
    assert.deepEqual(errors, []);
    await page.close();
  }
  console.log(`Exploration pass saves through extraction and reload in 2D and 3D; gate captures: ${output}`);
} finally { await browser.close(); await server.close(); }
