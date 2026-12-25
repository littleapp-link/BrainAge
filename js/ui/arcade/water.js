// Water sort: tap a tube to lift it, tap another to pour. Undo and one extra tube help (they lower the stars).
import { h, mount } from '../../dom.js';
import { t } from '../../i18n/index.js';
import { CAP, canPour, level as makeLevel, pour, solved,            } from '../../core/arcade/water.js';
                                           

const game             = (kit) => {
  let tubes        = makeLevel(kit.diff, kit.rand), picked = -1, moves = 0, undos = 0, extra = false, filled = -1;
  const history          = [];
  const shelf = h('div', { class: 'board shelf' });
  let nodes                      = [], prev           = [], busy = false;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const draw = ()       => {
    shelf.style.setProperty('--n', String(Math.ceil(tubes.length / (tubes.length > 6 ? 2 : 1))));
    if (nodes.length !== tubes.length) { // build the tubes once (again only when a tube is added)
      nodes = tubes.map((_, i) => h('button', { type: 'button', class: 'tube', 'aria-label': t('arc.water.tube', { n: i + 1 }), onclick: () => tap(i) }));
      mount(shelf, ...nodes);
      prev = tubes.map(() => -1);
    }
    tubes.forEach((tube, i) => {
      const el = nodes[i] ;
      el.className = `tube${i === filled ? ' joined' : ''}${i === picked ? ' up' : ''}${tube.length === CAP && tube.every((v) => v === tube[0]) ? ' done' : ''}`;
      mount(el, ...tube.map((v, k) => h('span', { class: `liquid k${v}${k >= prev[i]  && prev[i]  >= 0 ? ' fill' : ''}` })));
      prev[i] = tube.length;
    });
    kit.status(t('arc.water.moves', { n: moves }));
  };
  function tap(i        )       {
    if (busy) return;
    if (picked < 0) { if (tubes[i] .length) { picked = i; kit.sound('tap'); } return draw(); }
    if (picked === i) { picked = -1; return draw(); }
    if (!canPour(tubes, picked, i)) { kit.sound('wrong'); picked = tubes[i] .length ? i : -1; return draw(); }
    const from = picked, after = pour(tubes, from, i), amount = after[i] .length - tubes[i] .length;
    // tilt the source toward the target and drain its top while the target fills
    const src = nodes[from] , a = src.getBoundingClientRect(), b = nodes[i] .getBoundingClientRect();
    src.style.setProperty('--dx', `${(b.left - a.left) * 0.5}px`);
    src.style.setProperty('--dy', `${b.top - a.top - 36}px`);
    src.style.setProperty('--tilt', b.left >= a.left ? '32deg' : '-32deg');
    src.classList.add('pouring');
    [...src.children].slice(-amount).forEach((el) => el.classList.add('drain'));
    kit.sound('pour');
    busy = true;
    const commit = ()       => {
      busy = false;
      src.classList.remove('pouring');
      history.push(tubes);
      tubes = after;
      picked = -1;
      moves++;
      const t2 = tubes[i] ;
      filled = t2.length === CAP && t2.every((v) => v === t2[0]) ? i : -1;
      draw();
      if (filled >= 0) kit.sound('pop');
      if (solved(tubes)) {
        const stars = 3 - Math.min(2, (undos > 0 ? 1 : 0) + (extra ? 1 : 0));
        kit.win({ score: 100 * kit.diff + Math.max(0, 300 - moves * 5), stars });
      }
    };
    if (calm) commit(); else kit.later(commit, 300);
  }
  const undo = h('button', { type: 'button', class: 'pill', onclick: () => {
    if (busy) return;
    const back = history.pop();
    if (!back) return kit.toast(t('arc.nothingToUndo'));
    tubes = back; picked = -1; moves++; undos++; draw();
  } }, '↶ ', t('arc.undo'));
  const add = h('button', { type: 'button', class: 'pill', onclick: () => {
    if (busy) return;
    if (extra) return kit.toast(t('arc.water.oneExtra'));
    extra = true; tubes = [...tubes, []]; add.setAttribute('disabled', ''); draw();
  } }, '＋ ', t('arc.water.add'));
  kit.tools(undo, add);
  draw();
  return shelf;
};
export default game;
