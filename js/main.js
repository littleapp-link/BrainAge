// App entry: sets language and text size, shows the ads consent gate until allowed (D-008), renders the shell on hash change.
import { h, mount } from './dom.js';
import { ENABLED, getLang, setLang, t } from './i18n/index.js';
import { bigText, savedLang, saveBigText, saveLang } from './prefs.js';
import { href, parseRoute,            } from './core/route.js';
import { needsConsent, showsAd } from './core/ads.js';
import { httpsTarget } from './core/https.js';
import { GAMES, playableIn,             } from './core/score.js';
import { adSlot, consentGate, loadAdSense, readConsent, writeConsent } from './ui/ads.js';
import { helpScreen, homeScreen, resultScreen } from './ui/screens.js';
import { lastResult, playScreen } from './ui/play.js';

const secure = httpsTarget(location);
if (secure) location.replace(secure); // backup for Pages' "Enforce HTTPS" (D-014)

const app = document.getElementById('app') ;

const notFound = ()              =>
  h('main', { class: 'page' }, h('h1', {}, t('notFound.title')), h('a', { href: href('home') }, t('notFound.back')));

function page(route       )              {
  switch (route.page) {
    case 'home':
      return homeScreen();
    case 'play': {
      const game = route.params[0]          ;
      return GAMES.includes(game) && playableIn(game, getLang()) ? playScreen(game) : notFound();
    }
    case 'result': {
      const result = lastResult();
      return result ? resultScreen(result) : homeScreen();
    }
    case 'help':
      return helpScreen();
    case 'privacy':
      return h('main', { class: 'page' }, h('h1', {}, t('privacy.title')), h('p', {}, t('privacy.body')),
        readConsent() === 'yes' && h('button', { class: 'btn', type: 'button', onclick: () => { writeConsent(null); location.reload(); } }, t('privacy.withdraw')));
    case 'notFound':
      return notFound();
  }
}

/** Gate first; then the page, with the ad unit below it on AD_PLACES screens only. */
function main(route       )              {
  if (needsConsent(readConsent(), route.page)) return consentGate(render);
  const el = page(route);
  if (showsAd(route.page)) el.append(adSlot(route.page));
  return el;
}

function render()       {
  const route = parseRoute(location.hash);
  document.documentElement.lang = getLang() === 'zh-HK' ? 'zh-Hant-HK' : 'en';
  document.documentElement.toggleAttribute('data-big', bigText());
  document.title = t('app.name');
  const size = h('button', {
    class: 'btn', type: 'button', 'aria-label': t('text.sizeLabel'), 'aria-pressed': String(bigText()),
    onclick: () => { saveBigText(!bigText()); render(); },
  }, t(bigText() ? 'text.smaller' : 'text.bigger'));
  const lang = h('button', {
    class: 'btn', type: 'button', 'aria-label': t('lang.switchLabel'),
    onclick: async () => { const next = getLang() === 'en' ? 'zh-HK' : 'en'; await setLang(next); saveLang(next); render(); },
  }, t('lang.switch'));
  // No header or footer while playing: nothing to tap by accident, and a re-render would restart the game.
  const playing = route.page === 'play';
  mount(app,
    ...(playing ? [] : [h('header', { class: 'bar' }, h('a', { class: 'brand', href: href('home') }, t('app.name')), h('span', { class: 'tools' }, size, ENABLED.length > 1 && lang))]),
    main(route),
    ...(playing ? [] : [h('footer', { class: 'bar muted' },
      h('a', { href: href('privacy') }, t('nav.privacy')),
      h('a', { href: 'https://littleapp.link/', rel: 'noopener noreferrer' }, t('nav.more')))]));
  window.scrollTo(0, 0);
}

window.addEventListener('hashchange', render);
await setLang(savedLang()).catch(() => setLang('en'));
if (readConsent() === 'yes') loadAdSense();
// Offline copy (BA-05): only on a real https site or localhost.
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) void navigator.serviceWorker.register('sw.js').catch(() => undefined);
render();
