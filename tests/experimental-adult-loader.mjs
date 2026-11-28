import assert from "node:assert/strict";
import { chromium } from "playwright";
import { createServer } from "vite";

const server = await createServer({ server: { host: "127.0.0.1", port: 0 }, logLevel: "error" });
await server.listen();
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const errors = []; page.on("pageerror", (error) => errors.push(error.message));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.fulfill({ status: 200, body: "" }));
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?2d`);
  const result = await page.evaluate(async (base) => {
    const THREE = await import(`${base}/three.js`);
    const { GLTFLoader } = await import(`${base}/three_addons_loaders_GLTFLoader__js.js`);
    const { MeshoptDecoder } = await import(`${base}/three_addons_libs_meshopt___decoder__module__js.js`);
    const { loadExperimentalAdult } = await import("/experimental-adult-loader.js");
    const { model, animation } = await loadExperimentalAdult(new GLTFLoader().setMeshoptDecoder(MeshoptDecoder));
    const states = [animation.current];
    animation.update({ moving: true }, 0.02); states.push(animation.current);
    animation.update({ swing: true }, 0.02); states.push(animation.current);
    animation.update({ dash: true }, 0.08); states.push(animation.current);
    animation.update({ dash: true }, 0.08); model.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(model, true);
    animation.update({ dash: true }, 0.3); states.push(animation.current);
    animation.dispose(); return { states, minY: bounds.min.y, maxY: bounds.max.y };
  }, `/@fs/${process.cwd()}/node_modules/.vite/deps`);
  assert.deepEqual(result.states, ["idle", "run", "swing_1", "dash", "idle"]);
  assert.ok(Number.isFinite(result.minY) && Number.isFinite(result.maxY));
  assert.ok(Math.abs(result.minY) < 0.05, `dodge touches ground at ${result.minY}`);
  assert.deepEqual(errors, []);
  console.log(`Experimental adult model loads, transitions through 4 actions and grounds dodge (${result.minY.toFixed(4)} m).`);
} finally { await browser.close(); await server.close(); }
