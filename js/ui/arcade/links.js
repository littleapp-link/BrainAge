// 彩色連線消: drag from a dot to its partner of the same colour. Lines may not cross; fill the whole board to win.
import { h, mount } from '../../dom.js';
import { t } from '../../i18n/index.js';
import { colourLinks, neighbours } from '../../core/arcade/grids.js';
                                           

const game             = (kit) => {
  const { n, ends } = colourLinks(kit.diff, kit.rand);
  const dotOf = new Map                ();
  ends.forEach(([a, b], k) => { dotOf.set(a, k); dotOf.set(b, k); });
  const paths             = ends.map(() => []);
  let active = -1, moves = 0, done = false;
  const grid = h('div', { class: 'board links', style: `--n:${n}` });
  const owner = (i        )         => paths.findIndex((p) => p.includes(i));
  const complete = (k        )          => { const p = paths[k] ; return p.length > 1 && ends[k] .includes(p[0] ) && ends[k] .includes(p[p.length - 1] ) && p[0] !== p[p.length - 1]; };
  const draw = ()       => {
    mount(grid, ...[...Array(n * n).keys()].map((i) => {
      const k = owner(i), d = dotOf.get(i), p = k >= 0 ? paths[k]  : [], j = p.indexOf(i);
      const dirs = j < 0 ? '' : [p[j - 1], p[j + 1]].filter((x) => x !== undefined).map((x) => (x === i - 1 ? ' l' : x === i + 1 ? ' r' : x === i - n ? ' u' : ' d')).join('');
      return h('span', { class: `lc${k >= 0 ? ` k${k % 11} on` : ''}${dirs}`, 'data-i': String(i) }, d !== undefined ? h('i', { class: `dot k${d % 11}` }) : '');
    }));
    const filled = paths.reduce((s, p) => s + p.length, 0);
    kit.status(t('arc.links.status', { done: ends.filter((_, k) => complete(k)).length, all: ends.length, pct: Math.round((filled / (n * n)) * 100) }));
  };
  const at = (x        , y        )         => { const el = document.elementFromPoint(x, y)?.closest('[data-i]'); return el ? Number(el.getAttribute('data-i')) : -1; };
  const cut = (k        , i        )       => { const p = paths[k] , j = p.indexOf(i); if (j >= 0) paths[k] = p.slice(0, j); };
  grid.addEventListener('pointerdown', (e) => {
    if (done) return;
    const i = at(e.clientX, e.clientY);
    if (i < 0) return;
    grid.setPointerCapture(e.pointerId);
    const d = dotOf.get(i);
    if (d !== undefined) { active = d; paths[d] = [i]; }
    else { const k = owner(i); if (k < 0) return; active = k; cut(k, i); paths[k] .push(i); }
    kit.sound('tap'); draw();
  });
  grid.addEventListener('pointermove', (e) => {
    if (active < 0) return;
    const i = at(e.clientX, e.clientY), p = paths[active] , last = p[p.length - 1];
    if (i < 0 || i === last || last === undefined) return;
    if (p.length > 1 && i === p[p.length - 2]) { p.pop(); return draw(); }
    if (!neighbours(last, i, n) || complete(active)) return;
    const d = dotOf.get(i);
    if (d !== undefined && d !== active) return; // other colours' dots block
    if (p.includes(i)) return;
    const k = owner(i);
    if (k >= 0) cut(k, i);
    p.push(i); draw();
  });
  const end = ()       => {
    if (active < 0) return;
    active = -1; moves++;
    if (ends.every((_, k) => complete(k)) && paths.reduce((s, p) => s + p.length, 0) === n * n) {
      done = true; kit.win({ score: n * n * 15, stars: moves <= ends.length + 1 ? 3 : moves <= ends.length * 2 ? 2 : 1 });
    } else if (ends.every((_, k) => complete(k))) kit.toast(t('arc.links.fill'));
    draw();
  };
  grid.addEventListener('pointerup', end); grid.addEventListener('pointercancel', end);
  draw();
  return grid;
};
export default game;
