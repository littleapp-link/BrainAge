// 數字魔方: tap a ↻ button to turn the four numbers around it clockwise. Put the numbers in order 1, 2, 3 ...
import { h, mount } from '../../dom.js';
import { t } from '../../i18n/index.js';
import { inOrder, rotate, rotPuzzle } from '../../core/arcade/grids.js';
                                           

const game             = (kit) => {
  const p = rotPuzzle(kit.diff, kit.rand), n = p.n;
  let grid = p.grid, moves = 0, done = false, spin = -1;
  const board = h('div', { class: 'board rot', style: `--n:${n}` });
  const draw = ()       => {
    const tiles = grid.map((v, i) => h('span', { class: `rt k${(v - 1) % 11}${v === i + 1 ? ' home' : ''}` }, String(v)));
    const knobs = [...Array((n - 1) * (n - 1)).keys()].map((k) => h('button', {
      type: 'button', class: `knob${k === spin ? ' spin' : ''}`, 'aria-label': t('arc.rotate.turn'),
      style: `left:${((k % (n - 1)) + 1) * (100 / n)}%;top:${(Math.floor(k / (n - 1)) + 1) * (100 / n)}%`, onclick: () => turn(k),
    }, '↻'));
    mount(board, ...tiles, ...knobs);
    kit.status(t('arc.rotate.moves', { n: moves }));
  };
  function turn(k        )       {
    if (done) return;
    grid = rotate(grid, n, k); moves++; spin = k; kit.sound('tap'); draw();
    if (inOrder(grid)) { done = true; kit.win({ score: 300 + kit.diff * 50 - moves * 5, stars: moves <= p.turns ? 3 : moves <= p.turns * 2 ? 2 : 1 }); }
  }
  kit.status(t('arc.rotate.moves', { n: 0 }));
  draw();
  return board;
};
export default game;
