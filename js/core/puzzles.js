// Shared puzzle helpers: a replaceable random source, shuffle, and the Sudoku generator (unique solution). Pure.

                                
/** 0 = 4 x 4, 1 = 6 x 6, 2 = 9 x 9. */
                              
const int = (rand      , n        )         => Math.floor(rand() * n);

export function shuffle   (items              , rand       = Math.random)      {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) { const j = int(rand, i + 1); [a[i], a[j]] = [a[j] , a[i] ]; }
  return a;
}

/** Sudoku sizes per level: 4x4 (2x2 boxes), 6x6 (2x3 boxes), 9x9 (3x3 boxes). `holes` = cells to empty. */
export const SUDOKU = [
  { size: 4, boxRows: 2, boxCols: 2, holes: 7 },
  { size: 6, boxRows: 2, boxCols: 3, holes: 18 },
  { size: 9, boxRows: 3, boxCols: 3, holes: 45 },
]         ;
                                            

/** Can `v` go at `i` (row, column and box all free of it)? 0 = empty cell. */
export function fits(grid                   , shape       , i        , v        )          {
  const { size, boxRows, boxCols } = shape;
  const r = Math.floor(i / size), c = i % size;
  const br = r - (r % boxRows), bc = c - (c % boxCols);
  for (let k = 0; k < size; k++) {
    if (k !== c && grid[r * size + k] === v) return false;
    if (k !== r && grid[k * size + c] === v) return false;
    const x = (br + Math.floor(k / boxCols)) * size + bc + (k % boxCols);
    if (x !== i && grid[x] === v) return false;
  }
  return true;
}

/** Number of solutions, stopping at `limit`. Always fills the cell with the fewest choices first. */
export function countSolutions(grid          , shape       , limit = 2)         {
  let at = -1;
  let choices           = [];
  for (let i = 0; i < grid.length; i++) {
    if (grid[i]) continue;
    const c           = [];
    for (let v = 1; v <= shape.size; v++) if (fits(grid, shape, i, v)) c.push(v);
    if (at < 0 || c.length < choices.length) { at = i; choices = c; }
    if (c.length < 2) break;
  }
  if (at < 0) return 1;
  let n = 0;
  for (const v of choices) {
    grid[at] = v;
    n += countSolutions(grid, shape, limit - n);
    grid[at] = 0;
    if (n >= limit) break;
  }
  return n;
}

/** A puzzle with exactly one solution. May leave fewer holes than asked if more would make it ambiguous. */
export function sudoku(level       , rand       = Math.random, want         = SUDOKU[level].holes)                                                         {
  const shape = SUDOKU[level];
  const { size, boxRows, boxCols } = shape;
  // Shuffle rows/columns inside their bands, the bands themselves, and the digits of a base pattern.
  const order = (inner        , outer        ) =>
    shuffle([...Array(outer).keys()], rand).flatMap((band) => shuffle([...Array(inner).keys()], rand).map((k) => band * inner + k));
  const rows = order(boxRows, size / boxRows), cols = order(boxCols, size / boxCols);
  const digits = shuffle([...Array(size).keys()].map((k) => k + 1), rand);
  const solution = rows.flatMap((r) => cols.map((c) => digits[(boxCols * (r % boxRows) + Math.floor(r / boxRows) + c) % size] ));
  const puzzle = [...solution];
  let holes = 0;
  for (const i of shuffle([...puzzle.keys()], rand)) {
    if (holes >= want) break;
    const keep = puzzle[i] ;
    puzzle[i] = 0;
    if (countSolutions(puzzle, shape) === 1) holes++;
    else puzzle[i] = keep;
  }
  return { shape, puzzle, solution };
}
