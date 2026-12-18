// Per-device data in localStorage (key prefix 'BrainAge.'). Wrapped in try/catch: storage can throw (private mode, quota).
import { ENABLED,           } from './i18n/index.js';
import { parseSave,                       } from './core/score.js';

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
let cache              = null;
export const loadSave = ()       => (cache ??= parseSave(get('save')));
export const storeSave = (save      )       => { cache = save; set('save', JSON.stringify(save)); };

export const savedLevel = ()        => { const v = get('level'); return v === '1' ? 1 : v === '2' ? 2 : 0; };
export const saveLevel = (level       )       => set('level', String(level));
export const bigText = ()          => get('big') === '1';
export const saveBigText = (on         )       => set('big', on ? '1' : '0');
