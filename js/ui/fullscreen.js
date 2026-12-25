// Full-screen mode: a round toggle (Fullscreen API, portrait lock where the phone allows); on iPhone, which has no such API, it explains Add to Home Screen.
import { h } from '../dom.js';
import { t } from '../i18n/index.js';
import { s } from './svg.js';

                                                                                                                                      
                                                           
                                                          

const wd = ()            => document                        ;
const canFull = ()          => !!(document.fullscreenEnabled || wd().webkitFullscreenEnabled);
/** Started from the home screen, the app already fills the screen. */
const installed = ()          => matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches;
const isFull = ()          => !!(document.fullscreenElement || wd().webkitFullscreenElement);

async function toggle()                {
  try {
    if (isFull()) { await (document.exitFullscreen?.() ?? wd().webkitExitFullscreen?.()); return; }
    const el = document.documentElement;
    await (el.requestFullscreen?.({ navigationUI: 'hide' }) ?? (el                       ).webkitRequestFullscreen?.());
    await (screen.orientation                                   )?.lock?.('portrait');
  } catch { /* refused (no gesture, or the browser said no): the page simply stays as it is */ }
}

function icon()             {
  const d = ['M4 9V4h5', 'M15 4h5v5', 'M20 15v5h-5', 'M9 20H4v-5'];
  return s('svg', { viewBox: '0 0 24 24', class: 'ico', 'aria-hidden': 'true' }, ...d.map((p) => s('path', { d: p })));
}

/** The toggle, or nothing when the app already runs from the home screen. */
export function fullButton()                      {
  if (installed()) return false;
  const how = h('div', { class: 'modal', hidden: true, onclick: (e       ) => { if (e.target === how) how.hidden = true; } },
    h('div', { class: 'sheet', role: 'dialog', 'aria-modal': 'true' },
      h('p', { class: 'sheet-title' }, t('full.title')),
      h('p', { class: 'sheet-body' }, t('full.iphone')),
      h('button', { type: 'button', class: 'pill pill-main', onclick: () => { how.hidden = true; } }, t('arc.gotIt'))));
  const btn = h('button', { type: 'button', class: 'round gear full', 'aria-label': t('full.label'), 'aria-pressed': String(isFull()),
    onclick: () => { if (canFull()) void toggle(); else how.hidden = false; } }, icon());
  const sync = ()       => {
    if (!btn.isConnected && document.readyState === 'complete' && btn.dataset.shown) { document.removeEventListener('fullscreenchange', sync); document.removeEventListener('webkitfullscreenchange', sync); return; }
    btn.dataset.shown = '1';
    btn.classList.toggle('on', isFull()); btn.setAttribute('aria-pressed', String(isFull()));
  };
  document.addEventListener('fullscreenchange', sync);
  document.addEventListener('webkitfullscreenchange', sync);
  sync();
  return h('span', { class: 'full-wrap' }, btn, how);
}
