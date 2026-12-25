// 華容道 (Klotski): slide the blocks on a 4 x 5 board until Cao Cao (the 2 x 2 block) reaches the exit at the bottom middle.
// Puzzles are picked from the positions reachable from a classic start, at a distance from the goal that grows with the level.
                                          
import { LEVELS } from './klotski-levels.js';

export const KW = 4, KH = 5;
                                                                     
                             // piece 0 is Cao Cao

const STARTS = [
  ['.BB.', '.BB.', 'A..C', 'A..C', 'G..H'],
  ['ABBC', 'ABBC', '.EE.', 'DGHF', 'D..F'],
  ['ABBC', 'ABBC', 'DEEF', 'DGHF', 'I..J'], // 橫刀立馬
];

export function parse(rows                   )        {
  const seen = new Map               ();
  rows.forEach((line, r) => [...line].forEach((ch, c) => {
    if (ch === '.') return;
    const p = seen.get(ch);
    if (!p) seen.set(ch, { r, c, w: 1, h: 1 });
    else { p.w = Math.max(p.w, c - p.c + 1); p.h = Math.max(p.h, r - p.r + 1); }
  }));
  const cao = seen.get('B') ;
  return [cao, ...[...seen.entries()].filter(([k]) => k !== 'B').map(([, p]) => p)];
}

const fill = (b       , skip = -1)            => {
  const g = Array         (KW * KH).fill(false);
  b.forEach((p, i) => { if (i !== skip) for (let r = p.r; r < p.r + p.h; r++) for (let c = p.c; c < p.c + p.w; c++) g[r * KW + c] = true; });
  return g;
};

export const DIRS = { up: [-1, 0], down: [1, 0], left: [0, -1], right: [0, 1] }         ;
                                    

export function canMove(b       , i        , d     )          {
  const p = b[i] , [dr, dc] = DIRS[d], g = fill(b, i), r = p.r + dr, c = p.c + dc;
  if (r < 0 || c < 0 || r + p.h > KH || c + p.w > KW) return false;
  for (let y = r; y < r + p.h; y++) for (let x = c; x < c + p.w; x++) if (g[y * KW + x]) return false;
  return true;
}

export const move = (b       , i        , d     )        => b.map((p, k) => (k === i ? { ...p, r: p.r + DIRS[d][0], c: p.c + DIRS[d][1] } : p));
export const won = (b       )          => b[0] .r === 3 && b[0] .c === 1;

/** Same shape in the same place = same position (equal-sized blocks are interchangeable). */
const key = (b       )         => [...Array(KW * KH).keys()].map((k) => {
  const i = b.findIndex((p) => k >= 0 && Math.floor(k / KW) >= p.r && Math.floor(k / KW) < p.r + p.h && k % KW >= p.c && k % KW < p.c + p.w);
  return i < 0 ? '.' : i === 0 ? 'B' : `${b[i] .w}${b[i] .h}`;
}).join('');

function neighbours(b       )          {
  const out          = [];
  b.forEach((_, i) => (Object.keys(DIRS)         ).forEach((d) => { if (canMove(b, i, d)) out.push(move(b, i, d)); }));
  return out;
}

/** Fewest one-square moves to win, or null. */
export function distance(start       )                {
  const seen = new Set([key(start)]);
  let wave = [start], depth = 0;
  while (wave.length) {
    if (wave.some(won)) return depth;
    const next          = [];
    for (const b of wave) for (const n of neighbours(b)) { const k = key(n); if (!seen.has(k)) { seen.add(k); next.push(n); } }
    wave = next;
    depth++;
  }
  return null;
}

/** All positions reachable from a start, with their distance to the nearest win. */
function graph(start       )                                      {
  const index = new Map                (), boards          = [], links             = [];
  const add = (b       )         => { const k = key(b); let i = index.get(k); if (i === undefined) { i = boards.length; index.set(k, i); boards.push(b); links.push([]); } return i; };
  add(start);
  for (let i = 0; i < boards.length; i++) for (const n of neighbours(boards[i] )) links[i] .push(add(n));
  const dist = boards.map(() => Infinity);
  let wave = boards.map((b, i) => (won(b) ? i : -1)).filter((i) => i >= 0);
  wave.forEach((i) => { dist[i] = 0; });
  for (let d = 1; wave.length; d++) {
    const next           = [];
    for (const i of wave) for (const j of links[i] ) if (dist[j] === Infinity) { dist[j] = d; next.push(j); }
    wave = next;
  }
  return { boards, dist };
}

const cache = new Map                                  ();

export const tierOf = (level        )         => (level <= 4 ? 0 : level <= 12 ? 1 : 2);

/** The level's puzzle from the table made by tools/klotski-levels.mjs (instant; no search on the phone). After the last
 * table level the last ten repeat. */
export function puzzle(level        )                                 {
  const n = level <= LEVELS.length ? level - 1 : LEVELS.length - 10 + ((level - LEVELS.length - 1) % 10);
  const e = LEVELS[Math.max(0, n)] ;
  return { board: e.b.map(([r, c, w, h]) => ({ r: r , c: c , w: w , h: h  })), best: e.best };
}

/** Build-time only: search every position reachable from the tier's start and pick one at the wanted distance. Slow (seconds). */
export function generate(level        , rand       = Math.random)                                 {
  const tier = tierOf(level);
  if (!cache.has(tier)) cache.set(tier, graph(parse(STARTS[tier] )));
  const { boards, dist } = cache.get(tier) ;
  const finite = dist.filter((d) => d < Infinity);
  const max = Math.max(...finite);
  const want = Math.min(max, [6, 20, 40][tier]  + (level - [1, 5, 13][tier] ) * [3, 4, 5][tier] );
  for (let spread = 1; ; spread++) {
    const pool = boards.map((_, i) => i).filter((i) => Math.abs(dist[i]  - want) <= spread);
    if (pool.length) { const i = pool[Math.floor(rand() * pool.length)] ; return { board: boards[i] , best: dist[i]  }; }
  }
}
