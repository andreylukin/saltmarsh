// Room-space mouse navigation. Coordinates use the dive simulation's 480×320 space.
const WIDTH = 480, HEIGHT = 320, WALL = 16, GAP = 26, CELL = 8;
const COLS = WIDTH / CELL, ROWS = HEIGHT / CELL;
const steps = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
const centre = (i) => ({ x: (i % COLS + 0.5) * CELL, y: (Math.floor(i / COLS) + 0.5) * CELL });

function walls(room, locked) {
  const out = [], open = (d) => room.doors[d] && !locked && !room.gates?.[d];
  const horizontal = (y, d) => { if (open(d) || (room.kind === "gate" && d === "s")) out.push([0, y, WIDTH / 2 - GAP, WALL], [WIDTH / 2 + GAP, y, WIDTH / 2 - GAP, WALL]); else out.push([0, y, WIDTH, WALL]); };
  const vertical = (x, d) => { if (open(d)) out.push([x, 0, WALL, HEIGHT / 2 - GAP], [x, HEIGHT / 2 + GAP, WALL, HEIGHT / 2 - GAP]); else out.push([x, 0, WALL, HEIGHT]); };
  horizontal(0, "n"); horizontal(HEIGHT - WALL, "s"); vertical(0, "w"); vertical(WIDTH - WALL, "e");
  return out.concat(room.props.map((p) => [p.x, p.y, p.w, p.h]));
}

export function enemyAt(enemies, point) {
  return enemies.find((e) => !e.dead && Math.hypot(e.x - point.x, e.y - point.y) <= e.r + 5) || null;
}

export function directionTo(player, point) {
  const x = point.x - player.x, y = point.y - player.y, length = Math.hypot(x, y);
  return length ? { x: x / length, y: y / length } : { x: player.fx, y: player.fy };
}

export function routeTo(state, point) {
  const { p, room } = state, rects = walls(room, room.kind === "boss" && state.enemies.length > 0);
  const free = ({ x, y }) => !rects.some(([rx, ry, w, h]) => x + p.r > rx && x - p.r < rx + w && y + p.r > ry && y - p.r < ry + h);
  const index = (x, y) => Math.max(0, Math.min(COLS - 1, Math.floor(x / CELL))) + Math.max(0, Math.min(ROWS - 1, Math.floor(y / CELL))) * COLS;
  const start = index(p.x, p.y), prev = new Int32Array(COLS * ROWS).fill(-1), queue = [start]; prev[start] = start;
  let best = start, bestDistance = Infinity;
  for (let h = 0; h < queue.length; h++) {
    const i = queue[h], c = centre(i), cx = i % COLS, cy = Math.floor(i / COLS), d = Math.hypot(c.x - point.x, c.y - point.y);
    if (d < bestDistance) { best = i; bestDistance = d; }
    for (const [dx, dy] of steps) {
      const x = cx + dx, y = cy + dy;
      if (x < 0 || x >= COLS || y < 0 || y >= ROWS) continue;
      const next = x + y * COLS;
      if (prev[next] >= 0 || !free(centre(next))) continue;
      if (dx && dy && (!free(centre(cx + dx + cy * COLS)) || !free(centre(cx + (cy + dy) * COLS)))) continue;
      prev[next] = i; queue.push(next);
    }
  }
  const path = [];
  for (let i = best; i !== start; i = prev[i]) path.unshift(centre(i));
  // A click at an open edge continues through the doorway into the next room.
  if (bestDistance <= CELL && free(point)) path.push({ x: point.x, y: point.y });
  return path;
}

export function followRoute(player, path) {
  while (path.length && Math.hypot(path[0].x - player.x, path[0].y - player.y) < 2) path.shift();
  return path.length ? directionTo(player, path[0]) : { x: 0, y: 0 };
}
