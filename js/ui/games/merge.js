// Merge numbers: four arrow buttons slide every tile; equal numbers join. Undo takes one move back (counts as a mistake).
import { h, mount } from '../../dom.js';
import { t,          } from '../../i18n/index.js';
import { canMerge, mergeMove, mergeStart, MERGE_TARGET,          } from '../../core/boards.js';
                                                 
                                    

const ARROW                      = { up: '▲', down: '▼', left: '◀', right: '▶' };

export default function game(level       , kit     )              {
  const target = MERGE_TARGET[level];
  let board = mergeStart();
  const history             = [];
  const grid = h('div', { class: 'merge' });
  const goal = h('p', { class: 'lead center' }, t('merge.goal', { target }));
  const draw = ()       => mount(grid, ...board.map((v) => h('div', { class: `mv${v ? ` mv-${Math.min(Math.log2(v), 9)}` : ''}` }, v ? String(v) : '')));
  const go = (dir     )       => {
    const r = mergeMove(board, dir);
    if (!r.moved) return kit.say(t('merge.blocked'));
    history.push(board);
    board = r.board;
    draw();
    if (Math.max(...board) >= target) return kit.done();
    kit.say(canMerge(board) ? '' : t('merge.stuck'));
  };
  const arrow = (dir     ) => h('button', { type: 'button', class: 'key', 'aria-label': t(`merge.${dir}`       ), onclick: () => go(dir) }, ARROW[dir]);
  const undo = h('button', { type: 'button', class: 'btn btn-block', onclick: () => {
    const back = history.pop();
    if (!back) return kit.say(t('merge.nothing'));
    board = back;
    kit.mistake();
    draw();
    kit.say(t('merge.undone'));
  } }, t('merge.undo'));
  kit.say(t('merge.start'));
  draw();
  return h('div', {}, goal, grid,
    h('div', { class: 'dpad' }, h('span'), arrow('up'), h('span'), arrow('left'), arrow('down'), arrow('right')), undo);
}
