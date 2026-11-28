import assert from 'node:assert/strict';
import { readdir, stat } from 'node:fs/promises';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';

await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const library = (await io.read('public/models/anims/humanoid.glb')).getRoot();
const clips = library.listAnimations();
assert.deepEqual(clips.map(clip => clip.getName()).sort(),
  ['dash', 'dig', 'hurt', 'idle', 'run', 'swing_1', 'swing_2', 'swing_3', 'talk', 'walk']);
assert.equal(library.listMeshes().length, 0);
const targets = new Set(clips.flatMap(clip => {
  assert.ok(clip.listChannels().length, `${clip.getName()} is empty`);
  return clip.listChannels().map(channel => channel.getTargetNode().getName());
}));
for (const pack of ['adventurers', 'skeletons']) {
  const files = (await readdir(`public/models/${pack}`)).filter(file => file.endsWith('.glb'));
  assert.ok(files.length, `No models in ${pack}`);
  for (const file of files) {
    const path = `public/models/${pack}/${file}`;
    assert.ok((await stat(path)).size < 2_000_000, `${path} exceeds 2 MB`);
    const model = (await io.read(path)).getRoot();
    assert.ok(model.listMeshes().length && model.listSkins().length, `${path} is not a skinned model`);
    assert.equal(model.listAnimations().length, 0, `${path} contains duplicate animations`);
    const nodes = new Set(model.listNodes().map(node => node.getName()));
    for (const target of targets) assert.ok(nodes.has(target), `${path} lacks ${target}`);
  }
}
console.log('Character models and shared animation library verified.');
