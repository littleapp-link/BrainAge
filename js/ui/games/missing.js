// What is missing: study some pictures, tap "Ready", then say which one disappeared.
import { h, mount } from '../../dom.js';
import { t } from '../../i18n/index.js';
import { missingRounds, shuffle } from '../../core/puzzles.js';
                                                 
                                    

export default function game(level       , kit     )              {
  const rounds = missingRounds(level);
  let at = 0;
  const board = h('div', {});
  const tiles = (items          ) => h('div', { class: 'tiles tiles-3' }, ...items.map((p) => h('div', { class: 'card up' }, p)));
  const study = ()       => {
    const r = rounds[at] ;
    kit.say(t('missing.look', { n: at + 1, total: rounds.length }));
    mount(board, tiles(r.items), h('button', { type: 'button', class: 'btn btn-primary btn-block', onclick: ask }, t('missing.ready')));
  };
  const ask = ()       => {
    const r = rounds[at] ;
    kit.say(t('missing.which'));
    mount(board, tiles(r.items.filter((_, i) => i !== r.gone)), h('div', { class: 'pad' }, ...shuffle(r.items).map((p) => h('button', {
      type: 'button', class: 'key',
      onclick: () => {
        if (p !== r.items[r.gone]) { kit.mistake(); return kit.say(t('game.tryAgain')); }
        kit.say(t('game.good'));
        if (++at === rounds.length) return kit.done();
        study();
      },
    }, p))));
  };
  study();
  return board;
}
