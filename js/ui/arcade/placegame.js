// Place-and-merge games: 合體模式 (squares), 數字消除 (hexagons), 六邊形合合樂 (hexagon dice; a 7 clears its neighbours).
import { h, mount } from '../../dom.js';
import { t } from '../../i18n/index.js';
import { doubling, hexShape, isFull, nextPiece, place, plusOne, squareShape,            } from '../../core/arcade/triple.js';
import { numClass, short } from './num.js';
                                           
import { isObj, num, nums } from './saved.js';

const DICE = ['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];

export const makePlace = (kind                              )             => (kit) => {
  const shape = kind === 'square' ? squareShape(5) : hexShape(2);
  const step = kind === 'dice' ? plusOne : doubling, first = kind === 'dice' ? 1 : 2, cap = kind === 'dice' ? 7 : Infinity;
  const saved = kit.run.load((v)                                             => isObj(v) && num(v.s) && num(v.p) && nums(v.b, shape.cells.length));
  let board        = saved?.b ?? shape.cells.map(() => 0), score = saved?.s ?? 0, piece = saved?.p ?? first, hit = -1;
  if (saved) kit.score(score, true);
  const label = (v        )         => (kind === 'dice' ? DICE[v] ?? String(v) : short(v));
  const cls = (v        )         => (kind === 'dice' ? `nt dice k${v - 1}` : numClass(v));
  const wrap = h('div', { class: `board placeb ${kind === 'square' ? 'sq' : 'hex'}` });
  const nextEl = h('div', { class: 'nextbox' });
  const draw = ()       => {
    mount(wrap, ...shape.cells.map(([x, y], i) => {
      const style = kind === 'square' ? '' : `left:${50 + (x + y / 2) * 19.5}%;top:${50 + y * 16.9}%`;
      const v = board[i] ;
      return h('button', { type: 'button', class: `${v ? cls(v) : 'pcell'}${i === hit ? ' merged' : ''}${kind === 'square' ? '' : ' hx'}`, style, onclick: () => put(i) }, v ? label(v) : '');
    }));
    mount(nextEl, h('small', {}, t('arc.drop.next')), h('span', { class: cls(piece) }, label(piece)));
  };
  function put(i        )       {
    if (board[i]) return kit.sound('wrong');
    const r = place(shape, board, i, piece, step, cap);
    board = r.board; hit = r.merges ? i : -1;
    score += r.gained + 1;
    kit.score(score);
    kit.sound(r.merges ? 'pop' : 'tap');
    if (r.merges > 1) { kit.toast(t('arc.drop.combo', { n: r.merges })); kit.shake(r.merges > 2); }
    piece = nextPiece(board, first, step);
    draw();
    kit.run.save({ b: board, s: score, p: piece });
    if (isFull(board)) kit.later(() => kit.lose({ score }), 400);
  }
  kit.status(t(kind === 'dice' ? 'arc.place.howDice' : 'arc.place.how'));
  draw();
  return h('div', { class: 'dropwrap' }, nextEl, wrap);
};
