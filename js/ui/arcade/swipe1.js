// 連成一線: swipe a number into its neighbour; equal numbers join (4 → 8 ← 4). A new number appears after each join.
import { h, mount } from '../../dom.js';
import { t } from '../../i18n/index.js';
import { start, stuck, swipe, SM,          } from '../../core/arcade/swipemerge.js';
import { numClass, short } from './num.js';
                                           
import { isObj, num, nums } from './saved.js';

const game             = (kit) => {
  const saved = kit.run.load((v)                                  => isObj(v) && num(v.s) && nums(v.g, SM * SM));
  let grid = saved?.g ?? start(), score = saved?.s ?? 0, hit = -1;
  if (saved) kit.score(score, true);
  const board = h('div', { class: 'board tapb', style: `--n:${SM}` });
  const draw = ()       => mount(board, ...grid.map((v, i) => {
    const el = h('div', { class: `${v ? numClass(v) : 'pcell'}${i === hit ? ' merged' : ''}`, role: v ? 'button' : 'presentation' }, v ? short(v) : '');
    let x = 0, y = 0;
    el.addEventListener('pointerdown', (e) => { x = e.clientX; y = e.clientY; el.setPointerCapture(e.pointerId); });
    el.addEventListener('pointerup', (e) => {
      const dx = e.clientX - x, dy = e.clientY - y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 16) return;
      go(i, Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up');
    });
    return el;
  }));
  function go(i        , d     )       {
    const r = swipe(grid, i, d);
    if (!r) return kit.sound('wrong');
    grid = r.grid;
    hit = r.gained ? i + ({ left: -1, right: 1, up: -SM, down: SM }         )[d] : -1;
    score += r.gained; kit.score(score); kit.sound(r.gained ? 'pop' : 'tap');
    draw();
    kit.run.save({ g: grid, s: score });
    if (stuck(grid)) kit.later(() => kit.lose({ score }), 500);
  }
  kit.status(t('arc.swipe.how'));
  draw();
  return board;
};
export default game;
