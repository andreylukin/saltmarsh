// Pure targeting helper. A caller decides when its attack request may start a move.
export function combatAssist(player, enemies, aim, settings) {
  let x = aim?.x ?? player.fx, y = aim?.y ?? player.fy;
  let length = Math.hypot(x, y);
  if (!length) { x = 0; y = -1; length = 1; }
  x /= length; y /= length;
  let target = null, nearest = Infinity;
  for (const enemy of enemies) {
    if (enemy.dead) continue;
    const dx = enemy.x - player.x, dy = enemy.y - player.y, distance = Math.hypot(dx, dy);
    if (distance > 30 + enemy.r || distance >= nearest) continue;
    if (distance > enemy.r + 6 && (dx * x + dy * y) / distance < 0.35) continue;
    nearest = distance; target = enemy;
  }
  if (target && settings.aimAssist !== "off" && nearest > 0) {
    const tx = (target.x - player.x) / nearest, ty = (target.y - player.y) / nearest;
    const weight = settings.aimAssist === "snap" ? 1 : 0.4;
    x = x * (1 - weight) + tx * weight; y = y * (1 - weight) + ty * weight;
    length = Math.hypot(x, y); if (length) { x /= length; y /= length; }
  }
  return { aim: { x, y }, attack: Boolean(settings.autoAttack && target) };
}
