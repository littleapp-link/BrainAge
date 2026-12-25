// Path engine (連線模式, like 2248): drag through touching numbers (also diagonally). Start with two equal numbers; each next one
// must equal the last or be double it. The sum becomes the next power of two on the last square; the rest fall and refill.
                                          

export const CW = 5, CH = 7;
                            

export const touching = (a        , b        )          =>
  a !== b && Math.abs(Math.floor(a / CW) - Math.floor(b / CW)) <= 1 && Math.abs((a % CW) - (b % CW)) <= 1;

export function canExtend(g      , path                   , i        )          {
  if (path.includes(i)) return false;
  if (!path.length) return true;
  const last = path[path.length - 1] ;
  if (!touching(last, i)) return false;
  const a = g[last] , b = g[i] ;
  return path.length === 1 ? a === b : b === a || b === a * 2;
}

export const result = (sum        )         => 2 ** Math.ceil(Math.log2(sum));

export function fresh(g      , rand      )         {
  const top = Math.max(8, ...g) / 16;
  const opts = [2, 4, 8, 16, 32, 64].filter((v) => v <= Math.max(8, top));
  return opts[Math.floor(rand() * opts.length)] ;
}

export const start = (rand       = Math.random)       => Array.from({ length: CW * CH }, () => [2, 4, 8][Math.floor(rand() * 3)] );

export function join(g      , path                   , rand       = Math.random)                                               {
  const sum = path.reduce((s, i) => s + g[i] , 0), made = result(sum), last = path[path.length - 1] ;
  const out = g.map((v, i) => (path.includes(i) && i !== last ? 0 : v));
  out[last] = made;
  for (let c = 0; c < CW; c++) {
    const col = [...Array(CH).keys()].map((r) => out[r * CW + c] ).filter((v) => v > 0);
    const fill = Array.from({ length: CH - col.length }, () => fresh(out, rand));
    [...fill, ...col].forEach((v, r) => { out[r * CW + c] = v; });
  }
  return { grid: out, gained: made, made };
}

export const hasMove = (g      )          => g.some((v, i) => g.some((w, j) => w === v && touching(i, j)));
