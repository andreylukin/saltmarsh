// Exploratory review only: this does not certify fit, weights or game readiness.
import { chromium } from "playwright";
import { createServer } from "vite";
import { resolve } from "node:path";

const adult = "/Users/andrey/Documents/Codex/2026-11-27/lo-2/work/ara-benchmark.mcxYH7/source/benchmark/Saltmarsh_candidate_benchmark_only.glb";
const coat = resolve("art/lookdev/adult-oilskin/upstream-trenchcoat.glb");
const server = await createServer({ server: { host: "127.0.0.1", port: 0, fs: { allow: [process.cwd(), resolve(adult, "..") ] } }, logLevel: "error" });
await server.listen();
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
try {
  const page = await browser.newPage({ viewport: { width: 880, height: 800 } });
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.fulfill({ status: 200, body: "" }));
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?lookdev`);
  const report = await page.evaluate(async ({ adult, coat, base, coatScale }) => {
    const THREE = await import(`${base}/three.js`);
    const { GLTFLoader } = await import(`${base}/three_addons_loaders_GLTFLoader__js.js`);
    const { retargetClip } = await import(`${base}/three_addons_utils_SkeletonUtils__js.js`);
    const loader = new GLTFLoader(), hero = await loader.loadAsync(`/@fs${adult}`), clothing = await loader.loadAsync(`/@fs${coat}`);
    let heroMesh, coatMesh;
    hero.scene.traverse((o) => { if (o.isSkinnedMesh && !heroMesh) heroMesh = o; });
    clothing.scene.traverse((o) => { if (o.isSkinnedMesh && !coatMesh) coatMesh = o; });
    if (!heroMesh || !coatMesh) throw Error("Missing a skin");
    const names = { pelvis: "Hips", spine_01: "Spine", spine_02: "Spine1", spine_03: "Spine2", neck_01: "Neck", head: "Head", clavicle_l: "LeftShoulder", upperarm_l: "LeftArm", lowerarm_l: "LeftForeArm", hand_l: "LeftHand", thumb_01_l: "LeftHand", clavicle_r: "RightShoulder", upperarm_r: "RightArm", lowerarm_r: "RightForeArm", hand_r: "RightHand", thumb_01_r: "RightHand", thigh_l: "LeftUpLeg", calf_l: "LeftLeg", foot_l: "LeftFoot", ball_l: "LeftToeBase", thigh_r: "RightUpLeg", calf_r: "RightLeg", foot_r: "RightFoot", ball_r: "RightToeBase" };
    clothing.scene.scale.setScalar(coatScale);
    const scene = new THREE.Scene(); scene.background = new THREE.Color("#182331"); scene.add(hero.scene, clothing.scene);
    scene.add(new THREE.HemisphereLight(0xc7d8ed, 0x59432e, 2));
    const light = new THREE.DirectionalLight(0xffd6a8, 2); light.position.set(2, 4, 3); scene.add(light);
    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); renderer.setSize(220, 220);
    const atlas = document.createElement("canvas"); atlas.width = 660; atlas.height = 660; document.body.replaceChildren(atlas);
    const ctx = atlas.getContext("2d"), poses = ["Idle", "Run", "Sword slash"], angles = [0, Math.PI / 2, Math.PI], details = [];
    for (const [i, name] of poses.entries()) {
      const original = THREE.AnimationClip.findByName(hero.animations, name); if (!original) throw Error(`Missing ${name}`);
      const mapped = retargetClip(coatMesh, heroMesh, original, { names, hip: "Hips", fps: 30 });
      const humanMixer = new THREE.AnimationMixer(hero.scene), coatMixer = new THREE.AnimationMixer(coatMesh);
      humanMixer.clipAction(original).play(); coatMixer.clipAction(mapped).play();
      humanMixer.setTime(original.duration * 0.5); coatMixer.setTime(original.duration * 0.5);
      scene.updateMatrixWorld(true);
      const humanBounds = new THREE.Box3().setFromObject(hero.scene, true), coatBounds = new THREE.Box3().setFromObject(clothing.scene, true);
      details.push({ name, mappedTracks: mapped.tracks.length, human: humanBounds.getSize(new THREE.Vector3()).toArray(), coat: coatBounds.getSize(new THREE.Vector3()).toArray() });
      for (const [j, angle] of angles.entries()) {
        const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
        camera.position.set(Math.sin(angle) * 4.4, 2.2, Math.cos(angle) * 4.4); camera.lookAt(0, 0.95, 0);
        renderer.render(scene, camera); ctx.drawImage(renderer.domElement, i * 220, j * 220);
      }
      humanMixer.stopAllAction(); coatMixer.stopAllAction();
    }
    renderer.dispose(); return details;
  }, { adult, coat, base: `/@fs/${process.cwd()}/node_modules/.vite/deps`, coatScale: 1.08 });
  await page.locator("canvas").last().screenshot({ path: "art/lookdev/adult-oilskin/retarget-review-v2.png" });
  console.log(JSON.stringify(report));
} finally { await browser.close(); await server.close(); }
