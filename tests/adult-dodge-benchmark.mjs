// Rebuild and review the experimental clip against its exact source assets.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { createServer } from "vite";
import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";

const server = await createServer({ server: { host: "127.0.0.1", port: 0 }, logLevel: "error" });
await server.listen();
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
  const errors = []; page.on("pageerror", (error) => errors.push(error.message));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.fulfill({ status: 200, body: "" }));
  for (const [name, path] of [
    ["adult", resolve("public/experimental/adult-benchmark.glb")],
    ["mannequin", resolve("art/source/kinemiq-dodge/KinemIQ_Mannequin.glb")],
    ["dodge", resolve("art/source/kinemiq-dodge/Dodge_roll.glb")],
  ]) await page.route(`**/${name}-benchmark.glb`, (route) => route.fulfill({ path }));
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?2d`);
  const result = await page.evaluate(async (base) => {
    const THREE = await import(`${base}/three.js`);
    const { GLTFLoader } = await import(`${base}/three_addons_loaders_GLTFLoader__js.js`);
    const { MeshoptDecoder } = await import(`${base}/three_addons_libs_meshopt___decoder__module__js.js`);
    const { retargetAdultDodge } = await import("/adult-animation-adapter.js");
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const [adult, source, dodge] = await Promise.all(["adult", "mannequin", "dodge"].map((name) => loader.loadAsync(`/${name}-benchmark.glb`)));
    const clip = retargetAdultDodge(adult.scene, source.scene, dodge.animations[0]);
    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); renderer.setSize(200, 200);
    const atlas = document.createElement("canvas"); atlas.width = 1200; atlas.height = 600; document.body.replaceChildren(atlas);
    const ctx = atlas.getContext("2d"), scene = new THREE.Scene(); scene.background = new THREE.Color("#182331"); scene.add(adult.scene);
    scene.add(new THREE.HemisphereLight(0xc7d8ed, 0x59432e, 2));
    const light = new THREE.DirectionalLight(0xffd6a8, 2); light.position.set(2, 4, 3); scene.add(light);
    const mixer = new THREE.AnimationMixer(adult.scene); mixer.clipAction(clip).play();
    const sizes = [];
    for (let frame = 0; frame < 6; frame++) {
      mixer.setTime(clip.duration * frame / 6); adult.scene.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(adult.scene, true), size = box.getSize(new THREE.Vector3());
      sizes.push({ size: size.toArray(), minY: box.min.y, maxY: box.max.y });
      for (const [row, angle] of [0, Math.PI / 2, Math.PI].entries()) {
        const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100); camera.position.set(Math.sin(angle) * 4, 2.1, Math.cos(angle) * 4); camera.lookAt(0, 1, 0);
        renderer.render(scene, camera); ctx.drawImage(renderer.domElement, frame * 200, row * 200);
      }
    }
    const contacts = [];
    for (let frame = 0; frame <= 60; frame++) {
      mixer.setTime(clip.duration * Math.min(frame / 60, 0.99999)); adult.scene.updateMatrixWorld(true);
      contacts.push(new THREE.Box3().setFromObject(adult.scene, true).min.y);
    }
    renderer.dispose(); return { duration: clip.duration, tracks: clip.tracks.length, clipJSON: THREE.AnimationClip.toJSON(clip), sizes, contacts };
  }, `/@fs/${process.cwd()}/node_modules/.vite/deps`);
  const dir = await mkdtemp(join(tmpdir(), "saltmarsh-dodge-review-"));
  await page.locator("canvas").screenshot({ path: join(dir, "dodge.png") });
  const baked = JSON.parse(await readFile("public/models/anims/adult-dodge.json", "utf8"));
  assert.equal(result.clipJSON.tracks.length, baked.tracks.length);
  for (const [i, track] of result.clipJSON.tracks.entries()) {
    const expected = baked.tracks[i];
    assert.equal(track.name, expected.name);
    assert.equal(track.values.length, expected.values.length);
    assert.ok(track.values.every((value, index) => Math.abs(value - expected.values[index]) < 0.0001), `${track.name} matches the baked clip`);
  }
  await writeFile(join(dir, "dodge.json"), JSON.stringify(result.clipJSON));
  delete result.clipJSON;
  assert.deepEqual(errors, []); assert.ok(result.tracks >= 20); assert.ok(Math.abs(result.duration - 0.3) < 0.001);
  assert.ok(result.sizes.every(({ size, minY }) => size.every(Number.isFinite) && Math.abs(minY) < 0.02));
  assert.ok(result.contacts.every((minY) => Number.isFinite(minY) && Math.abs(minY) < 0.05), `dodge remains near the ground between keyframes: ${Math.min(...result.contacts)}..${Math.max(...result.contacts)}`);
  result.contactRange = [Math.min(...result.contacts), Math.max(...result.contacts)]; delete result.contacts;
  console.log(JSON.stringify({ ...result, screenshot: join(dir, "dodge.png"), animation: join(dir, "dodge.json") }));
} finally { await browser.close(); await server.close(); }
