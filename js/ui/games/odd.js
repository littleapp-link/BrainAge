// Spot the odd one: one picture differs from the rest. 8 rounds.
import { h, mount } from '../../dom.js';
import { t } from '../../i18n/index.js';
import { oddRounds } from '../../core/puzzles.js';
                                                 
                                    

export default function game(level       , kit     )              {
  const rounds = oddRounds(level);
  let at = 0;
  const count = h('p', { class: 'muted' });
  const board = h('div', { class: `tiles ${level === 2 ? 'tiles-4' : 'tiles-3'}` });
  const draw = ()       => {
    const round = rounds[at] ;
    count.textContent = t('game.progress', { n: at + 1, total: rounds.length });
    mount(board, ...round.cells.map((c, i) => h('button', {
      type: 'button', class: 'card up',
      onclick: () => {
        if (i !== round.odd) { kit.mistake(); return kit.say(t('game.tryAgain')); }
        kit.say(t('game.good'));
        if (++at === rounds.length) return kit.done();
        draw();
      },
    }, c)));
  };
  draw();
  return h('div', {}, count, board);
}
