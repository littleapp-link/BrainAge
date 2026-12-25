// Sudoku: the chosen box lights up its row, column and block; same numbers glow; notes, hints (3) and three mistakes allowed.
import { h, mount } from '../../dom.js';
import { t } from '../../i18n/index.js';
import { sudoku } from '../../core/puzzles.js';
                                           
import { isObj, num, nums } from './saved.js';

const game             = (kit) => {
  const fresh = sudoku(2, kit.rand, kit.diff);
  const { size, boxRows, boxCols } = fresh.shape, cells = size * size;
                                                                                                                     
  const saved = kit.run.load((v)             => isObj(v) && v.l === kit.level && nums(v.p, cells) && nums(v.s, cells) && nums(v.g, cells) && num(v.m) && num(v.h) && num(v.e));
  const puzzle = saved ? saved.p : fresh.puzzle, solution = saved ? saved.s : fresh.solution;
  const grid = saved ? [...saved.g] : [...puzzle], notes = grid.map(() => new Set        ());
  if (saved && Array.isArray(saved.n)) saved.n.forEach((ns, i) => { if (i < cells && Array.isArray(ns)) ns.forEach((k) => { if (Number.isInteger(k) && k >= 1 && k <= size) notes[i] .add(k); }); });
  let picked = grid.indexOf(0), mistakes = saved ? saved.m : 0, hints = saved ? saved.h : 3, noting = false, bad = -1;
  const started = Date.now() - (saved ? saved.e * 1000 : 0);
  const keep = ()       => kit.run.save({ l: kit.level, p: puzzle, s: solution, g: grid, m: mistakes, h: hints, e: Math.round((Date.now() - started) / 1000), n: notes.map((ns) => [...ns]) });
  const rc = (i        )                   => [Math.floor(i / size), i % size];
  const box = (i        )         => { const [r, c] = rc(i); return Math.floor(r / boxRows) * boxRows + Math.floor(c / boxCols); };
  const related = (i        )          => { const [r, c] = rc(i), [pr, pc] = rc(picked); return r === pr || c === pc || box(i) === box(picked); };
  const board = h('div', { class: `board sdk sdk-${size}` });
  const pad = h('div', { class: `sdk-pad sdk-pad-${size}` });
  const status = ()       => kit.status(t('arc.sudoku.status', { m: mistakes, h: hints }));
  const draw = ()       => {
    const pv = grid[picked] ?? 0;
    mount(board, ...grid.map((v, i) => {
      const [r, c] = rc(i);
      const edge = `${(c + 1) % boxCols === 0 && c < size - 1 ? ' er' : ''}${(r + 1) % boxRows === 0 && r < size - 1 ? ' eb' : ''}`;
      return h('button', {
        type: 'button', class: `sc${puzzle[i] ? ' given' : ''}${i === picked ? ' picked' : picked >= 0 && related(i) ? ' rel' : ''}${v && v === pv ? ' same' : ''}${i === bad ? ' bad' : ''}${edge}`,
        'aria-label': t('arc.sudoku.cell', { r: r + 1, c: c + 1 }), onclick: () => { picked = i; bad = -1; draw(); },
      }, v ? String(v) : notes[i] .size ? h('span', { class: 'notes' }, ...Array.from({ length: size }, (_, k) => (notes[i] .has(k + 1) ? String(k + 1) : ''))) : '');
    }));
    mount(pad, ...Array.from({ length: size }, (_, k) => {
      const left = size - grid.filter((v) => v === k + 1).length;
      return h('button', { type: 'button', class: 'key', disabled: left === 0, onclick: () => put(k + 1) }, String(k + 1));
    }));
    kit.score(grid.filter((v, i) => v && !puzzle[i]).length * 10);
    status();
  };
  const place = (n        )       => {
    grid[picked] = n; notes[picked] .clear();
    grid.forEach((_, i) => { if (related(i)) notes[i] .delete(n); });
    kit.sound('pop');
    if (!grid.includes(0)) {
      const seconds = Math.round((Date.now() - started) / 1000);
      const score = Math.max(100, (size === 9 ? 3000 : 1200) - seconds * 2 - mistakes * 150 - (3 - hints) * 100);
      draw();
      return kit.win({ score, stars: 3 - mistakes, note: t('arc.sudoku.time', { m: Math.floor(seconds / 60), s: String(seconds % 60).padStart(2, '0') }) });
    }
    keep();
    const next = grid.findIndex((v, i) => v === 0 && i > picked);
    picked = next >= 0 ? next : grid.indexOf(0);
    draw();
  };
  function put(n        )       {
    if (picked < 0 || grid[picked]) return kit.toast(t('arc.sudoku.pick'));
    if (noting) { if (notes[picked] .has(n)) notes[picked] .delete(n); else notes[picked] .add(n); keep(); return draw(); }
    if (solution[picked] !== n) {
      mistakes++; bad = picked; kit.sound('wrong'); draw();
      if (mistakes < 3) keep();
      if (mistakes >= 3) kit.lose({ score: grid.filter((v, i) => v && !puzzle[i]).length * 10, note: t('arc.sudoku.three') });
      return;
    }
    bad = -1;
    place(n);
  }
  const noteBtn = h('button', { type: 'button', class: 'pill', onclick: () => { noting = !noting; noteBtn.classList.toggle('pill-main', noting); } }, t('arc.sudoku.notes'));
  const hintBtn = h('button', { type: 'button', class: 'pill', onclick: () => {
    if (!hints) return kit.toast(t('arc.sudoku.noHints'));
    if (picked < 0 || grid[picked]) picked = grid.indexOf(0);
    hints--; place(solution[picked] );
  } }, t('arc.sudoku.hint'));
  kit.tools(noteBtn, hintBtn);
  draw();
  return h('div', { class: 'sdk-wrap' }, board, pad);
};
export default game;
