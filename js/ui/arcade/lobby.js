// Lobby: a colourful title, a cream panel with a dashed border, and two columns of orange pill buttons with round game icons.
// More than 12 games are split into pages with arrows.
import { h, mount } from '../../dom.js';
import { t } from '../../i18n/index.js';
import { href } from '../../core/route.js';
import { ARCADE, arcadeOn, ENDLESS, SPECIAL } from '../../core/arcade/registry.js';
import { DAILY_BONUS, dailyGame, dayNumber, of, totalStars, coinsOf } from '../../core/arcade/progress.js';
import { loadProgress, musicOn, saveMusic, saveSound, soundOn } from '../../prefs.js';
import { syncMusic } from '../sound.js';
import { gameName } from './shell.js';
import { fullButton } from '../fullscreen.js';
import { hasLadder } from '../../core/arcade/ladder.js';
import { STARTER } from '../../core/arcade/pusher.js';
import { s } from '../svg.js';

const PER_PAGE = 10;

/** White line icons (speaker, music note) with a slash shown when switched off (.off). */
function icon(kind                   )             {
  const d = kind === 'sound' ? ['M4 9h4l5-4v14l-5-4H4z', 'M16 8.5a5 5 0 0 1 0 7', 'M18.5 6a8.5 8.5 0 0 1 0 12'] : ['M9 17V5l10-2v12', 'M9 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z', 'M19 15a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z'];
  return s('svg', { viewBox: '0 0 24 24', class: 'ico', 'aria-hidden': 'true' }, ...d.map((p) => s('path', { d: p })), s('path', { class: 'slash', d: 'M3 3l18 18' }));
}
let page = 0;

export function lobby()              {
  const p = loadProgress();
  const games = ARCADE.filter((id) => arcadeOn(id) && !SPECIAL.has(id));
  const pages = Math.max(1, Math.ceil(games.length / PER_PAGE));
  page = Math.min(page, pages - 1);
  const grid = h('div', { class: 'lobby-grid' });
  const prev = h('button', { type: 'button', class: 'arrow', 'aria-label': t('arc.prev'), onclick: () => turn(-1) }, '‹');
  const next = h('button', { type: 'button', class: 'arrow', 'aria-label': t('arc.nextPage'), onclick: () => turn(1) }, '›');
  const pageNo = h('span', { class: 'pageno' });
  const pager = h('div', { class: 'pager', hidden: pages === 1 }, prev, pageNo, next);
  const draw = ()       => {
    prev.disabled = page === 0; next.disabled = page >= pages - 1;
    pageNo.textContent = `${page + 1} / ${pages}`;
    mount(grid, ...games.slice(page * PER_PAGE, (page + 1) * PER_PAGE).map((id) => {
      const g = of(p, id);
      return h('a', { class: 'gpill', href: hasLadder(id) ? href('levels', id) : href('play', id) },
        h('img', { class: 'gpill-icon', src: `art/icons/${id}.svg`, alt: '', width: 64, height: 64 }),
        h('span', { class: 'gpill-text' }, h('span', { class: 'gpill-name' }, gameName(id)),
          h('small', {}, g.plays === 0 ? t('arc.newGame') : ENDLESS.has(id) ? t('arc.bestShort', { n: g.best }) : t('arc.level', { n: g.level }), g.stars ? ` · ★${g.stars}` : '')));
    }));
  };
  const turn = (d        )       => { page = Math.max(0, Math.min(pages - 1, page + d)); draw(); };
  const sound = h('button', { type: 'button', class: 'round gear', 'aria-label': t('sound.label'), 'aria-pressed': String(soundOn()),
    onclick: () => { saveSound(!soundOn()); sound.classList.toggle('off', !soundOn()); sound.setAttribute('aria-pressed', String(soundOn())); } }, icon('sound'));
  sound.classList.toggle('off', !soundOn());
  // The name can have two parts ("動動腦，轉轉彎"): one line each, every character its own colour.
  let n = 0;
  const music = h('button', { type: 'button', class: 'round gear', 'aria-label': t('arc.music'), 'aria-pressed': String(musicOn()),
    onclick: () => { saveMusic(!musicOn()); syncMusic(); music.classList.toggle('off', !musicOn()); music.setAttribute('aria-pressed', String(musicOn())); } }, icon('music'));
  music.classList.toggle('off', !musicOn());
  const today = dayNumber(new Date()), daily = dailyGame(today), dailyDone = p.dailyDone === today;
  const title = t('app.name').split(/[，,]\s*/).map((part) => h('span', { class: 'tline' }, ...[...part].map((ch) => h('span', { class: `tc tc-${n++ % 5}` }, ch))));
  draw();
  return h('main', { class: 'lobby' },
    h('div', { class: 'lobby-top' }, h('span', { class: 'starbank', 'aria-label': t('arc.total', { n: totalStars(p) }) }, '★ ', h('b', {}, String(totalStars(p)))), h('span', { class: 'top-btns' }, fullButton(), music, sound)),
    h('h1', { class: 'lobby-title' }, ...title),
    h('a', { class: `daily${dailyDone ? ' done' : ''}`, href: href('play', daily) },
      h('img', { src: `art/icons/${daily}.svg`, alt: '', width: 52, height: 52 }),
      h('span', { class: 'daily-text' }, h('small', {}, t('arc.daily')), h('strong', {}, gameName(daily))),
      h('span', { class: 'daily-prize' }, dailyDone ? '✓' : `★+${DAILY_BONUS}`)),
    p.last && arcadeOn(p.last) ? h('a', { class: 'pill pill-main continue', href: href('play', p.last) }, t('arc.continue', { game: gameName(p.last) })) : false,
    arcadeOn('pusher') ? h('a', { class: 'pusher-card', href: href('play', 'pusher') },
      h('img', { src: 'art/icons/pusher.svg', alt: '', width: 52, height: 52 }),
      h('span', { class: 'daily-text' }, h('strong', {}, gameName('pusher')), h('small', {}, t('pusher.card'))),
      h('span', { class: 'daily-prize' }, p.pusher ? t('pusher.coins', { n: coinsOf(p) }) : t('pusher.free', { n: STARTER }))) : false,
    h('div', { class: 'lobby-panel' }, grid, pager),
    h('a', { class: 'pill transfer-link', href: href('transfer') }, t('save.link')));
}
