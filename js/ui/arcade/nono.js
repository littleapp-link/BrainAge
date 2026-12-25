// 數圖 (nonogram): the numbers say how many filled squares run in each row and column. Fill squares (or mark ✕) to match all clues.
import { h, mount } from '../../dom.js';
import { t } from '../../i18n/index.js';
import { clues, nonogram, nonoSize, nonoSolved } from '../../core/arcade/grids.js';
                                           
import { isObj, num, nums } from './saved.js';

const game             = (kit) => {
  const n = nonoSize(kit.diff), goal = nonogram(kit.diff, kit.rand), c = clues(goal, n);
  const mine = Array         (n * n).fill(false), crossed = Array         (n * n).fill(false);
  let crossMode = false, painting                 = null, taps = 0;
  const saved = kit.run.load((v)                                             => isObj(v) && v.l === kit.level && nums(v.m, n * n) && num(v.e));
  if (saved) saved.m.forEach((v, i) => { mine[i] = v === 1; crossed[i] = v === 2; });
  const started = Date.now() - (saved ? saved.e * 1000 : 0);
  const grid = h('div', { class: 'board nono', style: `--n:${n}` });
  const lineDone = (cells          , want          )          => JSON.stringify(cells.reduce          ((a, i, k) => (mine[i] ? (k && mine[cells[k - 1] ] ? (a[a.length - 1] ++, a) : [...a, 1]) : a), [])) === JSON.stringify(want);
  const draw = ()       => {
    const items                = [h('span', { class: 'nn-corner' })];
    c.cols.forEach((col, x) => items.push(h('span', { class: `nn-clue col${lineDone([...Array(n).keys()].map((y) => y * n + x), col) ? ' ok' : ''}` }, ...(col.length ? col : [0]).map((v) => h('b', {}, String(v))))));
    for (let y = 0; y < n; y++) {
      items.push(h('span', { class: `nn-clue row${lineDone([...Array(n).keys()].map((x) => y * n + x), c.rows[y] ) ? ' ok' : ''}` }, ...(c.rows[y] .length ? c.rows[y]  : [0]).map((v) => h('b', {}, String(v)))));
      for (let x = 0; x < n; x++) {
        const i = y * n + x;
        const el = h('span', { class: `nn${mine[i] ? ' fill' : crossed[i] ? ' cross' : ''}${(x + 1) % 5 === 0 && x < n - 1 ? ' er' : ''}${(y + 1) % 5 === 0 && y < n - 1 ? ' eb' : ''}`, 'data-i': String(i) }, crossed[i] ? '✕' : '');
        items.push(el);
      }
    }
    mount(grid, ...items);
  };
  const paint = (i        )       => {
    if (painting === null) painting = crossMode ? !crossed[i] : !mine[i];
    if (crossMode) { crossed[i] = painting; if (painting) mine[i] = false; } else { mine[i] = painting; if (painting) crossed[i] = false; }
  };
  const at = (x        , y        )         => { const el = document.elementFromPoint(x, y)?.closest('[data-i]'); return el ? Number(el.getAttribute('data-i')) : -1; };
  grid.addEventListener('pointerdown', (e) => { const i = at(e.clientX, e.clientY); if (i < 0) return; grid.setPointerCapture(e.pointerId); painting = null; paint(i); taps++; kit.sound('tap'); draw(); });
  grid.addEventListener('pointermove', (e) => { if (painting === null) return; const i = at(e.clientX, e.clientY); if (i >= 0) { paint(i); draw(); } });
  const end = ()       => {
    if (painting === null) return;
    painting = null;
    if (!nonoSolved(mine, goal, n)) kit.run.save({ l: kit.level, m: mine.map((f, i) => (f ? 1 : crossed[i] ? 2 : 0)), e: Math.round((Date.now() - started) / 1000) });
    else {
      const s = Math.round((Date.now() - started) / 1000);
      kit.win({ score: n * n * 10 + Math.max(0, 600 - s * 3), stars: s < n * 12 ? 3 : s < n * 24 ? 2 : 1, note: t('arc.sudoku.time', { m: Math.floor(s / 60), s: String(s % 60).padStart(2, '0') }) });
    }
  };
  grid.addEventListener('pointerup', end); grid.addEventListener('pointercancel', end);
  const mode = h('button', { type: 'button', class: 'pill', onclick: () => { crossMode = !crossMode; mode.textContent = t(crossMode ? 'arc.nono.cross' : 'arc.nono.fill'); mode.classList.toggle('pill-main', crossMode); } }, t('arc.nono.fill'));
  kit.tools(mode);
  kit.status(t('arc.nono.how'));
  draw();
  return grid;
};
export default game;
