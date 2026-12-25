// 2048 with tile identities, so the board can animate slides and merges. Score = sum of merged values.
                                          

export const N = 4;
                                                                                                        
                                                   
let nextId = 1;

export function spawn(tiles        , rand       = Math.random)         {
  const used = new Set(tiles.map((t) => t.r * N + t.c));
  const free = [...Array(N * N).keys()].filter((k) => !used.has(k));
  if (!free.length) return tiles;
  const k = free[Math.floor(rand() * free.length)] ;
  return [...tiles, { id: nextId++, v: rand() < 0.9 ? 2 : 4, r: Math.floor(k / N), c: k % N, fresh: true }];
}

export const start = (rand       = Math.random)         => spawn(spawn([], rand), rand);

/** Slide every tile; equal neighbours join once. Returns the new tiles (merged ones flagged), whether anything moved, and points. */
export function slide(tiles                 , dir     )                                                    {
  const out         = [];
  let gained = 0, moved = false;
  for (let line = 0; line < N; line++) {
    const along = (t      )         => (dir === 'left' || dir === 'right' ? t.c : t.r);
    const inLine = tiles.filter((t) => (dir === 'left' || dir === 'right' ? t.r : t.c) === line)
      .sort((a, b) => (dir === 'left' || dir === 'up' ? along(a) - along(b) : along(b) - along(a)));
    let slot = 0;
    for (let i = 0; i < inLine.length; i++) {
      const t = inLine[i] , n = inLine[i + 1];
      const pos = dir === 'left' || dir === 'up' ? slot : N - 1 - slot;
      const place = (v        , extra               )       => ({ id: t.id, v, ...(dir === 'left' || dir === 'right' ? { r: line, c: pos } : { r: pos, c: line }), ...extra });
      if (n && n.v === t.v) {
        out.push(place(t.v * 2, { merged: true }));
        out.push({ ...place(n.v, {}), id: n.id, v: -1 }); // slides into the merged tile, then disappears
        gained += t.v * 2;
        moved = true;
        i++;
      } else {
        const p = place(t.v, {});
        if (p.r !== t.r || p.c !== t.c) moved = true;
        out.push(p);
      }
      slot++;
    }
  }
  return { tiles: out, moved, gained };
}

export const alive = (tiles                 )         => tiles.filter((t) => t.v > 0).map(({ merged: _m, fresh: _f, ...t }) => t);
export const canMove = (tiles                 )          => (['left', 'right', 'up', 'down']         ).some((d) => slide(alive(tiles), d).moved);
export const top = (tiles                 )         => Math.max(0, ...tiles.map((t) => t.v));
