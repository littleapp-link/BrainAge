// Quick glance: a picture flashes in one square of a 3x3 board; tap where it was. A wrong tap replays the flash.
import { h } from '../../dom.js';
import { t } from '../../i18n/index.js';
import { GLANCE_MS, glanceRounds } from '../../core/puzzles.js';
                                                 
                                    

export default function game(level       , kit     )              {
  const rounds = glanceRounds(level);
  let at = 0, ready = false;
  const count = h('p', { class: 'muted' });
  const cells = Array.from({ length: 9 }, (_, i) => h('button', {
    type: 'button', class: 'card up', 'aria-label': t('glance.cell', { n: i + 1 }),
    onclick: () => {
      const r = rounds[at] ;
      if (!ready) return;
      ready = false;
      if (i !== r.cell) { kit.mistake(); kit.say(t('game.tryAgain')); return kit.later(flash, 1200); }
      cells[i] .textContent = r.picture;
      kit.say(t('game.good'));
      if (++at === rounds.length) return kit.done();
      kit.later(flash, 1000);
    },
  }));
  function flash()       {
    const r = rounds[at] ;
    count.textContent = t('game.progress', { n: at + 1, total: rounds.length });
    cells.forEach((c) => { c.textContent = ''; });
    kit.say(t('glance.watch'));
    kit.later(() => {
      cells[r.cell] .textContent = r.picture;
      kit.later(() => { cells[r.cell] .textContent = ''; ready = true; kit.say(t('glance.where')); }, GLANCE_MS[level]);
    }, 900);
  }
  flash();
  return h('div', {}, count, h('div', { class: 'tiles tiles-3' }, ...cells));
}
