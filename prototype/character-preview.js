import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { characterModel } from "./character.js";
import { dressSalvager } from "./lookdev.js";
import { refineSalvagerProportions } from "./salvager-proportions.js";

export function createCharacterPreview(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.setSize(220, 220, false);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.set(3, 2.1, 4); camera.lookAt(0, 1, 0);
  scene.add(new THREE.HemisphereLight(0xc7d8ed, 0x59432e, 2));
  const light = new THREE.DirectionalLight(0xffd6a8, 2); light.position.set(2, 4, 3); scene.add(light);
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const animations = loader.loadAsync("/models/anims/humanoid.glb").then((gltf) => gltf.animations).catch(() => []);
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let model, mixer, frame = 0, lastTime = 0, generation = 0, disposed = false;
  function clearModel() {
    cancelAnimationFrame(frame); frame = 0; lastTime = 0;
    if (mixer) { mixer.stopAllAction(); mixer.uncacheRoot(model); mixer = null; }
    if (!model) return;
    scene.remove(model);
    const geometries = new Set(), materials = new Set(), textures = new Set();
    model.traverse((node) => {
      if (node.geometry) geometries.add(node.geometry);
      for (const material of Array.isArray(node.material) ? node.material : node.material ? [node.material] : []) {
        materials.add(material);
        Object.values(material).forEach((value) => { if (value?.isTexture) textures.add(value); });
      }
    });
    geometries.forEach((item) => item.dispose()); materials.forEach((item) => item.dispose()); textures.forEach((item) => item.dispose());
    model = null;
  }
  function render(now) {
    if (disposed || !model) return;
    if (mixer && !reducedMotion.matches && lastTime) mixer.update(Math.min((now - lastTime) / 1000, 0.05));
    lastTime = now; renderer.render(scene, camera);
    if (mixer && !reducedMotion.matches) frame = requestAnimationFrame(render);
  }
  async function setAppearance(appearance) {
    const current = ++generation;
    const [gltf, clips] = await Promise.all([loader.loadAsync(characterModel(appearance)), animations]);
    if (disposed || current !== generation) {
      const stale = gltf.scene; stale.traverse((node) => { node.geometry?.dispose(); const list = Array.isArray(node.material) ? node.material : node.material ? [node.material] : []; list.forEach((item) => item.dispose()); });
      return;
    }
    clearModel(); model = gltf.scene;
    refineSalvagerProportions(model);
    dressSalvager(model);
    scene.add(model);
    const idle = THREE.AnimationClip.findByName(clips, "idle");
    if (idle) { mixer = new THREE.AnimationMixer(model); mixer.clipAction(idle).play(); mixer.update(0); }
    canvas.dataset.previewAnimation = mixer && !reducedMotion.matches ? "playing" : "static";
    render(performance.now());
  }
  return { setAppearance, dispose() { disposed = true; generation++; clearModel(); renderer.dispose(); } };
}
