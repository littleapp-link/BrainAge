// Quick sums: 10 questions, type the answer on a big keypad. A right answer moves on by itself.
import { h } from '../../dom.js';
import { t } from '../../i18n/index.js';
import { sums } from '../../core/puzzles.js';
                                                 
                                    

export default function game(level       , kit     )              {
  const list = sums(level);
  let at = 0, typed = '';
  const count = h('p', { class: 'muted' });
  const question = h('p', { class: 'question' });
  const draw = ()       => {
    count.textContent = t('game.progress', { n: at + 1, total: list.length });
    question.textContent = `${list[at] .text} = ${typed || '?'}`;
  };
  const press = (digit        )       => {
    typed += digit;
    const want = String(list[at] .answer);
    if (typed === want) {
      kit.say(t('game.good'));
      typed = '';
      if (++at === list.length) { at--; return kit.done(); }
    } else if (!want.startsWith(typed)) {
      kit.mistake();
      kit.say(t('game.tryAgain'));
      typed = '';
    }
    draw();
  };
  const key = (label        , onclick            ) => h('button', { type: 'button', class: 'key', onclick }, label);
  draw();
  return h('div', {}, count, question, h('div', { class: 'pad pad-3' },
    ...['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => key(d, () => press(d))),
    h('span'), key('0', () => press('0')),
    h('button', { type: 'button', class: 'key', 'aria-label': t('sums.erase'), onclick: () => { typed = ''; draw(); } }, '⌫')));
}
