import assert from 'node:assert/strict';
import { createFairAudio } from '../prototype/fair-audio.js';

class Parameter {
  value = 0;
  setValueAtTime(value) { this.value = value; }
  exponentialRampToValueAtTime(value) { this.value = value; }
  setTargetAtTime(value) { this.value = value; }
}
class Node {
  gain = new Parameter(); frequency = new Parameter(); Q = new Parameter();
  connect() {} disconnect() { this.disconnected = true; }
  start() {} stop() { this.stopped = true; }
}
class Context {
  currentTime = 0; state = 'running'; destination = new Node(); oscillators = []; gains = [];
  createGain() { const node = new Node(); this.gains.push(node); return node; }
  createBiquadFilter() { return new Node(); }
  createOscillator() { const node = new Node(); this.oscillators.push(node); return node; }
}
const context = new Context();
const audio = createFairAudio(context);
audio.update({ tide: 0 });
assert.equal(context.oscillators.length, 2);
audio.update({ tide: 0 });
assert.equal(context.oscillators.length, 2);
audio.update({ tide: 0.5 });
assert.equal(context.oscillators.length, 3); // one threshold bell
audio.update({ tide: 0.5 });
assert.equal(context.oscillators.length, 3);
context.currentTime = 1;
audio.update({ tide: 0.75, combat: true });
assert.equal(context.oscillators.length, 6); // bell, melody, bass
audio.setMuted(true);
assert.equal(context.gains[0].gain.value, 0);
audio.setVolume(0.5);
assert.equal(context.gains[0].gain.value, 0);
audio.setMuted(false);
assert.equal(context.gains[0].gain.value, 0.14);
context.currentTime = 2;
audio.update({ tide: 0.9, paused: true });
assert.equal(context.oscillators.length, 6);
audio.update({ tide: 0.9 });
assert.equal(context.oscillators.length, 9);
audio.dispose();
assert.ok(context.oscillators.every(oscillator => oscillator.stopped));
assert.ok(context.gains[0].disconnected);
audio.update({ tide: 1 });
assert.equal(context.oscillators.length, 9);
console.log('Organ timing, warnings, mute and disposal verified.');
