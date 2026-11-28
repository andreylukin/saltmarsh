import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { createRealtimeShop } from "./realtime-shop-sim.js";
import { createShopPresentation } from "./shop-presentation.js";
import { createShopOverlay } from "./shop-overlay.js";

// The scene and controls consume the same game-owned simulation.
export async function startShop3d(host, game, { wares, ledger, day, onSale, onLedger, onEnd }) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const [character, library] = await Promise.all([
    loader.loadAsync("/models/adventurers/Rogue_Hooded.glb"),
    loader.loadAsync("/models/anims/humanoid.glb"),
  ]);
  const canvas = document.createElement("canvas");
  canvas.className = "view"; canvas.setAttribute("aria-label", "The shop, with customers and displays");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  const scene = new THREE.Scene(); scene.background = new THREE.Color("#526d70");
  const camera = new THREE.OrthographicCamera(-240, 240, 160, -160, 1, 1200);
  camera.position.set(240, 490, 503); camera.lookAt(240, 0, 160);
  const presentation = createShopPresentation({ character: character.scene, animations: library.animations, items: game.ITEMS });
  scene.add(presentation.group);
  const sim = createRealtimeShop(game, { wares, ledger, seed: day, onEvent(event) {
    if (event.type === "sale") onSale(event.price, event.wareId);
    if (event.type === "pickup") onLedger(sim.state.ledger);
  } });
  const layout = document.createElement("div"); layout.className = "shop";
  const controls = document.createElement("div");
  layout.append(canvas, controls); host.replaceChildren(layout);
  let frame = 0, last = 0, elapsed = 0, lastUi = 0, finished = false;
  const ui = createShopOverlay(controls, sim, game, { onClose: finish });
  function finish() {
    if (finished) return;
    finished = true; cancelAnimationFrame(frame); ui.destroy(); presentation.dispose(); renderer.dispose();
    character.scene.traverse((object) => { if (object.isMesh) { object.geometry.dispose(); const materials = Array.isArray(object.material) ? object.material : [object.material]; materials.forEach((m) => m.dispose()); } });
    host.replaceChildren();
    onLedger(sim.state.ledger);
    onEnd(sim.state.wares.filter((ware) => !ware.sold).map(({ key, salted }) => ({ key, salted })));
  }
  canvas.addEventListener("webglcontextlost", (event) => { event.preventDefault(); finish(); });
  function tick(now) {
    if (finished) return;
    const dt = last ? Math.min((now - last) / 1000, 0.1) : 0; last = now; elapsed += dt;
    while (elapsed >= 1 / 60) { sim.tick(); elapsed -= 1 / 60; }
    presentation.update(sim.state, dt);
    const width = canvas.clientWidth, height = width * 2 / 3;
    if (width && (canvas.width !== Math.round(width * renderer.getPixelRatio()) || canvas.height !== Math.round(height * renderer.getPixelRatio()))) renderer.setSize(width, height, false);
    renderer.render(scene, camera);
    if (now - lastUi > 200) { ui.update(); lastUi = now; }
    frame = requestAnimationFrame(tick);
  }
  frame = requestAnimationFrame(tick);
}
