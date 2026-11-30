export const GATE_TYPES = ["open", "key", "tool", "tide", "gas"];
export const STEPS = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] };
export const OPPOSITE = { n: "s", e: "w", s: "n", w: "e" };

const small = { size: [1, 1], connectors: { n: [0], e: [0], s: [0], w: [0] } };
const wide = { size: [2, 1], connectors: { n: [0, 1], e: [0], s: [0, 1], w: [0] } };
const square = { size: [2, 2], connectors: { n: [0, 1], e: [0, 1], s: [0, 1], w: [0, 1] } };
const slots = ["creature", "fragment", "gas", "landmark"];

// Blockout sockets accept any gate type. Assembly fits one typed opening at
// each end of a route and leaves unused sockets walled off.
export const CHUNKS = [
  { id: "hut", tags: ["shore", "cliff"], ...small, prop: "crate" },
  { id: "cave-mouth", tags: ["cliff", "cave"], ...small, prop: "barrel" },
  { id: "rock-pool", tags: ["shore", "cave"], ...small, prop: "bench" },
  { id: "tidal-shelf", tags: ["shore", "cliff"], ...wide, prop: "barrel" },
  { id: "cliff-path", tags: ["cliff", "cave"], ...wide, prop: "crate" },
  { id: "sea-passage", tags: ["shore", "cave"], ...wide, prop: "bench" },
  { id: "wreck", tags: ["shore", "cliff", "cave"], ...square, prop: "crate" },
  { id: "chamber", tags: ["cliff", "cave"], ...square, prop: "barrel" },
].map(chunk => ({
  ...chunk,
  slots,
  connectors: Object.entries(chunk.connectors).flatMap(([side, offsets]) =>
    offsets.map(offset => ({ side, offset, types: GATE_TYPES }))),
}));

export function validateChunk(chunk) {
  if (!chunk || typeof chunk.id !== "string" || !chunk.id ||
      !Array.isArray(chunk.size) || chunk.size.length !== 2 ||
      !chunk.size.every(n => Number.isInteger(n) && n > 0) ||
      !Array.isArray(chunk.tags) || !chunk.tags.length ||
      !Array.isArray(chunk.slots) || !chunk.slots.length || chunk.slots.some(slot => !slots.includes(slot)) ||
      !Array.isArray(chunk.connectors)) return false;
  const [width, height] = chunk.size;
  const used = new Set();
  for (const socket of chunk.connectors) {
    if (!socket) return false;
    const { side, offset, types } = socket;
    const id = side + offset;
    if (!Object.hasOwn(STEPS, side) || !Number.isInteger(offset) || offset < 0 ||
        offset >= (side === "n" || side === "s" ? width : height) || used.has(id) ||
        !Array.isArray(types) || !types.length || types.some(type => !GATE_TYPES.includes(type))) return false;
    used.add(id);
  }
  return true;
}
