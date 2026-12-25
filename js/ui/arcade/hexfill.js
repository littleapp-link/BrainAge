// 六邊形拼圖: drag every piece into the hexagon so it is filled exactly. Tap a placed piece to take it back.
import { h, mount } from '../../dom.js';
import { t } from '../../i18n/index.js';
import { hexCells, jigsaw,         } from '../../core/arcade/grids.js';
import { draggable, hexPiece, hexPos, toAxial } from './drag.js';
                                           

const game             = (kit) => {
  const { radius, pieces } = jigsaw(kit.diff, kit.rand);
  const W = radius === 2 ? 17 : 12.5, cells = hexCells(radius), key = (c    )         => c.join(',');
  const owner = new Map                (); // cell -> piece
  const placedAt = new Map            ();
  let preview           = [], moves = 0;
  const field = h('div', { class: 'board hexfield' });
  const tray = h('div', { class: 'tray wrap' });
  const fitsAt = (p        , [q, r]    )          => pieces[p] .every(([dq, dr]) => { const k = key([q + dq, r + dr]); return cells.some((c) => key(c) === k) && !owner.has(k); });
  const target = (x        , y        )     => { const b = field.getBoundingClientRect(); return toAxial(((x - b.left) / b.width) * 100, ((y - b.top) / b.height) * 100, W); };
  const pieceEl = (p        , w        , ghost = false)              => hexPiece(h, pieces[p] , () => `k${p % 11}`, w, ghost);
  const draw = ()       => {
    mount(field, ...cells.map((c) => {
      const [x, y] = hexPos(c[0], c[1], W), o = owner.get(key(c));
      const el = h('span', { class: `hx6 ${o !== undefined ? `k${o % 11} placed` : 'empty'}${preview.includes(key(c)) ? ' prev' : ''}`, 'data-ax': key(c), style: `left:${x}%;top:${y}%;width:${W * 0.96}%` });
      if (o !== undefined) el.addEventListener('click', () => { for (const [k, v] of [...owner]) if (v === o) owner.delete(k); placedAt.delete(o); kit.sound('tap'); draw(); });
      return el;
    }));
    mount(tray, ...pieces.map((_, p) => {
      if (placedAt.has(p)) return h('div', { class: 'slot hidden' });
      const el = h('div', { class: 'slot hxslot', 'data-cells': JSON.stringify(pieces[p]) }, pieceEl(p, 14));
      draggable(el, () => pieceEl(p, (field.getBoundingClientRect().width * W) / 100, true), {
        over: (x, y) => { const a = target(x, y); preview = fitsAt(p, a) ? pieces[p] .map(([dq, dr]) => key([a[0] + dq, a[1] + dr])) : []; draw(); },
        drop: (x, y) => { const a = target(x, y); preview = []; if (fitsAt(p, a)) put(p, a); else { kit.sound('wrong'); draw(); } },
        cancel: () => { preview = []; draw(); },
      });
      return el;
    }));
    kit.status(t('arc.hexfill.left', { n: pieces.length - placedAt.size }));
  };
  function put(p        , [q, r]    )       {
    for (const [dq, dr] of pieces[p] ) owner.set(key([q + dq, r + dr]), p);
    placedAt.set(p, [q, r]); moves++; kit.sound('pop');
    draw();
    if (owner.size === cells.length) kit.win({ score: 100 * kit.diff + Math.max(0, 200 - (moves - pieces.length) * 20), stars: moves <= pieces.length ? 3 : moves <= pieces.length + 3 ? 2 : 1 });
  }
  draw();
  return h('div', { class: 'dropwrap' }, field, tray);
};
export default game;
