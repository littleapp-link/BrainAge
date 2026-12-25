// 球球向下跳 (flat Helix Jump): drag sideways to shift every floor. Let the bouncing ball drop through the gaps; red parts end the run.
import { t } from '../../i18n/index.js';
import { helixFloor, segAt, HX_SEGS } from '../../core/arcade/action.js';
import { CANDY, rel, rounded, stage, token } from './canvas.js';
                                           

const GAP = 0.3;

const game             = (kit) => {
  const { canvas, ctx, size, run } = stage(kit, 1.5, t('arc.helix'), true);
  const floors             = Array.from({ length: 6 }, (_, k) => (k === 0 ? helixFloor(0).map((v) => (v === 2 ? 1 : v)) : helixFloor(k)));
  let shift = 0, by = -0.1, vy = 0, cam = 0, score = 0, passed = 0, streak = 0, dragX                = null, dead = false;
  const safe = token('--k-cyan'), danger = token('--k-red'), ball = token('--k-yellow'), bg = token('--c-board'), white = token('--c-white');
  const colours = CANDY.map(token);
  canvas.addEventListener('pointerdown', (e) => { dragX = rel(canvas, e)[0]; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { if (dragX === null) return; const nx = rel(canvas, e)[0]; shift += nx - dragX; dragX = nx; });
  canvas.addEventListener('pointerup', () => { dragX = null; });
  canvas.addEventListener('pointercancel', () => { dragX = null; });
  run((dt) => {
    const [W, H] = size();
    if (!dead) {
      vy += 2.6 * dt;
      const ny = by + vy * dt, k = Math.floor(ny / GAP), fy = k * GAP;
      let landed = false;
      if (vy > 0 && k >= 0 && by < fy && ny >= fy) {
        const seg = floors[k] [segAt(0.5, shift)] ;
        if (seg === 0) { passed = Math.max(passed, k + 1); streak++; score += streak * 10; kit.score(score); kit.sound('tap'); if (streak >= 3) kit.toast(t('arc.drop.combo', { n: streak })); }
        else if (seg === 2 && streak < 3) { dead = true; kit.sound('wrong'); kit.lose({ score, note: t('arc.helix.floors', { n: passed }) }); }
        else { if (streak >= 3) { floors[k] = floors[k] .map(() => 0); kit.sound('pop'); } by = fy; vy = -1.15; streak = 0; landed = true; }
      }
      if (!landed && !dead) by = ny;
      while (floors.length < passed + 6) floors.push(helixFloor(floors.length));
      cam += (by - 0.4 - cam) * Math.min(1, dt * 6);
      kit.status(t('arc.helix.floors', { n: passed }));
    }
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = colours[5] ; ctx.globalAlpha = 0.25; ctx.fillRect(W * 0.46, 0, W * 0.08, H); ctx.globalAlpha = 1;
    floors.forEach((f, k) => {
      const y = (k * GAP - cam) / 1.5 * H; if (y < -20 || y > H + 20) return;
      for (let s = 0; s < HX_SEGS; s++) {
        const v = f[s] ; if (!v) continue;
        for (const off of [-1, 0, 1]) {
          const x0 = ((s / HX_SEGS + shift) % 1 + 1) % 1 + off;
          rounded(ctx, x0 * W + 1, y, W / HX_SEGS - 2, H * 0.03, 5, v === 2 ? danger : safe);
        }
      }
    });
    ctx.fillStyle = ball; ctx.beginPath(); ctx.arc(W * 0.5, ((by - cam) / 1.5) * H - W * 0.03, W * 0.03, 0, 7); ctx.fill();
    ctx.fillStyle = white; ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.arc(W * 0.49, ((by - cam) / 1.5) * H - W * 0.038, W * 0.01, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
  });
  return canvas;
};
export default game;
