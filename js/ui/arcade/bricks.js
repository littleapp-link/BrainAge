// Brick breaker on a canvas: drag anywhere to move the paddle, tap to launch. Bricks with more hits are darker. Three balls.
import { h } from '../../dom.js';
import { t } from '../../i18n/index.js';
import { bricks as layout, paddleBounce, speedFor, BR_COLS } from '../../core/arcade/bricks.js';
import { rounded } from './canvas.js';
                                           

const css = (name        )         => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

const game             = (kit) => {
  const canvas = h('canvas', { class: 'board bricks', style: `--ar:${1 / 1.3}`, 'aria-label': t('arc.bricks.aria') });
  const ctx = canvas.getContext('2d') ;
  const grid = layout(kit.diff);
  const colour = [css('--k-red'), css('--k-orange'), css('--k-yellow'), css('--k-green'), css('--k-cyan'), css('--k-blue'), css('--k-purple'), css('--k-pink')];
  const pal = { bg: css('--c-board'), ball: css('--c-white'), paddle: css('--k-cyan'), text: css('--c-gold') };
  let W = 0, H = 0, px = 0.5, score = 0, lives = 3, last = 0, stuck = true;
  const ball = { x: 0.5, y: 0.8, vx: 0, vy: 0, r: 0.018 };
  const PW = 0.2, PY = 0.92, BH = 0.045, TOP = 0.08;
  const sparks                                                                              = [];
  const resize = ()       => {
    const w = canvas.clientWidth || 340;
    canvas.width = Math.round(w * devicePixelRatio); canvas.height = Math.round(w * 1.3 * devicePixelRatio);
    W = canvas.width; H = canvas.height;
  };
  const move = (clientX        )       => { const r = canvas.getBoundingClientRect(); px = Math.max(PW / 2, Math.min(1 - PW / 2, (clientX - r.left) / r.width)); };
  canvas.addEventListener('pointermove', (e) => move(e.clientX));
  canvas.addEventListener('pointerdown', (e) => { move(e.clientX); if (stuck) launch(); });
  const launch = ()       => { stuck = false; const v = paddleBounce((Math.random() - 0.5) * 0.6, speedFor(kit.diff)); ball.vx = v.vx; ball.vy = v.vy; };
  const status = ()       => kit.status(t('arc.bricks.lives', { n: lives }) + (stuck ? ` · ${t('arc.bricks.tap')}` : ''));
  const bw = 1 / BR_COLS;
  const step = (dt        )       => {
    if (stuck) { ball.x = px; ball.y = PY - ball.r - 0.01; return; }
    const aspect = 1.3;
    ball.x += ball.vx * dt; ball.y += (ball.vy * dt) / aspect;
    if (ball.x < ball.r) { ball.x = ball.r; ball.vx = Math.abs(ball.vx); }
    if (ball.x > 1 - ball.r) { ball.x = 1 - ball.r; ball.vx = -Math.abs(ball.vx); }
    if (ball.y < ball.r) { ball.y = ball.r; ball.vy = Math.abs(ball.vy); }
    if (ball.vy > 0 && ball.y + ball.r >= PY && ball.y < PY + 0.02 && Math.abs(ball.x - px) <= PW / 2 + ball.r) {
      const v = paddleBounce((ball.x - px) / (PW / 2), Math.hypot(ball.vx, ball.vy)); ball.vx = v.vx; ball.vy = v.vy; kit.sound('tap');
    }
    if (ball.y > 1.02) {
      lives--; stuck = true; kit.sound('wrong'); status();
      if (lives <= 0) kit.lose({ score });
      return;
    }
    // bricks: find the cell under the ball
    const row = Math.floor((ball.y - TOP) / BH), col = Math.floor(ball.x / bw);
    if (row >= 0 && row < grid.length && col >= 0 && col < BR_COLS && grid[row] [col]  > 0) {
      grid[row] [col] --;
      score += 10;
      kit.score(score);
      const cx = (col + 0.5) * bw, cy = TOP + (row + 0.5) * BH;
      if (Math.abs(ball.x - cx) / bw > Math.abs(ball.y - cy) / BH) ball.vx = -ball.vx; else ball.vy = -ball.vy;
      if (grid[row] [col] === 0) {
        kit.sound('pop');
        for (let k = 0; k < 10; k++) sparks.push({ x: cx, y: cy, vx: (Math.random() - 0.5) * 0.6, vy: (Math.random() - 0.5) * 0.6, life: 0.5, c: colour[(row + k) % colour.length]  });
        if (!grid.flat().some((v) => v > 0)) kit.win({ score: score + lives * 100, stars: lives, note: t('arc.bricks.left', { n: lives }) });
      }
      ball.x += ball.vx * dt; ball.y += (ball.vy * dt) / aspect;
    }
  };
  const draw = ()       => {
    ctx.fillStyle = pal.bg; ctx.fillRect(0, 0, W, H);
    grid.forEach((line, r) => line.forEach((hp, c) => {
      if (!hp) return;
      const x = c * bw * W, y = (TOP + r * BH) * H;
      rounded(ctx, x + 2, y + 2, bw * W - 4, BH * H - 4, 6, colour[r % colour.length] );
      if (hp > 1) { ctx.strokeStyle = pal.ball; ctx.lineWidth = hp; ctx.beginPath(); ctx.roundRect(x + 2, y + 2, bw * W - 4, BH * H - 4, 6); ctx.stroke(); }
    }));
    for (const s of sparks) { ctx.globalAlpha = Math.max(0, s.life * 2); ctx.fillStyle = s.c; ctx.fillRect(s.x * W - 3, s.y * H - 3, 6, 6); }
    ctx.globalAlpha = 1;
    ctx.fillStyle = pal.paddle; ctx.beginPath(); ctx.roundRect((px - PW / 2) * W, PY * H, PW * W, 0.022 * H, 8); ctx.fill();
    ctx.fillStyle = pal.ball; ctx.beginPath(); ctx.arc(ball.x * W, ball.y * H, ball.r * W, 0, Math.PI * 2); ctx.fill();
  };
  const frame = (now        )       => {
    if (!kit.alive()) return;
    if (W === 0) resize();
    const dt = kit.paused() ? 0 : Math.min(0.033, last ? (now - last) / 1000 : 0);
    last = kit.paused() ? 0 : now;
    for (let k = 0; k < 4; k++) step(dt / 4);
    for (const s of sparks) { s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt; }
    while (sparks.length && sparks[0] .life <= 0) sparks.shift();
    draw();
    requestAnimationFrame(frame);
  };
  status();
  requestAnimationFrame(frame);
  return canvas;
};
export default game;
