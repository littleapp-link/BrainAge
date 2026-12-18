// Play screen: choose a level, then the game with a calm count-up clock and Pause. The clock also stops when the app is hidden.
import { h, mount } from '../dom.js';
import { t } from '../i18n/index.js';
import { dayNumber, gameScore, record, bestKey,                         } from '../core/score.js';
import { href } from '../core/route.js';
import { loadSave, saveLevel, savedLevel, storeSave } from '../prefs.js';
import { clock } from './format.js';
                                          

const LOAD = {
  sudoku: () => import('./games/sudoku.js'),
  sums: () => import('./games/sums.js'),
  pairs: () => import('./games/pairs.js'),
  order: () => import('./games/order.js'),
  odd: () => import('./games/odd.js'),
  change: () => import('./games/change.js'),
  missing: () => import('./games/missing.js'),
  glance: () => import('./games/glance.js'),
  digits: () => import('./games/digits.js'),
  bigger: () => import('./games/bigger.js'),
  stroop: () => import('./games/stroop.js'),
  idiom: () => import('./games/idiom.js'),
  clock: () => import('./games/clock.js'),
  tiles: () => import('./games/tiles.js'),
  slide: () => import('./games/slide.js'),
  merge: () => import('./games/merge.js'),
}                                  ;

                                                                                                                          
let last                = null;
/** The result of the game just finished (memory only: a reload goes home). */
export const lastResult = ()                => last;

export function playScreen(game        )              {
  const root = h('main', { class: 'page' });
  const best = loadSave().best;
  mount(root,
    h('h1', {}, t(`game.${game}`)),
    h('p', { class: 'lead' }, t(`how.${game}`)),
    h('p', { class: 'muted' }, t('level.pick')),
    h('p', { class: 'muted', hidden: game !== 'sudoku' }, t('level.smallSquares')),
    h('div', { class: 'stack' }, ...([0, 1, 2]         ).map((level) => {
      const seconds = best[bestKey(game, level)];
      return h('button', {
        type: 'button', class: `btn btn-block${level === savedLevel() ? ' btn-primary' : ''}`,
        onclick: () => { saveLevel(level); void start(root, game, level); },
      }, h('span', {}, t(`level.${level}`)), seconds !== undefined && h('small', {}, t('level.best', { time: clock(seconds) })));
    })),
    h('a', { class: 'btn btn-ghost btn-block', href: href('home') }, t('game.back')));
  return root;
}

async function start(root             , game        , level       )                {
  const { default: build } = await LOAD[game]();
  let ms = 0, since = Date.now(), mistakes = 0, paused = false, over = false;
  const elapsed = ()         => ms + (paused ? 0 : Date.now() - since);
  const time = h('span', { class: 'clock', role: 'timer' }, clock(0));
  const status = h('p', { class: 'status', 'aria-live': 'polite' });
  const board = h('div', {});
  const why = h('p', { class: 'lead' });
  const leave = h('a', { class: 'btn btn-block', href: href('home') }, t('game.leave'));
  const veil = h('div', { class: 'paused stack', hidden: true }, why,
    h('button', { type: 'button', class: 'btn btn-primary btn-block', onclick: () => pause(false) }, t('game.resume')), leave);
  /** Stop asks first: one shaky tap must not throw the game away. */
  const ask = (leaving         )       => {
    pause(true);
    why.textContent = t(leaving ? 'game.confirm' : 'game.paused');
    leave.hidden = !leaving;
  };
  const pause = (on         )       => {
    if (on === paused || over) return;
    if (on) ms = elapsed(); else since = Date.now();
    paused = on;
    board.hidden = on; // hiding the board stops studying it while the clock is stopped
    veil.hidden = !on;
  };
  const onHide = ()       => { if (document.hidden) ask(false); };
  const stop = ()       => { clearInterval(timer); document.removeEventListener('visibilitychange', onHide); };
  const timer = setInterval(() => (root.isConnected ? (time.textContent = clock(elapsed() / 1000)) : stop()), 250);
  document.addEventListener('visibilitychange', onHide);

  const kit      = {
    say: (message) => {
      status.textContent = message;
      // Flash again even when the words repeat, so every wrong tap visibly answers.
      status.classList.remove('flash');
      void status.offsetWidth;
      status.classList.add('flash');
    },
    mistake: () => { mistakes++; },
    later: (fn, wait) => {
      let left = wait;
      const tick = ()       => {
        if (!root.isConnected) return;
        if (!paused) left -= 100;
        if (left > 0) setTimeout(tick, 100); else fn();
      };
      setTimeout(tick, 100);
    },
    done: () => {
      if (over) return;
      over = true;
      stop();
      const seconds = Math.max(1, Math.round(elapsed() / 1000));
      const save = loadSave();
      const old = save.best[bestKey(game, level)];
      const score = gameScore(game, level, seconds, mistakes);
      storeSave(record(save, { game, level, score, seconds, day: dayNumber(new Date()) }));
      last = { game, level, seconds, mistakes, score, newBest: old !== undefined && seconds < old };
      location.hash = href('result');
    },
  };
  mount(root,
    h('div', { class: 'gamebar' }, h('button', { type: 'button', class: 'btn', onclick: () => ask(true) }, t('game.quit')), time,
      h('button', { type: 'button', class: 'btn', onclick: () => ask(false) }, t('game.pause'))),
    status, board, veil);
  kit.say(t(`how.${game}`));
  board.append(build(level, kit));
}
