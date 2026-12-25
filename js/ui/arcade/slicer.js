// 切割的線 (like JezzBall): swipe across the field to cut it. The side without the ball is removed. If the ball hits a growing cut you lose a life.
import { t } from '../../i18n/index.js';
import { areaLeft, cut, cutTarget,           } from '../../core/arcade/action.js';
import { rel, stage, token } from './canvas.js';
                                           

const game             = (kit) => {
  const { canvas, ctx, size, run } = stage(kit, 1.3, t('arc.slicer'));
  const start       = { x: 0, y: 0, w: 1, h: 1.3 };
  let field       = { ...start }, lives = 3, cuts = 0, done = false, from                          = null;
  const goal = cutTarget(kit.diff);
  const balls = Array.from({ length: 1 + Math.floor(kit.diff / 5) }, () => ({ x: 0.3 + Math.random() * 0.4, y: 0.4 + Math.random() * 0.4, vx: (Math.random() < 0.5 ? -1 : 1) * (0.3 + kit.diff * 0.015), vy: 0.35 + kit.diff * 0.015 }));
  let line                                                                                         = null;
  const bg = token('--c-board'), area = token('--k-cyan'), ball = token('--k-yellow'), white = token('--c-white'), red = token('--k-red');
  canvas.addEventListener('pointerdown', (e) => { const [x, y] = rel(canvas, e); from = [x, y * 1.3]; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointerup', (e) => {
    if (!from || line || done) { from = null; return; }
    const [x, y0] = rel(canvas, e), y = y0 * 1.3, dx = x - from[0], dy = y - from[1];
    if (Math.hypot(dx, dy) < 0.06) { from = null; return; }
    const vertical = Math.abs(dy) > Math.abs(dx), at = vertical ? from[0] : from[1];
    const inside = vertical ? at > field.x + 0.02 && at < field.x + field.w - 0.02 : at > field.y + 0.02 && at < field.y + field.h - 0.02;
    if (inside) { const mid = vertical ? from[1] : from[0]; line = { vertical, at, a: mid, b: mid, lo: vertical ? field.y : field.x, hi: vertical ? field.y + field.h : field.x + field.w }; }
    from = null;
  });
  const status = ()       => kit.status(t('arc.slicer.status', { pct: Math.round(areaLeft(field, start) * 100), goal: Math.round(goal * 100), n: lives }));
  status();
  run((dt) => {
    const [W, H] = size(), s = W;
    if (!done) {
      for (const b of balls) {
        b.x += b.vx * dt; b.y += b.vy * dt;
        if (b.x < field.x + 0.02 || b.x > field.x + field.w - 0.02) { b.vx = -b.vx; b.x = Math.max(field.x + 0.02, Math.min(field.x + field.w - 0.02, b.x)); }
        if (b.y < field.y + 0.02 || b.y > field.y + field.h - 0.02) { b.vy = -b.vy; b.y = Math.max(field.y + 0.02, Math.min(field.y + field.h - 0.02, b.y)); }
      }
      if (line) {
        line.a = Math.max(line.lo, line.a - 0.9 * dt); line.b = Math.min(line.hi, line.b + 0.9 * dt);
        const hit = balls.some((b) => (line .vertical ? Math.abs(b.x - line .at) < 0.022 && b.y > line .a && b.y < line .b : Math.abs(b.y - line .at) < 0.022 && b.x > line .a && b.x < line .b));
        if (hit) {
          lives--; line = null; kit.sound('wrong'); status();
          if (lives <= 0) { done = true; kit.lose({ score: cuts * 50 + Math.round((1 - areaLeft(field, start)) * 500) }); }
        } else if (line.a <= line.lo && line.b >= line.hi) {
          const sides = balls.map((b) => cut(field, line .vertical, line .at, b));
          const same = sides.every((r) => r.x === sides[0] .x && r.y === sides[0] .y && r.w === sides[0] .w && r.h === sides[0] .h);
          if (same) { field = sides[0] ; cuts++; kit.sound('pop'); }
          line = null; status();
          if (areaLeft(field, start) <= goal) { done = true; kit.win({ score: 300 + kit.diff * 50 + lives * 100 - cuts * 10, stars: lives }); }
        }
      }
    }
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = area; ctx.fillRect(field.x * s, field.y * s, field.w * s, field.h * s);
    if (line) { ctx.strokeStyle = red; ctx.lineWidth = 5; ctx.beginPath(); if (line.vertical) { ctx.moveTo(line.at * s, line.a * s); ctx.lineTo(line.at * s, line.b * s); } else { ctx.moveTo(line.a * s, line.at * s); ctx.lineTo(line.b * s, line.at * s); } ctx.stroke(); }
    for (const b of balls) { ctx.fillStyle = ball; ctx.beginPath(); ctx.arc(b.x * s, b.y * s, s * 0.022, 0, 7); ctx.fill(); }
    ctx.strokeStyle = white; ctx.lineWidth = 2; ctx.strokeRect(field.x * s, field.y * s, field.w * s, field.h * s);
    void H;
  });
  return canvas;
};
export default game;
