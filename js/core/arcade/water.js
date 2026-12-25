// 水排序 (Water sort): pour the top colour of one tube onto an empty tube or the same colour, until every tube holds one colour.
// Levels are shuffled and then checked by a solver, so each one can be finished.
                                          
import { shuffle } from '../puzzles.js';

export const CAP = 4;
                                // bottom first

export const colourCount = (level        )         => Math.min(3 + Math.floor((level - 1) / 2), 10);

export function canPour(t       , a        , b        )          {
  const from = t[a] , to = t[b] ;
  return a !== b && from.length > 0 && to.length < CAP && (to.length === 0 || to[to.length - 1] === from[from.length - 1]);
}

/** Pour as much of the top colour as fits. */
export function pour(t       , a        , b        )        {
  const out = t.map((x) => [...x]), from = out[a] , to = out[b] , colour = from[from.length - 1];
  while (from.length && from[from.length - 1] === colour && to.length < CAP) to.push(from.pop() );
  return out;
}

export const solved = (t       )          => t.every((x) => x.length === 0 || (x.length === CAP && x.every((v) => v === x[0])));

const key = (t       )         => t.map((x) => x.join('')).sort().join('|');

/** Depth-first search with a visited set; null when not solvable within the limit. */
export function solve(t       , limit = 30000)                {
  const seen = new Set        ();
  let nodes = 0;
  const go = (s       , depth        )                => {
    if (solved(s)) return depth;
    if (++nodes > limit) return null;
    const k = key(s);
    if (seen.has(k)) return null;
    seen.add(k);
    for (let a = 0; a < s.length; a++) for (let b = 0; b < s.length; b++) {
      if (!canPour(s, a, b)) continue;
      const from = s[a] ;
      if (from.every((v) => v === from[0]) && s[b] .length === 0) continue; // moving a single-colour tube into an empty one helps nothing
      const r = go(pour(s, a, b), depth + 1);
      if (r !== null) return r;
    }
    return null;
  };
  return go(t, 0);
}

export function level(n        , rand       = Math.random)        {
  const k = colourCount(n);
  for (;;) {
    const balls = shuffle(Array.from({ length: k * CAP }, (_, i) => i % k), rand);
    const t        = Array.from({ length: k }, (_, i) => balls.slice(i * CAP, i * CAP + CAP));
    t.push([], []);
    if (!solved(t) && solve(t) !== null) return t;
  }
}
