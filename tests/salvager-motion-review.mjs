import assert from "node:assert/strict";
import { chromium } from "playwright";
import { createServer } from "vite";
import { mkdtemp } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";

const server = await createServer({ server: { host: "127.0.0.1", port: 0 }, logLevel: "error" });
await server.listen();
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const dir = await mkdtemp(join(tmpdir(), "saltmarsh-motion-review-"));
try {
  const page = await browser.newPage({ viewport: { width: 1100, height: 800 }, reducedMotion: "reduce" });
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.fulfill({ status: 200, body: "" }));
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?lookdev`);
  const results = await page.evaluate(async ({ base, baseline }) => {
    const THREE = await import(`${base}/three.js`);
    const { GLTFLoader } = await import(`${base}/three_addons_loaders_GLTFLoader__js.js`);
    const { MeshoptDecoder } = await import(`${base}/three_addons_libs_meshopt___decoder__module__js.js`);
    const { refineSalvagerProportions } = await import("/salvager-proportions.js");
    const { dressSalvager } = await import("/lookdev.js");
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const clips = (await loader.loadAsync("/models/anims/humanoid.glb")).animations;
    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setSize(220, 220);
    const atlas = document.createElement("canvas"); atlas.width = 880; atlas.height = 1320; document.body.replaceChildren(atlas);
    const context = atlas.getContext("2d"), summaries = [];
    const poses = ["idle", "run", "dash", "swing_1"], angles = [0, Math.PI / 2, Math.PI];
    for (const [variantIndex, filename] of ["Rogue_Hooded.glb", "Rogue.glb"].entries()) {
      const model = (await loader.loadAsync(`/models/adventurers/${filename}`)).scene;
      const changed = baseline ? 0 : refineSalvagerProportions(model); dressSalvager(model);
      const head = model.getObjectByName(filename === "Rogue.glb" ? "Rogue_Head" : "Rogue_Head_Hooded");
      if (!head) throw Error(`Missing head on ${filename}`);
      const scene = new THREE.Scene(); scene.background = new THREE.Color("#182331"); scene.add(model);
      scene.add(new THREE.HemisphereLight(0xc7d8ed, 0x59432e, 2));
      const light = new THREE.DirectionalLight(0xffd6a8, 2); light.position.set(2, 4, 3); scene.add(light);
      for (const [poseIndex, name] of poses.entries()) {
        const clip = THREE.AnimationClip.findByName(clips, name);
        if (!clip) throw Error(`Missing ${name}`);
        const mixer = new THREE.AnimationMixer(model); mixer.clipAction(clip).play();
        for (const t of [0, 0.25, 0.5, 0.75]) {
          mixer.setTime(clip.duration * t); model.updateMatrixWorld(true);
          const box = new THREE.Box3().setFromObject(head, true), center = box.getCenter(new THREE.Vector3());
          const chest = model.getObjectByName("chest").getWorldPosition(new THREE.Vector3());
          const distance = center.distanceTo(chest);
          if (!Number.isFinite(distance) || distance > 1.1) throw Error(`${filename} ${name} head detached: ${distance}`);
          summaries.push({ filename, name, t, distance });
        }
        mixer.setTime(clip.duration * 0.5); model.updateMatrixWorld(true);
        for (const [angleIndex, angle] of angles.entries()) {
          const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
          camera.position.set(Math.sin(angle) * 4, 2.1, Math.cos(angle) * 4); camera.lookAt(0, 1, 0);
          renderer.render(scene, camera); context.drawImage(renderer.domElement, poseIndex * 220, (variantIndex * 3 + angleIndex) * 220);
        }
        mixer.stopAllAction(); mixer.uncacheRoot(model);
      }
      summaries.push({ filename, changed });
    }
    renderer.dispose(); return summaries;
  }, { base: `/@fs/${process.cwd()}/node_modules/.vite/deps`, baseline: process.env.SALVAGER_BASELINE === "1" });
  assert.equal(results.filter((r) => r.changed === (process.env.SALVAGER_BASELINE === "1" ? 0 : 1)).length, 2);
  const max = Math.max(...results.filter((r) => "distance" in r).map((r) => r.distance));
  const image = join(dir, "motions.png"); await page.locator("canvas").last().screenshot({ path: image });
  assert.ok(max < 1.1); console.log(`Hero motion review: 2 variants, 4 clips, 4 samples, 3 views; max head/chest center ${max.toFixed(3)}; ${image}`);
} finally { await browser.close(); await server.close(); }
