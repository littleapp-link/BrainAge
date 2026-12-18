// Home (brain age + games), result and help screens.
import { h } from '../dom.js';
import { getLang, t } from '../i18n/index.js';
import { GAMES, GAMES_FOR_AGE, LEVEL_MAX, brainAge, playableIn, stars, dayNumber, rustOn,             } from '../core/score.js';
import { href } from '../core/route.js';
import { loadSave } from '../prefs.js';
import { clock } from './format.js';
                                        

const ICONS                         = { sudoku: '🔢', sums: '➕', pairs: '🃏', order: '👆', odd: '🔍', change: '💰', missing: '🧺', glance: '⚡', digits: '📞', bigger: '⚖️', stroop: '🎨', idiom: '📜', clock: '🕒', tiles: '🀄', slide: '🧩', merge: '🔷' };

function ageCard()              {
  const save = loadSave(), today = dayNumber(new Date());
  const age = brainAge(save, today), rust = rustOn(save, today);
  const left = GAMES_FOR_AGE - Object.keys(save.skill).length;
  return h('section', { class: 'agecard' },
    h('p', {}, t('age.title')),
    age === null ? h('p', { class: 'lead' }, t('age.more', { n: left })) : h('p', { class: 'age' }, String(age)),
    age !== null && h('p', {}, t('age.lower')),
    rust > 0 && h('p', { class: 'warn' }, t('age.rust', { n: rust })),
    false);
}

/** Decorative art (alt="" so screen readers skip it). */
const art = (file        , cls        )              => h('img', { src: `art/${file}.svg`, alt: '', class: cls, 'aria-hidden': 'true', decoding: 'async' });

/** The owl with a speech bubble. */
const owl = (words        )              => h('div', { class: 'owlrow' }, art('owl', 'owl'), h('p', { class: 'bubble' }, words));

export function homeScreen()              {
  const today = dayNumber(new Date());
  return h('main', { class: 'page' },
    h('div', { class: 'hero' }, art('scene', 'scene'), h('h1', {}, t('app.name'))),
    owl(t(loadSave().lastDay === today ? 'owl.again' : 'owl.hello')),
    ageCard(),
    h('div', { class: 'stack' }, ...GAMES.filter((game) => playableIn(game, getLang())).map((game) => h('a', { class: `gamelink g-${game}`, href: href('play', game) },
      h('span', { class: 'gameicon', 'aria-hidden': 'true' }, ICONS[game]),
      h('span', {}, h('strong', {}, t(`game.${game}`)), h('small', {}, t(`skill.${game}`)))))),
    h('p', {}, h('a', { href: href('help') }, t('nav.help'))));
}

export function resultScreen(r        )              {
  return h('main', { class: 'page center' },
    h('div', { class: 'hero' }, art('scene', 'scene'), h('h1', {}, t('result.title'))),
    owl(t(stars(r.score, r.level) === 3 ? 'owl.great' : r.newBest ? 'owl.best' : 'owl.good')),
    h('p', { class: 'stars', role: 'img', 'aria-label': t('result.stars', { n: stars(r.score, r.level) }) },
      ...[1, 2, 3].map((n) => h('span', { class: n <= stars(r.score, r.level) ? '' : 'off', 'aria-hidden': 'true' }, n <= stars(r.score, r.level) ? '★' : '☆'))),
    h('p', { class: 'age' }, String(r.score)),
    h('p', { class: 'lead' }, t('result.points', { max: LEVEL_MAX[r.level] })),
    h('p', { class: 'lead' }, t('result.time', { time: clock(r.seconds) })),
    h('p', {}, t('result.mistakes', { n: r.mistakes })),
    h('p', { class: 'muted' }, t('result.starsHow')),
    r.newBest && h('p', { class: 'lead ok' }, t('result.best')),
    ageCard(),
    h('a', { class: 'btn btn-primary btn-block', href: href('home') }, t('result.next')),
    h('a', { class: 'btn btn-block', href: href('play', r.game) }, t('result.again')));
}

export function helpScreen()              {
  return h('main', { class: 'page' },
    h('h1', {}, t('nav.help')),
    ...(['help.score', 'help.age', 'help.rust', 'help.note']         ).map((k) => h('p', {}, t(k))),
    h('a', { class: 'btn btn-block', href: href('home') }, t('game.back')));
}
