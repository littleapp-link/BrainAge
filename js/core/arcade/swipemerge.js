// Swipe-merge engine (連成一線): swipe a number into the touching square in that direction; equal numbers join (4 → 8 ← 4).
// After every move a new 2 or 4 appears on an empty square. The game ends when the board is full and nothing can join.
                                          

export const SM = 5;
                            
                                                   
const D                                = { left: [0, -1], right: [0, 1], up: [-1, 0], down: [1, 0] };

export function target(i        , d     )         {
  const r = Math.floor(i / SM) + D[d][0], c = (i % SM) + D[d][1];
  return r < 0 || c < 0 || r >= SM || c >= SM ? -1 : r * SM + c;
}

export function spawn(g      , rand       = Math.random)       {
  const empty = [...g.keys()].filter((i) => !g[i]);
  if (!empty.length) return g;
  const out = [...g];
  out[empty[Math.floor(rand() * empty.length)] ] = rand() < 0.8 ? 2 : 4;
  return out;
}

export function start(rand       = Math.random)       {
  let g = Array        (SM * SM).fill(0);
  for (let k = 0; k < 8; k++) g = spawn(g, rand);
  return g;
}

/** Move i towards d: into an empty square (slides) or onto an equal number (joins). */
export function swipe(g      , i        , d     , rand       = Math.random)                                        {
  const j = target(i, d);
  if (j < 0 || !g[i] || (g[j] && g[j] !== g[i])) return null;
  const out = [...g], gained = g[j] ? g[i]  * 2 : 0;
  out[j] = g[j] ? g[i]  * 2 : g[i] ;
  out[i] = 0;
  return { grid: spawn(out, rand), gained }; // a new number after every move, so the board fills and the game can end
}

export const stuck = (g      )          => g.every((v) => v > 0) && g.every((v, i) => (['right', 'down']         ).every((d) => { const j = target(i, d); return j < 0 || g[j] !== v; }));
