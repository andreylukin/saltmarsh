import { readFile, readdir, stat } from 'node:fs/promises';

const credits = JSON.parse(await readFile('art/CREDITS.json', 'utf8'));
const root = 'public/models';
const directories = await readdir(root, { withFileTypes: true });
for (const entry of directories) {
  if (!entry.isDirectory() || entry.name === 'anims') continue;
  const credit = credits[entry.name];
  if (!credit || !['name', 'version', 'url', 'license'].every(key => credit[key]) || credit.license !== 'CC0-1.0') {
    throw new Error(`Missing CC0 credit for model pack ${entry.name}`);
  }
  if (!(await readdir(`${root}/${entry.name}`)).some(name => name.endsWith('.glb'))) {
    throw new Error(`No models in ${entry.name}`);
  }
}
for (const required of ['adventurers', 'skeletons']) {
  if (!directories.some(entry => entry.isDirectory() && entry.name === required)) throw new Error(`Missing model pack ${required}`);
}
if (!(await stat(`${root}/anims/humanoid.glb`)).isFile()) throw new Error('Missing humanoid clip library');
