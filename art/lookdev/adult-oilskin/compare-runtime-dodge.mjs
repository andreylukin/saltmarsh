// Record runtime joint positions for comparison with the Blender review action.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import * as THREE from 'three';
import { readFile, writeFile } from 'node:fs/promises';

const doc = await new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder })
  .read('public/experimental/adult-benchmark.glb');
const nodes = doc.getRoot().listNodes();
const objects = new Map(nodes.map(node => [node, new THREE.Object3D()]));
for (const node of nodes) {
  const object = objects.get(node);
  object.name = node.getName();
  object.position.fromArray(node.getTranslation());
  object.quaternion.fromArray(node.getRotation());
  object.scale.fromArray(node.getScale());
  for (const child of node.listChildren()) object.add(objects.get(child));
}
const root = new THREE.Group();
for (const node of nodes) if (!objects.get(node).parent) root.add(objects.get(node));
const clip = THREE.AnimationClip.parse(JSON.parse(await readFile('public/models/anims/adult-dodge.json', 'utf8')));
const mixer = new THREE.AnimationMixer(root);
const action = mixer.clipAction(clip).setLoop(THREE.LoopOnce, 1);
action.clampWhenFinished = true;
action.play();
const names = ['Hips', 'Spine', 'Head', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightArm', 'RightForeArm', 'RightHand', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'RightUpLeg', 'RightLeg', 'RightFoot'];
const result = {};
for (let frame = 0; frame <= 18; frame++) {
  const time = Math.min(frame / 60, clip.duration);
  mixer.setTime(time);
  root.updateMatrixWorld(true);
  const origin = root.getObjectByName('Hips').getWorldPosition(new THREE.Vector3());
  result[time] = {};
  for (const name of names) {
    const position = root.getObjectByName(name).getWorldPosition(new THREE.Vector3()).sub(origin);
    result[time][name] = [position.x, -position.z, position.y];
  }
}
await writeFile('/tmp/saltmarsh-three-dodge.json', JSON.stringify(result));
console.log('Recorded runtime joint positions for 19 dodge samples.');
