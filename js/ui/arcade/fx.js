// Game feel effects, all decorative and skipped with reduced motion: particle bursts, floating "+points", screen shake, confetti.
import { h } from '../../dom.js';

const calm = ()          => matchMedia('(prefers-reduced-motion: reduce)').matches;
let layer                     = null;
const fxLayer = ()              => {
  if (!layer || !layer.isConnected) { layer = h('div', { class: 'fx', 'aria-hidden': 'true' }); document.body.append(layer); }
  return layer;
};

/** Sparks flying out of an element (or a point), in its own colour. */
export function burst(at                            , count = 10)       {
  if (calm()) return;
  let x        , y        , colour = '';
  if (Array.isArray(at)) [x, y] = at;
  else {
    const b = at.getBoundingClientRect();
    x = b.left + b.width / 2; y = b.top + b.height / 2;
    const cs = getComputedStyle(at);
    colour = cs.getPropertyValue('--k').trim() || cs.getPropertyValue('--bg').trim() || cs.backgroundColor;
  }
  for (let k = 0; k < count; k++) {
    const a = (k / count) * Math.PI * 2 + Math.random() * 0.5, d = 30 + Math.random() * 40;
    const p = h('i', { class: 'spark', style: `left:${x}px;top:${y}px;--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d}px;${colour ? `--c:${colour}` : ''}` });
    fxLayer().append(p);
    setTimeout(() => p.remove(), 650);
  }
}

/** A "+120" that floats up from an element. */
/** A '+n' badge that pops out from under the score chip and settles into it. */
export function float(at         , text        , big = false)       {
  if (calm()) return;
  const b = at.getBoundingClientRect();
  const p = h('b', { class: `floater${big ? ' big' : ''}`, style: `left:${b.left + b.width / 2}px;top:${b.bottom - 4}px` }, text);
  fxLayer().append(p);
  setTimeout(() => p.remove(), 950);
}

export function shake(el         , strong = false)       {
  if (calm()) return;
  el.classList.remove('shake', 'shake-big'); void (el               ).offsetWidth; el.classList.add(strong ? 'shake-big' : 'shake');
}

/** Paper confetti over the whole screen for a moment. */
export function confetti(count = 46)       {
  if (calm()) return;
  const colours = ['--k-red', '--k-orange', '--k-yellow', '--k-green', '--k-cyan', '--k-blue', '--k-purple', '--k-pink'];
  for (let k = 0; k < count; k++) {
    const p = h('i', { class: 'paper', style: `left:${Math.random() * 100}vw;--c:var(${colours[k % colours.length]});--d:${(Math.random() * 0.8).toFixed(2)}s;--r:${Math.round(Math.random() * 720 - 360)}deg;--x:${Math.round(Math.random() * 120 - 60)}px` });
    fxLayer().append(p);
    setTimeout(() => p.remove(), 3200);
  }
}

/** Count a number up from 0 for a satisfying score reveal. */
export function countUp(el             , to        , ms = 900)       {
  if (calm() || to <= 0) { el.textContent = String(to); return; }
  const start = performance.now();
  const step = (now        )       => {
    const k = Math.min(1, (now - start) / ms), e = 1 - (1 - k) ** 3;
    el.textContent = String(Math.round(to * e));
    if (k < 1 && el.isConnected) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
