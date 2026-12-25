// Drop-and-merge games: 2048 接龍 (drop into a column), 2048 射擊 (shoot up into a column), 數字下落 (a number falls; steer it).
import { h, mount } from '../../dom.js';
import { t } from '../../i18n/index.js';
import { drop, full, nextValue, DCOLS, DROWS,             } from '../../core/arcade/drop.js';
import { numClass, short } from './num.js';
                                           
import { isObj, num, nums } from './saved.js';

                                                  

export const makeDrop = (mode          )             => (kit) => {
  const saved = mode === 'fall' ? null : kit.run.load((v)                                                          => isObj(v) && num(v.s) && num(v.n) && num(v.a) && Array.isArray(v.k) && v.k.length === DCOLS && v.k.every((x) => nums(x)));
  let stacks         = saved ? saved.k : Array.from({ length: DCOLS }, () => []), score = saved?.s ?? 0, next = saved?.n ?? 2, after = saved?.a ?? nextValue(stacks), busy = false, changed = new Set        ();
  if (saved) kit.score(score, true);
  let fallCol = 2, fallRow = 0;
  const grid = h('div', { class: `board dropb ${mode}`, style: `--cols:${DCOLS};--rows:${DROWS};--ar:${DCOLS / DROWS}` });
  const nextEl = h('div', { class: 'nextbox' });
  const visualRow = (i        )         => (mode === 'shoot' ? i : DROWS - 1 - i);
  const draw = ()       => {
    const cells                = [];
    for (let r = 0; r < DROWS; r++) for (let c = 0; c < DCOLS; c++) {
      const i = mode === 'shoot' ? r : DROWS - 1 - r, v = stacks[c] [i];
      const falling = mode === 'fall' && c === fallCol && r === fallRow && !busy;
      cells.push(h('div', { class: v ? `${numClass(v)}${changed.has(`${c},${i}`) ? ' merged' : ''}` : falling ? `${numClass(next)} falling` : 'dcell' }, v ? short(v) : falling ? short(next) : ''));
    }
    mount(grid, ...cells, ...Array.from({ length: DCOLS }, (_, c) => h('button', { type: 'button', class: 'dcol', style: `--c:${c}`, 'aria-label': t('arc.drop.col', { n: c + 1 }), onclick: () => tapCol(c) })));
    mount(nextEl, h('small', {}, t('arc.drop.next')), h('span', { class: numClass(next) }, short(next)), h('span', { class: `${numClass(after)} later` }, short(after)));
    void visualRow;
  };
  const land = (c        )       => {
    if (stacks[c] .length >= DROWS) { kit.sound('wrong'); kit.toast(t('arc.drop.fullCol')); return; }
    const before = stacks.map((x) => x.join());
    const r = drop(stacks, c, next);
    stacks = r.stacks;
    changed = new Set(stacks.flatMap((col, cc) => col.map((_, i) => `${cc},${i}`)).filter((k) => { const [cc, i] = k.split(',').map(Number); return before[cc ] !== stacks[cc ] .join() && i  >= 0; }));
    score += r.gained;
    kit.score(score);
    kit.sound(r.merges ? 'pop' : 'tap');
    if (r.merges > 1) { kit.toast(t('arc.drop.combo', { n: r.merges })); kit.shake(r.merges > 2); }
    next = after; after = nextValue(stacks);
    fallCol = [2, 1, 3, 0, 4].find((c) => stacks[c] .length < DROWS) ?? 2; fallRow = 0;
    draw();
    if (mode !== 'fall') kit.run.save({ k: stacks, s: score, n: next, a: after });
    if (full(stacks) || stacks.every((col) => col.length >= DROWS)) kit.later(() => kit.lose({ score }), 400);
  };
  function tapCol(c        )       {
    if (busy || !kit.alive()) return;
    if (mode === 'fall') { if (stacks[c] .length < DROWS - fallRow) { fallCol = c; draw(); } return; }
    land(c);
  }
  if (mode === 'fall') {
    const tick = ()       => {
      if (!kit.alive()) return;
      if (kit.paused()) { setTimeout(tick, 200); return; }
      const floor = DROWS - 1 - stacks[fallCol] .length;
      if (fallRow >= floor) land(fallCol); else fallRow++;
      draw();
      setTimeout(tick, Math.max(260, 700 - Math.floor(score / 200) * 20));
    };
    setTimeout(tick, 900);
    const fast = h('button', { type: 'button', class: 'pill pill-main', onclick: () => { fallRow = DROWS - 1 - stacks[fallCol] .length; land(fallCol); } }, t('arc.drop.now'));
    kit.tools(fast);
  }
  kit.status(t(mode === 'fall' ? 'arc.drop.howFall' : mode === 'shoot' ? 'arc.drop.howShoot' : 'arc.drop.how'));
  draw();
  return h('div', { class: 'dropwrap' }, mode === 'shoot' ? false : nextEl, grid, mode === 'shoot' ? nextEl : false);
};
