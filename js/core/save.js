// Save transfer: progress packed into a short code (for typing, copying or a QR link) and merged into another device's progress. Pure.
import { parseProgress,                                  } from './arcade/progress.js';
                                                     

/** Fixed game order inside a code. Never reorder or remove; only append new games. */
export const SAVE_ORDER                      = ['water', 'g2048', 'chain', 'popstar', 'bricks', 'merge1', 'triple', 'hexdice', 'legend', 'shoot',
  'sudoku', 'klotski', 'link', 'hexnum', 'swipe1', 'fall', 'blocks8', 'hexclear', 'hexfill', 'nono', 'onestroke', 'links', 'rotate', 'ballz',
  'snake', 'helix', 'rapid', 'slicer', 'slices', 'pusher'];
const FORMAT = 4; // 3 added 推銀機 prizes, 4 adds XP and power-ups; 2 and 3 are still read
const MAX = 2 ** 40; // ignore absurd numbers

function varint(out          , n        )       {
  let v = Math.max(0, Math.min(MAX, Math.floor(n)));
  while (v >= 128) { out.push((v % 128) | 128); v = Math.floor(v / 128); }
  out.push(v);
}
const check = (bytes          )                   => {
  let a = 1, b = 0; // Adler-style: catches typos and swapped characters
  for (const x of bytes) { a = (a + x) % 251; b = (b + a) % 251; }
  return [a, b];
};
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

/** Progress as a short URL-safe code. */
export function packSave(p          )         {
  const bytes = [FORMAT];
  const games = SAVE_ORDER.map((id, i) => [i, p[id]]         ).filter(([, g]) => g);
  varint(bytes, games.length);
  for (const [i, g] of games) {
    const x = g                ;
    varint(bytes, i); varint(bytes, x.best); varint(bytes, x.level); varint(bytes, x.plays); varint(bytes, x.stars); varint(bytes, (x.eb ?? -1) + 1);
  }
  varint(bytes, p.cin ?? 0); varint(bytes, p.cout ?? 0); varint(bytes, p.spent ?? 0); varint(bytes, (p.dailyDone ?? -1) + 1);
  for (let i = 0; i < 12; i++) varint(bytes, p.pz?.[i] ?? 0);
  for (let i = 0; i < 3; i++) varint(bytes, p.sc?.[i] ?? 0);
  varint(bytes, p.xp ?? 0);
  for (let i = 0; i < 3; i++) varint(bytes, p.pi?.[i] ?? 0);
  for (let i = 0; i < 3; i++) varint(bytes, p.po?.[i] ?? 0);
  bytes.push(...check(bytes));
  let s = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const n = (bytes[i]  << 16) | ((bytes[i + 1] ?? 0) << 8) | (bytes[i + 2] ?? 0), k = Math.min(3, bytes.length - i);
    s += B64[n >> 18]  + B64[(n >> 12) & 63]  + (k > 1 ? B64[(n >> 6) & 63]  : '') + (k > 2 ? B64[n & 63]  : '');
  }
  return s;
}

/** A code back into progress, or null if it is mistyped, cut short or from a newer app. Spaces and line breaks are ignored. */
export function unpackSave(code        )                  {
  const s = code.replace(/\s+/g, '').replace(/^.*#\/import\//, '');
  if (!/^[A-Za-z0-9_-]{4,}$/.test(s)) return null;
  const bytes           = [];
  for (let i = 0; i < s.length; i += 4) {
    const c = s.slice(i, i + 4), n = [...c].reduce((a, ch, k) => a | (B64.indexOf(ch) << (18 - 6 * k)), 0);
    bytes.push((n >> 16) & 255);
    if (c.length > 2) bytes.push((n >> 8) & 255);
    if (c.length > 3) bytes.push(n & 255);
  }
  if (bytes.length < 3) return null;
  const body = bytes.slice(0, -2), [a, b] = check(body);
  if (bytes.at(-2) !== a || bytes.at(-1) !== b || (body[0]  < 2 || body[0]  > FORMAT)) return null;
  let at = 1;
  const read = ()         => {
    let v = 0, mul = 1;
    for (;;) {
      if (at >= body.length || mul > MAX) throw new Error('short');
      const x = body[at++] ; v += (x & 127) * mul;
      if (x < 128) return v;
      mul *= 128;
    }
  };
  try {
    const raw                          = {};
    for (let n = read(); n > 0; n--) {
      const id = SAVE_ORDER[read()], g = { best: read(), level: read(), plays: read(), stars: read() }                , eb = read();
      if (eb > 0) g.eb = eb - 1;
      if (id) raw[id] = g;
    }
    raw.cin = read(); raw.cout = read(); raw.spent = read();
    const d = read();
    if (d > 0) raw.dailyDone = d - 1;
    if (body[0]  >= 3) { raw.pz = Array.from({ length: 12 }, read); raw.sc = Array.from({ length: 3 }, read); }
    if (body[0]  >= 4) { raw.xp = read(); raw.pi = Array.from({ length: 3 }, read); raw.po = Array.from({ length: 3 }, read); }
    if (at !== body.length) return null;
    return parseProgress(JSON.stringify(raw)); // the same checks as a local save
  } catch { return null; }
}

/** Two saves into one, keeping the better of each number, so a transfer never loses anything on either device. */
export function mergeSave(here          , come          )           {
  const out           = { ...here };
  for (const id of SAVE_ORDER) {
    const a = here[id], b = come[id];
    if (!b) continue;
    const g               = a
      ? { best: Math.max(a.best, b.best), level: Math.max(a.level, b.level), plays: Math.max(a.plays, b.plays), stars: Math.max(a.stars, b.stars) }
      : { ...b };
    const eb = Math.max(a?.eb ?? -1, b.eb ?? -1);
    if (eb >= 0) g.eb = eb;
    out[id] = g;
  }
  // Coin and star totals only ever grow, so the larger of each is right on both devices and a stale code changes nothing.
  for (const k of ['pz', 'sc', 'pi', 'po']         ) {
    const a = here[k], b = come[k];
    if (a || b) out[k] = (a ?? b) .map((_, i) => Math.max(a?.[i] ?? 0, b?.[i] ?? 0));
  }
  for (const k of ['cin', 'cout', 'spent', 'dailyDone', 'xp']         ) {
    const v = Math.max(here[k] ?? -1, come[k] ?? -1);
    if (v >= 0) out[k] = v;
  }
  return out;
}
