// Idiom blanks: a four-character idiom with one character missing; pick the right one.
import { h, mount } from '../../dom.js';
import { t } from '../../i18n/index.js';
import { idiomRounds } from '../../core/words.js';
                                                 
                                    

export default function game(level       , kit     )              {
  const rounds = idiomRounds(level);
  let at = 0;
  const count = h('p', { class: 'muted' });
  const board = h('div', {});
  const draw = ()       => {
    const r = rounds[at] ;
    count.textContent = t('game.progress', { n: at + 1, total: rounds.length });
    mount(board, h('p', { class: 'question' }, r.text), h('div', { class: 'pad' }, ...r.options.map((c, i) => h('button', {
      type: 'button', class: 'key',
      onclick: () => {
        if (i !== r.answer) { kit.mistake(); return kit.say(t('game.tryAgain')); }
        kit.say(t('game.good'));
        if (++at === rounds.length) return kit.done();
        draw();
      },
    }, c))));
  };
  kit.say(t('idiom.which'));
  draw();
  return h('div', {}, count, board);
}
