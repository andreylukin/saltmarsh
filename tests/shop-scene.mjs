import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createShopScene } from '../prototype/shop-scene.js';

const scene = new THREE.Scene();
const shop = createShopScene(); scene.add(shop.group);
assert.equal(shop.pedestals.length, 4);
assert.equal(new Set(shop.pedestals.map(({ x, z }) => `${x},${z}`)).size, 4);
assert.ok(shop.group.children.some(child => child.isHemisphereLight));
assert.ok(shop.group.children.some(child => child.isDirectionalLight));
assert.ok(shop.group.children.some(child => child.isPointLight));
assert.ok(shop.group.children.filter(child => child.isMesh).length > 30);
assert.ok(shop.entrance.z > shop.counter.z);
shop.dispose();
assert.equal(scene.children.length, 0);
console.log('Shop set, lighting, interaction positions and disposal verified.');
