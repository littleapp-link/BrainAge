// 蛇蛇衝刺 (like Snake vs Block): drag left and right to steer the snake of balls. Blocks cost one ball per point; eat dots to grow.
import { t } from '../../i18n/index.js';
import { breakWall, snakeWall } from '../../core/arcade/action.js';
import { CANDY, rel, rounded, stage, token } from './canvas.js';
                                           

const game             = (kit) => {
  const { canvas, ctx, size, run } = stage(kit, 1.5, t('arc.snake'), true);
  let x = 0.5, target = 0.5, length = 4, dist = 0, speed = 0.32, dead = false;
  const trail           = [];
  const walls                               = [{ y: -0.2, v: snakeWall(0, length) }];
  const food                                        = [];
  const colours = CANDY.map(token), white = token('--c-white'), bg = token('--c-board'), yellow = token('--k-yellow');
  canvas.addEventListener('pointerdown', (e) => { target = rel(canvas, e)[0]; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { if (e.buttons || e.pointerType !== 'mouse') target = rel(canvas, e)[0]; });
  const HY = 0.72;
  run((dt) => {
    const [W, H] = size();
    if (!dead) {
      speed = Math.min(0.75, 0.32 + dist / 4000);
      const dy = (speed * dt) / 1.5;
      dist += speed * dt * 100;
      x += (Math.max(0.04, Math.min(0.96, target)) - x) * Math.min(1, dt * 14);
      trail.unshift(x); trail.length = Math.min(trail.length, 400);
      for (const w of walls) {
        const before = w.y; w.y += dy;
        if (before < HY && w.y >= HY) {
          const col = Math.min(4, Math.floor(x * 5)), v = w.v[col] ;
          if (v > 0) {
            const r = breakWall(length, v);
            length = Math.max(r.length, 0); w.v[col] = 0; kit.sound('pop');
            if (r.dead) { dead = true; kit.lose({ score: Math.round(dist), note: t('arc.snake.dist', { n: Math.round(dist) }) }); }
          }
        }
      }
      for (const f of food) f.y += dy;
      for (let k = food.length - 1; k >= 0; k--) { const f = food[k] ; if (Math.abs(f.y - HY) < 0.03 && Math.abs(f.x - x) < 0.06) { length += f.n; food.splice(k, 1); kit.sound('tap'); } else if (f.y > 1.1) food.splice(k, 1); }
      while (walls.length && walls[0] .y > 1.1) walls.shift();
      const top = walls[walls.length - 1] ;
      if (top.y > 0.35) { walls.push({ y: top.y - 0.75, v: snakeWall(dist, length) }); for (let k = 0; k < 2; k++) food.push({ x: 0.1 + Math.random() * 0.8, y: top.y - 0.35 - Math.random() * 0.2, n: 1 + Math.floor(Math.random() * 4) }); }
      kit.score(Math.round(dist)); kit.status(t('arc.snake.len', { n: length }));
    }
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    const bw = W / 5, bh = W / 5.5;
    for (const w of walls) w.v.forEach((v, c) => {
      if (v <= 0) return;
      rounded(ctx, c * bw + 3, w.y * H - bh, bw - 6, bh - 4, 10, colours[Math.min(7, Math.floor(v / 4))] );
      ctx.fillStyle = white; ctx.font = `bold ${bh * 0.42}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(v), c * bw + bw / 2, w.y * H - bh / 2);
    });
    for (const f of food) { ctx.fillStyle = yellow; ctx.beginPath(); ctx.arc(f.x * W, f.y * H, W * 0.022, 0, 7); ctx.fill(); ctx.fillStyle = white; ctx.font = `bold ${W * 0.035}px system-ui`; ctx.fillText(String(f.n), f.x * W, f.y * H - W * 0.05); }
    ctx.fillStyle = yellow;
    for (let k = Math.min(length, 30) - 1; k >= 0; k--) { const tx = trail[Math.min(trail.length - 1, k * 3)] ?? x; ctx.beginPath(); ctx.arc(tx * W, HY * H + k * W * 0.04, W * 0.022, 0, 7); ctx.fill(); }
    ctx.fillStyle = white; ctx.font = `bold ${W * 0.04}px system-ui`; ctx.fillText(String(length), x * W, HY * H - W * 0.06);
  });
  return canvas;
};
export default game;
