// Pop the stars: tap a group of two or more same-coloured blocks. Bigger groups score much more. Reach the target to pass.
import { h, mount } from '../../dom.js';
import { t } from '../../i18n/index.js';
import { board as makeBoard, bonus, group, hasMove, left, points, pop, target,            } from '../../core/arcade/popstar.js';
                                           

const game             = (kit) => {
  let cells        = makeBoard(kit.diff, kit.rand), score = 0, busy = false;
  const goal = target(kit.diff);
  const grid = h('div', { class: 'board stars10' });
  const draw = (burst                    = [])       => {
    mount(grid, ...cells.map((v, i) => (v < 0
      ? h('span', { class: 'star empty' })
      : h('button', { type: 'button', class: `star k${v}${burst.includes(i) ? ' burst' : ''}`, 'aria-label': t('arc.popstar.block'), onclick: () => tap(i) }, '★'))));
    kit.status(t('arc.popstar.target', { n: goal }) + (score >= goal ? ' ✓' : ''));
  };
  function tap(i        )       {
    if (busy) return;
    const g = group(cells, i);
    if (g.length < 2) return kit.sound('tap');
    busy = true;
    const gained = points(g.length);
    score += gained;
    kit.score(score);
    kit.sound('pop');
    kit.toast(t('arc.popstar.gain', { n: g.length, p: gained }));
    if (g.length >= 8) kit.shake(g.length >= 14);
    draw(g);
    kit.later(() => {
      cells = pop(cells, g);
      busy = false;
      draw();
      if (!hasMove(cells)) {
        const b = bonus(left(cells));
        score += b;
        kit.score(score);
        const note = b > 0 ? t('arc.popstar.bonus', { n: left(cells), p: b }) : t('arc.popstar.left', { n: left(cells) });
        kit.toast(note);
        kit.later(() => (score >= goal ? kit.win({ score, stars: score >= goal * 1.5 ? 3 : score >= goal * 1.2 ? 2 : 1, note }) : kit.lose({ score, note: t('arc.popstar.short', { n: goal, d: goal - score }) })), 900);
      }
    }, 220);
  }
  draw();
  return grid;
};
export default game;
