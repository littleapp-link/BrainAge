// HTTPS only (D-014): where to send an http:// visit on a real domain. Pure; main.ts runs it before anything else.
import { isTestHost } from './ads.js';

/** https:// URL to redirect to, or null when already secure or on a local/test host. */
export function httpsTarget(loc                                                      )                {
  if (loc.protocol !== 'http:' || isTestHost(loc.hostname)) return null;
  return 'https:' + loc.href.slice('http:'.length);
}
