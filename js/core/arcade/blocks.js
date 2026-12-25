// Block puzzles. Square (多牛百變方塊): drop pieces on 8 x 8; full rows and columns clear.
// Hex (六邊形消除): drop hex pieces on a radius-4 hexagon; full lines in any of the three directions clear.
                                          

                                    
export const SQ = 8;
export const SQ_SHAPES           = [
  [[0, 0]], [[0, 0], [0, 1]], [[0, 0], [1, 0]], [[0, 0], [0, 1], [0, 2]], [[0, 0], [1, 0], [2, 0]], [[0, 0], [0, 1], [0, 2], [0, 3]], [[0, 0], [1, 0], [2, 0], [3, 0]],
  [[0, 0], [0, 1], [1, 0], [1, 1]], [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2], [2, 0], [2, 1], [2, 2]],
  [[0, 0], [1, 0], [1, 1]], [[0, 1], [1, 0], [1, 1]], [[0, 0], [0, 1], [1, 0]], [[0, 0], [0, 1], [1, 1]],
  [[0, 0], [1, 0], [2, 0], [2, 1]], [[0, 1], [1, 1], [2, 1], [2, 0]], [[0, 0], [0, 1], [0, 2], [1, 1]], [[0, 0], [0, 1], [1, 1], [1, 2]], [[0, 1], [0, 2], [1, 0], [1, 1]],
];

export const fits = (board                   , shape                 , r        , c        )          =>
  shape.every(([dr, dc]) => { const y = r + dr, x = c + dc; return y >= 0 && x >= 0 && y < SQ && x < SQ && !board[y * SQ + x]; });

export function dropSquare(board                   , shape                 , r        , c        , colour        )                                                         {
  const b = [...board];
  for (const [dr, dc] of shape) b[(r + dr) * SQ + c + dc] = colour;
  const lines             = [];
  for (let y = 0; y < SQ; y++) { const row = [...Array(SQ).keys()].map((x) => y * SQ + x); if (row.every((i) => b[i])) lines.push(row); }
  for (let x = 0; x < SQ; x++) { const col = [...Array(SQ).keys()].map((y) => y * SQ + x); if (col.every((i) => b[i])) lines.push(col); }
  const cleared = [...new Set(lines.flat())];
  for (const i of cleared) b[i] = 0;
  return { board: b, cleared, gained: shape.length + lines.length * lines.length * 10 };
}

export const anyFit = (board                   , shape                 )          =>
  [...Array(SQ * SQ).keys()].some((k) => fits(board, shape, Math.floor(k / SQ), k % SQ));

export const deal = (rand       = Math.random)           => [0, 1, 2].map(() => Math.floor(rand() * SQ_SHAPES.length));

// ---- hexagon board (axial q, r)
export const HR = 4;
export const HEX         = [];
for (let q = -HR; q <= HR; q++) for (let r = Math.max(-HR, -q - HR); r <= Math.min(HR, -q + HR); r++) HEX.push([q, r]);
export const hexIndex = (q        , r        )         => HEX.findIndex(([a, b]) => a === q && b === r);
export const HEX_SHAPES           = [
  [[0, 0]], [[0, 0], [1, 0]], [[0, 0], [0, 1]], [[0, 0], [1, -1]], [[0, 0], [1, 0], [2, 0]], [[0, 0], [0, 1], [0, 2]], [[0, 0], [1, -1], [2, -2]],
  [[0, 0], [1, 0], [2, 0], [3, 0]], [[0, 0], [0, 1], [0, 2], [0, 3]], [[0, 0], [1, 0], [0, 1]], [[0, 0], [1, 0], [1, -1]], [[0, 0], [1, 0], [1, -1], [0, 1], [-1, 1], [-1, 0], [0, -1]],
  [[0, 0], [1, 0], [2, -1]], [[0, 0], [0, 1], [1, 1]], [[0, 0], [1, 0], [1, 1], [2, 1]],
];

export const hexFits = (board                   , shape                 , q        , r        )          =>
  shape.every(([dq, dr]) => { const i = hexIndex(q + dq, r + dr); return i >= 0 && !board[i]; });

export function dropHex(board                   , shape                 , q        , r        , colour        )                                                         {
  const b = [...board];
  for (const [dq, dr] of shape) b[hexIndex(q + dq, r + dr)] = colour;
  const lines             = [];
  for (let k = -HR; k <= HR; k++) {
    for (const pick of [(c      ) => c[0] === k, (c      ) => c[1] === k, (c      ) => -c[0] - c[1] === k]) {
      const line = HEX.map((c, i) => (pick(c) ? i : -1)).filter((i) => i >= 0);
      if (line.every((i) => b[i])) lines.push(line);
    }
  }
  const cleared = [...new Set(lines.flat())];
  for (const i of cleared) b[i] = 0;
  return { board: b, cleared, gained: shape.length + lines.length * lines.length * 15 };
}

export const anyHexFit = (board                   , shape                 )          => HEX.some(([q, r]) => hexFits(board, shape, q, r));
export const dealHex = (rand       = Math.random)           => [0, 1, 2].map(() => Math.floor(rand() * HEX_SHAPES.length));
