import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { applyPeriodWorkwearStudy } from './period-workwear-study.js';

const renderer = new THREE.WebGLRenderer({ canvas: document.querySelector('#scene'), antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.setClearColor(0x27332e);
const scene = new THREE.Scene();
scene.add(new THREE.HemisphereLight(0xc3d6cc, 0x342d20, 2));
const light = new THREE.DirectionalLight(0xffe0b9, 3); light.position.set(-4, 6, 7); scene.add(light);
const camera = new THREE.PerspectiveCamera(35, 1, .1, 100);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true; controls.target.set(0, .9, 0); controls.minDistance = 1.7; controls.maxDistance = 10;
function view(game) {
  controls.target.set(0, .9, 0);
  // Match the coastline camera direction, framed closer to inspect the coat.
  if (game) camera.position.copy(new THREE.Vector3(197, 490, 281).setLength(5.4)).add(controls.target);
  else camera.position.set(0, 1.75, 3.8);
  controls.update();
}
document.querySelector('#studio').onclick = () => view(false);
document.querySelector('#game').onclick = () => view(true);
view(false);
const loader = new GLTFLoader();
const controlsPanel = document.querySelector('#motion');
const status = document.querySelector('#status');
const playhead = document.querySelector('#playhead');
const pause = document.querySelector('#pause');
const mixers = [];
let actions = [];
let duration = 0;
let lastTime;

async function loadDodge() {
  const response = await fetch('/models/anims/adult-dodge.json');
  if (!response.ok) throw new Error('Could not load the adult dodge');
  return THREE.AnimationClip.parse(await response.json());
}

const params = new URLSearchParams(location.search);
const correctionStudy = params.has('corrected');
const panelStudy = correctionStudy || params.has('panels');
if (panelStudy) {
  document.title = 'Coastline · Sewn panel study';
  document.querySelector('h1').textContent = 'Sewn panel study';
  document.querySelector('#study-description').textContent =
    'Hand-drafted panels settled with Blender cloth. The adult rig drives the coat in motion. Plain material for fit review.';
  const comparison = document.querySelector('#study-link');
  comparison.href = './oilskin-study.html';
  comparison.textContent = 'Earlier trench coat study';
  const variant = document.createElement('a');
  variant.href = correctionStudy ? '?panels' : '?panels&corrected';
  variant.textContent = correctionStudy ? 'Original sewn-panel fit' : 'Coat clearance test';
  comparison.after(' · ', variant);
  if (correctionStudy) {
    document.querySelector('h1').textContent = 'Coat clearance study';
    document.querySelector('#study-description').textContent =
      'Run and dodge use coat shapes fitted against the posed trousers. The deep dodge tuck still clips.';
  }
}

async function loadStudy() {
  const coatPath = correctionStudy ? 'panel-mesh-clearance.glb'
    : panelStudy ? 'panel-drape-study.glb' : 'elvs-oilskin-rig.glb';
  const [character, dodge, equipment] = await Promise.all([
    loader.loadAsync('/experimental/' + coatPath),
    correctionStudy ? null : loadDodge(),
    panelStudy ? [] : Promise.all([
      loader.loadAsync('/experimental/rigged-mask-study.glb'),
      loader.loadAsync('/experimental/rigged-equipment-study.glb'),
    ]),
  ]);
  if (!panelStudy) await applyPeriodWorkwearStudy(character.scene);
  for (const root of [character, ...equipment].map(asset => asset.scene)) {
    scene.add(root);
    mixers.push(new THREE.AnimationMixer(root));
  }
  const dodgeClip = dodge ?? THREE.AnimationClip.findByName(character.animations, 'Dodge with coat correction');
  if (!dodgeClip) throw new Error('Could not load the study dodge');
  return { character, dodge: dodgeClip };
}

loadStudy().then(({ character, dodge }) => {
  for (const button of controlsPanel.querySelectorAll('[data-clip]')) {
    button.onclick = () => {
      const name = button.dataset.clip;
      const clip = name === 'Dodge' ? dodge : THREE.AnimationClip.findByName(character.animations, name);
      if (!clip) return;
      for (const other of controlsPanel.querySelectorAll('[data-clip]')) {
        other.setAttribute('aria-pressed', String(other === button));
      }
      duration = clip.duration;
      actions = mixers.map(mixer => {
        mixer.stopAllAction();
        const action = mixer.clipAction(clip).reset().play();
        // Use a slower review loop for the game's short dodge clip.
        action.timeScale = name === 'Dodge' ? .35 : 1;
        action.paused = pause.getAttribute('aria-pressed') === 'true';
        return action;
      });
      playhead.value = 0;
      status.textContent = name === 'Dodge' ? 'Dodge · slow motion' : name;
    };
  }
  pause.onclick = () => {
    const paused = pause.getAttribute('aria-pressed') !== 'true';
    pause.setAttribute('aria-pressed', String(paused));
    pause.textContent = paused ? 'Play' : 'Pause';
    for (const action of actions) action.paused = paused;
  };
  playhead.oninput = () => {
    if (pause.getAttribute('aria-pressed') !== 'true') pause.click();
    for (const [index, action] of actions.entries()) {
      action.time = Math.min(duration - .00001, Number(playhead.value) * duration / 1000);
      mixers[index].update(0);
    }
  };
  controlsPanel.disabled = false;
  document.querySelector(correctionStudy ? '[data-clip="Dodge"]' : '[data-clip="Run"]').click();
}).catch(error => {
  console.error(error);
  status.textContent = 'Unable to load the study.';
});

function resize() {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
}
addEventListener('resize', resize);
resize();
renderer.setAnimationLoop(time => {
  if (lastTime !== undefined) {
    for (const mixer of mixers) mixer.update(Math.min((time - lastTime) / 1000, .05));
  }
  if (actions.length && !actions[0].paused) playhead.value = Math.round(1000 * actions[0].time / duration);
  lastTime = time;
  controls.update();
  renderer.render(scene, camera);
});
