// Number hunt: tap 1, 2, 3 ... in order as fast as you can.
import { h } from '../../dom.js';
import { t } from '../../i18n/index.js';
import { numberOrder } from '../../core/puzzles.js';
                                                 
                                    

export default function game(level       , kit     )              {
  const numbers = numberOrder(level);
  let next = 1;
  kit.say(t('order.next', { n: next }));
  return h('div', { class: `tiles tiles-${Math.sqrt(numbers.length)}` }, ...numbers.map((n) => h('button', {
    type: 'button', class: 'card up',
    onclick: (e       ) => {
      if (n < next) return;
      if (n !== next) { kit.mistake(); return kit.say(t('order.next', { n: next })); }
      (e.currentTarget                     ).disabled = true;
      if (++next > numbers.length) return kit.done();
      kit.say(t('order.next', { n: next }));
    },
  }, String(n))));
}
