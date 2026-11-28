import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { createShopPresentation } from '../prototype/shop-presentation.js';

const bytes = await readFile('public/models/anims/humanoid.glb');
const library = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
const presentation = createShopPresentation({ character: library.scene, animations: library.animations, items: { coin: { color: '#ffd23f' } } });
const scene = new THREE.Scene(); scene.add(presentation.group);
const displays = presentation.group.children.filter(child => child.geometry?.type === 'OctahedronGeometry');
const baseChildren = presentation.group.children.length;
const state = {
  wares: [{ id: 0, key: 'coin', sold: 0 }],
  pedestals: [{ id: 0, x: -3, z: -1, wareId: 0, reservedBy: null }],
  customers: [{ id: 'a', x: 0, z: 4, status: 'entering', mood: null, wareId: null }],
};
presentation.update(state, 0.016);
assert.equal(displays[0].visible, true);
assert.equal(presentation.group.children.length, baseChildren + 1);
const actor = presentation.group.children.at(-1);
assert.deepEqual(actor.position.toArray(), [240, 0, 272]);
state.pedestals[0].reservedBy = 'a';
state.customers[0].status = 'browsing';
presentation.update(state, 0.016);
assert.equal(displays[0].visible, true); // Reserved stock remains until pickup.
Object.assign(state.customers[0], { x: 1, status: 'toCounter', mood: 'happy', wareId: 0 });
presentation.update(state, 0.016);
assert.equal(displays[0].visible, false);
assert.equal(actor.position.x, 270);
assert.equal(actor.children[1].visible, true);
assert.equal(actor.children[2].visible, true);
state.pedestals[0].reservedBy = null;
state.customers[0].status = 'leaving';
presentation.update(state, 0.016);
assert.equal(displays[0].visible, true); // An unsold item returns to its display.
assert.equal(actor.children[2].visible, false);
state.customers = [];
presentation.update(state, 0.016);
assert.equal(presentation.group.children.length, baseChildren);
presentation.dispose();
assert.equal(scene.children.length, 0);
console.log('Shop customers, inventory, animation and disposal verified.');
