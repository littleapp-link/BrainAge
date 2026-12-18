// Sudoku: tap an empty box, then tap a big number. Wrong numbers are not placed, so the board never gets stuck.
import { h, mount } from '../../dom.js';
import { t } from '../../i18n/index.js';
import { sudoku } from '../../core/puzzles.js';
                                                 
                                    

export default function game(level       , kit     )              {
  const { shape, puzzle, solution } = sudoku(level);
  const { size, boxRows, boxCols } = shape;
  const grid = [...puzzle];
  let picked = grid.indexOf(0);
  const board = h('div', { class: `sudoku sudoku-${size}` });
  const draw = ()       => mount(board, ...grid.map((v, i) => {
    const r = Math.floor(i / size), c = i % size;
    const edge = `${(c + 1) % boxCols === 0 && c < size - 1 ? ' edge-r' : ''}${(r + 1) % boxRows === 0 && r < size - 1 ? ' edge-b' : ''}`;
    return h('button', {
      type: 'button', class: `cell${puzzle[i] ? ' given' : ''}${i === picked ? ' picked' : ''}${edge}`,
      'aria-label': t('sudoku.cell', { row: r + 1, col: c + 1, value: v || '-' }), disabled: puzzle[i] !== 0,
      onclick: () => { picked = i; draw(); kit.say(t('sudoku.pickNumber')); },
    }, v ? String(v) : '');
  }));
  const pad = h('div', { class: size === 4 ? 'pad' : 'pad pad-3' }, ...Array.from({ length: size }, (_, k) => h('button', {
    type: 'button', class: 'key',
    onclick: () => {
      if (grid[picked] !== 0) return kit.say(t('sudoku.pickBox'));
      if (solution[picked] !== k + 1) { kit.mistake(); return kit.say(t('game.tryAgain')); }
      grid[picked] = k + 1;
      picked = grid.indexOf(0);
      draw();
      kit.say(t('game.good'));
      if (picked < 0) kit.done();
    },
  }, String(k + 1))));
  draw();
  return h('div', {}, board, pad);
}
