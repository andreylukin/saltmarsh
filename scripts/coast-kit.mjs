// Original procedural models for the provisional Strandline coastal kit.
import { mkdir, stat } from 'node:fs/promises';
import * as THREE from 'three';
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { meshopt, weld } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';

const palette = {
  slate: [0x464c50, .9, 0], wet: [0x282f31, .58, 0], sand: [0x62615a, 1, 0],
  wood: [0x534132, .92, 0], endgrain: [0x71604d, .94, 0], tar: [0x292a27, .91, 0],
  rust: [0x583e33, .82, .18], iron: [0x363d3c, .72, .35], rope: [0x7b6d53, 1, 0],
  paint: [0x46534d, .85, 0], amber: [0x8e6539, .55, 0, 0x593517],
  visitor: [0x285f58, .4, .25, 0x168674],
};
const materials = {};
let random, batches;
const between = (a, b) => a + random() * (b - a);

function vertexBatch(key) {
  return batches[key] ??= { positions: [], normals: [], colors: [] };
}
function patch(geometry, key, shade = 1, vertexShade = () => 1) {
  const data = geometry.index ? geometry.toNonIndexed() : geometry;
  const { position, normal } = data.attributes;
  const color = materials[key].clone().multiplyScalar(shade);
  const { positions, normals, colors } = vertexBatch(key);
  for (let i = 0; i < position.count; i++) {
    const factor = vertexShade(i, position.getX(i), position.getY(i), position.getZ(i));
    positions.push(position.getX(i), position.getY(i), position.getZ(i));
    normals.push(normal.getX(i), normal.getY(i), normal.getZ(i));
    colors.push(color.r * factor, color.g * factor, color.b * factor);
  }
}

function face(vertices, key, shade = 1) {
  const geometry = new THREE.BufferGeometry().setAttribute('position',
    new THREE.Float32BufferAttribute(vertices.flat(), 3));
  geometry.computeVertexNormals();
  patch(geometry, key, shade);
}
function quad(a, b, c, d, key, shade) {
  face([a, b, c, a, c, d], key, shade);
}
function box(x, y, z, w, h, d, key, angle = 0, shade = 1) {
  patch(new THREE.BoxGeometry(w, h, d).rotateY(angle).translate(x, y, z), key, shade);
}
function cylinder(x, y, z, top, bottom, h, key, sides = 10) {
  patch(new THREE.CylinderGeometry(top, bottom, h, sides).translate(x, y, z), key);
}
function beam(a, b, width, key, sides = 6) {
  const from = new THREE.Vector3(...a), to = new THREE.Vector3(...b);
  const delta = to.clone().sub(from);
  const rotation = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.clone().normalize());
  const matrix = new THREE.Matrix4().compose(from.lerp(to, .5), rotation, new THREE.Vector3(1, 1, 1));
  patch(new THREE.CylinderGeometry(width, width, delta.length(), sides).applyMatrix4(matrix), key);
}
function tube(points, width, key) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  patch(new THREE.TubeGeometry(curve, points.length * 2, width, 5), key);
}
function rock(x, z, w, h, d, key, y = 0) {
  const rings = [0, .27, .67, 1].map((height, row) => Array.from({ length: 7 }, (_, i) => {
    const angle = (i + row * .12) * Math.PI * 2 / 7;
    const radius = [0.8, 1, .82, .53][row] * between(.79, 1.17);
    return [x + Math.cos(angle) * w * radius / 2 + h * .09 * row,
      y + h * (height + (row ? between(-.08, .05) : 0)),
      z + Math.sin(angle) * d * radius / 2];
  }));
  for (let r = 0; r < rings.length - 1; r++) {
    for (let i = 0; i < 7; i++) {
      const j = (i + 1) % 7;
      quad(rings[r][i], rings[r + 1][i], rings[r + 1][j], rings[r][j], key, between(.77, 1.22));
    }
  }
  const top = rings.at(-1);
  for (let i = 1; i < 6; i++) face([top[0], top[i + 1], top[i]], key, between(.92, 1.19));
}

// Every cliff port uses this same cross section, traced from front to rear.
const profile = [[32, 0], [28, 10], [24, 24], [19, 36], [15, 49], [9, 56], [0, 54], [0, 0]];
function cliff(kind) {
  const cave = kind === 'cave';
  const corner = kind === 'outer' || kind === 'inner';
  const stations = cave ? [0, 12, 20, 26, 33, 41, 49, 56, 62, 69, 80]
    : [0, 11, 23, 34, 48, 53, 66, 80];
  const arch = [0, 0, 0, 13, 23, 27, 25, 17, 0, 0, 0];
  const sections = stations.map((x, i) => {
    const fixed = i === 0 || i === stations.length - 1;
    return profile.map(([z, y], row) => {
      const offset = fixed || z === 0 || z === 32 ? z : z + between(-3, 3);
      const height = fixed || y === 0 || row < 3 && cave ? y : y + between(-4, 4);
      const floor = cave ? arch[i] : 0;
      const raised = row === profile.length - 1 ? floor : floor + height * (1 - floor / 54);
      return [x, raised, offset];
    });
  });
  // Corners trace a square miter with an explicit seam station on each side.
  if (corner) {
    const turn = kind === 'outer' ? 1 : -1;
    const ring = (map) => profile.map(([z, y]) => [...map(z, y)]);
    sections.splice(0, sections.length,
      ring((z, y) => [0, y, z]),
      ring((z, y) => [23, y, z]),
      ring((z, y) => [80 - turn * z, y, z]),
      ring((z, y) => [80 - turn * z, y, turn * 80]));
  }
  for (let i = 0; i < sections.length - 1; i++) {
    for (let r = 0; r < profile.length; r++) {
      const s = (r + 1) % profile.length;
      if (r === 7 && (!cave || !(arch[i] || arch[i + 1]))) continue;
      quad(sections[i][r], sections[i + 1][r], sections[i + 1][s], sections[i][s],
        r === 7 ? 'tar' : r < 2 ? 'wet' : 'slate', between(.77, 1.23));
    }
  }
  for (const [section, reverse] of [[sections[0], true], [sections.at(-1), false]]) {
    // Port caps are convex only above the floor. A fan from the rear foot stays inside the profile.
    for (let i = 0; i < section.length - 2; i++) {
      const points = [section.at(-1), section[i], section[i + 1]];
      face(reverse ? points : points.reverse(), 'wet');
    }
  }
  if (cave) {
    box(41, 13.5, .5, 43, 27, 1, 'tar');
  }
}

function ground(wet) {
  const key = wet ? 'wet' : 'sand', step = 5, size = 80, cells = size / step;
  const heights = Array.from({ length: cells * cells }, () => between(.79, 1.17));
  const geometry = new THREE.PlaneGeometry(size, size, cells, cells).rotateX(-Math.PI / 2).translate(40, 0, 40);
  patch(geometry, key, 1, (_, x, y, z) =>
    heights[(Math.round(x / step) % cells) + cells * (Math.round(z / step) % cells)]);
  for (let i = 0; i < (wet ? 36 : 60); i++) {
    const size = wet ? between(2, 8) : between(.75, 3.4);
    rock(between(6, 74), between(6, 74), size, size * .13, size * .66,
      random() < .34 ? 'slate' : key, .025);
  }
}

function jetty(end) {
  for (let z = 0; z < 80; z += 4) {
    const width = end && z >= 68 ? 32 - (z - 68) * .65 : 32;
    box(0, 6.7, z + 2, width, 2.6, 3.7, 'wood', 0, between(.77, 1.26));
    if (z % 12 === 0) box(between(-6, 4), 8.02, z + 1.7, between(5, 13), .045, .22, 'endgrain');
  }
  for (const x of [-11, 11]) box(x, 4, 40, 3, 3, 80, 'tar');
  if (end) {
    box(0, 5, 79, 26, 5, 2, 'wood');
    for (const x of [-8, 8]) box(x, 3, 77, 2.2, 6, 2.2, 'rust');
  }
}
function posts() {
  for (const x of [-14, 14]) {
    cylinder(x, 9, 0, 1.65, 2.25, 18, 'wood', 7);
    cylinder(x, 3, 0, 2.1, 2.3, 6, 'paint', 7);
    cylinder(x, 14, 0, 1.95, 1.95, .85, 'rust', 7);
  }
  beam([-14, 2, 0], [14, 13, 0], 1, 'tar', 4);
}
function hut() {
  box(0, 2, 0, 52, 4, 34, 'slate');
  box(0, 16, 0, 49, 24, 31, 'tar');
  for (let x = -24; x <= 24; x += 3) {
    box(x, 16, -16, 2.85, 24, .9, 'wood', 0, between(.82, 1.24));
    if (x < 1 || x > 13) box(x, 16, 16, 2.85, 24, .9, 'wood', 0, between(.79, 1.26));
  }
  for (const side of [-1, 1]) {
    for (let z = -15; z <= 15; z += 3) {
      box(side * 25, 16, z, .9, 24, 2.86, 'wood', 0, between(.82, 1.19));
    }
    for (let x = -27; x < 27; x += 3) {
      patch(new THREE.BoxGeometry(3.06, 1.1, 23)
        .rotateX(side * .49).translate(x + 1.5, 33.1, side * 10), 'iron', between(.68, 1.18));
    }
    const points = [[side * 25.5, 27, -16], [side * 25.5, 38, 0], [side * 25.5, 27, 16]];
    face(side === 1 ? points : points.reverse(), 'wood');
  }
  box(0, 39, 0, 55, 1.4, 2.7, 'rust');
  box(7, 14, 17, 12, 21, 1.4, 'paint');
  for (const x of [1, 13]) box(x, 14, 18, 1.4, 22, 1.4, 'endgrain');
  box(-12, 18, 17, 11, 9, 1.5, 'tar');
  box(-12, 17, 18, 14, 2, 1.4, 'endgrain', .12);
  beam([-18, 14, 19], [-6, 22, 19], .85, 'wood', 4);
  box(7, 2, 21, 16, 4, 7, 'slate');
  cylinder(-18, 38, -8, 1.2, 1.5, 9, 'tar');
}
function wreck() {
  const hull = [[-21, 1.3], [-16, 5], [-8, 8], [3, 9], [14, 7], [20, 4.8]];
  for (let i = 0; i < hull.length - 1; i++) {
    const [x, z] = hull[i], [nx, nz] = hull[i + 1];
    quad([x, .1, -z * .55], [x, .1, z * .55], [nx, .1, nz * .55], [nx, .1, -nz * .55], 'tar');
    for (const side of [-1, 1]) for (let row = 0; row < 3; row++) {
      if (side === 1 && i === 3 && row > 0 || side === -1 && i === 4 && row === 2) continue;
      const point = (x, z, r) => [x, .1 + r * (x === -21 ? 2.6 : 1.9), side * z * (.55 + r * .15)];
      const vertices = [point(x, z, row), point(nx, nz, row), point(nx, nz, row + 1), point(x, z, row + 1)];
      if (side === -1) vertices.reverse();
      quad(...vertices, row === 2 ? 'paint' : 'wood', between(.84, 1.18));
      quad(...vertices.map(([x, y, z]) => [x, y + .03, z - side * .22]).reverse(), 'endgrain', .74);
    }
  }
  box(20, 2.1, 0, .9, 4.2, 8.4, 'wood');
  for (const [x, width] of [[-11, 12.5], [0, 16], [11, 14]]) box(x, 3.3, 0, 2.6, .75, width, 'endgrain');
  beam([2, 1, -4], [19, 3, -10], .45, 'wood');
  box(19, 2.9, -10, 5, .7, 2, 'wood', .35);
}
function lobsterPot() {
  for (const x of [-6, -3, 0, 3, 6]) {
    tube([[-5, .5], [-4.5, 3.2], [-2.5, 5], [0, 5.5], [2.5, 5], [4.5, 3.2], [5, .5]]
      .map(([z, y]) => [x, y, z]), .27, 'rope');
  }
  for (const [z, y] of [[-5, .4], [5, .4], [-4.8, 2], [4.8, 2], [-4, 3.8], [4, 3.8], [-2, 5.1], [2, 5.1], [0, 5.5]]) {
    beam([-6.5, y, z], [6.5, y, z], .24, 'endgrain');
  }
  for (const z of [-3.8, 3.8]) box(0, .4, z, 14, .8, 1, 'wood');
  for (const x of [-6.1, 6.1]) {
    for (const z of [-3, 0, 3]) beam([x, .5, z * 1.5], [x, 4.8, z * .66], .23, 'rope');
  }
}
function bollard() {
  cylinder(0, .55, 0, 4.4, 4.8, 1.1, 'rust');
  cylinder(0, 3.1, 0, 1.65, 2.3, 5, 'iron');
  cylinder(0, 5.6, 0, 2.9, 2.6, 1.4, 'iron');
  beam([-3.8, 5, .3], [3.8, 5, -.3], .79, 'rust');
}
function ropeCoil() {
  const points = Array.from({ length: 55 }, (_, i) => {
    const angle = i * .43, radius = 5.6 - i * .066;
    return [Math.cos(angle) * radius, .49 + .28 * Math.sin(i * .16) ** 2, Math.sin(angle) * radius * .8];
  });
  tube([[9, .45, -4], [7, .53, -2], ...points], .43, 'rope');
}
function crate() {
  box(0, 3.5, 0, 9, 7, 7.5, 'tar');
  for (let y = 1; y <= 7; y += 2) {
    for (const side of [-1, 1]) {
      box(0, y, side * 4, 10, 1.77, .72, 'wood', 0, between(.86, 1.24));
      box(side * 4.8, y, 0, .72, 1.76, 8, 'wood', 0, between(.86, 1.24));
    }
  }
  for (let z = -3; z <= 3; z += 2) box(0, 7.9, z, 9.8, .55, 1.85, 'endgrain', 0, between(.81, 1.12));
  for (const x of [-3.9, 3.9]) for (const z of [-4.4, 4.4]) box(x, 4, z, 1, 8, .75, 'endgrain');
}
function barrel() {
  for (const [bottom, top, y, h] of [[3.2, 4.15, 2.2, 4.4], [4.15, 4.15, 5.4, 2], [4.15, 3.28, 8.6, 4.4]]) {
    cylinder(0, y, 0, top, bottom, h, 'wood', 12);
  }
  for (const [y, r] of [[1.5, 3.68], [4.35, 4.23], [6.45, 4.23], [9.45, 3.65]]) {
    cylinder(0, y, 0, r, r, .54, 'iron', 12);
  }
  cylinder(0, 10.85, 0, 3.1, 3.1, .13, 'endgrain', 12);
}
function oilDrum() {
  cylinder(0, 4.9, 0, 3.6, 3.6, 9.8, 'paint', 14);
  for (const y of [.3, 3, 6.8, 9.5]) cylinder(0, y, 0, 3.85, 3.85, .48, 'rust', 14);
  cylinder(0, 9.84, 0, 3.55, 3.55, .13, 'iron', 14);
  cylinder(1.7, 10, 0, .6, .66, .25, 'rust', 8);
}
function netPile() {
  const point = (i, j) => [2.35 * i + .8 * Math.sin(i + j), 1.65 + 1.1 * Math.sin(i * .54 + j) * Math.sin(j * .51), 1.55 * j + .6 * Math.sin(i * .81 - j)];
  for (let i = -4; i <= 4; i++) tube(Array.from({ length: 9 }, (_, j) => point(i, j - 4)), .16, 'rope');
  for (let j = -4; j <= 4; j++) tube(Array.from({ length: 9 }, (_, i) => point(i - 4, j)), .16, 'paint');
  for (const x of [-7, -3, 3, 8]) rock(x, 5, 2.3, 1.4, 2.3, 'wood');
}
function lamp() {
  cylinder(0, 1, 0, 2.5, 3, 2, 'iron');
  cylinder(0, 8, 0, 1, 1.8, 12, 'rust');
  cylinder(0, 25, 0, .65, 1.03, 29, 'iron');
  tube([[0, 35, 0], [0, 39, 1], [0, 41, 4], [0, 41, 8], [0, 40.7, 11]], .57, 'iron');
  box(0, 40.7, 11, 4.6, 1.55, 7.2, 'iron');
  box(0, 39.75, 11.2, 4, .55, 6, 'amber');
}
function fragment() {
  const ring = new THREE.TorusGeometry(4.4, .82, 5, 17, Math.PI * 1.48)
    .rotateX(-1.03).rotateY(.42).translate(0, 3.2, 0);
  patch(ring, 'iron');
  rock(-2, -.6, 5, 5, 4, 'tar');
  const fin = new THREE.OctahedronGeometry(1).scale(1.15, 3.25, 1.1).rotateZ(-.67).translate(1, 3.7, 0);
  patch(fin, 'visitor');
  for (const [x, z] of [[-3, 1], [-1.5, 2.5], [.2, 3]]) box(x, 2.1, z, .68, 3, .55, 'rust', x * .15);
}

const pieces = {
  'cliff-straight': () => cliff('straight'), 'cliff-outer': () => cliff('outer'),
  'cliff-inner': () => cliff('inner'), 'cliff-cave': () => cliff('cave'),
  'rocks-small': () => { rock(-4, 0, 9, 5, 7, 'wet'); rock(3, 2, 8, 4, 8, 'slate'); },
  'rocks-medium': () => { rock(-6, 1, 18, 13, 15, 'slate'); rock(6, 3, 14, 7, 12, 'wet'); rock(5, -6, 12, 8, 11, 'slate'); },
  'rocks-large': () => { rock(-8, -3, 27, 23, 25, 'slate'); rock(10, 2, 22, 16, 19, 'slate'); rock(-2, 9, 23, 8, 18, 'wet'); },
  'tidal-shelf': () => { rock(0, 0, 48, 3.6, 30, 'wet'); rock(-5, 2, 31, 2.6, 22, 'slate', 2.1); },
  'ground-shingle': () => ground(false), 'ground-wet': () => ground(true),
  'jetty-straight': () => jetty(false), 'jetty-end': () => jetty(true), 'jetty-posts': posts,
  'fishing-hut': hut, 'wrecked-rowboat': wreck, 'lobster-pot': lobsterPot, bollard,
  'rope-coil': ropeCoil, crate, barrel, 'oil-drum': oilDrum, 'net-pile': netPile,
  'harbour-lamp': lamp, 'visitor-fragment': fragment,
};

await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const directory = 'public/models/coast';
await mkdir(directory, { recursive: true });
let total = 0;
for (const [name, generate] of Object.entries(pieces)) {
  let seed = 34621;
  random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  batches = {};
  for (const [key, [color]] of Object.entries(palette)) materials[key] = new THREE.Color(color);
  generate();

  const doc = new Document();
  const buffer = doc.createBuffer();
  const mesh = doc.createMesh(name);
  const attribute = (type, values) => doc.createAccessor().setType(type).setArray(values).setBuffer(buffer);
  let triangles = 0;
  for (const [key, { positions, normals, colors }] of Object.entries(batches)) {
    const [, roughness, metalness, emissive = 0] = palette[key];
    const material = doc.createMaterial(key).setRoughnessFactor(roughness)
      .setMetallicFactor(metalness).setEmissiveFactor(new THREE.Color(emissive).toArray());
    mesh.addPrimitive(doc.createPrimitive().setMaterial(material)
      .setAttribute('POSITION', attribute('VEC3', Float32Array.from(positions)))
      .setAttribute('NORMAL', attribute('VEC3', Float32Array.from(normals)))
      .setAttribute('COLOR_0', attribute('VEC3', Float32Array.from(colors)))
      .setIndices(attribute('SCALAR', Uint32Array.from({ length: positions.length / 3 }, (_, i) => i))));
    triangles += positions.length / 9;
  }
  doc.createScene('Provisional coastal kit').addChild(doc.createNode(name).setMesh(mesh));
  await doc.transform(weld(), meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizePosition: 16 }));
  const file = `${directory}/${name}.glb`;
  await io.write(file, doc);
  const { size } = await stat(file);
  total += size;
  console.log(`| ${name} | ${triangles} | ${size} |`);
}
console.log(`Total: ${total} bytes`);
