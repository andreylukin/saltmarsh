import assert from 'node:assert/strict';
import { createTideClock } from '../prototype/tide-clock.js';

class Element {
  children = []; attributes = {}; textContent = ''; className = ''; style = { setProperty: (key, value) => { this.style[key] = value; } };
  classes = new Set(); classList = { toggle: (key, on) => on ? this.classes.add(key) : this.classes.delete(key) };
  constructor(doc) { this.ownerDocument = doc; }
  append(...children) { this.children.push(...children); children.forEach(child => { child.parent = this; }); }
  setAttribute(key, value) { this.attributes[key] = value; }
  remove() { this.parent.children = this.parent.children.filter(child => child !== this); }
}
const doc = { createElement() { return new Element(doc); } };
const host = new Element(doc);
const clock = createTideClock(host);
const [style, face, copy, progress, announcement] = clock.element.children;
clock.update({ tide: 0.5, speed: 1.5, tideSeconds: 240 });
assert.equal(copy.children[1].textContent, '3:00 left');
assert.equal(face.style['--tide'], '50');
assert.equal(progress.attributes['aria-valuetext'], '50% in, 3:00 left');
assert.equal(announcement.textContent, 'Tide is halfway in.');
clock.update({ tide: 0.9, speed: 'slack', reducedMotion: true });
assert.equal(copy.children[1].textContent, 'Slack water');
assert.ok(clock.element.classes.has('ftc-critical'));
assert.ok(clock.element.classes.has('ftc-reduced'));
assert.equal(announcement.textContent, 'Tide nearly in.');
assert.ok(style.textContent.includes('prefers-reduced-motion'));
clock.dispose();
assert.equal(host.children.length, 0);
console.log('Tide clock, speed, accessibility and reduced motion verified.');
