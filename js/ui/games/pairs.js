// Memory pairs: turn over two cards; find every matching pair.
import { h } from '../../dom.js';
import { t } from '../../i18n/index.js';
import { pairs } from '../../core/puzzles.js';
                                                 
                                    

export default function game(level       , kit     )              {
  const deck = pairs(level);
  let open           = [], found = 0;
  const seen = new Set        ();
  const cards = deck.map((picture, i) => h('button', {
    type: 'button', class: 'card', 'aria-label': t('pairs.hidden', { n: i + 1 }),
    onclick: () => {
      if (open.length === 2 || open.includes(i) || cards[i] .disabled) return;
      show(i, true);
      open.push(i);
      if (open.length < 2) return;
      const [a, b] = open                    ;
      if (deck[a] === deck[b]) {
        cards[a] .disabled = cards[b] .disabled = true;
        open = [];
        kit.say(t('pairs.match'));
        if (++found === deck.length / 2) kit.done();
      } else {
        // Only a mistake if the player had already seen the partner: first looks are free.
        if (deck.some((p, k) => k !== a && p === deck[a] && seen.has(k))) kit.mistake();
        seen.add(a).add(b);
        kit.say(t('pairs.noMatch'));
        kit.later(() => { show(a, false); show(b, false); open = []; }, 1600);
      }
    },
  }, '?'));
  function show(i        , up         )       {
    const card = cards[i] ;
    card.textContent = up ? deck[i]  : '?';
    card.classList.toggle('up', up);
    card.setAttribute('aria-label', up ? deck[i]  : t('pairs.hidden', { n: i + 1 }));
  }
  return h('div', { class: 'tiles tiles-4' }, ...cards);
}
