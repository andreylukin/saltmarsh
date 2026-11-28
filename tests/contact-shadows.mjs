import assert from "node:assert/strict";
import { createContactShadows } from "../prototype/contact-shadows.js";

const visual = createContactShadows();
const player = { x: 10, y: 20, r: 8 }, enemy = { x: 40, y: 50, r: 12 };
visual.update(player, [enemy]);
assert.equal(visual.group.children.length, 2);
assert.deepEqual(visual.group.children[0].position.toArray(), [10, 0.5, 20]);
player.x = 15; visual.update(player, []);
assert.equal(visual.group.children.length, 1);
assert.equal(visual.group.children[0].position.x, 15);
assert.equal(visual.group.children[0].material.depthWrite, false);
visual.dispose();
assert.equal(visual.group.children.length, 0);
console.log("Actor contact shadows track movement and remove defeated enemies.");
