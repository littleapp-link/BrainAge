// Read the clock: an analogue clock is drawn; pick the matching time from four answers.
import { h, mount } from '../../dom.js';
import { t } from '../../i18n/index.js';
import { clockRounds } from '../../core/clock.js';
                                                 
import { s } from '../svg.js';
                                    

/** Angle in degrees (0 = 12 o'clock, clockwise) to a point `len` away from the centre of a 200x200 face. */
const tip = (deg        , len        )                           => ({ x: 100 + len * Math.sin((deg * Math.PI) / 180), y: 100 - len * Math.cos((deg * Math.PI) / 180) });

export function face(hour        , minute        )             {
  const hand = (cls        , deg        , len        ) => { const p = tip(deg, len); return s('line', { class: cls, x1: 100, y1: 100, x2: p.x.toFixed(1), y2: p.y.toFixed(1) }); };
  const numbers = Array.from({ length: 12 }, (_, i) => { const p = tip((i + 1) * 30, 76); return s('text', { class: 'clock-num', x: p.x.toFixed(1), y: p.y.toFixed(1), 'text-anchor': 'middle', 'dominant-baseline': 'central' }, String(i + 1)); });
  return s('svg', { class: 'clockface', viewBox: '0 0 200 200', role: 'img', 'aria-label': t('clock.aria') },
    s('circle', { class: 'clock-rim', cx: 100, cy: 100, r: 96 }), ...numbers,
    hand('clock-hour', (hour % 12) * 30 + minute / 2, 46), hand('clock-minute', minute * 6, 68), s('circle', { class: 'clock-hub', cx: 100, cy: 100, r: 5 }));
}

export default function game(level       , kit     )              {
  const rounds = clockRounds(level);
  let at = 0;
  const count = h('p', { class: 'muted' });
  const board = h('div', {});
  const draw = ()       => {
    const r = rounds[at] ;
    count.textContent = t('game.progress', { n: at + 1, total: rounds.length });
    mount(board, face(r.hour, r.minute), h('div', { class: 'tiles tiles-2' }, ...r.options.map((o, i) => h('button', {
      type: 'button', class: 'key',
      onclick: () => {
        if (i !== r.answer) { kit.mistake(); return kit.say(t('game.tryAgain')); }
        kit.say(t('game.good'));
        if (++at === rounds.length) return kit.done();
        draw();
      },
    }, o))));
  };
  kit.say(t('clock.which'));
  draw();
  return h('div', {}, count, board);
}
