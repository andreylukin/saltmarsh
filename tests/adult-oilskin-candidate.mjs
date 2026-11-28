import assert from "node:assert/strict";
import { chromium } from "playwright";
import { createServer } from "vite";
import { resolve } from "node:path";

const optimized = process.env.OILSKIN_OPTIMIZED === "1";
const candidate = resolve(`art/lookdev/adult-oilskin/${optimized ? "jacket-optimized.glb" : "Saltmarsh_jacket_candidate_-_benchmark_only.glb"}`);
const server = await createServer({ server: { host: "127.0.0.1", port: 0, fs: { allow: [process.cwd()] } }, logLevel: "error" });
await server.listen();
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
try {
  const page = await browser.newPage({ viewport: { width: 880, height: 800 }, reducedMotion: "reduce" });
  const errors = []; page.on("pageerror", (error) => errors.push(error.message));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.fulfill({ status: 200, body: "" }));
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?lookdev`);
  const result = await page.evaluate(async ({ candidate, base }) => {
    const THREE = await import(`${base}/three.js`);
    const { GLTFLoader } = await import(`${base}/three_addons_loaders_GLTFLoader__js.js`);
    const { MeshoptDecoder } = await import(`${base}/three_addons_libs_meshopt___decoder__module__js.js`);
    const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(`/@fs${candidate}`);
    const scene = new THREE.Scene(); scene.background = new THREE.Color("#182331"); scene.add(gltf.scene);
    scene.add(new THREE.HemisphereLight(0xc7d8ed, 0x59432e, 2));
    const light = new THREE.DirectionalLight(0xffd6a8, 2); light.position.set(2, 4, 3); scene.add(light);
    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); renderer.setSize(220, 220);
    const atlas = document.createElement("canvas"); atlas.width = 660; atlas.height = 660; document.body.replaceChildren(atlas);
    const ctx = atlas.getContext("2d"), poses = ["Idle", "Run", "Sword slash"], angles = [0, Math.PI / 2, Math.PI];
    for (const [i, name] of poses.entries()) {
      const clip = THREE.AnimationClip.findByName(gltf.animations, name); if (!clip) throw Error(`Missing ${name}`);
      const mixer = new THREE.AnimationMixer(gltf.scene); mixer.clipAction(clip).play(); mixer.setTime(clip.duration * 0.5);
      for (const [j, angle] of angles.entries()) {
        const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
        camera.position.set(Math.sin(angle) * 4.4, 2.2, Math.cos(angle) * 4.4); camera.lookAt(0, 0.95, 0);
        renderer.render(scene, camera); ctx.drawImage(renderer.domElement, i * 220, j * 220);
      }
      mixer.stopAllAction(); mixer.uncacheRoot(gltf.scene);
    }
    renderer.dispose(); return { clips: gltf.animations.length, nodes: gltf.scene.children.length };
  }, { candidate, base: `/@fs/${process.cwd()}/node_modules/.vite/deps` });
  assert.ok(result.clips >= 3 && result.nodes > 0); assert.deepEqual(errors, []);
  await page.locator("canvas").last().screenshot({ path: `art/lookdev/adult-oilskin/jacket-review${optimized ? "-optimized" : ""}.png` });
  console.log(`Jacket benchmark loaded, ${result.clips} clips; 3 poses × 3 views rendered.`);
} finally { await browser.close(); await server.close(); }
