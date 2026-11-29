import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import reference from '../art/concepts/character-style-selected.png?url';
import candidates from './coat-candidates.json';

document.querySelector('#reference').src = reference;
const comparison = document.querySelector('#comparison');
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const angles = { front: [0, .25, 4], side: [4, .25, 0], back: [0, .25, -4], game: [2.5, 2.9, 3.4] };
const viewers = [];
let selectedAngle = 'front';

async function show(candidate) {
  const article = document.createElement('article');
  article.innerHTML = '<div class="viewport"><canvas></canvas><span class="state" role="status">Loading mesh…</span></div><div class="copy"><h2></h2><p></p><p><a></a></p></div>';
  article.querySelector('h2').textContent = candidate.title;
  article.querySelector('.copy p').textContent = candidate.description;
  const source = article.querySelector('a');
  source.href = candidate.source;
  source.textContent = candidate.credit;
  const canvas = article.querySelector('canvas');
  canvas.setAttribute('aria-label', candidate.title + ' 3D model');
  comparison.append(article);
  const status = article.querySelector('.state');

  try {
    const { scene: mesh } = await loader.loadAsync(candidate.file);
    const model = new THREE.Group();
    model.add(mesh);
    mesh.rotation.y = candidate.yaw ?? 0;
    model.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(model, true);
    const height = bounds.getSize(new THREE.Vector3()).y;
    if (!(height > 0)) throw new Error('Empty garment bounds');
    model.scale.setScalar(1.8 / height);
    model.position.copy(bounds.getCenter(new THREE.Vector3())).multiplyScalar(-model.scale.x);

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    renderer.setClearColor(0x303b35);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    const scene = new THREE.Scene();
    const key = new THREE.DirectionalLight(0xffe9ce, 2.6);
    key.position.set(-3, 5, 4);
    const fill = new THREE.DirectionalLight(0xd8e5ef, 1.6);
    fill.position.set(3, 3, -4);
    scene.add(model, new THREE.HemisphereLight(0xe1e9dc, 0x746654, 2), key, fill);

    const camera = new THREE.OrthographicCamera(-1, 1, 1.25, -1.25, .1, 20);
    const controls = new OrbitControls(camera, canvas);
    controls.enablePan = false;
    controls.minZoom = .75;
    controls.maxZoom = 3;
    const render = () => renderer.render(scene, camera);
    const setAngle = name => {
      camera.position.set(...angles[name]);
      camera.zoom = 1;
      camera.updateProjectionMatrix();
      controls.update();
      render();
    };
    new ResizeObserver(() => {
      const { clientWidth: width, clientHeight: height } = canvas;
      const halfWidth = Math.max(1.57, 1.25 * width / height);
      const halfHeight = halfWidth * height / width;
      camera.left = -halfWidth;
      camera.right = halfWidth;
      camera.top = halfHeight;
      camera.bottom = -halfHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      render();
    }).observe(canvas);
    controls.addEventListener('change', render);
    viewers.push(setAngle);
    setAngle(selectedAngle);
    status.textContent = '';
    article.dataset.ready = 'true';
  } catch (error) {
    status.textContent = 'Mesh unavailable';
    console.error(candidate.title, error);
  }
}

for (const button of document.querySelectorAll('[data-view]')) {
  button.addEventListener('click', () => {
    selectedAngle = button.dataset.view;
    for (const other of document.querySelectorAll('[data-view]')) other.setAttribute('aria-pressed', String(other === button));
    for (const setAngle of viewers) setAngle(selectedAngle);
  });
}

await Promise.all(candidates.map(show));
document.querySelector('#result').textContent = `${viewers.length} of ${candidates.length} meshes loaded.`;
