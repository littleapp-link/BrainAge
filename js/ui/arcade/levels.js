// Level map for the puzzle games: 關卡模式 (bands from 入門 to 大師, a grid of levels, band jump challenges) and 無盡模式 (puzzles back to back).
import { h, mount } from '../../dom.js';
import { t,          } from '../../i18n/index.js';
import { href } from '../../core/route.js';
                                                              
import { bandOf, ladder } from '../../core/arcade/ladder.js';
import { of } from '../../core/arcade/progress.js';
import { loadProgress } from '../../prefs.js';
import { gameName } from './shell.js';
import { guideView } from './guide.js';

// Remembered while the app is open: the tab and band last looked at, per game.
const seen = new Map                                                             ();

export function levelMap(id          )              {
  const l = ladder(id) , g = of(loadProgress(), id), current = g.level;
  const now = bandOf(l, current), allDone = current > l.levels;
  const view = seen.get(id) ?? { endless: false, band: now, start: 0 };
  seen.set(id, view);
  const bandName = (k        )         => t(`arc.band.${Math.min(k, 5)}`       );
  const body = h('div', { class: 'lv-body' });

  const tab = (endless         )              =>
    h('button', { type: 'button', role: 'tab', class: `lv-tab${view.endless === endless ? ' on' : ''}`, 'aria-selected': String(view.endless === endless),
      onclick: () => { view.endless = endless; draw(); } }, t(endless ? 'arc.modeEndless' : 'arc.modeLevels'));
  const tabs = h('div', { class: 'lv-tabs', role: 'tablist' });

  const levelsView = ()                => {
    const b = l.bands[view.band] , open = view.band <= now;
    const chips = l.bands.map((x, k) => {
      const state = k < now || allDone ? 'done' : k === now ? 'now' : 'locked';
      return h('button', { type: 'button', class: `band ${state}${k === view.band ? ' picked' : ''}`, 'aria-pressed': String(k === view.band),
        onclick: () => { view.band = k; draw(); } },
        h('b', {}, bandName(k)), h('small', {}, state === 'locked' ? t('arc.jump') : t('arc.range', { a: x.from, b: x.to })));
    });
    const cells                = [];
    for (let n = b.from; n <= b.to; n++) {
      const state = n < current ? 'done' : n === current ? 'now' : 'locked';
      cells.push(state === 'locked'
        ? h('span', { class: 'lv locked', 'aria-label': t('arc.lockedLevel', { n }) }, String(n))
        : h('a', { class: `lv ${state}`, href: href('play', id, String(n)), 'aria-label': t('arc.level', { n }) }, state === 'done' ? h('span', { class: 'lv-tick' }, '✓') : false, String(n)));
    }
    return [
      h('a', { class: 'pill pill-main lv-go', href: href('play', id) },
        allDone ? t('arc.allDone', { n: l.levels }) : t(current === 1 && g.plays === 0 ? 'arc.startLevel' : 'arc.continueLevel', { n: current }),
        !allDone && h('small', {}, bandName(now))),
      h('div', { class: 'bands' }, ...chips),
      open ? h('div', { class: 'lv-grid' }, ...cells)
        : h('div', { class: 'jump-card' },
          h('p', { class: 'jump-title' }, t('arc.jumpTitle', { band: bandName(view.band) })),
          h('p', { class: 'muted' }, t('arc.jumpNote', { n: b.from })),
          h('a', { class: 'pill pill-main', href: href('play', id, String(b.from)) }, t('arc.jumpGo', { n: b.from }))),
    ];
  };

  const endlessView = ()                => [
    h('div', { class: 'jump-card' },
      h('p', { class: 'jump-title' }, t('arc.modeEndless')),
      h('p', { class: 'muted' }, t('arc.endlessHow')),
      h('p', { class: 'lv-best' }, t('arc.endlessBest', { n: g.eb ?? 0 }))),
    h('p', { class: 'lv-label' }, t('arc.startFrom')),
    h('div', { class: 'bands' }, ...l.bands.map((_, k) =>
      h('button', { type: 'button', class: `band${k === view.start ? ' picked' : ''}`, 'aria-pressed': String(k === view.start),
        onclick: () => { view.start = k; draw(); } }, h('b', {}, bandName(k))))),
    h('a', { class: 'pill pill-main lv-go', href: href('play', id, 'endless', String(view.start)) }, t('arc.endlessGo')),
  ];

  const draw = ()       => {
    mount(tabs, tab(false), tab(true));
    mount(body, ...(view.endless ? endlessView() : levelsView()));
  };
  draw();
  const guide = h('div', { class: 'modal', hidden: true, onclick: (e       ) => { if (e.target === guide) guide.hidden = true; } },
    h('div', { class: 'sheet guide-sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('guide.title', { game: gameName(id) }) },
      h('div', { class: 'guide-scroll' }, h('p', { class: 'sheet-title' }, gameName(id)), guideView(id)),
      h('button', { type: 'button', class: 'pill pill-main', onclick: () => { guide.hidden = true; } }, t('arc.gotIt'))));
  return h('main', { class: 'levels' },
    h('header', { class: 'g-top' },
      h('a', { class: 'round', href: href('home'), 'aria-label': t('arc.back') }, '‹'),
      h('div', { class: 'g-title' }, h('span', {}, gameName(id)), h('small', {}, t('arc.ofLevels', { n: l.levels }))),
      h('span', { class: 'starbank', 'aria-label': t('arc.stars', { n: g.stars }) }, '★ ', h('b', {}, String(g.stars)))),
    h('img', { class: 'lv-icon', src: `art/icons/${id}.svg`, alt: '', width: 72, height: 72 }),
    h('button', { type: 'button', class: 'pill lv-help', onclick: () => { guide.hidden = false; } }, t('guide.open')),
    tabs, body, guide);
}
