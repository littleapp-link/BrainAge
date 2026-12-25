// 轉移存檔: show this device's save as a QR link and a code to copy or share; take a code (typed, pasted or from a scanned link) and merge it in.
import { h, mount } from '../dom.js';
import { t } from '../i18n/index.js';
import { href } from '../core/route.js';
import { qrEncode } from '../core/qr.js';
import { mergeSave, packSave, unpackSave } from '../core/save.js';
import { coinsOf, totalStars,               } from '../core/arcade/progress.js';
import { ARCADE, SPECIAL } from '../core/arcade/registry.js';
import { loadProgress, storeProgress } from '../prefs.js';
import { s } from './svg.js';

/** The QR code as one SVG path (dark modules), with the standard 4-module quiet zone. */
function qrSvg(text        )             {
  const m = qrEncode(new TextEncoder().encode(text)), n = m.length + 8;
  let d = '';
  m.forEach((row, y) => row.forEach((dark, x) => { if (dark) d += `M${x + 4} ${y + 4}h1v1h-1z`; }));
  return s('svg', { viewBox: `0 0 ${n} ${n}`, class: 'qr', role: 'img', 'aria-label': t('save.qrLabel'), 'shape-rendering': 'crispEdges' },
    s('rect', { width: n, height: n, fill: '#fff' }), s('path', { d, fill: '#000' }));
}

const summary = (p          )         =>
  t('save.summary', { s: totalStars(p), c: coinsOf(p), g: ARCADE.filter((id) => !SPECIAL.has(id) && (p[id]?.plays ?? 0) > 0).length });

/** Ask before merging a code in; shows what the code holds. */
function confirmView(come          , box             )              {
  return h('div', { class: 'card save-card' },
    h('h2', {}, t('save.found')),
    h('p', { class: 'save-sum' }, summary(come)),
    h('p', { class: 'muted' }, t('save.mergeNote')),
    h('button', { type: 'button', class: 'pill pill-main', onclick: () => {
      const merged = mergeSave(loadProgress(), come);
      storeProgress(merged);
      mount(box, h('div', { class: 'card save-card' }, h('h2', {}, t('save.done')), h('p', { class: 'save-sum' }, summary(merged)),
        h('a', { class: 'pill pill-main', href: href('home') }, t('arc.lobby'))));
    } }, t('save.merge')));
}

export function transferScreen(code         )              {
  const box = h('div', { class: 'save-box' });
  const back = h('header', { class: 'g-top' },
    h('a', { class: 'round', href: href('home'), 'aria-label': t('arc.back') }, '‹'),
    h('div', { class: 'g-title' }, h('span', {}, t('save.title'))), h('span', { class: 'round-spacer' }));
  if (code !== undefined) {
    const come = unpackSave(code);
    mount(box, come ? confirmView(come, box) : h('div', { class: 'card save-card' }, h('h2', {}, t('save.bad')), h('a', { class: 'pill', href: href('transfer') }, t('save.title'))));
    return h('main', { class: 'transfer' }, back, box);
  }

  const mine = packSave(loadProgress());
  const link = `${location.origin}${location.pathname}${href('import', mine)}`;
  const msg = h('p', { class: 'save-msg', 'aria-live': 'polite' });
  const say = (k                         )       => { msg.textContent = t(k); };
  const field = h('textarea', { class: 'save-code', rows: 3, 'aria-label': t('save.pasteLabel'), placeholder: t('save.pasteHint'), spellcheck: 'false', autocapitalize: 'off' })                       ;
  const share = typeof navigator.share === 'function'
    ? h('button', { type: 'button', class: 'pill', onclick: () => { void navigator.share({ title: t('save.title'), url: link }).catch(() => undefined); } }, t('save.share'))
    : false;
  mount(box,
    h('section', { class: 'card save-card' },
      h('h2', {}, t('save.sendTitle')),
      h('p', { class: 'muted' }, t('save.sendHow')),
      qrSvg(link),
      h('p', { class: 'save-sum' }, summary(loadProgress())),
      h('code', { class: 'save-mine' }, mine),
      h('div', { class: 'save-row' },
        h('button', { type: 'button', class: 'pill pill-main', onclick: () => {
          void navigator.clipboard?.writeText(mine).then(() => say('save.copied'), () => say('save.copyFail'));
        } }, t('save.copy')), share),
      msg),
    h('section', { class: 'card save-card' },
      h('h2', {}, t('save.getTitle')),
      h('p', { class: 'muted' }, t('save.getHow')),
      field,
      h('button', { type: 'button', class: 'pill pill-main', onclick: () => {
        const come = unpackSave(field.value);
        if (!come) { field.setCustomValidity(t('save.bad')); field.reportValidity(); field.setCustomValidity(''); return; }
        mount(box, confirmView(come, box));
      } }, t('save.read'))),
    h('p', { class: 'muted save-privacy' }, t('save.privacy')));
  return h('main', { class: 'transfer' }, back, box);
}
