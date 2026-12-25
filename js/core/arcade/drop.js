// Drop-and-merge engine (2048 接龍 / 射擊 / 下落): numbers stack in 5 columns; a new number joins equal neighbours
// (left, right, below, above) into one, worth v * 2^k; columns close up and merging chains on.
                                          

export const DCOLS = 5, DROWS = 7;
                                 // each column from its anchor (bottom for drop, top for shoot)

const at = (s        , c        , i        )                     => s[c]?.[i];

/** Put v on column col and settle all merges. Returns the stacks, points, and how many merges happened. */
export function drop(stacks        , col        , v        )                                                     {
  const s = stacks.map((x) => [...x]);
  s[col] .push(v);
  let active                     = [[col, s[col] .length - 1]], gained = 0, merges = 0;
  while (active.length) {
    const next                     = [];
    for (const [c, i] of active) {
      const v0 = at(s, c, i);
      if (v0 === undefined) continue;
      const near = ([[c - 1, i], [c + 1, i], [c, i - 1], [c, i + 1]]                      ).filter(([nc, ni]) => at(s, nc, ni) === v0);
      if (!near.length) continue;
      const value = v0 * 2 ** near.length;
      gained += value; merges++;
      s[c] [i] = value;
      // remove neighbours from the top down so indexes stay right, then the merged tile may fall
      for (const [nc, ni] of near.sort((a, b) => b[1] - a[1])) s[nc] .splice(ni, 1);
      const fell = near.some(([nc, ni]) => nc === c && ni < i);
      const ni = fell ? i - 1 : i;
      next.push([c, ni]);
      for (const [nc] of near) if (nc !== c) for (let k = 0; k < s[nc] .length; k++) next.push([nc, k]);
    }
    active = next;
  }
  return { stacks: s, gained, merges };
}

export const full = (s        )          => s.some((x) => x.length > DROWS);
export const highest = (s        )         => Math.max(2, ...s.flat());

/** Next number: 2 up to an eighth of the best tile, smaller ones more often. */
export function nextValue(s        , rand       = Math.random)         {
  const top = Math.max(2, Math.min(64, highest(s) / 8));
  const opts           = [];
  for (let v = 2; v <= top; v *= 2) opts.push(v);
  const w = opts.map((_, k) => opts.length - k);
  let x = rand() * w.reduce((a, b) => a + b, 0);
  for (let k = 0; k < opts.length; k++) { x -= w[k] ; if (x < 0) return opts[k] ; }
  return 2;
}
