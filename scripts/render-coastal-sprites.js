import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { applyPeriodWorkwearStudy } from "../prototype/period-workwear-study.js";

export async function bakeCoastalSprites() {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const [person, mask, benchmark, gear] = await Promise.all([
    loader.loadAsync("/experimental/panel-mesh-clearance.glb"),
    loader.loadAsync("/experimental/rigged-mask-study.glb"),
    loader.loadAsync("/experimental/adult-benchmark.glb"),
    loader.loadAsync("/experimental/rigged-equipment-study.glb"),
  ]);
  await applyPeriodWorkwearStudy(person.scene);
  gear.scene.traverse(node => {
    if (node.isMesh && !/satchel/i.test(node.name)) node.visible = false;
  });
  person.scene.traverse(node => {
    if (node.isMesh && node.material.name === "Untextured cloth") {
      node.material.color.set("#565932");
      node.material.roughness = .64;
    }
  });
  const find = (source, name) => {
    const clip = THREE.AnimationClip.findByName(source.animations, name);
    if (!clip) throw new Error(`Missing sprite clip ${name}`);
    return clip;
  };
  const clips = [
    { name: "idle", clip: find(person, "Idle"), frames: 8 },
    { name: "run", clip: find(person, "Run"), frames: 10 },
    { name: "dash", clip: find(person, "Dodge with coat correction"), frames: 10 },
    { name: "swing_1", clip: find(benchmark, "Sword slash"), frames: 10 },
  ];
  const tile = 80;
  const directions = 8;
  const rows = clips.reduce((sum, mode) => sum + mode.frames, 0);
  const atlas = document.createElement("canvas");
  atlas.width = tile * directions * 2;
  atlas.height = tile * rows;
  const context = atlas.getContext("2d");
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(tile, tile, false);
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xc2d9ec, 0x78604b, 2.6));
  const key = new THREE.DirectionalLight(0xffdeb0, 3.2);
  key.position.set(-2, 6, 5);
  const rim = new THREE.DirectionalLight(0xc0e6e7, 1.9);
  rim.position.set(2, 5, -4);
  const turntable = new THREE.Group();
  turntable.add(person.scene, mask.scene, gear.scene);
  scene.add(turntable, key, rim);
  const mixers = [person.scene, mask.scene, gear.scene].map(model => new THREE.AnimationMixer(model));
  const span = 2.45;
  const half = span / 2;
  const camera = new THREE.OrthographicCamera(-half, half, half, -half, .1, 20);
  camera.position.set(0, 5.6, Math.hypot(197, 281));
  camera.position.z *= .01;
  camera.lookAt(0, .7, 0);
  camera.updateMatrixWorld();
  const anchor = (.5 + .5 * new THREE.Vector3().project(camera).y);
  let row = 0;
  const states = {};
  for (const {name, clip, frames} of clips) {
    states[name] = {row, frames, duration: clip.duration};
    // The props share the same adult skeleton. Remove the coat morph channel from their clips.
    const rigOnly = new THREE.AnimationClip(name, clip.duration, clip.tracks.filter(track => !track.name.includes(".morphTargetInfluences")));
    mixers.forEach((mixer, index) => {
      mixer.stopAllAction();
      mixer.clipAction(index === 0 ? clip : rigOnly).play();
    });
    for (let frame = 0; frame < frames; frame++) {
      for (const mixer of mixers) mixer.setTime(clip.duration * frame / frames);
      for (let angle = 0; angle < directions; angle++) {
        turntable.rotation.y = angle * Math.PI * 2 / directions;
        for (let masked = 0; masked < 2; masked++) {
          mask.scene.visible = Boolean(masked);
          renderer.render(scene, camera);
          context.drawImage(renderer.domElement, (angle + masked * directions) * tile, (row + frame) * tile);
        }
      }
    }
    row += frames;
  }
  renderer.dispose();
  return { pixels: atlas.toDataURL("image/webp", .94), manifest: { tile, directions, rows, span, anchor, states } };
}
