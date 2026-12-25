// Game screen and result screen for the collection: top bar (back, title, restart), score + best, the board, tools at the bottom.
import { h, mount } from '../../dom.js';
import { t,          } from '../../i18n/index.js';
import { href } from '../../core/route.js';
import { SPECIAL, ENDLESS,               } from '../../core/arcade/registry.js';
import { dayNumber, finish, of, totalStars } from '../../core/arcade/progress.js';
import { canStart, difficulty, endlessDifficulty, hasLadder, seeded } from '../../core/arcade/ladder.js';
import { clearRun, loadProgress, loadRun, saveRun, storeProgress } from '../../prefs.js';
import { play } from '../sound.js';
import { guideView } from './guide.js';
import { burst, confetti, countUp, float, shake } from './fx.js';
                                                      

const LOAD                                                           = {
  g2048: () => import('./g2048.js'),
  water: () => import('./water.js'),
  popstar: () => import('./popstar.js'),
  bricks: () => import('./bricks.js'),
  klotski: () => import('./klotski.js'),
  sudoku: () => import('./sudoku.js'),
  chain: () => import('./chain.js'),
  shoot: () => import('./shoot.js'),
  fall: () => import('./fall.js'),
  link: () => import('./link.js'),
  legend: () => import('./legend.js'),
  merge1: () => import('./merge1.js'),
  triple: () => import('./triple.js'),
  hexnum: () => import('./hexnum.js'),
  hexdice: () => import('./hexdice.js'),
  swipe1: () => import('./swipe1.js'),
  blocks8: () => import('./blocks8.js'),
  hexclear: () => import('./hexclear.js'),
  hexfill: () => import('./hexfill.js'),
  nono: () => import('./nono.js'),
  onestroke: () => import('./onestroke.js'),
  links: () => import('./links.js'),
  rotate: () => import('./rotate.js'),
  ballz: () => import('./ballz.js'),
  snake: () => import('./snake.js'),
  helix: () => import('./helix.js'),
  rapid: () => import('./rapid.js'),
  slicer: () => import('./slicer.js'),
  slices: () => import('./slices.js'),
  pusher: () => import('./pusher.js'),
};

                                                                                                                                                                                                                       
let last                      = null;
export const lastArcade = ()                      => last;

export const gameName = (id          )         => t(`arc.${id}`       );
/** Where Back goes: the level map for ladder games, else the lobby. */
export const homeOf = (id          )         => (hasLadder(id) ? href('levels', id) : href('home'));
/** How a game is started: a chosen ladder level, or endless mode from a band. */
                                                          

/** Games whose score climbs during play (the chip shows 0 from the start). */
const SCORING = new Set          ([...ENDLESS, 'popstar', 'bricks', 'sudoku']);

export function arcadeScreen(id          , pick       = {})              {
  const root = h('main', { class: 'game', 'data-g': id });
  void start(root, id, pick);
  return root;
}

async function start(root             , id          , pick      )                {
  const progress = of(loadProgress(), id);
  const endless = pick.endless !== undefined && hasLadder(id) ? pick.endless : undefined;
  const level = pick.level !== undefined && canStart(id, pick.level, progress.level) ? pick.level : progress.level;
  // A replay, a band jump or endless mode never touches the saved run of the current level.
  const replaying = endless !== undefined || level !== progress.level;
  let solved = 0; // endless mode: puzzles solved in a row
  let dirty = false, saving = false;
  // Endings waiting on a short delay; run them at once if the player leaves or the page closes, so a lost board never resumes.
  const pending = new Set            ();
  // Also used on every way out (back, gesture, reload, restart): endless mode keeps the record of puzzles solved so far.
  const flush = ()       => {
    for (const fn of [...pending]) { pending.delete(fn); if (!over) fn(); }
    if (endless !== undefined && solved > 0 && !over) end(false, { score: solved });
  };
  const away = ()       => { flush(); removeEventListener('pagehide', flush); removeEventListener('hashchange', away); };
  addEventListener('pagehide', flush); addEventListener('hashchange', away);
  const scoreEl = h('strong', {}, '0'), bestEl = h('strong', {}, String(endless !== undefined ? progress.eb ?? 0 : progress.best));
  const scoreChip = h('div', { class: 'chip', hidden: !SCORING.has(id) && endless === undefined }, h('small', {}, t(endless !== undefined ? 'arc.solved' : 'arc.score')), scoreEl);
  const levelEl = h('small', {});
  const showLevel = ()       => { levelEl.textContent = endless !== undefined ? t('arc.endlessNo', { n: solved + 1 }) : t('arc.level', { n: level }); };
  showLevel();
  const statusEl = h('p', { class: 'g-status' }), toastEl = h('div', { class: 'toast', role: 'status', 'aria-live': 'polite' });
  const toolsEl = h('div', { class: 'g-tools' }), board = h('div', { class: 'g-board' });
  let shown = 0;
  let over = false;
  // A sheet over the game (leave, restart, how to play) pauses real-time games; so does hiding the app.
  const sheet = (title        , body                , main             , other             )              =>
    h('div', { class: 'modal', hidden: true }, h('div', { class: 'sheet' }, h('p', { class: 'sheet-title' }, title), body && h('p', { class: 'sheet-body' }, body), main, other));
  const close = (m             ) => ()       => { m.hidden = true; };
  const stayL = h('button', { type: 'button', class: 'pill pill-main' }, t('arc.stay'));
  const leave = sheet(t('arc.leaveAsk'), false, stayL, h('a', { class: 'pill', href: homeOf(id) }, t('arc.leave')));
  stayL.addEventListener('click', close(leave));
  const stayR = h('button', { type: 'button', class: 'pill pill-main' }, t('arc.stay'));
  const restart = sheet(t('arc.restartAsk'), false, stayR, h('button', { type: 'button', class: 'pill', onclick: () => { if (!over || endless !== undefined) { pending.clear(); if (endless !== undefined && solved > 0 && !over) end(false, { score: solved }); if (!replaying) clearRun(id); root.replaceWith(arcadeScreen(id, pick)); } } }, t('arc.restart')));
  stayR.addEventListener('click', close(restart));
  // the ? button (and a first play) opens the illustrated guide: board picture with a moving finger, then goal / how / tip
  const gotIt = h('button', { type: 'button', class: 'pill pill-main' }, t(progress.plays === 0 ? 'guide.start' : 'arc.gotIt'));
  const how = h('div', { class: 'modal', hidden: true },
    h('div', { class: 'sheet guide-sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('guide.title', { game: gameName(id) }) },
      h('div', { class: 'guide-scroll' }, h('p', { class: 'sheet-title' }, gameName(id)), guideView(id)), gotIt));
  gotIt.addEventListener('click', close(how));
  if (progress.plays === 0) how.hidden = false;
  let toastTimer = 0;
  const kit            = {
    level: endless !== undefined ? 1 : level,
    diff: endless !== undefined ? endlessDifficulty(id, endless, 0) : difficulty(id, level),
    rand: endless !== undefined ? Math.random : hasLadder(id) ? seeded(id, level) : Math.random,
    best: progress.best,
    score: (n, quiet = false) => {
      scoreChip.hidden = false;
      if (n > shown && !quiet) { float(scoreChip, `+${n - shown}`, n - shown >= 100); scoreChip.classList.remove('bump'); void scoreChip.offsetWidth; scoreChip.classList.add('bump'); }
      shown = n; scoreEl.textContent = String(n);
    },
    status: (text) => { statusEl.textContent = text; },
    toast: (text) => {
      toastEl.textContent = text;
      toastEl.classList.remove('show'); void toastEl.offsetWidth; toastEl.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = window.setTimeout(() => toastEl.classList.remove('show'), 1600);
    },
    sound: (snd) => {
      dirty = true;
      play(snd);
      // Every pop or merge sparks: the game marks the changed pieces with a class, the shell finds them after drawing.
      if (snd === 'pop') requestAnimationFrame(() => [...board.querySelectorAll('.merged, .burst, .joined')].slice(0, 8).forEach((el) => burst(el, 8)));
    },
    shake: (strong = false) => shake(board, strong),
    later: (fn, ms) => { pending.add(fn); setTimeout(() => { if (pending.delete(fn) && root.isConnected && !over) fn(); }, ms); },
    alive: () => root.isConnected && !over,
    paused: () => document.hidden || !leave.hidden || !restart.hidden || !how.hidden,
    tools: (...buttons) => mount(toolsEl, ...buttons),
    run: {
      load: (valid) => { if (replaying) return null; const v = loadRun(id); return valid(v) ? v : null; },
      save: (state) => { if (!over && !replaying) { saving = true; saveRun(id, state); } },
      unsaved: () => { saving = false; },
    },
    win: (r) => end(true, r),
    lose: (r) => end(false, r),
  };
  // Endless mode: each solved puzzle counts, then the next (a little harder) replaces it. Each puzzle gets its own kit,
  // so timers and loops of the finished one stop.
  let gen = 0;
  const next = (game            )       => {
    const mine = ++gen;
    const live = ()          => kit.alive() && mine === gen;
    const k            = {
      ...kit,
      level: solved + 1, diff: endlessDifficulty(id, endless , solved),
      score: () => undefined,
      alive: live,
      later: (fn, ms) => kit.later(() => { if (mine === gen) fn(); }, ms),
      win: () => {
        if (!live()) return;
        gen++; solved++; dirty = true;
        scoreEl.textContent = String(solved); scoreChip.classList.remove('bump'); void scoreChip.offsetWidth; scoreChip.classList.add('bump');
        play('cheer'); burst(board, 14); kit.toast(t('arc.endlessSolved', { n: solved }));
        setTimeout(() => { if (root.isConnected && !over) { showLevel(); next(game); } }, 900);
      },
      lose: () => end(false, { score: solved }),
    };
    mount(board, game(k));
  };
  const end = (won         , r                                                  )       => {
    if (over) return;
    over = true;
    if (!replaying) clearRun(id);
    const score = endless !== undefined ? solved : r.score;
    const { next, newBest, earned, daily } = finish(loadProgress(), id, { score, won, stars: r.stars, level, endless: endless !== undefined }, dayNumber(new Date()));
    storeProgress(next);
    const best = endless !== undefined ? Math.max(progress.eb ?? 0, score) : Math.max(progress.best, score);
    last = { id, won, score, best, newBest, level, stars: r.stars, note: endless !== undefined ? undefined : r.note, earned, daily, total: totalStars(next), band: endless };
    play(won ? 'cheer' : 'wrong');
    setTimeout(() => { if (root.isConnected) location.hash = href('result'); }, won ? 700 : 900);
  };
  mount(root,
    h('header', { class: 'g-top' },
      // Leave straight away when nothing would be lost (no move yet, or the run is saved); otherwise ask first.
      h('button', { type: 'button', class: 'round', 'aria-label': t('arc.back'), onclick: () => {
        flush();
        if (over || !dirty || saving || endless !== undefined) location.hash = homeOf(id); else leave.hidden = false;
      } }, '‹'),
      h('div', { class: 'g-title' }, h('span', {}, gameName(id)), !ENDLESS.has(id) && levelEl),
      h('div', { class: 'g-right' },
        h('button', { type: 'button', class: 'round small', 'aria-label': t('arc.howLabel'), onclick: () => { how.hidden = false; } }, '?'),
        !SPECIAL.has(id) && h('button', { type: 'button', class: 'round', 'aria-label': t('arc.restart'), onclick: () => { if (!over) restart.hidden = false; } }, '↻'))),
    h('div', { class: 'g-scores' }, scoreChip, h('div', { class: 'chip' }, h('small', {}, t(endless !== undefined ? 'arc.record' : 'arc.best')), bestEl)),
    statusEl, h('div', { class: 'g-stage' }, board), toolsEl, toastEl, leave, restart, how);
  const game = (await LOAD[id]()).default;
  if (!root.isConnected) return;
  if (endless !== undefined) next(game); else mount(board, game(kit));
}

export function arcadeResult(r              )              {
  const run = r.band !== undefined; // endless mode of a puzzle game: the score is puzzles solved
  const stars = r.stars ?? (r.won ? 3 : 0), endless = ENDLESS.has(r.id) || run;
  const scoreEl = h('p', { class: 'result-score' }, '0');
  countUp(scoreEl, r.score);
  if (r.won || r.newBest) setTimeout(() => confetti(), 250);
  const track = !endless && h('div', { class: 'track', 'aria-label': t('arc.level', { n: r.won ? r.level + 1 : r.level }) },
    ...[-2, -1, 0, 1, 2].map((d) => {
      const n = r.level + d;
      if (n < 1) return h('span', { class: 'tdot none' });
      const state = n < r.level || (n === r.level && r.won) ? 'done' : n === (r.won ? r.level + 1 : r.level) ? 'now' : 'todo';
      return h('span', { class: `tdot ${state}` }, state === 'done' ? '✓' : String(n));
    }));
  return h('main', { class: 'result' },
    h('div', { class: `result-card ${r.won ? 'won' : 'lost'}` },
      h('img', { class: 'result-icon', src: `art/icons/${r.id}.svg`, alt: '', width: 72, height: 72 }),
      h('p', { class: 'result-game' }, gameName(r.id)),
      h('h1', {}, run ? t('arc.endlessOver', { n: r.score }) : t(r.won ? (endless ? 'arc.great' : 'arc.cleared') : r.newBest ? 'arc.great' : 'arc.over', { n: r.level })),
      r.won && !endless && h('p', { class: 'stars', 'aria-label': t('arc.stars', { n: stars }) }, ...[0, 1, 2].map((k) => h('span', { class: k < stars ? 'on' : '' }, '★'))),
      scoreEl,
      r.newBest ? h('p', { class: 'newbest' }, t('arc.newBest')) : h('p', { class: 'muted' }, t('arc.bestIs', { n: r.best })),
      r.note && h('p', { class: 'muted small' }, r.note),
      track,
      (r.earned > 0 || r.daily) && h('div', { class: 'earned' },
        h('span', { class: 'earned-stars' }, t('arc.earned', { n: r.earned })),
        r.daily && h('span', { class: 'daily-tag' }, t('arc.dailyDone')),
        h('span', { class: 'muted' }, t('arc.total', { n: r.total }))),
      r.won && !endless && stars < 3 && h('p', { class: 'muted small' }, t('arc.threeStars')),
      h('a', { class: 'pill pill-main', href: run ? href('play', r.id, 'endless', String(r.band)) : href('play', r.id) }, t(r.won && !endless ? 'arc.next' : 'arc.again')),
      r.won && !endless && stars < 3 && h('a', { class: 'pill', href: href('play', r.id, String(r.level)) }, t('arc.replay')),
      h('a', { class: 'pill', href: homeOf(r.id) }, t(hasLadder(r.id) ? 'arc.toLevels' : 'arc.lobby'))));
}
