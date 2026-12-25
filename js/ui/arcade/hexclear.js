// 六邊形消除: drag hexagon pieces onto the big hexagon; a full line in any of the three directions clears.
import { h, mount } from '../../dom.js';
import { t } from '../../i18n/index.js';
import { anyHexFit, dealHex, dropHex, HEX, HEX_SHAPES, hexFits, hexIndex } from '../../core/arcade/blocks.js';
import { draggable, hexPiece, hexPos, toAxial } from './drag.js';
                                           
import { isObj, num, nums } from './saved.js';

const W = 10.4;

const game             = (kit) => {
  const saved = kit.run.load((v)                                                                     => isObj(v) && num(v.s) && nums(v.b, HEX.length) && nums(v.c, 3) && Array.isArray(v.h) && v.h.length === 3 && v.h.every((p) => p === null || (Number.isInteger(p) && p >= 0 && p < HEX_SHAPES.length)));
  let burst           = [], board = saved?.b ?? Array        (HEX.length).fill(0), hand                    = saved?.h ?? dealHex(), colours = saved?.c ?? hand.map(() => 1 + Math.floor(Math.random() * 7)), score = saved?.s ?? 0, preview           = [];
  if (saved) kit.score(score, true);
  const field = h('div', { class: 'board hexfield' });
  const tray = h('div', { class: 'tray' });
  const hexEl = (q        , r        , cls        )              => { const [x, y] = hexPos(q, r, W); return h('span', { class: `hx6 ${cls}`, style: `left:${x}%;top:${y}%;width:${W * 0.96}%` }); };
  const target = (x        , y        )                   => { const b = field.getBoundingClientRect(); return toAxial(((x - b.left) / b.width) * 100, ((y - b.top) / b.height) * 100, W); };
  const pieceEl = (shape        , colour        , w        , ghost = false)              => hexPiece(h, HEX_SHAPES[shape] , () => `k${colour}`, w, ghost);
  const draw = ()       => {
    mount(field, ...HEX.map(([q, r], i) => hexEl(q, r, `${board[i] ? `k${board[i]}` : burst.includes(i) ? 'joined empty' : 'empty'}${preview.includes(i) ? ' prev' : ''}`)));
    mount(tray, ...hand.map((shape, k) => {
      if (shape === null) return h('div', { class: 'slot' });
      const el = h('div', { class: `slot hxslot${anyHexFit(board, HEX_SHAPES[shape] ) ? '' : ' nofit'}` }, pieceEl(shape, colours[k] , 18));
      draggable(el, () => pieceEl(shape, colours[k] , (field.getBoundingClientRect().width * W) / 100, true), {
        over: (x, y) => { const [q, r] = target(x, y); preview = hexFits(board, HEX_SHAPES[shape] , q, r) ? HEX_SHAPES[shape] .map(([dq, dr]) => hexIndex(q + dq, r + dr)) : []; draw(); },
        drop: (x, y) => { const [q, r] = target(x, y); preview = []; if (hexFits(board, HEX_SHAPES[shape] , q, r)) put(k, shape, q, r); else draw(); },
        cancel: () => { preview = []; draw(); },
      });
      return el;
    }));
  };
  function put(k        , shape        , q        , r        )       {
    const res = dropHex(board, HEX_SHAPES[shape] , q, r, colours[k] );
    board = res.board; hand[k] = null; score += res.gained; kit.score(score);
    burst = res.cleared;
    if (res.cleared.length > 9) kit.shake();
    if (hand.every((p) => p === null)) { hand = dealHex(); colours = hand.map(() => 1 + Math.floor(Math.random() * 7)); }
    draw(); kit.sound(res.cleared.length ? 'pop' : 'tap'); burst = [];
    kit.run.save({ b: board, h: hand, c: colours, s: score });
    if (!hand.some((p) => p !== null && anyHexFit(board, HEX_SHAPES[p] ))) kit.later(() => kit.lose({ score }), 600);
  }
  kit.status(t('arc.hexclear.how'));
  draw();
  return h('div', { class: 'dropwrap' }, field, tray);
};
export default game;
