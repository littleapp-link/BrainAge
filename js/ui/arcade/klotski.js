// 華容道: swipe a block to slide it (a block that can only go one way also moves with a tap). Get Cao Cao out at the bottom.
import { h, mount } from '../../dom.js';
import { t } from '../../i18n/index.js';
import { canMove, DIRS, move, puzzle, won, KH, KW,                      } from '../../core/arcade/klotski.js';
                                           

const game             = (kit) => {
  const p = puzzle(kit.diff);
  let board        = p.board, moves = 0, done = false;
  const history          = [];
  const tray = h('div', { class: 'board klotski' });
  const label = (i        , b       )         => (i === 0 ? t('arc.klotski.cao') : b[i] .w === 2 ? t('arc.klotski.guan') : b[i] .h === 2 ? t('arc.klotski.general') : t('arc.klotski.soldier'));
  const draw = ()       => {
    mount(tray, h('div', { class: 'k-exit' }), ...board.map((b, i) => {
      const el = h('div', {
        class: `k-piece ${i === 0 ? 'cao' : b.w === 2 ? 'wide' : b.h === 2 ? 'tall' : 'small'}${done && i === 0 ? ' out' : ''}`, role: 'button', tabindex: '0',
        style: `left:${(b.c / KW) * 100}%;top:${(b.r / KH) * 100}%;width:${(b.w / KW) * 100}%;height:${(b.h / KH) * 100}%`,
      }, h('span', {}, label(i, board)));
      let x = 0, y = 0;
      el.addEventListener('pointerdown', (e) => { x = e.clientX; y = e.clientY; el.setPointerCapture(e.pointerId); });
      el.addEventListener('pointerup', (e) => {
        const dx = e.clientX - x, dy = e.clientY - y;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 16) {
          const ways = (Object.keys(DIRS)         ).filter((d) => canMove(board, i, d));
          if (ways.length === 1) return go(i, ways[0] );
          return kit.sound('tap');
        }
        go(i, Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up');
      });
      return el;
    }));
    kit.status(t('arc.klotski.moves', { n: moves, best: p.best }));
  };
  function go(i        , d     )       {
    if (done || !canMove(board, i, d)) return kit.sound('wrong');
    history.push(board);
    board = move(board, i, d);
    moves++;
    kit.sound('tap');
    if (won(board)) {
      done = true;
      draw();
      const stars = moves <= p.best * 1.2 ? 3 : moves <= p.best * 2 ? 2 : 1;
      return kit.win({ score: Math.max(50, 1000 - (moves - p.best) * 10), stars, note: t('arc.klotski.result', { n: moves, best: p.best }) });
    }
    draw();
  }
  const undo = h('button', { type: 'button', class: 'pill', onclick: () => {
    const back = history.pop();
    if (!back || done) return kit.toast(t('arc.nothingToUndo'));
    board = back; moves++; draw();
  } }, t('arc.undo'));
  kit.tools(undo);
  draw();
  return tray;
};
export default game;
