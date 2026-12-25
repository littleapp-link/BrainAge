// 連線模式 (like 2248): drag through touching numbers: two equal to start, then equal or double. Let go to join them.
import { h, mount } from '../../dom.js';
import { t } from '../../i18n/index.js';
import { canExtend, hasMove, join, result, start, CH, CW } from '../../core/arcade/chain.js';
import { numClass, short } from './num.js';
import { s } from '../svg.js';
                                           
import { isObj, num, nums } from './saved.js';

const game             = (kit) => {
  const saved = kit.run.load((v)                                  => isObj(v) && num(v.s) && nums(v.g, CW * CH));
  let grid = saved?.g ?? start(), path           = [], score = saved?.s ?? 0, hit = -1, dragging = false;
  if (saved) kit.score(score, true);
  const cells = h('div', { class: 'linkb', style: `--cols:${CW}` });
  const line = s('svg', { class: 'link-line', viewBox: `0 0 ${CW} ${CH}`, 'aria-hidden': 'true' });
  const board = h('div', { class: 'board linkwrap', style: `aspect-ratio:${CW}/${CH};--ar:${CW / CH}` }, cells, line);
  const preview = h('div', { class: 'nextbox' });
  const draw = ()       => {
    mount(cells, ...grid.map((v, i) => h('div', { class: `${numClass(v)} lk${path.includes(i) ? ' on' : ''}${i === hit ? ' merged' : ''}`, 'data-i': String(i) }, short(v))));
    mount(line, ...(path.length > 1 ? [s('polyline', { points: path.map((i) => `${(i % CW) + 0.5},${Math.floor(i / CW) + 0.5}`).join(' ') })] : []));
    const sum = path.reduce((a, i) => a + grid[i] , 0);
    mount(preview, h('small', {}, t('arc.link.makes')), path.length > 1 ? h('span', { class: numClass(result(sum)) }, short(result(sum))) : h('span', { class: 'nt' }, '?'));
  };
  const cellAt = (x        , y        )         => {
    const el = document.elementFromPoint(x, y)?.closest('[data-i]');
    return el ? Number(el.getAttribute('data-i')) : -1;
  };
  board.addEventListener('pointerdown', (e) => { const i = cellAt(e.clientX, e.clientY); if (i < 0) return; dragging = true; path = [i]; hit = -1; board.setPointerCapture(e.pointerId); kit.sound('tap'); draw(); });
  board.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const i = cellAt(e.clientX, e.clientY);
    if (i < 0) return;
    if (path.length > 1 && i === path[path.length - 2]) { path.pop(); return draw(); }
    if (canExtend(grid, path, i)) { path.push(i); kit.sound('tap'); draw(); }
  });
  const release = ()       => {
    if (!dragging) return;
    dragging = false;
    if (path.length < 2) { path = []; return draw(); }
    const r = join(grid, path);
    hit = path[path.length - 1] ;
    grid = r.grid; path = [];
    score += r.gained; kit.score(score); kit.sound('pop');
    kit.run.save({ g: grid, s: score });
    if (r.made >= 256) kit.toast(t('arc.link.made', { n: r.made }));
    draw();
    if (!hasMove(grid)) kit.later(() => kit.lose({ score }), 500);
  };
  board.addEventListener('pointerup', release);
  board.addEventListener('pointercancel', release);
  kit.status(t('arc.link.how'));
  draw();
  return h('div', { class: 'dropwrap' }, preview, board);
};
export default game;
