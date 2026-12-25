// i18n core: t() with {placeholders}; English is static, zh-HK is a lazy chunk (keeps first load small).
import { en,          } from './en.js';

                                  
                    
export const LANGS                  = ['en', 'zh-HK'];
/** Languages offered to players. To add one later: write its dictionary, add it to Lang, LANGS and here. English stays as the key source and fallback. */
export const ENABLED                  = ['zh-HK'];

const dicts                                    = { en, 'zh-HK': en };
let current       = 'en';

/** Loads a language once; English is always present, so t() never shows a raw key. */
export async function setLang(lang      )                {
  if (lang === 'zh-HK' && dicts['zh-HK'] === en) dicts['zh-HK'] = (await import('./zh-HK.js')).zhHK;
  current = lang;
}
export const getLang = ()       => current;

/** Translate `key`; `{name}` placeholders are filled from params, unknown ones are left as-is. Never glue two t() results into a sentence. */
export function t(key     , params                                  = {}, lang       = current)         {
  return dicts[lang][key].replace(/\{(\w+)\}/g, (m, name        ) => (name in params ? String(params[name]) : m));
}
