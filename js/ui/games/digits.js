// Remember the number: study it, tap "I remember", then type it. A wrong number shows it again.
import { h, mount } from '../../dom.js';
import { t } from '../../i18n/index.js';
import { digitRounds } from '../../core/numbers.js';
                                                 
                                    

export default function game(level       , kit     )              {
  const rounds = digitRounds(level);
  let at = 0, typed = '', locked = false;
  const board = h('div', {});
  const shown = h('p', { class: 'question' });
  const draw = ()       => { shown.textContent = typed.padEnd(rounds[at] .length, '•').split('').join(' '); };
  const study = ()       => {
    typed = ''; locked = false;
    kit.say(t('digits.look', { n: at + 1, total: rounds.length }));
    mount(board, h('p', { class: 'question' }, rounds[at] .split('').join(' ')),
      h('button', { type: 'button', class: 'btn btn-primary btn-block', onclick: ask }, t('missing.ready')));
  };
  const press = (digit        )       => {
    const want = rounds[at] ;
    if (locked || typed.length >= want.length) return;
    typed += digit;
    draw();
    if (typed.length < want.length) return;
    locked = true;
    if (typed === want) {
      kit.say(t('game.good'));
      if (++at === rounds.length) return kit.done();
    } else { kit.mistake(); kit.say(t('game.tryAgain')); }
    kit.later(study, 900);
  };
  const key = (label        , onclick            , extra = '') => h('button', { type: 'button', class: 'key', 'aria-label': extra || undefined, onclick }, label);
  const pad = h('div', { class: 'pad pad-3' },
    ...['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => key(d, () => press(d))),
    h('span'), key('0', () => press('0')), key('⌫', () => { if (!locked) { typed = typed.slice(0, -1); draw(); } }, t('sums.erase')));
  function ask()       { kit.say(t('digits.type')); draw(); mount(board, shown, pad); }
  study();
  return board;
}
