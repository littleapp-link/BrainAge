// Offline support: caches the whole app on first visit (build fills BUILD and FILES), serves it from cache, and updates when a new build is deployed.
const BUILD = '2448adffbd';
const FILES = ["./","./art/owl.svg","./art/scene.svg","./icon.svg","./index.html","./js/content/idioms.js","./js/core/ads.js","./js/core/boards.js","./js/core/clock.js","./js/core/https.js","./js/core/numbers.js","./js/core/puzzles.js","./js/core/route.js","./js/core/score.js","./js/core/words.js","./js/dom.js","./js/i18n/en.js","./js/i18n/index.js","./js/i18n/zh-HK.js","./js/main.js","./js/prefs.js","./js/ui/ads.js","./js/ui/format.js","./js/ui/games/bigger.js","./js/ui/games/change.js","./js/ui/games/clock.js","./js/ui/games/digits.js","./js/ui/games/glance.js","./js/ui/games/idiom.js","./js/ui/games/kit.js","./js/ui/games/merge.js","./js/ui/games/missing.js","./js/ui/games/odd.js","./js/ui/games/order.js","./js/ui/games/pairs.js","./js/ui/games/slide.js","./js/ui/games/stroop.js","./js/ui/games/sudoku.js","./js/ui/games/sums.js","./js/ui/games/tiles.js","./js/ui/play.js","./js/ui/screens.js","./js/ui/svg.js","./manifest.webmanifest","./styles.css","./tokens.css"];
const CACHE = `brainage-${BUILD}`;

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('brainage-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Same-origin pages and files: cache first, so the app opens with no signal. Ads (other origins) are left alone.
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith(caches.match(req, { ignoreSearch: true }).then((hit) => hit ?? fetch(req).catch(() => caches.match('./index.html'))));
});
