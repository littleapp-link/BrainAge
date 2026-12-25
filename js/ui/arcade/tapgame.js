// Tap-merge games: 數字傳奇 (group becomes +1, aim high) and 合成一片 (group doubles). Ends when no group is left.
import { h, mount } from '../../dom.js';
import { t } from '../../i18n/index.js';
import { group, hasMove, start, tap, TM,           } from '../../core/arcade/tapmerge.js';
import { numClass, short } from './num.js';
                                           
import { isObj, num, nums } from './saved.js';

export const makeTap = (rule      )             => (kit) => {
  const saved = kit.run.load((v)                                  => isObj(v) && num(v.s) && nums(v.g, TM * TM));
  let grid = saved?.g ?? start(rule), score = saved?.s ?? 0, glow           = [];
  if (saved) kit.score(score, true);
  const board = h('div', { class: 'board tapb', style: `--n:${TM}` });
  const draw = (hit = -1)       => mount(board, ...grid.map((v, i) => h('button', {
    type: 'button', class: `${numClass(v, rule === 'plus')}${glow.includes(i) ? ' glow' : ''}${i === hit ? ' merged' : ''}`, onclick: () => press(i),
  }, short(v))));
  function press(i        )       {
    const g = group(grid, i);
    if (g.length < 2) { kit.sound('tap'); glow = []; return draw(); }
    if (!glow.includes(i)) { glow = g; kit.sound('tap'); return draw(); } // first tap shows the group, second tap joins it
    const r = tap(grid, i, rule) ;
    grid = r.grid; glow = [];
    score += r.gained;
    kit.score(score); kit.sound('pop');
    draw(r.at);
    kit.run.save({ g: grid, s: score });
    if (!hasMove(grid)) kit.later(() => kit.lose({ score, note: t('arc.tap.top', { n: Math.max(...grid) }) }), 500);
  }
  kit.status(t(rule === 'plus' ? 'arc.tap.howPlus' : 'arc.tap.howDouble'));
  draw();
  return board;
};
