// Tap-merge engine (數字傳奇 = +1 like Just Get 10, 合成一片 = doubling): tap a group of 2+ equal touching numbers;
// they join into the tapped one, the rest fall and new numbers drop in from the top.
                                          

export const TM = 5;
                             // row-major, row 0 on top
                                     

export function group(g      , i        )           {
  const v = g[i], seen = new Set([i]), todo = [i];
  while (todo.length) {
    const k = todo.pop() , r = Math.floor(k / TM), c = k % TM;
    for (const [nr, nc] of [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]]) {
      const n = nr  * TM + nc ;
      if (nr  >= 0 && nr  < TM && nc  >= 0 && nc  < TM && !seen.has(n) && g[n] === v) { seen.add(n); todo.push(n); }
    }
  }
  return [...seen];
}

const up = (v        , rule      )         => (rule === 'plus' ? v + 1 : v * 2);
export const fresh = (g      , rule      , rand      )         => {
  const top = Math.max(...g.filter((v) => v > 0), rule === 'plus' ? 3 : 8);
  const opts           = [];
  for (let v = rule === 'plus' ? 1 : 2; opts.length < 4 && v < top; v = up(v, rule)) opts.push(v);
  return opts[Math.floor(rand() * opts.length)] ?? (rule === 'plus' ? 1 : 2);
};

export function start(rule      , rand       = Math.random)       {
  for (;;) {
    const g = Array.from({ length: TM * TM }, () => (rule === 'plus' ? 1 + Math.floor(rand() * 3) : 2 ** (1 + Math.floor(rand() * 3))));
    if (hasMove(g)) return g;
  }
}

export function tap(g      , i        , rule      , rand       = Math.random)                                                    {
  const grp = group(g, i);
  if (grp.length < 2) return null;
  const out = g.map((v, k) => (grp.includes(k) && k !== i ? 0 : v));
  const made = up(g[i] , rule), col = i % TM, row = Math.floor(i / TM);
  out[i] = made;
  const below = [...Array(TM - row - 1).keys()].filter((k) => out[(row + 1 + k) * TM + col] === 0).length; // it falls past the gaps under it
  for (let c = 0; c < TM; c++) {
    const col = [...Array(TM).keys()].map((r) => out[r * TM + c] ).filter((v) => v > 0);
    const fill = Array.from({ length: TM - col.length }, () => fresh(out, rule, rand));
    [...fill, ...col].forEach((v, r) => { out[r * TM + c] = v; });
  }
  return { grid: out, gained: rule === 'plus' ? made * grp.length * 5 : g[i]  * grp.length, at: i + below * TM };
}

export const hasMove = (g      )          => g.some((_, i) => group(g, i).length > 1);
