// 星連星: start at the star and draw one line through every open square. Go back along the line to undo.
import { h, mount } from '../../dom.js';
import { t } from '../../i18n/index.js';
import { neighbours, oneStroke } from '../../core/arcade/grids.js';
                                           

const game             = (kit) => {
  const { w, h: ht, start, walls } = oneStroke(kit.diff, kit.rand);
  let path = [start], drawing = false, done = false;
  const total = w * ht - walls.size;
  const grid = h('div', { class: 'board stroke', style: `--w:${w};aspect-ratio:${w}/${ht};--ar:${w / ht}` });
  const draw = ()       => {
    mount(grid, ...[...Array(w * ht).keys()].map((i) => {
      if (walls.has(i)) return h('span', { class: 'st wall' });
      const k = path.indexOf(i), last = path[path.length - 1] === i;
      const dirs = k < 0 ? '' : [path[k - 1], path[k + 1]].filter((n) => n !== undefined).map((n) => (n === i - 1 ? ' l' : n === i + 1 ? ' r' : n === i - w ? ' u' : ' d')).join('');
      return h('span', { class: `st${k >= 0 ? ' on' : ''}${last ? ' head' : ''}${dirs}`, 'data-i': String(i) }, i === start ? '★' : last && !done ? '●' : '');
    }));
    kit.status(t('arc.stroke.left', { n: total - path.length }));
  };
  const at = (x        , y        )         => { const el = document.elementFromPoint(x, y)?.closest('[data-i]'); return el ? Number(el.getAttribute('data-i')) : -1; };
  const step = (i        )       => {
    if (i < 0 || done) return;
    const last = path[path.length - 1] ;
    if (path.length > 1 && i === path[path.length - 2]) { path.pop(); return draw(); }
    if (path.includes(i)) { if (drawing) return; path = path.slice(0, path.indexOf(i) + 1); return draw(); }
    if (!neighbours(last, i, w) || walls.has(i)) return;
    path.push(i); kit.sound('tap'); draw();
    if (path.length === total) { done = true; draw(); kit.win({ score: total * 20, stars: 3 }); }
  };
  grid.addEventListener('pointerdown', (e) => { grid.setPointerCapture(e.pointerId); const i = at(e.clientX, e.clientY); drawing = false; step(i); drawing = true; });
  grid.addEventListener('pointermove', (e) => { if (drawing) step(at(e.clientX, e.clientY)); });
  grid.addEventListener('pointerup', () => { drawing = false; });
  const reset = h('button', { type: 'button', class: 'pill', onclick: () => { if (!done) { path = [start]; draw(); } } }, t('arc.stroke.reset'));
  kit.tools(reset);
  draw();
  return grid;
};
export default game;
