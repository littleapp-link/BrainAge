// 完美拼接 (like Slices): each piece fills some of the six slices of a plate. Tap a plate to put it there; a full plate clears.
import { h, mount } from '../../dom.js';
import { t } from '../../i18n/index.js';
import { fillPlate, fitsPlate, plateFull, slicePiece,            } from '../../core/arcade/action.js';
import { s } from '../svg.js';
                                           
import { isObj, num, nums } from './saved.js';

const wedge = (k        )         => {
  const a0 = ((k * 60 - 90) * Math.PI) / 180, a1 = (((k + 1) * 60 - 90) * Math.PI) / 180;
  return `M50 50 L${50 + 44 * Math.cos(a0)} ${50 + 44 * Math.sin(a0)} A44 44 0 0 1 ${50 + 44 * Math.cos(a1)} ${50 + 44 * Math.sin(a1)} Z`;
};

const game             = (kit) => {
                                                                                                     
  const bools = (x         )                 => Array.isArray(x) && x.length === 6 && x.every((b) => typeof b === 'boolean');
  const saved = kit.run.load((v)           => isObj(v) && num(v.s) && num(v.c) && Array.isArray(v.pl) && v.pl.length === 6 && v.pl.every(bools) && Array.isArray(v.co) && v.co.length === 6 && v.co.every((x) => nums(x, 6)) && bools(v.pi) && bools(v.nx));
  let plates          = saved?.pl ?? Array.from({ length: 6 }, () => Array         (6).fill(false)), colours             = saved?.co ?? plates.map(() => Array        (6).fill(0));
  let piece = saved?.pi ?? slicePiece(), next = saved?.nx ?? slicePiece(), colour = saved?.c ?? 1 + Math.floor(Math.random() * 8), score = saved?.s ?? 0, burst = -1;
  if (saved) kit.score(score, true);
  const board = h('div', { class: 'board slices' });
  const nextEl = h('div', { class: 'nextbox' });
  const pie = (cells                    , cols                            , cls        )             =>
    s('svg', { viewBox: '0 0 100 100', class: cls }, s('circle', { cx: 50, cy: 50, r: 46, class: 'plate' }), ...[0, 1, 2, 3, 4, 5].filter((k) => cells[k]).map((k) => s('path', { d: wedge(k), class: `wedge k${typeof cols === 'number' ? cols : cols[k]}` })));
  const draw = ()       => {
    mount(board, ...plates.map((p, i) => {
      const b = h('button', { type: 'button', class: `platebtn${fitsPlate(p, piece) ? ' ok' : ''}${i === burst ? ' burst' : ''}`, 'aria-label': t('arc.slices.plate', { n: i + 1 }), onclick: () => put(i) });
      b.append(pie(p, colours[i] , 'pie'));
      return b;
    }));
    mount(nextEl, h('small', {}, t('arc.drop.next')), (() => { const d = h('span', { class: 'piecebox' }); d.append(pie(piece, colour, 'pie big')); return d; })(), (() => { const d = h('span', { class: 'piecebox later' }); d.append(pie(next, 0, 'pie')); return d; })());
  };
  function put(i        )       {
    if (!fitsPlate(plates[i] , piece)) return kit.sound('wrong');
    plates[i] = fillPlate(plates[i] , piece);
    colours[i] = colours[i] .map((c, k) => (piece[k] ? colour : c));
    score += piece.filter(Boolean).length;
    burst = -1;
    if (plateFull(plates[i] )) { plates[i] = Array         (6).fill(false); colours[i] = Array        (6).fill(0); score += 30; burst = i; kit.sound('pop'); kit.toast(t('arc.slices.full')); } else kit.sound('tap');
    kit.score(score);
    piece = next; next = slicePiece(); colour = 1 + Math.floor(Math.random() * 8);
    draw();
    kit.run.save({ pl: plates, co: colours, pi: piece, nx: next, c: colour, s: score });
    if (!plates.some((p) => fitsPlate(p, piece))) kit.later(() => kit.lose({ score }), 500);
  }
  kit.status(t('arc.slices.how'));
  draw();
  return h('div', { class: 'dropwrap' }, nextEl, board);
};
export default game;
