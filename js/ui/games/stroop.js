// Colour and word: a colour word is shown in some ink; tap the name of the INK, not the word.
import { h } from '../../dom.js';
import { t,          } from '../../i18n/index.js';
import { INKS, stroopRounds } from '../../core/words.js';
                                                 
                                    

export default function game(level       , kit     )              {
  const rounds = stroopRounds(level);
  let at = 0;
  const count = h('p', { class: 'muted' });
  const word = h('p', { class: 'inkword' });
  const draw = ()       => {
    const r = rounds[at] ;
    count.textContent = t('game.progress', { n: at + 1, total: rounds.length });
    word.textContent = t(`ink.${INKS[r.word]}`       );
    word.className = `inkword ink-${INKS[r.ink]}`;
  };
  kit.say(t('stroop.which'));
  draw();
  return h('div', {}, count, word, h('div', { class: 'tiles tiles-2' }, ...INKS.map((name, i) => h('button', {
    type: 'button', class: 'btn btn-block bigchoice',
    onclick: () => {
      if (i !== rounds[at] .ink) { kit.mistake(); return kit.say(t('game.tryAgain')); }
      kit.say(t('game.good'));
      if (++at === rounds.length) return kit.done();
      draw();
    },
  }, t(`ink.${name}`       )))));
}
