// Grid puzzles: hexagon jigsaw (六邊形拼圖), nonogram (數圖), one stroke (星連星), colour links (彩色連線消), rotation (數字魔方).
                                          
import { shuffle } from '../puzzles.js';

// ---- hexagon jigsaw: a hexagon cut into pieces; put every piece back.
                                  
export const hexCells = (radius        )       => {
  const out       = [];
  for (let q = -radius; q <= radius; q++) for (let r = Math.max(-radius, -q - radius); r <= Math.min(radius, -q + radius); r++) out.push([q, r]);
  return out;
};
const HD       = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]];

export function jigsaw(level        , rand       = Math.random)                                     {
  const radius = level <= 6 ? 2 : 3;
  const cells = hexCells(radius), count = Math.min(4 + Math.floor(level / 2), radius === 2 ? 6 : 10);
  const owner = new Map                (), k = (c    )         => c.join(',');
  shuffle(cells, rand).slice(0, count).forEach((c, i) => owner.set(k(c), i));
  for (let changed = true; changed;) {
    changed = false;
    for (const c of shuffle(cells, rand)) {
      if (owner.has(k(c))) continue;
      const near = shuffle(HD, rand).map(([dq, dr]) => owner.get(k([c[0] + dq, c[1] + dr]))).find((o) => o !== undefined);
      if (near !== undefined) { owner.set(k(c), near); changed = true; }
    }
  }
  const pieces         = Array.from({ length: count }, () => []);
  for (const c of cells) pieces[owner.get(k(c)) ] .push(c);
  return { radius, pieces: pieces.filter((p) => p.length).map((p) => { const [q0, r0] = p[0] ; return p.map(([q, r]) => [q - q0, r - r0]      ); }) };
}

// ---- nonogram
export const nonoSize = (level        )         => (level <= 4 ? 5 : level <= 12 ? 7 : 10);
export function nonogram(level        , rand       = Math.random)            {
  const n = nonoSize(level);
  for (;;) {
    const g = Array.from({ length: n * n }, () => rand() < 0.58);
    const rows = [...Array(n).keys()].every((r) => g.slice(r * n, r * n + n).some(Boolean));
    const cols = [...Array(n).keys()].every((c) => [...Array(n).keys()].some((r) => g[r * n + c]));
    if (rows && cols) return g;
  }
}
export const runs = (line                    )           => line.reduce          ((acc, v, i) => (v ? (i && line[i - 1] ? (acc[acc.length - 1] ++, acc) : [...acc, 1]) : acc), []);
export function clues(g                    , n        )                                         {
  return {
    rows: [...Array(n).keys()].map((r) => runs(g.slice(r * n, r * n + n))),
    cols: [...Array(n).keys()].map((c) => runs([...Array(n).keys()].map((r) => g[r * n + c] ))),
  };
}
export const nonoSolved = (mine                    , goal                    , n        )          =>
  JSON.stringify(clues(mine, n)) === JSON.stringify(clues(goal, n));

// ---- Hamiltonian paths by "backbite" moves (used by one stroke and colour links)
export function randomPath(w        , h        , rand       = Math.random, steps = w * h * 30)           {
  let path           = [];
  for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) path.push(r * w + (r % 2 ? w - 1 - c : c));
  const near = (i        )           => {
    const r = Math.floor(i / w), c = i % w, out           = [];
    if (r > 0) out.push(i - w); if (r < h - 1) out.push(i + w); if (c > 0) out.push(i - 1); if (c < w - 1) out.push(i + 1);
    return out;
  };
  for (let s = 0; s < steps; s++) {
    const front = rand() < 0.5;
    if (!front) path.reverse();
    const end = path[0] , options = near(end).filter((n) => n !== path[1]);
    const n = options[Math.floor(rand() * options.length)];
    if (n !== undefined) { const i = path.indexOf(n); path = [...path.slice(0, i).reverse(), ...path.slice(i)]; }
  }
  return path;
}

export const neighbours = (a        , b        , w        )          =>
  (Math.abs(a - b) === 1 && Math.floor(a / w) === Math.floor(b / w)) || Math.abs(a - b) === w;

/** One stroke: walls are the squares not on the path; start is the star. */
export function oneStroke(level        , rand       = Math.random)                                                              {
  const w = level <= 4 ? 4 : level <= 10 ? 5 : 6, h = w + 1;
  const path = randomPath(w, h, rand);
  const keep = Math.max(w * 2, w * h - Math.floor(rand() * Math.min(6, level)));
  const walls = new Set(path.slice(keep));
  return { w, h, start: path[0] , walls };
}

/** Colour links: a covering path cut into pieces; each piece's ends become a pair of dots. */
export function colourLinks(level        , rand       = Math.random)                                                                {
  const n = level <= 4 ? 5 : level <= 10 ? 6 : 7;
  const path = randomPath(n, n, rand), pieces             = [];
  for (let i = 0; i < path.length;) {
    const left = path.length - i;
    let len = left <= 7 ? left : 3 + Math.floor(rand() * 5);
    if (left - len < 3) len = left;
    pieces.push(path.slice(i, i + len));
    i += len;
  }
  return { n, ends: pieces.map((p) => [p[0] , p[p.length - 1] ]), solution: pieces };
}

// ---- rotation puzzle: tap a corner point to turn the 2 x 2 tiles around it clockwise; put 1..n² in order.
export const rotSize = (level        )         => (level <= 6 ? 3 : 4);
export function rotate(g                   , n        , k        )           {
  const r = Math.floor(k / (n - 1)), c = k % (n - 1), a = r * n + c, b = a + 1, d = a + n, e = d + 1, out = [...g];
  out[b] = g[a] ; out[e] = g[b] ; out[d] = g[e] ; out[a] = g[d] ;
  return out;
}
export function rotPuzzle(level        , rand       = Math.random)                                               {
  const n = rotSize(level), turns = Math.min(3 + level, 20);
  let g = Array.from({ length: n * n }, (_, i) => i + 1);
  for (let t = 0; t < turns; t++) for (let x = 0; x < 3; x++) g = rotate(g, n, Math.floor(rand() * (n - 1) * (n - 1))); // 3 clockwise = 1 anticlockwise
  if (g.every((v, i) => v === i + 1)) g = rotate(g, n, 0);
  return { n, grid: g, turns };
}
export const inOrder = (g                   )          => g.every((v, i) => v === i + 1);
