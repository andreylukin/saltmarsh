import assert from 'node:assert/strict';
import { createDiveHud } from '../prototype/dive-hud.js';

class Element {
  children = []; attributes = {}; textContent = ''; className = ''; classes = new Set();
  classList = { toggle: (key, on) => on ? this.classes.add(key) : this.classes.delete(key) };
  constructor(doc) { this.ownerDocument = doc; }
  append(...children) { this.children.push(...children); children.forEach(child => { child.parent = this; }); }
  replaceChildren() { this.children = []; }
  setAttribute(key, value) { this.attributes[key] = value; }
  remove() { this.parent.children = this.parent.children.filter(child => child !== this); }
}
const doc = { createElement() { return new Element(doc); } };
const host = new Element(doc);
const items = { key: { name: 'Key', value: 60 }, coin: { name: 'Coin', value: 20 }, shell: { name: 'Shell', value: 80 } };
const hud = createDiveHud(host, items);
const [style, health, loot] = hud.element.children;
hud.update({ hp: 2, maxHp: 3, bag: ['key', 'coin', 'shell', 'coin'], cols: 2, reducedMotion: true });
assert.equal(health.attributes['aria-label'], 'Health 2 of 3');
assert.equal(health.children[0].children.length, 3);
assert.ok(health.children[0].children[2].classes.has('fdh-lost'));
assert.equal(loot.textContent, 'Bag 4/4 · base estimate £180');
assert.ok(hud.element.classes.has('fdh-reduced'));
assert.ok(style.textContent.includes('prefers-reduced-motion'));
hud.update({ hp: 0, maxHp: 2, bag: [null, 'coin'], cols: 2 });
assert.equal(health.attributes['aria-label'], 'Health 0 of 2');
assert.equal(health.children[0].children.length, 2);
assert.equal(loot.textContent, 'Bag 1/2 · base estimate £20');
hud.dispose();
assert.equal(host.children.length, 0);
console.log('Ticket health, bag estimate and accessibility verified.');
