import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { loadExperimentalAdult } from "./experimental-adult-loader.js";

// A small walkable 2.5D scene. Transactions remain owned by main.js.
export function createCoastHouse(section, onInteract) {
  const previous = [...section.children].map((node) => [node, node.hidden]);
  previous.forEach(([node]) => { node.hidden = true; });
  const container = document.createElement("div");
  container.dataset.view = "coast-house";
  Object.assign(container.style, { display: "flex", flexDirection: "column", height: "100%", minHeight: "0" });
  const toolbar = document.createElement("div"); toolbar.className = "hud";
  const status = document.createElement("span"); status.setAttribute("role", "status");
  status.textContent = "Walk with WASD or arrows. Press E near a station.";
  toolbar.append(status);
  const stage = document.createElement("div"); stage.className = "stage";
  Object.assign(stage.style, { position: "relative", display: "block", flex: "1", minHeight: "0" });
  const canvas = document.createElement("canvas");
  canvas.width = 1200; canvas.height = 700; canvas.tabIndex = 0;
  canvas.setAttribute("aria-label", "Walkable team house. Use WASD or arrow keys, and E to interact.");
  Object.assign(canvas.style, { width: "100%", height: "100%", display: "block", touchAction: "none" });
  stage.append(canvas);
  const hint = document.createElement("p"); hint.className = "hint";
  hint.textContent = "WASD or arrows: walk · E: interact · Use the station buttons to interact directly";
  container.append(toolbar, stage, hint); section.append(container);

  const stations = [
    { id: "research", label: "Research table", x: -3.1, z: -1.5 },
    { id: "market", label: "Dockside buyer", x: 3.1, z: -1.5 },
    { id: "exit", label: "Leave for coast", x: 0, z: 3.65 },
  ];
  let paused = false, disposed = false, animation = null, player = null, previousTime = 0;
  const held = new Set();
  const activate = (id) => { if (disposed || paused) return; held.clear(); onInteract(id); };
  for (const station of stations) {
    const b = document.createElement("button"); b.type = "button"; b.className = "btn ghost";
    b.textContent = station.label; b.addEventListener("click", () => activate(station.id)); toolbar.append(b);
  }

  const scene = new THREE.Scene(); scene.background = new THREE.Color("#111b23");
  const camera = new THREE.OrthographicCamera(-7.8, 7.8, 4.55, -4.55, 0.1, 100);
  camera.position.set(11, 13, 15); camera.lookAt(0, 0, 0);
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); }
  catch (error) { container.remove(); previous.forEach(([node, wasHidden]) => { node.hidden = wasHidden; }); throw error; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  scene.add(new THREE.HemisphereLight(0xb1c7d0, 0x30241a, 1.5));
  const key = new THREE.DirectionalLight(0xffd3a0, 2.2); key.position.set(-3, 8, 5); scene.add(key);
  const materials = new Map();
  const mat = (color) => { if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({ color, roughness: 0.86 })); return materials.get(color); };
  const box = new THREE.BoxGeometry(1, 1, 1);
  const piece = (color, x, y, z, w, h, d) => { const mesh = new THREE.Mesh(box, mat(color)); mesh.position.set(x, y, z); mesh.scale.set(w, h, d); scene.add(mesh); return mesh; };
  // Weathered floor, two walls and a low front edge keep the interior readable.
  piece("#4b4036", 0, -0.12, 0, 11, 0.24, 8.8);
  for (let i = 0; i < 20; i++) piece(i % 3 === 0 ? "#695344" : "#59483a", 0, 0.012, -4.15 + i * 0.43, 10.8, 0.025, 0.4);
  piece("#635f55", 0, 1.35, -4.35, 11, 2.7, 0.22);
  piece("#57554d", -5.4, 1.35, 0, 0.22, 2.7, 8.7);
  piece("#352d26", 0, 0.16, 4.25, 11, 0.32, 0.15);
  // Window and the research and market tables provide distinct landmarks.
  piece("#b09b74", -1, 1.75, -4.2, 1.5, 1.1, 0.06);
  piece("#324550", -1, 1.75, -4.15, 1.25, 0.86, 0.04);
  piece("#8d7859", -1, 1.75, -4.1, 0.035, 0.86, 0.04);
  piece("#644833", -3.1, 0.8, -1.5, 2.4, 0.16, 1.25);
  piece("#3c3029", -4.0, 0.36, -1.5, 0.13, 0.72, 0.9);
  piece("#3c3029", -2.2, 0.36, -1.5, 0.13, 0.72, 0.9);
  piece("#b9a582", -3.25, 0.9, -1.5, 0.7, 0.05, 0.5);
  piece("#67786b", -2.65, 0.92, -1.3, 0.23, 0.12, 0.22);
  piece("#75533a", 3.1, 0.8, -1.5, 2.4, 0.16, 1.25);
  piece("#3c3029", 2.2, 0.36, -1.5, 0.13, 0.72, 0.9);
  piece("#3c3029", 4.0, 0.36, -1.5, 0.13, 0.72, 0.9);
  piece("#a98d5e", 2.6, 0.9, -1.45, 0.5, 0.06, 0.35);
  piece("#626963", 3.5, 0.95, -1.5, 0.3, 0.2, 0.3);
  piece("#704c32", 0, 1.2, 4.1, 1.65, 2.4, 0.16);
  piece("#c9a66c", 0.56, 1.1, 3.98, 0.08, 0.08, 0.06);
  for (const station of stations) {
    const marker = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.52, 32), new THREE.MeshBasicMaterial({ color: 0xcdb07b, side: THREE.DoubleSide }));
    marker.rotation.x = -Math.PI / 2; marker.position.set(station.x, 0.045, station.z + (station.id === "exit" ? -0.6 : 0.95)); scene.add(marker);
    const label = document.createElement("span"); label.textContent = station.label;
    Object.assign(label.style, { position: "absolute", transform: "translate(-50%, -50%)", padding: "2px 6px", color: "#f3e5cf", background: "#101923dd", fontSize: "13px", pointerEvents: "none", whiteSpace: "nowrap" });
    stage.append(label); station.labelElement = label;
  }

  const actor = new THREE.Group(); actor.position.set(0, 0.04, 1.2); scene.add(actor);
  const placeholder = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.75, 4, 8), mat("#45564d"));
  placeholder.position.y = 0.8; actor.add(placeholder);
  function releaseModel(model) {
    const geometries = new Set(), modelMaterials = new Set(), textures = new Set();
    model.traverse((object) => {
      if (!object.isMesh) return;
      geometries.add(object.geometry);
      for (const material of [].concat(object.material || [])) {
        modelMaterials.add(material);
        for (const value of Object.values(material)) if (value?.isTexture) textures.add(value);
      }
    });
    geometries.forEach((geometry) => geometry.dispose());
    modelMaterials.forEach((material) => material.dispose()); textures.forEach((texture) => texture.dispose());
  }
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  loadExperimentalAdult(loader).then((loaded) => {
    if (disposed) { loaded.animation.dispose(); releaseModel(loaded.model); return; }
    actor.remove(placeholder); placeholder.geometry.dispose(); player = loaded.model; animation = loaded.animation; actor.add(player);
    canvas.dataset.characterReady = "true";
  }).catch(() => { canvas.dataset.characterReady = "fallback"; });

  const resize = () => {
    const w = Math.max(1, stage.clientWidth), h = Math.max(1, stage.clientHeight), aspect = w / h;
    camera.left = -4.8 * aspect; camera.right = 4.8 * aspect; camera.top = 4.8; camera.bottom = -4.8;
    camera.updateProjectionMatrix(); renderer.setSize(w, h, false);
    camera.updateMatrixWorld();
    for (const station of stations) {
      const p = new THREE.Vector3(station.x, station.id === "exit" ? 2.6 : 1.3, station.z).project(camera);
      station.labelElement.style.left = `${(p.x + 1) * 50}%`;
      station.labelElement.style.top = `${(1 - p.y) * 50}%`;
    }
  };
  const observer = new ResizeObserver(resize); observer.observe(stage); resize();
  const keydown = (event) => {
    if (paused || disposed || event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
    if (["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "KeyE"].includes(event.code)) event.preventDefault();
    if (event.code === "KeyE" && !event.repeat) { const near = closest(); if (near) activate(near.id); return; }
    held.add(event.code);
  };
  const keyup = (event) => held.delete(event.code);
  const blur = () => held.clear();
  window.addEventListener("keydown", keydown); window.addEventListener("keyup", keyup); window.addEventListener("blur", blur);
  function closest() {
    return stations.map((s) => ({ ...s, distance: Math.hypot(actor.position.x - s.x, actor.position.z - s.z) })).filter((s) => s.distance < 1.65).sort((a, b) => a.distance - b.distance)[0];
  }
  const forward = new THREE.Vector3(-11, 0, -15).normalize();
  const right = new THREE.Vector3(-forward.z, 0, forward.x);
  const direction = new THREE.Vector3();
  renderer.setAnimationLoop((now) => {
    const dt = previousTime ? Math.min((now - previousTime) / 1000, 0.05) : 0; previousTime = now;
    direction.set(0, 0, 0);
    if (!paused) {
      if (held.has("KeyW") || held.has("ArrowUp")) direction.add(forward);
      if (held.has("KeyS") || held.has("ArrowDown")) direction.sub(forward);
      if (held.has("KeyD") || held.has("ArrowRight")) direction.add(right);
      if (held.has("KeyA") || held.has("ArrowLeft")) direction.sub(right);
      if (direction.lengthSq()) {
        direction.normalize();
        const blocked = (x, z) => [-3.1, 3.1].some((tableX) => Math.abs(x - tableX) < 1.4 && Math.abs(z + 1.5) < 0.83);
        const x = THREE.MathUtils.clamp(actor.position.x + direction.x * dt * 2.8, -4.85, 4.85);
        if (!blocked(x, actor.position.z)) actor.position.x = x;
        const z = THREE.MathUtils.clamp(actor.position.z + direction.z * dt * 2.8, -3.6, 3.8);
        if (!blocked(actor.position.x, z)) actor.position.z = z;
        actor.rotation.y = Math.atan2(direction.x, direction.z);
      }
      const near = closest(); status.textContent = near ? `Press E: ${near.label}` : "Walk with WASD or arrows. Press E near a station.";
      canvas.dataset.near = near?.id || "";
      canvas.dataset.position = `${actor.position.x.toFixed(2)},${actor.position.z.toFixed(2)}`;
    }
    animation?.update({ moving: !paused && direction.lengthSq() > 0 }, dt);
    renderer.render(scene, camera);
  });
  canvas.dataset.houseReady = "true";
  return {
    pause() { paused = true; held.clear(); },
    resume() { paused = false; canvas.focus(); },
    dispose() {
      disposed = true; held.clear(); renderer.setAnimationLoop(null); observer.disconnect();
      window.removeEventListener("keydown", keydown); window.removeEventListener("keyup", keyup); window.removeEventListener("blur", blur);
      animation?.dispose(); if (player) { actor.remove(player); releaseModel(player); }
      scene.traverse((object) => { if (object.isMesh && object.geometry !== box) { object.geometry?.dispose(); if (object.material?.isMeshBasicMaterial) object.material.dispose(); } });
      box.dispose(); materials.forEach((m) => m.dispose()); renderer.dispose(); container.remove();
      previous.forEach(([node, wasHidden]) => { node.hidden = wasHidden; });
    },
  };
}
