// Place-and-merge engine (合體模式, 數字消除, 六邊形合合樂): place the given number on an empty space; when 3 or more
// equal numbers touch, they join on the placed space as the next number, and chains go on. Works on squares or hexagons.
                                          

                                                                       // cells as [x, y] or axial [q, r]

export function squareShape(n        )        {
  const cells                     = [];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) cells.push([x, y]);
  const near = cells.map(([x, y]) => cells.map(([a, b], k) => (Math.abs(a - x) + Math.abs(b - y) === 1 ? k : -1)).filter((k) => k >= 0));
  return { cells, near };
}

export function hexShape(radius        )        {
  const cells                     = [];
  for (let q = -radius; q <= radius; q++) for (let r = Math.max(-radius, -q - radius); r <= Math.min(radius, -q + radius); r++) cells.push([q, r]);
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]];
  const near = cells.map(([q, r]) => dirs.map(([dq, dr]) => cells.findIndex(([a, b]) => a === q + dq  && b === r + dr )).filter((k) => k >= 0));
  return { cells, near };
}

                              // 0 = empty
                                         
export const doubling       = (v) => v * 2;
export const plusOne       = (v) => v + 1;

function linked(shape       , b       , i        )           {
  const v = b[i], seen = new Set([i]), todo = [i];
  while (todo.length) for (const n of shape.near[todo.pop() ] ) if (!seen.has(n) && b[n] === v) { seen.add(n); todo.push(n); }
  return [...seen];
}

/** Place v at i, then merge while 3+ equal touch. `cap`: a value that clears itself and its neighbours (dice 7). */
export function place(shape       , board       , i        , v        , step      , cap = Infinity)                                                   {
  const b = [...board];
  b[i] = v;
  let gained = 0, merges = 0;
  for (;;) {
    const grp = linked(shape, b, i);
    if (grp.length < 3) break;
    for (const k of grp) b[k] = 0;
    b[i] = step(v);
    v = b[i] ;
    gained += v * grp.length;
    merges++;
    if (v >= cap) { for (const n of [i, ...shape.near[i] ]) b[n] = 0; gained += 100; break; }
  }
  return { board: b, gained, merges };
}

export const isFull = (b       )          => b.every((v) => v > 0);

export function nextPiece(b       , first        , step      , rand       = Math.random)         {
  const top = Math.max(first, ...b);
  const opts           = [];
  for (let v = first; opts.length < 3 && v < top; v = step(v)) opts.push(v);
  if (!opts.length) opts.push(first);
  return rand() < 0.6 ? opts[0]  : opts[Math.floor(rand() * opts.length)] ;
}
