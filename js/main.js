// App entry: sets language, shows the ads consent gate until allowed (D-008), renders the shell on hash change.
import { h, mount } from './dom.js';
import { ENABLED, getLang, setLang, t } from './i18n/index.js';
import { savedLang, saveLang } from './prefs.js';
import { syncMusic } from './ui/sound.js';
import { fitScreen } from './ui/fit.js';
import { href, parseRoute,            } from './core/route.js';
import { needsConsent, showsAd } from './core/ads.js';
import { httpsTarget } from './core/https.js';
import { arcadeOn,               } from './core/arcade/registry.js';
import { hasLadder } from './core/arcade/ladder.js';
import { levelMap } from './ui/arcade/levels.js';
import { adSlot, consentGate, loadAdSense, readConsent, writeConsent } from './ui/ads.js';
import { lobby } from './ui/arcade/lobby.js';
import { arcadeResult, arcadeScreen, lastArcade } from './ui/arcade/shell.js';

const secure = httpsTarget(location);
if (secure) location.replace(secure); // backup for Pages' "Enforce HTTPS" (D-014)

const app = document.getElementById('app') ;

const notFound = ()              =>
  h('main', { class: 'page' }, h('h1', {}, t('notFound.title')), h('a', { href: href('home') }, t('notFound.back')));

function page(route       )              {
  switch (route.page) {
    case 'home':
    case 'help':
      return lobby();
    case 'play': {
      const id = route.params[0] ?? '';
      if (!arcadeOn(id)) return notFound();
      // #/play/<id> (current level) · #/play/<id>/<level> · #/play/<id>/endless/<band>
      const [, a, b] = route.params, n = Number(a);
      const pick = a === 'endless' ? { endless: Number.isInteger(Number(b)) ? Number(b) : 0 } : Number.isInteger(n) && n > 0 ? { level: n } : {};
      return arcadeScreen(id            , pick);
    }
    case 'transfer':
    case 'import': {
      // Loaded only when opened: the QR encoder is not needed on first load.
      const slot = h('main', { class: 'transfer' });
      const code = route.page === 'import' ? route.params[0] ?? '' : undefined;
      void import('./ui/transfer.js').then((m) => { if (slot.isConnected) slot.replaceWith(m.transferScreen(code)); });
      return slot;
    }
    case 'levels': {
      const id = route.params[0] ?? '';
      return arcadeOn(id) && hasLadder(id            ) ? levelMap(id            ) : notFound();
    }
    case 'result': {
      const result = lastArcade();
      return result ? arcadeResult(result) : lobby();
    }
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
  document.title = t('app.name');
  const lang = h('button', {
    class: 'pill small', type: 'button', 'aria-label': t('lang.switchLabel'),
    onclick: async () => { const next = getLang() === 'en' ? 'zh-HK' : 'en'; await setLang(next); saveLang(next); render(); },
  }, t('lang.switch'));
  // No header or footer while playing: nothing to tap by accident, and a re-render would restart the game.
  const bare = route.page === 'play' || route.page === 'result';
  mount(app,
    ...(ENABLED.length > 1 && !bare ? [h('header', { class: 'bar' }, h('span'), lang)] : []),
    main(route),
    ...(bare ? [] : [h('footer', { class: 'bar foot' },
      h('a', { href: href('privacy') }, t('nav.privacy')),
      h('a', { href: 'https://littleapp.link/', rel: 'noopener noreferrer' }, t('nav.more')))]));
  window.scrollTo(0, 0);
}

window.addEventListener('hashchange', render);
await setLang(savedLang()).catch(() => setLang('en'));
if (readConsent() === 'yes') loadAdSense();
// Offline copy (BA-05): only on a real https site or localhost.
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) void navigator.serviceWorker.register('sw.js').catch(() => undefined);
// Browsers start audio only after a tap; each tap (cheaply) makes sure the music matches its switch.
document.addEventListener('pointerdown', syncMusic, { passive: true });
fitScreen();
render();
