// 多牛百變方塊: drag the three pieces onto the 8 x 8 board; full rows and columns clear. Ends when no piece fits.
import { h, mount } from '../../dom.js';
import { t } from '../../i18n/index.js';
import { anyFit, deal, dropSquare, fits, SQ, SQ_SHAPES } from '../../core/arcade/blocks.js';
import { draggable } from './drag.js';
                                           
import { isObj, num, nums } from './saved.js';

const game             = (kit) => {
  const saved = kit.run.load((v)                                                                     => isObj(v) && num(v.s) && nums(v.b, SQ * SQ) && nums(v.c, 3) && Array.isArray(v.h) && v.h.length === 3 && v.h.every((p) => p === null || (Number.isInteger(p) && p >= 0 && p < SQ_SHAPES.length)));
  let board = saved?.b ?? Array        (SQ * SQ).fill(0), hand                    = saved?.h ?? deal(), colours = saved?.c ?? hand.map(() => 1 + Math.floor(Math.random() * 7)), score = saved?.s ?? 0;
  if (saved) kit.score(score, true);
  let preview           = [], burst           = [];
  const grid = h('div', { class: 'board sq8' });
  const tray = h('div', { class: 'tray' });
  const cellAt = (x        , y        )                   => {
    const b = grid.getBoundingClientRect(), size = b.width / SQ;
    return [Math.round((y - b.top - size / 2) / size), Math.round((x - b.left - size / 2) / size)];
  };
  const pieceEl = (shape        , colour        , cls        )              => {
    const cells = SQ_SHAPES[shape] , rows = Math.max(...cells.map((c) => c[0])) + 1, cols = Math.max(...cells.map((c) => c[1])) + 1;
    return h('div', { class: `piece ${cls}`, style: `--pr:${rows};--pc:${cols}` }, ...cells.map(([r, c]) => h('span', { class: `blk k${colour}`, style: `grid-row:${r + 1};grid-column:${c + 1}` })));
  };
  const draw = ()       => {
    mount(grid, ...board.map((v, i) => h('span', { class: `${v ? `blk k${v}` : 'sqc'}${preview.includes(i) ? ' prev' : ''}${burst.includes(i) ? ' burst' : ''}` })));
    mount(tray, ...hand.map((shape, k) => {
      if (shape === null) return h('div', { class: 'slot' });
      const el = h('div', { class: `slot${anyFit(board, SQ_SHAPES[shape] ) ? '' : ' nofit'}` }, pieceEl(shape, colours[k] , 'small'));
      draggable(el, () => { const g = pieceEl(shape, colours[k] , 'big'); g.style.setProperty('--cell', `${grid.getBoundingClientRect().width / SQ}px`); return g; }, {
        over: (x, y) => { const [r, c] = cellAt(x, y); preview = fits(board, SQ_SHAPES[shape] , r, c) ? SQ_SHAPES[shape] .map(([dr, dc]) => (r + dr) * SQ + c + dc) : []; draw(); },
        drop: (x, y) => { const [r, c] = cellAt(x, y); preview = []; if (fits(board, SQ_SHAPES[shape] , r, c)) put(k, shape, r, c); else draw(); },
        cancel: () => { preview = []; draw(); },
      });
      return el;
    }));
  };
  function put(k        , shape        , r        , c        )       {
    const res = dropSquare(board, SQ_SHAPES[shape] , r, c, colours[k] );
    burst = res.cleared;
    board = res.board; hand[k] = null; score += res.gained; kit.score(score);
    kit.sound(res.cleared.length ? 'pop' : 'tap');
    if (res.cleared.length >= SQ * 2) { kit.toast(t('arc.drop.combo', { n: Math.round(res.cleared.length / SQ) })); kit.shake(res.cleared.length >= SQ * 3); }
    if (hand.every((p) => p === null)) { hand = deal(); colours = hand.map(() => 1 + Math.floor(Math.random() * 7)); }
    draw(); burst = [];
    kit.run.save({ b: board, h: hand, c: colours, s: score });
    if (!hand.some((p) => p !== null && anyFit(board, SQ_SHAPES[p] ))) kit.later(() => kit.lose({ score }), 600);
  }
  kit.status(t('arc.blocks.how'));
  draw();
  return h('div', { class: 'dropwrap' }, grid, tray);
};
export default game;
