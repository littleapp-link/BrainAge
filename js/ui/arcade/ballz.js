// 彈來彈趣 (like Ballz): drag to aim, let go to fire all your balls. Each hit takes one off a block. Blocks move down every turn.
import { t } from '../../i18n/index.js';
import { ballzRow, BZ_COLS, BZ_ROWS } from '../../core/arcade/action.js';
import { CANDY, rel, rounded, stage, token } from './canvas.js';
                                           
import { isObj, num, nums } from './saved.js';

const ASPECT = (BZ_ROWS + 2) / BZ_COLS;

const game             = (kit) => {
  const { canvas, ctx, size, run } = stage(kit, ASPECT, t('arc.ballz'));
  const rows             = Array.from({ length: BZ_ROWS }, () => Array        (BZ_COLS).fill(0));
  let turn = 1, balls = 1, gain = 0, lx = 0.5, aim                          = null, flying                                                                    = [], toFire = 0, fireT = 0, firstX                = null, over = false, shot                          = null;
  rows[0] = ballzRow(turn + 2); rows[1] = ballzRow(turn + 1); rows[2] = ballzRow(turn);
  rows[1] = rows[1] .map((v) => (v === -1 ? 0 : v)); rows[2] = rows[2] .map((v) => (v === -1 ? 0 : v));
  const saved = kit.run.load((v)                                                        => isObj(v) && nums(v.r, BZ_ROWS * BZ_COLS) && num(v.t) && num(v.b) && num(v.x));
  if (saved) {
    saved.r.forEach((v, k) => { rows[Math.floor(k / BZ_COLS)] [k % BZ_COLS] = v; });
    turn = saved.t; balls = saved.b; lx = Math.min(0.97, Math.max(0.03, saved.x)); kit.score(turn - 1, true);
  }
  const flashes                                           = [], pops                                           = [];
  const sparks                                                                              = [];
  const floor = (BZ_ROWS + 1) / BZ_COLS / ASPECT; // in 0..1 of height
  const cw = 1 / BZ_COLS, ch = 1 / (BZ_ROWS + 2);
  const colours = CANDY.map(token), white = token('--c-white'), bg = token('--c-board'), gold = token('--c-gold');
  kit.status(t('arc.ballz.balls', { n: balls }));
  canvas.addEventListener('pointerdown', (e) => { if (!flying.length && !over) { aim = rel(canvas, e); canvas.setPointerCapture(e.pointerId); } });
  canvas.addEventListener('pointermove', (e) => { if (aim) aim = rel(canvas, e); });
  canvas.addEventListener('pointerup', () => {
    if (!aim) return;
    const [ax, ay] = aim; aim = null;
    let dx = ax - lx, dy = (ay - floor) * ASPECT;
    if (dy > -0.05) return;
    const len = Math.hypot(dx, dy); dx /= len; dy /= len;
    toFire = balls; fireT = 0; firstX = null; kit.run.unsaved();
    flying = [];
    shot = [dx, dy];
  });
  const endTurn = ()       => {
    lx = firstX ?? lx; balls += gain; gain = 0; turn++;
    kit.score(turn - 1);
    if (rows[BZ_ROWS - 1] .some((v) => v > 0)) { over = true; kit.lose({ score: turn - 1, note: t('arc.ballz.reached', { n: turn - 1 }) }); return; }
    rows.pop(); rows.unshift(ballzRow(turn));
    kit.status(t('arc.ballz.balls', { n: balls }));
    kit.run.save({ r: rows.flat(), t: turn, b: balls, x: lx });
  };
  run((dt) => {
    const [W, H] = size();
    const dir = shot;
    if (toFire > 0 && dir) { fireT -= dt; if (fireT <= 0) { flying.push({ x: lx, y: floor - 0.01, vx: dir[0] * 1.1, vy: dir[1] * 1.1, done: false }); toFire--; fireT = 0.07; } }
    for (const b of flying) {
      if (b.done) continue;
      for (let s = 0; s < 4; s++) {
        b.x += (b.vx * dt) / 4; b.y += (b.vy * dt) / 4 / ASPECT;
        if (b.x < 0.015 || b.x > 0.985) { b.vx = -b.vx; b.x = Math.max(0.015, Math.min(0.985, b.x)); }
        if (b.y < 0.01) { b.vy = Math.abs(b.vy); }
        if (b.y >= floor) { b.done = true; b.y = floor; if (firstX === null) firstX = b.x; break; }
        const c = Math.floor(b.x / cw), r = Math.floor(b.y / ch) - 1;
        if (r >= 0 && r < BZ_ROWS && c >= 0 && c < BZ_COLS) {
          const v = rows[r] [c] ;
          if (v === -1) { rows[r] [c] = 0; gain++; kit.sound('tap'); pops.push({ x: (c + 0.5) * cw, y: (r + 1.5) * ch, life: 0.8 }); }
          else if (v > 0) {
            rows[r] [c] = v - 1; kit.sound(v === 1 ? 'pop' : 'tap'); flashes.push({ r, c, life: 0.12 });
            if (v === 1) for (let k = 0; k < 12; k++) sparks.push({ x: (c + 0.5) * cw, y: (r + 1.5) * ch, vx: (Math.random() - 0.5) * 0.8, vy: (Math.random() - 0.5) * 0.8, life: 0.5, c: colours[(k + c) % colours.length]  });
            const cx = (c + 0.5) * cw, cy = (r + 1.5) * ch;
            if (Math.abs(b.x - cx) / cw > Math.abs(b.y - cy) / ch) b.vx = -b.vx; else b.vy = -b.vy;
            b.x += (b.vx * dt) / 4; b.y += (b.vy * dt) / 4 / ASPECT;
          }
        }
      }
    }
    if (dir && toFire === 0 && flying.length && flying.every((b) => b.done)) { flying = []; shot = null; endTurn(); }
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    rows.forEach((row, r) => row.forEach((v, c) => {
      const x = c * cw * W, y = (r + 1) * ch * H;
      if (v > 0) {
        rounded(ctx, x + 3, y + 3, cw * W - 6, ch * H - 6, 8, colours[Math.min(colours.length - 1, Math.floor(v / Math.max(1, turn / 4)) % colours.length)] );
        ctx.fillStyle = white; ctx.font = `bold ${ch * H * 0.4}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(v), x + (cw * W) / 2, y + (ch * H) / 2);
      } else if (v === -1) { ctx.strokeStyle = gold; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x + (cw * W) / 2, y + (ch * H) / 2, cw * W * 0.2, 0, 7); ctx.stroke(); }
    }));
    for (const f of flashes) { f.life -= dt; if (f.life > 0 && rows[f.r] [f.c]  > 0) { ctx.globalAlpha = f.life * 5; rounded(ctx, f.c * cw * W + 3, (f.r + 1) * ch * H + 3, cw * W - 6, ch * H - 6, 8, white); } }
    ctx.globalAlpha = 1;
    while (flashes.length && flashes[0] .life <= 0) flashes.shift();
    for (const p of pops) { p.life -= dt; p.y -= dt * 0.06; ctx.globalAlpha = Math.min(1, p.life * 2); ctx.fillStyle = gold; ctx.font = `bold ${W * 0.05}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(t('arc.ballz.plus'), p.x * W, p.y * H); }
    ctx.globalAlpha = 1;
    while (pops.length && pops[0] .life <= 0) pops.shift();
    for (const s of sparks) { s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt; ctx.globalAlpha = Math.max(0, s.life * 2); ctx.fillStyle = s.c; ctx.beginPath(); ctx.arc(s.x * W, s.y * H, W * 0.008, 0, 7); ctx.fill(); }
    ctx.globalAlpha = 1;
    while (sparks.length && sparks[0] .life <= 0) sparks.shift();
    ctx.fillStyle = gold; ctx.fillRect(0, floor * H, W, 3);
    if (aim) {
      ctx.setLineDash([6, 8]); ctx.strokeStyle = white; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(lx * W, floor * H);
      ctx.lineTo(lx * W + (aim[0] - lx) * W * 3, floor * H + (aim[1] - floor) * H * 3); ctx.stroke(); ctx.setLineDash([]);
    }
    ctx.fillStyle = white;
    for (const b of flying) if (!b.done) { ctx.beginPath(); ctx.arc(b.x * W, b.y * H, W * 0.02, 0, 7); ctx.fill(); }
    if (!flying.length || toFire > 0) { ctx.beginPath(); ctx.arc(lx * W, floor * H - W * 0.022, W * 0.022, 0, 7); ctx.fill(); ctx.font = `bold ${W * 0.035}px system-ui`; ctx.fillText(`×${balls}`, lx * W, floor * H + W * 0.045); }
  });
  return canvas;
};
export default game;
