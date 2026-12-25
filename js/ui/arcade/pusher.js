// 推銀機 screen, after Coin Dozer: a 3D coin pusher with real physics (loaded only here). Tap to drop coins; coins refill over time;
// XP levels pay coins and power-ups (銀幣牆, 搖一搖, 巨型銀幣); prizes and Mystery Boxes; prize sets; 1★ = EXCHANGE coins.
import { h, mount } from '../../dom.js';
import { t,          } from '../../i18n/index.js';
import {
  COIN_VALUE, EXCHANGE, POWERS, PRIZES, PRIZE_XP, REEL, REFILL_CAP, SET_REWARD, SET_SIZE, STARTER, WALL_SECONDS,
  dropKind, held, levelOf, levelReward, nextRefill, openMystery, powersHeld, refill, setReady, spinSlot,
} from '../../core/arcade/pusher.js';
import { coinsOf, totalStars,               } from '../../core/arcade/progress.js';
import { loadProgress, storeProgress, soundOn } from '../../prefs.js';
                                           
import { burst, confetti } from './fx.js';
import { BACK, drop, FRONT, HALF_W, PUSH_H, newWorld, shower, packWorld, raiseWall, shakeField, step, unpackWorld,           } from './pusher/world.js';
import { makeView } from './pusher/scene.js';

export const PRIZE_ICON = ['🐥', '🐼', '🐱', '🐶', '🍓', '🍉', '🍑', '🍇', '🚗', '🚀', '⛵', '🚂'];
const POWER_KEY        = ['pw.wall', 'pw.shake', 'pw.giant'];
const POWER_ICON = ['🧱', '💥', 'coin']; // emoji every phone has (🫨 is too new); 'coin' = the silver CSS coin (🪙 is gold and missing on older Android)
const icon = (s        , cls        )              => (s === 'coin' ? h('span', { class: `dz-coin ${cls}-coin`, 'aria-hidden': 'true' }) : h('span', { class: cls, 'aria-hidden': 'true' }, s));
const DROP_GAP = 0.8; // seconds between coins: owner found faster too frantic (D-048); taps in the gap are queued, never lost

const pusher             = (kit) => {
  let p           = loadProgress();
  if (!p.pusher) p = { ...p, cin: (p.cin ?? 0) + STARTER, rf: Date.now(), pusher: { best: 0, level: 1, plays: 1, stars: 0 } };
  { const r = refill(coinsOf(p), p.rf, Date.now()); p = { ...p, cin: (p.cin ?? 0) + r.add, rf: r.last }; } // coins that refilled while away
  storeProgress(p);
  const saved = kit.run.load((v)                => unpackWorld(v) !== null);
  const m = (saved && unpackWorld(saved)) || newWorld();
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- screen: canvas with a HUD on top, power-ups and buttons below
  const canvas = h('canvas', { class: 'dozer-canvas', role: 'button', tabindex: '0', 'aria-label': t('pz.tapHint') })                     ;
  const lvBadge = h('b', { class: 'dz-lv' }), xpBar = h('i', { class: 'dz-xpfill' }), coinsEl = h('b', { class: 'dz-coins' }), refillEl = h('small', { class: 'dz-refill' });
  const fx = h('div', { class: 'dz-fx', 'aria-hidden': 'true' }); // +1s are not read out one by one; banners and hints are
  const banner = h('div', { 'aria-live': 'polite', class: 'dz-banner', hidden: true });
  const hud = h('div', { class: 'dz-hud' },
    h('div', { class: 'dz-level' }, lvBadge, h('span', { class: 'dz-xp' }, xpBar)),
    h('div', { class: 'dz-purse' }, h('span', { class: 'dz-row' }, h('span', { class: 'dz-coin', 'aria-hidden': 'true' }), coinsEl), refillEl));
  const aim = h('div', { class: 'dz-aim', 'aria-hidden': 'true' }, h('span', { class: 'dz-coin' }), h('i', {}, '▼'));
  const tapHint = h('div', { class: 'dz-tap' }, t('pz.tapHint'));
  if (coinsOf(p) < 1) tapHint.hidden = true; // nothing to drop: the empty-purse card speaks instead
  const setReel = (el             , i        )       => { mount(el, i === 0 ? h('span', { class: 'dz-coin dz-reel-coin' }) : document.createTextNode(REEL[i] )); }; // 0 = the silver coin
  const reels = [0, 1, 2].map(() => { const el = h('span', { class: 'dz-reel' }); setReel(el, 0); return el; });
  const slot = h('div', { class: 'dz-slot', hidden: true, role: 'img', 'aria-label': t('pz.slotLabel') }, ...reels);
  const note = h('div', { class: 'dz-note', hidden: true, 'aria-live': 'polite' }); // small hints sit low, over the tray, never over the coins
  const flash = h('div', { class: 'dz-flash', 'aria-hidden': 'true' });
  const wrap = h('div', { class: 'dozer' }, canvas, hud, aim, slot, flash, fx, banner, tapHint, note);
  const view = makeView(canvas);

  const pin = ()           => p.pz ?? new Array        (PRIZES).fill(0);
  const claimed = ()           => p.sc ?? [0, 0, 0];
  const powers = ()           => powersHeld(p.pi, p.po);
  const add = (k             , i        , n = 1)       => { const a = [...(p[k] ?? new Array        (k === 'pi' ? POWERS : PRIZES).fill(0))]; a[i]  += n; p = { ...p, [k]: a }; };
  const keep = ()       => { if (!kit.alive()) return; storeProgress(p); kit.run.save(packWorld(m)); }; // never from a late timer after leaving: it would overwrite newer progress // purse and machine saved together: no double pay after a reload

  // ---- feedback: floating +n at the front edge, a big banner for big moments, clinks
  let lastClink = 0;
  const clink = (big = false)       => {
    if (!soundOn()) return;
    const now = performance.now();
    if (now - lastClink < 45) return;
    lastClink = now;
    kit.sound(big ? 'cheer' : 'clink');
  };
  const float = (x        , text        , big = false)       => {
    const [sx, sy] = view.toScreen(x, 0.3, FRONT);
    const el = h('span', { class: `dz-float${big ? ' big' : ''}`, style: `left:${sx}px;top:${sy}px` }, text);
    fx.append(el);
    setTimeout(() => el.remove(), 1100);
    // sparks where it fell (at most one burst per 120 ms when a heap comes over), a gold glow for big ones
    const now = performance.now();
    if (big || now - lastSpark > 120) {
      lastSpark = now;
      const r = canvas.getBoundingClientRect();
      burst([r.left + sx, r.top + sy], big ? 16 : 6);
    }
    if (big && !calm) { flash.classList.remove('on'); void flash.offsetWidth; flash.classList.add('on'); }
  };
  let lastSpark = 0;
  // a run of coins coming over adds up into one big total in the middle (「+7！」)
  let combo = 0, comboCoins = 0, comboTimer = 0;
  const comboAdd = (v        )       => {
    combo += v; comboCoins++;
    clearTimeout(comboTimer);
    comboTimer = window.setTimeout(() => {
      if (comboCoins >= 3 && !banner.hidden) kit.sound('cheer'); // a banner is up: cheer, but don't stack a second big text on it
      else if (comboCoins >= 3) { if (!note.hidden) { const text = note.textContent ?? ''; note.hidden = true; setTimeout(() => hint(text), 1500); } const el = h('span', { class: 'dz-combo' }, t('pz.combo', { n: combo })); fx.append(el); setTimeout(() => el.remove(), 1400); kit.sound('cheer'); }
      combo = 0; comboCoins = 0;
    }, 700);
    if (!soundOn() && localStorage.getItem('BrainAge.pz.hint') !== '1') { localStorage.setItem('BrainAge.pz.hint', '1'); setTimeout(() => hint(t('pz.soundHint')), 1200); } // after the first win, not over the first move
  };
  let hintTimer = 0, parked = '';
  const hint = (text        , tries = 0)       => {
    // one message at a time: wait while a banner or a combo total is up (a few tries, then show anyway)
    if (tries < 6 && (!banner.hidden || fx.querySelector('.dz-combo'))) { setTimeout(() => hint(text, tries + 1), 1200); return; }
    note.textContent = text; note.hidden = false;
    clearTimeout(hintTimer);
    hintTimer = window.setTimeout(() => { note.hidden = true; }, 4500);
  };
  const icon2 = (s        )              => icon(s, 'dz-banner-icon');
  let bannerTimer = 0;
  const queue                                     = [];
  // one banner at a time: a level-up never wipes the prize or box you just won; they follow each other
  const show = (title        , line        , icon = '', ms = 2200)       => {
    if (!banner.hidden) { if (queue.length < 4) queue.push([title, line, icon, ms]); return; }
    mount(banner, ...[icon ? icon2(icon) : null, h('b', {}, title), line ? h('small', {}, line) : null].filter((n)                   => n !== null));
    if (!note.hidden) { parked = note.textContent ?? ''; note.hidden = true; } // one message at a time: the banner wins, the hint comes back after
    banner.hidden = false; tapHint.hidden = true;
    banner.classList.remove('pop'); void banner.offsetWidth; banner.classList.add('pop');
    clearTimeout(bannerTimer);
    bannerTimer = window.setTimeout(() => {
      banner.hidden = true;
      const next = queue.shift();
      if (next) setTimeout(() => show(...next), 150);
      else if (parked) { const text = parked; parked = ''; setTimeout(() => hint(text), 400); }
    }, ms);
  };
  // a coin lost in a side hole says so, once a second at most
  let lastLost = -1e9;
  const lostAt = (x        , z        )       => {
    const now = performance.now();
    if (now - lastLost < 1000 || !banner.hidden) return;
    lastLost = now;
    const [sx, sy] = view.toScreen(Math.sign(x) * (HALF_W - 0.2), 0.2, Math.min(z, FRONT - 0.3));
    const cx = Math.max(64, Math.min(canvas.clientWidth - 64, sx)); // keep the words on screen
    const el = h('span', { class: 'dz-float lost', style: `left:${cx}px;top:${sy}px` }, t('pz.lost'));
    fx.append(el);
    setTimeout(() => el.remove(), 1100);
  };

  // ---- power-ups and buttons
  let giantArmed = false, nextDrop = 0, clock = 0, wonVisit = 0;
  const powerBtns = [0, 1, 2].map((i) => h('button', { type: 'button', class: 'pill dz-power', onclick: () => usePower(i) }));
  let askAt = 0, lastShake = -1e9;
  const swap = h('button', { type: 'button', class: 'pill dz-small', onclick: () => {
    if (totalStars(p) < 1) { kit.toast(t('pusher.noStars')); return; }
    if (swap.dataset.ask !== '1') { swap.dataset.ask = '1'; askAt = performance.now(); swap.classList.add('ask'); swap.textContent = t('pusher.swapAsk'); setTimeout(() => { delete swap.dataset.ask; swap.classList.remove('ask'); hudUpdate(); }, 3000); return; }
    if (performance.now() - askAt < 400) return; // a double tap doesn't spend the star by accident
    delete swap.dataset.ask; swap.classList.remove('ask');
    p = { ...p, spent: (p.spent ?? 0) + 1, cin: (p.cin ?? 0) + EXCHANGE };
    keep(); hudUpdate(); clink(true); burst(swap, 12); kit.toast(t('pusher.swapped', { n: EXCHANGE }));
  } });
  const bag = h('button', { type: 'button', class: 'pill dz-small', onclick: () => { drawSets(); sets.hidden = false; } });
  function usePower(i        )       {
    if (!(i === 2 && giantArmed) && powers()[i]  < 1) { kit.toast(t('pz.noPower', { power: t(POWER_KEY[i] ) })); return; }
    if (i === 2) { giantArmed = !giantArmed; hudUpdate(); if (giantArmed) kit.toast(t('pz.giantArmed')); return; } // used when it drops
    if (i === 0 && m.wall > 0) { kit.toast(t('pz.wallStill', { n: Math.ceil(m.wall) })); return; } // already up: don't spend another
    if (i === 1 && performance.now() - lastShake < 1500) return; // a quick second tap doesn't waste a shake
    if (i === 1) lastShake = performance.now();
    const po = [...(p.po ?? [0, 0, 0])]; po[i] ++; p = { ...p, po };
    if (i === 0) { raiseWall(m, WALL_SECONDS); show(t('pw.wall'), t('pz.wallOn', { n: WALL_SECONDS }), POWER_ICON[0]); }
    else { shakeField(m); if (!calm) { wrap.classList.remove('jolt'); void wrap.offsetWidth; wrap.classList.add('jolt'); } }
    keep(); hudUpdate(); clink();
  }
  const setsBody = h('div', { class: 'pz-sets' });
  const sets = h('div', { class: 'modal', hidden: true, role: 'dialog', 'aria-modal': 'true', 'aria-label': t('pusher.sets'), onclick: (e       ) => { if (e.target === sets) sets.hidden = true; } },
    h('div', { class: 'sheet pz-sheet' }, h('div', { class: 'pz-scroll' },
      h('p', { class: 'sheet-title' }, t('pusher.sets')), h('p', { class: 'sheet-body' }, t('pz.setsHow', { n: SET_REWARD })), setsBody),
      h('button', { type: 'button', class: 'pill', onclick: () => { sets.hidden = true; } }, t('arc.gotIt'))));
  function drawSets()       {
    const have = held(pin(), claimed());
    mount(setsBody, ...[0, 1, 2].map((s) => h('div', { class: 'pz-set' },
      h('b', {}, t(`pusher.set${s}`       )),
      h('div', { class: 'pz-items' }, ...Array.from({ length: SET_SIZE }, (_, k) => {
        const i = s * SET_SIZE + k;
        return h('span', { class: `pz-item${have[i]  > 0 ? ' got' : ''}` }, h('span', { class: 'pz-icon' }, PRIZE_ICON[i] ), h('small', {}, `×${have[i]}`));
      })),
      setReady(pin(), claimed(), s)
        ? h('button', { type: 'button', class: 'pill pill-main', onclick: () => {
          const sc = [...claimed()]; sc[s] ++;
          p = { ...p, sc, cin: (p.cin ?? 0) + SET_REWARD };
          for (let i = 0; i < POWERS; i++) add('pi', i);
          keep(); hudUpdate(); drawSets(); kit.sound('cheer'); confetti(); kit.toast(t('pz.setDone', { n: SET_REWARD }));
        } }, t('pz.claim', { n: SET_REWARD }))
        : h('small', { class: 'muted' }, t('pusher.setNeed')))));
  }
  kit.tools(h('div', { class: 'dz-tools' }, ...powerBtns, swap, bag));

  function hudUpdate()       {
    const c = coinsOf(p), lv = levelOf(p.xp ?? 0), pw = powers();
    coinsEl.textContent = String(c);
    coinsEl.classList.toggle('low', c < 5);
    lvBadge.textContent = t('pz.level', { n: lv.level });
    xpBar.style.width = `${Math.round((lv.into / lv.need) * 100)}%`;
    pw.forEach((n, i) => {
      const b = powerBtns[i] ;
      mount(b, icon(POWER_ICON[i] , 'dz-picon'), h('span', {}, t(POWER_KEY[i] )), h('b', { class: 'dz-count' }, `×${n}`));
      b.classList.toggle('none', n < 1);
      b.classList.toggle('armed', i === 2 && giantArmed);
      b.setAttribute('aria-pressed', String(i === 2 && giantArmed));
    });
    if (swap.dataset.ask !== '1') swap.textContent = t('pusher.swap', { n: EXCHANGE });
    swap.classList.toggle('none', totalStars(p) < 1); // dimmed but tappable, so it can say why
    swap.classList.toggle('urge', coinsOf(p) < 1 && totalStars(p) > 0); // out of coins with stars to swap: point at the way on
    const ready = [0, 1, 2].some((s) => setReady(pin(), claimed(), s));
    bag.textContent = ready ? t('pusher.bagReady') : t('pusher.bag', { n: held(pin(), claimed()).filter((n) => n > 0).length, all: PRIZES });
    bag.classList.toggle('ready', ready);
    purseState();
    refillTick();
  }
  /** Everything that depends on having coins: low-coin colour, the drop marker, the star-swap nudge. */
  function purseState()       {
    const c = coinsOf(p);
    coinsEl.classList.toggle('low', c < 5);
    aim.hidden = c < 1; // nothing to drop: no marker inviting a tap
    swap.classList.toggle('urge', c < 1 && totalStars(p) > 0);
  }
  function refillTick()       {
    const now = Date.now(), r = refill(coinsOf(p), p.rf, now);
    if (r.add > 0) { p = { ...p, cin: (p.cin ?? 0) + r.add, rf: r.last }; storeProgress(p); coinsEl.textContent = String(coinsOf(p)); purseState(); }
    else if (r.last !== p.rf) p = { ...p, rf: r.last };
    const ms = nextRefill(coinsOf(p), p.rf ?? now, now), s = Math.ceil(ms / 1000);
    refillEl.textContent = coinsOf(p) >= REFILL_CAP ? '' : t('pz.refill', { t: `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` });
  }
  const refillTimer = window.setInterval(() => { if (!kit.alive()) clearInterval(refillTimer); else refillTick(); }, 1000);

  // ---- dropping: tap anywhere on the machine; the coin falls from the chute above that spot
  let pending                                  = null, aimX = 0, lastBroke = -1e9;
  const put = (px        , py        )       => {
    if (clock < nextDrop) { pending = { x: px, y: py }; return; } // a tap during the chute's gap drops right after it, never lost
    if (coinsOf(p) < 1) { // stop the hold, say it once, and say it long enough to read
      holding = null; pending = null;
      const now = performance.now();
      if (now - lastBroke > 4000) {
        lastBroke = now; kit.sound('wrong');
        show(t('pz.broke'), t(totalStars(p) > 0 ? 'pz.noCoinsStars' : 'pz.noCoins'), '', 4000); // no icon: a short card that clears the coin count and refill timer
      }
      return;
    }
    nextDrop = clock + DROP_GAP;
    p = { ...p, cout: (p.cout ?? 0) + 1 };
    const x = view.dropX(px, py);
    aimX = x; tapHint.hidden = true;
    if (localStorage.getItem('BrainAge.pz.luckyHint') !== '1') { localStorage.setItem('BrainAge.pz.luckyHint', '1'); setTimeout(() => hint(t('pz.luckyHint')), 1500); } // explain the cup once
    if (giantArmed) {
      giantArmed = false;
      const po = [...(p.po ?? [0, 0, 0])]; po[2] ++; p = { ...p, po };
      drop(m, x, 'giant'); show(t('pw.giant'), t('pz.giantGo'), POWER_ICON[2]);
    } else {
      const kind = dropKind(Math.random);
      drop(m, x, kind        , kind === 'prize' ? Math.floor(Math.random() * PRIZES) : 0);
    }
    keep(); hudUpdate(); clink();
  };
  let holding                                  = null;
  canvas.addEventListener('keydown', (e) => { // Enter or Space drops a coin where the marker points
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    const [ax] = view.toScreen(aimX * HALF_W, PUSH_H, BACK + 1);
    put(ax, canvas.clientHeight * 0.3);
  });
  canvas.addEventListener('pointerdown', (e) => {
    const r = canvas.getBoundingClientRect();
    holding = { x: e.clientX - r.left, y: e.clientY - r.top };
    const rip = h('span', { class: `dz-ripple${clock < nextDrop ? ' wait' : ''}`, style: `left:${holding.x}px;top:${holding.y}px` }); // every tap answers where the finger is
    fx.append(rip); setTimeout(() => rip.remove(), 500);
    put(holding.x, holding.y);
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    aimX = view.dropX(x, y); // the chute marker follows the finger (or mouse)
    if (holding) holding = { x, y };
  });
  const stop = ()       => { holding = null; };
  canvas.addEventListener('pointerup', stop);
  canvas.addEventListener('pointercancel', stop);

  // ---- 幸運拉霸: the result is decided and saved when the coin falls in; the reels then show it (spins queue, each about 1.6 s)
  const spins                                = [];
  const prizeOf = new Map                                     ();
  let spinning = false;
  const lucky = ()       => {
    const r = spinSlot(Math.random);
    if (r.win.kind === 'power') add('pi', r.win.power);
    if (r.win.kind === 'prize') { const i = Math.floor(Math.random() * PRIZES); add('pz', i); prizeOf.set(r, i); }
    // coins go into the machine now, high above it, and saved with it: they fall into view about when the reels stop, and leaving mid-spin loses nothing
    if (r.win.kind === 'shower' || r.win.kind === 'jackpot') shower(m, r.win.n, Math.random, 12);
    if (r.win.kind === 'jackpot') drop(m, 0, 'giant', 0, Math.random, 14);
    keep(); hudUpdate();
    view.luckyFlash(); kit.sound('pop');
    if (spins.length >= 4) { pay(r); return; } // a long queue pays at once rather than making the player wait
    spins.push(r);
    if (!spinning) nextSpin();
  };
  const pay = (r                             )       => { // the reels have stopped: say what was won (everything was added and saved at the catch)
    const w = r.win;
    if (w.kind === 'shower') { show(t('pz.slotShowerTitle'), t('pz.slotShower', { n: w.n }), 'coin', 1400); clink(true); }
    else if (w.kind === 'jackpot') { show(t('pz.slotJackpot'), t('pz.slotJackpotLine', { n: w.n }), '💎', 3000); kit.sound('cheer'); if (!calm) confetti(); }
    else if (w.kind === 'power') { show(t('pz.slotPower', { power: t(POWER_KEY[w.power] ) }), '', POWER_ICON[w.power]); kit.sound('cheer'); }
    else if (w.kind === 'prize') { show(t('pz.slotPrize'), '', PRIZE_ICON[prizeOf.get(r) ?? 0]); prizeOf.delete(r); kit.sound('cheer'); }
  };
  const nextSpin = ()       => {
    const r = spins.shift();
    if (!kit.alive()) return; // left the screen: stop (what the spins won was saved or is a small loss, never a gain)
    if (!r) { spinning = false; setTimeout(() => { if (!spinning) { slot.hidden = true; wrap.classList.remove('spinning'); } }, 900); return; }
    spinning = true; slot.hidden = false; wrap.classList.add('spinning'); slot.classList.remove('win');
    let tick = 0;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches; // no flicker: reels just show their results in turn
    const timer = window.setInterval(() => { if (still) return; tick++; reels.forEach((el, i) => { if (!el.dataset.stop) setReel(el, (tick + i) % REEL.length); }); }, 70);
    reels.forEach((el) => delete el.dataset.stop);
    reels.forEach((el, i) => setTimeout(() => { el.dataset.stop = '1'; setReel(el, r.reels[i] ); el.classList.remove('stop'); void el.offsetWidth; el.classList.add('stop'); clink(); }, 500 + i * 350));
    setTimeout(() => {
      clearInterval(timer);
      if (!kit.alive()) return;
      if (r.win.kind !== 'none') slot.classList.add('win');
      pay(r);
      setTimeout(nextSpin, 600);
    }, 500 + 2 * 350 + 150);
  };

  // ---- what comes over the edge
  function collect(won                                )       {
    if (!won.length) return;
    const before = levelOf(p.xp ?? 0).level;
    for (const w of won) {
      const x = w.body.position.x;
      if (w.kind === 'prize') {
        add('pz', w.prize); p = { ...p, xp: (p.xp ?? 0) + PRIZE_XP };
        show(t('pusher.newPrize'), '', PRIZE_ICON[w.prize]); clink(true); float(x, PRIZE_ICON[w.prize] , true);
      } else if (w.kind === 'mystery') {
        const o = openMystery(Math.random);
        p = { ...p, xp: (p.xp ?? 0) + PRIZE_XP };
        if (o.kind === 'coins') { p = { ...p, cin: (p.cin ?? 0) + o.n }; show(t('pz.mystery'), t('pz.mysteryCoins', { n: o.n }), '🎁'); }
        else if (o.kind === 'power') { add('pi', o.power); show(t('pz.mystery'), t('pz.mysteryPower', { power: t(POWER_KEY[o.power] ) }), POWER_ICON[o.power]); }
        else { const i = Math.floor(Math.random() * PRIZES); add('pz', i); show(t('pz.mystery'), t('pz.mysteryPrize'), PRIZE_ICON[i]); }
        clink(true); float(x, '🎁', true);
      } else {
        const v = COIN_VALUE[w.kind                               ];
        p = { ...p, cin: (p.cin ?? 0) + v, xp: (p.xp ?? 0) + v };
        wonVisit += v;
        float(x, `+${v}`, v > 1); clink(v > 1);
        comboAdd(v);
      }
    }
    const after = levelOf(p.xp ?? 0).level;
    for (let lv = before + 1; lv <= after; lv++) { // each new level pays coins and a power-up
      const r = levelReward(lv);
      p = { ...p, cin: (p.cin ?? 0) + r.coins };
      add('pi', r.power);
      show(t('pz.levelUp', { n: lv }), t('pz.levelGift', { c: r.coins, power: t(POWER_KEY[r.power] ) }), '⭐');
      kit.sound('cheer'); if (!calm) confetti();
    }
    if (wonVisit > (p.pusher?.best ?? 0)) p = { ...p, pusher: { ...(p.pusher ?? { level: 1, plays: 1, stars: 0, best: 0 }), best: wonVisit } };
    keep(); hudUpdate();
  }

  // ---- loop
  // the machine takes all the height between the header and the tool buttons (never squat, never a thin tower)
  const fit = ()       => {
    const w = wrap.clientWidth || 360, tools = document.querySelector('.g-tools')?.getBoundingClientRect().height ?? 150;
    const room = window.innerHeight - wrap.getBoundingClientRect().top - tools - 12;
    const hgt = Math.round(Math.max(w * 1.15, Math.min(w * 1.42, room)));
    let fitH = hgt;
    canvas.style.height = `${fitH}px`;
    const bar = document.querySelector('.g-tools'), over = bar ? Math.ceil(bar.getBoundingClientRect().bottom + 8 - window.innerHeight) : 0; // margins the sum above misses: never cut the buttons
    if (over > 0) { fitH = Math.max(Math.round(w * 1.05), fitH - over - 2); canvas.style.height = `${fitH}px`; }
    view.resize(w, fitH);
  };
  const ro = new ResizeObserver(fit);
  ro.observe(wrap);
  window.addEventListener('resize', fit);
  let last = performance.now(), saveT = 0, slowAvg = 1 / 60, frames = 0, quality = Math.min(2, devicePixelRatio || 1);
  const frame = (now        )       => {
    if (!kit.alive()) { ro.disconnect(); window.removeEventListener('resize', fit); view.dispose(); return; }
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    // a slow phone draws fewer pixels rather than running the machine in slow motion
    slowAvg = slowAvg * 0.95 + dt * 0.05;
    if (++frames % 120 === 0 && slowAvg > 1 / 30 && quality > 0.75) { quality = quality > 1.25 ? 1 : 0.75; view.renderer.setPixelRatio(quality); fit(); }
    if (!kit.paused() && sets.hidden) {
      clock += dt;
      const q = holding ?? pending;
      if (q && clock >= nextDrop) { pending = null; put(q.x, q.y); }
      const ev = step(m, dt);
      collect(ev.won);
      for (const l of ev.lost) if (l.body.position.z > -1) lostAt(l.body.position.x, l.body.position.z);
      for (const _ of ev.lucky) lucky();
      if ((saveT += dt) > 3) { saveT = 0; keep(); }
    }
    view.draw(m);
    const [ax, ay] = view.toScreen(Math.max(-HALF_W + 0.55, Math.min(HALF_W - 0.55, aimX * HALF_W)), PUSH_H + 0.5, BACK + 1.8); // just in front of the pocket: clear of the sign and the 「幸運」 tag // where the next coin falls
    aim.style.transform = `translate(${ax}px, ${ay}px)`;
    aim.classList.toggle('wait', clock < nextDrop); // the chute is reloading: a tap now drops when it is ready
    requestAnimationFrame(frame);
  };
  hudUpdate();
  requestAnimationFrame((n) => { last = n; fit(); frame(n); });
  return h('div', { class: 'pusher-wrap' }, wrap, sets);
};
export default pusher;
