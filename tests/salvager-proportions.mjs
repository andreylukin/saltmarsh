import assert from "node:assert/strict";
import * as THREE from "three";
import { chromium } from "playwright";
import { createServer } from "vite";
import { mkdtemp } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { refineSalvagerProportions } from "../prototype/salvager-proportions.js";

const source = new THREE.BufferGeometry();
source.setAttribute("position", new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 0, 2, 0], 3));
const model = new THREE.Group(), head = new THREE.SkinnedMesh(source, new THREE.MeshBasicMaterial());
head.name = "Rogue_Head_Hooded"; model.add(head);
const crossbow = new THREE.Group(); crossbow.name = "1H_Crossbow"; model.add(crossbow);
assert.equal(refineSalvagerProportions(model), 1);
assert.equal(crossbow.visible, false, "fantasy crossbow is hidden");
assert.notEqual(head.geometry, source, "source geometry remains untouched");
assert.ok(Math.abs(head.geometry.attributes.position.getX(0) + 0.8) < 0.0001);
assert.ok(Math.abs(head.geometry.attributes.position.getY(2) - 1.74) < 0.0001);
assert.equal(source.attributes.position.getX(0), -1);

const server = await createServer({ server: { host: "127.0.0.1", port: 0 }, logLevel: "error" });
await server.listen();
const browser = await chromium.launch();
const output = await mkdtemp(join(tmpdir(), "saltmarsh-hero-"));
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 900 }, reducedMotion: "reduce" });
  const errors = []; page.on("pageerror", (error) => errors.push(error.message));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.fulfill({ status: 200, body: "" }));
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?lookdev`);
  await page.getByRole("button", { name: "Customize character" }).click();
  const preview = page.getByLabel("Character appearance preview");
  await page.waitForFunction(() => document.querySelector('[aria-label="Character appearance preview"]')?.dataset.previewAnimation === "static");
  await preview.screenshot({ path: join(output, "hooded.png") });
  await page.locator("select").first().selectOption("bareheaded");
  await page.waitForTimeout(500);
  await preview.screenshot({ path: join(output, "bareheaded.png") });
  assert.deepEqual(errors, []);
  console.log("salvager proportions: source preserved; both previews load without errors", output);
} finally { await browser.close(); await server.close(); }
