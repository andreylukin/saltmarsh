import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { loadCoastalPlayerSprite } from './coastal-player-sprite.js';

const pieces = [
  'cliff-straight', 'cliff-outer', 'cliff-inner', 'cliff-cave', 'rocks-small', 'rocks-medium',
  'rocks-large', 'tidal-shelf', 'ground-shingle', 'ground-wet', 'jetty-straight', 'jetty-end',
  'jetty-posts', 'fishing-hut', 'wrecked-rowboat', 'lobster-pot', 'bollard', 'rope-coil',
  'crate', 'barrel', 'oil-drum', 'net-pile', 'harbour-lamp', 'visitor-fragment',
];

const lineup = new URLSearchParams(location.search).has('lineup');
const status = document.querySelector('#status');
const canvas = document.querySelector('#shore');
document.querySelector(lineup ? '#lineup-link' : '#shore-link').setAttribute('aria-current', 'page');

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.shadowMap.enabled = !lineup;

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const models = new Map(await Promise.all(pieces.map(async name => {
  const { scene } = await loader.loadAsync(`/models/coast/${name}.glb`);
  scene.traverse(object => {
    if (object.isMesh) {
      object.castShadow = !name.startsWith('ground-');
      object.receiveShadow = true;
    }
  });
  return [name, scene];
})));

function lightScene(scene) {
  // Match the hemisphere and key in dive3d.js.
  scene.add(new THREE.HemisphereLight(0x9bb9e7, 0x493326, 1.7));
  const key = new THREE.DirectionalLight(0xffc788, 2);
  key.position.set(100, 300, 200);
  scene.add(key);
  return key;
}

function showShore() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#111c2d');
  const key = lightScene(scene);
  // Shift light and target together to cover the 480 × 320 room with shadows.
  key.position.add(new THREE.Vector3(240, 0, 160));
  key.target.position.set(240, 0, 160);
  scene.add(key.target);
  key.castShadow = true;
  Object.assign(key.shadow.camera, { left: -310, right: 310, top: 275, bottom: -275, far: 700 });
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.normalBias = .23;

  function place(name, x, z, angle = 0, y = 0) {
    const model = models.get(name).clone();
    model.position.set(x, y, z);
    model.rotation.y = angle;
    scene.add(model);
  }
  for (let x = 0; x < 480; x += 80) {
    for (let z = 0; z < 320; z += 80) place(z < 240 ? 'ground-shingle' : 'ground-wet', x, z);
  }
  place('cliff-outer', 0, 80, Math.PI / 2);
  for (const x of [80, 160, 320]) place('cliff-straight', x, 0);
  place('cliff-cave', 240, 0);
  place('cliff-outer', 400, 0);
  place('cliff-straight', 480, 80, -Math.PI / 2);

  place('fishing-hut', 369, 86, -.1);
  place('harbour-lamp', 397, 116, -.25);
  place('harbour-lamp', 278, 155, -.4);
  const jettyAngle = -.3;
  function placeOnJetty(name, across, along, y = 0, angle = 0) {
    const sin = Math.sin(jettyAngle), cos = Math.cos(jettyAngle);
    place(name, 260 + across * cos + along * sin, 147 - across * sin + along * cos, jettyAngle + angle, y);
  }
  placeOnJetty('jetty-straight', 0, 0);
  placeOnJetty('jetty-end', 0, 80);
  for (const along of [12, 64, 104, 145]) placeOnJetty('jetty-posts', 0, along, -.7);
  placeOnJetty('bollard', 12, 89, 8);
  placeOnJetty('rope-coil', -3, 92, 8.1, .8);
  place('wrecked-rowboat', 193, 171, -.55);
  place('visitor-fragment', 277, 51, -.25);
  place('tidal-shelf', 134, 173, -.15);
  place('tidal-shelf', 101, 195, .39);
  place('tidal-shelf', 282, 227, 1.2);
  for (const [name, x, z, rotation] of [
    ['lobster-pot', 333, 110, .7], ['lobster-pot', 339, 124, -.4],
    ['net-pile', 181, 183, 1.2], ['crate', 385, 112, .2], ['crate', 384, 120, -.18],
    ['barrel', 399, 96, 0], ['oil-drum', 405, 92, 0], ['oil-drum', 405, 104, .4],
    ['rocks-large', 66, 117, .4], ['rocks-large', 95, 52, .91], ['rocks-large', 445, 82, -.8],
    ['rocks-medium', 80, 145, 2], ['rocks-medium', 117, 128, .7], ['rocks-medium', 181, 45, -1.5],
    ['rocks-medium', 439, 184, -.6], ['rocks-medium', 312, 229, .7], ['rocks-medium', 157, 211, 0],
    ['rocks-small', 109, 70, .66], ['rocks-small', 127, 147, -.27], ['rocks-small', 143, 89, .68],
    ['rocks-small', 235, 49, .12], ['rocks-small', 298, 190, 0], ['rocks-small', 173, 181, 2.1],
    ['rocks-small', 364, 232, 1.5], ['rocks-small', 430, 180, -.44],
  ]) place(name, x, z, rotation);

  // Still water for visual review, with an irregular tide line across the room.
  const water = new THREE.Mesh(new THREE.PlaneGeometry(1380, 1000), new THREE.ShaderMaterial({
    uniforms: {
      deep: { value: new THREE.Color('#24383a') },
      shallows: { value: new THREE.Color('#374a48') },
      foam: { value: new THREE.Color('#798078') },
    },
    vertexShader: `
      varying vec2 coast;
      void main() {
        coast = (modelMatrix * vec4(position, 1.0)).xz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      varying vec2 coast;
      uniform vec3 deep, shallows, foam;
      void main() {
        float tide = 181.0 + coast.x * .12 + 13.0 * sin(coast.x * .030)
          + 5.0 * sin(coast.x * .065);
        float distanceToLand = max(coast.y - tide, max(-coast.x, coast.x - 480.0));
        distanceToLand = max(distanceToLand, -coast.y);
        if (distanceToLand < 0.0) discard;
        float ripple = sin(coast.y * .24 + sin(coast.x * .048) + sin(coast.x * .018) * 1.6);
        float glints = smoothstep(.77, 1.0, ripple) * (.5 + .5 * sin(coast.x * .077 + coast.y * .11));
        vec3 color = mix(shallows, deep, smoothstep(0.0, 65.0, distanceToLand));
        float wash = 1.0 - smoothstep(.8, 3.3 + sin(coast.x * .14), distanceToLand);
        gl_FragColor = vec4(mix(color, foam, wash * .55 + glints * .17), 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  water.rotation.x = -Math.PI / 2;
  water.position.set(240, 1.14, 160);
  scene.add(water);

  // Freeze the follow camera at the center of the room with the lookdev height offset.
  const camera = new THREE.OrthographicCamera(-240, 240, 160, -160, 1, 1200);
  camera.position.set(437, 530, 430);
  camera.lookAt(240, 40, 149);
  camera.zoom = 1.4;
  function draw() {
    const aspect = innerWidth / innerHeight;
    const h = aspect >= 1.5 ? 160 : 240 / aspect;
    Object.assign(camera, { left: -h * aspect, right: h * aspect, top: h, bottom: -h });
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight, false);
    renderer.render(scene, camera);
  }

  return loadCoastalPlayerSprite().then(({ model, animation }) => {
    model.position.set(241, .6, 112);
    camera.updateMatrixWorld();
    const direction = camera.getWorldDirection(new THREE.Vector3());
    animation.update({ heading: -.6, cameraYaw: Math.atan2(-direction.x, -direction.z) }, 0);
    scene.add(model);
    canvas.hidden = false;
    draw();
    addEventListener('resize', draw);
  });
}

function showLineup() {
  const gallery = document.querySelector('#lineup');
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#202b30');
  lightScene(scene);
  const camera = new THREE.OrthographicCamera(-90, 90, 48, -48, 1, 1200);
  renderer.setPixelRatio(1);
  renderer.setSize(340, 150, false);

  for (const [name, model] of models) {
    const bounds = new THREE.Box3().setFromObject(model);
    const center = bounds.getCenter(new THREE.Vector3());
    const span = bounds.getSize(new THREE.Vector3()).length();
    camera.position.copy(center).add(new THREE.Vector3(197, 490, 281));
    camera.lookAt(center);
    camera.zoom = 108 / span;
    camera.updateProjectionMatrix();
    scene.add(model);
    renderer.render(scene, camera);
    scene.remove(model);

    const card = document.createElement('figure');
    const image = document.createElement('canvas');
    image.width = canvas.width;
    image.height = canvas.height;
    image.getContext('2d').drawImage(canvas, 0, 0);
    const label = document.createElement('figcaption');
    label.textContent = name.replaceAll('-', ' ');
    card.append(image, label);
    gallery.append(card);
  }
  gallery.hidden = false;
}

if (lineup) showLineup();
else await showShore();
status.hidden = true;
document.body.dataset.ready = 'true';
