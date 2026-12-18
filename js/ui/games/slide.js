// Sliding tiles: tap a number next to the empty square to slide it; put the numbers in order.
import { h, mount } from '../../dom.js';
import { t } from '../../i18n/index.js';
import { isSlideSolved, slideBoard, slideMove, SLIDE } from '../../core/boards.js';
                                                 
                                    

export default function game(level       , kit     )              {
  const { size } = SLIDE[level];
  let board = slideBoard(level);
  const grid = h('div', { class: `tiles tiles-${size}` });
  const draw = ()       => mount(grid, ...board.map((v, i) => v === 0
    ? h('div', { class: 'card gap', 'aria-label': t('slide.empty'), role: 'img' })
    : h('button', {
      type: 'button', class: 'card up',
      onclick: () => {
        const next = slideMove(board, size, i);
        if (!next) return kit.say(t('slide.hint'));
        board = next;
        draw();
        if (isSlideSolved(board)) return kit.done();
        kit.say('');
      },
    }, String(v))));
  kit.say(t('slide.hint'));
  draw();
  return grid;
}
