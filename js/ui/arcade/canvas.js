// Canvas helper for action games: sharp on high-DPI screens, colours from the design tokens, a frame loop that stops on leave.
import { h } from '../../dom.js';
import { t } from '../../i18n/index.js';
                                          

export const token = (name        )         => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
export const CANDY = ['--k-red', '--k-orange', '--k-yellow', '--k-green', '--k-cyan', '--k-blue', '--k-purple', '--k-pink'];

/** A canvas board. `tapToStart`: nothing moves until the first touch (for games that need you ready). Holds still while paused. */
export function stage(kit           , aspect        , label        , tapToStart = false)                                                                                                                                         {
  const canvas = h('canvas', { class: 'board arena', style: `aspect-ratio:1/${aspect};--ar:${1 / aspect}`, 'aria-label': label });
  let started = !tapToStart;
  canvas.addEventListener('pointerdown', () => { started = true; }, { capture: true });
  const ctx = canvas.getContext('2d') ;
  let W = 0, H = 0;
  const size = ()                   => {
    if (!W) { const w = canvas.clientWidth || 340; canvas.width = W = Math.round(w * devicePixelRatio); canvas.height = H = Math.round(w * aspect * devicePixelRatio); }
    return [W, H];
  };
  const run = (frame                      )       => {
    let last = 0;
    const tick = (now        )       => {
      if (!kit.alive()) return;
      size();
      const still = !started || kit.paused();
      const dt = still ? 0 : Math.min(0.033, last ? (now - last) / 1000 : 0);
      last = still ? 0 : now;
      frame(dt);
      if (!started) {
        ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = token('--c-white'); ctx.font = `bold ${W * 0.07}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(t('arc.tapStart'), W / 2, H / 2);
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  return { canvas, ctx, size, run };
}

/** Pointer position as 0..1 of the canvas. */
export const rel = (c                   , e              )                   => {
  const b = c.getBoundingClientRect();
  return [(e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height];
};

/** A glossy candy block: base colour, a shine band on top, a darker bottom edge. */
export function rounded(ctx                          , x        , y        , w        , hgt        , r        , fill        )       {
  ctx.fillStyle = fill; ctx.beginPath(); ctx.roundRect(x, y, w, hgt, r); ctx.fill();
  const g = ctx.createLinearGradient(0, y, 0, y + hgt);
  g.addColorStop(0, 'rgba(255,255,255,.45)'); g.addColorStop(0.45, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.25)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(x, y, w, hgt, r); ctx.fill();
}
