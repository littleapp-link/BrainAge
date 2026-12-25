// Per-device data in localStorage (key prefix 'BrainAge.'). Wrapped in try/catch: storage can throw (private mode, quota).
import { ENABLED,           } from './i18n/index.js';

const KEY = 'BrainAge.';
const get = (k        )                => { try { return localStorage.getItem(KEY + k); } catch { return null; } };
const set = (k        , v        )       => { try { localStorage.setItem(KEY + k, v); } catch { /* ignore */ } };

/** Saved language, else browser language (zh-* -> zh-HK), else English. */
export function savedLang()       {
  const l = get('lang');
  if (ENABLED.length === 1) return ENABLED[0] ;
  if (l === 'en' || l === 'zh-HK') return l;
  return /^zh/i.test(navigator.language) ? 'zh-HK' : 'en';
}
export const saveLang = (lang      )       => set('lang', lang);

// The copy in memory keeps scores working for this visit even when storage is blocked.
import { parseProgress,               } from './core/arcade/progress.js';
let progress                  = null;
export const loadProgress = ()           => (progress ??= parseProgress(get('arcade')));
export const storeProgress = (p          )       => { progress = p; set('arcade', JSON.stringify(p)); };

export const musicOn = ()          => get('music') === '1'; // off until the player turns it on
export const saveMusic = (on         )       => set('music', on ? '1' : '0');
/** An unfinished run of an endless game, so leaving or reloading does not lose it. */
export const loadRun = (id        )          => { try { return JSON.parse(get(`run:${id}`) ?? 'null'); } catch { return null; } };
export const saveRun = (id        , state         )       => set(`run:${id}`, JSON.stringify(state));
export const clearRun = (id        )       => { try { localStorage.removeItem(`BrainAge.run:${id}`); } catch { /* ignore */ } };
export const soundOn = ()          => get('sound') === '1'; // off until the player turns it on (owner, 2026-12-25)
export const saveSound = (on         )       => set('sound', on ? '1' : '0');
