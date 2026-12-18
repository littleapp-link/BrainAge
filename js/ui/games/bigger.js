// Which is bigger: two numbers or sums side by side; tap the bigger one.
import { h, mount } from '../../dom.js';
import { t } from '../../i18n/index.js';
import { biggerRounds } from '../../core/numbers.js';
                                                 
                                    

export default function game(level       , kit     )              {
  const rounds = biggerRounds(level);
  let at = 0;
  const count = h('p', { class: 'muted' });
  const board = h('div', { class: 'stack' });
  const draw = ()       => {
    const r = rounds[at] ;
    count.textContent = t('game.progress', { n: at + 1, total: rounds.length });
    mount(board, ...[r.left, r.right].map((side) => h('button', {
      type: 'button', class: 'btn btn-block bigchoice',
      onclick: () => {
        if (side.value !== Math.max(r.left.value, r.right.value)) { kit.mistake(); return kit.say(t('game.tryAgain')); }
        kit.say(t('game.good'));
        if (++at === rounds.length) return kit.done();
        draw();
      },
    }, side.text)));
  };
  kit.say(t('bigger.which'));
  draw();
  return h('div', {}, count, board);
}
