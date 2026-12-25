// Classic 2048: swipe (or arrow keys) to slide; equal tiles merge. Tiles keep their identity, so they glide and pop like the original.
import { h } from '../../dom.js';
import { t } from '../../i18n/index.js';
import { alive, canMove, N, slide, spawn, start, top,           } from '../../core/arcade/g2048.js';
import { onSwipe } from './swipe.js';
                                           
import { isObj, num, nums } from './saved.js';

const game             = (kit) => {
  const saved = kit.run.load((v)                                    => isObj(v) && num(v.s) && Array.isArray(v.t) && v.t.every((x) => nums(x, 3)));
  let tiles         = saved ? saved.t.map(([v, r, c], k) => ({ id: -(k + 1), v: v , r: r , c: c  })) : start(), score = saved?.s ?? 0, reached = top(tiles) >= 2048, busy = false;
  if (saved) kit.score(score, true);
  const keep = ()       => kit.run.save({ t: alive(tiles).map((x) => [x.v, x.r, x.c]), s: score });
  const layer = h('div', { class: 't48-layer' });
  const board = h('div', { class: 'board t48' }, ...Array.from({ length: N * N }, () => h('div', { class: 't48-cell' })), layer);
  const els = new Map                     ();
  const draw = ()       => {
    const seen = new Set        ();
    for (const tile of tiles) {
      seen.add(tile.id);
      let el = els.get(tile.id);
      if (!el) { el = h('div', { class: 't48-tile' }); els.set(tile.id, el); layer.append(el); }
      el.style.setProperty('--r', String(tile.r));
      el.style.setProperty('--c', String(tile.c));
      if (tile.v > 0) {
        el.textContent = String(tile.v);
        el.className = `t48-tile v${tile.v > 2048 ? 'big' : tile.v}${tile.merged ? ' merged' : ''}${tile.fresh ? ' fresh' : ''}`;
      }
    }
    for (const [id, el] of els) if (!seen.has(id)) { el.remove(); els.delete(id); }
  };
  const go = (dir                                  )       => {
    if (busy || !kit.alive()) return;
    const r = slide(alive(tiles), dir);
    if (!r.moved) return;
    busy = true;
    tiles = r.tiles;
    score += r.gained;
    kit.score(score);
    if (r.gained) kit.sound('pop');
    draw();
    setTimeout(() => {
      tiles = spawn(alive(tiles));
      draw();
      busy = false;
      keep();
      if (!reached && top(tiles) >= 2048) { reached = true; kit.toast(t('arc.2048.reached')); kit.sound('cheer'); }
      if (!canMove(tiles)) kit.later(() => kit.lose({ score, note: t('arc.2048.top', { n: top(tiles) }) }), 500);
    }, 120);
  };
  onSwipe(board, go, kit.alive);
  kit.status(t('arc.2048.how'));
  draw();
  return board;
};
export default game;
