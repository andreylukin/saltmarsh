// Rebuild the checked-in models from the CC0 sources in art/source.
import { readFile, readdir, mkdir } from 'node:fs/promises';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, weld, resample, meshopt } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';

const credits = JSON.parse(await readFile('art/CREDITS.json', 'utf8'));
const packs = ['adventurers', 'skeletons'];
for (const pack of packs) {
  const credit = credits[pack];
  if (!credit || !['name', 'version', 'url', 'license'].every(key => credit[key]) || credit.license !== 'CC0-1.0') {
    throw new Error(`Missing CC0 credit for ${pack}`);
  }
}
await MeshoptEncoder.ready;
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'meshopt.encoder': MeshoptEncoder,
  'meshopt.decoder': MeshoptDecoder,
});
const clips = {
  Idle: 'idle', Walking_A: 'walk', Running_A: 'run', Dodge_Forward: 'dash',
  '1H_Melee_Attack_Slice_Horizontal': 'swing_1',
  '1H_Melee_Attack_Slice_Diagonal': 'swing_2',
  '1H_Melee_Attack_Chop': 'swing_3', Hit_A: 'hurt', Interact: 'talk', PickUp: 'dig',
};
function removeAnimation(animation) {
  for (const channel of animation.listChannels()) channel.dispose();
  for (const sampler of animation.listSamplers()) sampler.dispose();
  animation.dispose();
}
const library = await io.read('art/source/adventurers/Knight.glb');
const animatedNodes = new Set();
for (const animation of library.getRoot().listAnimations()) {
  const name = clips[animation.getName()];
  if (!name) removeAnimation(animation);
  else {
    animation.setName(name);
    for (const channel of animation.listChannels()) animatedNodes.add(channel.getTargetNode().getName());
  }
}
if (library.getRoot().listAnimations().length !== Object.keys(clips).length) throw new Error('Missing source clips');
for (const node of library.getRoot().listNodes()) node.setMesh(null).setSkin(null);
await library.transform(dedup(), prune(), resample(), meshopt({ encoder: MeshoptEncoder }));
await mkdir('public/models/anims', { recursive: true });
await io.write('public/models/anims/humanoid.glb', library);

for (const pack of packs) {
  const directory = `art/source/${pack}`;
  const files = (await readdir(directory)).filter(name => name.endsWith('.glb')).sort();
  if (!files.length) throw new Error(`No models in ${directory}`);
  await mkdir(`public/models/${pack}`, { recursive: true });
  for (const file of files) {
    const document = await io.read(`${directory}/${file}`);
    const names = new Set(document.getRoot().listNodes().map(node => node.getName()));
    const missing = [...animatedNodes].filter(name => !names.has(name));
    if (missing.length) throw new Error(`${file} lacks animation targets: ${missing.join(', ')}`);
    for (const animation of document.getRoot().listAnimations()) removeAnimation(animation);
    await document.transform(dedup(), prune(), weld(), meshopt({ encoder: MeshoptEncoder }));
    await io.write(`public/models/${pack}/${file}`, document);
  }
}
