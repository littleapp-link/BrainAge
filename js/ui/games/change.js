// Market change: work out the change from a price and the money paid; type it on the big keypad.
import { h } from '../../dom.js';
import { t } from '../../i18n/index.js';
import { changes } from '../../core/puzzles.js';
                                                 
                                    

export default function game(level       , kit     )              {
  const list = changes(level);
  let at = 0, typed = '';
  const count = h('p', { class: 'muted' });
  const ask = h('p', { class: 'lead' });
  const answer = h('p', { class: 'question' });
  const draw = ()       => {
    const q = list[at] ;
    count.textContent = t('game.progress', { n: at + 1, total: list.length });
    ask.textContent = t('change.q', { price: q.price, paid: q.paid });
    answer.textContent = `$${typed || '?'}`;
  };
  const press = (digit        )       => {
    typed += digit;
    const want = String(list[at] .answer);
    if (typed === want) {
      kit.say(t('game.good'));
      typed = '';
      if (++at === list.length) return kit.done();
    } else if (!want.startsWith(typed)) {
      kit.mistake();
      kit.say(t('game.tryAgain'));
      typed = '';
    }
    draw();
  };
  const key = (label        , onclick            ) => h('button', { type: 'button', class: 'key', onclick }, label);
  draw();
  return h('div', {}, count, ask, answer, h('div', { class: 'pad pad-3' },
    ...['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => key(d, () => press(d))),
    h('span'), key('0', () => press('0')),
    h('button', { type: 'button', class: 'key', 'aria-label': t('sums.erase'), onclick: () => { typed = ''; draw(); } }, '⌫')));
}
