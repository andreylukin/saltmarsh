import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';

const canvas = document.querySelector('#scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.setClearColor(0x14201e);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
const scene = new THREE.Scene();
scene.add(new THREE.HemisphereLight(0xc3d6cc, 0x342d20, 2));
const key = new THREE.DirectionalLight(0xffe0b9, 3); key.position.set(-4, 6, 7); scene.add(key);
const rim = new THREE.DirectionalLight(0x8ab8b1, 2); rim.position.set(4, 4, -5); scene.add(rim);
const camera = new THREE.PerspectiveCamera(34, 1, .1, 100);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true; controls.target.set(0, 1, 0); controls.minDistance = 2.5; controls.maxDistance = 16; controls.maxPolarAngle = Math.PI * .49;
function view(game = false) {
  camera.position.set(game ? 6 : 0, game ? 8 : 2.8, game ? 8 : 7.8);
  controls.target.set(0, .98, 0); controls.update();
  document.querySelector('#game').setAttribute('aria-pressed', game);
  document.querySelector('#studio').setAttribute('aria-pressed', !game);
}
document.querySelector('#studio').onclick = () => view(false);
document.querySelector('#game').onclick = () => view(true);
document.querySelector('#reset').onclick = () => view(document.querySelector('#game').getAttribute('aria-pressed') === 'true');
view();
const colors = [0x8a9275, 0xa78a6d, 0x728587];
new GLTFLoader().load('/experimental/coastal-repairer-study.glb', gltf => {
  const idle = THREE.AnimationClip.findByName(gltf.animations, 'Idle');
  for (let index = 0; index < 3; index++) {
    const group = new THREE.Group(); group.position.x = (index - 1) * 2.1;
    const person = clone(gltf.scene);
    person.traverse(node => {
      if (node.isMesh && node.name === 'Oilskin_candidate_v5') {
        node.material = node.material.clone();
        node.material.color.setHex(colors[index]);
      }
      if (node.isMesh && node.name === 'Panoramic_mask_03') {
        // The source filter texture is magenta; use a muted placeholder while its material is rebuilt.
        node.material = node.material.clone();
        node.material.map = null;
        node.material.color.setHex(0x595440);
      }
    });
    // The same posed garment and mask are used for each color comparison.
    if (idle) { const mixer = new THREE.AnimationMixer(person); mixer.clipAction(idle).play(); mixer.update(.2); }
    person.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(person);
    const size = bounds.getSize(new THREE.Vector3());
    const scale = 1.76 / size.y;
    person.scale.setScalar(scale);
    person.position.set(-bounds.getCenter(new THREE.Vector3()).x * scale, -bounds.min.y * scale, 0);
    group.add(person); scene.add(group);
  }
  document.querySelector('#status').textContent = 'Drag to orbit · scroll to zoom';
}, undefined, error => {
  console.error('Could not load the character study', error);
  document.querySelector('#status').textContent = 'Could not load the character study. Refresh to retry.';
});
function resize() { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); }
addEventListener('resize', resize); resize(); renderer.setAnimationLoop(() => { controls.update(); renderer.render(scene, camera); });
