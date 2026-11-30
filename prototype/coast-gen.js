import { CHUNKS, STEPS, OPPOSITE, validateChunk } from "./chunks/blockout.js";

export const COAST_VERSION = 1;
export const DEFAULT_COAST_SEED = 980;
// Four paired banks fit in six columns and four rows. The outside columns
// leave room for headlands without losing the shared edges of the inner banks.
const GRID = { width: 6, height: 4, roomWidth: 480, roomHeight: 320 };
const AREA_COUNT = 4, MIN_ROOMS = 12, MAX_ROOMS = 18, MAX_ATTEMPTS = 32;
const PASS = 1, TOOL = 2, MASK = 4, FRAGMENT = 8;
const DEFS = CHUNKS.filter(validateChunk);
const key = (x, y) => `${x},${y}`;
const pick = (rand, items) => items[Math.floor(rand() * items.length)];

function stream(seed, version, attempt, name) {
  let state = 2166136261;
  for (const char of `${seed}:${version}:${attempt}:${name}`) {
    state = Math.imul(state ^ char.charCodeAt(0), 16777619);
  }
  return () => {
    let t = state = (state + 0x6d2b79f5) >>> 0;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function assemble(rand) {
  const areas = [
    { id: "shore", tag: "shore", x: 2, y: 2, outward: -1, outer: 3 },
    { id: "cliff", tag: "cliff", x: 2, y: 1, outward: -1, outer: 0 },
    { id: "cave", tag: "cave", x: 3, y: 2, outward: 1, outer: 3 },
    { id: "deep", tag: "cave", x: 3, y: 1, outward: 1, outer: 0 },
  ];
  const routes = [
    { from: "shore", to: "cliff", at: [2, 2, 2, 1], type: "open" },
    { from: "shore", to: "cave", at: [2, 2, 3, 2], type: "key", opener: "pass" },
    { from: "cave", to: "deep", at: [3, 2, 3, 1], type: "gas", opener: "mask" },
    { from: "cliff", to: "deep", at: [2, 1, 3, 1], type: "tool", opener: "tool" },
  ];
  routes.push(pick(rand, [
    { from: "shore", to: "cliff", at: [1, 2, 1, 1], type: "tide" },
    { from: "cave", to: "deep", at: [4, 2, 4, 1], type: "tide" },
  ]));
  const rooms = {}, chunks = [], passages = [];
  const firstExtension = Math.floor(rand() * AREA_COUNT);
  const extensions = [firstExtension, (firstExtension + 1 + Math.floor(rand() * (AREA_COUNT - 1))) % AREA_COUNT];
  for (const [i, area] of areas.entries()) {
    const { id, tag, x, y, outward, outer } = area;
    const left = Math.min(x, x + outward);
    const place = (px, py, width, height) => {
      const def = pick(rand, DEFS.filter(d => d.tags.includes(tag) && d.size[0] === width && d.size[1] === height));
      if (!def) return false;
      const chunk = { id: chunks.length, kind: def.id, x: px, y: py, area: id };
      chunks.push(chunk);
      for (let dy = 0; dy < height; dy++) for (let dx = 0; dx < width; dx++) {
        const rx = px + dx, ry = py + dy, room = key(rx, ry);
        if (rx < 0 || ry < 0 || rx >= GRID.width || ry >= GRID.height || rooms[room]) return false;
        rooms[room] = { x: rx, y: ry, area: id, chunk: chunk.id };
      }
      return true;
    };
    const outerWidth = rand() < 0.6 ? 2 : 1;
    if (outerWidth === 2 && rand() < 0.55) {
      if (!place(left, Math.min(y, outer), 2, 2)) return null;
    } else if (!place(left, y, 2, 1) || !place(outerWidth === 2 ? left : x, outer, outerWidth, 1)) return null;
    if (extensions.includes(i) && !place(x + 2 * outward, y, 1, 1)) return null;
  }

  function hasSocket(room, side, type) {
    const chunk = chunks[room.chunk], def = DEFS.find(d => d.id === chunk.kind);
    const offset = side === "n" || side === "s" ? room.x - chunk.x : room.y - chunk.y;
    return def.connectors.some(c => c.side === side && c.offset === offset && c.types.includes(type));
  }
  function join(from, to, direction, gate) {
    const a = rooms[from], b = rooms[to];
    if (!a || !b || (a.chunk !== b.chunk &&
        (!hasSocket(a, direction, gate.type) || !hasSocket(b, OPPOSITE[direction], gate.type)))) return false;
    passages.push({ from, to, direction, ...gate });
    return true;
  }
  for (const [from, room] of Object.entries(rooms)) for (const dir of ["e", "s"]) {
    const [dx, dy] = STEPS[dir], to = key(room.x + dx, room.y + dy);
    if (rooms[to]?.area === room.area && !join(from, to, dir, { type: "open" })) return null;
  }
  for (const route of routes) {
    const [x, y, nx, ny] = route.at;
    const from = key(x, y), to = key(nx, ny);
    const direction = Object.keys(STEPS).find(dir => STEPS[dir][0] === nx - x && STEPS[dir][1] === ny - y);
    if (rooms[from]?.area !== route.from || rooms[to]?.area !== route.to || !direction ||
        !join(from, to, direction, { type: route.type, ...(route.opener && { opener: route.opener }) })) return null;
  }
  return { grid: { ...GRID }, areas: areas.map(({ id, tag }) => ({ id, tag })), routes, rooms, chunks, passages, start: key(2, 3) };
}

function populate(layout, rand, dress) {
  const { rooms, chunks, start } = layout;
  const eligible = (slot, area) => Object.keys(rooms).filter(id => {
    const room = rooms[id], def = DEFS.find(d => d.id === chunks[room.chunk].kind);
    return id !== start && (!area || room.area === area) && def.slots.includes(slot);
  });
  const pass = pick(rand, eligible("landmark", "cliff"));
  const artifact = pick(rand, eligible("fragment", "deep"));
  // The mouth at the gas route is contaminated, with a second pocket in some layouts.
  const gas = ["3,1"];
  const pockets = eligible("gas", "deep").filter(id => !gas.includes(id));
  if (rand() < 0.65) gas.push(pick(rand, pockets));
  const creatures = {}, landmarks = {};
  for (const id of eligible("creature")) {
    if (id !== pass && rand() < 0.55) creatures[id] = [rooms[id].area === "deep" ? "crab" : pick(rand, ["crab", "gull"])];
  }
  if (!Object.keys(creatures).length) creatures[artifact] = ["crab"];
  for (const id of eligible("landmark")) {
    if (dress() < 0.4) landmarks[id] = { x: 72, y: 64, w: 28, h: 18, name: DEFS.find(d => d.id === chunks[rooms[id].chunk].kind).prop };
  }
  return { pass, artifact, gas, creatures, landmarks };
}

// The blockout starts with a mask and enough filter for its gas passage. The
// abstract tool is assembled at shore from the recovered inert fragment.
export function solveCoast({ rooms, passages, start, content }) {
  const graph = Object.fromEntries(Object.keys(rooms).map(id => [id, []]));
  for (const edge of passages) {
    graph[edge.from].push([edge.to, edge]);
    graph[edge.to].push([edge.from, edge]);
  }
  const allowed = (edge, held, high) => {
    switch (edge.type) {
      case "open": return true;
      case "key": return edge.opener === "pass" && Boolean(held & PASS);
      case "tool": return edge.opener === "tool" && Boolean(held & TOOL);
      case "gas": return edge.opener === "mask" && Boolean(held & MASK);
      case "tide": return !high;
      default: return false;
    }
  };
  const stateKey = ({ at, held, high }) => `${at}:${held}:${Number(high)}`;
  const states = new Map(), queue = [], reverse = new Map(), crossed = new Set(), visited = new Set();
  function enqueue(at, held, high, previous) {
    if (at === content.pass) held |= PASS;
    if (at === content.artifact) held |= FRAGMENT;
    if (at === start && held & FRAGMENT) held |= TOOL;
    const state = { at, held, high };
    const id = stateKey(state);
    if (!states.has(id)) {
      states.set(id, state);
      reverse.set(id, []);
      queue.push(id);
    }
    if (previous !== undefined) reverse.get(id).push(previous);
  }
  enqueue(start, MASK, false);
  for (const id of queue) {
    const { at, held, high } = states.get(id);
    visited.add(at);
    // Wait only in clean air. The return proof below disallows waiting even there.
    if (!content.gas.includes(at)) enqueue(at, held, !high);
    for (const [next, edge] of graph[at]) if (allowed(edge, held, high)) {
      crossed.add(edge);
      enqueue(next, held, high, id);
    }
  }
  const returnable = new Set(queue.filter(id => states.get(id).at === start));
  for (const id of returnable) for (const previous of reverse.get(id)) returnable.add(previous);
  return {
    objectives: visited.has(content.pass) && visited.has(content.artifact) && visited.size === Object.keys(graph).length,
    openers: passages.every(edge => edge.type === "tide" || crossed.has(edge)),
    returnToStart: returnable.size === states.size,
    lowTideWindow: passages.filter(edge => edge.type === "tide").every(edge => crossed.has(edge)),
  };
}

export function generateCoast({ seed = DEFAULT_COAST_SEED, version = COAST_VERSION } = {}) {
  if (!Number.isSafeInteger(seed) || !Number.isSafeInteger(version) || version < 1) throw new RangeError("Invalid coast seed or version");
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const layout = assemble(stream(seed, version, attempt, "layout"));
    if (!layout || Object.keys(layout.rooms).length < MIN_ROOMS || Object.keys(layout.rooms).length > MAX_ROOMS) continue;
    const content = populate(layout, stream(seed, version, attempt, "content"), stream(seed, version, attempt, "dressing"));
    const coast = { seed, version, attempts: attempt + 1, ...layout, content };
    if (Object.values(solveCoast(coast)).every(Boolean)) return coast;
  }
  throw new Error(`Could not generate coast for seed ${seed} after ${MAX_ATTEMPTS} attempts`);
}

export function toDiveFloor(coast) {
  const rooms = {};
  const { content } = coast;
  const pickup = () => ({ x: 240, y: 160, claimed: false });
  for (const [id, { x, y }] of Object.entries(coast.rooms)) {
    const isStart = id === coast.start, isPass = id === content.pass;
    const spec = [...(content.creatures[id] || [])];
    rooms[id] = {
      x, y, doors: {}, gates: {}, props: content.landmarks[id] ? [{ ...content.landmarks[id] }] : [],
      cleared: spec.length === 0, spec, chest: null, chestTier: 0, wantsChest: false,
      kind: isStart ? "gate" : isPass ? "relay" : "fight", loot: [], seen: isStart, depth: 0,
      gas: content.gas.includes(id),
      ...(isPass && { explorationPickup: pickup() }),
      ...(id === content.artifact && { artifactPickup: pickup() }),
    };
  }
  const passGates = [];
  let gate;
  for (const { from, to, direction, type } of coast.passages) {
    rooms[from].doors[direction] = rooms[to].doors[OPPOSITE[direction]] = true;
    // Tide and tool routes use the maintenance pass until tide windows and
    // generated device crafting exist in play. Gas uses room exposure, not a door lock.
    if (["key", "tool", "tide"].includes(type)) {
      rooms[from].gates[direction] = rooms[to].gates[OPPOSITE[direction]] = true;
      const edge = { from, to, direction };
      passGates.push(edge);
      if (type === "key") gate = edge;
    }
  }
  const queue = new Set([rooms[coast.start]]);
  for (const room of queue) for (const dir of Object.keys(room.doors)) {
    const [dx, dy] = STEPS[dir], next = rooms[key(room.x + dx, room.y + dy)];
    if (!queue.has(next)) { next.depth = room.depth + 1; queue.add(next); }
  }
  const { width, height } = coast.grid;
  return { rooms, start: rooms[coast.start], key, passRoom: content.pass, artifactRoom: content.artifact, gate, shortcut: null, passGates, width, height, generated: true };
}
