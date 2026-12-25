// 滾下去 (like Rapid Roll): floors rise; hold the left or right side to roll the ball. Drop to lower floors; avoid the spikes at the top and red floors.
import { t } from '../../i18n/index.js';
import { CANDY, rel, rounded, stage, token } from './canvas.js';
                                           

const game             = (kit) => {
  const { canvas, ctx, size, run } = stage(kit, 1.5, t('arc.rapid'), true);
  const plats                                                      = [];
  for (let k = 0; k < 6; k++) plats.push({ x: 0.3 + Math.random() * 0.4, y: 0.3 + k * 0.25, w: 0.28, red: false });
  let bx = plats[0] .x, by = plats[0] .y - 0.03, vy = 0, hold = 0, time = 0, dead = false, score = 0;
  const colours = CANDY.map(token), bg = token('--c-board'), white = token('--c-white'), red = token('--k-red'), ball = token('--k-pink');
  const press = (e              )       => { hold = rel(canvas, e)[0] < 0.5 ? -1 : 1; canvas.setPointerCapture(e.pointerId); };
  canvas.addEventListener('pointerdown', press);
  canvas.addEventListener('pointermove', (e) => { if (hold) hold = rel(canvas, e)[0] < 0.5 ? -1 : 1; });
  canvas.addEventListener('pointerup', () => { hold = 0; });
  canvas.addEventListener('pointercancel', () => { hold = 0; });
  run((dt) => {
    const [W, H] = size();
    if (!dead) {
      time += dt;
      const rise = (0.16 + time * 0.004) * dt;
      for (const p of plats) p.y -= rise;
      while (plats[0] && plats[0].y < -0.05) plats.shift();
      const last = plats[plats.length - 1] ;
      if (last.y < 1.35) plats.push({ x: 0.15 + Math.random() * 0.7, y: last.y + 0.22 + Math.random() * 0.08, w: 0.2 + Math.random() * 0.12, red: time > 8 && Math.random() < 0.18 });
      bx = Math.max(0.03, Math.min(0.97, bx + hold * 0.55 * dt));
      vy += 1.8 * dt;
      let ny = by + vy * dt;
      for (const p of plats) {
        if (vy >= 0 && Math.abs(bx - p.x) < p.w / 2 && by <= p.y - 0.02 + rise && ny >= p.y - 0.02) {
          if (p.red) { dead = true; break; }
          ny = p.y - 0.02; vy = 0;
        }
      }
      by = ny;
      if (by < 0.04 || by > 1.52) dead = true;
      score = Math.floor(time * 10);
      kit.score(score);
      if (dead) { kit.sound('wrong'); kit.lose({ score, note: t('arc.rapid.time', { n: Math.floor(time) }) }); }
    }
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = red;
    for (let k = 0; k < 14; k++) { ctx.beginPath(); ctx.moveTo((k / 14) * W, 0); ctx.lineTo(((k + 0.5) / 14) * W, H * 0.035); ctx.lineTo(((k + 1) / 14) * W, 0); ctx.fill(); }
    plats.forEach((p, k) => rounded(ctx, (p.x - p.w / 2) * W, (p.y / 1.5) * H, p.w * W, H * 0.026, 6, p.red ? red : colours[(k + 2) % colours.length] ));
    ctx.fillStyle = ball; ctx.beginPath(); ctx.arc(bx * W, (by / 1.5) * H, W * 0.028, 0, 7); ctx.fill();
    ctx.fillStyle = white; ctx.globalAlpha = 0.4; ctx.fillRect(0, H - 4, W, 4); ctx.globalAlpha = 1;
  });
  kit.status(t('arc.rapid.how'));
  return canvas;
};
export default game;
